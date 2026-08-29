import { useEffect, useMemo, useRef, useState } from 'react';
import { content } from '@/content';
import { useGraphStore } from '@/state/useGraphStore';
import type { TrackId } from '@/content/types';
import './search-palette.css';

interface Entry {
  id: string;
  title: string;
  sub: string;
  kind: 'topic' | 'problem' | 'project';
  track: TrackId;
  haystack: string;
}

/* Built once — the content is static, so there is no reason to rebuild the
   index on every keystroke or every open. */
const entries: Entry[] = [
  ...content.topics.map((t) => ({
    id: t.id,
    title: t.title,
    sub: t.tagline,
    kind: 'topic' as const,
    track: t.track,
    haystack: [t.title, t.tagline, ...t.subtopics.map((s) => s.label)].join(' ').toLowerCase(),
  })),
  ...content.problems.map((p) => ({
    id: p.id,
    title: p.title,
    sub: p.symptom,
    kind: 'problem' as const,
    track: content.topicById.get(p.exercises[0])?.track ?? ('trunk' as TrackId),
    haystack: [p.title, p.symptom, p.whyItHappens].join(' ').toLowerCase(),
  })),
  ...content.projects.map((p) => ({
    id: p.id,
    title: p.title,
    sub: p.tagline,
    kind: 'project' as const,
    track: p.track,
    haystack: [p.title, p.tagline, ...p.mustDo].join(' ').toLowerCase(),
  })),
];

export function SearchPalette({ onPick }: { onPick: (id: string) => void }) {
  const setSearchOpen = useGraphStore((s) => s.setSearchOpen);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 12);
    // Title matches rank above body matches — searching "seqlock" should land
    // on the seqlock problem, not on every topic that mentions it in passing.
    const scored = entries
      .filter((e) => e.haystack.includes(q))
      .map((e) => ({ e, score: e.title.toLowerCase().includes(q) ? 0 : 1 }))
      .sort((a, b) => a.score - b.score || a.e.title.localeCompare(b.e.title));
    return scored.slice(0, 24).map((s) => s.e);
  }, [query]);

  useEffect(() => setIndex(0), [query]);

  const close = () => setSearchOpen(false);
  const pick = (id: string) => {
    onPick(id);
    close();
  };

  return (
    <div className="palette__backdrop" onClick={close}>
      <div className="palette" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          className="palette__input"
          placeholder="Search topics, problems, projects…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setIndex((i) => Math.min(i + 1, results.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setIndex((i) => Math.max(i - 1, 0));
            } else if (e.key === 'Enter' && results[index]) {
              e.preventDefault();
              pick(results[index].id);
            }
          }}
        />
        <div className="palette__results">
          {results.length === 0 && <p className="palette__empty">Nothing matches “{query}”.</p>}
          {results.map((r, i) => (
            <button
              key={r.id}
              data-track={r.track}
              className={`palette__row${i === index ? ' is-active' : ''}`}
              onMouseEnter={() => setIndex(i)}
              onClick={() => pick(r.id)}
            >
              <span className="palette__kind">{r.kind}</span>
              <span className="palette__text">
                <span className="palette__title">{r.title}</span>
                <span className="palette__sub">{r.sub}</span>
              </span>
            </button>
          ))}
        </div>
        <footer className="palette__foot">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> navigate
          </span>
          <span>
            <kbd>↵</kbd> focus on map
          </span>
          <span>
            <kbd>Esc</kbd> close
          </span>
        </footer>
      </div>
    </div>
  );
}
