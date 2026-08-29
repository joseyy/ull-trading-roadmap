import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

import { content } from '@/content';
import { useManifest, isPresent, workFileUrl, resolvePdfPage } from '@/lib/resources';
import { NotFound } from '@/components/PageShell';
import './reader-page.css';

/* pdf.js runs parsing and rasterisation on a worker. Vite's `?url` import gives
   us a hashed URL for the worker module that survives the production build. */
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

interface OutlineEntry {
  title: string;
  page?: number;
  depth: number;
}

/**
 * Read the PDF's bookmark tree and resolve each entry to a page number.
 *
 * This is metadata in the document catalog, not content: it costs a few object
 * lookups whether the book is 50 pages or 1500, so every book you add gets a
 * jumpable table of contents without anyone transcribing one.
 */
async function readOutline(doc: PDFDocumentProxy): Promise<OutlineEntry[]> {
  const raw = await doc.getOutline();
  if (!raw) return [];
  const out: OutlineEntry[] = [];

  const walk = async (items: typeof raw, depth: number) => {
    for (const item of items ?? []) {
      let page: number | undefined;
      try {
        const dest = typeof item.dest === 'string' ? await doc.getDestination(item.dest) : item.dest;
        if (dest) page = (await doc.getPageIndex(dest[0])) + 1;
      } catch {
        /* a broken destination is common in the wild; the entry still lists */
      }
      out.push({ title: item.title.replace(/\s+/g, ' ').trim(), page, depth });
      // Two levels is the useful depth for navigation. OSTEP has 414 entries at
      // three levels, which is a wall of text rather than a table of contents.
      if (depth < 1) await walk(item.items, depth + 1);
    }
  };

  await walk(raw, 0);
  return out;
}

