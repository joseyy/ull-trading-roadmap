import { useParams } from 'react-router-dom';
import { content } from '@/content';
import { PageShell, Section, CardGrid, LinkCard, PhaseChip, NotFound } from '@/components/PageShell';
import { ResourceList } from '@/components/ResourceList';

export function ProjectPage() {
  const { id = '' } = useParams();
  const project = content.projectById.get(id);
  if (!project) return <NotFound what="project" />;

  const problems = project.integrates
    .map((pid) => content.problemById.get(pid))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  // Every topic any integrated problem touches — the full surface this capstone
  // exercises, which is usually broader than you would guess from its title.
  const topicIds = [...new Set(problems.flatMap((p) => p.exercises))];
  const topics = topicIds
    .map((tid) => content.topicById.get(tid))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <PageShell
      kicker="Capstone project"
      title={project.title}
      tagline={project.tagline}
      track={project.track}
      backTo={id}
      meta={
        <>
          <PhaseChip phase={project.phase} />
          <span className="tag">{problems.length} problems</span>
          <span className="tag">{topics.length} topics</span>
        </>
      }
    >
      <Section title="It must">
        <ul className="list">
          {project.mustDo.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </Section>

      <Section title="Done when" hint="Running is not the same as finished.">
        <ul className="list list--ok">
          {project.acceptance.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </Section>

      <Section title="Problems it integrates">
        <CardGrid>
          {problems.map((p) => (
            <LinkCard
              key={p.id}
              to={`/problem/${p.id}`}
              kicker={`phase ${content.phaseById.get(p.phase)?.ordinal ?? ''}`}
              title={p.title}
              sub={p.symptom}
              track={content.topicById.get(p.exercises[0])?.track ?? 'trunk'}
            />
          ))}
        </CardGrid>
      </Section>

      <Section title="Topics it exercises" hint="Derived from the problems above.">
        <div className="page__meta">
          {topics.map((t) => (
            <LinkCard key={t.id} to={`/topic/${t.id}`} title={t.title} track={t.track} />
          ))}
        </div>
      </Section>

      <Section title="Resources">
        <ResourceList
          citations={project.citations}
          links={project.links}
          empty="Nothing catalogued for this project yet."
        />
      </Section>
    </PageShell>
  );
}
