/* ---------------------------------------------------------------------------
   Progress tracking — the seam, not the feature.

   Nothing tracks progress today. What exists here is the interface every node
   and page already calls, plus a no-op implementation that reports 'none' for
   everything. `tokens.css` already carries the styling for all three states.

   To switch it on later: replace `noopStore` with a localStorage-backed store
   satisfying the same interface. Nothing else in the app has to change.
--------------------------------------------------------------------------- */

export type Status = 'none' | 'in-progress' | 'done';

export interface ProgressStore {
  statusOf(id: string): Status;
  setStatus(id: string, status: Status): void;
  noteFor(id: string): string | undefined;
  setNote(id: string, note: string): void;
  /** True when progress is actually being recorded — UI can hide affordances. */
  readonly enabled: boolean;
}

/**
 * Persistence sits behind this so that "localStorage today" does not preclude
 * a file, an export/import round trip, or a backend later.
 */
export interface StorageAdapter {
  read<T>(key: string): T | undefined;
  write<T>(key: string, value: T): void;
  remove(key: string): void;
}

export const localStorageAdapter: StorageAdapter = {
  read<T>(key: string): T | undefined {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? undefined : (JSON.parse(raw) as T);
    } catch {
      return undefined;
    }
  },
  write<T>(key: string, value: T): void {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* quota or private mode — progress is not important enough to throw over */
    }
  },
  remove(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

const noopStore: ProgressStore = {
  enabled: false,
  statusOf: () => 'none',
  setStatus: () => {},
  noteFor: () => undefined,
  setNote: () => {},
};

export function useProgress(): ProgressStore {
  return noopStore;
}
