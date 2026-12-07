"use client";

import { useState } from "react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { pipeline } from "@/content/case-studies/driver-identity-verification";
import { claims } from "@/content/claims";
import { motionTokens } from "@/design/tokens";
import { Illustration } from "./Parts";
import styles from "./Pipeline.module.css";

const DIMS = Number(claims.embeddingDimensions.value);
// Cell intensities for the representation drawing: a fixed pattern, not data.
const cells = Array.from({ length: DIMS }, (_, i) => 0.12 + 0.8 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1));

const Face = ({ x = 0, y = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} className={styles.ink}>
    <ellipse cx="0" cy="-18" rx="34" ry="44" />
    <path d="M-74 92 C-70 44 -36 34 0 34 C36 34 70 44 74 92" />
  </g>
);

const landmarks = [
  [-13, -26],
  [13, -26],
  [0, -10],
  [0, 6],
  [-33, -18],
  [33, -18],
];

/** One schematic per stage, drawn in a 400 x 300 box. */
function Drawing({ step }: { step: number }) {
  return (
    <svg viewBox="0 0 400 300" className={styles.drawing} role="img" aria-label={`Schematic: ${pipeline[step].label}`}>
      {step <= 1 && (
        <>
          {/* viewfinder corners */}
          <path className={styles.ink} d="M90 60 V40 H110 M290 40 H310 V60 M310 240 V260 H290 M110 260 H90 V240" />
          <Face x={200} y={150} />
          {step === 1 && (
            <>
              <rect className={styles.accent} x="152" y="76" width="96" height="112" />
              {landmarks.map(([x, y], i) => (
                <circle key={i} className={styles.dot} cx={200 + x} cy={150 + y} r="3" />
              ))}
            </>
          )}
        </>
      )}
      {step === 2 && (
        <>
          <rect className={styles.accent} x="24" y="102" width="82" height="96" />
          <Face x={65} y={156} s={0.72} />
          <path className={styles.ink} d="M118 150 H146 M140 144 L146 150 L140 156" />
          {cells.map((o, i) => (
            <rect
              key={i}
              className={styles.cell}
              x={160 + (i % 16) * 14}
              y={94 + Math.floor(i / 16) * 14}
              width="11"
              height="11"
              opacity={o}
            />
          ))}
          <text className={styles.note} x="160" y="226">
            {DIMS} values
          </text>
        </>
      )}
      {step === 3 && (
        <>
          {/* stored representations */}
          {[
            [96, 96],
            [300, 86],
            [286, 214],
          ].map(([x, y], i) => (
            <g key={i}>
              <circle className={styles.inkFill} cx={x} cy={y} r="4" />
              <text className={styles.note} x={x + 12} y={y + 4}>
                stored
              </text>
            </g>
          ))}
          <circle className={styles.inkFill} cx="150" cy="190" r="4" />
          <text className={styles.note} x="86" y="216">
            stored
          </text>
          <circle className={styles.threshold} cx="150" cy="190" r="46" />
          <path className={styles.accent} d="M150 190 L176 168" />
          <circle className={styles.dot} cx="176" cy="168" r="5" />
          <text className={styles.noteAccent} x="188" y="164">
            new face: inside the threshold
          </text>
        </>
      )}
      {step === 4 && (
        <>
          <rect className={styles.ink} x="56" y="70" width="84" height="160" rx="4" />
          <path className={styles.ink} d="M88 84 H108" />
          <text className={styles.note} x="64" y="252">
            phone
          </text>
          <path className={styles.dashed} d="M152 150 H250" />
          <path className={styles.accent} d="M244 144 L250 150 L244 156" />
          <rect className={styles.ink} x="262" y="96" width="90" height="108" />
          <path className={styles.ink} d="M262 132 H352 M262 168 H352 M276 114 H284 M276 150 H284 M276 186 H284" />
          <text className={styles.note} x="262" y="226">
            API
          </text>
          <text className={styles.noteAccent} x="158" y="138">
            only if unsure
          </text>
        </>
      )}
    </svg>
  );
}

export function Pipeline() {
  const [step, setStep] = useState(0);
  const s = pipeline[step];
  const go = (n: number) => setStep(Math.max(0, Math.min(pipeline.length - 1, n)));

  const tab = (i: number) => (
    <li key={pipeline[i].id}>
      <button
        type="button"
        className={styles.tab}
        aria-current={i === step ? "step" : undefined}
        data-done={i < step || undefined}
        onClick={() => setStep(i)}
      >
        <span className={styles.num}>{i + 1}</span>
        <span className={styles.tabLabel}>{pipeline[i].label}</span>
      </button>
    </li>
  );

  return (
    <figure
      className={styles.pipeline}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(step + 1);
        if (e.key === "ArrowLeft") go(step - 1);
      }}
    >
      {/* The track makes the offline-first design visible: four stages inside the phone, one outside. */}
      <div className={styles.track}>
        <div className={styles.device}>
          <p className={`meta ${styles.zone}`}>
            On the phone<span className={styles.zoneMore}>. No connection needed.</span>
          </p>
          <ol>{[0, 1, 2, 3].map(tab)}</ol>
        </div>
        <div className={styles.network}>
          <p className={`meta ${styles.zone}`}>Network</p>
          <ol start={5}>{tab(4)}</ol>
        </div>
      </div>

      <div className={styles.stage}>
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={s.id}
            className={styles.frame}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: motionTokens.duration.short }}
          >
            <Drawing step={step} />
          </m.div>
        </AnimatePresence>

        <div className={styles.text} aria-live="polite">
          <p className="meta">
            Stage {step + 1} of {pipeline.length} <span aria-hidden>·</span>{" "}
            <span className={s.where === "device" ? undefined : styles.net}>
              {s.where === "device" ? "On device" : "Over the network"}
            </span>
          </p>
          <h3 className="h3">{s.label}</h3>
          <p className={`meta ${styles.tech}`}>{s.tech}</p>
          <p>{s.body}</p>
          <div className={styles.controls}>
            <button type="button" className={styles.step} onClick={() => go(step - 1)} disabled={step === 0}>
              ← Back
            </button>
            <button
              type="button"
              className={styles.step}
              onClick={() => go(step + 1)}
              disabled={step === pipeline.length - 1}
            >
              Next →
            </button>
          </div>
        </div>
      </div>
      <Illustration>
        Schematic drawings, not screens from the app. The fallback condition shown is indicative.
      </Illustration>
    </figure>
  );
}
