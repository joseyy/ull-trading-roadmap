import { create } from 'zustand';
import type { PhaseId, TrackId } from '@/content/types';

/* ---------------------------------------------------------------------------
   Canvas state.

   Deliberately separate from React Flow's own node state: React Flow owns
   positions and viewport, this owns *intent* — what is hovered, what is focused,
   which view mode and filters are active. Keeping them apart is what lets the
   hover effect be a pure CSS concern that never touches layout.
--------------------------------------------------------------------------- */

export type ViewMode = 'foundations' | 'applied' | 'full';

export const viewModes: { id: ViewMode; label: string; hint: string }[] = [
  { id: 'foundations', label: 'Foundations', hint: 'Topics only — the learning tree.' },
  { id: 'applied', label: 'Applied', hint: 'Topics plus the real problems that exercise them.' },
  { id: 'full', label: 'Full', hint: 'Everything, including capstone projects.' },
];

interface GraphState {
  mode: ViewMode;
  hoveredId: string | null;
  focusedId: string | null;
  /** Empty set means "no filter", which is different from "none selected". */
  trackFilter: Set<TrackId>;
  /** Dim anything after this phase. null = show all at full strength. */
  phaseCeiling: PhaseId | null;
  searchOpen: boolean;

  setMode: (mode: ViewMode) => void;
  setHovered: (id: string | null) => void;
  setFocused: (id: string | null) => void;
  toggleTrack: (track: TrackId) => void;
  clearTracks: () => void;
  setPhaseCeiling: (phase: PhaseId | null) => void;
  setSearchOpen: (open: boolean) => void;
}

export const useGraphStore = create<GraphState>((set) => ({
  mode: 'applied',
  hoveredId: null,
  focusedId: null,
  trackFilter: new Set<TrackId>(),
  phaseCeiling: null,
  searchOpen: false,

  setMode: (mode) => set({ mode, hoveredId: null }),
  setHovered: (hoveredId) => set({ hoveredId }),
  setFocused: (focusedId) => set({ focusedId, hoveredId: null }),
  toggleTrack: (track) =>
    set((s) => {
      const next = new Set(s.trackFilter);
      if (next.has(track)) next.delete(track);
      else next.add(track);
      return { trackFilter: next };
    }),
  clearTracks: () => set({ trackFilter: new Set<TrackId>() }),
  setPhaseCeiling: (phaseCeiling) => set({ phaseCeiling }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
}));
