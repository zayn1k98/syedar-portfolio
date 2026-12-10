# Test report

Measured on 7 December 2026 against the production build (`npm run build`, then `next start`) on a local machine. Nothing here is estimated. Where something was not tested, it says so.

Environment: Next.js 16.5.0, React 19.3.1, Node 26.13, Google Chrome 158, Playwright WebKit 27.2 (Safari's engine), Lighthouse 13.7, macOS.

## portfolio-v0.2 build (10 December 2026)

Measured on branch `portfolio-v0.2` (Acts IV and V rebuilt as one scroll-driven 3D system), on a production build made to `.next-v02` and served on port 3212, in Chrome 158 and Playwright WebKit 27.2. Numbers marked "phase" were measured by the phase that built the part, not re-run for this section.

**Automated checks.** 96 of 96 in Chrome and 96 of 96 in WebKit (89 before, 7 more with the new Act IV and V checks). `npm run check:contrast` passes, and `tsc --noEmit` and `eslint src scripts` are clean.

The old Act IV probes (travelling dots, layer buttons) were replaced. With 3D live, the new checks are: the story root has `data-3d`; exactly one canvas in the story; `data-beat-active` takes the eleven beat names in order under a slow wheel scroll; at about nine places the beat after a slow wheel scroll equals the beat after a direct jump to the same `scrollY`, and after a reload there (three places); each essay's "From" link is hit by `elementFromPoint` at its centre while its text is held; the Contact link in the menu lands with the contact block fully on screen. On a 390 px phone and with reduced motion: the 2D drawings are all visible, no canvas, and no chapter line of the gutter is collapsed or hidden. The "undrawn lines" check now ignores lines with no height, and "contact is one action away" checks the contact block on screen after the nav click instead of the section's top. The page exposes no progress number, so the checks use `data-beat-active` only; the pixel comparison below was made by the phase.

**Hand-off gap** (the thread leaving the margin for the scene, and back; phase): 0 to 1 px in Chrome and WebKit at 1440, 1024 and 820 px wide.

**Determinism** (phase): 0 px difference in the stage between a slow wheel scroll and a jump to the same position.

**Draw calls** (phase): 77 to 118 across the story.

**Scroll** (phase): `CPU=4 npm run perf:scroll` probe, 2,850 frames: median, 95th and 99th percentile all 16.7 ms (60 Hz); 8 tasks over 16.7 ms, the longest 23.8 ms, all inside the scene's frame callback. After Phase H (the thread and the state links uploaded only when they move), three runs: 0 tasks over 16.7 ms, the longest 8.2 to 9.6 ms, p99 16.8 ms. The 23.8 ms tasks did not reproduce before the change either, so the change is not proven to be what removed them.

**Scrolling at 120 Hz** (`HEADED=1 npm run perf:scroll`, plugged in, 72% battery, top to bottom, light and dark): about 2,535 frames, median 8.3 ms, p99 10.3 ms, 0 frames over 12 ms; 0 main-thread tasks over 8.3 ms, the longest 4.1 ms. Through Act IV alone: 1,394 frames, p95 10.1 ms, 0 slow.

**Home HTML:** 33.7 KB gzip (32.3 KB before this branch).

**Lighthouse** (`/`, 5 runs each, production build of fcc11f9): mobile 100 in all 5, LCP median 1,062 ms, TBT 42 ms, CLS 0; desktop 100 in all 5, LCP median 291 ms, TBT 0, CLS 0. The same as before this branch (mobile LCP 1.06 s).

**Touch** (Phase H, emulated in Chrome at 820x1180 and 1024x1366 with CDP swipes): 3D live, beats progress, no scroll trapping, the essay links open on tap.

**Not run:** a real phone or tablet; Firefox (Playwright's Firefox 159 is installed but exits at launch with "Could not find profile folder", outside the sandbox too); touch in WebKit.

## Design audit build (9 December 2026)

Measured after items 1 to 18 of the design audit (branch `design-audit`), on the production build, Chrome 158 and Playwright WebKit 27.2, on mains power. The sections below this one are from earlier builds unless they say otherwise.

**Automated checks.** 89 of 89 in Chrome and 89 of 89 in WebKit. The two new checks are for the written last line: once in view it is written, over its own text, and with reduced motion it is there at once. ESLint and `tsc --noEmit` are clean on the project's code. ESLint does flag files in the installed skill folders (`.agents/`, `.claude/skills/`), which are not part of the site.

The first Chrome run of this build failed the opening at 1440 and 390. That was a regression from drawing each act's line with a scroll-driven CSS animation. The opening ends once every animation it set going has finished, and it counted those lines too, but they finish only at the bottom of the page. So with no input the opening never ended and the knot's 3D scene was never set up, and a scroll that cut it short finished the lines, unhooking them from the scroll. Fixed: the opening, and the QA check for an opening cut short, now count only time-based animations. After a cut-short opening, the lines were checked to follow the scroll in both engines.

**Lighthouse** (13.7, one run per route and preset, light theme):

| Route | Mobile | Desktop | LCP (mobile / desktop) | CLS | TBT (mobile / desktop) |
|---|---|---|---|---|---|
| `/` | 100 100 100 100 | 100 100 100 100 | 1.1 s / 0.3 s | 0 | 50 / 0 ms |
| `/work/student-experience` | 100 100 100 100 | 100 100 100 100 | 1.1 s / 0.3 s | 0 | 10 / 0 ms |
| `/work/driver-identity-verification` | 100 100 100 100 | 100 100 100 100 | 1.1 s / 0.3 s | 0 | 40 / 0 ms |
| `/work/alumni-connect` | 100 100 100 100 | 100 100 100 100 | 1.1 s / 0.3 s | 0 | 10 / 0 ms |
| `/work/remote-vehicle-inspection` | 100 100 100 100 | 100 100 100 100 | 1.1 s / 0.3 s | 0 | 10 / 0 ms |

Scores are performance, accessibility, best practices, SEO. These runs were made on a build that put the last line's drawing into every page's HTML. That raised the home document from 32.4 to 42.5 KB gzip and case studies' mobile LCP from 0.9 to 1.1 s. The drawing is now made in the browser only, and two runs on that build gave:

| Route | Mobile | LCP | CLS | TBT | Document | Scripts |
|---|---|---|---|---|---|---|
| `/` | 100 100 100 100 | 1.1 s | 0 | 40 ms | 32.6 KB | 255 KB |
| `/work/alumni-connect` | 100 100 100 100 | 0.9 s | 0 | 10 ms | 10.3 KB | 267 KB |

Scripts are as Lighthouse counts them, transferred. The case-study figure is higher than the 217 KB measured in iteration 3, which was before the pen opening; I have not broken the difference down.

**Scrolling at 120 Hz** (`HEADED=1 npm run perf:scroll`, top to bottom):

| Route | Frames | Median | p99 | Max | Over 12 ms | Longest main-thread task |
|---|---|---|---|---|---|---|
| `/` light | 1388 | 8.3 ms | 9.3 ms | 9.6 ms | 0 | 6.0 ms |
| `/` dark | 1400 | 8.3 ms | 9.3 ms | 10.8 ms | 0 | 5.9 ms |
| `/work/remote-vehicle-inspection` light | 647 | 8.3 ms | 9.3 ms | 9.3 ms | 0 | 5.9 ms |

No task reached the 8.3 ms frame. Before the audit, the home page was median 8.3 ms, p99 9.3 ms, max 10.5 ms, longest task 5.8 ms.

**The written last line** (item 16):
- **Speed and trigger.** Both engines write it in about 1.5 s, once, when half of it is in view. Checked at 1440x900, 390x844, 320x640, at 1440x2400 (where it is in view at the bottom of the page), and at the end of a case study at 1440 and 390. It was also checked at 280x600, at 390 with the root font at 200%, and in the dark theme.
- **Layout.** No horizontal overflow at any QA size. Its size is capped to the page's width, so at 280 and with the 200% font it still ends inside the screen. The page itself overflows at those two sizes (22 and 142 px), from other elements. At 280, below the 320 px minimum, the line of Act V comes to rest across it.
- **Without script and with reduced motion.** Without script it is the plain text, in the secondary colour. With reduced motion it is there at once.
- **Fidelity.** The written line covers the text it lies over: 2378 of 2383 text pixels at 1440.
- **The tracer's gates.** The outlines match the browser's own drawing (0 pixels apart away from an edge). The strokes leave 0 ink uncovered. 3.16% of the ink shows early, where strokes cross; the limit is 3.5%.
- **The name.** Retraced with the changed tracer, the name's data comes out byte-for-byte the same.
- **GSAP.** The line imports the pen's script only when it comes into view. In practice the browser usually has it already. GSAP's file is not among a case study's own script tags, but it loads soon after the page, as it does on the 404 page, which has neither the opening nor this line. That fits the header link prefetching the home page; I have not confirmed the cause.

**Design detector** (Impeccable, 5 pages at 1440x900 and 390x844):

| Rule | Before the audit | After |
|---|---|---|
| low-contrast | home: 72 hits (Act II's scroll-lit words) | none |
| kicker-above-heading | the 4 case-study heroes | none on the heroes; 3 on student-experience, its "Usage", "Architecture" and "Contributions" labels (not changed by the audit; probably counted now because text is no longer held invisible until scrolled to) |
| monotonous-spacing | 2 phone scans (false positive) | 1 phone scan (alumni-connect, same rule) |
| cream-palette | 10 of 10 | 10 of 10 (a deliberate palette; item 21, not yet approved) |
| overused-font | 10 of 10 | 10 of 10 (item 22, not yet approved) |

**Contrast.** `npm run check:contrast`: 22 of 22 pairs pass in both themes (the palette did not change).

**Not measured for this build.** Firefox. A real phone. Frame times during the theme switch's ink circle, the title morph and the writing of the last line (the scroll runs end as it starts). The 60 Hz runs. The 120 Hz runs and the detector were made before the last line was moved out of the HTML. Nobody has watched the last line being written in a real window, at real speed.

## Build

`npm run build` completes with no errors and no warnings (the full output was read, not filtered). `tsc --noEmit` and `eslint` are clean.

| Route | Rendering |
|---|---|
| `/` | Static |
| `/work/student-experience`, `/work/driver-identity-verification`, `/work/alumni-connect`, `/work/remote-vehicle-inspection` | Static (prerendered) |
| `/sitemap.xml`, `/robots.txt`, `/icon.svg`, 404 page | Static |
| `/opengraph-image`, `/work/[slug]/opengraph-image` | Rendered on request |
| Proxy | Runs on `/work/...` only |

## Lighthouse

Mobile emulation (Lighthouse defaults: slow 4G, 4x CPU slowdown), one run per route, light theme.

| Route | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` | 100 | 100 | 100 | 100 | 1.1 s | 0 | 20 ms |
| `/work/student-experience` | 100 | 100 | 100 | 100 | 0.9 s | 0 | 10 ms |
| `/work/driver-identity-verification` | 100 | 100 | 100 | 100 | 0.9 s | 0 | 10 ms |
| `/work/alumni-connect` | 100 | 100 | 100 | 100 | 0.9 s | 0 | 10 ms |
| `/work/remote-vehicle-inspection` | 100 | 100 | 100 | 100 | 0.9 s | 0 | 10 ms |
| `/` (desktop preset) | 100 | 100 | 100 | 100 | 0.3 s | 0 | 80 ms |

Targets were 95 or higher, CLS under 0.05 and LCP under 2.5 s. All met.

All five routes were measured again after iteration 3, on the build with the written-name opening, the portrait and the new Act IV drawings; the table shows the first run of each. The home page was then run twice more on mobile (total blocking time 10 and 20 ms, score 100) and three times more on desktop (0 ms each time, score 100). The first desktop run had one 150 ms main-thread task in the framework's script while the page became interactive; the three later runs had none over 59 ms. I did not find what made the first run different.

Which build: the table's runs were made before three small changes (the opening now ends at once if the page is found scrolled; the scroll cue is hidden on screens under 620 px tall; one attribute for the tests). The last mobile run and the last desktop run above were made after those three, with the same scores. (The opening was changed again after that; see the next two tables for the build that ships.) The case studies were not run again after those changes; none of the three touches them.

**The opening and these numbers.** Lighthouse loads the home page the way a visitor does, so the opening plays during the test. The page underneath is painted from the first frame and the opening is a layer over it, which is why LCP did not move (1.1 s on mobile, the same as before the opening existed).

**After the opening was changed to pen strokes**, the home page was measured again on that build: seven runs on mobile and two on desktop.

| Home page | Runs | Performance | LCP | CLS | TBT |
|---|---|---|---|---|---|
| Mobile | 6 of 7 | 100 | 1.1 s | 0 | 10 ms |
| Mobile | 1 of 7 (the first) | **75** | 1.1 s | 0 | **1,340 ms** |
| Desktop | 2 of 2 | 100 | 0.3 s | 0 | 0 ms |

The one bad run had a single long task in the framework's script as the page became interactive (1.4 s as Lighthouse scales it for a slow phone, so roughly 350 ms on this machine). It was the first run, started straight after the WebKit test suite finished. I could not make it happen again: the six runs after it were clean, and forty direct loads of the home page with the opening playing (twenty at phone width, twenty at 1440 px) had no main-thread task over 58 ms. A similar unexplained stall showed once on desktop before this change (above), so I do not think the pen strokes cause it, but I have not found what does. Accessibility, best practices and SEO were 100 in all nine runs. The case studies were not run again; the change does not touch them.

**On the build that ships** (pen strokes, the pen tip sized in screen pixels, and the 3D set-up moved to after the opening; see "The opening's own smoothness" below), the home page was run three more times on mobile and once on desktop: 100 in every category each time. Mobile LCP 1.1 s, CLS 0, TBT 30, 10 and 10 ms. Desktop LCP 0.3 s, CLS 0, TBT 0 ms. The case studies were not run again.

The largest element Lighthouse now reports is the sentence under the headline, painted beneath the cover. The traced strokes add to the home page's HTML: it is 103 KB, 24.7 KB as transferred (86 KB and 21.0 KB before the strokes). JavaScript for the home page on a phone is 210 KB (206 before).

**After the opening was changed to a pen writing the name** (see "The pen opening" below), the home page was run five times on mobile and five on desktop, performance only, and three times each again on the build that ships (three small changes later: the mask's margin on coarse screens, the hairline climbs, and the late-script case in known issue 14): 100 every time. Mobile LCP 1.06 to 1.07 s, CLS 0, TBT 8 to 16 ms. Desktop LCP 0.29 s, CLS 0, TBT 0 ms. The largest element is still the sentence under the headline on mobile and a line of the headline on desktop.

**It did not start there.** The first build of the pen handed the signature to the opening from the server, which put its paths in the page twice (once as markup, once in the data the framework sends for the same markup): the document was 46.7 KB as transferred, against 27.1 KB before, and LCP was 1.21 s on mobile in five runs of five and 0.33 s on desktop, with the score still 100. The signature is now rendered inside the opening's own component, so its paths are in the document once and in a script file once. The document is 32.4 KB gzip (32,414 bytes; Lighthouse, which counts the headers, says 32.8) and LCP is back where it was. JavaScript for the home page on a phone is 246 KB (see below).

**The portrait.** It is served by the framework's image route at the size the screen needs: 29 KB on the emulated phone and 10 KB at the desktop preset's width, from a 468 KB source file. It reserves its space (CLS stayed 0) and is not loaded until it nears the screen.

From iteration 2, still true: each 3D scene draws its first frame in a task of its own, 200 ms after set-up, so it does not lengthen the start-up task.

What these numbers do not cover:

- They are from localhost. A real host adds network latency and may differ.
- One run each for the case studies, three for the home page on mobile and four on desktop. Scores vary a little between runs.
- Light theme only. The dark theme's contrast is covered by the contrast check below, not by Lighthouse.
- The home page scored 89 for performance in an earlier build, because of one 459 ms task while the page became interactive. The cause was about sixty scroll-reveal components each starting their own observer. They were replaced with plain markup, CSS transitions and one observer. The table shows the result after that change.

## JavaScript weight

| What | Size |
|---|---|
| JavaScript transferred for the home page on a phone (Lighthouse) | 246 KB |
| JavaScript transferred for a case study on a phone (Lighthouse; not measured again since iteration 3) | 217 KB |
| of the home page's 246 KB, the opening's file: GSAP's core (28.5 KB gzip by itself), the signature's outlines and strokes (11.2 KB) and the opening's own code. Home page only | 47.9 KB gzip |
| Fonts, five files (the script face for the signature is 28 KB of this) | 110 KB |
| Extra JavaScript on desktop only (3D and smooth scrolling): desktop home total 466 KB, less 206 KB for the rest, both measured before the pen opening | about 260 KB |
| of which the main 3D file (three.js, React Three Fiber, drei) | 241 KB gzip (199 KB with Brotli), 923 KB uncompressed |

**The 3D code is over the 200 KB gzip budget, by about 40 KB for the main file.** The brief allowed this with a justification:

- Most of the file is three.js itself. My estimate, not a measurement, is about 185 KB gzip for three.js and about 55 KB for React Three Fiber, its reconciler and the two drei helpers used (`Line`, `OrbitControls`). Only the 241 KB total was measured.
- Getting under 200 KB would mean dropping React Three Fiber and writing the scenes in plain three.js. The brief asked for React Three Fiber and drei.
- None of it is on the critical path. It is downloaded only on screens 640 px and wider, after the page has loaded and gone idle, and never with reduced motion, on low-power devices or without WebGL. The 2D drawing is already on screen while it loads. (Until iteration 1 it was fetched when a scene neared the viewport. That caused the one measurable scroll stutter on the site; see "Scroll smoothness".)
- Phones never download it. This is checked by `npm run qa`.
- With Brotli, which most hosts serve, the main file is 199 KB.

## The opening's own smoothness

The scroll runs below switch the opening off, so it was measured by itself: a scratch probe records the gap between every frame from the first one until 1.5 s after the opening ends, and every main-thread task over 50 ms, in a real Chrome window on the production build that ships (dark theme, device pixel ratio 2). "Late" means a gap over 1.5 times the display's normal one.

The first six runs were on battery at 50%. One ran at 120 Hz and five at 75 Hz (13.3 ms a frame); I did not establish why the window ran slower in those five. Three more runs, plugged in, were all at 120 Hz.

| Run | Writing the name (from 0.3 s) | The move to the header | First 1.5 s afterwards |
|---|---|---|---|
| 1440 x 900, 120 Hz, four runs | 330 to 335 frames, 0 late, longest 9.4 ms | 108 frames each, 0 late, longest 9.4 ms | 2 or 3 late, longest 58 to 125 ms |
| 1440 x 900, 75 Hz, two runs | 207 / 205 frames, 0 late, longest 14.4 ms | 67 / 67 frames, 0 late, longest 14.3 ms | 1 late each, 53 and 67 ms |
| 390 x 844, 75 Hz | 206 frames, 0 late, longest 14.4 ms | 67 frames, 0 late, longest 14.4 ms | 0 late |
| 1440 x 900, 75 Hz, processor slowed 4x, two runs | 210 / 208 frames, 0 late, longest 14.4 ms | 67 / 67 frames, 0 late, longest 14.3 ms | 2 late each, 121 and 106 ms |

What was found and changed:

- **The 3D set-up was stalling the pen.** On desktop, loading the 3D library and creating its canvas is one main-thread task of 55 to 115 ms. It used to start when the page went idle, which put it about half a second into the writing: one visible hitch of 66 to 84 ms in every desktop run. The pen is drawn on the main thread, so it stops when that thread does.
- Moving the set-up to the moment the name is fully written only moved the hitch: the library arrives about 0.4 s later, which is the start of the move to the header (58 to 75 ms late there, 1 or 2 frames, every run).
- **It now waits until the opening has completely ended.** Writing and the move had no late frame in any of the nine runs above. The task still happens, about 0.4 s after the opening ends, while the headline is rising. Those rises are transforms the browser runs off the main thread, so they do not stop; what can show is one late step in the unscrambling word. This is where the same task fell before the opening existed.
- **What the swap looks like now that it is in view.** Frames were taken every 150 to 300 ms from 3.7 to 6.0 s at 1440 px, in both themes, and looked at. The drawn knot is on screen from the moment the cover lifts; the canvases exist at about 4.35 s; the 3D knot cross-fades in between about 4.5 and 4.8 s. The two are the same shape in the same place, so what shows is the line dimming slightly for about a quarter of a second, then the knot beginning its slow drift. Not a jump.
- **Scrolling straight through the opening** (wheel from 1.0 s, for about 6 s, five runs, 120 Hz): the opening ends on the first wheel event. The canvases are created 0.1 and 0.4 s later with no task over 50 ms, and the 3D scenes' first drawing waits: its task (56 to 74 ms; 118 ms with the processor slowed 4x) came 0.9 to 1.0 s after the last wheel event, as the glide came to rest. Over the whole scroll, 3 frames were late in each of the two runs where that was counted (about 920 frames), the longest being that task. I did not test short, stop-and-start scrolling, where it could land between two scrolls. A visitor who scrolls in the first second of a load could meet the same task before the opening existed.
- **The first 300 ms of a load** have 0 to 4 late frames (17 to 59 ms; 68 to 94 ms with the processor slowed) while the page's own script starts. The first stroke begins at 200 ms, so the very start of the capital S can be drawn in a jump. Not changed.
- The pen tip was 1 px across on a phone, because it was sized with the name. It now has a size in screen pixels: 5 px at 390 px wide, 6.8 px at 1440 px, in Chrome and WebKit.

Not measured: WebKit (the probe is Chrome only), and any real phone.

## Scroll smoothness

Measured with `npm run perf:scroll`: real wheel events through the smooth scroller, top to bottom, at 1440 x 900 with a device pixel ratio of 2, in Chrome, on the production build. The opening is switched off for these runs (`window.__noIntro`), so they measure the page and not the layer over it. The iteration 3 runs were made on battery at 68 to 80%, not plugged in; the frame rate was not capped (see "Battery matters" below). A frame is "dropped" if the gap to the next one is more than 1.5 times the display's normal gap. A main-thread task longer than one frame (16.7 ms at 60 Hz, 8.3 ms at 120 Hz) makes a frame late.

### At 120 Hz

Run in a visible Chrome window (`HEADED=1`) on this MacBook's built-in ProMotion display. The probe confirmed the rate from the frames themselves: median gap 8.3 ms.

| Page | Frames | Dropped (gap over 12.5 ms) | Longest frame gap | Main-thread tasks over 8.3 ms | Longest task |
|---|---|---|---|---|---|
| `/` (dark), four runs | 1,552 / 1,563 / 1,572 / 1,628 | 0 / 0 / 0 / 0 | 9.5 ms | 0 | 6.6 ms |
| `/` (dark), a fifth run on the build that ships (after the 3D set-up was moved) | 1,812 | 0 | 10.4 ms | 0 | 7.5 ms |
| `/` (light), two runs | 1,563 / 1,578 | 0 / 0 | 9.4 ms | 0 | 4.9 ms |
| `/work/student-experience` | 784 | 0 | 9.4 ms | 0 | 4.5 ms |
| `/work/driver-identity-verification` | 801 | 0 | 9.3 ms | 0 | 3.4 ms |

All of these are from iteration 3, after the Act IV illustration was rebuilt. That illustration now moves all the time it is on screen (signals travelling its links), so it renders every frame while in view, which the earlier one did not. It made no measurable difference: in all six home-page runs no main-thread task went over the 8.3 ms budget and no frame was dropped. Every run except the last dark one was made on the build before the three small changes listed under "Lighthouse".

Not run again in iteration 3: `/work/alumni-connect` and `/work/remote-vehicle-inspection`. Nothing on those pages changed except the fix for where a page opens. Their iteration 2 results were 0 dropped frames, longest task 3.2 and 2.8 ms.

For the record, iteration 2's imperfect runs (eleven on the home page, seven on the driver case study) were: two home runs with one task of 11 to 13 ms (frame 2 to 3 ms late, not dropped); one home run with a single 16.7 ms gap that may have been the probe; one driver run with an unexplained 100 ms stall and no long task. None of these recurred in the eight iteration 3 runs.

### At 60 Hz

Headless Chrome, which always renders at 60.

| Page | Frames | Dropped, normal speed | Dropped, CPU slowed 4x | Main-thread tasks over 16.7 ms |
|---|---|---|---|---|
| `/` (dark), iteration 3 | 1,926 | 0 | 0 | 0 (longest 8.0 ms; 8.3 ms with the slowdown) |
| `/work/student-experience`, iteration 2 | 786 | 0 | not run | 0 |
| `/work/driver-identity-verification`, iteration 2 | 808 | 0 | 0 | 0 |
| `/work/alumni-connect`, iteration 2 | 515 | 0 | not run | 0 |
| `/work/remote-vehicle-inspection`, iteration 2 | 619 | 0 | not run | 0 |

Only the home page was run again at 60 Hz in iteration 3, because it is the only page whose drawing changed.

### What was found and changed for 120 Hz (iteration 2)

- **Before:** no dropped frames at 60 Hz, but the home page had main-thread tasks of 16 to 24 ms while scrolling. At 60 Hz those fit in a frame. At 120 Hz each would have cost one or two.
- **Cause:** a 3D scene that is off screen does not render, so its shaders were compiled on the frame it scrolled into view (19 ms measured for the layered model in Act IV).
- **Change:** each off-screen scene now draws one frame shortly after it is set up, while the page is idle, so that work is done before the reader gets there (`src/components/three/useFirstFrame.ts`). The 19 ms task is gone from every run since.
- **Checked, no change needed:** the smooth scroller (Lenis) eases by elapsed time, not by frame count, so the glide lasts the same at 60 and 120 Hz (read in its source: `damp(value, target, lerp * 60, deltaTime)`). The opening line's turn and colour easing also use elapsed time.
- **Not frame-rate independent:** dragging a 3D model to turn it. The library's drag damping is applied per frame, so the model settles about twice as fast at 120 Hz. This is the drag gesture only and does not affect scrolling. Left as it is.
- **Two things in the probe itself, fixed so they are not counted against the site:** the first injected input event stalls one frame for about 16 ms even on an empty page (confirmed with an empty-page control), and reading the results back caused a 9 to 15 ms task after the scroll had ended.

### What was found and changed in iteration 1

- **Before:** the home page already dropped no frames. Student Experience dropped 2 or 3 under the 4x slowdown, with one pause of about 100 ms. The trace showed two causes, both from 3D: the 3D library being evaluated mid-scroll (102 ms at 4x), and each canvas being created as its section approached (37 to 70 ms at 4x, so roughly 9 to 18 ms at normal speed).
- **Change:** each 3D scene is now set up while the page is idle after load, then waits without rendering until it is on screen. After it, no page drops a frame at 4x.
- **Also changed, not measurable here:** the paper grain was a full-screen layer with `mix-blend-mode`. It is now plain low-opacity black with no blend mode, which looks the same and needs no blending pass. The glide of the smooth scroll was lengthened slightly (`lerp` 0.1 to 0.085).

Limits of this measurement:

- One Apple-silicon Mac, Chrome only. 120 Hz was not measured in Safari, on an iPad or phone with a high-refresh screen, on an external high-refresh monitor, or on a slower GPU. Phones held upright do not load the 3D scenes or the smooth scroller at all; they scroll natively.
- The wheel events are synthetic and evenly spaced. A trackpad's inertia was not reproduced.
- A visible window is affected by whatever else the machine is doing; headless runs are not, but cannot go above 60 Hz.
- `next dev` is slower than the production build, and loads the 3D code unminified. Judge smoothness on `npm run build && npm run start`.
- **Battery matters.** During iteration 1, with the laptop on battery at about 20%, the same probe showed every page at a steady 30 frames a second (33.3 ms gaps), including pages with no 3D and a completely empty page. So that is the browser or the machine saving power, not the site. I did not pin down which: Chrome's Energy Saver switches on at 20% and is the likely cause, but turning that feature off by flag did not change the result. On a low battery the site will look less smooth than these numbers say.

## Contrast (WCAG 2.2 AA)

`npm run check:contrast` computes these from the design tokens. Minimum is 4.5:1 for text and 3:1 for graphics. All 22 pairs pass.

| Pair | Use | Light | Dark |
|---|---|---|---|
| ink on background | body text | 15.13 | 16.16 |
| ink on surface | text on surface | 13.95 | 15.20 |
| ink on raised | text on raised surface | 12.71 | 14.06 |
| muted on background | secondary text | 5.94 | 7.58 |
| muted on surface | secondary text | 5.48 | 7.13 |
| muted on raised | secondary text | 4.99 | 6.59 |
| accent on background | links, proof marks, focus ring | 6.91 | 7.81 |
| accent on surface | links | 6.37 | 7.35 |
| accent on raised | links | 5.80 | 6.79 |
| on-accent on accent | text on an accent fill | 7.86 | 7.81 |
| thread on background | the line (graphic, 3:1) | 15.13 | 7.81 |

Light: background `#F4F0E7`, surface `#ECE7DB`, raised `#E3DDCF`, ink `#1C1B19`, muted `#5F5B53`, accent `#2242C7`.
Dark: background `#0C0D10`, surface `#131519`, raised `#1A1D22`, ink `#ECEAE5`, muted `#9EA2A9`, accent `#7AA2FF`.

## The pen opening

The opening was changed again: a fountain pen now writes the name, and the thread begins where the pen stops. The writing is one GSAP timeline (`src/lib/handwriting.ts`) over an SVG of the typeface's own outlines (`src/components/Signature.tsx`). The work was conditional on showing first that the letters could be turned into paths without changing the typography. What was established, and what was measured on the build that ships:

**The letters are the typeface's own.**

- They are not traced or redrawn. Each letter's outline is read out of the font file the site serves (Pinyon Script, by `fontkit`; the name sets as one glyph per letter, with no ligatures) and placed where the browser places that letter as text. The font's own positions and the browser's agree to within 0.75 of a font unit (of 2,048 to the em), or the tracer stops.
- Drawn at 320 px type over the browser's own drawing of the name and compared pixel by pixel, 308 of 99,659 inked pixels differ (0.31%). Every one is on an edge, where the two renderers round differently; none is inside or outside a letter. The tracer repeats the comparison on every run and stops on a difference away from an edge.
- At the sizes it is shown (42 and 43 px type at phone width, 136 px at 1440 px; device pixel ratio 1 and 2; both themes; Chrome and WebKit: 24 cases) the outlines' total ink is within 0.8% of the live text's. Enlarged side by side, I could not tell them apart.
- When the written name lands on the header's signature, which is live text, its box is on the signature's to the pixel in both engines, and the first and last letter of each word are 0 px off the signature's own letters in Chrome and at most 0.9 px off in WebKit (which sets the header's text a little differently from Chrome; the same figure as with the thread opening).

**The pen covers them, in order.**

- The pen's path is the centre line of the letters (the name's ink at 320 px, thinned to a line one pixel wide). The route along it is set down by hand as waypoints, in the order and direction of writing: 11 strokes, cut into 136 pieces where the line changes weight, 11,843 units of line in a box 2,631 wide.
- Drawn in full, the strokes leave 0 of the 99,659 inked pixels uncovered. The tracer stops if any is.
- Replayed in order, 2.81% of the ink shows more than a fifth of the type's size of pen travel before the pen reaches it. This is at crossings, where the first stroke through uncovers what it overlaps of the second. The tracer stops above 3.5%. The figure is for the strokes as traced, which is how they are drawn on every screen but a coarse small one (see below); it was not measured where they are widened.
- The order and direction were judged by eye: from the tracer's picture of the ink coloured by when it shows, and from frames stepped through the timeline (the page's clock held and advanced by hand) at 1440 and 390 px in Chrome and WebKit. `npm run qa` now checks, every frame, that no piece shows before every piece ahead of it is whole, and that the tip sits on the end of the line (0 px off in both runs).

