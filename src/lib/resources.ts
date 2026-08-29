import { useEffect, useState } from 'react';
import { content } from '@/content';
import type { Citation, Work } from '@/content/types';

/* ---------------------------------------------------------------------------
   Resource presence.

   `scripts/scan-resources.mjs` walks public/resources/ and writes manifest.json
   before dev and build. The app fetches it once and uses it to decide whether a
   citation becomes a live link into the reader or a muted "not held yet" chip
   with a source link.

   The whole roadmap has to read correctly against an empty resources folder,
   because that is the state it starts in.
--------------------------------------------------------------------------- */

export interface ManifestEntry {
  bytes: number;
  mtime: string;
}

export type Manifest = Record<string, ManifestEntry>;

let cached: Manifest | null = null;
let inflight: Promise<Manifest> | null = null;

export async function loadManifest(): Promise<Manifest> {
  if (cached) return cached;
  if (inflight) return inflight;

  inflight = fetch(`${import.meta.env.BASE_URL}resources/manifest.json`)
    .then((r) => (r.ok ? r.json() : {}))
    .then((m: Manifest) => {
      cached = m;
      return m;
    })
    .catch(() => {
      // No manifest is a normal state, not an error: it just means nothing has
      // been downloaded yet.
      cached = {};
      return cached;
    });

  return inflight;
}

export function useManifest(): { manifest: Manifest; loading: boolean } {
  const [manifest, setManifest] = useState<Manifest>(cached ?? {});
  const [loading, setLoading] = useState(cached === null);

  useEffect(() => {
    let alive = true;
    loadManifest().then((m) => {
      if (!alive) return;
      setManifest(m);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  return { manifest, loading };
}

export function isPresent(work: Work | undefined, manifest: Manifest): boolean {
  return Boolean(work?.file && manifest[work.file]);
}

/**
 * printedPage -> pdfPage.
 *
 * Citations are written with the page number printed in the book, because that
 * is what you can read off a physical copy or a reference. Front matter means
 * the PDF page is almost always different; `Work.pageOffset` bridges the two
 * and is set once per work when you obtain the file.
 */
export function resolvePdfPage(work: Work | undefined, citation: Citation): number | undefined {
  if (citation.page === undefined) return undefined;
  return citation.page + (work?.pageOffset ?? 0);
}

/** Route into the in-app reader for a citation. */
export function readerHref(citation: Citation, work: Work | undefined): string {
  const page = resolvePdfPage(work, citation);
  const params = new URLSearchParams();
  if (page !== undefined) params.set('page', String(page));
  if (citation.nameddest) params.set('dest', citation.nameddest);
  const qs = params.toString();
  return `/read/${citation.workId}${qs ? `?${qs}` : ''}`;
}

export function workFileUrl(work: Work): string {
  return `${import.meta.env.BASE_URL}resources/${work.file}`;
}

/** Every work, with presence resolved and citation back-references attached. */
export function libraryView(manifest: Manifest) {
  return content.works.map((work) => ({
    work,
    present: isPresent(work, manifest),
    entry: work.file ? manifest[work.file] : undefined,
    citations: content.citationsByWork.get(work.id) ?? [],
  }));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}
