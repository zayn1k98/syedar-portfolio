// Traces the pen strokes of the signature, for the opening (src/components/Intro.tsx).
//   npm run dev                       (or a production server)
//   npm run trace:signature           (BASE=http://localhost:3000 by default)
// Run it again whenever the name or the script typeface changes; the opening falls back to a plain
// wipe while the traced name and the site's name differ.
//
// How: the name is drawn large in the page's own canvas, with the header signature's own font and box.
// The ink is thinned to a one-pixel centre line, and that line is walked the way a pen would go:
// start at the left, keep to the smoothest way through every junction, lift when the line runs out.
// Each walk is one stroke. The opening reveals the name by drawing wide strokes along them in a mask.
// DEBUG=/path/to.png saves a picture of the pen's strokes, numbered in the order they are written.
import { writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:3000";
const OUT = new URL("../src/lib/signature.ts", import.meta.url);

const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => (window.__noIntro = true));
const page = await ctx.newPage();
await page.goto(BASE + "/", { waitUntil: "networkidle" });

const traced = await page.evaluate(async () => {
  const SIZE = 320; // px per em while tracing: large enough that the hairlines survive
  const M = SIZE / 2; // room around the box for the swashes
  const logo = document.querySelector("header a");
  const name = logo.textContent;
  const cs = getComputedStyle(logo);
  await document.fonts.load(`${SIZE}px ${cs.fontFamily}`, name);
  // Lengths on the signature are in px at its own size; here they are needed per em.
  const em = (v) => (parseFloat(v) || 0) / parseFloat(cs.fontSize);

  // The signature's box at tracing size: same face, padding and line height as the header's.
  const probe = document.createElement("span");
  probe.textContent = name;
  Object.assign(probe.style, {
    position: "absolute", left: "0", top: "0", display: "inline-block", whiteSpace: "nowrap",
    fontFamily: cs.fontFamily, fontSize: `${SIZE}px`, lineHeight: cs.lineHeight === "normal" ? "normal" : String(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)),
    padding: ["Top", "Right", "Bottom", "Left"].map((s) => `${parseFloat(cs[`padding${s}`]) / parseFloat(cs.fontSize)}em`).join(" "),
    letterSpacing: `${em(cs.letterSpacing)}em`, fontKerning: cs.fontKerning, fontFeatureSettings: cs.fontFeatureSettings,
  });
  const mark = document.createElement("span");
  Object.assign(mark.style, { display: "inline-block", width: "0", height: "0", verticalAlign: "baseline" });
  probe.append(mark);
  document.body.append(probe);
  const box = probe.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(probe.firstChild);
  const ink = range.getBoundingClientRect();
  const textX = ink.left - box.left;
  const baseline = mark.getBoundingClientRect().top - box.top;
  probe.remove();

  const W = Math.ceil(box.width + 2 * M);
  const H = Math.ceil(box.height + 2 * M);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.font = `${SIZE}px ${cs.fontFamily}`;
  g.letterSpacing = `${em(cs.letterSpacing) * SIZE}px`;
  g.fontKerning = cs.fontKerning;
  g.textRendering = cs.textRendering === "optimizelegibility" ? "optimizeLegibility" : "auto";
  const advance = g.measureText(name).width;
  if (Math.abs(advance - ink.width) > 1) throw new Error(`canvas sets the name ${advance}px wide, the page ${ink.width}px (letter-spacing ${cs.letterSpacing}, kerning ${cs.fontKerning}, features ${cs.fontFeatureSettings}, rendering ${cs.textRendering})`);
  g.fillText(name, M + textX, M + baseline);
  // Where each word starts and how wide it sets. Safari sets SVG text without kerning, so the opening
  // places each word by these numbers instead of trusting the browser to match the header.
  const words = name.split(" ");
  const placed = words.map((text, i) => ({ text, x: textX + (i ? g.measureText(words.slice(0, i).join(" ") + " ").width : 0), width: g.measureText(text).width }));
  // Where each word ends, to keep the writing word by word.
  const wordEnds = words.map((_, i) => M + textX + g.measureText(words.slice(0, i + 1).join(" ") + (i < words.length - 1 ? " " : "")).width - (i < words.length - 1 ? g.measureText(" ").width / 2 : 0));

  const data = g.getImageData(0, 0, W, H).data;
  const on = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) on[i] = data[i * 4 + 3] > 127 ? 1 : 0;

  // Distance to the edge of the ink (3-4 chamfer), for stroke widths.
  const dt = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) dt[i] = on[i] ? 1e6 : 0;
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!on[i]) continue;
      dt[i] = Math.min(dt[i], dt[i - 1] + 3, dt[i - W] + 3, dt[i - W - 1] + 4, dt[i - W + 1] + 4);
    }
  for (let y = H - 2; y > 0; y--)
    for (let x = W - 2; x > 0; x--) {
      const i = y * W + x;
      if (!on[i]) continue;
      dt[i] = Math.min(dt[i], dt[i + 1] + 3, dt[i + W] + 3, dt[i + W + 1] + 4, dt[i + W - 1] + 4);
    }
  for (let i = 0; i < W * H; i++) dt[i] /= 3;

  // Zhang-Suen thinning: peel the ink from both sides until one pixel is left.
  const sk = on.slice();
  const N = [-W, -W + 1, 1, W + 1, W, W - 1, -1, -W - 1]; // P2..P9, clockwise from north
  for (let changed = true; changed; ) {
    changed = false;
    for (const pass of [0, 1]) {
      const gone = [];
      for (let y = 1; y < H - 1; y++)
        for (let x = 1; x < W - 1; x++) {
          const i = y * W + x;
          if (!sk[i]) continue;
          let b = 0;
          let a = 0;
          for (let k = 0; k < 8; k++) {
            b += sk[i + N[k]];
            if (!sk[i + N[k]] && sk[i + N[(k + 1) % 8]]) a++;
          }
          if (b < 2 || b > 6 || a !== 1) continue;
          const [p2, p4, p6, p8] = [sk[i + N[0]], sk[i + N[2]], sk[i + N[4]], sk[i + N[6]]];
          if (pass === 0 ? p2 * p4 * p6 === 0 && p4 * p6 * p8 === 0 : p2 * p4 * p8 === 0 && p2 * p6 * p8 === 0) gone.push(i);
        }
      for (const i of gone) sk[i] = 0;
      if (gone.length) changed = true;
    }
  }

  // Walk the centre line. `left` holds the pixels not yet written.
  const left = sk.slice();
  const X = (i) => i % W;
  const Y = (i) => (i / W) | 0;
  const around = (i) => N.map((d) => i + d).filter((j) => left[j]);
  const trails = [];
  for (;;) {
    let start = -1;
    let loose = -1;
    for (let x = 0; x < W && start < 0; x++)
      for (let y = 0; y < H; y++) {
        const i = y * W + x;
        if (!left[i]) continue;
        if (loose < 0) loose = i;
        if (around(i).length === 1) {
          start = i;
          break;
        }
      }
    if (start < 0) start = loose; // only closed loops remain
    if (start < 0) break;
    const trail = [start];
    left[start] = 0;
    for (;;) {
      const p = trail[trail.length - 1];
      const back = trail[Math.max(0, trail.length - 9)];
      let dx = X(p) - X(back);
      let dy = Y(p) - Y(back);
      const dl = Math.hypot(dx, dy) || 1;
      dx /= dl;
      dy /= dl;
      const next = around(p);
      let best = -1;
      let score = -2;
      for (const q of next) {
        const qx = X(q) - X(p);
        const qy = Y(q) - Y(p);
        const s = trail.length < 2 ? 0 : (qx * dx + qy * dy) / Math.hypot(qx, qy);
        if (s > score) [score, best] = [s, q];
      }
      if (best < 0) {
        // The line ran into a stroke already written. If it carries on across it, cross.
        const reach = Math.round(2.5 * dt[p] + 5);
        let far = 1e9;
        for (let yy = Y(p) - reach; yy <= Y(p) + reach; yy++)
          for (let xx = X(p) - reach; xx <= X(p) + reach; xx++) {
            const q = yy * W + xx;
            if (!left[q]) continue;
            const qx = xx - X(p);
            const qy = yy - Y(p);
            const d = Math.hypot(qx, qy);
            if (d > reach || trail.length < 6 || (qx * dx + qy * dy) / d < 0.8) continue;
            if (d < far) [far, best] = [d, q];
          }
        if (best < 0) {
          // A dead end. A pen does not lift here: it goes back down the stroke it has just made
          // (the stem of a d, the first leg of an n) to the nearest place a branch leaves it.
          let back = 0;
          let at = -1;
          for (let k = trail.length - 2; k >= 0 && back < SIZE * 0.45; k--) {
            back += Math.hypot(X(trail[k]) - X(trail[k + 1]), Y(trail[k]) - Y(trail[k + 1]));
            const branch = around(trail[k]).find((q) => {
              // A branch has some length to it. A few stray pixels are thinning's crumbs: sweep them up.
              const seen = [q];
              for (let n = 0; n < seen.length && seen.length < 14; n++) for (const r of around(seen[n])) if (!seen.includes(r)) seen.push(r);
              if (seen.length >= 14) return true;
              for (const r of seen) left[r] = 0;
              return false;
            });
            if (branch !== undefined) {
              at = k;
              break;
            }
          }
          if (at < 0) break;
          for (let k = trail.length - 2; k >= at; k--) trail.push(trail[k]);
          continue;
        }
      } else {
        // Thinning leaves doubled pixels on diagonals. They are part of this step, not a branch.
        for (const q of next) if (q !== best && Math.abs(X(q) - X(best)) <= 1 && Math.abs(Y(q) - Y(best)) <= 1 && around(q).length <= 1) left[q] = 0;
      }
      left[best] = 0;
      trail.push(best);
    }
    trails.push(trail);
  }

  // Simplify each walk to a few points (Ramer-Douglas-Peucker), and measure it.
  const simplify = (pts, tol) => {
    const keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      const [ax, ay] = pts[a];
      const [bx, by] = pts[b];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      let worst = 0;
      let at = -1;
      for (let i = a + 1; i < b; i++) {
        const d = Math.abs((by - ay) * (pts[i][0] - ax) - (bx - ax) * (pts[i][1] - ay)) / len;
        if (d > worst) [worst, at] = [d, i];
      }
      if (worst > tol) {
        keep[at] = 1;
        stack.push([a, at], [at, b]);
      }
    }
    return pts.filter((_, i) => keep[i]);
  };
  const strokes = trails
    .map((trail) => {
      const pts = simplify(trail.map((i) => [X(i), Y(i)]), 1.2);
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const thick = Math.max(...trail.map((i) => dt[i]));
      const cx = trail.reduce((s, i) => s + X(i), 0) / trail.length;
      return { pts, len, thick, word: Math.max(0, wordEnds.findIndex((e) => cx < e)), n: trail.length };
    })
    // Crumbs at thick stroke ends are not strokes. The opening ends by showing the whole name anyway.
    .filter((s) => s.len > SIZE * 0.06);

  return { name, SIZE, M, W, H, box: [box.width, box.height], baseline, placed, strokes, png: canvas.toDataURL() };
});