**Nothing changes when the mask comes off.** At the hand-off, just under half a second after the last stroke, the mask is removed, so what is left is the plain signature. That swap was a fault first, found by comparing the frame before with the frame after:

- On a plain (1x) screen at phone width in Chrome the name was 8 to 13% lighter under the mask (92% of its final ink at 390 px, 87% at 320 px), so it thickened at the end of the writing. At that size a stroke of the mask reaches about half a screen pixel past the ink, and its soft edge falls on the letter's own. In WebKit the loss was 1 to 2%; at device pixel ratio 2 and 3, and from tablet width up, 1.5% or less in both.
- The strokes are now widened where that happens, until they clear the ink by 1.25 of the screen's own pixels on each side (`MARGIN` in `handwriting.ts`). A phone's 2x or 3x screen needs little or none of it, and from tablet width up nothing is widened, so there the strokes are as traced.
- **That fix was a fault first too.** Counted in CSS pixels, it widened every stroke at phone width, the pen's pressure-free climbs up the stems included, and the stems of the d and the h arrived whole on the way up instead of as a hairline that the stroke back down then shades. Found by stepping to the frame where the pen reaches the top of each stem and looking, with the strokes as the page drew them and as traced. The margin is now counted in device pixels, and the climbs (marked `soft` in the data) are never widened: the same frames (Chrome at 390 px at 1x, 2x and 3x and at 320 px at 1x and 2x; WebKit at 390 px at 1x and 3x) show a hairline in every case.
- Measured again at 320, 390, 768, 1024 and 1440 px, at device pixel ratios 1 to 3, in both engines (20 cases): under its mask the name has 99.1 to 100.0% of its final ink in Chrome and 100.0% in WebKit.
- **One difference is the test browser's, not the page's.** Headless Chrome set to imitate a 2x or 3x phone draws the name softer under any mask, a plain white rectangle included, than without one: 7 to 19% of the ink apart pixel by pixel with the total unchanged, and still 6 to 11% apart averaged down to CSS pixels, which would show as the name sharpening when the last stroke lands. In a real Chrome window on this Mac's 2x display, 500 px wide, it is not there (0.2% apart). No hint tried in CSS changed the imitation. A real phone was not tried.

