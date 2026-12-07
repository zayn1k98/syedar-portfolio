import { claims } from "../claims";
import type { CaseStudy } from "./types";

export const alumniConnect: CaseStudy = {
  slug: "alumni-connect",
  title: "Alumni Connect",
  hook: "A conversation should feel natural. The technology behind it shouldn't get in the way.",
  summary: `Real-time messaging for an alumni community: swipe-to-reply, optimistic updates, OAuth sign-in, and a loading path ${claims.loadImprovement.value} shorter.`,
  tags: ["Flutter", "Real-time messaging", "OAuth", "Performance"],
  sections: {
    problem: {
      body: [
        "Alumni Connect is a place for alumni to find each other and talk. If a conversation lags, stutters or loses a message, people do not complain. They go back to the apps they already use.",
      ],
      confirm: "What Alumni Connect is, who it serves, and Syed's role in it.",
    },
    context: {
      body: [
        "Chat is a solved problem only in the sense that everyone already knows what good feels like. A message appears the moment you send it. Replying is one gesture. Signing in is one tap. Anything less reads as broken.",
      ],
      confirm: "The product and team context.",
    },
    constraints: {
      body: [
        "Messages have to arrive in real time. Sign-in goes through an OAuth provider rather than a new password. And the app was slow enough to load that people noticed.",
      ],
      confirm: "Which screen was slow, on what devices and network, and the load time before the work started.",
    },
    decisions: {
      body: [
        "Treat sending as instant. The message is drawn in the conversation the moment it is sent, marked as pending, and reconciled when the server answers.",
        "Make replying a gesture: swipe a message to quote it. Use OAuth so nobody has to invent another password. Then go after the wait at the start.",
      ],
      confirm: "Which OAuth providers, and the real-time transport (WebSocket, Firebase or another).",
    },
    architecture: {
      body: [
        "The conversation on screen is a local list. Sending writes to that list first and to the network second. The server's acknowledgement comes back over the real-time channel and settles the message.",
      ],
    },
    implementation: {
      body: [
        "The conversation beside this text works. Send a message and watch it land before the server confirms it. Then swipe a message to the right to reply to it.",
      ],
    },
    outcome: {
      body: [`Loading got ${claims.loadImprovement.value} faster.`],
      confirm: claims.loadImprovement.note,
    },
    lessons: {
      body: [
        "Nobody notices a good chat. They notice the one message that hung. Most of the engineering is in the states between sent and delivered.",
      ],
      draft: true,
    },
  },
};

/** The scripted side of the demo conversation. It talks about itself so it cannot be mistaken for real messages. */
export const script = {
  opening: ["Send me something. Watch how quickly it shows up."],
  afterFirst: "Got it. That was on your screen before it ever reached me.",
  nudge: "Now swipe one of my messages to the right.",
  afterReply: "That's a reply. One gesture, and the quote keeps the thread readable.",
  fallback: "Received.",
};