const EM = traced.SIZE;
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
// Long strokes are the pen's own path. Short ones are the bits a centre line leaves beside it
// (where two strokes merge, where a stem is retraced): they appear as the pen passes, without a tip.
const main = traced.strokes.filter((s) => s.len >= EM * 0.6);
const minor = traced.strokes.filter((s) => s.len < EM * 0.6);

// Word by word, left to right. Of the strokes that reach furthest left among those not yet written,
// the pen takes the one that begins nearest to where it stopped, a short one before a long one.
const pen = [];
const leftEdge = (s) => Math.min(...s.pts.map((p) => p[0]));
for (let word = 0; ; word++) {
  const todo = main.filter((s) => s.word === word);
  if (!todo.length) break;
  let at = null;
  while (todo.length) {
    const edge = Math.min(...todo.map(leftEdge));
    const cost = (s) => (at ? dist(s.pts[0], at) + s.len * 0.1 : s.pts[0][0]);
    const next = todo.filter((s) => leftEdge(s) <= edge + EM * 0.25).reduce((a, b) => (cost(a) <= cost(b) ? a : b));
    todo.splice(todo.indexOf(next), 1);
    pen.push(next);
    at = next.pts.at(-1);
  }
}

// How far along a stroke (0..1) the pen is when it is nearest to a point, and how near that is.
const nearest = (stroke, p) => {
  let best = { d: Infinity, t: 0 };
  let run = 0;
  for (let i = 1; i < stroke.pts.length; i++) {
    const [a, b] = [stroke.pts[i - 1], stroke.pts[i]];
    const seg = dist(a, b) || 1;
    const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (seg * seg)));
    const d = dist(p, [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])]);
    if (d < best.d - 0.5) best = { d, t: (run + u * seg) / stroke.len };
    run += seg;
  }
  return best;
};
for (const s of minor) {
  const ends = [s.pts[0], s.pts.at(-1)].map((p) => pen.map((m, i) => ({ i, ...nearest(m, p) })).reduce((a, b) => (a.d <= b.d ? a : b)));
  // Ink runs out from the pen: begin at whichever end the pen comes nearest.
  if (ends[1].d < ends[0].d) {
    s.pts.reverse();
    ends.reverse();
  }
  s.at = [ends[0].i, Math.round(ends[0].t * 1000) / 1000];
}

