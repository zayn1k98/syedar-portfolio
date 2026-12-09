"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { claims } from "@/content/claims";
import { THRESHOLD, cloud, probes, project } from "@/lib/cloud";
import { Stage3D } from "@/components/Stage3D";
import { Illustration } from "./Parts";
import styles from "./EmbeddingSpace.module.css";

const Cloud3D = dynamic(() => import("@/components/three/Cloud3D"), { ssr: false });

const S = 190; // scale from model units to the 480-unit drawing
const flat = cloud.map((c) => ({ ...c, v: project(c.p) }));

/** The 2D version: the same points in a fixed three-quarter view. */
function Flat({ selected }: { selected: number }) {
  const pr = probes[selected];
  const [px, py] = project(pr.p);
  const [cx, cy] = project(pr.centre);
  return (
    <svg viewBox="-240 -200 480 400" className={styles.flat} aria-hidden>
      {flat.map(({ v: [x, y, z], cluster }, i) => (
        <circle
          key={i}
          cx={(x * S).toFixed(1)}
          cy={(y * S).toFixed(1)}
          r="1.8"
          className={pr.match && cluster === pr.nearest ? styles.hit : styles.point}
          opacity={(0.55 + 0.45 * Math.min(1, Math.max(0, (z + 0.8) / 1.6))).toFixed(2)}
        />
      ))}
      <circle cx={cx * S} cy={cy * S} r={THRESHOLD * S} className={pr.match ? styles.ringHit : styles.ring} />
      <path d={`M${px * S} ${py * S} L${cx * S} ${cy * S}`} className={pr.match ? styles.linkHit : styles.link} />
      <circle cx={px * S} cy={py * S} r="5" className={styles.probe} />
    </svg>
  );
}

export function EmbeddingSpace() {
  const [selected, setSelected] = useState(0);
  const pr = probes[selected];

  return (
    <figure className={styles.space}>
      <div className={styles.side}>
        <p className="small" id="probe-label">
          Choose a face
        </p>
        <ul aria-labelledby="probe-label" className={styles.choices}>
          {probes.map((p, i) => (
            <li key={p.label}>
              <button
                type="button"
                className={styles.choice}
                aria-pressed={i === selected}
                onClick={() => setSelected(i)}
              >
                <span>{p.label}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className={styles.result} aria-live="polite">
          {pr.match
            ? "The nearest stored representation is inside the threshold. Verified on the phone, with no network."
            : "Nothing stored is close enough. The phone cannot decide, so this is where the app would ask the API."}
        </p>
        <p className={`small ${styles.hint}`}>Drag the points to turn the space.</p>
      </div>

      <Stage3D interactive className={styles.stage} scene={(p) => <Cloud3D {...p} selected={selected} />}>
        <Flat selected={selected} />
      </Stage3D>

      <Illustration>
        Synthetic points, not face data. {claims.embeddingDimensions.value} dimensions cannot be drawn, so this shows
        the idea in three: photos of one person gather, and a new face is matched by distance.
      </Illustration>
    </figure>
  );
}
