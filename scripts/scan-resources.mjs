#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   Resource scanner.

   Walks public/resources/ and writes manifest.json so the app can tell which
   cited works you actually hold. Runs on `predev` and `prebuild`, so adding a
   PDF only requires a dev-server restart.

   Paths in the manifest are relative to public/resources/ and use forward
   slashes, matching `Work.file` in src/content/library.ts exactly.
--------------------------------------------------------------------------- */

import { readdir, stat, writeFile, mkdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const resourcesDir = join(root, 'public', 'resources');
const manifestPath = join(resourcesDir, 'manifest.json');

const SKIP = new Set(['manifest.json', '.gitkeep', '.DS_Store']);

async function walk(dir, out) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }

  for (const entry of entries) {
    if (entry.name.startsWith('.') && entry.name !== '.gitkeep') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full, out);
    } else if (entry.isFile() && !SKIP.has(entry.name)) {
      const info = await stat(full);
      const key = relative(resourcesDir, full).split(sep).join('/');
      out[key] = { bytes: info.size, mtime: info.mtime.toISOString() };
    }
  }
  return out;
}

await mkdir(resourcesDir, { recursive: true });
const manifest = await walk(resourcesDir, {});
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const count = Object.keys(manifest).length;
const bytes = Object.values(manifest).reduce((sum, e) => sum + e.bytes, 0);
const mb = (bytes / 1024 ** 2).toFixed(1);
console.log(
  count === 0
    ? 'resources: none held yet — citations will render as "get it" chips'
    : `resources: ${count} file${count === 1 ? '' : 's'} (${mb} MB) indexed`,
);
