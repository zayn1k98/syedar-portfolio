// Who the site is about, and how it is organised. Edit copy here; components read from it.
// A null contact value renders as a marked placeholder and is left out of the structured data.

export const site = {
  name: "Syed Abdur Rahman",
  role: "Software Engineer",
  level: "SDE 3",
  location: "Bangalore, India",
  /**
   * The headline. Iteration 3 asked for the best line close to the original; the original itself was kept,
   * because the closing act ("The next thing to figure out.") and the footer ("Still figuring it out.") answer it.
   * ActOne.tsx sets it in three lines; keep the two in step.
   */
  tagline: "The Art of Figuring Things Out.",
  description:
    "Syed Abdur Rahman is a software engineer in Bangalore who builds mobile and web products with Flutter, Dart and TypeScript. Case studies, engineering notes and contact details.",
  /** PLACEHOLDER: set NEXT_PUBLIC_SITE_URL to the real domain before deploying. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  stack: {
    primary: ["Flutter", "Dart"],
    also: ["TypeScript", "React", "Next.js", "Node.js", "Firebase", "REST APIs", "AWS (Amplify, S3)", "payment gateways"],
    learning: ["NestJS"],
    practice: ["Provider, GetX and BLoC", "MVVM", "Agile and Scrum teams"],
  },
  openTo: ["New Zealand", "Ireland", "the Netherlands", "Germany"],
  contact: {
    email: null as string | null, // PLACEHOLDER
    linkedin: null as string | null, // PLACEHOLDER: full URL
    github: null as string | null, // PLACEHOLDER: full URL
    resume: null as string | null, // PLACEHOLDER: e.g. "/syed-abdur-rahman-resume.pdf" in /public
  },
};

/**
 * The acts, in order. Numerals are derived from position, so adding the career
 * timeline back ("journey", between "depth" and "contact") renumbers the rest.
 * The chapter index (right edge) and the phone's sheet are the section navigation: the index
 * names each act by `short`, the sheet by `title`, both with the numeral.
 */
export const acts = [
  { id: "story", title: "The Opening", short: "Story" },
  { id: "about", title: "The Person", short: "Person" },
  { id: "work", title: "The Work", short: "Work" },
  { id: "depth", title: "Beneath the Surface", short: "Beneath" },
  { id: "contact", title: "The Next Thing", short: "Next" },
] as const;

export type ActId = (typeof acts)[number]["id"];

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII"];
export const numeral = (id: ActId) => NUMERALS[acts.findIndex((a) => a.id === id)];
