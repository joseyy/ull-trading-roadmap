import { useParams } from 'react-router-dom';
import { content } from '@/content';
import { PageShell, Section, CardGrid, LinkCard, PhaseChip, NotFound } from '@/components/PageShell';
import { ResourceList } from '@/components/ResourceList';

export function ProblemPage() {
  const { id = '' } = useParams();
  const problem = content.problemById.get(id);
  if (!problem) return <NotFound what="problem" />;

  const topics = problem.exercises
    .map((tid) => content.topicById.get(tid))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  const projects = content.projectsByProblem.get(id) ?? [];
  const track = topics[0]?.track ?? 'trunk';

  return (
    <PageShell
      kicker="Real problem"
      title={problem.title}
      tagline={problem.symptom}
      track={track}
      backTo={id}
      meta={
        <>
          <PhaseChip phase={problem.phase} />
          <span className="tag">exercises {topics.length} topics</span>
        </>
      }
    >
      <Section title="Why it happens">
        <p className="prose">{problem.whyItHappens}</p>
      </Section>

      <Section
        title="Small practice slice"
        hint="The smallest thing you can build that makes the mechanism visible."
      >
        <div className="callout">
          <p className="prose">{problem.practiceSlice}</p>
        </div>
      </Section>

      <Section title="Where it lands in a real system">
        <p className="prose">{problem.integratedProject}</p>
      </Section>

      {problem.measuredBy && problem.measuredBy.length > 0 && (
        <Section
          title="How you would know you solved it"
          hint="If you cannot produce these numbers, you have not finished."
        >
          <ul className="list list--ok">
            {problem.measuredBy.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </Section>
      )}

      <Section
        title="Topics this pulls on"
        hint="This is the cross-link the tree version of the roadmap could not draw."
      >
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

      {projects.length > 0 && (
        <Section title="Capstones that integrate this">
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

      <Section title="Resources">
        <ResourceList
          citations={problem.citations}
          links={problem.links}
          empty="Nothing catalogued for this problem yet."
        />
      </Section>
    </PageShell>
  );
}
