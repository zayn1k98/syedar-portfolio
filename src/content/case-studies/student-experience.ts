import { claims } from "../claims";
import type { CaseStudy } from "./types";

const users = claims.monthlyUsers.value;

export const studentExperience: CaseStudy = {
  slug: "student-experience",
  title: "Student Experience",
  hook: "What does it take to make learning accessible to thousands of students?",
  summary: `Engineering on a learning app used by more than ${users} students a month, and what that scale asks of a Flutter application.`,
  tags: ["Flutter", "Scale", "Education"],
  sections: {
    problem: {
      body: [
        "A learning app is only accessible if it works for the student with the oldest phone and the weakest connection in the class. At tens of thousands of students a month, that student is not an edge case. There are thousands of them.",
      ],
    },
    context: {
      body: [`More than ${users} students use the product every month.`],
      confirm: `${claims.monthlyUsers.note} Also: what the app does for a student, and Syed's role and time on it.`,
    },
    constraints: {
      body: [
        `At this size, small costs multiply. A screen that is slow is slow ${users} times. A rare crash stops being rare.`,
      ],
      confirm: "The real constraints: devices, connectivity, release cadence, team size.",
    },
    decisions: {
      body: [
        "The decisions that matter at this scale are rarely dramatic. Predictable state. Fewer round trips to the server. Screens that can draw with what they already have.",
      ],
      draft: true,
      confirm: "Replace with the decisions Syed actually made, and why.",
    },
    architecture: {
      body: [
        "A layered Flutter application: screens on top, a state layer beneath them, services that talk to the backend, and storage on both sides of the network.",
      ],
      confirm: "The diagram is a general shape, not this product's architecture. Replace it with the real one.",
    },
    implementation: {
      body: [],
      confirm: "Syed's contributions: features built, areas owned, problems fixed. Nothing is listed until Syed supplies it.",
    },
    outcome: {
      body: [`A product that more than ${users} students rely on each month.`],
      confirm: "Any measured change Syed's work produced: speed, stability, adoption.",
    },
    lessons: {
      body: [
        "Scale changes the meaning of small. A detail that would be a rounding error in a prototype becomes someone's whole experience of the product.",
      ],
      draft: true,
    },
  },
};

export const monthlyUsers = Number(users.replace(/\D/g, ""));
