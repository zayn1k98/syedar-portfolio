// Turns a line set in the script face into vector paths, for the pen (src/components/Signature.tsx): the header
// signature, for the opening, and the page's last line, for the closing.
//   npm run dev                       (or a production server)
//   npm run trace:signature           (BASE=http://localhost:3000 by default)
//   npm run trace:closing
// SOURCE is the element whose text and type are traced, OUT the file written and NAME what it exports.
// Run it again whenever that text or the script typeface changes. Until then the opening shows the name
// without writing it (see Intro.tsx), and the last line is simply there (see ClosingLine.tsx).
//
// Two kinds of path come out of it, both in the units of the source's own box at 320px type.
//
// 1. The letters: the typeface's own outlines, read from the font file the page serves and put where the
//    browser itself puts each letter (so kerning is the browser's). They are then filled and compared, pixel
//    by pixel, with the browser's own drawing of the name in that font. The script stops if they differ
//    anywhere but along the letters' edges.
//
// 2. The pen: single lines down the middle of every stroke of those letters. The name is drawn large and its
//    ink thinned to a one-pixel centre line. The pen's way along that line is set down by hand, stroke by
//    stroke, in the order a hand writes them (ROUTES below). Each stroke is cut where its line changes
//    weight, and the opening draws the pieces in order, as wide lines in a mask that uncovers the letters.
//    The script checks this twice too. Drawn in full, the pieces must uncover all the ink. Written out in
//    order, little of the ink may show before the pen has come to it.
//
// DEBUG=/path/to/name saves pictures beside it:
//   name-letters.png  the outlines over the browser's own drawing: grey where they agree, red where only the
//                     browser has ink, blue where only the outlines do
//   name-centre.png   the centre line on a grid in the data's units, its ends and forks marked: what a route
//                     is set down from
//   name-strokes.png  the pen's strokes, numbered in the order they are written, with what each uncovers
//   name-order.png    the ink by when it shows: each stroke dark where it begins and pale where it ends, and
//                     black where it shows too soon
import { writeFileSync } from "node:fs";
import * as fontkit from "fontkit";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:3000";
const SOURCE = process.env.SOURCE ?? "header a";
const OUT = new URL(process.env.OUT ?? "../src/lib/signature.ts", import.meta.url);
const NAME = process.env.NAME ?? "signature";

const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => (window.__noIntro = true));
const page = await ctx.newPage();
await page.goto(BASE + "/", { waitUntil: "networkidle" });

