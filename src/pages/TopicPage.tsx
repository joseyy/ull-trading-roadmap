import { useParams } from 'react-router-dom';
import { content } from '@/content';
import { PageShell, Section, CardGrid, LinkCard, PhaseChip, NotFound } from '@/components/PageShell';
import { ResourceList } from '@/components/ResourceList';

export function TopicPage() {
  const { id = '' } = useParams();
  const topic = content.topicById.get(id);
  if (!topic) return <NotFound what="topic" />;

  const problems = content.problemsByTopic.get(id) ?? [];
  const children = content.topics.filter((t) => t.parent === id);
  const parent = topic.parent ? content.topicById.get(topic.parent) : undefined;

  return (
    <PageShell
      kicker={content.trackById.get(topic.track)?.title ?? 'Topic'}
      title={topic.title}
      tagline={topic.tagline}
      track={topic.track}
      backTo={id}
      meta={
        <>
          <PhaseChip phase={topic.phase} />
          {parent && <span className="tag">in {parent.title}</span>}
          <span className="tag">{topic.subtopics.length} subtopics</span>
          <span className="tag">{problems.length} problems</span>
        </>
      }
    >
      <Section title="What good looks like" hint="The exit condition for this topic.">
        <ul className="list list--ok">
          {topic.whatGoodLooksLike.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Section>

      {topic.misconceptions && topic.misconceptions.length > 0 && (
        <Section
          title="Commonly got wrong"
          hint="Corrections worth internalising before you build on this."
        >
          <ul className="list list--warn">
            {topic.misconceptions.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Subtopics">
        <dl className="deflist">
          {topic.subtopics.map((s) => (
            <div className="deflist__item" key={s.id}>
              <dt className="deflist__term">{s.label}</dt>
              {s.note && <dd className="deflist__desc">{s.note}</dd>}
              {s.citations && s.citations.length > 0 && (
                <dd style={{ margin: 0, marginTop: 'var(--sp-2)' }}>
                  <ResourceList citations={s.citations} />
                </dd>
              )}
            </div>
          ))}
        </dl>
      </Section>

      {children.length > 0 && (
        <Section title="Areas within this">
          <CardGrid>
            {children.map((c) => (
              <LinkCard
                key={c.id}
                to={`/topic/${c.id}`}
                kicker="topic"
                title={c.title}
                sub={c.tagline}
                track={c.track}
              />
            ))}
          </CardGrid>
        </Section>
      )}

      <Section
        title="Real problems that exercise this"
        hint="Apply the topic here rather than after finishing it."
      >
        {problems.length === 0 ? (
          <p className="muted">
            No problems point at this topic directly — it is a container for the areas above.
          </p>
        ) : (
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
        )}
      </Section>

      <Section title="Resources">
        <ResourceList
          citations={topic.citations}
          links={topic.links}
          empty="Nothing catalogued for this topic yet."
        />
      </Section>
    </PageShell>
  );
}
