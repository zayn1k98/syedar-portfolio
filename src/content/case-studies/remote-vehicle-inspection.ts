import { claims } from "../claims";
import type { CaseStudy } from "./types";

export const vehicleInspection: CaseStudy = {
  slug: "remote-vehicle-inspection",
  title: "Remote Vehicle Inspection",
  hook: "Bringing physical inspection workflows into a dependable digital experience.",
  summary: `A guided inspection flow with photo and video capture, an AWS S3 upload pipeline built in MVVM, and ${claims.uploadImprovement.value} lower upload latency.`,
  tags: ["Flutter", "AWS S3", "MVVM", "Media pipeline"],
  sections: {
    problem: {
      body: [
        "A vehicle inspection is a physical routine. Walk around, look closely, record what you see. Doing it remotely means the phone has to carry all of that, and the photos and video have to actually arrive.",
      ],
      confirm: "Who carries out the inspection, and what it is used for.",
    },
    context: {
      body: [
        "An inspection only counts if the evidence is complete. One missing angle and someone has to go back to the vehicle. The app's job is to make the complete path the easy one.",
      ],
      confirm: "The product, the team, and Syed's role in it.",
    },
    constraints: {
      body: [
        "Media is heavy. An inspection produces a set of images and some video, captured on whatever phone and connection the person has. An upload that stalls halfway is worse than one that never started.",
      ],
      confirm: "Typical number and size of files, and the network conditions the app was built for.",
    },
    decisions: {
      body: [
        "Guide the inspection one step at a time, so nothing is skipped.",
        "Keep capture, file handling and upload out of the screens. With MVVM, a view binds to a view model and the media pipeline sits behind it. Files go to AWS S3. And upload speed is treated as part of the product, not as plumbing.",
      ],
      confirm: "How files reach S3 (pre-signed URLs, Amplify Storage or multipart upload), and any compression or transcoding step.",
    },
    architecture: {
      body: [
        "Three layers. The view shows the step and the progress. The view model owns the state of the inspection. Behind it, a media service captures, prepares and uploads each file.",
      ],
    },
    implementation: {
      body: [
        "The flow below is a working sketch of the idea. Capture each step and watch the line fill as the file goes up.",
      ],
    },
    outcome: {
      body: [`Upload latency came down by ${claims.uploadImprovement.value}.`],
      confirm: claims.uploadImprovement.note,
    },
    lessons: {
      body: [
        "A job people do with their hands needs an app that never asks them to repeat a step. In a media workflow, the reliability of the upload is the product.",
      ],
      draft: true,
    },
  },
};

/** Steps in the demo flow. Seconds are how long the simulated upload takes. */
export const inspectionSteps = [
  { id: "front", label: "Front", kind: "Photo", seconds: 1.2 },
  { id: "driver-side", label: "Driver side", kind: "Photo", seconds: 1.2 },
  { id: "rear", label: "Rear", kind: "Photo", seconds: 1.2 },
  { id: "passenger-side", label: "Passenger side", kind: "Photo", seconds: 1.2 },
  { id: "walk-around", label: "Walk-around", kind: "Video", seconds: 2.8 },
];