const traced = await page.evaluate(async (source) => {
  const SIZE = 320; // px per em while tracing: large enough that the hairlines survive
  const M = SIZE / 2; // room around the box for the swashes
  const logo = document.querySelector(source);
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
  // Where the browser itself starts each letter: kerning and all.
  const origins = [...name].map((_, i) => {
    range.setStart(probe.firstChild, i);
    range.setEnd(probe.firstChild, i + 1);
    return range.getBoundingClientRect().left - box.left;
  });
  probe.remove();
  // The font file those letters are set in: the face of that family whose range holds every letter of the name.
  const family = cs.fontFamily.split(",")[0].trim().replace(/^["']|["']$/g, "");
  const holds = (ranges, code) => !ranges || ranges.split(",").some((r) => ((a, b = a) => code >= a && code <= b)(...r.trim().slice(2).split("-").map((h) => parseInt(h, 16))));
  let fontUrl = null;
  for (const sheet of document.styleSheets) {
    let rules = [];
    try {
      rules = sheet.cssRules;
    } catch {} // another origin's sheet
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule) || rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim() !== family) continue;
      if ([...name.replace(/\s/g, "")].every((ch) => holds(rule.style.getPropertyValue("unicode-range"), ch.codePointAt(0)))) fontUrl = new URL(/url\(["']?([^"')]+)/.exec(rule.style.getPropertyValue("src"))[1], sheet.href ?? location.href).href;
    }
  }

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

  const X = (i) => i % W;
  const Y = (i) => (i / W) | 0;
  const centre = [];
  for (let i = 0; i < W * H; i++) if (sk[i]) centre.push([X(i), Y(i), Math.round(dt[i] * 10) / 10]);
  return { name, family, fontUrl, SIZE, M, W, H, box: [box.width, box.height], baseline, textX, origins, placed, wordEnds, centre, png: canvas.toDataURL() };
}, SOURCE);

const EM = traced.SIZE;
const round = (n) => Math.round(n * 10) / 10;

// ---- 1. The letters, as the typeface's own outlines ----
if (!traced.fontUrl) throw new Error(`no @font-face of "${traced.family}" holds every letter of "${traced.name}"`);
const font = fontkit.create(Buffer.from(await (await fetch(traced.fontUrl)).arrayBuffer()));
const set = font.layout(traced.name);
// A shape may be more than one letter (the typeface's own "fi"): it goes where the browser put the first of them.
if (set.glyphs.reduce((n, g) => n + g.codePoints.length, 0) !== [...traced.name].length) throw new Error(`${font.fullName} sets "${traced.name}" in shapes that do not add up to its letters`);
const UNIT = EM / font.unitsPerEm;
// An outline in the font's own units (y up), every step written from the last point: the shortest form.
const outline = (glyph) => {
  let [x, y, x0, y0, d] = [0, 0, 0, 0, ""];
  const n = (v) => String(Math.round(v * 2) / 2);
  for (const { command, args: a } of glyph.path.commands) {
    if (command === "moveTo") d += `M${n(a[0])} ${n(a[1])}`;
    else if (command === "lineTo") d += `l${n(a[0] - x)} ${n(a[1] - y)}`;
    else if (command === "quadraticCurveTo") d += `q${n(a[0] - x)} ${n(a[1] - y)} ${n(a[2] - x)} ${n(a[3] - y)}`;
    else if (command === "bezierCurveTo") d += `c${n(a[0] - x)} ${n(a[1] - y)} ${n(a[2] - x)} ${n(a[3] - y)} ${n(a[4] - x)} ${n(a[5] - y)}`;
    else d += "z";
    if (command === "moveTo") [x0, y0] = a;
    [x, y] = command === "closePath" ? [x0, y0] : a.slice(-2);
  }
  return d.replace(/ -/g, "-");
};
let advance = traced.textX;
const letters = [];
let c = 0; // the first letter the shape stands for
set.glyphs.forEach((glyph, i) => {
  // The font's own arithmetic must put the letter where the browser did, or they are not setting the same thing.
  const here = advance + set.positions[i].xOffset * UNIT;
  if (Math.abs(here - traced.origins[c]) > 0.75) throw new Error(`"${[...traced.name][c]}" (letter ${c + 1}) starts at ${round(traced.origins[c])} in the browser and at ${round(here)} by the font file's own spacing`);
  if (glyph.path.commands.length) letters.push({ d: outline(glyph), x: round(traced.origins[c]) });
  advance += set.positions[i].xAdvance * UNIT;
  c += glyph.codePoints.length;
});
// Filled, do they make the picture the browser makes of the same name in the same font?
const same = await page.evaluate(
  async ({ png, W, H, M, baseline, unit, letters }) => {
    const ink = (draw) => {
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const g = canvas.getContext("2d", { willReadFrequently: true });
      draw(g);
      const data = g.getImageData(0, 0, W, H).data;
      return Uint8Array.from({ length: W * H }, (_, i) => (data[i * 4 + 3] > 127 ? 1 : 0));
    };
    const img = new Image();
    img.src = png;
    await img.decode();
    const text = ink((g) => g.drawImage(img, 0, 0));
    const paths = ink((g) => {
      for (const l of letters) {
        g.setTransform(unit, 0, 0, -unit, M + l.x, M + baseline);
        g.fill(new Path2D(l.d));
      }
    });
    // A pixel that differs is on an edge if the browser's own picture changes beside it: the two rounded
    // the same edge differently. Anywhere else, the shapes themselves differ.
    let [inked, differ, inside] = [0, 0, 0];
    const out = document.createElement("canvas");
    out.width = W;
    out.height = H;
    const g = out.getContext("2d");
    const picture = g.createImageData(W, H);
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        inked += text[i];
        picture.data.set(text[i] && paths[i] ? [150, 150, 150, 255] : text[i] ? [230, 0, 0, 255] : paths[i] ? [0, 60, 255, 255] : [255, 255, 255, 255], i * 4);
        if (text[i] === paths[i]) continue;
        differ++;
        if (![-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1].some((d) => text[i + d] !== text[i])) inside++;
      }
    g.putImageData(picture, 0, 0);
    return { inked, differ, inside, picture: out.toDataURL() };
  },
  { png: traced.png, W: traced.W, H: traced.H, M: traced.M, baseline: traced.baseline, unit: UNIT, letters },
);
console.log(`${font.fullName}: ${letters.length} letters as outlines (${letters.reduce((n, l) => n + l.d.length, 0)} characters of path). Against the browser's own drawing at ${EM}px: ${same.differ} of ${same.inked} inked pixels differ (${((100 * same.differ) / same.inked).toFixed(2)}%), ${same.inside} of them away from an edge.`);
if (same.inside > 0) throw new Error("the outlines and the browser's letters are different shapes; see DEBUG's name-letters.png");

// ---- 2. The pen ----
// The pen's way through each name, set down by hand: one list of points per stroke, in the units of DEBUG's
// name-centre.png, which also marks where the centre line ends and forks. Between two points the pen takes
// the shortest way along the centre line, so a loop needs a point on its far side, and going back down a
// stem is two points: its end, then back. ("free" is explained below.) "light" after a point says the pen comes to it without pressure
// and leaves a hairline, however thick the ink is there: the way it climbs to the top of a d before it
// comes down hard on the stem.
const ROUTES = {
  "Syed Abdur Rahman": [
    // S: in along the swash, up round the loop, down the shade to the dot
    [[217, 112], [85, 170], [130, 213], [173, 226], [253, 197], [312, 125], [220, 167], [147, 270], [63, 323], [45, 298]],
    // y, and out of its tail through the e
    [[275, 220], [195, 317], [289, 280], [345, 222, "light"], [163, 431], [113, 438], [170, 390], [273, 343], [347, 287], [403, 262], [435, 230], [383, 240], [357, 320], [453, 284]],
    // d: the bowl, up to the top of the stem, down it and out
    [[556, 239], [503, 233], [470, 263], [460, 323], [529, 280], [679, 80, "light"], [520, 323], [600, 264]],
    // A: the hairline up from the dot, and down the stem
    [[675, 297], [683, 323], [765, 285], [821, 235], [979, 111], [990, 107], [917, 180], [797, 324]],
    // its bar: round the loop and out to the right
    [[828, 281], [800, 210], [757, 192], [719, 227], [733, 267], [793, 288], [883, 277], [937, 212]],
    // b
    [[986, 202], [1063, 167], [1118, 93], [1097, 83], [1030, 153], [922, 300], [950, 323], [1004, 282], [1014, 233], [1030, 288], [1042, 282]],
    // d, u, r
    [[1154, 239], [1097, 233], [1063, 267], [1058, 323], [1126, 280], [1276, 81, "light"], [1115, 323], [1173, 294], [1253, 221, "light"], [1190, 323], [1256, 288], [1324, 220, "light"], [1255, 323], [1335, 267], [1363, 225], [1366, 208], [1410, 239], [1355, 310], [1443, 264]],
    // R: the stem
    [[1784, 111], [1749, 124], [1650, 217], [1533, 323], [1515, 298]],
    // its swash, bowl and leg
    [[1666, 134], [1630, 210], [1580, 227], [1554, 197], [1573, 157], [1657, 115], [1749, 124], [1768, 157], [1717, 223], [1679, 226], [1707, 257], [1690, 323], [1765, 249]],
    // a, h, m
    [[1877, 238], [1807, 250], [1777, 290], [1787, 323], [1853, 281], [1912, 223, "light"], [1850, 323], [1897, 294], [2070, 77, "light"], [1880, 322], [2017, 221], [1980, 322], [2108, 221], [2046, 321], [2173, 221], [2115, 321], [2243, 221], [2217, 323], [2276, 289]],
    // a, n
    [[2376, 237], [2333, 225], [2300, 257], [2273, 300], [2283, 323], [2353, 281], [2412, 223, "light"], [2345, 323], [2390, 300], [2470, 222], [2404, 321], [2537, 221], [2507, 323], [2583, 265]],
  ],
  // The page's last line. Each word in one stroke, then its bars and dots. A single i or l is one centre line
  // up and down: up without pressure, back down hard. A bowl (g, o) is entered at its top and goes round
  // to the left; a loop below the line (f, g) goes down its heavy side and back up its hairline.
  "Still figuring it out.": [
    // S: round the swash, up the hairline of the bowl, down the shade to the dot
    [[186, 22], [62, 59], [141, 137], [155, 122, "light"], [234, 98], [276, 25], [204, 54], [141, 137], [80, 216], [13, 209]],
    // t, i, l, l
    [[315, 59], [204, 201], [264, 207], [336, 130, "light"], [264, 207], [296, 228], [342, 198], [503, -13, "light"], [342, 198], [360, 230], [410, 195], [574, -12, "light"], [415, 196], [440, 226], [492, 179], [496, 174, "free"]],
    // the t's bar, the i's dot
    [[251, 100], [330, 100]],
    [[355, 88, "free"], [359, 85, "free"]],
    // f: from its knot up the hairline of the top loop, down the stem to the bottom of the lower loop and up
    // again; i; g; u, r, i, n, g
    [[600, 163], [605, 192], [716, 94], [751, -9], [675, 85], [594, 215], [543, 289], [526, 356], [581, 295], [594, 215], [645, 208], [683, 199],
      [750, 130, "light"], [683, 199], [709, 228], [756, 192],
      [867, 157, "light"], [787, 165], [763, 193], [794, 225], [841, 192], [867, 157, "light"], [897, 133, "light"], [841, 192], [795, 259], [772, 281], [724, 335], [664, 343], [710, 303], [772, 281], [800, 262], [851, 232], [895, 203],
      [967, 131, "light"], [895, 203], [924, 228], [969, 200], [1038, 131, "light"], [969, 200], [1020, 206], [1077, 136],
      [1079, 119], [1077, 136], [1122, 156], [1081, 194], [1088, 231], [1132, 204],
      [1207, 131, "light"], [1138, 205], [1179, 221], [1271, 131], [1241, 205], [1209, 232], [1241, 205, "light"], [1299, 154], [1341, 166], [1313, 233], [1385, 194],
      [1490, 157, "light"], [1408, 166], [1385, 194], [1418, 224], [1464, 191], [1490, 157, "light"], [1519, 134, "light"], [1464, 191], [1417, 259], [1394, 281], [1349, 333], [1287, 342], [1336, 301], [1394, 281], [1417, 259], [1482, 226], [1530, 179], [1534, 174, "free"]],
    // the i's dots
    [[769, 88, "free"], [773, 85, "free"]],
    [[1229, 88, "free"], [1233, 85, "free"]],
    // i, t
    [[1663, 131], [1593, 211], [1663, 200], [1783, 58, "light"], [1738, 104], [1669, 201], [1666, 232], [1745, 181], [1751, 174, "free"]],
    [[1719, 100], [1798, 100]],
    [[1685, 88, "free"], [1689, 85, "free"]],
    // o, u, t, and the full stop
    [[1907, 203], [1923, 134], [1862, 163], [1841, 229], [1907, 203], [1926, 206], [1946, 200], [2016, 131, "light"], [1946, 200], [1973, 229], [2018, 200], [2087, 131, "light"], [2018, 200], [2036, 230], [2079, 200], [2196, 59, "light"], [2154, 104], [2085, 200], [2080, 231], [2163, 178], [2166, 174, "free"]],
    [[2134, 100], [2213, 100]],
    [[2167, 223, "free"], [2172, 219, "free"]],
  ],
};
const HAIR = EM * 0.01; // half the width of a line made without pressure
const PAD = EM * 0.0125; // how far past the ink's edge a stroke of the mask reaches, each side: less leaves ink uncovered
const FORK = EM * 0.045; // how far along a line a fork's other lines thicken the ink around it
const STEP = EM * 0.012; // one piece of a stroke holds half-widths no further apart than this
const SHORT = EM * 0.04; // and is at least this long
const SLOW = EM * 0.1; // the pen is up to speed this far from where it starts, stops or doubles back
const EARLY = EM * 0.2; // ink that shows more than this much pen travel before the pen is nearest it has shown too soon
const SOON = 0.035; // and no more of the ink than this may (what is left is where one line crosses another)

const M = traced.M;
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const at = (x, y) => y * traced.W + x;
const half = new Map(traced.centre.map(([x, y, t]) => [at(x, y), t])); // half the ink's width, along the centre line

const save = async (file, draw, arg) => {
  if (!process.env.DEBUG) return;
  await page.setContent(`<body style="margin:0;background:#fff"><canvas id="c" width="${traced.W}" height="${traced.H}"></canvas>`);
  await page.evaluate(`(${draw})(${JSON.stringify({ png: traced.png, M, W: traced.W, H: traced.H, ...arg })})`);
  await page.locator("#c").screenshot({ path: `${process.env.DEBUG}-${file}.png` });
};
// Every picture starts from the browser's own drawing of the name, faint.
const faint = `async (png) => {
  const g = document.getElementById("c").getContext("2d");
  const img = new Image();
  img.src = png;
  await img.decode();
  g.globalAlpha = 0.15;
  g.drawImage(img, 0, 0);
  g.globalAlpha = 1;
  return g;
}`;
await save("letters", async ({ picture }) => {
  const img = new Image();
  img.src = picture;
  await img.decode();
  document.getElementById("c").getContext("2d").drawImage(img, 0, 0);
}, { picture: same.picture });

// Where the centre line ends (1 way on) and where it forks (3 or more): the places a route is set down from.
const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
const ways = (x, y) => RING.map(([dx, dy]) => half.has(at(x + dx, y + dy))).filter((on, k, ring) => on && !ring[(k + 7) % 8]).length;
const marks = [];
for (const [x, y] of traced.centre) if (ways(x, y) !== 2 && !marks.some((m) => m[2] === ways(x, y) && dist(m, [x - M, y - M]) < 6)) marks.push([x - M, y - M, ways(x, y)]);
// And the line itself, as [x, y, half the ink's width there] in the same units, for a route to be read off by a script.
if (process.env.DEBUG) writeFileSync(`${process.env.DEBUG}-centre.json`, JSON.stringify(traced.centre.map(([x, y, t]) => [x - M, y - M, t])));
if (process.env.DEBUG) console.log(`The centre line ends at ${marks.filter((m) => m[2] === 1).map((m) => m.slice(0, 2).join(",")).join("  ")}\nand forks at ${marks.filter((m) => m[2] > 2).map((m) => m.slice(0, 2).join(",")).join("  ")}`);
await save(
  "centre",
  `async ({ png, centre, marks, M, W, H }) => {
    const g = await (${faint})(png);
    g.font = "13px monospace";
    for (let x = 0; x < W - M; x += 50) {
      g.fillStyle = x % 100 ? "#0001" : "#0003";
      g.fillRect(x + M, 0, 1, H);
      if (x % 100 === 0) (g.fillStyle = "#555"), g.fillText(String(x), x + M + 2, 12);
    }
    for (let y = -M + (M % 50); y < H - M; y += 50) {
      g.fillStyle = y % 100 ? "#0001" : "#0003";
      g.fillRect(0, y + M, W, 1);
      if (y % 100 === 0) (g.fillStyle = "#555"), g.fillText(String(y), 2, y + M - 2);
    }
    g.fillStyle = "#d00";
    for (const [x, y] of centre) g.fillRect(x, y, 1, 1);
    g.font = "10px monospace";
    for (const [x, y, ways] of marks) {
      g.fillStyle = ways === 1 ? "#06c" : "#080";
      g.fillRect(x + M - 2, y + M - 2, 5, 5);
      g.fillText(x + "," + y, x + M + 5, y + M + (ways === 1 ? -4 : 12));
    }
  }`,
  { centre: traced.centre, marks },
);

const route = ROUTES[traced.name];
if (!route?.length) throw new Error(`no pen route for "${traced.name}": set one down in ROUTES, from DEBUG's name-centre.png`);

const snap = ([x, y]) => {
  const near = traced.centre.reduce((a, b) => (dist(a, [x + M, y + M]) <= dist(b, [x + M, y + M]) ? a : b));
  if (dist(near, [x + M, y + M]) > EM * 0.05) throw new Error(`route: ${x}, ${y} is ${round(dist(near, [x + M, y + M]))} from the centre line`);
  return near.slice(0, 2);
};
const AROUND = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
const way = (a, b) => {
  const from = new Map([[at(...a), null]]);
  const queue = [a];
  for (const p of queue) {
    if (p[0] === b[0] && p[1] === b[1]) break;
    for (const [dx, dy] of AROUND) {
      const q = [p[0] + dx, p[1] + dy];
      if (half.has(at(...q)) && !from.has(at(...q))) {
          from.set(at(...q), p);
          queue.push(q);
        }
    }
  }
  if (!from.has(at(...b))) throw new Error(`route: the centre line does not join ${a[0] - M}, ${a[1] - M} to ${b[0] - M}, ${b[1] - M}`);
  const path = [];
  for (let p = b; p; p = from.get(at(...p))) path.push(p);
  return path.reverse();
};
// A line through fewer of its points, none of the rest further than `tol` from it (Ramer-Douglas-Peucker).
const simplify = (pts, tol) => {
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay, bx, by] = [...pts[a], ...pts[b]];
    const l2 = (bx - ax) ** 2 + (by - ay) ** 2;
    let [worst, far] = [0, -1];
    for (let i = a + 1; i < b; i++) {
      const u = l2 ? Math.max(0, Math.min(1, ((pts[i][0] - ax) * (bx - ax) + (pts[i][1] - ay) * (by - ay)) / l2)) : 0;
      const d = dist(pts[i], [ax + u * (bx - ax), ay + u * (by - ay)]);
      if (d > worst) [worst, far] = [d, i];
    }
    if (worst > tol) {
      keep[far] = 1;
      stack.push([a, far], [far, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
};
// Joined by curves, not corners: smoother under the pen's tip, and Safari restarts the dashes of a path of
// more than 127 straight pieces (see curved() in src/lib/line.ts, which this repeats).
const curve = (pts) => {
  const p = pts.map(([x, y]) => [x - M, y - M]);
  if (p.length < 3) return `M${p[0].join(" ")}L${p[1].join(" ")}`;
  const mids = p.slice(1, -1).map(([x, y], i) => `${(x + p[i + 2][0]) / 2} ${(y + p[i + 2][1]) / 2}`);
  return `M${p[0].join(" ")}Q${p[1].join(" ")} ${mids.join("T")}L${p.at(-1).join(" ")}`;
};

// "free" after a point puts it off the centre line, where the ink runs on past the line's end: the tip of a
// hairline, or the long way of an oval dot (whose centre line is a pixel or two). The pen goes to it or from
// it straight, as wide as the ink where it leaves the line.
const off = new Map(); // half the ink's width along those straight ways
const thick = (p) => half.get(at(...p)) ?? traced.centre.reduce((a, b) => (dist(a, p) <= dist(b, p) ? a : b))[2];
const straight = (a, b) => {
  const [n, w] = [Math.max(1, Math.round(dist(a, b))), thick(a)];
  const line = Array.from({ length: n + 1 }, (_, i) => [Math.round(a[0] + ((b[0] - a[0]) * i) / n), Math.round(a[1] + ((b[1] - a[1]) * i) / n)]);
  for (const p of line) if (!half.has(at(...p))) off.set(at(...p), w);
  return line.filter((p, i) => i === 0 || at(...p) !== at(...line[i - 1]));
};

const strokes = route.map((points, n) => {
  const free = points.map((p) => p[2] === "free");
  const stops = points.map((p, i) => (free[i] ? [p[0] + M, p[1] + M] : snap(p)));
  const trail = [stops[0]];
  const light = [false]; // was the pen light on its way to this pixel of the trail?
  const given = [];
  for (let i = 1; i < stops.length; i++) {
    for (const p of (free[i] || free[i - 1] ? straight : way)(stops[i - 1], stops[i]).slice(1)) {
      trail.push(p);
      light.push(points[i][2] === "light");
    }
    given.push(trail.length - 1);
  }
  if (trail.length < 2) throw new Error(`route: stroke ${n} goes nowhere`);
  const last = trail.length - 1;
  // The pen doubles back where the trail soon returns to where it has just been.
  const backs = given.filter((t) => t < last && dist(trail[Math.max(0, t - 6)], trail[Math.min(last, t + 6)]) < 4);
  // The trail's pieces part there, and where the pressure changes.
  const parts = [...new Set([0, ...backs, ...given.filter((t) => t < last && light[t] !== light[t + 1]), last])].sort((a, b) => a - b);

  const pieces = [];
  for (let r = 0; r + 1 < parts.length; r++) {
    const run = trail.slice(parts[r], parts[r + 1] + 1);
    const soft = light[parts[r] + 1];
    const h = run.map((p) => half.get(at(...p)) ?? off.get(at(...p)));
    // At a fork the centre line is as far from an edge as the thickest line that meets there. This line keeps
    // its own weight through it: what it had on the way in, turning steadily into what it has on the way out.
    const far = [0];
    for (let i = 1; i < run.length; i++) far.push(far[i - 1] + dist(run[i], run[i - 1]));
    const near = run.map((_, i) => run.some((p, f) => Math.abs(far[f] - far[i]) <= FORK && ways(...p) > 2));
    for (let a = 0; a < run.length; a++) {
      if (!near[a]) continue;
      let b = a;
      while (near[b + 1]) b++;
      const [was, next] = [h[a - 1], h[b + 1]];
      for (let i = a; i <= b; i++) h[i] = Math.min(h[i], was === undefined ? (next ?? h[i]) : next === undefined ? was : was + ((next - was) * (far[i] - far[a])) / (far[b] - far[a] || 1));
      a = b;
    }
    if (soft) for (let i = 0; i < h.length; i++) h[i] = Math.min(h[i], HAIR);
    const first = pieces.length;
    let [from, lo, hi, len] = [0, h[0], h[0], 0];
    for (let i = 1; i < run.length; i++) {
      len += dist(run[i], run[i - 1]);
      const end = i === run.length - 1;
      if (!end && (Math.max(hi, h[i]) - Math.min(lo, h[i]) <= STEP || len < SHORT)) {
        [lo, hi] = [Math.min(lo, h[i]), Math.max(hi, h[i])];
        continue;
      }
      if (end) hi = Math.max(hi, h[i]);
      if (end && len < SHORT && pieces.length > first) {
        pieces.at(-1).pts.push(...run.slice(from + 1));
        pieces.at(-1).half = Math.max(pieces.at(-1).half, hi);
      } else pieces.push({ pts: run.slice(from, i + 1), half: hi, soft });
      [from, lo, hi, len] = [i, h[i], h[i], 0];
    }
  }

  // How fast the pen goes: slower the tighter it turns (speed goes as the cube root of the turn's radius,
  // as a hand's does), and nearly still where it starts, stops and doubles back.
  const along = [0];
  for (let i = 1; i <= last; i++) along.push(along[i - 1] + dist(trail[i], trail[i - 1]));
  const clamp = (i) => Math.max(0, Math.min(last, i));
  const heading = (i) => Math.atan2(trail[clamp(i + 8)][1] - trail[clamp(i - 8)][1], trail[clamp(i + 8)][0] - trail[clamp(i - 8)][0]);
  const halts = [0, ...backs, last];
  const speed = trail.map((_, i) => {
    const turn = Math.abs(((heading(clamp(i + 8)) - heading(clamp(i - 8)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
    const radius = (along[clamp(i + 8)] - along[clamp(i - 8)]) / Math.max(turn, 1e-3);
    const near = Math.min(...halts.map((t) => Math.abs(along[i] - along[t])));
    return Math.cbrt(Math.min(1, radius / (EM / 2))) * (0.3 + 0.7 * Math.min(1, near / SLOW));
  });
  const time = [0];
  for (let i = 1; i <= last; i++) time.push(time[i - 1] + (along[i] - along[i - 1]) / ((speed[i] + speed[i - 1]) / 2));
  const cx = trail.reduce((s, p) => s + p[0], 0) / trail.length;
  return { trail, pieces, along, time, word: Math.max(0, traced.wordEnds.findIndex((e) => cx < e)) };
});

const whole = strokes.reduce((s, x) => s + x.time.at(-1), 0);
const ds = strokes.flatMap((s) => s.pieces.map((p) => curve(simplify(p.pts, 1.2))));
// A light line lies inside thicker ink, so it is no wider than itself; any other reaches past its ink's edge.
const widths = strokes.flatMap((s) => s.pieces.map((p) => Math.ceil(p.soft ? 2 * p.half : 2 * (p.half + PAD))));
let k = 0;
// The pieces as the page will draw them. How long is each? Do they uncover all the ink between them? And,
// written out in order, does any ink show before the pen has come to it: uncovered by a stroke passing by?
const drawn = await page.evaluate(
  async ({ png, W, H, M, pen, early }) => {
    const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d", { willReadFrequently: true });
    const paths = pen.map((pieces) =>
      pieces.map((p) => {
        const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
        el.setAttribute("d", p.d);
        return { ...p, el, len: el.getTotalLength(), shape: new Path2D(p.d) };
      }),
    );
    const img = new Image();
    img.src = png;
    await img.decode();

    const full = sheet(W, H);
    full.drawImage(img, 0, 0);
    const ink = full.getImageData(0, 0, W, H).data;
    full.clearRect(0, 0, W, H);
    full.translate(M, M);
    full.lineCap = full.lineJoin = "round";
    for (const p of paths.flat()) {
      full.lineWidth = p.width;
      full.stroke(p.shape);
    }
    const mask = full.getImageData(0, 0, W, H).data;
    const bare = [];
    for (let i = 0; i < W * H; i++) if (ink[i * 4 + 3] > 127 && mask[i * 4 + 3] < 255) bare.push([i % W, (i / W) | 0]);

    // The writing again at half size, a few units of pen travel at a time: `first` is the moment each inked
    // pixel is uncovered, `tips` where the pen is at each moment.
    const [S, GAP, EVERY] = [0.5, 4, 5];
    const [w, h] = [Math.ceil(W * S), Math.ceil(H * S)];
    const half = sheet(w, h);
    half.drawImage(img, 0, 0, W * S, H * S);
    const small = half.getImageData(0, 0, w, h).data;
    const inked = [];
    for (let i = 0; i < w * h; i++) if (small[i * 4 + 3] > 127) inked.push(i);
    half.clearRect(0, 0, w, h);
    half.setTransform(S, 0, 0, S, M * S, M * S);
    half.lineCap = half.lineJoin = "round";
    const first = new Int32Array(w * h).fill(-1);
    const tips = [];
    const spans = []; // each stroke's first and last moment
    for (const pieces of paths) {
      const total = pieces.reduce((sum, p) => sum + p.len, 0);
      spans.push([tips.length]);
      for (let at = 0; ; at = Math.min(total, at + GAP)) {
        let run = 0;
        for (const p of pieces) {
          if (at >= run && at <= run + p.len) {
            const q = p.el.getPointAtLength(at - run);
            tips[tips.length] = [(q.x + M) * S, (q.y + M) * S];
            break;
          }
          run += p.len;
        }
        if (tips.length % EVERY === 0 || at === total) {
          run = 0;
          for (const p of pieces) {
            if (at > run) {
              half.lineWidth = p.width;
              half.setLineDash([Math.min(p.len, at - run), 1e6]);
              half.stroke(p.shape);
            }
            run += p.len;
          }
          const now = half.getImageData(0, 0, w, h).data;
          for (const i of inked) if (first[i] < 0 && now[i * 4 + 3] > 127) first[i] = tips.length - 1;
        }
        if (at === total) break;
      }
      spans.at(-1).push(tips.length - 1);
    }
    // A pixel is the pen's own when the pen is nearest it (the first time, where it passes twice).
    const out = sheet(w, h);
    const picture = out.createImageData(w, h);
    let soon = 0;
    for (const i of inked) {
      const [x, y] = [i % w, (i / w) | 0];
      let [near, when] = [Infinity, -1];
      for (let t = 0; t < tips.length; t++) {
        const d = Math.hypot(tips[t][0] - x, tips[t][1] - y);
        if (d < near - 1.5) [near, when] = [d, t];
      }
      const n = spans.findIndex(([, last]) => first[i] <= last);
      const late = (when - first[i]) * GAP > early;
      soon += late;
      // Each stroke in its own colour, dark where it begins and pale where it ends; black where ink showed too soon.
      const c = late || first[i] < 0 ? [0, 0, 0] : hsl((n * 67) % 360, 0.3 + (0.5 * (first[i] - spans[n][0])) / (spans[n][1] - spans[n][0] || 1));
      picture.data.set([...c, 255], i * 4);
    }
    function hsl(hue, l) {
      const f = (k) => l - 0.9 * Math.min(l, 1 - l) * Math.max(-1, Math.min((k + hue / 30) % 12 - 3, 9 - ((k + hue / 30) % 12), 1));
      return [f(0), f(8), f(4)].map((v) => Math.round(v * 255));
    }
    out.putImageData(picture, 0, 0);
    return { lens: paths.flat().map((p) => p.len), bare, soon, inked: inked.length, order: out.canvas.toDataURL() };
  },
  { png: traced.png, W: traced.W, H: traced.H, M, early: EARLY, pen: strokes.map((s) => s.pieces.map(() => ({ d: ds[k], width: widths[k++] }))) },
);

k = 0;
const out = {
  name: traced.name,
  size: EM,
  box: traced.box.map(round),
  baseline: round(traced.baseline),
  // The letters' outlines, in the font's own units (y up): each goes at [x, baseline], scaled by size / upm.
  upm: font.unitsPerEm,
  letters,
  // The pen's strokes, in the order they are written. `time` is a stroke's share of all the writing (they add
  // up to 1), and `pace` how far along it the pen is at equal steps of that time. `word` tells the opening
  // where to pause. A stroke is cut where its line changes weight, into pieces a mask draws `width` wide:
  // the ink under it and `margin` more on each side (what is drawn small needs more: see src/lib/handwriting.ts).
  // A `soft` piece is the pen going up a stem without pressure: a hairline, with no margin.
  margin: PAD,
  pen: strokes.map((s) => {
    const steps = Math.max(4, Math.round((s.time.at(-1) / whole) * 240));
    let i = 0;
    const pace = Array.from({ length: steps + 1 }, (_, j) => {
      const t = (j / steps) * s.time.at(-1);
      while (i < s.time.length - 2 && s.time[i + 1] < t) i++;
      const u = (t - s.time[i]) / (s.time[i + 1] - s.time[i] || 1);
      return Math.round(((s.along[i] + u * (s.along[i + 1] - s.along[i])) / s.along.at(-1)) * 1000) / 1000;
    });
    return {
      word: s.word,
      time: Math.round((s.time.at(-1) / whole) * 1e4) / 1e4,
      pace,
      pieces: s.pieces.map((p) => ({ d: ds[k], len: Math.ceil(drawn.lens[k]), width: widths[k++], ...(p.soft && { soft: true }) })),
    };
  }),
};

writeFileSync(
  OUT,
  `// Written by scripts/trace-signature.mjs (npm run trace:${NAME}). Do not edit by hand.
// "${out.name}" as paths: the typeface's own outlines, and the pen strokes that write them, in the order they
// are written. Strokes are in the units of a box ${out.box[0]} x ${out.box[1]}, the source's own (${SOURCE}) at ${out.size}px type.
export const ${NAME} = ${JSON.stringify(out, null, 1).replace(/\n\s+(?=[^{}\[\]]*[}\]])/g, " ")};
`,
);
const count = out.pen.reduce((s, x) => s + x.pieces.length, 0);
console.log(`${out.name}: ${out.pen.length} strokes in ${count} pieces (${out.pen.reduce((s, x) => s + x.pieces.reduce((a, p) => a + p.len, 0), 0)} units of line, ${ds.join("").length} characters of path). Drawn in full they leave ${drawn.bare.length} of ${same.inked} inked pixels uncovered. Written out, ${((100 * drawn.soon) / drawn.inked).toFixed(2)}% of the ink shows more than ${EARLY} units of pen travel before the pen comes to it.`);
if (process.env.DEBUG) writeFileSync(`${process.env.DEBUG}-order.png`, Buffer.from(drawn.order.split(",")[1], "base64"));

await save(
  "strokes",
  `async ({ png, pen, bare, M }) => {
    const g = await (${faint})(png);
    g.font = "20px monospace";
    g.lineCap = g.lineJoin = "round";
    pen.forEach((s, n) => {
      const colour = "hsl(" + ((n * 67) % 360) + " 85% 40%";
      for (const p of s.pieces) {
        const path = new Path2D(p.d);
        g.setTransform(1, 0, 0, 1, M, M);
        // What the mask uncovers, pale, and the pen's own line through it.
        g.strokeStyle = colour + " / 0.18)";
        g.lineWidth = p.width;
        g.stroke(path);
        g.strokeStyle = colour + ")";
        g.lineWidth = 2;
        g.stroke(path);
      }
      const [x, y] = s.pieces[0].d.slice(1).split(/[LQ ]/).map(Number);
      g.fillStyle = colour + ")";
      g.beginPath();
      g.arc(x, y, 6, 0, 7); // a dot where the stroke starts
      g.fill();
      g.fillText(String(n), x + 8, y - 8);
    });
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#f00";
    for (const [x, y] of bare) g.fillRect(x - 1, y - 1, 3, 3);
  }`,
  { pen: out.pen, bare: drawn.bare },
);
if (drawn.bare.length) throw new Error("the strokes do not uncover all the ink: red in DEBUG's name-strokes.png");
if (drawn.soon > SOON * drawn.inked) throw new Error("too much ink shows before the pen comes to it: black in DEBUG's name-order.png");
await browser.close();
