# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Content Integrity (Highest Priority)
1. **[2026-12-07] No invented facts about Syed**
   Do instead: write only from `src/content/claims.ts` and the brief; anything unconfirmed gets a visible proof mark; run `npm run docs:verify` after touching claims.
2. **[2026-12-07] `~/Downloads/writing-block*.md` is the creative brief, not personal copy**
   Do instead: treat personal passages as flagged drafts (`draft`, `essaysDraft`) until Syed supplies first-person writing.
3. **[2026-12-07] Never use the account email as public contact**
   Do instead: keep contact fields null (rendered as placeholders, no `mailto:`) until Syed gives them.

## User Directives
1. **[2026-12-08] Work on the opening is gated: plan first, code only on Syed's "go", then small local commits with a browser check after each**
   Do instead: stay on branch `intro-thread` (six local commits, built and verified; not pushed, not merged) until he says otherwise; never push. A staged "this part is not built yet" hand-over did not land twice: he judges the whole flow, so show the whole flow, with a recording (`recordings/`, made by a Playwright `recordVideo` script; CDP `Animation.setPlaybackRate` gives slow motion). He reverted the previous motion iteration wholesale, so do not re-add its nav rule, chapter rail, portrait radius or unified motion scale unasked.
2. **[2026-12-08] The thread is the pen: it writes the name, lets go at the last letter and flows into the knot (Syed's second brief; he dropped the line under the name)**
   Do instead: keep the sequence in `Intro.tsx` as built. A thin `--thread` line (1.5px, the knot's own token, so black in the light theme; a dot at its head, no glow) runs along each pen stroke `LEAD` ahead of the ink and leaves nothing on the finished name; from the end of the "n" it crosses alone, over the top and straight down into the knot's first point; the knot draws from there; the name leaves for the corner on `--ease-out` (eased in and out it was still crossing the top of the knot when the thread arrived, and touched it on phones); then headline (as the thread reaches the knot), sentence, and the header's links as the name comes to rest. About 3.5 s, write 1.75 s, once per session, no "Figuring" scramble; animate only dashoffset, transform and opacity; `linePoint`/`linePath` and `HeroLine.tsx` stay as they are (the knot on screen during the opening is always the SVG still).
3. **[2026-12-07] The opening must look hand-written, not wiped (Syed: the wipe was "very linear")**
   Do instead: keep the pen-stroke mask in `Intro.tsx` driven by `src/lib/signature.ts`; after any change to the name or script font run `npm run trace:signature` and look at `DEBUG` output and frame strips (stroke order is judged by eye, QA cannot).
4. **[2026-12-07] Iteration 3: no job-search framing anywhere**
   Do instead: Act V and footer copy are Syed's words (`closing` in `acts.ts`), contact is labelled "Get in touch", the résumé link lives in the footer only; never show "open to roles", countries, remote or sponsorship (the `openTo` fact stays unrendered).
5. **[2026-12-07] Headline is "The Art of Figuring Things Out." (Syed's original; iteration 3 asked for one "similar to the original")**
   Do instead: keep the wording; Act V ("The next thing to figure out.") and the footer ("Still figuring it out.") answer it. Emphasis goes on how it is set (three lines, the middle one italic in the accent, in `ActOne.tsx`), not on new copy. Keep `site.tagline` and the three lines in step.
6. **[2026-12-07] Plain language first, jargon behind a disclosure**
   Do instead: keep "In brief" as what was built for whom (`person.brief`), with tools inside the "toolkit" `<details>`; do not put stack names in running prose on the home page.
7. **[2026-12-07] Each fact once on the first screen (iteration 2)**
   Do instead: the name appears only as the header signature (Pinyon Script, standing in for Edwardian); the hero h1 carries it as `sr-only`. Role, stack and city live in the facts line only.
8. **[2026-12-07] Iteration 1 feedback (base template confirmed)**
   Do instead: keep prominent act labels, prose (not table) for "In brief", compact illustrations, and Act IV about general engineering, not Flutter.
9. **[2026-12-07] Controls are named for what they do**
   Do instead: theme button text is "Switch to light/dark theme" via two CSS-switched spans (never a fixed `aria-label`: the server does not know the theme); chapter marks show `acts[].short`, sized to stay inside the page margin.
10. **[2026-12-07] Employment section skipped for now**
   Do instead: no employer or client names anywhere, no Act V timeline, no "Journey" nav item; case studies stay unattributed.

## Execution & Validation
1. **[2026-12-07] Validate against the production build, not dev**
   Do instead: `npm run build`, `npx next start -p 3211`, then `BASE=http://localhost:3211 npm run qa` (87 checks; add `BROWSER=webkit` for Safari's engine; Playwright Firefox does not launch on this machine) and `npm run check:contrast`.
2. **[2026-12-07] A text match in raw HTML also matches the RSC payload**
   Do instead: assert on the element (`/<h1[^>]*>…/`) and on a never-seen URL when testing server output or status codes.
3. **[2026-12-07] `sed` one-liners silently miss multi-line objects (e.g. `features` in `src/config.ts`)**
   Do instead: grep the file after editing and confirm the built result changed before trusting a test.
4. **[2026-12-07] Playwright `click` scrolls the target into view first**
   Do instead: scroll the link into view yourself before recording scroll positions.
5. **[2026-12-08] The opening holds `/` for several seconds, blocks every probe, and plays once per session; its end is `intro:end`, not a class**
   Do instead: set `window.__noIntro = true` in an init script for any scripted visit to `/` (qa `open()` does unless `intro: true`), and use a fresh browser context to see it again (a reload will not). Never wait on an in-page promise without a timeout. Classes: `intro` (writing), `intro-out` (until the name lands), `intro-reveal` (until `intro:end`), `intro-cascade` (for good), so test for the exact one. Tie what follows an animation to its `finished` promise, not to a timer beside it (a timer fires early, and does not wait for an animation that started late); a finished dashoffset can read `1e-16` in Chrome (compare with a tolerance).
6. **[2026-12-07] Dev and production differ: React StrictMode double-runs effects, and CSS-module class names change shape**
   Do instead: make effect clean-up safe to re-run (the intro stands down, it does not end); give test hooks a `data-*` attribute (`data-intro`) instead of matching class names; run new checks on the production build before trusting them.
7. **[2026-12-07] Lenis carries its glide across a route change (page opened at 2933, not 0)**
   Do instead: keep `stopInertiaOnNavigate` plus `reset()/stop()/start()` on pathname change in `Providers.tsx`; test navigation by clicking mid-glide, not after the page settles.
8. **[2026-12-07] `el.getAnimations()` ignores children; one odd Lighthouse run is not a finding**
   Do instead: use `getAnimations({ subtree: true })` when the animation lives on child nodes; repeat a bad Lighthouse run 5+ times and probe long tasks directly before blaming a change (and never start it right after a QA run).
9. **[2026-12-08] Checks that read computed styles cannot see a wrong paint (Safari drew the line in pieces and left the name unmoved while all checks passed)**
   Do instead: after any change to an animation, look at frames in WebKit as well as Chrome, mid-animation, at desktop and phone sizes. To photograph a moment, pause it (`a.pause(); a.currentTime = t` on `document.getAnimations()`), wait, then screenshot: a WebKit screenshot of a moving page lags the values read just before it. To settle a doubt, sample the screenshot's pixels along `getPointAtLength` and compare engines. "Do two moving things touch" needs measuring too: distance per frame between their points, at phone sizes first (QA's `apart`). Keep ending the opening on `scroll`, `scrollY > 0` at mount, and a change of width.
10. **[2026-12-08] Sizes outside the QA matrix hide layout bugs (header overflowed at 640-700px; the knot's start sits behind the 64px opaque header on laptop windows under ~800px tall)**
   Do instead: when the header or hero changes, also check 640, 667x375, 700, and short laptops (1440x780, 1536x730, 1366x650); read element edges, not only `scrollWidth` (a fixed header does not widen the page).

## Performance
1. **[2026-12-08] Lighthouse baseline for `/` is 100 on mobile and desktop (5 runs each; mobile LCP 1.06 s), and LCP ignores occlusion**
   Do instead: keep the opening's cover opaque while the name is written, with the page painted beneath it from the first frame, and start held states only at the hand-off (a transparent cover with content held back scored 91 on mobile). Re-run 5 mobile and 5 desktop after any change to the opening: `npx lighthouse http://localhost:3211/ --only-categories=performance` (add `--preset=desktop`).
2. **[2026-12-07] 3D set-up is the only measured scroll stutter (library evaluation, canvas creation)**
   Do instead: keep scenes warming at idle in `Stage3D.tsx`, and after `intro:end` when the opening plays (mask/dashoffset animations run on the main thread, so a 60 ms task mid-opening is a visible hitch; anchoring to "written" only moved it into the move). Never mount a `<Canvas>` on scroll approach. Verify scroll with `CPU=4 npm run perf:scroll -- <route> light`, and any change near the opening with a rAF-gap probe over writing, move and the 1.5 s after.
3. **[2026-12-07] On battery near 20%, headless Chrome renders everything at 30 fps (even a blank page)**
   Do instead: check `pmset -g batt` and a blank-page rAF control before trusting or reporting any frame-rate number.
4. **[2026-12-07] Headless Chrome is always 60 Hz; the built-in display is 120 Hz**
   Do instead: `HEADED=1 npm run perf:scroll -- <route> <theme>` for real 120 Hz numbers (window must stay in front); budget is 8.3 ms a task. Repeat a run before believing a single hitch.
5. **[2026-12-07] The first injected input stalls one frame ~16 ms even on an empty page**
   Do instead: warm up input before tracing (the probe does); compare against an empty-page control before blaming the site.
6. **[2026-12-07] A canvas with `frameloop="never"` compiles shaders on the frame it scrolls into view**
   Do instead: keep `useFirstFrame` in off-screen scenes (one `advance()` in its own task after set-up).
7. **[2026-12-07] `next dev` is not representative for smoothness**
   Do instead: measure and demo on `npm run build && npm run start`; say which URL is dev and which is production.
8. **[2026-12-08] Repeating the same path data in the HTML is nearly free after gzip; new numbers are not (the smoothed thread cost 3 KB)**
   Do instead: reuse the same `d` string where possible; when a variant is needed keep it to one point per vertex (the `T` form in `curved`, `src/lib/line.ts`, unrounded so it stays exact); measure `curl -H "Accept-Encoding: gzip"` before and after (home page: 23.6 KB before the thread, 27.1 KB with it).

## Toolchain
1. **[2026-12-07] WebKit sets SVG `<text>` without kerning; `getBBox()` is ink, not advance**
   Do instead: place SVG text per word with measured `x` and `textLength` (see `signature.words`); compare letter positions with `getStartPositionOfChar` against a DOM Range, never bbox widths.
2. **[2026-12-07] Next.js here is 16.5 with breaking changes**
   Do instead: read `node_modules/next/dist/docs/` before using any Next API; `params` is a Promise, `cacheComponents` is on, `dynamicParams` is unsupported.
3. **[2026-12-07] `notFound()` in a dynamic route streams 200 with an empty body on first visit**
   Do instead: settle unknown slugs in `src/proxy.ts` (rewrite to an unmatched path); do not add a root `loading.tsx`.
4. **[2026-12-07] Per-element Motion components cost main-thread time (home scored 89)**
   Do instead: use `data-reveal` + the one IntersectionObserver in `Providers.tsx`; keep Motion for scroll-linked values only.
5. **[2026-12-07] drei `<Line>` rebuilds geometry when `points` is a new array**
   Do instead: pass a stable module-level array and mutate positions in `useFrame`.
6. **[2026-12-07] A scroll-linked fade resolves to 0 when the scroll range has no length (reduced motion, `.no-motion`)**
   Do instead: pin such elements to `opacity: 1 !important` in those modes and assert their opacity in the reduced-motion QA block.
7. **[2026-12-08] Two ways a dashed SVG stroke breaks: with `vector-effect: non-scaling-stroke` (everywhere), and in Safari along a path of hundreds of straight segments (seen in Playwright's WebKit with 420 points: the dash started again at segments 127, 254 and 381; 140 points were fine)**
   Do instead: join a long run of points with curves (`curved()` in `src/lib/line.ts`; QA fails at 120 straight segments), and show a non-scaling line through a mask whose own strokes carry the dash (the thread in `Intro.tsx`: one mask stroke opens the window, a second closes it). Hide `offset-path` signals under reduced motion and `.no-motion`.
8. **[2026-12-08] WebKit does not always start a CSS transition declared in the same style change as the value it should carry (the name stayed put in 2 runs of 5; cause not found)**
   Do instead: start such a move with `el.animate(...)` (easing read from the token with `getComputedStyle`), and act on its `finished` promise.
9. **[2026-12-08] Holding parts of the page back for a staged arrival: three traps**
   Do instead: put the delays on a class that is removed when the sequence ends (`intro-reveal`), because a delayed animation left in place replays whenever its element is displayed again (breakpoints, the mobile sheet's theme switch); override only `animation-delay` where a base animation exists, at equal or higher specificity (`html.js.intro-reveal …` against `html.js:not(.intro) …`); hold anything whose opacity Motion drives from scroll (the "Begin" cue) by transform instead.
10. **[2026-12-07] Shell and script traps: `cd` into node_modules moves the session directory; zsh does not word-split `$r`; an unquoted `--include=*.ts` or `src/*.ts*` kills the whole command on no match; a scratchpad script cannot `import "playwright-core"`**
   Do instead: use absolute paths, `${=r}` to split a "route theme" pair, plain `grep -rn pattern src` without globs, and `createRequire("<project root>/")("playwright-core")`. After every `npm run build`, stop and restart `next start` before measuring (the running server keeps the old build).
