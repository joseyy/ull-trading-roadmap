#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   PDF outline extractor.

   Reads a PDF's *outline* — the bookmark tree your viewer shows in its sidebar —
   and resolves each entry to a page number. The outline is structural metadata
   in the document catalog, so this costs a few hundred bytes of object parsing
   whether the book is 50 pages or 1500. It does not read the book.

   The one thing that does touch page content is `--offset`, which samples a
   handful of pages to read their printed page numbers out of the header or
   footer, so citations can be written using the page printed in the book rather
   than the PDF index. That is a few pages of text, not the volume.

   Usage:
     npm run outline -- <workId|path>              print the tree
     npm run outline -- <workId> --depth 2         limit depth
     npm run outline -- <workId> --json            write the sidecar the reader uses
     npm run outline -- <workId> --cite            emit paste-ready Citation entries
     npm run outline -- <workId> --offset          detect pageOffset
     npm run outline -- --all --json               regenerate every sidecar
--------------------------------------------------------------------------- */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const resourcesDir = join(root, 'public', 'resources');
const outlinesDir = join(resourcesDir, 'outlines');

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const targets = argv.filter((a) => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--depth');

/* -- resolve a workId (or a bare path) to a file on disk -------------------- */
async function resolveWorks() {
  // library.ts is TypeScript; rather than spin up a bundler just to read a list
  // of string literals, pull the id/file pairs out directly.
  const src = await readFile(join(root, 'src', 'content', 'library.ts'), 'utf8');
  const works = [];
  for (const block of src.split(/\n\s*\{\s*\n/).slice(1)) {
    const id = block.match(/\bid:\s*'([^']+)'/)?.[1];
    const file = block.match(/\bfile:\s*'([^']+)'/)?.[1];
    const title = block.match(/\btitle:\s*'((?:[^'\\]|\\.)*)'/)?.[1];
    const offset = block.match(/\bpageOffset:\s*(-?\d+)/)?.[1];
    if (id && file) {
      works.push({
        id,
        file,
        title: title?.replace(/\\'/g, "'") ?? id,
        pageOffset: offset === undefined ? undefined : Number(offset),
      });
    }
  }
  return works;
}

const works = await resolveWorks();

function pick(target) {
  const byId = works.find((w) => w.id === target);
  if (byId) return { ...byId, path: join(resourcesDir, byId.file) };
  const asPath = resolve(process.cwd(), target);
  if (existsSync(asPath)) return { id: target, title: target, file: target, path: asPath };
  return null;
}

/* -- outline extraction ----------------------------------------------------- */

async function pageOf(doc, dest) {
  try {
    const resolved = typeof dest === 'string' ? await doc.getDestination(dest) : dest;
    if (!resolved) return undefined;
    return (await doc.getPageIndex(resolved[0])) + 1;
  } catch {
    return undefined;
  }
}

async function walk(doc, items, depth, maxDepth, out = []) {
  for (const item of items ?? []) {
    const page = await pageOf(doc, item.dest);
    out.push({ title: item.title.replace(/\s+/g, ' ').trim(), page, depth });
    if (depth + 1 < maxDepth) await walk(doc, item.items, depth + 1, maxDepth, out);
  }
  return out;
}

/**
 * Detect printedPage -> pdfPage offset by sampling page headers/footers.
 * Takes the modal offset across samples so one odd page (a chapter opener with
 * no folio, a plate) cannot skew it.
 */
async function detectOffset(doc) {
  const samples = [];
  const n = doc.numPages;
  // Sample widely and take the mode. A single sample is not evidence: the first
  // text item on a chapter opener is usually the chapter *number*, which yields
  // a plausible-looking but wrong offset. Only agreement across pages is
  // trustworthy, and consecutive pages agreeing is the real signal.
  const candidates = [];
  for (let f = 0.2; f <= 0.85; f += 0.05) candidates.push(Math.floor(n * f));

  for (const p of candidates) {
    if (p < 1 || p > n) continue;
    const page = await doc.getPage(p);
    const items = (await page.getTextContent()).items.map((i) => i.str.trim()).filter(Boolean);
    // Folios sit at the very start (verso header) or very end (recto footer).
    for (const e of [...items.slice(0, 2), ...items.slice(-2)]) {
      if (/^\d{1,4}$/.test(e)) {
        const printed = Number(e);
        const offset = p - printed;
        // A folio cannot precede its own PDF page, and front matter is finite.
        if (printed > 0 && offset >= 0 && offset < Math.min(n, 200)) samples.push(offset);
      }
    }
  }

  if (samples.length === 0) return { offset: undefined, samples: [] };
  const counts = new Map();
  for (const s of samples) counts.set(s, (counts.get(s) ?? 0) + 1);
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const [offset, hits] = ranked[0];
  return { offset, hits, total: samples.length, confident: hits >= 3, samples };
}

