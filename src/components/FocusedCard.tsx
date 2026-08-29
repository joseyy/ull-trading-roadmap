import { useState } from 'react';
import { Link } from 'react-router-dom';
import { content } from '@/content';
import type { TrackId } from '@/content/types';
import { useGraphStore } from '@/state/useGraphStore';
import { ResourceList } from './ResourceList';
import type { RoadmapNodeKind } from '@/graph/buildGraph';
import './focused-card.css';

/* ---------------------------------------------------------------------------
   The focused card.

   Rendered in place of the resting chip, at the node's own position, once the
   camera has centred on it. Clicking a related node inside the card re-focuses
   the canvas onto that node — so you can walk topic -> problem -> topic without
   ever leaving the map. The full page is one click further out.
--------------------------------------------------------------------------- */

interface Tab {
  id: string;
  label: string;
  count?: number;
}

export function FocusedCard({
  id,
  kind,
  track,
}: {
  id: string;
  kind: RoadmapNodeKind;
  track: TrackId;
}) {
  const setFocused = useGraphStore((s) => s.setFocused);

  if (kind === 'topic') return <TopicCard id={id} track={track} onJump={setFocused} />;
  if (kind === 'problem') return <ProblemCard id={id} track={track} onJump={setFocused} />;
  return <ProjectCard id={id} track={track} onJump={setFocused} />;
}

/* -------------------------------------------------------------------------- */

