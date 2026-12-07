import { claims } from "../claims";
import type { CaseStudy } from "./types";

const dims = claims.embeddingDimensions.value;

export const driverIdentity: CaseStudy = {
  slug: "driver-identity-verification",
  title: "Driver Identity Verification",
  hook: "What happens when a system needs to recognise someone without depending on the internet?",
  summary: `Offline-first face verification for drivers: BlazeFace detection, a ${dims}-dimensional face representation, on-device matching with TensorFlow Lite, and an API fallback.`,
  tags: ["Flutter", "TensorFlow Lite", "BlazeFace", "Offline-first"],
  sections: {
    problem: {
      body: [
        "The app has to confirm that the person holding the phone is the driver it expects. That check has to work wherever the driver happens to be, and drivers are often somewhere with a weak signal, or none.",
      ],
      confirm: "Where the check sits in the product: start of shift, per trip, or on demand.",
    },
    context: {
      body: [
        "Face recognition is usually a server's job. Take a photo, upload it, wait for an answer. That is fine at a desk. On the road it makes identity depend on coverage, and coverage is the one thing nobody controls.",
      ],
      confirm: "The product, the team, and Syed's role in it.",
    },
    constraints: {
      body: [
        "Everything has to fit on a phone: the models, the stored representations, and the time it takes to reach an answer. And a dropped connection cannot be allowed to mean a failed check.",
      ],
      confirm: "Target devices, model size limits, and the time allowed for one verification.",
    },
    decisions: {
      body: [
        "Split the problem in two. First find the face, then decide whose it is.",
        `BlazeFace handles detection, because it was designed to run on phones. A TensorFlow Lite model then turns the detected face into ${dims} numbers. Matching is a comparison against representations already stored on the device, so the usual case never leaves the phone. The API stays, but as a fallback.`,
      ],
      confirm: "Which representation model, the distance measure and threshold, and how reference faces are enrolled and stored.",
    },
    architecture: {
      body: [
        "Five stages, four of them on the device. The diagram below is the whole system: step through it.",
      ],
    },
    implementation: {
      body: [
        "In Flutter, the camera stream feeds frames to the detector. A detected face is cropped and passed to the representation model. The result is compared on the device. Only when the phone cannot settle the question does the app call the API.",
      ],
      confirm: "How frames are sampled and what exactly triggers the fallback.",
    },
    outcome: {
      body: ["Verification that keeps working when the network does not."],
      confirm: "Measured results: on-device match rate, time per verification, and the share of checks that needed the API.",
    },
    lessons: {
      body: [
        "Offline-first is decided at the start, not added at the end. Once the phone is the main path, every later choice follows from it: how big the model can be, where data is kept, even what counts as an error.",
      ],
      draft: true,
    },
  },
};

/** The pipeline the reader steps through. `where` is what makes the offline-first design visible. */
export const pipeline = [
  {
    id: "frame",
    label: "Camera frame",
    tech: "Flutter camera stream",
    where: "device",
    body: "The camera supplies a stream of frames. Nothing is uploaded. Each frame is only a candidate.",
  },
  {
    id: "detect",
    label: "Face detection",
    tech: "BlazeFace",
    where: "device",
    body: `BlazeFace looks for a face in the frame. When it finds one it returns a bounding box and ${claims.blazeFaceLandmarks.value} landmarks: eyes, ears, nose and mouth. No face, no further work.`,
  },
  {
    id: "represent",
    label: "Representation",
    tech: `${dims} dimensions`,
    where: "device",
    body: `The detected face is cropped and reduced to ${dims} numbers. Two photos of the same person produce points that sit close together. Different people land far apart.`,
  },
  {
    id: "match",
    label: "Matching",
    tech: "TensorFlow Lite, on device",
    where: "device",
    body: "The new representation is compared with the ones stored on the phone. If the nearest is close enough, the driver is verified. Up to this point the network has not been used at all.",
  },
  {
    id: "fallback",
    label: "API fallback",
    tech: "Network, only when needed",
    where: "network",
    body: "When the phone cannot reach a confident answer, the app asks the server instead. This is the exception, not the route.",
  },
] as const;

export type PipelineStep = (typeof pipeline)[number]["id"];
