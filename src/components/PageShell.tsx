import { Link } from 'react-router-dom';
import type { TrackId } from '@/content/types';
import { content } from '@/content';
import './page-shell.css';

/* Shared chrome for every non-canvas page: back-to-map, track colouring, and a
   consistent header so the detail pages read as one document set. */
export function PageShell({
  kicker,
  title,
  tagline,
  track = 'trunk',
  backTo,
  meta,
  children,
}: {
  kicker: string;
  title: string;
  tagline?: string;
  track?: TrackId;
  /** Where the map should focus when you go back. */
  backTo?: string;
  meta?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="page" data-track={track}>
      <nav className="page__bar">
        <Link to={backTo ? `/#${backTo}` : '/'} className="page__back">
          ← Map
        </Link>
        <div className="page__bar-links">
          <Link to="/phases">Phases</Link>
          <Link to="/library">Library</Link>
        </div>
      </nav>

      <header className="page__head">
        <div className="page__kicker">{kicker}</div>
        <h1 className="page__title">{title}</h1>
        {tagline && <p className="page__tagline">{tagline}</p>}
        {meta && <div className="page__meta">{meta}</div>}
      </header>

      <main className="page__body">{children}</main>
    </div>
  );
}

export function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="section">
      <h2 className="section__title">{title}</h2>
      {hint && <p className="section__hint">{hint}</p>}
      {children}
    </section>
  );
}

export function CardGrid({ children }: { children: React.ReactNode }) {
  return <div className="card-grid">{children}</div>;
}

export function LinkCard({
  to,
  kicker,
  title,
  sub,
  track,
}: {
  to: string;
  kicker?: string;
  title: string;
  sub?: string;
  track: TrackId;
}) {
  return (
    <Link className="link-card" to={to} data-track={track}>
      <span className="link-card__rail" aria-hidden />
      {kicker && <span className="link-card__kicker">{kicker}</span>}
      <span className="link-card__title">{title}</span>
      {sub && <span className="link-card__sub">{sub}</span>}
    </Link>
  );
}

export function PhaseChip({ phase }: { phase: string }) {
  const p = content.phases.find((x) => x.id === phase);
  if (!p) return null;
  return (
    <Link to={`/phases#${p.id}`} className="phase-chip" title={p.intent}>
      Phase {p.ordinal} · {p.title}
    </Link>
  );
}

export function NotFound({ what }: { what: string }) {
  return (
    <PageShell kicker="Not found" title={`No such ${what}`}>
      <p className="muted">
        That id does not exist in the content. <Link to="/">Back to the map</Link>.
      </p>
    </PageShell>
  );
}
