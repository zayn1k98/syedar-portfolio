// Copy for the home page, act by act. Components read from here.
//
// Anything written in the first person below is a DRAFT: it was composed from the facts in
// the brief because no personal writing was supplied. The page marks it as a draft. Replace
// the text here with Syed's own words and delete the matching `draft` flag.

import { claims } from "./claims";

export const person = {
  draft: true,
  heading: "Most problems arrive as a tangle.",
  paragraphs: [
    "A screen that takes too long to load. A feature that has to work with no signal. A physical routine that has to survive becoming an app.",
    "The part I like is the middle. Not the first idea and not the launch, but the stretch where you pull on one thread and find out what it is attached to.",
    "I would rather ask the obvious question than build the wrong thing well.",
  ],
  // "In brief": plain words first, the toolkit behind a disclosure for readers who want it.
  // Not in the first person. Every fact is supplied; the wording was written for the site.
  brief: {
    lead: ["A software engineer in ", "Bangalore", " who builds apps for ", "phones and the web", "."],
    workLead: "So far:",
    /** One plain phrase per case study, each a link to it. */
    work: [
      { slug: "student-experience", text: "a learning app for students" },
      { slug: "driver-identity-verification", text: "a face check that works without a signal" },
      { slug: "alumni-connect", text: "a place for alumni to talk in real time" },
      { slug: "remote-vehicle-inspection", text: "a way to inspect a vehicle from a distance" },
    ],
    toolkitLabel: "The toolkit, for those who want it",
  },
};

export const work = {
  heading: "Four problems, worked through.",
  intro:
    "Each of these began as a question. The case studies follow it to an answer: what the problem was, what stood in the way, what was decided and what was built.",
  /** One line of proof per case study, shown in the index. Values come from the claims register. */
  facts: {
    "student-experience": { text: `${claims.monthlyUsers.value}+ students a month`, verify: true },
    "driver-identity-verification": { text: "Runs on the phone, offline", verify: false },
    "alumni-connect": { text: `Loads ${claims.loadImprovement.value} sooner`, verify: true },
    "remote-vehicle-inspection": { text: `${claims.uploadImprovement.value} lower upload latency`, verify: true },
  } as Record<string, { text: string; verify: boolean }>,
};

export const depth = {
  heading: "How it holds together.",
  intro:
    "The interesting decisions in software are rarely on the screen. They are in what happens when the network drops, when the person is faster than the server, and when the requirements change after the code is written.",
  diagramNote:
    "Each dot is a part and each line is something it depends on. The heavy line is one request finding its way down. This is a general shape for a client and the services behind it, not the architecture of any one product.",
  /** Top of the stack first. */
  layers: [
    {
      id: "client",
      name: "Interface",
      body: "What the person touches. Kept thin: it draws state and reports intent, and knows nothing about where the data comes from.",
    },
    {
      id: "state",
      name: "State",
      body: "The one place the interface reads from: what is true right now, what is still pending, and what has failed.",
    },
    {
      id: "services",
      name: "Services",
      body: "The code that talks to the outside world: API clients, on-device models, queues. Offline and retry behaviour lives here.",
    },
    {
      id: "backend",
      name: "Backend",
      body: "APIs, authentication and the rules of the business. The source of truth, when it can be reached.",
    },
    {
      id: "storage",
      name: "Storage",
      body: "Where data rests on each side of the network: on the device, and on the server.",
    },
  ],
  essaysDraft: true,
  essays: [
    {
      id: "offline",
      title: "Assume the network will fail.",
      from: "driver-identity-verification",
      body: [
        "If a feature only works on a good connection, it does not work where it is needed. So the work happens as close to the person as it can, and the server is there for the cases the device cannot settle.",
        "Building it this way round changes what failure means. Losing signal becomes a normal state, not an error.",
      ],
    },
    {
      id: "optimistic",
      title: "Show the result, then confirm it.",
      from: "alumni-connect",
      body: [
        "An action should feel finished the moment it is taken. The interface commits to the result straight away and the server confirms afterwards.",
        "The real work is in the unhappy path: what something looks like while it is unconfirmed, and what happens if the confirmation never comes.",
      ],
    },
    {
      id: "mvvm",
      title: "Keep each part ignorant of the rest.",
      from: "remote-vehicle-inspection",
      body: [
        "A screen should not know how a file reaches storage. When each layer knows only its neighbour, capture, processing and upload can all change without the interface noticing.",
        "That separation is what makes a system testable, and replaceable when the requirements change.",
      ],
    },
  ],
};

// Supplied by Syed in iteration 3 and used as given. Not a draft.
export const closing = {
  heading: "The next thing to figure out.",
  paragraphs: [
    "If you're working on something, or you have a problem that's still a tangle, I'd like to hear about it.",
    "Whether it's a question, a project, or just a conversation about how things work, my inbox is open.",
  ],
  contactLabel: "Get in touch",
  /** Follows the location in the contact block. */
  reach: "Happy to talk across time zones.",
  lastLine: "Still figuring it out.",
};
