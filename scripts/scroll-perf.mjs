// Scroll smoothness probe. Wheel-scrolls a page from top to bottom through the smooth scroller and reports
// frame gaps, main-thread cost per second, and what ran inside any long task.
//   BASE=http://localhost:3000 node scripts/scroll-perf.mjs / light
//   CPU=4 ... adds a 4x CPU slowdown. CHROME_ARGS="..." passes extra flags to Chrome.
// Plug the laptop in first. On battery at about 20%, this Chrome rendered every page, an empty one
// included, at 30 frames a second, which makes every gap read 33ms whatever the site does.
//   HEADED=1 opens a real window, which follows the display's refresh rate (120 Hz on a ProMotion panel);
//   headless Chrome always renders at 60. Keep the window in front and on that display while it runs.
//   Needs Google Chrome. Run it against a production build, not `next dev`.
import { chromium } from "playwright-core";
const [, , path = "/", theme = "light", label = ""] = process.argv;
const BASE = process.env.BASE ?? "http://localhost:3000";
const b = await chromium.launch({ channel: "chrome", headless: !process.env.HEADED, args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=metal", ...(process.env.CHROME_ARGS?.split(" ") ?? [])] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: theme });
await ctx.addInitScript(() => (window.__noIntro = true)); // measure the page, not the opening over it
const page = await ctx.newPage();
await page.goto(BASE + path, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
// Warm up input before recording: the first injected event stalls one frame for about 16ms even on an empty page.
await page.mouse.move(700, 450);
await page.mouse.wheel(0, 1);
await page.waitForTimeout(600);
const cdp = await ctx.newCDPSession(page);
if (process.env.CPU) await cdp.send("Emulation.setCPUThrottlingRate", { rate: +process.env.CPU });
const events = [];
cdp.on("Tracing.dataCollected", (e) => events.push(...e.value));
await cdp.send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "v8", "cc", "gpu"] } });
await page.evaluate(() => {
  window.__loaf = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 30) window.__loaf.push({ d: Math.round(e.duration), y: Math.round(scrollY), scripts: e.scripts.map((s) => `${s.invoker}|${s.sourceFunctionName}|${(s.sourceURL || "").split("/").pop().slice(0, 16)}|${Math.round(s.duration)}ms|layout${Math.round(s.forcedStyleAndLayoutDuration)}`) }); }).observe({ type: "long-animation-frame", buffered: false });
  window.__f = [];
  let last = performance.now();
  const tick = (t) => { window.__f.push([t - last, scrollY]); last = t; window.__raf = requestAnimationFrame(tick); };
  window.__raf = requestAnimationFrame(tick);
});
await page.mouse.move(700, 450);
const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
const t0 = Date.now();
// A steady, human-speed wheel: 60px every ~16ms is about 3,600px a second at peak; ease in bursts with pauses.
for (let n = 0; n < 80 && (await page.evaluate(() => scrollY)) < height - 4; n++) {
  for (let i = 0; i < 24; i++) { await page.mouse.wheel(0, 50); await page.waitForTimeout(14); }
  await page.waitForTimeout(350);
}
await page.waitForTimeout(1200);
const secs = (Date.now() - t0) / 1000;
// Stop recording before reading the results back, so the probe's own work is not counted as the page's.
await page.evaluate(() => cancelAnimationFrame(window.__raf));
const done = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
await cdp.send("Tracing.end");
await done;
const frames = await page.evaluate(() => window.__f);
console.log("reached", await page.evaluate(() => Math.round(scrollY)), "of", height);
const bands = await page.evaluate(() => [...document.querySelectorAll("[data-act], main article > *")].filter((e) => e.offsetHeight > 300).map((e) => [e.id || e.dataset.act || e.className.toString().split(" ")[0].slice(0, 18), e.getBoundingClientRect().top + scrollY, e.offsetHeight]));
for (const l of await page.evaluate(() => window.__loaf)) console.log("   LoAF", l.d + "ms at y=" + l.y, l.scripts.join("  ;  "));
// main renderer thread = the thread with the most timeline events
const byThread = {};
for (const e of events) if (e.ph === "X" && e.cat.includes("devtools.timeline")) byThread[e.pid + ":" + e.tid] = (byThread[e.pid + ":" + e.tid] ?? 0) + 1;
const main = Object.entries(byThread).sort((a, b) => b[1] - a[1])[0][0];
const sum = {};
let long = 0, longest = 0;
const tasks = [];
for (const e of events) {
  if (e.ph !== "X") continue;
  const onMain = e.pid + ":" + e.tid === main;
  if (e.name === "RasterTask" || e.name === "GPUTask") sum[e.name] = (sum[e.name] ?? 0) + e.dur / 1000;
  if (!onMain) continue;
  if (e.name === "RunTask") { tasks.push(e.dur / 1000); if (e.dur > 16000) long++; longest = Math.max(longest, e.dur / 1000); continue; }
  if (["FunctionCall", "FireAnimationFrame", "EventDispatch", "UpdateLayoutTree", "Layout", "PrePaint", "Paint", "Layerize", "Commit", "TimerFire", "MinorGC", "MajorGC", "IntersectionObserverController::computeIntersections"].includes(e.name)) sum[e.name] = (sum[e.name] ?? 0) + e.dur / 1000;
}
const gaps = frames.slice(5).map((f) => f[0]);
const sorted = [...gaps].sort((a, b) => a - b);
const pct = (p) => sorted[Math.floor(sorted.length * p)].toFixed(1);
const base = +pct(0.5);
console.log(`\n== ${path} ${theme} ${label} — ${secs.toFixed(1)}s, ${gaps.length} frames, median ${pct(0.5)}ms, p95 ${pct(0.95)}ms, p99 ${pct(0.99)}ms, max ${sorted.at(-1).toFixed(1)}ms, frames over ${(base * 1.5).toFixed(0)}ms: ${gaps.filter((g) => g > base * 1.5).length}, over ${(base * 2.5).toFixed(0)}ms: ${gaps.filter((g) => g > base * 2.5).length}`);
console.log("main-thread ms per second of scrolling:", Object.entries(sum).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k.replace("IntersectionObserverController::", "IO:")} ${(v / secs).toFixed(1)}`).join(" | "));
// A frame is late when one task outlasts the frame interval: 16.7ms at 60 Hz, 8.3ms at 120 Hz.
console.log(`display ${Math.round(1000 / base)} Hz. Main-thread tasks over 8.3ms (the 120 Hz frame): ${tasks.filter((t) => t > 8.33).length}, over 16.7ms (the 60 Hz frame): ${long}, longest ${longest.toFixed(1)}ms`);
const start = events.reduce((m, e) => (e.ts && e.ts < m ? e.ts : m), Infinity);
for (const t of events.filter((e) => e.ph === "X" && e.name === "RunTask" && e.pid + ":" + e.tid === main && e.dur > 8330).sort((a, b) => b.dur - a.dur).slice(0, 6)) {
  const inside = events.filter((e) => e.ph === "X" && e.pid === t.pid && e.tid === t.tid && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e !== t && e.dur > 1000)
    .sort((a, b) => b.dur - a.dur).slice(0, 9).map((e) => `${e.name}${e.args?.data?.url ? "(" + String(e.args.data.url).split("/").pop().slice(0, 18) + (e.args.data.functionName ? ":" + e.args.data.functionName : "") + ")" : ""} ${(e.dur / 1000).toFixed(1)}`);
  console.log(`   long task ${(t.dur / 1000).toFixed(0)}ms at +${((t.ts - start) / 1e6).toFixed(1)}s: ${inside.join(", ")}`);
}
const seen = new Set();
for (const [name, top, h] of bands) {
  if (seen.has(name + top)) continue; seen.add(name + top);
  const fs = frames.slice(5).filter((f) => f[1] >= top - 450 && f[1] < top + h - 450).map((f) => f[0]);
  if (fs.length < 20) continue;
  const s = [...fs].sort((a, b) => a - b);
  console.log(`  ${name.padEnd(20)} frames ${String(fs.length).padStart(4)}  p95 ${s[Math.floor(s.length * 0.95)].toFixed(1).padStart(5)}  max ${s.at(-1).toFixed(1).padStart(6)}  slow(>${(base * 1.5).toFixed(0)}ms) ${fs.filter((g) => g > base * 1.5).length}`);
}
await b.close();
