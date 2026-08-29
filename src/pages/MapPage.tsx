import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  useReactFlow,
  type Edge,
  type Node,
  type NodeMouseHandler,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { content } from '@/content';
import { buildGraph, neighboursOf, type RoadmapNode as RNode } from '@/graph/buildGraph';
import { layoutGraph, centreOf } from '@/graph/layout';
import { RoadmapNode } from '@/graph/nodes/RoadmapNode';
import { TrackGroupNode } from '@/graph/nodes/TrackGroupNode';
import { useGraphStore, viewModes } from '@/state/useGraphStore';
import { SearchPalette } from '@/components/SearchPalette';
import './map-page.css';

/* nodeTypes must be a stable reference or React Flow remounts every node on
   each render, which would destroy hover state and animation continuity. */
const nodeTypes = { roadmap: RoadmapNode, trackGroup: TrackGroupNode };

const FOCUS_ZOOM = 1.15;

function Canvas() {
  const mode = useGraphStore((s) => s.mode);
  const setMode = useGraphStore((s) => s.setMode);
  const focusedId = useGraphStore((s) => s.focusedId);
  const setFocused = useGraphStore((s) => s.setFocused);
  const hoveredId = useGraphStore((s) => s.hoveredId);
  const trackFilter = useGraphStore((s) => s.trackFilter);
  const toggleTrack = useGraphStore((s) => s.toggleTrack);
  const searchOpen = useGraphStore((s) => s.searchOpen);
  const setSearchOpen = useGraphStore((s) => s.setSearchOpen);

  const { setCenter, fitView } = useReactFlow();
  const location = useLocation();
  const navigate = useNavigate();

  const [nodes, setNodes] = useState<RNode[]>([]);
  const [groupNodes, setGroupNodes] = useState<Node[]>([]);
  const [baseEdges, setBaseEdges] = useState<Edge[]>([]);
  const [ready, setReady] = useState(false);
  const didInitialFocus = useRef(false);

  /* -- build + lay out ---------------------------------------------------- */
  useEffect(() => {
    let alive = true;
    setReady(false);
    const { nodes: n, edges: e } = buildGraph({ mode });
    layoutGraph(n, e, mode).then(({ nodes: laid, groups }) => {
      if (!alive) return;
      setNodes(laid);
      setGroupNodes(
        groups.map((g) => ({
          id: g.id,
          type: 'trackGroup',
          position: { x: g.x, y: g.y },
          data: { track: g.track, title: g.title, width: g.width, height: g.height },
          draggable: false,
          selectable: false,
          focusable: false,
          // Behind everything, and inert — it is scenery, not a target.
          zIndex: -1,
          style: { pointerEvents: 'none' as const },
        })),
      );
      setBaseEdges(e);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [mode]);

  /* Group regions must come first so they paint behind the real nodes. */
  const allNodes = useMemo(() => [...groupNodes, ...nodes], [groupNodes, nodes]);

  /* -- URL hash is the source of truth for focus -------------------------- */
  const hashId = location.hash.replace(/^#/, '');

  useEffect(() => {
    setFocused(hashId || null);
  }, [hashId, setFocused]);

  const focusNode = useCallback(
    (id: string | null) => {
      navigate(id ? `/#${id}` : '/', { replace: false });
    },
    [navigate],
  );

  /* -- camera glide ------------------------------------------------------- */
  useEffect(() => {
    if (!ready || !focusedId) return;
    const node = nodes.find((n) => n.id === focusedId);
    if (!node) return;
    const { x, y } = centreOf(node);
    setCenter(x, y, { zoom: FOCUS_ZOOM, duration: 500 });
  }, [focusedId, nodes, ready, setCenter]);

  /* Fit once when the first layout lands, unless we are deep-linked. */
  useEffect(() => {
    if (!ready || didInitialFocus.current) return;
    didInitialFocus.current = true;
    if (!hashId) {
      window.setTimeout(() => fitView({ padding: 0.12, duration: 400 }), 0);
    }
  }, [ready, hashId, fitView]);

  /* Re-fit when the mode changes (new layout, different extent). */
  const prevMode = useRef(mode);
  useEffect(() => {
    if (prevMode.current === mode) return;
    prevMode.current = mode;
    if (ready && !focusedId) {
      window.setTimeout(() => fitView({ padding: 0.12, duration: 400 }), 0);
    }
  }, [mode, ready, focusedId, fitView]);

  /* -- edge emphasis ------------------------------------------------------ */
  const activeId = focusedId ?? hoveredId;

  const edges = useMemo(() => {
    if (!activeId) {
      return trackFilter.size === 0
        ? baseEdges
        : baseEdges.map((e) => ({ ...e, style: { ...e.style, opacity: 0.12 } }));
    }
    return baseEdges.map((e) => {
      const touches = e.source === activeId || e.target === activeId;
      return {
        ...e,
        zIndex: touches ? 10 : 0,
        style: {
          ...e.style,
          opacity: touches ? 0.95 : 0.06,
          strokeWidth: touches ? 2 : (e.style?.strokeWidth ?? 1.25),
        },
      };
    });
  }, [baseEdges, activeId, trackFilter]);

  /* -- keyboard ----------------------------------------------------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing =
        e.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA'].includes(e.target.tagName);

      if (e.key === 'Escape') {
        if (searchOpen) setSearchOpen(false);
        else if (focusedId) focusNode(null);
        return;
      }
      if (typing) return;

      if (e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (e.key === 'f') {
        fitView({ padding: 0.12, duration: 400 });
        return;
      }
      // Walk the graph from the focused node: down follows outgoing edges
      // (topic -> problem), up follows incoming (problem -> topic).
      if (focusedId && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault();
        const { in: inbound, out } = neighboursOf(focusedId, baseEdges);
        const next = e.key === 'ArrowDown' ? out[0] : inbound[0];
        if (next) focusNode(next);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusedId, focusNode, baseEdges, fitView, searchOpen, setSearchOpen]);

  /* Node clicks route through the URL so focus is deep-linkable and the back
     button walks your path through the map. */
  const onNodeClick: NodeMouseHandler = useCallback(
    (_e, node) => {
      focusNode(focusedId === node.id ? null : node.id);
    },
    [focusedId, focusNode],
  );

  const activeMode = viewModes.find((m) => m.id === mode);

  return (
    <div className="map">
      <ReactFlow
        nodes={allNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={onNodeClick}
        onPaneClick={() => focusNode(null)}
        minZoom={0.08}
        maxZoom={2.5}
        proOptions={{ hideAttribution: true }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnScroll
        selectionOnDrag={false}
        zoomOnDoubleClick={false}
        className={focusedId ? 'is-focused' : undefined}
      >
        <Background variant={BackgroundVariant.Dots} gap={28} size={1} color="var(--border)" />
        <Controls showInteractive={false} position="bottom-left" />
        <MiniMap
          pannable
          zoomable
          position="bottom-right"
          // Group regions would dominate the minimap as solid blocks, so only
          // the real nodes get a colour.
          nodeColor={(n) =>
            n.type === 'trackGroup'
              ? 'transparent'
              : `var(--track-${(n.data as RNode['data']).track})`
          }
          maskColor="rgba(11,15,20,0.75)"
          className="map__minimap"
        />
      </ReactFlow>

      {!ready && <div className="map__loading">Laying out the graph…</div>}

      {/* -- chrome ---------------------------------------------------------- */}
      <header className="map__title">
        <h1>
          Ultra-low-latency <span>trading systems</span>
        </h1>
        <p>
          {content.topics.length} topics · {content.problems.length} real problems ·{' '}
          {content.projects.length} projects
        </p>
        <nav className="map__nav">
          <Link to="/phases">Phases</Link>
          <Link to="/library">Library</Link>
          <button onClick={() => setSearchOpen(true)}>
            Search <kbd>/</kbd>
          </button>
        </nav>
      </header>

      <div className="map__modes">
        <div className="map__mode-row">
          {viewModes.map((m) => (
            <button
              key={m.id}
              className={`map__mode${mode === m.id ? ' is-active' : ''}`}
              onClick={() => setMode(m.id)}
              title={m.hint}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="map__mode-hint">{activeMode?.hint}</p>

        <div className="map__tracks">
          {content.tracks.map((t) => (
            <button
              key={t.id}
              data-track={t.id}
              className={`map__track${trackFilter.has(t.id) ? ' is-on' : ''}`}
              onClick={() => toggleTrack(t.id)}
              title={t.blurb}
            >
              <i aria-hidden />
              {t.title}
            </button>
          ))}
        </div>
      </div>

      <div className="map__legend">
        <span>
          <svg width="26" height="8" aria-hidden>
            <line x1="0" y1="4" x2="26" y2="4" stroke="var(--edge-hierarchy)" strokeWidth="2" />
          </svg>
          contains
        </span>
        <span>
          <svg width="26" height="8" aria-hidden>
            <line
              x1="0"
              y1="4"
              x2="26"
              y2="4"
              stroke="var(--fg-muted)"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
          </svg>
          real problem exercises this topic
        </span>
      </div>

      {searchOpen && <SearchPalette onPick={(id) => focusNode(id)} />}
    </div>
  );
}

export function MapPage() {
  return (
    <ReactFlowProvider>
      <Canvas />
    </ReactFlowProvider>
  );
}
