import type { Content, CitationRef, PhaseId, TrackId } from './types';
import { tracks } from './tracks';
import { topics } from './topics';
import { problems } from './problems';
import { projects } from './projects';
import { phases } from './phases';
import { works } from './library';

/* ---------------------------------------------------------------------------
   Assembly + validation.

   With ~25 problems each referencing several topics by string id, a typo does
   not crash — it silently drops an edge, and a missing line in a 70-node graph
   is invisible. So the graph is validated at module load and a bad id becomes a
   thrown error naming exactly what is wrong and where.

   In production the check still runs (it is cheap and the data is static) but
   reports rather than throws, so a content typo can never blank the page.
--------------------------------------------------------------------------- */

function validate(): string[] {
  const errors: string[] = [];

  const topicIds = new Set(topics.map((t) => t.id));
  const problemIds = new Set(problems.map((p) => p.id));
  const projectIds = new Set(projects.map((p) => p.id));
  const workIds = new Set(works.map((w) => w.id));
  const trackIds = new Set(tracks.map((t) => t.id));
  const phaseIds = new Set(phases.map((p) => p.id));

  const dup = (label: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) errors.push(`${label}: duplicate id "${id}"`);
      seen.add(id);
    }
  };
  dup('topics', topics.map((t) => t.id));
  dup('problems', problems.map((p) => p.id));
  dup('projects', projects.map((p) => p.id));
  dup('works', works.map((w) => w.id));

  /* -- topics -- */
  for (const t of topics) {
    if (t.parent && !topicIds.has(t.parent)) {
      errors.push(`topic "${t.id}": parent "${t.parent}" does not exist`);
    }
    if (!trackIds.has(t.track)) errors.push(`topic "${t.id}": unknown track "${t.track}"`);
    if (!phaseIds.has(t.phase)) errors.push(`topic "${t.id}": unknown phase "${t.phase}"`);
    for (const c of t.citations ?? []) {
      if (!workIds.has(c.workId)) errors.push(`topic "${t.id}": citation to unknown work "${c.workId}"`);
    }
    for (const s of t.subtopics) {
      for (const c of s.citations ?? []) {
        if (!workIds.has(c.workId)) {
          errors.push(`subtopic "${s.id}": citation to unknown work "${c.workId}"`);
        }
      }
    }
  }

  /* Cycle detection over the topic hierarchy. */
  const topicById = new Map(topics.map((t) => [t.id, t]));
  for (const t of topics) {
    const seen = new Set<string>([t.id]);
    let cur = t.parent;
    while (cur) {
      if (seen.has(cur)) {
        errors.push(`topic "${t.id}": parent chain forms a cycle at "${cur}"`);
        break;
      }
      seen.add(cur);
      cur = topicById.get(cur)?.parent;
    }
  }

  /* Exactly one root, or the layout has nothing to hang the tree from. */
  const roots = topics.filter((t) => !t.parent);
  if (roots.length !== 1) {
    errors.push(`expected exactly 1 root topic (no parent), found ${roots.length}: ${roots.map((r) => r.id).join(', ')}`);
  }

  /* -- problems: the cross-edges that make this a graph -- */
  for (const p of problems) {
    if (p.exercises.length === 0) {
      errors.push(`problem "${p.id}": exercises no topics — it would be an orphan node`);
    }
    for (const id of p.exercises) {
      if (!topicIds.has(id)) errors.push(`problem "${p.id}": exercises unknown topic "${id}"`);
    }
    for (const id of p.leadsTo ?? []) {
      if (!projectIds.has(id)) errors.push(`problem "${p.id}": leadsTo unknown project "${id}"`);
    }
    if (!phaseIds.has(p.phase)) errors.push(`problem "${p.id}": unknown phase "${p.phase}"`);
    for (const c of p.citations ?? []) {
      if (!workIds.has(c.workId)) errors.push(`problem "${p.id}": citation to unknown work "${c.workId}"`);
    }
  }

  /* -- projects -- */
  for (const pr of projects) {
    for (const id of pr.integrates) {
      if (!problemIds.has(id)) errors.push(`project "${pr.id}": integrates unknown problem "${id}"`);
    }
    if (!trackIds.has(pr.track)) errors.push(`project "${pr.id}": unknown track "${pr.track}"`);
    for (const c of pr.citations ?? []) {
      if (!workIds.has(c.workId)) errors.push(`project "${pr.id}": citation to unknown work "${c.workId}"`);
    }
  }

  /* -- phases -- */
  for (const ph of phases) {
    for (const id of ph.topics) {
      if (!topicIds.has(id)) errors.push(`phase "${ph.id}": unknown topic "${id}"`);
    }
    for (const id of ph.problems) {
      if (!problemIds.has(id)) errors.push(`phase "${ph.id}": unknown problem "${id}"`);
    }
    for (const id of ph.projects ?? []) {
      if (!projectIds.has(id)) errors.push(`phase "${ph.id}": unknown project "${id}"`);
    }
  }

  /* -- coverage warnings: promoted topics must not be orphaned -- */
  const touched = new Set(problems.flatMap((p) => p.exercises));
  for (const t of topics) {
    // Container topics legitimately have no problems of their own.
    const isContainer = topics.some((c) => c.parent === t.id);
    if (!isContainer && !touched.has(t.id)) {
      errors.push(
        `topic "${t.id}" is a leaf that no problem exercises — it would appear in the graph with no applied connection`,
      );
    }
  }

  return errors;
}

