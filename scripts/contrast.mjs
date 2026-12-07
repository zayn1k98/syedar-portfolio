// WCAG 2.2 contrast check for every text and interactive colour pair, both themes.
// Run: npm run check:contrast   (exits 1 if any pair fails)
import { palette } from "../src/design/tokens.ts";

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// [foreground, background, minimum, use]
const pairs = [
  ["ink", "bg", 4.5, "body text"],
  ["ink", "surface", 4.5, "text on surface"],
  ["ink", "raised", 4.5, "text on raised surface"],
  ["muted", "bg", 4.5, "secondary text"],
  ["muted", "surface", 4.5, "secondary text on surface"],
  ["muted", "raised", 4.5, "secondary text on raised surface"],
  ["accent", "bg", 4.5, "links, proof marks, focus ring"],
  ["accent", "surface", 4.5, "links on surface"],
  ["accent", "raised", 4.5, "links on raised surface"],
  ["onAccent", "accent", 4.5, "text on accent fill"],
  ["thread", "bg", 3, "the Unfolding Line (graphic)"],
];

let failed = false;
for (const [theme, t] of Object.entries(palette)) {
  console.log(`\n${theme}`);
  for (const [fg, bg, min, use] of pairs) {
    const r = ratio(t[fg], t[bg]);
    const ok = r >= min;
    if (!ok) failed = true;
    console.log(
      `  ${ok ? "pass" : "FAIL"}  ${r.toFixed(2).padStart(5)}:1  (min ${min})  ${fg} ${t[fg]} on ${bg} ${t[bg]}  — ${use}`,
    );
  }
}
if (failed) process.exit(1);
