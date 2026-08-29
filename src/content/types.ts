/* ---------------------------------------------------------------------------
   The content model.

   Everything in src/content/ is plain data with no React imports, so adding a
   topic or a problem never requires touching a component.

   The one field that matters most is `Problem.exercises`. It is what turns this
   from a tree into a graph: a real problem reaches up and touches several trunk
   topics at once, which a strict parent/child hierarchy cannot express.
--------------------------------------------------------------------------- */

export type TrackId = 'trunk' | 'market-data' | 'execution' | 'quant-infra' | 'frontier';

export type PhaseId = 'p0' | 'p1' | 'p2' | 'p3' | 'p4' | 'p5' | 'p6' | 'p7';

export type NodeKind = 'topic' | 'problem' | 'project';

/* -------------------------------------------------------------------------- */
/* Resources                                                                   */
/* -------------------------------------------------------------------------- */

export type WorkKind = 'book' | 'paper' | 'spec' | 'talk' | 'docs';

/** A book, paper, exchange specification, or talk you may hold locally. */
export interface Work {
  id: string;
  kind: WorkKind;
  title: string;
  author?: string;
  year?: number;
  /**
   * Path relative to `public/resources/`, e.g. `books/tlpi.pdf`.
   * Declared even when you do not have the file yet — the library page uses the
   * generated manifest to decide whether it actually exists on disk.
   */
  file?: string;
  /** Where to obtain it, shown when the file is missing. */
  source?: string;
  /**
   * printedPage + pageOffset = pdfPage.
   * Front matter means a book's printed page 42 is rarely PDF page 42, so
   * citations are written with the page number printed in the book and the
   * offset is applied once, here.
   */
  pageOffset?: number;
  note?: string;
}

/** A pointer into a specific place inside a Work. */
export interface Citation {
  workId: string;
  /** Page as printed in the work. Resolved through `Work.pageOffset`. */
  page?: number;
  /** PDF named destination, when a work exposes them. */
  nameddest?: string;
  /** Human label, e.g. "TLPI § 53.6 — futexes". */
  label: string;
  note?: string;
}

export type LinkKind = 'docs' | 'talk' | 'code' | 'spec' | 'article' | 'tool';

export interface ExternalLink {
  label: string;
  url: string;
  kind: LinkKind;
  note?: string;
}

/* -------------------------------------------------------------------------- */
/* Topics                                                                      */
/* -------------------------------------------------------------------------- */

export interface Subtopic {
  id: string;
  label: string;
  note?: string;
  citations?: Citation[];
}

export interface Topic {
  id: string;
  title: string;
  /** One line. This is what the node reveals on hover. */
  tagline: string;
  track: TrackId;
  /** Earliest phase where this is genuinely needed. */
  phase: PhaseId;
  /** Parent topic id, for the hierarchy edges. Root topics omit it. */
  parent?: string;
  subtopics: Subtopic[];
  /** Concrete capability statements — the exit condition for the topic. */
  whatGoodLooksLike: string[];
  /** Things people commonly get wrong here. Corrections live as data. */
  misconceptions?: string[];
  citations?: Citation[];
  links?: ExternalLink[];
}

/* -------------------------------------------------------------------------- */
/* Problems — the point of the site                                            */
/* -------------------------------------------------------------------------- */

export interface Problem {
  id: string;
  title: string;
  /** How it presents in production, before anyone knows the cause. */
  symptom: string;
  /** The actual mechanism. */
  whyItHappens: string;
  /** The small thing you build to feel it directly. */
  practiceSlice: string;
  /** Where it lands inside a real system. */
  integratedProject: string;
  /** Topic ids this problem pulls on. These are the graph's cross-edges. */
  exercises: string[];
  /** Project ids this problem feeds into. */
  leadsTo?: string[];
  phase: PhaseId;
  /** How you would know you had actually solved it. */
  measuredBy?: string[];
  citations?: Citation[];
  links?: ExternalLink[];
}

/* -------------------------------------------------------------------------- */
/* Projects                                                                    */
/* -------------------------------------------------------------------------- */

export interface Project {
  id: string;
  title: string;
  tagline: string;
  track: TrackId;
  phase: PhaseId;
  /** What the finished thing must actually do. */
  mustDo: string[];
  /** Problem ids this project integrates. */
  integrates: string[];
  /** How you know it is done rather than merely running. */
  acceptance: string[];
  citations?: Citation[];
  links?: ExternalLink[];
}

/* -------------------------------------------------------------------------- */
/* Phases                                                                      */
/* -------------------------------------------------------------------------- */

export interface Phase {
  id: PhaseId;
  ordinal: number;
  title: string;
  /** Effort range, not a calendar promise. */
  effort: string;
  intent: string;
  /** Why this phase has to come after the previous one. */
  whyHere: string;
  topics: string[];
  problems: string[];
  projects?: string[];
  exitCriteria: string[];
}

/* -------------------------------------------------------------------------- */
/* Tracks                                                                      */
/* -------------------------------------------------------------------------- */

export interface Track {
  id: TrackId;
  title: string;
  blurb: string;
}

/* -------------------------------------------------------------------------- */
/* Assembled content                                                           */
/* -------------------------------------------------------------------------- */

export interface Content {
  tracks: Track[];
  topics: Topic[];
  problems: Problem[];
  projects: Project[];
  phases: Phase[];
  works: Work[];

  topicById: Map<string, Topic>;
  problemById: Map<string, Problem>;
  projectById: Map<string, Project>;
  phaseById: Map<PhaseId, Phase>;
  workById: Map<string, Work>;
  trackById: Map<TrackId, Track>;

  /** Reverse index of `Problem.exercises`: topic id -> problems touching it. */
  problemsByTopic: Map<string, Problem[]>;
  /** Reverse index of `Project.integrates`: problem id -> projects using it. */
  projectsByProblem: Map<string, Project[]>;
  /** Every citation in the roadmap, grouped by the work it points into. */
  citationsByWork: Map<string, CitationRef[]>;
}

/** A citation plus a back-reference to whatever declared it. */
export interface CitationRef {
  citation: Citation;
  fromKind: NodeKind | 'phase' | 'subtopic';
  fromId: string;
  fromTitle: string;
}
