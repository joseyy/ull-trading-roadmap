import type { Edge, Node } from '@xyflow/react';
import { content } from '@/content';
import type { PhaseId, TrackId } from '@/content/types';
import type { ViewMode } from '@/state/useGraphStore';

/* ---------------------------------------------------------------------------
   Content -> React Flow.

   Two edge families, drawn differently on purpose:

     hierarchy  topic -> child topic     solid, neutral
     applies    problem -> topic         dashed, track-coloured

   The dashed edges are the whole argument of this site: one problem reaching up
   to four unrelated trunk topics at once is something the original tree diagram
   physically could not draw.
--------------------------------------------------------------------------- */

export type RoadmapNodeKind = 'topic' | 'problem' | 'project';

export interface RoadmapNodeData extends Record<string, unknown> {
  kind: RoadmapNodeKind;
  id: string;
  title: string;
  tagline: string;
  track: TrackId;
  phase: PhaseId;
  /** Short lines revealed when the node grows on hover. */
  preview: string[];
  /** Counts shown on the resting chip. */
  badges: { problems?: number; topics?: number; projects?: number; resources?: number };
  /** True for topics with children — they read as section headers. */
  isContainer: boolean;
}

export type RoadmapNode = Node<RoadmapNodeData>;

/**
 * Layout footprint per kind.
 *
 * These are the dimensions ELK lays out with and React Flow routes edges to.
 * They never change — hover scales the node visually via a CSS transform on an
 * inner element, so the box ELK reserved stays exactly where it was and no edge
 * moves. The extra height beyond the resting chip is deliberate breathing room
 * so a 1.35x scale does not collide with a neighbour.
 */
export const NODE_SIZE: Record<RoadmapNodeKind, { width: number; height: number }> = {
  topic: { width: 260, height: 92 },
  problem: { width: 240, height: 84 },
  project: { width: 240, height: 84 },
};

const countResources = (
  citations?: { length: number },
  links?: { length: number },
): number => (citations?.length ?? 0) + (links?.length ?? 0);

export interface BuildOptions {
  mode: ViewMode;
}

export function buildGraph({ mode }: BuildOptions): { nodes: RoadmapNode[]; edges: Edge[] } {
  const nodes: RoadmapNode[] = [];
  const edges: Edge[] = [];

  const includeProblems = mode === 'applied' || mode === 'full';
  const includeProjects = mode === 'full';

  /* ------------------------------------------------------------- topics -- */
  for (const t of content.topics) {
    const children = content.topics.filter((c) => c.parent === t.id);
    const problems = content.problemsByTopic.get(t.id) ?? [];

    nodes.push({
      id: t.id,
      type: 'roadmap',
      position: { x: 0, y: 0 },
      data: {
        kind: 'topic',
        id: t.id,
        title: t.title,
        tagline: t.tagline,
        track: t.track,
        phase: t.phase,
        preview: t.subtopics.slice(0, 5).map((s) => s.label),
        badges: {
          topics: children.length || undefined,
          problems: includeProblems ? problems.length || undefined : undefined,
          resources: countResources(t.citations, t.links) || undefined,
        },
        isContainer: children.length > 0,
      },
      ...NODE_SIZE.topic,
    });

    if (t.parent) {
      edges.push({
        id: `h:${t.parent}->${t.id}`,
        source: t.parent,
        target: t.id,
        type: 'smoothstep',
        data: { family: 'hierarchy' },
        style: { stroke: 'var(--edge-hierarchy)', strokeWidth: 1.5 },
      });
    }
  }

  /* ----------------------------------------------------------- problems -- */
  if (includeProblems) {
    for (const p of content.problems) {
      const projects = content.projectsByProblem.get(p.id) ?? [];
      nodes.push({
        id: p.id,
        type: 'roadmap',
        position: { x: 0, y: 0 },
        data: {
          kind: 'problem',
          id: p.id,
          title: p.title,
          tagline: p.symptom,
          // A problem borrows the track of the first topic it exercises, so the
          // dashed edges leaving it read as "this pulls on the market-data side".
          track: content.topicById.get(p.exercises[0])?.track ?? 'trunk',
          phase: p.phase,
          preview: p.exercises
            .map((id) => content.topicById.get(id)?.title)
            .filter((x): x is string => Boolean(x)),
          badges: {
            topics: p.exercises.length,
            projects: includeProjects ? projects.length || undefined : undefined,
            resources: countResources(p.citations, p.links) || undefined,
          },
          isContainer: false,
        },
        ...NODE_SIZE.problem,
      });

      /* The cross-edges. */
      for (const topicId of p.exercises) {
        const track = content.topicById.get(topicId)?.track ?? 'trunk';
        edges.push({
          id: `a:${p.id}->${topicId}`,
          source: topicId,
          target: p.id,
          type: 'default',
          animated: false,
          data: { family: 'applies' },
          style: {
            stroke: `var(--track-${track})`,
            strokeWidth: 1.25,
            strokeDasharray: '4 4',
            opacity: 0.55,
          },
        });
      }
    }
  }

  /* ----------------------------------------------------------- projects -- */
  if (includeProjects) {
    for (const pr of content.projects) {
      nodes.push({
        id: pr.id,
        type: 'roadmap',
        position: { x: 0, y: 0 },
        data: {
          kind: 'project',
          id: pr.id,
          title: pr.title,
          tagline: pr.tagline,
          track: pr.track,
          phase: pr.phase,
          preview: pr.mustDo.slice(0, 4),
          badges: {
            problems: pr.integrates.length,
            resources: countResources(pr.citations, pr.links) || undefined,
          },
          isContainer: false,
        },
        ...NODE_SIZE.project,
      });

      for (const problemId of pr.integrates) {
        edges.push({
          id: `p:${problemId}->${pr.id}`,
          source: problemId,
          target: pr.id,
          type: 'default',
          data: { family: 'builds' },
          style: {
            stroke: `var(--track-${pr.track})`,
            strokeWidth: 1.25,
            opacity: 0.4,
          },
        });
      }
    }
  }

  return { nodes, edges };
}

/** Neighbours of a node in both directions — used for highlight and keyboard nav. */
export function neighboursOf(id: string, edges: Edge[]): { in: string[]; out: string[] } {
  const inbound: string[] = [];
  const outbound: string[] = [];
  for (const e of edges) {
    if (e.source === id) outbound.push(e.target);
    else if (e.target === id) inbound.push(e.source);
  }
  return { in: inbound, out: outbound };
}
