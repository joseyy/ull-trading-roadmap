import { Link } from 'react-router-dom';
import { content } from '@/content';
import type { Citation, ExternalLink } from '@/content/types';
import { readerHref, useManifest, isPresent } from '@/lib/resources';
import './resource-list.css';

/* ---------------------------------------------------------------------------
   Citations degrade gracefully.

   Present  -> a link into the in-app reader, at the cited page when known
   Missing  -> a muted chip carrying the same reference text plus a source link

   That second state is the normal one until the library is filled, so it has to
   be informative rather than apologetic.
--------------------------------------------------------------------------- */

export function CitationLink({ citation }: { citation: Citation }) {
  const { manifest } = useManifest();
  const work = content.workById.get(citation.workId);
  const present = isPresent(work, manifest);

  if (!work) return null;

  if (present) {
    return (
      <Link className="cite cite--present" to={readerHref(citation, work)}>
        <span className="cite__kind">{work.kind}</span>
        <span className="cite__label">{citation.label}</span>
        {citation.page !== undefined && <span className="cite__page">p.{citation.page}</span>}
      </Link>
    );
  }

  return (
    <span className="cite cite--missing" title={`Not in public/resources/ yet — ${work.title}`}>
      <span className="cite__kind">{work.kind}</span>
      <span className="cite__label">{citation.label}</span>
      {work.source && (
        <a className="cite__source" href={work.source} target="_blank" rel="noreferrer">
          get ↗
        </a>
      )}
    </span>
  );
}

export function ExternalLinkRow({ link }: { link: ExternalLink }) {
  return (
    <a className="xlink" href={link.url} target="_blank" rel="noreferrer">
      <span className="xlink__kind">{link.kind}</span>
      <span className="xlink__label">{link.label}</span>
      {link.note && <span className="xlink__note">{link.note}</span>}
    </a>
  );
}

export function ResourceList({
  citations,
  links,
  empty = 'No resources listed for this yet.',
}: {
  citations?: Citation[];
  links?: ExternalLink[];
  empty?: string;
}) {
  const hasAny = (citations?.length ?? 0) + (links?.length ?? 0) > 0;
  if (!hasAny) return <p className="muted">{empty}</p>;

  return (
    <div className="resource-list">
      {citations && citations.length > 0 && (
        <div className="resource-list__group">
          <h4 className="resource-list__heading">Library</h4>
          <div className="resource-list__items">
            {citations.map((c, i) => (
              <CitationLink key={`${c.workId}-${c.label}-${i}`} citation={c} />
            ))}
          </div>
        </div>
      )}
      {links && links.length > 0 && (
        <div className="resource-list__group">
          <h4 className="resource-list__heading">Online</h4>
          <div className="resource-list__items">
            {links.map((l) => (
              <ExternalLinkRow key={l.url} link={l} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
