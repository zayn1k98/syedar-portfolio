// Single source of truth for colour and motion. The layout turns these into CSS
// variables, the 3D scenes read them directly, and scripts/contrast.mjs checks them.

export const palette = {
  light: {
    bg: "#F4F0E7", // warm ivory
    surface: "#ECE7DB",
    raised: "#E3DDCF",
    ink: "#1C1B19", // charcoal
    muted: "#5F5B53",
    rule: "#D6D0C2",
    accent: "#2242C7", // cobalt
    onAccent: "#FFFFFF",
    thread: "#1C1B19", // the Unfolding Line: ink on paper
  },
  dark: {
    bg: "#0C0D10", // obsidian
    surface: "#131519", // graphite
    raised: "#1A1D22",
    ink: "#ECEAE5",
    muted: "#9EA2A9", // silver
    rule: "#272B31",
    accent: "#7AA2FF", // electric blue
    onAccent: "#0C0D10",
    thread: "#7AA2FF", // the Unfolding Line: a lit filament
  },
} as const;

export type Theme = keyof typeof palette;
export type Tokens = Record<keyof (typeof palette)["light"], string>;

export const motionTokens = {
  ease: {
    out: [0.22, 1, 0.36, 1], // calm ease-out, for reveals
    inOut: [0.65, 0, 0.35, 1], // gentle in-out, for transitions
  },
  duration: { short: 0.18, medium: 0.42, long: 0.9 }, // seconds
  stagger: 0.07,
} as const;

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
const vars = (t: Tokens) =>
  Object.entries(t)
    .map(([k, v]) => `--${kebab(k)}:${v}`)
    .join(";");

const { ease, duration, stagger } = motionTokens;

/** CSS injected in <head>: colour tokens per theme plus motion tokens. */
export const tokenCss =
  // Registered as colours so a theme switch can transition the tokens themselves.
  Object.keys(palette.light)
    .map(
      (k) =>
        `@property --${kebab(k)}{syntax:"<color>";inherits:true;initial-value:${palette.light[k as keyof Tokens]}}`,
    )
    .join("") +
  `:root{${vars(palette.light)};color-scheme:light;` +
  `--ease-out:cubic-bezier(${ease.out});--ease-in-out:cubic-bezier(${ease.inOut});` +
  `--dur-s:${duration.short * 1000}ms;--dur-m:${duration.medium * 1000}ms;--dur-l:${duration.long * 1000}ms;` +
  `--stagger:${stagger * 1000}ms}` +
  `[data-theme="dark"]{${vars(palette.dark)};color-scheme:dark}` +
  // Only while the switch is being thrown, so first paint never animates.
  `.theme-switching{transition:${Object.keys(palette.light)
    .map((k) => `--${kebab(k)} var(--dur-m) var(--ease-in-out)`)
    .join(",")}}`;

/** Runs before first paint: the theme (stored choice, else the system preference), and whether the opening plays. */
export const themeScript =
  `(function(){var d=document.documentElement;d.classList.add("js");try{var t=localStorage.getItem("theme");` +
  `if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";` +
  `d.dataset.theme=t}catch(e){d.dataset.theme="light"}` +
  // The opening plays on a full load of the home page: not on a deep link, not with motion off, and once
  // per session (a reload does not repeat it; a browser that keeps no session storage sees it each time).
  `try{if(location.pathname==="/"&&!location.hash&&!window.__noIntro&&!d.classList.contains("no-motion")` +
  `&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var s;try{s=sessionStorage.getItem("intro");` +
  `sessionStorage.setItem("intro","1")}catch(e){}if(!s)d.classList.add("intro")}}catch(e){}})()`;