export function ReaderPage() {
  const { workId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { manifest, loading: manifestLoading } = useManifest();

  const work = content.workById.get(workId);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const docRef = useRef<PDFDocumentProxy | null>(null);
  const taskRef = useRef<RenderTask | null>(null);

  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(() => Number(params.get('page')) || 1);
  const [scale, setScale] = useState(1.25);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [error, setError] = useState<string>('');
  const [outline, setOutline] = useState<OutlineEntry[]>([]);
  const [tab, setTab] = useState<'contents' | 'cited'>('cited');

  const citations = content.citationsByWork.get(workId) ?? [];
  const held = isPresent(work, manifest);

  /* -- load the document --------------------------------------------------- */
  useEffect(() => {
    if (!work || !held) return;
    let cancelled = false;
    setStatus('loading');

    /* disableAutoFetch asks pdf.js to request only the byte ranges it needs
       rather than background-fetching the whole file.

       Measured caveat: it only actually helps for *linearized* ("web-optimized")
       PDFs, which none of the current library is — for those, pdf.js reads the
       whole cross-reference structure regardless, and the transfer is the full
       file either way. It is kept because it costs nothing and does help for
       linearized files, not because it is doing work here.

       It does not need to. Serving from localhost, opening the 592-page 6.5MB
       Williams book measures ~100ms, and jumping to any page after that is ~2ms.
       Partial loading is a bandwidth optimisation, and there is no network in
       this deployment to optimise. */
    const task = pdfjs.getDocument({
      url: workFileUrl(work),
      disableAutoFetch: true,
      disableStream: false,
      rangeChunkSize: 65536,
    });
    task.promise
      .then(async (doc) => {
        // The loading task owns the document; destroying the task in cleanup
        // tears both down, so there is nothing to release here.
        if (cancelled) return;
        docRef.current = doc;
        setNumPages(doc.numPages);
        readOutline(doc).then((entries) => {
          if (!cancelled) setOutline(entries);
        });

        // A named destination in the URL wins over a page number, because it
        // survives repagination between editions.
        const dest = params.get('dest');
        if (dest) {
          try {
            const resolved = await doc.getDestination(dest);
            if (resolved) {
              const idx = await doc.getPageIndex(resolved[0]);
              if (!cancelled) setPage(idx + 1);
            }
          } catch {
            /* named destination missing — fall back to the page number */
          }
        }
        if (!cancelled) setStatus('ready');
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : 'Could not open the PDF.');
        setStatus('error');
      });

    return () => {
      cancelled = true;
      void task.destroy();
      docRef.current = null;
    };
    // `params` deliberately excluded: re-reading the dest on every query change
    // would fight the user's own page navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work, held]);

  /* -- render the current page --------------------------------------------- */
  useEffect(() => {
    const doc = docRef.current;
    const canvas = canvasRef.current;
    if (status !== 'ready' || !doc || !canvas) return;

    let cancelled = false;

    (async () => {
      // Cancel any in-flight render first; pdf.js throws if two renders target
      // the same canvas, which is easy to hit when paging quickly.
      taskRef.current?.cancel();

      const pdfPage = await doc.getPage(Math.min(Math.max(page, 1), doc.numPages));
      if (cancelled) return;

      const dpr = window.devicePixelRatio || 1;
      const viewport = pdfPage.getViewport({ scale: scale * dpr });
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = `${viewport.width / dpr}px`;
      canvas.style.height = `${viewport.height / dpr}px`;

      const task = pdfPage.render({ canvasContext: ctx, viewport, canvas });
      taskRef.current = task;
      try {
        await task.promise;
      } catch {
        /* cancelled by a newer render — expected */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [page, scale, status]);

  /* Keep ?page= in sync so the URL is always shareable and reloadable. */
  const goTo = useCallback(
    (next: number) => {
      const clamped = Math.min(Math.max(next, 1), numPages || next);
      setPage(clamped);
      const p = new URLSearchParams(params);
      p.set('page', String(clamped));
      p.delete('dest');
      setParams(p, { replace: true });
    },
    [numPages, params, setParams],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') goTo(page + 1);
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') goTo(page - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [page, goTo]);

  if (!work) return <NotFound what="work" />;

  /* -- the file is not here yet -------------------------------------------- */
  if (!manifestLoading && !held) {
    return (
      <div className="reader reader--empty">
        <div className="reader__empty-card">
          <div className="reader__kicker">{work.kind}</div>
          <h1>{work.title}</h1>
          {work.author && <p className="reader__author">{work.author}</p>}
          <p className="reader__msg">
            This file is not in your resources folder yet. Put it at:
          </p>
          <code className="reader__path">public/resources/{work.file ?? '—'}</code>
          <p className="reader__msg">
            then run <code>npm run scan</code> and reload. Every citation into this work becomes a
            live link.
          </p>
          <div className="reader__empty-actions">
            {work.source && (
              <a className="reader__btn" href={work.source} target="_blank" rel="noreferrer">
                Source ↗
              </a>
            )}
            <Link className="reader__btn" to="/library">
              Library
            </Link>
          </div>

          {citations.length > 0 && (
            <div className="reader__empty-cites">
              <h2>{citations.length} places in the roadmap cite this</h2>
              <ul>
                {citations.map((c, i) => (
                  <li key={i}>
                    {c.citation.label}
                    <span className="reader__from"> ← {c.fromTitle}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="reader">
      <header className="reader__bar">
        <Link to="/library" className="reader__back">
          ← Library
        </Link>
        <div className="reader__work">
          <strong>{work.title}</strong>
          {work.author && <span> · {work.author}</span>}
        </div>
        <div className="reader__controls">
          <button onClick={() => goTo(page - 1)} disabled={page <= 1}>
            ◀
          </button>
          <input
            type="number"
            value={page}
            min={1}
            max={numPages || undefined}
            onChange={(e) => goTo(Number(e.target.value))}
          />
          <span className="reader__count">/ {numPages || '…'}</span>
          <button onClick={() => goTo(page + 1)} disabled={numPages > 0 && page >= numPages}>
            ▶
          </button>
          <span className="reader__sep" />
          <button onClick={() => setScale((s) => Math.max(0.5, s - 0.25))}>−</button>
          <span className="reader__zoom">{Math.round(scale * 100)}%</span>
          <button onClick={() => setScale((s) => Math.min(4, s + 0.25))}>+</button>
        </div>
      </header>

      <div className="reader__body">
        <div className="reader__stage">
          {status === 'loading' && <p className="reader__msg">Opening…</p>}
          {status === 'error' && (
            <p className="reader__msg reader__msg--error">
              Could not open this PDF: {error}
            </p>
          )}
          <canvas ref={canvasRef} className="reader__canvas" />
        </div>

        <aside className="reader__side">
          <div className="reader__tabs" role="tablist">
            <button
              role="tab"
              aria-selected={tab === 'cited'}
              className={tab === 'cited' ? 'is-active' : undefined}
              onClick={() => setTab('cited')}
            >
              Cited by <span>{citations.length}</span>
            </button>
            <button
              role="tab"
              aria-selected={tab === 'contents'}
              className={tab === 'contents' ? 'is-active' : undefined}
              onClick={() => setTab('contents')}
              disabled={outline.length === 0}
              title={outline.length === 0 ? 'This PDF carries no bookmark tree' : undefined}
            >
              Contents <span>{outline.length}</span>
            </button>
          </div>

          {tab === 'contents' && (
            <ul className="reader__toc">
              {outline.map((e, i) => (
                <li key={i} data-depth={e.depth} className={e.page === page ? 'is-current' : undefined}>
                  <button onClick={() => e.page && goTo(e.page)} disabled={!e.page}>
                    <span className="reader__toc-title">{e.title}</span>
                    {e.page !== undefined && (
                      <span className="reader__toc-page">
                        {work.pageOffset ? e.page - work.pageOffset : e.page}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {tab === 'cited' && (
            <>
          {citations.length === 0 ? (
            <p className="reader__msg">
              Nothing in the roadmap cites this work yet. Add a citation in{' '}
              <code>src/content/</code> to see it here.
            </p>
          ) : (
            <ul className="reader__cites">
              {citations.map((c, i) => {
                const target = resolvePdfPage(work, c.citation);
                const href =
                  c.fromKind === 'problem'
                    ? `/problem/${c.fromId}`
                    : c.fromKind === 'project'
                      ? `/project/${c.fromId}`
                      : `/topic/${c.fromId}`;
                return (
                  <li key={i} className={target === page ? 'is-current' : undefined}>
                    <button
                      className="reader__cite-jump"
                      onClick={() => target && goTo(target)}
                      disabled={target === undefined}
                      title={
                        target === undefined
                          ? 'No page recorded for this citation yet'
                          : `Jump to PDF page ${target}`
                      }
                    >
                      {c.citation.label}
                      {target !== undefined && <span className="reader__cite-page">p.{target}</span>}
                    </button>
                    <Link className="reader__cite-from" to={href}>
                      {c.fromTitle}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {work.pageOffset === undefined && citations.some((c) => c.citation.page !== undefined) && (
            <p className="reader__hint">
              No <code>pageOffset</code> set for this work. If the jumps land off by a constant
              amount, run <code>npm run outline -- {work.id} --offset</code> and set it in{' '}
              <code>src/content/library.ts</code>.
            </p>
          )}
            </>
          )}

          <a
            className="reader__external"
            href={`${workFileUrl(work)}#page=${page}`}
            target="_blank"
            rel="noreferrer"
          >
            Open page {page} in a new tab ↗
          </a>
        </aside>
      </div>
    </div>
  );
}
