"use client";

import { useState } from "react";
import { inspectionSteps as steps } from "@/content/case-studies/remote-vehicle-inspection";
import { Illustration } from "./Parts";
import styles from "./InspectionFlow.module.css";

type State = "idle" | "uploading" | "done";

/**
 * A working sketch of the guided flow. One step at a time; capturing a step starts its
 * upload, and the line under it fills as the file goes up. The upload is a timer.
 */
export function InspectionFlow() {
  const [states, setStates] = useState<State[]>(() => steps.map(() => "idle"));
  const done = states.filter((s) => s === "done").length;
  const current = states.findIndex((s) => s !== "done");
  const set = (i: number, s: State) => setStates((all) => all.map((v, j) => (j === i ? s : v)));

  return (
    <figure className={styles.flow}>
      <ol className={styles.steps}>
        {steps.map((step, i) => {
          const state = states[i];
          return (
            <li key={step.id} className={styles.step} data-state={state} data-current={i === current || undefined}>
              {/* The upload line. Its fill is a CSS transition as long as the simulated upload. */}
              <div
                className={styles.line}
                role="progressbar"
                aria-label={`${step.label} upload`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={state === "done" ? 100 : 0}
                aria-valuetext={state === "done" ? "Uploaded" : state === "uploading" ? "Uploading" : "Not started"}
              >
                <span
                  className={styles.fill}
                  style={{ transitionDuration: `${step.seconds}s` }}
                  onTransitionEnd={() => state === "uploading" && set(i, "done")}
                />
              </div>
              <p className="meta">
                {String(i + 1).padStart(2, "0")} <span aria-hidden>·</span> {step.kind}
              </p>
              <p className={styles.name}>{step.label}</p>
              <div className={styles.view} aria-hidden>
                <svg viewBox="0 0 80 60">
                  <path d="M6 16V6H16M64 6H74V16M74 44V54H64M16 54H6V44" vectorEffect="non-scaling-stroke" />
                  {state === "done" && <path className={styles.tick} d="M30 31L37 38L51 23" vectorEffect="non-scaling-stroke" />}
                </svg>
              </div>
              <button
                type="button"
                className={styles.capture}
                disabled={i !== current || state !== "idle"}
                onClick={() => set(i, "uploading")}
              >
                {state === "done" ? "Uploaded" : state === "uploading" ? "Uploading…" : "Capture"}
              </button>
            </li>
          );
        })}
      </ol>

      <div className={styles.foot}>
        <p aria-live="polite">
          {done === steps.length
            ? "Inspection complete. Every file has arrived."
            : `${done} of ${steps.length} uploaded.${current >= 0 ? ` Next: ${steps[current].label.toLowerCase()}.` : ""}`}
        </p>
        <button
          type="button"
          className={styles.reset}
          disabled={done === 0}
          onClick={() => setStates(steps.map(() => "idle"))}
        >
          Start again
        </button>
      </div>
      <Illustration>
        A sketch built for this page. The steps are examples, nothing is captured, and each upload is a timer.
      </Illustration>
    </figure>
  );
}
