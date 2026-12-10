/**
 * Where the reader is in the Act IV–V system. One mutable object shared by the page and the 3D scene, so a
 * scroll costs no React render: the page measures it on layout changes and stores scrollY on scroll; the
 * scene reads it when it draws. Everything the scene shows is a pure function of these numbers.
 */
export const story = {
  /** window.scrollY and innerHeight, as of the last scroll or resize. */
  y: 0,
  vh: 1,
  /**
   * Where progress passes each knot, as pairs (scrollY, progress), increasing. A beat starts as its top reaches the
   * reading line; one whose text is held ([data-hold], sticky) starts as its text sticks and runs to 0.95 as it is
   * let go, so its motion plays while the text holds still (an essay's held text spans 0.1..0.9, see SystemStory). The last knot is the end of the last beat.
   */
  knots: [] as number[],
  names: [] as string[],
  /** Page y of the rail the stage is pinned inside, and the stage's sticky top and height. */
  railTop: 0,
  railBottom: 0,
  stickyTop: 0,
  stageH: 0,
  /** The reading line, as a fraction of the screen: what crosses it is what is being read (see SystemStory). */
  read: 0.55,
  /** Set by the scene: asks for one frame. */
  invalidate: () => {},
};

/** The pen tip of the Unfolding Line (Chapter.tsx draws the 2D line to this height). */
export const PEN = 0.68;

/**
 * Beat index plus how far through it (0..1), and the beat count after the last. Before the first beat it runs from
 * -1, as the stage pins, to 0, as the first beat reaches the reading line: the system assembled, the thread entering.
 */
export function progress() {
  const { knots: k, y, railTop, stickyTop } = story;
  if (k.length < 4) return 0;
  if (y >= k[k.length - 2]) return k[k.length - 1];
  for (let i = k.length - 4; i >= 0; i -= 2) if (y >= k[i]) return k[i + 1] + ((k[i + 3] - k[i + 1]) * (y - k[i])) / (k[i + 2] - k[i] || 1);
  const pin = railTop - stickyTop;
  const span = k[0] - pin;
  return span > 0 ? Math.max(-1, (y - pin) / span - 1) : 0;
}

/** The scroll position at which progress is p (-1 to the number of beats): progress's inverse. */
export function scrollFor(p: number) {
  const k = story.knots;
  if (p < 0 && k.length) {
    const pin = story.railTop - story.stickyTop;
    return pin + (Math.max(-1, p) + 1) * (k[0] - pin);
  }
  for (let i = 0; i + 3 < k.length; i += 2) if (p <= k[i + 3]) return k[i] + ((k[i + 2] - k[i]) * (Math.max(p, k[i + 1]) - k[i + 1])) / (k[i + 3] - k[i + 1] || 1);
  return k[k.length - 2] ?? 0;
}

/** The beat being read, by its data-beat name ("" before the first). */
export function activeBeat() {
  if (story.knots.length < 4 || story.y < story.knots[0]) return "";
  return story.names[Math.min(story.names.length - 1, Math.floor(progress()))];
}

/** The stage's top on screen, as `position: sticky` places it: with the rail, pinned, then leaving with the rail. */
export function stageTop() {
  const { y, railTop, railBottom, stickyTop, stageH } = story;
  return Math.min(Math.max(stickyTop, railTop - y), railBottom - y - stageH);
}
