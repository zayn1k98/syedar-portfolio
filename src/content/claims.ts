// Every factual claim and number on the site, with where it came from.
// Pages read values from here, and `npm run docs:verify` writes docs/VERIFICATION.md from it,
// so the site and the sheet cannot drift apart.
//
// status "supplied": stated by Syed in the brief. Still worth a read before publishing.
// status "verify":   must be confirmed (and usually given a baseline) before publishing.
// status "public":   a published technical fact, with its reference.
// status "withheld": known from the brief but deliberately not on the site yet.

export type Claim = {
  claim: string;
  value?: string;
  status: "supplied" | "verify" | "public" | "withheld";
  source: string;
  where: string;
  note?: string;
};

const BRIEF = "Supplied by Syed in the build brief";
const ORIGINAL = "Original creative brief (writing-block.md)";

export const claims = {
  name: { claim: "Name", value: "Syed Abdur Rahman", status: "supplied", source: BRIEF, where: "Everywhere" },
  location: { claim: "Based in", value: "Bangalore, India", status: "supplied", source: BRIEF, where: "Home (Acts I, II, V), structured data" },
  role: { claim: "Role and level", value: "Software Engineer, SDE 3", status: "supplied", source: BRIEF, where: "Home (Acts I, II), structured data (role only)" },
  stack: {
    claim: "Technologies",
    value: "Flutter, Dart; TypeScript, React, Next.js, Node.js, Firebase, REST APIs, AWS (Amplify, S3), payment gateways; Provider, GetX, BLoC; MVVM; Agile and Scrum; learning NestJS",
    status: "supplied",
    source: BRIEF,
    where: "Home (Act I; Act II under \"The toolkit\"), structured data",
  },
  openTo: {
    claim: "Open to roles abroad",
    value: "New Zealand, Ireland, the Netherlands, Germany; remote",
    status: "supplied",
    source: BRIEF,
    where: "Not shown since iteration 3, at Syed's request (kept in src/content/site.ts)",
  },
  year: {
    claim: "Year in the footer",
    value: "2026",
    status: "public",
    source: "The calendar year the site was built. Syed asked for a year in the footer in iteration 3 and did not give the value",
    where: "Home (footer)",
    note: "Update when the site is revised in a later year.",
  },
  monthlyUsers: {
    claim: "Monthly users of the student product",
    value: "61,000",
    status: "verify",
    source: `${ORIGINAL}, described there as "verified"; marked [VERIFY] in the build brief`,
    where: "Home (Act III index), /work/student-experience",
    note: "Confirm the figure, the period it covers, and that it may be published.",
  },
  embeddingDimensions: {
    claim: "Size of the face representation",
    value: "128",
    status: "supplied",
    source: BRIEF,
    where: "/work/driver-identity-verification",
  },
  blazeFaceLandmarks: {
    claim: "Landmarks BlazeFace returns with each detected face",
    value: "6",
    status: "public",
    source: "Bazarevsky et al., “BlazeFace: Sub-millisecond Neural Face Detection on Mobile GPUs”, 2019",
    where: "/work/driver-identity-verification (pipeline, step 2)",
    note: "True of the published model. Confirm the app used the standard model output.",
  },
  loadImprovement: {
    claim: "Loading time removed in Alumni Connect",
    value: "about eight seconds",
    status: "verify",
    source: `${ORIGINAL}; marked [VERIFY] in the build brief`,
    where: "Home (Act III index), /work/alumni-connect",
    note: "Needs the baseline, the new figure, which screen, what changed and how it was measured.",
  },
  uploadImprovement: {
    claim: "Upload latency reduction in Remote Vehicle Inspection",
    value: "about 20%",
    status: "verify",
    source: `${ORIGINAL}; marked [VERIFY] in the build brief`,
    where: "Home (Act III index), /work/remote-vehicle-inspection",
    note: "Needs the baseline, what changed and how latency was measured.",
  },
  employment: {
    claim: "Employers, titles and dates",
    status: "withheld",
    source: BRIEF,
    where: "Not on the site",
    note: "Left out at Syed's request on 7 Dec 2026. No employer or client is named anywhere, and the case studies are not attributed.",
  },
  otherWork: {
    claim: "infinipoint.ai website and dashboard; NestJS kanban APIs; open-source Flutter package fixes (12 to 13 issues)",
    status: "withheld",
    source: BRIEF,
    where: "Not on the site",
    note: "Each is marked [VERIFY] in the brief. Add to the Related work block once confirmed.",
  },
} satisfies Record<string, Claim>;
