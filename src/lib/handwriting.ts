import gsap from "gsap";

// Between strokes the pen is off the paper for a moment, and for longer between words (shares of the whole).
const LIFT = 0.015;
const WORD = 0.045;
// In the air its tip dims (as it is while it waits to begin: "poised" in Signature.module.css).
const RAISED = 0.35;
// How far past the ink a stroke of the mask must reach on the screen, each side, in the screen's own pixels.
const MARGIN = 1.25;

type Piece = { el: SVGPathElement; len: number };
type Stroke = { pieces: Piece[]; length: number; word?: string; time: number; pace: number[]; progress: number };

/**
 * Writes a signature (src/components/Signature.tsx, given its pen) the way a hand would, in `duration`
 * seconds. One stroke at a time, in the order they are in the page: each is a run of pieces, drawn end to
 * end by their dashes; the tip rides the end of the line; between strokes it lifts and crosses to the next.
 * A stroke's speed is its own: `data-pace` says how far along it the pen is at equal steps of its time,
 * slow into the turns and where it starts and stops.
 *
 * Returns the timeline, already playing. Kill it to stop the writing where it is; a later call starts the
 * name again from nothing. When the last stroke is down the svg is marked `data-written`: the mask comes
 * off, the tip goes, and what is left is the plain signature. A reader who has asked for less motion gets
 * that at once.
 */
export function handwriting(svg: SVGSVGElement, { duration = 3, delay = 0, onComplete }: { duration?: number; delay?: number; onComplete?: () => void } = {}) {
  const tip = svg.querySelector<SVGPathElement>("[data-tip]");
  const strokes = Array.from(svg.querySelectorAll<SVGGElement>("[data-stroke]"), (g): Stroke => {
    const pieces = Array.from(g.querySelectorAll("path"), (el) => ({ el, len: Number(el.dataset.len) }));
    return { pieces, length: pieces.reduce((sum, p) => sum + p.len, 0), word: g.dataset.word, time: Number(g.dataset.time), pace: (g.dataset.pace ?? "0 1").split(" ").map(Number), progress: 0 };
  });
  const timeline = gsap.timeline({
    delay,
    onComplete: () => {
      svg.dataset.written = "";
      onComplete?.();
    },
  });
  if (!strokes.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return timeline;

  // From nothing: no piece painted (a dash of no length still paints its round end).
  delete svg.dataset.written;
  // The tip may already be waiting over the first stroke (see .tip in Signature.module.css): it carries on as it is.
  if (tip) Object.assign(tip.style, { opacity: getComputedStyle(tip).opacity, animation: "none" });
  // Drawn small on a coarse screen, a stroke's soft edge falls on the letter's own and thins it (by an eighth,
  // at phone width at one pixel to the point): there the strokes are widened until they clear the ink by
  // MARGIN. A phone's own screen is fine enough to need little or none. A soft piece (the pen climbing a stem
  // without pressure) is left a hairline: the stroke back down the stem covers it.
  const margin = Number(svg.querySelector<SVGElement>("[data-margin]")?.dataset.margin ?? 0);
  const more = 2 * Math.max(0, MARGIN / ((svg.getScreenCTM()?.a || 1) * devicePixelRatio) - margin);
  for (const { el, len } of strokes.flatMap((s) => s.pieces)) {
    el.style.visibility = "";
    el.style.strokeDasharray = `${len} ${len * 2}`;
    if (more && el.dataset.soft === undefined) el.style.strokeWidth = String(Number(el.getAttribute("stroke-width")) + more);
  }
  const place = (x: number, y: number) => tip?.setAttribute("transform", `translate(${x} ${y})`);
  const draw = (stroke: Stroke) => {
    const step = stroke.progress * (stroke.pace.length - 1);
    const i = Math.min(stroke.pace.length - 2, Math.floor(step));
    let ahead = (stroke.pace[i] + (stroke.pace[i + 1] - stroke.pace[i]) * (step - i)) * stroke.length;
    let placed = false;
    for (const { el, len } of stroke.pieces) {
      const drawn = Math.max(0, Math.min(len, ahead));
      el.style.visibility = drawn > 0 ? "visible" : "";
      el.style.strokeDashoffset = String(len - drawn);
      if (!placed && ahead <= len) {
        const at = el.getPointAtLength(drawn);
        place(at.x, at.y);
        placed = true;
      }
      ahead -= len;
    }
  };

  const lifts = strokes.map((s, i) => (i === 0 ? 0 : (s.word === strokes[i - 1].word ? LIFT : WORD) * duration));
  const writing = duration - lifts.reduce((a, b) => a + b);
  const hand = { x: 0, y: 0 };
  let at = 0;
  strokes.forEach((stroke, i) => {
    const start = stroke.pieces[0].el.getPointAtLength(0);
    if (i === 0) {
      timeline.call(place, [start.x, start.y], 0).to(tip, { opacity: 1, duration: 0.12 }, 0);
    } else {
      const last = strokes[i - 1].pieces.at(-1)!;
      const from = last.el.getPointAtLength(last.len);
      timeline
        .fromTo(hand, { x: from.x, y: from.y }, { x: start.x, y: start.y, duration: lifts[i], ease: "sine.inOut", onUpdate: () => place(hand.x, hand.y) }, at)
        .to(tip, { opacity: RAISED, duration: lifts[i] / 2, ease: "sine.out" }, at)
        .to(tip, { opacity: 1, duration: lifts[i] / 2, ease: "sine.in" }, at + lifts[i] / 2);
    }
    at += lifts[i];
    timeline.to(stroke, { progress: 1, duration: stroke.time * writing, ease: "none", onUpdate: () => draw(stroke) }, at);
    at += stroke.time * writing;
  });
  return timeline.to(tip, { opacity: 0, duration: 0.2 }, at);
}