const round = (n) => Math.round(n * 10) / 10;
const path = (s) => ({
  d: "M" + s.pts.map(([x, y]) => `${Math.round(x - traced.M)} ${Math.round(y - traced.M)}`).join("L"),
  len: Math.round(s.len),
  // Wide enough to cover the thickest part of the stroke, and a little more.
  width: Math.round(2 * s.thick + EM * 0.035),
});
const out = {
  name: traced.name,
  size: EM,
  box: traced.box.map(round),
  baseline: round(traced.baseline),
  words: traced.placed.map((w) => ({ text: w.text, x: round(w.x), width: round(w.width) })),
  // In the order they are written. `word` tells the opening where to pause.
  pen: pen.map((s) => ({ ...path(s), word: s.word })),
  // `at` is [which pen stroke, how far along it] when this piece starts to appear.
  ink: minor.map((s) => ({ ...path(s), at: s.at })),
};

writeFileSync(
  OUT,
  `// Written by scripts/trace-signature.mjs (npm run trace:signature). Do not edit by hand.
// The pen strokes of the signature, in the order they are written, in the units of a box
// ${out.box[0]} x ${out.box[1]} that is the header signature's own box at ${out.size}px type.
export const signature = ${JSON.stringify(out, null, 1).replace(/\n\s+(?=[^{}\[\]]*\})/g, " ")};
`,
);
console.log(`${out.name}: ${out.pen.length} pen strokes (${out.pen.reduce((s, x) => s + x.len, 0)} units of line), ${out.ink.length} small pieces, ${[...out.pen, ...out.ink].reduce((s, x) => s + x.d.length, 0)} characters of path.`);

if (process.env.DEBUG) {
  await page.setContent(`<body style="margin:0;background:#fff"><canvas id="c" width="${traced.W}" height="${traced.H}"></canvas>`);
  await page.evaluate(
    async ({ png, strokes, M }) => {
      const g = document.getElementById("c").getContext("2d");
      const img = new Image();
      img.src = png;
      await img.decode();
      g.globalAlpha = 0.15;
      g.drawImage(img, 0, 0);
      g.globalAlpha = 1;
      g.font = "22px monospace";
      strokes.forEach((s, n) => {
        const pts = s.d.slice(1).split("L").map((p) => p.split(" ").map((v) => +v + M));
        g.strokeStyle = g.fillStyle = `hsl(${(n * 67) % 360} 85% 40%)`;
        g.lineWidth = 3;
        g.beginPath();
        pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
        g.beginPath();
        g.arc(pts[0][0], pts[0][1], 7, 0, 7); // a dot where the stroke starts
        g.fill();
        g.fillText(String(n), pts[0][0] + 9, pts[0][1] - 9);
      });
    },
    { png: traced.png, strokes: out.pen, M: traced.M },
  );
  await page.locator("#c").screenshot({ path: process.env.DEBUG });
}
await browser.close();
