import { useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { content } from '@/content';
import { PageShell, Section, CardGrid, LinkCard } from '@/components/PageShell';
import './phases-page.css';

export function PhasesPage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  return (
    <PageShell
      kicker="Study sequence"
      title="Phases"
      tagline="Effort ranges, not calendar promises. Each phase exists to make the next class of failure legible — the ordering argument matters more than the durations."
    >
      <div className="phases">
        {content.phases.map((phase) => {
          const topics = phase.topics
            .map((id) => content.topicById.get(id))
            .filter((t): t is NonNullable<typeof t> => Boolean(t));
          const problems = phase.problems
            .map((id) => content.problemById.get(id))
            .filter((p): p is NonNullable<typeof p> => Boolean(p));
          const projects = (phase.projects ?? [])
            .map((id) => content.projectById.get(id))
            .filter((p): p is NonNullable<typeof p> => Boolean(p));

          return (
            <article className="phase" id={phase.id} key={phase.id}>
              <div className="phase__spine" aria-hidden>
                <span className="phase__dot" />
              </div>

              <div className="phase__content">
                <header className="phase__head">
                  <span className="phase__ordinal">Phase {phase.ordinal}</span>
                  <h2 className="phase__title">{phase.title}</h2>
                  <span className="phase__effort">{phase.effort}</span>
                </header>

                <p className="prose">{phase.intent}</p>

                <div className="callout">
                  <p className="prose">
                    <strong>Why here:</strong> {phase.whyHere}
                  </p>
                </div>

                {topics.length > 0 && (
                  <Section title="Topics">
                    <CardGrid>
                      {topics.map((t) => (
                        <LinkCard
                          key={t.id}
                          to={`/topic/${t.id}`}
                          kicker="topic"
                          title={t.title}
                          sub={t.tagline}
                          track={t.track}
                        />
                      ))}
                    </CardGrid>
                  </Section>
                )}

                {problems.length > 0 && (
                  <Section title="Problems to work">
                    <CardGrid>
                      {problems.map((p) => (
                        <LinkCard
                          key={p.id}
                          to={`/problem/${p.id}`}
                          kicker="problem"
                          title={p.title}
                          sub={p.symptom}
                          track={content.topicById.get(p.exercises[0])?.track ?? 'trunk'}
                        />
                      ))}
                    </CardGrid>
                  </Section>
                )}

                {projects.length > 0 && (
                  <Section title="Capstones">
                    <CardGrid>
                      {projects.map((p) => (
                        <LinkCard
                          key={p.id}
                          to={`/project/${p.id}`}
                          kicker="project"
                          title={p.title}
                          sub={p.tagline}
                          track={p.track}
                        />
                      ))}
                    </CardGrid>
                  </Section>
                )}

                <Section title="Exit criteria" hint="Move on when these are true, not when the weeks are up.">
                  <ul className="list list--ok">
                    {phase.exitCriteria.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </Section>
              </div>
            </article>
          );
        })}
      </div>

      <Section title="Parallel threads to start early">
        <ul className="list">
          <li>
            Read exchange market-data and order-entry specifications lightly from the beginning, not
            only when you reach the trading phases. They are shorter than they look and they change
            how you read everything else.
          </li>
          <li>
            Start thinking about timestamp quality and clock meaning as soon as you begin serious
            measurement — see <Link to="/topic/timing">Time, clocks and timestamping</Link>.
          </li>
          <li>
            Leave kernel bypass, <code>AF_XDP</code>, <code>DPDK</code> and FPGA topics until after
            you can explain the kernel path clearly. That ordering is the whole argument of{' '}
            <Link to="/topic/frontier">the frontier track</Link>.
          </li>
        </ul>
      </Section>
    </PageShell>
  );
}