/* -- main ------------------------------------------------------------------- */

const list = flag('all') ? works : targets.map(pick).filter(Boolean);

if (list.length === 0) {
  console.error('Nothing to do. Pass a workId or a path, or use --all.\n');
  console.error('Known works with a declared file:');
  for (const w of works) {
    const held = existsSync(join(resourcesDir, w.file)) ? '●' : '○';
    console.error(`  ${held} ${w.id.padEnd(28)} ${w.file}`);
  }
  process.exit(1);
}

const maxDepth = Number(opt('depth', '3'));

for (const work of list) {
  const path = work.path ?? join(resourcesDir, work.file);
  if (!existsSync(path)) {
    console.log(`\n○ ${work.id} — not held yet (${work.file})`);
    continue;
  }

  const doc = await getDocument({ url: pathToFileURL(path).href }).promise;
  const raw = await doc.getOutline();
  const entries = raw ? await walk(doc, raw, 0, maxDepth) : [];

  console.log(`\n● ${work.id} — ${work.title}`);
  console.log(`  ${doc.numPages} pages · outline: ${raw ? `${entries.length} entries` : 'NONE'}`);

  let detected;
  if (flag('offset')) {
    const { offset, hits, total, confident } = await detectOffset(doc);
    detected = offset;
    if (offset === undefined) {
      console.log('  pageOffset: could not detect (no folio found in sampled headers/footers)');
    } else {
      console.log(
        `  pageOffset: ${offset}  (${hits}/${total} samples${confident ? '' : ' — LOW CONFIDENCE, verify by hand'})` +
          (work.pageOffset !== undefined && work.pageOffset !== offset
            ? `  ⚠ library.ts says ${work.pageOffset}`
            : ''),
      );
    }
  }

  if (!raw) {
    console.log('  This PDF carries no bookmark tree — section links need the ToC pages instead.');
    continue;
  }

  if (!flag('json') && !flag('cite')) {
    for (const e of entries) {
      console.log(`  ${'  '.repeat(e.depth)}p${String(e.page ?? '—').padStart(4)}  ${e.title}`);
    }
  }

  if (flag('cite')) {
    // Citation.page is the page PRINTED IN THE WORK — the reader adds
    // Work.pageOffset to get the PDF page. The outline gives PDF pages, so the
    // offset has to come back off here or every citation lands offset twice.
    const offset = work.pageOffset ?? detected;
    if (offset === undefined) {
      console.log(
        '\n  ⚠ no pageOffset known — run with --offset first, or these will be PDF pages, not printed pages.',
      );
    }
    console.log(`\n  // paste into src/content/*.ts   (printed pages, pageOffset=${offset ?? '?'})`);
    for (const e of entries.filter((x) => x.depth === (Number(opt('citeDepth', '0'))) && x.page)) {
      const printed = e.page - (offset ?? 0);
      if (printed < 1) continue; // front matter sits before printed page 1
      console.log(
        `  { workId: '${work.id}', page: ${printed}, label: '${e.title.replace(/'/g, "\\'")}' },`,
      );
    }
  }

  if (flag('json')) {
    await mkdir(outlinesDir, { recursive: true });
    const target = join(outlinesDir, `${work.id}.json`);
    await writeFile(
      target,
      `${JSON.stringify({ workId: work.id, numPages: doc.numPages, entries }, null, 2)}\n`,
    );
    console.log(`  → wrote outlines/${work.id}.json (${entries.length} entries)`);
  }
}
