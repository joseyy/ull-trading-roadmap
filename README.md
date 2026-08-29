# Ultra-Low-Latency Trading Systems — Roadmap

A local, offline-first knowledge graph for becoming the engineer who designs the
C++ systems HFT and quant-infrastructure teams run on.

The main page is the whole point: a pan/zoom graph where every trunk topic is
cross-linked to the **real production problems** that exercise it. That link is
what the original tree diagram could not draw — one problem like feed
normalisation reaches up and touches C++, concurrency, protocols and data systems
at the same time.

## Running it

Needs **Node 22+** (there is a `.nvmrc`).

```bash
nvm use          # picks up .nvmrc -> 22
npm install
npm run dev      # http://localhost:5173
```

`npm run build && npm run preview` for the production build.

## Using the map

| Action | What happens |
| --- | --- |
| Hover a node | It grows in place, revealing its tagline and main subtopics. Connected edges light up; everything else dims. |
| Click a node | The camera glides to centre it and the node expands into a tabbed detail card. |
| Click a related item inside a card | The camera re-focuses onto that node — walk topic → problem → topic without leaving the canvas. |
| <kbd>/</kbd> | Search palette across topics, problems and projects. |
| <kbd>↑</kbd> <kbd>↓</kbd> | With a node focused, step along its edges. |
| <kbd>f</kbd> | Fit the whole graph. |
| <kbd>Esc</kbd> | Unfocus. |

Focus lives in the URL hash (`/#seqlock-publish`), so any node is bookmarkable
and the back button walks your path through the map.

**View modes** — *Foundations* (topics only), *Applied* (topics + the problems
that exercise them, the default), *Full* (adds capstone projects).

## Adding content

Everything lives in `src/content/` as plain TypeScript data — no React, no JSX.
Adding a topic or problem never requires touching a component.

| File | Holds |
| --- | --- |
| `types.ts` | The model. `Problem.exercises` is the field that makes this a graph. |
| `topics.ts` | Trunk topics and track areas, with subtopics and misconceptions. |
| `problems.ts` | Real problems: symptom → mechanism → practice slice → integrated project. |
| `projects.ts` | Capstones and their acceptance criteria. |
| `phases.ts` | The study sequence, with exit criteria. |
| `library.ts` | Books, papers and specs — declared whether or not you hold the file. |
| `index.ts` | Assembly plus a validator that **throws in dev** on any bad id. |

The validator is deliberate: with 27 problems referencing topics by string,
a typo would otherwise silently drop an edge, and a missing line in a 65-node
graph is invisible.

```bash
npm run check      # runs the validator + prints graph stats
npm run typecheck
```

`npm run check` currently reports 28 topics, 27 problems, 10 projects, 36 works,
**107 problem→topic cross-edges**, and 84 citations — with every problem touching
at least three topics.

## Resources and the PDF reader

`public/resources/` is gitignored — personal and copyrighted material stays out
of version control.

1. Declare the work in `src/content/library.ts` with a `file` path.
2. Drop the PDF at `public/resources/<that path>`.
3. Run `npm run scan` and reload the page. (`predev`/`prebuild` run it too, so a
   dev-server restart also works — but the scan alone is enough, since the
   manifest is served straight from `public/`.)

Every citation to that work across the site becomes a link into the built-in
reader at `/read/:workId?page=N`, whose sidebar lists **every** roadmap citation
into that book so you can hop between the passages that matter.

Until then, citations render as muted "get it ↗" chips — the roadmap reads
correctly against an empty resources folder, which is where it starts.

**Page numbers.** Citations use the page printed *in the work*. Front matter
means that is rarely the PDF page, so each `Work` carries a `pageOffset`
(`printed + offset = pdfPage`). You do not have to work it out by hand:

```bash
npm run outline -- williams-concurrency --offset
#  592 pages · outline: 27 entries
#  pageOffset: 23  (13/13 samples)
```

It samples folios from headers and footers across the book and takes the mode.
Treat a `LOW CONFIDENCE` warning seriously — a single sample is usually a
chapter number misread as a folio.

## Section links without reading the book

`npm run outline` reads a PDF's **bookmark tree** — structural metadata in the
document catalog, not content. It costs the same few object lookups whether the
book is 50 pages or 1500, and resolves every entry to a page number.

```bash
npm run outline -- ostep --depth 2            # print the tree
npm run outline -- ostep --offset --cite      # paste-ready Citation entries
npm run outline -- ostep --citeDepth 1        # cite chapters, not just parts
npm run outline -- --all --json               # sidecars for every held work
```

`--cite` emits **printed** pages, subtracting `pageOffset` from the PDF pages the
outline reports — otherwise the reader would add the offset a second time and
every citation would land tens of pages late.

The reader also reads the outline live, so its **Contents** tab is a jumpable
table of contents for any book you add, with no transcription. A PDF with no
bookmark tree disables that tab rather than breaking; for those you need the
ToC pages instead.

**On partial loading.** The reader passes `disableAutoFetch`, which only helps
for *linearized* ("web-optimized") PDFs — none of the current library is. It
does not matter: served from localhost, the 592-page 6.5MB Williams book opens in
~100ms and any subsequent page jump is ~2ms. Partial loading is a bandwidth
optimisation and this deployment has no network to optimise. If that ever
changes, `qpdf --linearize` on the PDFs would make it real.

## Progress tracking

Not built. `src/state/useProgress.ts` ships the interface and a no-op store;
every node already calls `statusOf(id)` and `tokens.css` already styles all
three states. Switching it on means replacing one implementation.

## Layout

`src/graph/layout.ts` runs ELK's layered algorithm with **one compound node per
track**, so ELK lays out inside each track region before packing the regions.

That grouping is not decoration. Measured on this graph:

| Layout | Extent | Aspect | Node width at fit | Overlaps |
| --- | --- | --- | --- | --- |
| flat layered DOWN | 9652×1209 | 8.0 : 1 | 43px | 0 |
| flat layered RIGHT | 2062×3626 | 0.6 : 1 | 65px | 0 |
| `stress` | 1512×1213 | 1.2 : 1 | 193px | **90** |
| `rectpacking` | 1785×931 | 1.9 : 1 | 233px | 0 (ignores edges) |
| **grouped RIGHT/DOWN** | **3826×2275** | **1.7 : 1** | **103px** | **0** |

The flat layered layout is an 8:1 ribbon that fits a 1600px viewport only at
0.17 zoom. `stress` is compact but stacks 90 pairs of nodes on top of each
other; `rectpacking` is tidy but discards the edges, which is the whole point of
the graph. Grouping gives a near-widescreen aspect ratio, readable nodes, no
overlaps, and makes each track legible as a region.

Node dimensions must stay fixed — the hover-grow effect is a CSS `transform` on
an inner element precisely so the layout box React Flow anchors edges to never
moves. Change the outer size on hover and every attached edge visibly snaps to a
new path.

## Legacy

`legacy/` holds the original markdown, SVG and single-file HTML versions. They
are archived for reference, not maintained — `src/content/` is the source of
truth and contains a corrected and substantially expanded version of that
material.
