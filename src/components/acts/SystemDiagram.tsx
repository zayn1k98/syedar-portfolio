"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { depth } from "@/content/acts";
import { Proof } from "@/components/Proof";
import { Stage3D } from "@/components/Stage3D";
import { BUSY, LINKS, PARTS, ROUTE, touches } from "@/lib/system";
import styles from "./SystemDiagram.module.css";

const System3D = dynamic(() => import("@/components/three/System3D"), { ssr: false });

const { layers } = depth;
// Axonometric plate: half-width, half-height, vertical step.
const W = 150;
const H = 62;
const STEP = 84;
const cy = (i: number) => 78 + i * STEP;
const BOTTOM = cy(layers.length - 1) + H;
/** A part's place on its plate, in drawing units. */
const at = (i: number) => {
  const { layer, x, z } = PARTS[i];
  return [((x - z) / 2) * W, cy(layer) + ((x + z) / 2) * H].map((n) => +n.toFixed(1)) as [number, number];
};
const through = (ids: number[]) => ids.map((i, n) => `${n ? "L" : "M"}${at(i).join(" ")}`).join("");
const [inX] = at(ROUTE[0]);
const [outX] = at(ROUTE.at(-1)!);
// The request: in from above, one part per layer, and out below.
const route = `M${inX} 6V${at(ROUTE[0])[1]}${through(ROUTE).replace("M", "L")}L${outX} ${BOTTOM + 44}`;

/**
 * The 2D version, and the only one phones get: five plates of parts, every dependency between them,
 * and one request (the Unfolding Line) finding its way down. Signals move along it and a few other links.
 */
export function Flat({ selected, onSelect }: { selected: number; onSelect: (i: number) => void }) {
  return (
    <svg viewBox={`-200 0 400 ${BOTTOM + 50}`} className={styles.flat} aria-hidden>
      {layers
        .map((l, i) => (
          <g key={l.id} className={styles.plate} data-on={i === selected || undefined} onClick={() => onSelect(i)}>
            <path d={`M0 ${cy(i) - H}L${W} ${cy(i)}L0 ${cy(i) + H}L${-W} ${cy(i)}Z`} />
            <text x={W - 6} y={cy(i) + 22}>
              {String(i + 1).padStart(2, "0")}
            </text>
          </g>
        ))
        .reverse()}
      {LINKS.map((link) => (
        <path key={link.join()} className={styles.link} data-on={touches(selected, link) || undefined} d={through(link)} />
      ))}
      <path className={`thread ${styles.route}`} d={route} />
      {PARTS.map((part, i) => (
        <circle
          key={i}
          className={styles.part}
          data-on={part.layer === selected || undefined}
          data-route={ROUTE.includes(i) || undefined}
          cx={at(i)[0]}
          cy={at(i)[1]}
          r={ROUTE.includes(i) ? 3.4 : 2.6}
        />
      ))}
      {BUSY.map(({ link, seconds, offset }) => (
        <circle
          key={link.join()}
          className={styles.signal}
          r="1.8"
          style={{ offsetPath: `path("${through(link)}")`, animationDuration: `${seconds}s`, animationDelay: `${-offset * seconds}s` }}
        />
      ))}
      <circle className={`${styles.signal} ${styles.request}`} r="4" style={{ offsetPath: `path("${route}")` }} />
    </svg>
  );
}

export function SystemDiagram() {
  const [selected, setSelected] = useState(0);

  return (
    <figure className={`grid ${styles.system}`}>
      <Stage3D
        interactive
        className={styles.stage}
        scene={(p) => <System3D {...p} selected={selected} onSelect={setSelected} />}
      >
        <Flat selected={selected} onSelect={setSelected} />
      </Stage3D>

      {/* Every layer is described in full here, so the diagram never has to be used to be understood. */}
      <ol className={styles.layers}>
        {layers.map((l, i) => (
          <li key={l.id}>
            <button
              type="button"
              className={styles.layer}
              aria-pressed={i === selected}
              onClick={() => setSelected(i)}
            >
              <span className="meta">{String(i + 1).padStart(2, "0")}</span>
              <span className={styles.layerText}>
                <span className={styles.layerName}>{l.name}</span>
                <span className={styles.layerBody}>{l.body}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <figcaption className={styles.caption}>
        <Proof kind="illustration">{depth.diagramNote}</Proof>
      </figcaption>
    </figure>
  );
}
