# Syed Abdur Rahman: portfolio

"The Art of Figuring Things Out." A five-act home page and four case studies, held together by one line that starts as a knot and ends resolved.

Built with Next.js 16 (App Router), React 19 and TypeScript.

**Before publishing, read [`docs/PLACEHOLDERS.md`](docs/PLACEHOLDERS.md).** The site is complete as a build, but several passages are drafts and several facts are still to be confirmed. Each is marked on the page.

## Setup

Needs Node 20.9 or later to build and run. The two helper scripts that read TypeScript directly (`check:contrast`, `docs:verify`) need Node 22.18 or later.

```bash
npm install
npm run dev          # http://localhost:3000
```

For a production run:

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.example npm run build
npm run start
```

`NEXT_PUBLIC_SITE_URL` sets the canonical URLs, the sitemap, `robots.txt` and the share images. Without it they point at `localhost`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server. |
| `npm run build` | Production build. |
| `npm run start` | Serves the production build. |
| `npm run lint` | ESLint. |
| `npm run check:contrast` | Checks every text and interactive colour pair in both themes against WCAG 2.2 AA. Fails if any pair is below its minimum. |
| `npm run docs:verify` | Rewrites `docs/VERIFICATION.md` from the claims register. |
| `npm run perf:scroll` | Scrolls a page through the smooth scroller and reports dropped frames and long tasks. Use `BASE=http://localhost:3000 npm run perf:scroll -- /work/student-experience light`; add `CPU=4` for a 4x slowdown, or `HEADED=1` to run in a visible window at the display's real refresh rate (120 Hz on a ProMotion screen; headless Chrome is always 60). Run it against a production build. |
| `npm run trace:signature` | Reads the script typeface's own outlines for the name, traces the pen strokes that write them, checks both, and writes `src/lib/signature.ts`. Needs the site running (`BASE=http://localhost:3000` by default) and Google Chrome. It stops if the outlines do not match the browser's own drawing of the name, if the strokes leave any ink uncovered, or if it has no route for the name: the pen's route is set down by hand, as waypoints in `ROUTES` in the script. Add `DEBUG=/some/name` for four pictures: the outlines over the browser's text, the centre line on a grid (what a route is set down from), the strokes numbered in writing order, and the ink by when it shows. |
| `npm run qa` | 87 end-to-end checks against a running build. Needs Google Chrome installed. Use `BASE=http://localhost:3000 npm run qa`. For Safari's engine: `npx playwright-core install webkit`, then add `BROWSER=webkit`. |

## Where things are

```
src/
  config.ts            switches for 3D and motion; where the line sits
  design/tokens.ts     colours and motion timings (the one source for CSS, 3D and the contrast check)
  content/             all copy and facts (edit here, not in components)
    site.ts            name, role, contact details, the acts and the header order
    claims.ts          every number and factual claim, with its source
    acts.ts            copy for the home page
    case-studies/      one file per case study
  components/
    acts/              the five acts of the home page
    case/              case-study layouts and their illustrations
    three/             the three 3D scenes
  app/                 routes, metadata, share images, sitemap, robots, 404 and error pages
  proxy.ts             sends unknown /work/... addresses to the 404 page
scripts/               contrast check, verification sheet, QA, scroll probe, signature tracer
docs/                  rationale, verification sheet, test report, placeholders
```

## Editing content

All copy lives in `src/content`. Components only read from it.