const errors = validate();
if (errors.length > 0) {
  const message = `Content validation failed (${errors.length}):\n  - ${errors.join('\n  - ')}`;
  if (import.meta.env.DEV) throw new Error(message);
  console.error(message);
}

/* -------------------------------------------------------------------------- */
/* Indexes                                                                     */
/* -------------------------------------------------------------------------- */

const topicById = new Map(topics.map((t) => [t.id, t]));
const problemById = new Map(problems.map((p) => [p.id, p]));
const projectById = new Map(projects.map((p) => [p.id, p]));
const phaseById = new Map(phases.map((p) => [p.id as PhaseId, p]));
const workById = new Map(works.map((w) => [w.id, w]));
const trackById = new Map(tracks.map((t) => [t.id as TrackId, t]));

/** topic id -> the problems that exercise it. The reverse of Problem.exercises. */
const problemsByTopic = new Map<string, typeof problems>();
for (const p of problems) {
  for (const topicId of p.exercises) {
    const list = problemsByTopic.get(topicId) ?? [];
    list.push(p);
    problemsByTopic.set(topicId, list);
  }
}

/** problem id -> the projects that integrate it. */
const projectsByProblem = new Map<string, typeof projects>();
for (const pr of projects) {
  for (const problemId of pr.integrates) {
    const list = projectsByProblem.get(problemId) ?? [];
    list.push(pr);
    projectsByProblem.set(problemId, list);
  }
}

/** work id -> every citation pointing into it, with a back-reference. */
const citationsByWork = new Map<string, CitationRef[]>();
const addCitations = (
  cites: { workId: string; label: string; page?: number; nameddest?: string; note?: string }[] | undefined,
  fromKind: CitationRef['fromKind'],
  fromId: string,
  fromTitle: string,
) => {
  for (const citation of cites ?? []) {
    const list = citationsByWork.get(citation.workId) ?? [];
    list.push({ citation, fromKind, fromId, fromTitle });
    citationsByWork.set(citation.workId, list);
  }
};

for (const t of topics) {
  addCitations(t.citations, 'topic', t.id, t.title);
  for (const s of t.subtopics) addCitations(s.citations, 'subtopic', t.id, `${t.title} — ${s.label}`);
}
for (const p of problems) addCitations(p.citations, 'problem', p.id, p.title);
for (const pr of projects) addCitations(pr.citations, 'project', pr.id, pr.title);

export const content: Content = {
  tracks,
  topics,
  problems,
  projects,
  phases,
  works,
  topicById,
  problemById,
  projectById,
  phaseById,
  workById,
  trackById,
  problemsByTopic,
  projectsByProblem,
  citationsByWork,
};

export const contentErrors = errors;

export * from './types';