function Shell({
  kicker,
  title,
  tagline,
  tabs,
  active,
  setActive,
  href,
  children,
}: {
  kicker: string;
  title: string;
  tagline: string;
  tabs: Tab[];
  active: string;
  setActive: (id: string) => void;
  href: string;
  children: React.ReactNode;
}) {
  const setFocused = useGraphStore((s) => s.setFocused);

  return (
    <div className="fc" onClick={(e) => e.stopPropagation()}>
      <header className="fc__head">
        <div className="fc__kicker">{kicker}</div>
        <h3 className="fc__title">{title}</h3>
        <p className="fc__tagline">{tagline}</p>
        <button
          className="fc__close"
          onClick={(e) => {
            e.stopPropagation();
            setFocused(null);
          }}
          aria-label="Close"
        >
          ✕
        </button>
      </header>

      <nav className="fc__tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={active === t.id}
            className={`fc__tab${active === t.id ? ' is-active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setActive(t.id);
            }}
          >
            {t.label}
            {t.count !== undefined && t.count > 0 && <span className="fc__tab-count">{t.count}</span>}
          </button>
        ))}
      </nav>

      <div className="fc__body">{children}</div>

      <footer className="fc__foot">
        <Link to={href} className="fc__open" onClick={(e) => e.stopPropagation()}>
          Open full page →
        </Link>
        <span className="fc__esc">
          <kbd>Esc</kbd> to close
        </span>
      </footer>
    </div>
  );
}

function Bullets({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={`fc__bullets${className ? ` ${className}` : ''}`}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function JumpList({
  items,
  onJump,
  empty,
}: {
  items: { id: string; title: string; sub?: string; track: TrackId }[];
  onJump: (id: string) => void;
  empty: string;
}) {
  if (items.length === 0) return <p className="muted">{empty}</p>;
  return (
    <div className="fc__jumps">
      {items.map((item) => (
        <button
          key={item.id}
          className="fc__jump"
          data-track={item.track}
          onClick={(e) => {
            e.stopPropagation();
            onJump(item.id);
          }}
        >
          <span className="fc__jump-rail" aria-hidden />
          <span className="fc__jump-title">{item.title}</span>
          {item.sub && <span className="fc__jump-sub">{item.sub}</span>}
        </button>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Topic                                                                       */
/* -------------------------------------------------------------------------- */

function TopicCard({
  id,
  track,
  onJump,
}: {
  id: string;
  track: TrackId;
  onJump: (id: string) => void;
}) {
  const topic = content.topicById.get(id);
  const [active, setActive] = useState('overview');
  if (!topic) return null;

  const problems = content.problemsByTopic.get(id) ?? [];
  const children = content.topics.filter((t) => t.parent === id);
  const resourceCount = (topic.citations?.length ?? 0) + (topic.links?.length ?? 0);

  const tabs: Tab[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'subtopics', label: 'Subtopics', count: topic.subtopics.length },
    { id: 'problems', label: 'Problems', count: problems.length },
    { id: 'resources', label: 'Resources', count: resourceCount },
  ];

  return (
    <div data-track={track} className="fc__wrap">
      <Shell
        kicker={content.trackById.get(topic.track)?.title ?? 'Topic'}
        title={topic.title}
        tagline={topic.tagline}
        tabs={tabs}
        active={active}
        setActive={setActive}
        href={`/topic/${id}`}
      >
        {active === 'overview' && (
          <>
            <h4 className="fc__h4">What good looks like</h4>
            <Bullets items={topic.whatGoodLooksLike} />
            {topic.misconceptions && topic.misconceptions.length > 0 && (
              <>
                <h4 className="fc__h4 fc__h4--warn">Commonly got wrong</h4>
                <Bullets items={topic.misconceptions} className="fc__bullets--warn" />
              </>
            )}
          </>
        )}

        {active === 'subtopics' && (
          <ul className="fc__subtopics">
            {topic.subtopics.map((s) => (
              <li key={s.id}>
                <span className="fc__sub-label">{s.label}</span>
                {s.note && <span className="fc__sub-note">{s.note}</span>}
              </li>
            ))}
          </ul>
        )}

        {active === 'problems' && (
          <>
            {children.length > 0 && (
              <>
                <h4 className="fc__h4">Sub-topics in this area</h4>
                <JumpList
                  items={children.map((c) => ({ id: c.id, title: c.title, track: c.track }))}
                  onJump={onJump}
                  empty=""
                />
              </>
            )}
            <h4 className="fc__h4">Real problems that exercise this</h4>
            <JumpList
              items={problems.map((p) => ({
                id: p.id,
                title: p.title,
                sub: p.symptom,
                track: content.topicById.get(p.exercises[0])?.track ?? 'trunk',
              }))}
              onJump={onJump}
              empty="No problems reference this topic directly — it is a container for the ones below it."
            />
          </>
        )}

        {active === 'resources' && <ResourceList citations={topic.citations} links={topic.links} />}
      </Shell>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Problem                                                                     */
/* -------------------------------------------------------------------------- */

function ProblemCard({
  id,
  track,
  onJump,
}: {
  id: string;
  track: TrackId;
  onJump: (id: string) => void;
}) {
  const problem = content.problemById.get(id);
  const [active, setActive] = useState('overview');
  if (!problem) return null;

  const topics = problem.exercises
    .map((tid) => content.topicById.get(tid))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  const projects = content.projectsByProblem.get(id) ?? [];
  const resourceCount = (problem.citations?.length ?? 0) + (problem.links?.length ?? 0);

  const tabs: Tab[] = [
    { id: 'overview', label: 'The problem' },
    { id: 'practice', label: 'Practice' },
    { id: 'topics', label: 'Exercises', count: topics.length },
    { id: 'resources', label: 'Resources', count: resourceCount },
  ];

  return (
    <div data-track={track} className="fc__wrap">
      <Shell
        kicker="Real problem"
        title={problem.title}
        tagline={problem.symptom}
        tabs={tabs}
        active={active}
        setActive={setActive}
        href={`/problem/${id}`}
      >
        {active === 'overview' && (
          <>
            <h4 className="fc__h4">Why it happens</h4>
            <p className="fc__p">{problem.whyItHappens}</p>
            {problem.measuredBy && (
              <>
                <h4 className="fc__h4">How you would know you solved it</h4>
                <Bullets items={problem.measuredBy} />
              </>
            )}
          </>
        )}

        {active === 'practice' && (
          <>
            <h4 className="fc__h4">Small practice slice</h4>
            <p className="fc__p">{problem.practiceSlice}</p>
            <h4 className="fc__h4">Where it lands in a real system</h4>
            <p className="fc__p">{problem.integratedProject}</p>
            {projects.length > 0 && (
              <>
                <h4 className="fc__h4">Feeds into</h4>
                <JumpList
                  items={projects.map((p) => ({ id: p.id, title: p.title, track: p.track }))}
                  onJump={onJump}
                  empty=""
                />
              </>
            )}
          </>
        )}

        {active === 'topics' && (
          <>
            <h4 className="fc__h4">Topics this pulls on</h4>
            <JumpList
              items={topics.map((t) => ({ id: t.id, title: t.title, sub: t.tagline, track: t.track }))}
              onJump={onJump}
              empty=""
            />
          </>
        )}

        {active === 'resources' && (
          <ResourceList citations={problem.citations} links={problem.links} />
        )}
      </Shell>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Project                                                                     */
/* -------------------------------------------------------------------------- */

function ProjectCard({
  id,
  track,
  onJump,
}: {
  id: string;
  track: TrackId;
  onJump: (id: string) => void;
}) {
  const project = content.projectById.get(id);
  const [active, setActive] = useState('overview');
  if (!project) return null;

  const problems = project.integrates
    .map((pid) => content.problemById.get(pid))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const resourceCount = (project.citations?.length ?? 0) + (project.links?.length ?? 0);

  const tabs: Tab[] = [
    { id: 'overview', label: 'Scope' },
    { id: 'accept', label: 'Done when' },
    { id: 'problems', label: 'Integrates', count: problems.length },
    { id: 'resources', label: 'Resources', count: resourceCount },
  ];

  return (
    <div data-track={track} className="fc__wrap">
      <Shell
        kicker="Capstone project"
        title={project.title}
        tagline={project.tagline}
        tabs={tabs}
        active={active}
        setActive={setActive}
        href={`/project/${id}`}
      >
        {active === 'overview' && (
          <>
            <h4 className="fc__h4">It must</h4>
            <Bullets items={project.mustDo} />
          </>
        )}
        {active === 'accept' && (
          <>
            <h4 className="fc__h4">Acceptance</h4>
            <Bullets items={project.acceptance} />
          </>
        )}
        {active === 'problems' && (
          <JumpList
            items={problems.map((p) => ({
              id: p.id,
              title: p.title,
              sub: p.symptom,
              track: content.topicById.get(p.exercises[0])?.track ?? 'trunk',
            }))}
            onJump={onJump}
            empty=""
          />
        )}
        {active === 'resources' && (
          <ResourceList citations={project.citations} links={project.links} />
        )}
      </Shell>
    </div>
  );
}