**How long it is, and how smooth.**

- **Length**, from navigation, three loads each at 1440 and 390 px: first ink at 0.22 to 0.23 s in Chrome (0.22 to 0.32 s in WebKit), the hand-off at 3.86 s (3.86 to 3.96 s), and the last part of the page in place at 5.44 to 5.45 s (5.44 to 5.54 s). The writing is 3.2 s of it, then a fifth of a second for the tip to go and a quarter for the name to rest.
- **Frames**, in headless Chrome at 60 Hz, device pixel ratio 2, dark theme: six loads (1440 x 900 twice and 390 x 844 once as they are; 1440 x 900 once and 390 x 844 twice with the processor slowed 4x). In every one the writing was 215 or 216 frames with none late and the longest gap 16.8 ms, and the move and arrival 95 or 96 frames with none late. The only main-thread tasks over 50 ms were one at about 120 ms after navigation in the slowed runs (56 to 59 ms, before the first ink) and one after the opening had ended (99 ms, the 3D set-up). The pen touches at most one stroke's pieces a frame, and reads nothing back from the page but one point for the tip. The earlier table under "The opening's own smoothness" is of the version before, in a real window at 120 Hz; the pen was not measured that way.
- **When the page stalls, the pen waits.** With the main thread blocked for 300 ms one second into a load, the pen is behind for that long and catches up in one step (8 pieces at once), and the opening ends when it would have. Blocked for 700 ms, it picks up where it stopped and the opening ends 0.65 s later: GSAP holds its clock back after any gap over half a second, so a long stall costs time and not a jump.
- **On a slow connection the writing waits for script.** At phone size with the processor slowed 4x and the network held to slow 4G (three loads): the cover is up at 1.0 s, the first ink comes at 2.54 to 2.55 s, and the hand-off at 6.17 to 6.19 s. Unthrottled the first ink is at 0.2 s. (These loads and the frame counts above were measured one change before the last, which added a single look at the cover as the opening starts.) The pen's tip is drawn by CSS alone and waits over the first stroke from 0.4 s after the cover is up, so the screen is not empty for that second and a half.

