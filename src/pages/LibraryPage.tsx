import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageShell, Section } from '@/components/PageShell';
import { libraryView, useManifest, formatBytes, readerHref } from '@/lib/resources';
import type { WorkKind } from '@/content/types';
import './library-page.css';

const KIND_ORDER: WorkKind[] = ['book', 'paper', 'spec', 'docs', 'talk'];

export function LibraryPage() {
  const { manifest, loading } = useManifest();
  const [showMissing, setShowMissing] = useState(true);

  const view = useMemo(() => libraryView(manifest), [manifest]);
  const present = view.filter((v) => v.present).length;

  const grouped = useMemo(() => {
    const map = new Map<WorkKind, typeof view>();
    for (const v of view) {
      if (!showMissing && !v.present) continue;
      const list = map.get(v.work.kind) ?? [];
      list.push(v);
      map.set(v.work.kind, list);
    }
    return map;
  }, [view, showMissing]);

  return (
    <PageShell
      kicker="Resources"
      title="Library"
      tagline="Everything the roadmap cites. Drop a file into public/resources/ and its citations across the site turn into live deep links."
      meta={
        <>
          <span className="tag">
            {loading ? '…' : `${present} of ${view.length} held`}
          </span>
          <button className="tag lib__toggle" onClick={() => setShowMissing((s) => !s)}>
            {showMissing ? 'Hide missing' : 'Show missing'}
          </button>
        </>
      }
    >
      {present === 0 && !loading && (
        <div className="callout callout--warn">
          <p className="prose">
            <strong>Nothing downloaded yet.</strong> That is the expected starting state — the whole
            roadmap reads correctly without a single file. Put a PDF at the path shown on any card
            below, run <code>npm run scan</code>, reload, and every citation to that work across the
            site becomes a link into the built-in reader.
          </p>
        </div>
      )}

      <Section
        title="How page numbers work"
        hint="Worth setting up once per book, so citations land where you expect."
      >
        <p className="prose">
          Citations are written using the page number <em>printed in the work</em>. Front matter
          means that is rarely the same as the PDF page, so each entry in{' '}
          <code>src/content/library.ts</code> carries a <code>pageOffset</code>: open the file, find
          which PDF page shows printed page 1, and set <code>pageOffset</code> to{' '}
          <code>pdfPage − 1</code>. The reader applies it automatically.
        </p>
      </Section>

      {KIND_ORDER.map((kind) => {
        const items = grouped.get(kind);
        if (!items || items.length === 0) return null;
        return (
          <Section key={kind} title={`${kind}s`}>
            <div className="lib">
              {items.map(({ work, present: isHeld, entry, citations }) => (
                <article className={`lib__row${isHeld ? ' is-held' : ''}`} key={work.id}>
                  <div className="lib__main">
                    <div className="lib__title">
                      {isHeld ? (
                        <Link to={`/read/${work.id}`}>{work.title}</Link>
                      ) : (
                        <span>{work.title}</span>
                      )}
                      {work.year && <span className="lib__year">{work.year}</span>}
                    </div>
                    {work.author && <div className="lib__author">{work.author}</div>}
                    {work.note && <p className="lib__note">{work.note}</p>}

                    <div className="lib__path">
                      <code>public/resources/{work.file ?? '—'}</code>
                      {isHeld && entry && (
                        <span className="lib__size">{formatBytes(entry.bytes)}</span>
                      )}
                      {!isHeld && work.source && (
                        <a href={work.source} target="_blank" rel="noreferrer">
                          source ↗
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="lib__cites">
                    <div className="lib__cites-head">
                      {citations.length} citation{citations.length === 1 ? '' : 's'}
                    </div>
                    {citations.length > 0 && (
                      <ul>
                        {citations.map((c, i) => (
                          <li key={`${c.fromId}-${i}`}>
                            {isHeld ? (
                              <Link to={readerHref(c.citation, work)}>{c.citation.label}</Link>
                            ) : (
                              <span>{c.citation.label}</span>
                            )}
                            <span className="lib__from">
                              {' '}
                              ← {c.fromTitle}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </Section>
        );
      })}
    </PageShell>
  );
}
