import type { ElkNode, ElkExtendedEdge } from 'elkjs/lib/elk-api';
import type { Edge } from '@xyflow/react';
import { content } from '@/content';
import type { TrackId } from '@/content/types';
import { NODE_SIZE, type RoadmapNode } from './buildGraph';

/* ---------------------------------------------------------------------------
   Layout.

   Nodes are grouped into one ELK compound node per track, and ELK lays out
   inside each group before packing the groups themselves.

   This is not decoration — it is what makes the map usable. A flat layered
   layout of the same graph comes out roughly 9700x1200: an 8:1 ribbon that fits
   a 1600px viewport only at 0.17 zoom, which renders each node about 43px wide.
   Grouping produces ~3900x2300 (aspect 1.7, near-perfect for a widescreen
   canvas) with nodes around 100px at the same fit, and it makes each track read
   as a visible region rather than a colour you have to decode.

   Measured alternatives, for the record: `stress` and `force` are compact but
   produce 37-124 overlapping node pairs; `rectpacking` is compact and tidy but
   ignores edges entirely, so the structure becomes meaningless; `mrtree` is
   worse than layered at 23:1.

   Two other things worth knowing:

   1. ELK needs real width/height. React Flow measures nodes only after render,
      so relying on measured sizes means laying out against zeroes on the first
      paint. We hand ELK the fixed NODE_SIZE dimensions — which is also why the
      hover effect must never change them.

   2. elkjs bundles a GWT-compiled solver and is ~1.3MB, so it is imported on
      demand and the result is memoised per view mode.
--------------------------------------------------------------------------- */

type Elk = InstanceType<typeof import('elkjs/lib/elk.bundled.js').default>;
let elkPromise: Promise<Elk> | null = null;

function getElk(): Promise<Elk> {
  if (!elkPromise) {
    elkPromise = import('elkjs/lib/elk.bundled.js').then((m) => new m.default());
  }
  return elkPromise;
}

/** A laid-out track region, rendered behind the nodes. */
export interface GroupBox {
  id: string;
  track: TrackId;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutResult {
  nodes: RoadmapNode[];
  groups: GroupBox[];
}

/* Groups are packed left-to-right; each group stacks its own nodes downward. */
const rootOptions: Record<string, string> = {
  'elk.algorithm': 'layered',
  'elk.direction': 'RIGHT',
  'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  'elk.spacing.nodeNode': '70',
  'elk.layered.spacing.nodeNodeBetweenLayers': '90',
  'elk.aspectRatio': '1.7',
  'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
  'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
  'elk.edgeRouting': 'POLYLINE',
  'elk.padding': '[top=60,left=60,bottom=60,right=60]',
};

const groupOptions: Record<string, string> = {
  'elk.algorithm': 'layered',
  'elk.direction': 'DOWN',
  // Room at the top for the group's own label.
  'elk.padding': '[top=52,left=28,bottom=28,right=28]',
  'elk.spacing.nodeNode': '28',
  'elk.layered.spacing.nodeNodeBetweenLayers': '70',
};

/* Track order controls left-to-right reading: trunk first, then the tracks that
   build on it, then the frontier last — the same argument the roadmap makes. */
const TRACK_ORDER: TrackId[] = ['trunk', 'market-data', 'execution', 'quant-infra', 'frontier'];

const cache = new Map<string, LayoutResult>();

export async function layoutGraph(
  nodes: RoadmapNode[],
  edges: Edge[],
  cacheKey: string,
): Promise<LayoutResult> {
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const byTrack = new Map<TrackId, ElkNode[]>();
  for (const n of nodes) {
    const size = NODE_SIZE[n.data.kind];
    const list = byTrack.get(n.data.track) ?? [];
    list.push({ id: n.id, width: size.width, height: size.height });
    byTrack.set(n.data.track, list);
  }

  const children: ElkNode[] = TRACK_ORDER.filter((t) => byTrack.has(t)).map((track) => ({
    id: `grp:${track}`,
    layoutOptions: groupOptions,
    children: byTrack.get(track)!,
  }));

  const elkEdges: ElkExtendedEdge[] = edges.map((e) => ({
    id: e.id,
    sources: [e.source],
    targets: [e.target],
  }));

  const elk = await getElk();
  const result = await elk.layout({
    id: 'root',
    layoutOptions: rootOptions,
    children,
    edges: elkEdges,
  });

  /* ELK reports child coordinates relative to their parent group; React Flow
     wants absolute, so flatten one level down. */
  const positions = new Map<string, { x: number; y: number }>();
  const groups: GroupBox[] = [];

  for (const group of result.children ?? []) {
    const gx = group.x ?? 0;
    const gy = group.y ?? 0;
    const track = group.id.replace(/^grp:/, '') as TrackId;

    groups.push({
      id: group.id,
      track,
      title: content.trackById.get(track)?.title ?? track,
      x: gx,
      y: gy,
      width: group.width ?? 0,
      height: group.height ?? 0,
    });

    for (const child of group.children ?? []) {
      positions.set(child.id, { x: gx + (child.x ?? 0), y: gy + (child.y ?? 0) });
    }
  }

  const laid = nodes.map((n) => ({
    ...n,
    position: positions.get(n.id) ?? { x: 0, y: 0 },
  }));

  const out: LayoutResult = { nodes: laid, groups };
  cache.set(cacheKey, out);
  return out;
}

/** Centre point of a node, in flow coordinates. Used to drive the camera. */
export function centreOf(node: RoadmapNode): { x: number; y: number } {
  const size = NODE_SIZE[node.data.kind];
  return {
    x: node.position.x + size.width / 2,
    y: node.position.y + size.height / 2,
  };
}