**Weight.** The document is 32.4 KB gzip (27.1 KB with the thread opening) and the opening's script file is 47.9 KB gzip, of which GSAP's core is 28.5 KB and the signature's paths 11.2 KB. Lighthouse is 100 on mobile and desktop with LCP unchanged; see "Lighthouse" for the build where it was not.

**What went.** The tracer no longer finds a route by itself: its walker chose the smoothest way through each junction, which is not always the way a hand goes (it drew the capital S from its lower curl upwards). The thin thread that ran ahead of the ink inside the name, and the old wipe kept as a fallback, are removed with it.

**Under `next dev`**, where React runs every effect twice, the home page was loaded twice in each engine: the name was written once, in order (no piece ahead of its turn on any of about 330 frames, the ink never going back), to its ordinary end at 5.6 to 5.7 s, and the console had no error and no hydration warning (only the stylesheet notice in known issue 7 and a deprecation notice from three.js).

Not done: no run on a real iPhone or in Safari itself; nothing in a real window at 120 Hz; script failing part-way through the writing. Recordings of the pen opening are in `recordings/` (not committed), named `pen-*.webm`: desktop dark and light and phone light in Chrome, desktop dark and phone light in WebKit, and desktop dark at quarter speed. They are 25 frames a second, so they show the order and the pacing, not the smoothness. The `opening-*.webm` files beside them are of the thread opening.