- **Contact details:** `src/content/site.ts`, the `contact` object. A `null` value shows as a marked placeholder and is left out of the structured data. Fill in the email, LinkedIn and GitHub URLs, and put a résumé PDF in `public/` and set its path.
- **"In brief" (Act II):** the plain-language sentence and the four linked project descriptions are `person.brief` in `src/content/acts.ts`. The tools are behind "The toolkit, for those who want it" and are read from `stack` in `site.ts`.
- **The portrait:** `src/assets/portrait.jpg`. Replace the file and keep the name. The crop is `object-position` under `.photo` in `src/components/acts/acts.module.css`.
- **The headline:** `tagline` in `site.ts` is what screen readers, the tab title and the share image use. The three lines on screen, and which word is the coloured one, are in `src/components/acts/ActOne.tsx`. Change both together.
- **The opening (a pen writes the name; a thread then leaves its last letter and runs on into the line in Act I):** `src/components/Intro.tsx` and `Intro.module.css` run the sequence; the signature is `src/components/Signature.tsx` (an SVG of the typeface's own outlines, with the pen's strokes as a mask over them) and the writing is `handwriting()` in `src/lib/handwriting.ts`, one GSAP timeline that draws the strokes in order by their dashes and carries the pen's tip. It plays once per browser session, on a full load of the home page and nowhere else (to see it again, open the site in a new tab or window; a reload does not repeat it). **How long the writing takes is `WRITE` in `Intro.tsx`** (3.2 seconds); the pauses between strokes and words are `LIFT` and `WORD` in `handwriting.ts`. The order in which the page then arrives is set by the `intro-reveal` rules in `ActOne.module.css` and `Nav.module.css`, with the timings at the top of `Intro.tsx`. The outlines and strokes are in `src/lib/signature.ts`, which is written by `npm run trace:signature`; **if the name or the script typeface changes, the pen needs a new route set down by hand in that script** (see the table above). Until then the opening shows the name for a second without writing it. To remove the opening, delete the `intro` line at the end of `themeScript` in `src/design/tokens.ts`. Tests switch it off by setting `window.__noIntro = true` before the page loads.
- **The Act IV illustration:** the parts, links and the highlighted request are data in `src/lib/system.ts`; the 2D and 3D drawings are both made from it.
- **The logo:** the name set in Pinyon Script (`src/app/layout.tsx` loads the font; `.logo` in `src/components/Nav.module.css` styles it). The site icon (`src/app/icon.svg`) is the signature's own capital S, the typeface's outline from `src/lib/signature.ts`, thickened by an outline in its own colour so its hairlines survive at 16 px. If the script face changes, take the new S from the regenerated `signature.ts`.
- **Home page copy:** `src/content/acts.ts`. The personal passage and the three essays carry a draft flag (`draft` and `essaysDraft`). Replace the text with Syed's own words, then delete the flag and the "Draft" mark goes away.
- **Numbers and facts:** `src/content/claims.ts`. Pages read their numbers from this file. When a figure is confirmed, change its `status` from `"verify"` to `"supplied"`, then remove the matching `confirm` note (case-study file) or `verify: true` (the `facts` list in `acts.ts`) so the "To confirm" mark comes off the page. Run `npm run docs:verify` afterwards.
- **Case-study copy:** each section in a case-study file has a `body`, and optionally `confirm` (a note shown as "To confirm") or `draft: true`. Delete the note or flag once the text is right.
- **The career timeline:** left out for now. To bring it back, add `{ id: "journey", title: "The Evolution", nav: "Journey", short: "Journey" }` to `acts` in `site.ts` between `depth` and `contact`, add `"journey"` to `navOrder`, and add a section component to `src/app/page.tsx`. The numerals renumber themselves.

## Adding a case study

1. Copy a file in `src/content/case-studies/` and edit it. Give it a new `slug`. All eight sections are required by the `CaseStudy` type.
2. Add it to the `caseStudies` array in `src/content/case-studies/index.ts`. The order there is the order on the home page.
3. Write a layout in `src/components/case/` (each case study has its own) and register it by slug in `src/components/case/layouts.ts`. `Parts.tsx` has the shared pieces: `Part` for a section, `Illustration` for a marked sketch.
4. Add one line for the home-page index in `work.facts` in `src/content/acts.ts`.

The route, page title, share image, sitemap entry, "Related work" block and the 404 rule all follow from step 2.

## Turning off 3D and motion

`src/config.ts`:

```ts
export const features = { three: true, motion: true };
```

- `three: false`: no 3D code is ever downloaded. Every scene shows its 2D drawing instead.
- `motion: false`: no smooth scrolling, no scroll-linked drawing, no reveals, no route cross-fade. The page is static and complete.

The feel of the smooth scroll is one number: `lerp` in `src/components/Providers.tsx`. Lower glides longer, higher follows the wheel more closely.

Readers get the same result without a rebuild: the site follows the system "reduce motion" setting, and 3D is skipped on phones, on low-power devices and where WebGL is missing.

## Dependencies, and why each is there

| Package | Why |
|---|---|
| `next`, `react`, `react-dom` | The framework. |
| `motion` | Scroll-linked values for the line and the word-by-word passage. |
| `lenis` | Smooth scrolling on desktop pointers. Loaded only there. |
| `gsap` | The timeline that writes the name in the opening (the core only, no plugins). Its licence is GSAP's own "standard no-charge" licence, not MIT: free to use, including commercially, but read it before reusing the code elsewhere. |
| `three`, `@react-three/fiber`, `@react-three/drei` | The three 3D scenes. Desktop only, and fetched after the page has loaded and gone idle (on the home page, after the opening has finished, so it cannot stall the pen), on pages that have a scene. |
| `playwright-core` (dev) | Drives the installed Chrome for `npm run qa`. Downloads no browser. |
| `fontkit` (dev) | Reads the letters' outlines out of the script typeface for `npm run trace:signature`. Never shipped. |

Styling is CSS Modules with CSS variables. No Tailwind: the design tokens are already variables, CSS Modules add no runtime, and it is one less dependency.

## Deploying

Any host that runs Next.js. Set `NEXT_PUBLIC_SITE_URL`. The pages are prerendered; the share images are rendered on request.

## Documents

- [`docs/CREATIVE-RATIONALE.md`](docs/CREATIVE-RATIONALE.md): the idea and the decisions behind it.
- [`docs/VERIFICATION.md`](docs/VERIFICATION.md): every number and claim, with its source.
- [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md): measured Lighthouse scores, contrast ratios, the test matrix and known issues.
- [`docs/PLACEHOLDERS.md`](docs/PLACEHOLDERS.md): everything Syed still needs to supply.
