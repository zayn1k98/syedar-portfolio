// Every case study tells the same eight things, in its own layout.

export const SECTION_KEYS = [
  "problem",
  "context",
  "constraints",
  "decisions",
  "architecture",
  "implementation",
  "outcome",
  "lessons",
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

export const SECTION_LABELS: Record<SectionKey, string> = {
  problem: "The problem",
  context: "The context",
  constraints: "The constraints",
  decisions: "The decisions",
  architecture: "The architecture",
  implementation: "The implementation",
  outcome: "The outcome",
  lessons: "What I took from it",
};

export type Section = {
  /** Paragraphs. Written only from facts Syed supplied. */
  body: string[];
  /** Specifics still needed before this section is final. Shown on the page as a proof mark. */
  confirm?: string;
  /** True when the paragraphs are a draft in Syed's voice, not yet written or approved by Syed. */
  draft?: boolean;
};

export type CaseStudy = {
  slug: string;
  title: string;
  /** The question the story opens with. */
  hook: string;
  /** One sentence for metadata and the work index. */
  summary: string;
  tags: string[];
  sections: Record<SectionKey, Section>;
};