## The thread opening

(The version before the pen. The thread's crossing, the page's arrival and the two WebKit fixes below are unchanged and still hold; the length, the Lighthouse figures and the document's size are that build's.)

The opening was reworked so that one thread writes the name, leaves its last letter, crosses the screen and becomes the line in Act I, with the page arriving in order behind the name. What was measured on that build:

- **Lighthouse, home page, five runs each:** mobile 100 every run (LCP 1.06 s, CLS 0, TBT 8 to 10 ms); desktop 100 every run (LCP 0.29 s, CLS 0, TBT 0 ms). The five-and-five baseline taken before the rework was also 100 and 100 with the same LCP. The cover stays opaque while the name is written, with the page painted beneath it, and the page's parts are only held back from the hand-off on, which is why LCP did not move. The home page's HTML is 27.1 KB as transferred (23.6 KB before).
- **Length:** 3.45 to 3.50 s from navigation to the last part of the page being in place (the writing is 1.75 s of it). The plan said about 3.6 s.
- **No line crosses the name.** The name's letters (the pen strokes they were traced as, moved and scaled with the name) were followed frame by frame against the part of the line in Act I drawn so far, at ten sizes (1440 x 900, 1366 x 650, 1280 x 720, 1024 x 600, 1024 x 768, 768 x 1024, 800 x 400, 667 x 375, 390 x 844, 360 x 640), in Chrome and at five of them in WebKit. The least distance is 29 px (360 x 640), 83 px at 390 x 844, and over 200 px at every size from 667 px wide up. **This was a fault first:** with the name easing in and out of its move, it was still passing through the top of the line when the thread got there, and touched it at 390 and 360 px wide (3 px apart at 768 x 1024). The name now leaves at once and settles slowly (the site's ease-out), so it is past that place before the thread arrives. The thread's own crossing comes no nearer than 10 px to the letters after its first tenth (it leaves from the last letter, so it starts on it). A check now holds the line to 20 px from the letters at 1440 and 390 px.
- **When the page may appear:** the name's box is clear of the "Portfolio" label, the last thing it passes, between 140 and 391 ms after the hand-off; the label and the headline's first line start at 460 ms, as the thread reaches the line.
- **Short windows:** the line's first point used to sit behind the header on laptop windows under about 800 px tall. The form now never starts less than 32 px below the header and steps down a size on short windows. Looked at, on the final build, at 1366 x 650, 1024 x 600, 800 x 400 and 667 x 375, and at 390 x 844 and 360 x 640.

