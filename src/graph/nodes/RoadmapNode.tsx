import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { useGraphStore } from '@/state/useGraphStore';
import { useProgress } from '@/state/useProgress';
import { NODE_SIZE, type RoadmapNode as RoadmapNodeType } from '../buildGraph';
import { FocusedCard } from '@/components/FocusedCard';
import './roadmap-node.css';

/* ---------------------------------------------------------------------------
   The three node states.

   Resting   compact chip: title, track bar, counts
   Hovered   the same chip scaled up, revealing tagline and preview lines
   Focused   the chip is replaced by a large detail card; camera has centred it

   The critical rule is that hover NEVER changes the node's layout box. The
   outer div is fixed at NODE_SIZE and is what React Flow measures and routes
   edges to; the inner card is absolutely centred inside it and grows via a CSS
   transform. Change the outer size on hover instead and every attached edge
   visibly snaps to a new path — the classic React Flow jank.
--------------------------------------------------------------------------- */

type Visual = 'resting' | 'hovered' | 'dimmed' | 'focused' | 'neighbour';

function RoadmapNodeInner({ data }: NodeProps<RoadmapNodeType>) {
  const hoveredId = useGraphStore((s) => s.hoveredId);
  const focusedId = useGraphStore((s) => s.focusedId);
  const trackFilter = useGraphStore((s) => s.trackFilter);
  const setHovered = useGraphStore((s) => s.setHovered);
  const setFocused = useGraphStore((s) => s.setFocused);
  const { statusOf } = useProgress();

  const size = NODE_SIZE[data.kind];

  let visual: Visual = 'resting';
  if (focusedId === data.id) visual = 'focused';
  else if (focusedId) visual = 'dimmed';
  else if (hoveredId === data.id) visual = 'hovered';
  else if (hoveredId) visual = 'dimmed';

  // Track filter dims rather than removes, so you never lose your bearings on
  // the map — the shape of the whole graph stays stable while you narrow focus.
  const filteredOut = trackFilter.size > 0 && !trackFilter.has(data.track);
  if (filteredOut && visual !== 'focused') visual = 'dimmed';

  const badges = data.badges;

  return (
    <div
      className="rm-node"
      style={{ width: size.width, height: size.height }}
      data-track={data.track}
      data-kind={data.kind}
      data-visual={visual}
      data-status={statusOf(data.id)}
      onMouseEnter={() => !focusedId && setHovered(data.id)}
      onMouseLeave={() => setHovered(null)}
      onClick={(e) => {
        e.stopPropagation();
        setFocused(focusedId === data.id ? null : data.id);
      }}
      role="button"
      tabIndex={0}
      aria-label={`${data.title} — ${data.kind}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setFocused(focusedId === data.id ? null : data.id);
        }
      }}
    >
      <Handle type="target" position={Position.Top} className="rm-node__handle" />
      <Handle type="source" position={Position.Bottom} className="rm-node__handle" />

      {visual === 'focused' ? (
        <FocusedCard id={data.id} kind={data.kind} track={data.track} />
      ) : (
        <div className="rm-node__card" style={{ width: size.width }}>
          <span className="rm-node__rail" aria-hidden />

          <div className="rm-node__head">
            {data.kind === 'problem' && <span className="rm-node__glyph" aria-hidden>▲</span>}
            {data.kind === 'project' && <span className="rm-node__glyph" aria-hidden>◆</span>}
            <span className="rm-node__title">{data.title}</span>
          </div>

          <div className="rm-node__badges">
            {badges.topics ? <span>{badges.topics} topics</span> : null}
            {badges.problems ? <span>{badges.problems} problems</span> : null}
            {badges.projects ? <span>{badges.projects} projects</span> : null}
            {badges.resources ? <span>{badges.resources} refs</span> : null}
          </div>

          {/* Revealed on hover. Present in the DOM at all times so the reveal is
              a pure CSS transition with no React work on mouse move. */}
          <div className="rm-node__reveal">
            <p className="rm-node__tagline">{data.tagline}</p>
            {data.preview.length > 0 && (
              <ul className="rm-node__preview">
                {data.preview.slice(0, 5).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
            <span className="rm-node__hint">click to open</span>
          </div>
        </div>
      )}
    </div>
  );
}

export const RoadmapNode = memo(RoadmapNodeInner);
