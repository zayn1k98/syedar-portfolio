import { useId } from "react";
import { signature } from "@/lib/signature";
import styles from "./Signature.module.css";

type Traced = { name: string; size: number; box: number[]; baseline: number; upm: number; margin: number; letters: { d: string; x: number }[]; pen: { word: number; time: number; pace: number[]; pieces: { d: string; len: number; width: number; soft?: boolean }[] }[] };

/**
 * The name as a signature: the script typeface's own letters as paths (src/lib/signature.ts), put where
 * the browser puts them as text. It fills the width it is given and keeps its shape; it has no background.
 *
 * Alone, it is the finished signature. With `pen` it can also be written: it then carries the strokes of
 * the pen, single lines down the middle of the letters in the order a hand makes them, as a mask over the
 * letters. Script draws them (src/lib/handwriting.ts) and each uncovers the ink under it; until then
 * nothing shows. Without script, or for a reader who has asked for less motion, the mask is off and the
 * name is simply there.
 *
 * `data` is what is written: the name, or another line traced the same way (the page's last line, src/lib/closing.ts).
 */
export function Signature({ pen = false, data = signature }: { pen?: boolean; data?: Traced }) {
  const mask = useId();
  const [W, H] = data.box;
  const EM = data.size;
  const UNIT = EM / data.upm;
  // The mask reaches past the box: the swashes do.
  const region = { x: -EM / 2, y: -EM / 2, width: W + EM, height: H + EM };
  // Where the pen first comes down: "M x y", the start of its first stroke.
  const start = data.pen[0].pieces[0].d.slice(1).split(/[QL]/)[0];
  return (
    <svg className={styles.signature} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={data.name} focusable={false}>
      {pen && (
        <mask id={mask} className={styles.pen} maskUnits="userSpaceOnUse" {...region} data-margin={data.margin}>
          {data.pen.map((stroke, n) => (
            <g key={n} data-stroke data-word={stroke.word} data-time={stroke.time} data-pace={stroke.pace.join(" ")}>
              {stroke.pieces.map((piece) => (
                <path key={piece.d} d={piece.d} strokeWidth={piece.width} data-len={piece.len} data-soft={"soft" in piece ? "" : undefined} />
              ))}
            </g>
          ))}
        </mask>
      )}
      <g className={styles.letters} mask={pen ? `url(#${mask})` : undefined}>
        {data.letters.map((letter) => (
          <path key={letter.x} d={letter.d} transform={`translate(${letter.x} ${data.baseline}) scale(${UNIT} ${-UNIT})`} />
        ))}
      </g>
      {/* The pen's tip, over where it will begin. A dot drawn as a stroke with no length, so its size can be set in screen pixels. */}
      {pen && <path d="M0 0h.01" className={styles.tip} transform={`translate(${start})`} data-tip />}
    </svg>
  );
}