Two faults were found in WebKit (Playwright's build of Safari's engine; not seen in Safari itself, which was not run) by looking at frames. The checks, which read computed styles, saw nothing wrong in either case:

- **The name sometimes did not move to the header at all** (2 runs in 5): it sat at the centre, then was cut to the signature. The move was a CSS transition declared in the same style change as the value it carried. Why that did not always start was not found. The move is now a script animation, and the landing waits for it to finish instead of for a timer: 12 runs in 12 after the change.
- **The line in Act I was drawn in several places at once.** Its path was 420 points joined by straight segments, and the dash it is drawn in by started again at the 127th, 254th and 381st segment. (A cut-down path of 140 points was dashed correctly, so the limit is not simply 127.) This was there before the rework, since the line has always been drawn in by its dash, but it showed for under a second. The same 420 points are now joined by curves, which are dashed as one run: at five dash offsets the painted stretch, read off screenshots along the path, is the same in both engines. A check now fails if the line, or any stroke of the opening, has 120 straight segments or more.

Recordings of the opening on the final build, made with the test browsers, are in `recordings/` (not committed): desktop dark at full and at quarter speed, desktop light, and desktop and phone size in WebKit.

Not done: no run on a real iPhone or in Safari itself; nothing at 120 Hz in a real window; the opening was not run under `next dev`; the 7-second CSS fallback was again not exercised.

## Automated checks

`npm run qa` drives a browser through the production build.

