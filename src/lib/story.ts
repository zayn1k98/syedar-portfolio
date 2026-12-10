/**
 * Where the reader is in the Act IV–V system. One mutable object shared by the page and the 3D scene, so a
 * scroll costs no React render: the page measures it on layout changes and stores scrollY on scroll; the
 * scene reads it when it draws. Everything the scene shows is a pure function of these numbers.
 */
export const story = {
  /** window.scrollY and innerHeight, as of the last scroll or resize. */
  y: 0,
  vh: 1,
  /** Page y of each [data-beat]'s top, then the bottom of the last one. */
  beats: [] as number[],
  names: [] as string[],
  /** Page y of the rail the stage is pinned inside, and the stage's sticky top and height. */
  railTop: 0,
  railBottom: 0,
  stickyTop: 0,
  stageH: 0,
  /** Set by the scene: asks for one frame. */
  invalidate: () => {},
};

/** The reading line: what is this far down the screen is what is being read. */
const READ = 0.55;
/** The pen tip of the Unfolding Line (Chapter.tsx draws the 2D line to this height). */
export const PEN = 0.68;

/** Beat index plus how far through it (0..1): 0 before the first beat, the beat count after the last. */
export function progress() {
  const { beats } = story;
  const r = story.y + READ * story.vh;
  const n = beats.length - 1;
  for (let i = n - 1; i >= 0; i--) if (r >= beats[i]) return Math.min(n, i + (r - beats[i]) / (beats[i + 1] - beats[i] || 1));
  return 0;
}

/** The beat under the reading line, by its data-beat name ("" above the first). */
export function activeBeat() {
  const r = story.y + READ * story.vh;
  if (!story.beats.length || r < story.beats[0]) return "";
  return story.names[Math.min(story.names.length - 1, Math.floor(progress()))];
}

/** The stage's top on screen, as `position: sticky` places it: with the rail, pinned, then leaving with the rail. */
export function stageTop() {
  const { y, railTop, railBottom, stickyTop, stageH } = story;
  return Math.min(Math.max(stickyTop, railTop - y), railBottom - y - stageH);
}
