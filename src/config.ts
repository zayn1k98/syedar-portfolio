// Switches for the whole site. Set either to false and rebuild.
export const features = {
  /** 3D scenes (three.js). When false every scene shows its 2D version and no 3D code is downloaded. */
  three: true,
  /** Scroll-linked motion, reveals and smooth scrolling. When false the site is static, as with prefers-reduced-motion. */
  motion: true,
};

/** Where the Unfolding Line leaves Act I, as a percentage of the width. Act II starts from the same point. */
export const LINE_X = { desktop: 72, mobile: 78 };
/** The gutter the line runs down for the rest of the page (percentage of the width). */
export const GUTTER_X = 2.5;
/** Where the line enters the Act IV–V stage at its top and leaves it at its bottom (percentage of the width). */
export const PORT_X = 75;