| Browser | Result |
|---|---|
| Chrome 158 | **87 of 87 pass** |
| WebKit 27.2 (Safari's engine, run with `BROWSER=webkit`) | **87 of 87 pass** |
| Firefox | **Not tested.** Playwright's Firefox build would not start on this machine. |

Both runs are on the build with the pen opening (see "The pen opening" above), the last of six full runs in Chrome and four in WebKit as that build changed. All were 87 of 87 but one Chrome run, in which the check "a link clicked while the page is still gliding" timed out waiting for the next page; it passed in the run straight after and in the four since, and has nothing of the opening in it. Nine checks were new in iteration 3 (the opening, the headline, the Act IV drawing, and where a page opens); the thread opening replaced one and added three; the pen opening rewrote the opening's own check and added none. The script turns the opening off for every other check, because it covers the home page for about four seconds. Inside its own check the opening's hand-off comes 0.7 to 1.3 s later than in a plain load (see the next point under "The pen opening": the check's reading of the page stalls it as it starts, and the pen waits).

Found while adding them:

- The fault Syed reported, a case study opening part-way down, was reproduced: clicking a link while the page was still gliding from a scroll opened the next page at its bottom (scroll position 2,933). The smooth scroller was carrying its glide across the navigation. It is now reset and held for 450 ms when the page changes. If the reader keeps turning the wheel for longer than that after clicking, the new page scrolls, as it should.
- Reloading the home page while scrolled part-way down put the opening over the restored page for about three seconds, then cut to it. The opening now ends as soon as the page is found scrolled. A check was added.
- On a screen 1024 x 600, the three-line headline left the "Begin" cue touching the line of facts above it. The cue is now hidden on screens under 620 px tall; the line beside it still leads on.
- On the development server only, some case-study pages logged a hydration warning: the reveal observer had marked an element as "in view" before React reached it. It was harmless (the attribute is kept) and never appeared in production, but the element now tells React to expect it.

Three faults were found by a review after the first passing run of iteration 2, and fixed. None was caught by the checks as they stood, so a check was added or widened for the first two:

- Between 640 and about 700 px wide, the larger signature pushed the theme button past the edge of the screen (23 px at 640). The header is tighter in that band now.
- With reduced motion, the scroll cue was invisible: its fade is tied to a scroll distance that has no length there.
- On a touch screen the theme button's tooltip stayed up after a tap. It now appears on hover only where the pointer can hover, and on keyboard focus.

One difference in WebKit: Safari moves focus to links with Option+Tab, not Tab, unless the reader has changed its keyboard setting. The script uses Option+Tab there. With it, the skip link is the first stop and the focus ring shows.

### Layout matrix (50 checks)

Each cell: the page returns 200, has exactly one `h1`, has no horizontal overflow after scrolling its full length, applies the right theme, and logs no console or page errors.

| Route | 360 | 390 | 768 | 1280 | 1440 |
|---|---|---|---|---|---|
| `/` | light, dark | light, dark | light, dark | light, dark | light, dark |
| `/work/student-experience` | light, dark | light, dark | light, dark | light, dark | light, dark |
| `/work/driver-identity-verification` | light, dark | light, dark | light, dark | light, dark | light, dark |
| `/work/alumni-connect` | light, dark | light, dark | light, dark | light, dark | light, dark |
| `/work/remote-vehicle-inspection` | light, dark | light, dark | light, dark | light, dark | light, dark |

All 50 pass in both browsers. Outside the script, the five routes were also checked for horizontal overflow at 320, 1024 and 1920 px (light theme) before iteration 2: none. After iteration 2 the home page was checked again at 320, 360, 375, 390, 768, 1024, 1280, 1366, 1440 and 1920 px wide, including short screens (320 x 568, 1280 x 640): no overflow, and the headline, sentence, scroll cue and line do not touch each other.

After iteration 3 (three-line headline) the first screen was measured at thirteen sizes with the opening off, before the last changes: no overflow at any. After them it was measured again at 1024 x 600, 1024 x 768, 1280 x 640 and 1366 x 768. At 1280 x 640 the cue starts 13 px below the facts line; at 1024 x 600 it is hidden (see above); at the other two there is over 20 px between them. The closing curve and the footer were looked at at 360, 390 and 1440 px on the development server and at 768 and 1024 px on the production build (before the last three changes, none of which touches the footer): the curve no longer crosses the footer's text on phones (it did at first, and now ends higher there). The first attempt did overflow by 6 px at 320 (the larger signature beside the theme button); the header gap was reduced there.

### Behaviour (37 checks)

| Check | Result |
|---|---|
| Every route has a unique title, canonical URL, description, share image and JSON-LD | Pass |
| 46 internal links and anchors resolve | Pass |
| Unknown URLs return 404 on the first visit, with the 404 page in the HTML itself (`/nowhere`, `/work/not-a-case-study`) | Pass |
| `sitemap.xml`, `robots.txt`, the icon and both share-image routes are served (5 checks) | Pass |
| An unknown case-study address has no share image (404) | Pass |
| Theme switch works and persists across a reload | Pass |
| The theme button is named for the theme it leads to ("Switch to dark theme" in light, "Switch to light theme" in dark) | Pass |
| The header fits from 640 to 768 px wide: the theme button stays inside the page margin (checked at 640, 667, 700 and 768) | Pass |
| The opening shows the name once (the signature); the page heading still contains it for screen readers; the chapter marks are named Story, Person, Work, Beneath, Next with the current one marked | Pass |
| Smooth scrolling is active on desktop | Pass |
| A header link scrolls to its chapter and marks it current | Pass |
| Contact is one action away from inside a case study | Pass |
| Opening a case study lands at the top; Back returns to the same scroll position | Pass |
| A link clicked while the page is still gliding opens the next case study at the top and it stays there (scroll position read eight times over 1.2 s: all 0) | Pass |
| The opening, at 1440 px dark and 390 px light: the name is written with the signature hidden and the cover opaque; on every frame no piece of a stroke shows before every piece ahead of it is whole, and the pen's tip sits on the end of the line (0 px off in both engines); when the name is whole the tip is gone and the mask is off the letters; the hand-off comes no earlier than 3.3 s in; the thread's crossing starts at the end of the last stroke and ends on the first point of the line in Act I, arriving straight down and staying on screen; that line is undrawn until then, never drawn within 20 px of the name's letters, and whole at the end; nothing of the page shows at the hand-off, and no part of it ever shows where the name still is; the key word only ever reads "Figuring"; the name lands on the signature within 1 px, and the first and last letter of each written word sit on the signature's own letters (0 px off in Chrome, at most 0.9 px in WebKit); afterwards the cover is gone and exactly one name is visible; no 3D canvas exists until the opening has ended, and on desktop one follows within 4 s (2 checks) | Pass |
| The opening ends at once on a key press, and the 3D scenes are then set up | Pass |
| Skipped later, while the page is arriving: the line is whole and every part in place at once, with nothing left running | Pass |
| The opening carries on when only the window's height changes, and ends when its width does | Pass |
| The opening plays once per session: not again on a reload | Pass |
| No opening with reduced motion, on a link into the middle of the page (`/#work`), or on a case study | Pass |
| No opening over a home page reloaded part-way down (the page is back at its place, about 3,000 px down, with the cover gone, one second after the reload) | Pass |
| No opening when returning to the home page from a case study by the header's signature | Pass |
| Act IV at 390 px: eleven dots travel their paths and none is parked at its drawing's corner (which is where a browser without `offset-path` would leave them); choosing "Backend" lights its seven parts where "Interface" lit four; with reduced motion there are no dots | Pass |
| Skip link is the first tab stop, moves focus into the content, and the focus ring is visible | Pass |
| Mobile sheet opens, every target is at least 44 px, it navigates and closes | Pass |
| A 3D scene is set up on desktop | Pass |
| No 3D on phones: no canvas, no 3D files requested | Pass |
| Pipeline diagram steps through to the API fallback; an unknown face is not matched | Pass |
| Chat sketch: a message shows as pending at once, then settles, then a reply arrives | Pass |
| Inspection sketch: a capture uploads and the flow advances | Pass |

## Reduced motion

With the system "reduce motion" setting on (checked by the script, and by eye):

- No 3D canvas is created and no 3D code is downloaded.
- Smooth scrolling is off.
- The opening is one screen tall instead of a pinned scroll.
- The line is fully drawn. No element is clipped or dimmed waiting for an animation, the headline included. The scroll cue is visible and its line is still.
- The opening does not play.
- The travelling dots in the Act IV drawings are hidden. The drawings are complete without them.
- The route cross-fade has a duration of 0 (measured: 420 ms normally, 0 ms reduced).

## Without JavaScript

Checked in Chrome with JavaScript disabled, at 1440 and 390 px, on the home page and one case study: all text is visible, the line is fully drawn, the opening is one screen tall, and nothing is clipped or left transparent. The interactive sketches (pipeline, chat, inspection) show their first state and do not respond. Rechecked after iteration 1 on the home page and Student Experience, with the same result; on Student Experience the dot field is drawn by script, so without JavaScript its space is empty under the "61,000" figure. The theme switch does nothing (see known issue 5). After iteration 2 the home page was checked again at 1440 and 390 px: the signature, headline, scroll cue (a plain link) and chapter names are all visible, the opening is one screen tall, and there is no overflow. The theme button is shown but does nothing without script, as before. After iteration 3, checked again at 1440 and 390 px: there is no opening (it is started by script), and the signature and the three-line headline are visible at once with nothing clipped.

## The 3D and motion switches

Run again after iteration 3. Built once with `three: false` and `motion: false` in `src/config.ts` and checked on a 1440 px desktop: no canvas, the 3D file is never requested (15 script files instead of 21), smooth scrolling is off, the opening is one screen tall, nothing is hidden or clipped, the scroll cue's line is still, the signature appears without its writing-in animation, the opening does not play, the headline is still and reads "Figuring" from the start, no dot travels in the Act IV drawings, and the route cross-fade has a duration of 0. The switches were then set back to `true`.

## Not tested

- **Firefox and Edge.** Firefox could not be run here. The newest CSS in use is `@property`, `@starting-style` and view transitions. Where a browser lacks one, the effect should be a missing transition, not a broken page, but that is not confirmed for Firefox.
- **Safari itself.** WebKit 27.2 was driven by Playwright on macOS and passes everything. That is Safari's engine, not the Safari app, and not iOS.
- **120 Hz outside Chrome on this Mac.** See the limits under "Scroll smoothness".
- **Real phones and tablets.** Phone and tablet widths were emulated in Chrome with touch enabled.
- **Screen readers.** Landmarks, headings, labels and live regions are in place and Lighthouse's accessibility audit passes. No VoiceOver, NVDA or TalkBack session was run. In particular, the theme button's name and the name inside the page heading were checked through the browser's accessibility tree, not by listening to them.
- **Low-power detection.** The rule that skips 3D on low-power devices was not exercised on such a device.
- **A deployed host.** All numbers are from localhost.

## Known issues

1. **Contact details are placeholders.** There is no working way to reach Syed until `src/content/site.ts` is filled in. See `docs/PLACEHOLDERS.md`.
2. **The site URL defaults to localhost.** Canonical URLs, the sitemap and share images are wrong until `NEXT_PUBLIC_SITE_URL` is set.
3. **3D bundle over budget**, as described above.
4. **No loading screen.** The brief listed loading states. Every page is prerendered, so there is nothing to wait for, and a route-level loading file made unknown URLs flash "One moment." before the 404. It was removed. The 3D scenes have their own loading state: the 2D drawing.
5. **Without JavaScript, the dark theme is not applied** to readers whose system is set to dark. They get the complete light page. The theme is set by a small script before first paint.
6. **Share images are rendered on request**, not at build time. The first request for each is slower. A host's cache covers the rest.
7. **Chrome logs a "preloaded but not used" notice** for a stylesheet on some pages. It comes from the framework's CSS preloading and has no visible effect. It is a notice, not an error.
8. **The route cross-fade only runs on link clicks.** Back and Forward switch instantly. This is deliberate: it is what keeps the scroll position exact.
9. **At 120 Hz a frame was occasionally 2 to 3 ms late** on the home page in iteration 2 (two runs of eleven), from one long scroll update or one React re-render. It did not happen in the five home-page runs of iteration 3. See "Scroll smoothness".
10. **The favicon is the signature's capital S, thickened.** As set, Pinyon Script's hairlines vanish at 16 px and the letter reads as a slash, so the icon's S is outlined in its own colour; it is the same letter, a little heavier than in the header. Checked at 16, 32 and 64 px on light and dark tab strips, and served at `/icon.svg` in Chrome and WebKit. Browsers keep favicons for a long time, so an old tab may show the previous one until the site is opened afresh.
11. **On screens narrower than 640 px there is no "Begin" cue.** The bar at the bottom of the screen names the current act and opens the list of acts.
12. **Firefox is untested**, as above.
13. **The opening plays once per browser session**, on a full load of the home page. A reload does not repeat it; a new tab or window does. It lasts about 5.5 seconds, of which the writing is 3.2 (measured from navigation to the last part of the page in place: 5.44 to 5.45 s in Chrome, 5.44 to 5.54 s in WebKit) and any key, click, tap or scroll ends it, as does a change of the window's width. It does not play on case studies, on links into the middle of the page, or when moving back to the home page from a case study.
14. **If the page's script never starts**, the cover lifts by itself after 7 seconds (a CSS fallback), with the pen's tip waiting on it until then. Once script has started it ends the opening itself and switches that fallback off, so that a slow phone does not have the cover lifted in the middle of the name. Both were exercised at phone width in Chrome and WebKit: with script blocked, the tip is waiting at 1.5 s and the page is there, with the header's signature, at 7.7 s; with script held back 4.5 s, at 7.6 s the cover is still up with the pen at the m of "Rahman" and the header's signature out of sight under it, and the opening ends in the ordinary way at 10 s. **With script held back 8 s, past the fallback, the first build of this brought the cover back** over the page the reader had had since 7 s and played the opening on it (seen on the slow 3G profile, where script arrived at 9.5 s). Script now looks first: if CSS has already lifted the cover, the opening is simply over. Checked in both engines: the page is there at 7.6 s and stays, with no cover and nothing written, at 9, 10.5 and 12.5 s. If script stopped part-way through the writing, nothing would lift the cover. That was not exercised.
15. **The opening was checked in Chrome and WebKit only**, at 1440 and 390 px, by the checks above and by looking at frames stepped through the writing. Frames show what is drawn and in what order; how the motion feels at full speed is for Syed to judge. **A late typeface still shows.** The written letters are paths and need no font, but the box they are drawn in is held open by hidden text in the script face, so that it is exactly the header signature's box. With that font held back 2.5 s at phone width, the name was written 6 to 7% small (330 px wide instead of 353) and stepped to its size when the font landed, in both engines. The font is preloaded, and on the slow profiles tried it was in long before the pen started: the name's box had its final width by 0.9 to 1.0 s against first ink at 2.4 to 2.6 s (processor slowed 4x, slow 4G), by 3.6 s against the script's arrival at 9.5 s (slow 3G), and from the first frame on a fast network with the processor slowed 6x. Not changed.
16. **The pen's route belongs to one name in one typeface, and is set down by hand.** If the name or the script face changes, `npm run trace:signature` stops and asks for a route (waypoints in `ROUTES` in the script). Until one is given the opening shows the name for a second without writing it, then carries on. That path is short and was read, not run.
17. **Where two strokes cross, a sliver of the later one shows early.** The strokes are a mask over the letters, so the first stroke through a crossing uncovers what it overlaps of the second. Measured by the tracer: 2.8% of the ink shows more than a fifth of the type's size of pen travel before the pen reaches it (it stops above 3.5%). It reads as the strokes touching.
18. **One mobile Lighthouse run of seven scored 75**, from a single stall I could not reproduce. See "Lighthouse". The three runs on the build that ships were all 100.
19. **On desktop the 3D knot now replaces the drawn one about half a second after the opening ends**, not under the cover as before. It is a quarter-second cross-fade between two knots of the same shape, and one or two frames are late just before it (53 to 125 ms). See "The opening's own smoothness". Phones never load the 3D scenes.
