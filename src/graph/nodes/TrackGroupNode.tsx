import { memo } from 'react';
import type { NodeProps, Node } from '@xyflow/react';
import type { TrackId } from '@/content/types';
import { useGraphStore } from '@/state/useGraphStore';
import './track-group-node.css';

export interface TrackGroupData extends Record<string, unknown> {
  track: TrackId;
  title: string;
  width: number;
  height: number;
}

export type TrackGroupNodeType = Node<TrackGroupData, 'trackGroup'>;

/**
 * The track region behind the nodes.
 *
 * Rendered as a normal React Flow node with a negative z-index and no pointer
 * events, rather than via `parentId`. Using parentId would make every child's
 * position relative to its group, which fights the absolute coordinates ELK
 * already produced.
 */
function TrackGroupNodeInner({ data }: NodeProps<TrackGroupNodeType>) {
  const trackFilter = useGraphStore((s) => s.trackFilter);
  const dimmed = trackFilter.size > 0 && !trackFilter.has(data.track);

  return (
    <div
      className="track-group"
      data-track={data.track}
      data-dimmed={dimmed || undefined}
      style={{ width: data.width, height: data.height }}
    >
      <span className="track-group__label">{data.title}</span>
    </div>
  );
}

export const TrackGroupNode = memo(TrackGroupNodeInner);
