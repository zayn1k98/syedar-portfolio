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
1. **[2026-12-09] Design audit (branch `design-audit`): plan first, code only on numbered approval**
   Do instead: the Impeccable audit and 22-item plan live in `.impeccable/audit/2026-12-09T09-56-18Z__project.md`; change only the items Syed approves by number. Items 1-18 are done and committed locally; D (19, 20) and E (21, 22) wait for his approval. Impeccable's hooks (`.claude/settings.local.json`) run its detector after every Edit/Write and on Stop. Its 72 low-contrast hits on `/` are the scroll-lit `[data-words]` spans; the cream/font flags are opt-in decisions, not bugs.
2. **[2026-12-08] Work on the opening: ask before changing when anything is unclear, show the whole flow, small local commits with a browser check, never push**
   Do instead: stay on branch `intro-pen` (local, on top of `intro-thread`; neither is pushed or merged). Syed judges the whole flow, verified with Playwright, so a staged "this part is not built yet" hand-over does not land. He rejected a tool call that bundled a tracer run with `git checkout src/lib/signature.ts`: keep commands single-purpose and never discard working-tree changes (`git checkout`, `restore`, `stash`) without asking.
3. **[2026-12-08] A fountain pen writes the name; the thread only begins at the last letter (Syed's third brief; asked, he chose "keep the crossing")**
   Do instead: keep `Signature.tsx` (the typeface's own outlines under a mask of pen strokes) written by `handwriting()` in `src/lib/handwriting.ts` (one GSAP timeline, strokes drawn in order by `stroke-dasharray`/`-dashoffset`, a tip that rides the line and is gone at the end, lifts between strokes and words), then the rest, the thread's crossing into the Act I line, and the page arriving in order, as in `Intro.tsx`. Not a typewriter effect, a fade, or a left-to-right mask; no thread running inside the name. Writing time is `WRITE` (3.2 s).
4. **[2026-12-08] The pen's route is set down by hand, not found by a walker (the automatic one was removed)**
   Do instead: after any change to the name, the footer's last line or the script font run `DEBUG=<scratch>/name BASE=http://localhost:3211 npm run trace:signature` (or `trace:closing`); it throws until `ROUTES` in `scripts/trace-signature.mjs` has waypoints for that text. Read them off `name-centre.json` ([x, y, half width]) split into branches between ends and forks by a scratch script, not off the picture (its labels overlap); thickness tells the heavy side of a loop. Mark a pressure-free climb up a line that is retraced `"light"` (never a true hairline: it then stays a hairline and leaves ink bare), and ink past a line's end (hairline tips, oval dots) `"free"`. Check the name's data still comes out byte-identical (`OUT=file:///<scratch>/sig.ts`). Then look at `name-strokes.png` and `name-order.png` and at clock-stepped frames: stroke order is judged by eye. The tracer's own gates: outlines equal the browser's text, 0 ink left uncovered, under 3.5% of ink showing early.
5. **[2026-12-07] Iteration 3: no job-search framing anywhere; employment section skipped for now**
   Do instead: Act V and footer copy are Syed's words (`closing` in `acts.ts`), contact is labelled "Get in touch", the résumé link lives in the footer only; never show "open to roles", countries, remote or sponsorship (the `openTo` fact stays unrendered). No employer or client names anywhere, no Act V timeline, no "Journey" nav item; case studies stay unattributed.
6. **[2026-12-07] Headline is "The Art of Figuring Things Out." (Syed's original; iteration 3 asked for one "similar to the original")**
   Do instead: keep the wording; Act V ("The next thing to figure out.") and the footer ("Still figuring it out.") answer it. Emphasis goes on how it is set (three lines, the middle one italic in the accent, in `ActOne.tsx`), not on new copy. Keep `site.tagline` and the three lines in step.
7. **[2026-12-07] Plain language first, jargon behind a disclosure**
   Do instead: keep "In brief" as what was built for whom (`person.brief`), with tools inside the "toolkit" `<details>`; do not put stack names in running prose on the home page.
8. **[2026-12-07] Each fact once on the first screen (iteration 2)**
   Do instead: the name appears only as the header signature (Pinyon Script, standing in for Edwardian); the hero h1 carries it as `sr-only`. Role, stack and city live in the facts line only.
9. **[2026-12-07] Iteration 1 feedback (base template confirmed)**
   Do instead: keep prominent act labels, prose (not table) for "In brief", compact illustrations, and Act IV about general engineering, not Flutter.
10. **[2026-12-07] Controls are named for what they do**
   Do instead: theme button text is "Switch to light/dark theme" via two CSS-switched spans (never a fixed `aria-label`: the server does not know the theme); chapter marks show `acts[].short`, sized to stay inside the page margin.

## Execution & Validation
1. **[2026-12-07] Validate against the production build, not dev, and run the whole QA after every item, not once at the end**
   Do instead: `npm run build`, `npx next start -p 3211`, then `BASE=http://localhost:3211 npm run qa` (96 checks; add `BROWSER=webkit` for Safari's engine; Playwright Firefox does not launch on this machine) and `npm run check:contrast`. Six audit items ran with only their own probe and the opening had stopped ending; the full run caught it. When another server already owns `.next` and port 3211, build and serve your own: `NEXT_DIST_DIR=.next-v02 npm run build`, then `NEXT_DIST_DIR=.next-v02 npx next start -p 3212` in the background, `BASE=http://localhost:3212`, and stop only that pid at the end (never a plain `npm run build`, which overwrites the running server's files).
2. **[2026-12-09] Scroll-driven CSS animations are in `document.getAnimations()` with a finite end**
   Do instead: whenever code waits for or `finish()`es "everything arriving" (the opening's `arriving()`, QA's late check), keep only `a.timeline === document.timeline`; otherwise it waits until the reader reaches the bottom, and `finish()` unhooks the line from the scroll.
3. **[2026-12-07] A text match in raw HTML also matches the RSC payload**
   Do instead: assert on the element (`/<h1[^>]*>…/`) and on a never-seen URL when testing server output or status codes.
4. **[2026-12-08] The opening holds `/` for several seconds, blocks every probe, and plays once per session; its end is `intro:end`, not a class**
   Do instead: set `window.__noIntro = true` in an init script for any scripted visit to `/` (qa `open()` does unless `intro: true`), and use a fresh browser context to see it again (a reload will not). Never wait on an in-page promise without a timeout. Classes: `intro` (writing), `intro-out` (until the name lands), `intro-reveal` (until `intro:end`), `intro-cascade` (for good), so test for the exact one. Tie what follows an animation to its `finished` promise, not to a timer beside it (a timer fires early, and does not wait for an animation that started late); a finished dashoffset can read `1e-16` in Chrome (compare with a tolerance). The cover's 7 s CSS fallback (`bail`) is switched off once script starts; script must first check it has not already fired (`visibility: hidden`) and end the opening if so, or it brings the cover back over a page the reader already has. Exercise slow arrivals with `page.route` delays on `**/_next/static/**/*.js` (4.5 s, 8 s, aborted) and on `**/*.woff2`.
5. **[2026-12-07] Dev and production differ: React StrictMode double-runs effects, and CSS-module class names change shape**
   Do instead: make effect clean-up safe to re-run (the intro stands down, it does not end); give test hooks a `data-*` attribute (`data-intro`) instead of matching class names; run new checks on the production build before trusting them.
6. **[2026-12-07] Lenis carries its glide across a route change (page opened at 2933, not 0)**
   Do instead: keep `stopInertiaOnNavigate` plus `reset()/stop()/start()` on pathname change in `Providers.tsx`; test navigation by clicking mid-glide, not after the page settles.
7. **[2026-12-07] `el.getAnimations()` ignores children; one odd Lighthouse run is not a finding**
   Do instead: use `getAnimations({ subtree: true })` when the animation lives on child nodes; repeat a bad Lighthouse run 5+ times and probe long tasks directly before blaming a change (and never start it right after a QA run).
8. **[2026-12-08] Checks that read computed styles cannot see a wrong paint (Safari drew the line in pieces and left the name unmoved while all checks passed)**
   Do instead: after any change to an animation, look at frames in WebKit as well as Chrome, mid-animation, at desktop and phone sizes. To photograph a moment, pause it (`a.pause(); a.currentTime = t` on `document.getAnimations()`), wait, then screenshot: a WebKit screenshot of a moving page lags the values read just before it. To settle a doubt, sample the screenshot's pixels along `getPointAtLength` and compare engines. "Do two moving things touch" needs measuring too: distance per frame between their points, at phone sizes first (QA's `apart`). Keep ending the opening on `scroll`, `scrollY > 0` at mount, and a change of width. GSAP runs on the page's clock, so step it instead: `page.clock.install({ time: 0 }); page.clock.pauseAt(1000)` before `goto` (after it throws "cannot fast-forward to the past"), then `page.clock.runFor(ms)` and screenshot; CSS and WAAPI animations are not held by it.
9. **[2026-12-08] Sizes outside the QA matrix hide layout bugs (header overflowed at 640-700px; the knot's start sits behind the 64px opaque header on laptop windows under ~800px tall)**
   Do instead: when the header or hero changes, also check 640, 667x375, 700, and short laptops (1440x780, 1536x730, 1366x650); read element edges, not only `scrollWidth` (a fixed header does not widen the page).

10. **[2026-12-10] The Act IV-V story's state is a pure function of scroll, measured on resize and layout change, never on scroll**
   Do instead: prove any change to it with pixel diffs of the stage after a slow wheel scroll against a direct jump to the same `scrollY` (0 px apart now), and the QA block checks `data-beat-active` the same way (wheel, jump, reload). A jump to `#contact` must land the contact block on screen, not the section top.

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
8. **[2026-12-08] Data rendered by a server component and handed to a client one is in the document twice (markup, then the framework's payload, too far apart for gzip to fold): the signature made the home page 46.7 KB and cost 150 ms of mobile LCP**
   Do instead: render heavy static markup from inside the client component that owns it (the signature is rendered by `Intro.tsx`: once in the document, once in its script file), and measure `curl -H "Accept-Encoding: gzip" http://localhost:3211/ | wc -c` before and after any change to the opening (27.1 KB with the thread, 32.4 KB with the pen; LCP 1.06 s mobile, 0.29 s desktop). Within one copy, repeated `d` strings are nearly free and new numbers are not.

## Toolchain
1. **[2026-12-08] The signature in the opening is paths, not SVG `<text>` (WebKit sets SVG text without kerning), and a mask of soft-edged strokes thins small letters**
   Do instead: take the letters from the font file (fontkit, in the tracer) and place them at the browser's own Range positions; the tracer compares them with the live text and throws on a mismatch. A mask stroke whose edge lies under a screen pixel from the ink's edge eats it (the name was 8 to 13% lighter under the mask at phone width at 1x in Chrome, so it popped when the mask came off): `handwriting()` widens the strokes to clear the ink by `MARGIN` device pixels, never the `soft` pieces (the pen's hairline climbs: widened, the stems arrived whole on the upstroke). After changing stroke widths, compare the finished name with its mask on and off at 320 to 1440 px, 1x to 3x, both engines (weight within 1%), and look at the frame where the pen tops the d and the h. Headless Chrome imitating a 2x/3x phone draws any masked group soft (up to 19% of ink apart): confirm such a difference in a real window (`headless: false`, `viewport: null`, `--window-size=500,800`) before acting on it.
2. **[2026-12-07] Next.js here is 16.5 with breaking changes**
   Do instead: read `node_modules/next/dist/docs/` before using any Next API; `params` is a Promise, `cacheComponents` is on, `dynamicParams` is unsupported.
3. **[2026-12-07] Per-element Motion components cost main-thread time (home scored 89)**
   Do instead: use `data-reveal` + the one IntersectionObserver in `Providers.tsx`; keep Motion for scroll-linked values only.
4. **[2026-12-07] A scroll-linked fade resolves to 0 when the scroll range has no length (reduced motion, `.no-motion`)**
   Do instead: pin such elements to `opacity: 1 !important` in those modes and assert their opacity in the reduced-motion QA block.
5. **[2026-12-08] Two ways a dashed SVG stroke breaks: with `vector-effect: non-scaling-stroke` (everywhere), and in Safari along a path of hundreds of straight segments (seen in Playwright's WebKit with 420 points: the dash started again at segments 127, 254 and 381; 140 points were fine)**
   Do instead: join a long run of points with curves (`curved()` in `src/lib/line.ts`; QA fails at 120 straight segments), and show a non-scaling line through a mask whose own strokes carry the dash (the thread in `Intro.tsx`: one mask stroke opens the window, a second closes it). Hide `offset-path` signals under reduced motion and `.no-motion`.
6. **[2026-12-08] WebKit does not always start a CSS transition declared in the same style change as the value it should carry (the name stayed put in 2 runs of 5; cause not found)**
   Do instead: start such a move with `el.animate(...)` (easing read from the token with `getComputedStyle`), and act on its `finished` promise.
7. **[2026-12-08] Holding parts of the page back for a staged arrival: three traps**
   Do instead: put the delays on a class that is removed when the sequence ends (`intro-reveal`), because a delayed animation left in place replays whenever its element is displayed again (breakpoints, the mobile sheet's theme switch); override only `animation-delay` where a base animation exists, at equal or higher specificity (`html.js.intro-reveal …` against `html.js:not(.intro) …`); hold anything whose opacity Motion drives from scroll (the "Begin" cue) by transform instead.
8. **[2026-12-07] Shell and script traps: `cd` into node_modules moves the session directory; zsh does not word-split `$r`; an unquoted `--include=*.ts` or `src/*.ts*` kills the whole command on no match; a scratchpad script cannot `import "playwright-core"`**
   Do instead: use absolute paths, `${=r}` to split a "route theme" pair, plain `grep -rn pattern src` without globs, and `createRequire("<project root>/")("playwright-core")`. After every `npm run build`, stop and restart `next start` before measuring (the running server keeps the old build). In page scripts, Lenis puts `window.scrollTo` back: scroll with `page.mouse.wheel`, and Playwright's `click` scrolls its target into view first. Stopping a server started with `npx next start` by its pid leaves `next-server` listening (the next start then fails on the port and the old process keeps serving): stop it with `pkill -P <pid>; kill <pid>` and check `lsof -iTCP:<port> -sTCP:LISTEN`. Lenis clamps `scrollTo` to the page height it last measured and its glide undoes a native `scrollTo`: jump with `jumpTo` (Providers.tsx), which resizes Lenis first.
9. **[2026-12-10] A scroll-driven line that comes back from `display: none` keeps its old scroll range in Chrome (after a WebGL loss the 2D track line stopped 900 px above its nib; a Chapter line first shown from `display: none` keeps a stale scroll-timeline range)**
   Do instead: hide such lines by collapsing them (`height: 0; visibility: hidden`), never `display: none`, and after any 3D/2D switch compare the line's clip end with the nib's position. Story progress is a knot table (`story.knots`, inverse `scrollFor`): probes that place the page at a progress must mirror it, and must find the story's stage with `[...document.querySelectorAll("[data-3d] [data-ready]")].at(-1)` (the first match is another scene).
10. **[2026-12-10] A reload restores scroll onto the shorter 2D page, before 3D is live (the live page is several screens taller), so the reader came back at the wrong beat**
   Do instead: `SystemStory` saves the story point (`story:p`, in `sessionStorage`) on `pagehide` and, once live after a reload, scrolls to `scrollFor(p)`; verify reloads at several beats, in both engines, as QA's determinism block does.
