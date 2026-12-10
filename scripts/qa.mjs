// End-to-end checks against a running production build.
//   npm run build && npm start        (in one terminal)
//   npm run qa                        (in another; BASE=http://localhost:3000 by default)
// Uses the locally installed Google Chrome through playwright-core. Exits 1 if anything fails.
// Other engines: `npx playwright-core install firefox webkit`, then BROWSER=firefox or BROWSER=webkit.
import * as playwright from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:3000";
const WIDTHS = [360, 390, 768, 1280, 1440];
const CASES = ["student-experience", "driver-identity-verification", "alumni-connect", "remote-vehicle-inspection"];
const ROUTES = ["/", ...CASES.map((c) => `/work/${c}`)];

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

const ENGINE = process.env.BROWSER ?? "chrome";
const browser =
  ENGINE === "chrome"
    ? await playwright.chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=metal"] })
    : await playwright[ENGINE].launch();
console.log(`${ENGINE} ${browser.version()}`);
// Safari only tabs to links with Option held, unless the reader has changed its keyboard setting.
const TAB = ENGINE === "webkit" ? "Alt+Tab" : "Tab";
// The written-name opening covers the home page for about three seconds, so it is off unless a check asks for it.
const open = async (path, { width = 1440, height = 900, theme = "light", reduced = false, intro = false, wait = "networkidle" } = {}) => {
  const ctx = await browser.newContext({
    viewport: { width, height: width < 640 ? 800 : height },
    colorScheme: theme,
    reducedMotion: reduced ? "reduce" : "no-preference",
    hasTouch: width < 640,
  });
  if (!intro) await ctx.addInitScript(() => (window.__noIntro = true));
  const page = await ctx.newPage();
  page.problems = [];
  page.on("console", (m) => m.type() === "error" && page.problems.push(m.text().slice(0, 200)));
  page.on("pageerror", (e) => page.problems.push(e.message.slice(0, 200)));
  const res = await page.goto(BASE + path, { waitUntil: wait });
  page.status = res.status();
  return page;
};
const scrollThrough = (page) =>
  page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 30));
    }
  });

// 1. Every route, every width, both themes: loads, one h1, no horizontal overflow, no console errors, and every
// drawing drawn by the time the page has been scrolled to its end.
for (const route of ROUTES) {
  for (const width of WIDTHS) {
    for (const theme of ["light", "dark"]) {
      const page = await open(route, { width, theme });
      await scrollThrough(page);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(150);
      const info = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        h1: document.querySelectorAll("h1").length,
        theme: document.documentElement.dataset.theme,
        // Drawings arrive at the line's pen tip; every one must have been reached by the end of the page.
        // Lines collapsed or hidden while 3D is live (no height) are not drawn on purpose.
        undrawn: [...document.querySelectorAll("[data-reveal]:not([data-in])")].filter((e) => e.getBoundingClientRect().height > 0).length,
      }));
      const ok = page.status === 200 && info.overflow <= 0 && info.h1 === 1 && info.theme === theme && info.undrawn === 0 && !page.problems.length;
      check(`${route} @${width} ${theme}`, ok, ok ? "" : JSON.stringify({ status: page.status, ...info, problems: page.problems }));
      await page.context().close();
    }
  }
}

// 2. Links: every internal link on every page resolves, and every hash has a target.
{
  const seen = new Set();
  let bad = [];
  for (const route of ROUTES) {
    const page = await open(route);
    const hrefs = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")));
    for (const href of hrefs) {
      if (seen.has(route + href) || /^(mailto:|https?:)/.test(href)) continue;
      seen.add(route + href);
      const url = new URL(href, BASE + route);
      const res = await page.request.get(url.href);
      if (res.status() !== 200) bad.push(`${route} -> ${href} [${res.status()}]`);
      else if (url.hash) {
        const target = await open(url.pathname);
        if (!(await target.$(url.hash))) bad.push(`${route} -> ${href} [no target]`);
        await target.context().close();
      }
    }
    await page.context().close();
  }
  check(`internal links and anchors (${seen.size} checked)`, !bad.length, bad.join("; "));
}

// 3. 404 stays on brand and returns 404; SEO files exist.
{
  const og = await (await browser.newContext()).request.get(`${BASE}/work/not-a-case-study/opengraph-image`);
  check("no share image for an unknown case study", og.status() === 404, `status ${og.status()}`);
  for (const path of ["/work/not-a-case-study", "/nowhere"]) {
    const page = await open(path);
    // A fresh address each run, so a cached answer cannot hide a first-visit 200. The raw HTML
    // is checked for the heading element itself, so the 404 does not depend on JavaScript.
    const raw = await page.request.get(`${BASE}${path}-${Date.now()}`);
    const html = await raw.text();
    check(`404 for ${path}`, page.status === 404 && raw.status() === 404 && /<h1[^>]*>This thread/.test(html) && (await page.textContent("h1")).includes("thread"), `first visit ${raw.status()}`);
    await page.context().close();
  }
  const page = await open("/");
  for (const f of ["/sitemap.xml", "/robots.txt", "/opengraph-image", `/work/${CASES[0]}/opengraph-image`, "/icon.svg"]) {
    const res = await page.request.get(BASE + f);
    check(`${f} served`, res.status() === 200, String(res.status()));
  }
  await page.context().close();
}

// 4. Metadata: unique title and canonical per route, JSON-LD present.
{
  const titles = new Set();
  let ok = true;
  for (const route of ROUTES) {
    const page = await open(route);
    const meta = await page.evaluate(() => ({
      title: document.title,
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href"),
      desc: document.querySelector('meta[name="description"]')?.getAttribute("content"),
      og: document.querySelector('meta[property="og:image"]')?.getAttribute("content"),
      ld: document.querySelector('script[type="application/ld+json"]')?.textContent,
    }));
    if (titles.has(meta.title) || !meta.canonical?.endsWith(route === "/" ? "" : route) || !meta.desc || !meta.og || !meta.ld) ok = false;
    titles.add(meta.title);
    await page.context().close();
  }
  check("unique title, canonical, description, og:image and JSON-LD on every route", ok);
}

// 5. Theme: the switch works, and the choice survives a reload with no flash of the other theme.
{
  const page = await open("/", { theme: "light" });
  // The button is named for where it leads, in both themes (the dialog's copy is not exposed while closed).
  const named = async (to) => (await page.getByRole("button", { name: `Switch to ${to} theme`, exact: true }).count()) === 1;
  const before = await named("dark");
  await page.click("header button");
  // The switch is drawn as a view transition, so the theme changes a frame after the click.
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark", null, { timeout: 2000 }).catch(() => {});
  check("theme switch is named for the theme it leads to", before && (await named("light")) && !(await named("dark")));
  const after = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.reload({ waitUntil: "domcontentloaded" });
  const onParse = await page.evaluate(() => document.documentElement.dataset.theme);
  check("theme switch and persistence across reload", after === "dark" && onParse === "dark", `${after}/${onParse}`);
  await page.context().close();
}

// 5b. The opening: the name is shown once (the signature), the header is the signature, "Get in touch" and the
// theme switch and nothing else, and the chapter index names every act.
{
  const page = await open("/");
  const info = await page.evaluate(() => {
    const shown = (e) => e.getClientRects().length && !e.closest(".sr-only");
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let names = 0;
    for (let n; (n = tw.nextNode()); ) if (n.textContent.includes("Syed Abdur Rahman") && n.parentElement.closest("header, #story") && shown(n.parentElement)) names++;
    return {
      names,
      h1: document.querySelector("h1").textContent,
      marks: [...document.querySelectorAll('nav[aria-label="Chapters"] a')].map((a) => a.textContent.trim()).join(","),
      current: document.querySelector('nav[aria-label="Chapters"] a[aria-current]')?.getAttribute("aria-label"),
      header: [...document.querySelectorAll("header a, header button")].map((e) => `${e.tagName}:${e.getAttribute("href") ?? ""}:${e.textContent.trim()}`),
      navs: document.querySelectorAll("header nav").length,
    };
  });
  const header = info.header.join("|");
  check(
    "opening: name shown once; header is the signature, Get in touch and the theme switch only; chapters named",
    info.names === 1 && info.h1.includes("Syed Abdur Rahman") && info.marks === "StoryI,PersonII,WorkIII,BeneathIV,NextV" && info.current === "Act I, The Opening" && info.navs === 0 && header === "A:#story:Syed Abdur Rahman|A:#contact:Get in touch|BUTTON::Switch to dark themeSwitch to light theme",
    JSON.stringify(info),
  );
  await page.context().close();
}

// 5b'. The chapter index: one link per act with a full accessible name, 44px-tall targets, inside the page
// margin and clear of the text at laptop widths (all names shown, as while it is in use), and the current act
// follows the reader: after following each link, that act is the one marked.
{
  const NAMES = ["Act I, The Opening", "Act II, The Person", "Act III, The Work", "Act IV, Beneath the Surface", "Act V, The Next Thing"];
  for (const [width, height] of [[1024, 768], [1280, 800], [1366, 650], [1440, 900]]) {
    const page = await open("/", { width, height });
    const index = page.getByRole("navigation", { name: "Chapters" });
    const named = [];
    for (const name of NAMES) named.push(await index.getByRole("link", { name, exact: true }).count());
    // Tabbed into, every name shows (hover does the same, but only where the pointer can hover).
    await index.getByRole("link", { name: NAMES[0], exact: true }).focus();
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => {
      const links = [...document.querySelectorAll('nav[aria-label="Chapters"] a')];
      const left = Math.min(...links.flatMap((a) => [a, ...a.querySelectorAll("span")]).map((e) => e.getBoundingClientRect().left));
      const shown = links.every((a) => +getComputedStyle(a.querySelector("span")).opacity === 1);
      // The rightmost text in the page, anywhere down it (the index is fixed, so all of it passes beneath).
      let text = 0;
      const tw = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
      for (let n; (n = tw.nextNode()); ) {
        if (!n.textContent.trim() || n.parentElement.closest(".sr-only, [aria-hidden=true]")) continue;
        const r = document.createRange();
        r.selectNodeContents(n);
        for (const q of r.getClientRects()) if (q.width) text = Math.max(text, q.right);
      }
      const margin = parseFloat(getComputedStyle(document.querySelector(".wrap")).paddingRight);
      return { edge: Math.round(innerWidth - margin), left: Math.round(left), text: Math.round(text), shown, heights: links.map((a) => Math.round(a.getBoundingClientRect().height)) };
    });
    const tracked = [];
    await page.mouse.move(width / 2, height / 2);
    for (const [i, name] of NAMES.entries()) {
      await index.getByRole("link", { name, exact: true }).click();
      await page.waitForTimeout(2500);
      const current = await page.evaluate(() => document.querySelector('nav[aria-label="Chapters"] a[aria-current="location"]')?.getAttribute("aria-label"));
      if (current !== NAMES[i]) tracked.push(`${NAMES[i]} -> ${current}`);
    }
    const ok = named.every((n) => n === 1) && m.shown && m.heights.every((h) => h >= 44) && m.left >= m.edge && m.left >= m.text && !tracked.length && !page.problems.length;
    check(`chapter index @${width}x${height}: named links, 44px targets, inside the margin and clear of the text, current follows each link`, ok, JSON.stringify({ named, ...m, tracked, problems: page.problems }));
    await page.context().close();
  }
  // Tablets: marks only at rest, inside the margin, 44px tall, and a mark still takes the reader to its act.
  for (const width of [640, 820]) {
    const page = await open("/", { width, height: 1000 });
    const rest = () =>
      page.evaluate(() => {
        const links = [...document.querySelectorAll('nav[aria-label="Chapters"] a')];
        return { edge: Math.round(innerWidth - parseFloat(getComputedStyle(document.querySelector(".wrap")).paddingRight)), left: Math.round(Math.min(...links.map((a) => a.getBoundingClientRect().left))), heights: links.map((a) => Math.round(a.getBoundingClientRect().height)) };
      });
    const m = await rest();
    await page.getByRole("link", { name: "Act III, The Work", exact: true }).click();
    await page.waitForTimeout(2500);
    await page.evaluate(() => document.activeElement.blur());
    const after = { ...(await rest()), current: await page.evaluate(() => document.querySelector('nav[aria-label="Chapters"] a[aria-current]')?.getAttribute("aria-label")) };
    check(`chapter index @${width}: marks inside the margin, 44px targets, a mark moves the page and the current act`, m.left >= m.edge && after.left >= after.edge && m.heights.every((h) => h >= 44) && after.current === "Act III, The Work", JSON.stringify({ m, after }));
    await page.context().close();
  }
}

// 5d. The written-name opening: plays on a full load of the home page, lands on the header's signature,
// can be skipped with any input, and stays away where it would be in the way.
{
  // The 3D scenes wait for the opening to end before they are set up (it would stall the pen). Where the
  // browser has WebGL, a canvas must follow; phones never get one.
  const scene = async (page) =>
    !(await page.evaluate(() => innerWidth >= 1024 && Boolean(document.createElement("canvas").getContext("webgl2")))) ||
    page.waitForSelector("canvas", { state: "attached", timeout: 4000 }).then(() => true, () => false);
  const state = (page) =>
    page.evaluate(() => ({
      // "intro-cascade" stays on <html> afterwards by design; these two are the opening itself.
      on: ["intro", "intro-out"].some((c) => document.documentElement.classList.contains(c)),
      cover: Boolean(document.querySelector("[data-intro] span")?.getClientRects().length),
      logo: getComputedStyle(document.querySelector("header a")).visibility,
    }));
  // The parts of the first screen that arrive after the name, and where each can be seen at this moment
  // (null while it is held back: transparent, or moved out of what clips it). Parts not laid out at this
  // size are left out. Runs in the page.
  const parts = () => {
    const cut = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) });
    const out = {};
    const add = (name, el, clip = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }) => {
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) return;
      let opacity = 1;
      for (let n = el; n; n = n.parentElement) opacity *= getComputedStyle(n).opacity;
      const r = cut(box, clip);
      out[name] = opacity > 0.02 && r.right - r.left > 0.5 && r.bottom - r.top > 0.5 ? r : null;
    };
    document.querySelectorAll("#story h1 > [aria-hidden] > span > span").forEach((el, i) => add(`line ${i + 1}`, el, el.parentElement.getBoundingClientRect()));
    add("foot", document.querySelector("#story h1 + div"));
    add("link", document.querySelector('header a[href$="#contact"]'));
    add("theme", document.querySelector("header button"));
    add("chapters", document.querySelector('nav[aria-label="Chapters"]'));
    add("bar", document.querySelector('button[aria-haspopup="dialog"]').parentElement);
    return out;
  };
  for (const [width, theme] of [[1440, "dark"], [390, "light"]]) {
    const page = await open("/", { width, theme, intro: true, wait: "domcontentloaded" });
    const start = await state(page);
    await page.evaluate(`window.__parts = ${parts}`);
    // Follow the name while it travels; keep the last place it was seen, and where the signature is.
    const land = await page.evaluate(
      () =>
        new Promise((done) => {
          const name = document.querySelector("[data-intro] span");
          const logo = document.querySelector("header a");
          // Where the first and last letter of each written word start, as a fraction of the name's box,
          // and the same for the signature's own letters. (A fraction, because the last frame seen is a
          // moment before the move ends.)
          const written = () => {
            const box = name.getBoundingClientRect();
            const m = svg.getScreenCTM();
            // Each letter is a path, put at its own start: translate(x baseline).
            const starts = outlines.map((p) => (new DOMPoint(parseFloat(p.getAttribute("transform").slice(10)), 0).matrixTransform(m).x - box.left) / box.width);
            let at = 0;
            return logo.textContent.split(" ").flatMap((w) => [starts[at], starts[(at += w.length) - 1]]);
          };
          const signed = () => {
            const box = logo.getBoundingClientRect();
            let at = 0;
            return logo.textContent.split(" ").flatMap((w) => {
              const starts = [at, at + w.length - 1].map((i) => {
                const r = document.createRange();
                r.setStart(logo.firstChild, i);
                r.setEnd(logo.firstChild, i + 1);
                return (r.getBoundingClientRect().left - box.left) / box.width;
              });
              at += w.length + 1;
              return starts;
            });
          };
          let last = null;
          let ink = null;
          let moved = false;
          let inked = 0;
          let leftAt = 0;
          let knotHeld = null;
          let ordered = true;
          let tipSeen = 0;
          let tipOff = 0;
          let tipGone = null;
          let unmasked = null;
          let cross = {};
          let covered = 1;
          let early = null;
          const under = new Set();
          const words = new Set();
          // The signature: its letters' outlines, the pieces of the pen's strokes in the order they are written, and the pen's tip.
          const svg = name.querySelector("svg");
          const outlines = [...svg.querySelectorAll(":scope > g > path")];
          const pieces = [...svg.querySelectorAll("[data-stroke] path")];
          const tip = svg.querySelector("[data-tip]");
          // "No line crosses the name": the least distance, in px, from the name's letters (points along the pen
          // strokes that write them, moved and scaled with the name) to the part of the line in Act I drawn so far.
          const letters = pieces.flatMap((p) => {
            const steps = Math.ceil(p.getTotalLength() / 12);
            return Array.from({ length: steps + 1 }, (_, i) => p.getPointAtLength((p.getTotalLength() * i) / steps)).map((q) => [q.x, q.y]);
          });
          const line = document.querySelector("#story path.thread");
          const lineAt = Array.from({ length: 1501 }, (_, i) => line.getPointAtLength((line.getTotalLength() * i) / 1500).matrixTransform(line.getScreenCTM()));
          let apart = Infinity;
          // How much of the line in Act I is still to be drawn: 1 is none of it, 0 is all of it.
          const knot = () => parseFloat(getComputedStyle(document.querySelector("#story path.thread")).strokeDashoffset);
          const t0 = performance.now();
          const tick = () => {
            if (performance.now() - t0 > 12000) return done({ moved, ms: 12000, dx: 99, dy: 99, dw: 99 }); // never hang the run
            const c = document.documentElement.classList;
            // How much of the name the pen has written: the pieces drawn to their ends. They come in order:
            // nothing of a piece shows until every piece before it is whole.
            const off = (p) => parseFloat(getComputedStyle(p).strokeDashoffset);
            const done_ = pieces.map((p) => (getComputedStyle(p).visibility !== "visible" ? 0 : off(p) < 0.5 ? 2 : 1));
            const begun = done_.findLastIndex((v) => v > 0);
            if (done_.slice(0, Math.max(0, begun)).some((v) => v < 2)) ordered = false;
            inked = Math.max(inked, done_.filter((v) => v === 2).length / pieces.length);
            // The pen's tip rides the end of the line it is drawing. `tipOff`: the furthest it is seen from
            // there, in the signature's units (2630 wide), while it is down.
            const tipStyle = getComputedStyle(tip);
            const lit = tipStyle.display === "none" ? 0 : +tipStyle.opacity;
            if (c.contains("intro") && lit > 0.99 && done_[begun] === 1) {
              const end = pieces[begun].getPointAtLength(pieces[begun].dataset.len - off(pieces[begun]));
              const [x, y] = tip.getAttribute("transform").slice(10).split(/[ )]/).map(Number);
              tipOff = Math.max(tipOff, Math.hypot(end.x - x, end.y - y));
              tipSeen++;
            }
            // While the name is being written the cover is opaque: the name and the pen's tip are all there is.
            if (c.contains("intro")) covered = Math.min(covered, +getComputedStyle(document.querySelector("[data-intro] > div")).opacity);
            words.add(document.querySelector("h1 em").textContent);
            if (c.contains("intro-out")) {
              // The page arrives behind the name: nothing at the hand-off, and never anything where the name
              // is (its box and its letters' own boxes, which the swashes reach into).
              const seen = Object.entries(window.__parts()).filter(([, r]) => r);
              early ??= seen.map(([k]) => k);
              // By now the pen is gone, and the name is the plain outlines: the mask is off.
              tipGone ??= lit === 0;
              unmasked ??= svg.hasAttribute("data-written") && getComputedStyle(outlines[0].parentElement).maskImage === "none";
              const m = svg.getScreenCTM();
              const drawnTo = Math.round((1 - knot()) * 1500);
              if (drawnTo > 0)
                for (const [x, y] of letters) {
                  const q = new DOMPoint(x, y).matrixTransform(m);
                  for (let i = 0; i <= drawnTo; i++) apart = Math.min(apart, Math.hypot(lineAt[i].x - q.x, lineAt[i].y - q.y));
                }
              for (const box of [name, ...outlines].map((el) => el.getBoundingClientRect()))
                for (const [k, r] of seen) if (Math.min(box.right, r.right) - Math.max(box.left, r.left) > 1 && Math.min(box.bottom, r.bottom) - Math.max(box.top, r.top) > 1) under.add(k);
              const [legHead, legTail] = document.querySelectorAll("#intro-leg path");
              if (!moved) {
                leftAt = Math.round(performance.now());
                knotHeld = knot();
                // The crossing, measured before the name sets off: from the end of the last letter's stroke
                // to the first point of the line in Act I, arriving there heading straight down.
                const at = (p, len) => p.getPointAtLength(len).matrixTransform(p.getScreenCTM());
                const pen = pieces.at(-1);
                const line = document.querySelector("[data-intro] > svg > path.thread");
                const still = document.querySelector("#story path.thread");
                const length = line.getTotalLength();
                const [a, b, s, e, near] = [at(pen, pen.getTotalLength()), at(still, 0), at(line, 0), at(line, length), at(line, length - 3)];
                const r = (n) => Math.round(n * 10) / 10;
                cross = { from: r(Math.hypot(s.x - a.x, s.y - a.y)), to: r(Math.hypot(e.x - b.x, e.y - b.y)), lean: r(Math.abs(e.x - near.x)), falls: e.y > near.y, length: Math.round(length), top: Math.round(Math.min(...Array.from({ length: 40 }, (_, i) => at(line, (length * i) / 39).y))) };
              }
              moved = true;
              cross.seen ||= off(legTail) - off(legHead) > 0.02;
              cross.gone = off(legTail) < 0.001;
              last = name.getBoundingClientRect().toJSON();
              ink = written();
            }
            if (!c.contains("intro") && !c.contains("intro-out")) {
              const to = logo.getBoundingClientRect();
              const edges = signed();
              // `glyphs`: how far, in px at the signature's size, the first and last letter of each written word are from the signature's own.
              const landed = { moved, ms: Math.round(performance.now() - t0), leftAt, inked, covered, key: [...words].join(), apart: Math.round(apart), ordered, tipSeen, tipOff: Math.round(tipOff * 10) / 10, tipGone, unmasked, cross, knotHeld, early, under: [...under], dx: last && Math.round(last.left - to.left), dy: last && Math.round(last.top - to.top), dw: last && Math.round(last.width - to.width), glyphs: ink && ink.map((x, i) => Math.round((x - edges[i]) * to.width * 10) / 10) };
              // The opening is over once the line is drawn. Only then may the 3D scenes be set up.
              const finish = () => done({ ...landed, knotDrawn: knot(), endAt: Math.round(performance.now()), late: Object.entries(window.__parts()).filter(([, r]) => !r).map(([k]) => k), parts: Object.keys(window.__parts()), revealing: c.contains("intro-reveal"), canvases: document.querySelectorAll("canvas").length });
              addEventListener("intro:end", finish, { once: true });
              return setTimeout(finish, 3000);
            }
            requestAnimationFrame(tick);
          };
          tick();
        }),
    );
    const end = await state(page);
    const before3D = land.canvases;
    const after3D = await scene(page);
    const names = await page.evaluate(() => {
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n = 0;
      for (let t; (t = tw.nextNode()); ) if (t.textContent.includes("Syed Abdur Rahman") && t.parentElement.getClientRects().length && !t.parentElement.closest(".sr-only") && t.parentElement.closest("header, #story, [data-intro]")) n++;
      return n;
    });
    // Safari starts a dash again part-way along a path of hundreds of straight segments (seen with 420), so a
    // line drawn in by its dash would appear in several places at once. Curves are dashed as one run.
    const straights = await page.evaluate(() => Math.max(...[...document.querySelectorAll("#story path.thread, [data-intro] path")].map((p) => (p.getAttribute("d")?.match(/L/g) ?? []).length)));
    const joined = land.cross && land.cross.from <= 1.5 && land.cross.to <= 1.5 && land.cross.lean <= 0.5 && land.cross.falls && land.cross.top >= 8 && land.cross.seen && land.cross.gone;
    const ok = land.inked === 1 && land.covered === 1 && land.key === "Figuring" && land.early?.length === 0 && land.under.length === 0 && land.apart >= 20 && land.late?.length === 0 && (width < 640 || ["link", "theme", "chapters"].every((k) => land.parts?.includes(k))) && land.revealing === false && straights < 120 && land.ordered && land.tipSeen > 5 && land.tipOff <= 1 && land.tipGone && land.unmasked && joined && land.leftAt > 3300 && land.knotHeld === 1 && land.knotDrawn < 0.02 && land.glyphs?.length === 6 && land.glyphs.every((v) => Math.abs(v) <= 1) && start.on && start.cover && start.logo === "hidden" && land.moved && Math.abs(land.dx) <= 3 && Math.abs(land.dy) <= 3 && Math.abs(land.dw) <= 4 && !end.on && !end.cover && end.logo === "visible" && names === 1 && before3D === 0 && after3D && !page.problems.length;
    check(`opening @${width} ${theme}: the pen writes the name piece by piece, in order, its tip on the end of the line, and is gone when the name is whole and its mask is off; then a thread crosses from the end of the last letter into the first point of the line in Act I (straight down, on screen), which waits for it and is then drawn; no part of that line is drawn within 20px of the name's letters; the cover is opaque until then, and the page arrives after it, never where the name still is, with the key word never scrambled; the name lands letter on letter on the signature and leaves one name; 3D is set up only afterwards`, ok, JSON.stringify({ start, land, end, straights, names, before3D, after3D, problems: page.problems }));
    await page.context().close();
  }
  {
    const page = await open("/", { intro: true, wait: "domcontentloaded" });
    await page.waitForFunction(() => document.documentElement.classList.contains("lenis") || document.readyState === "complete");
    await page.waitForTimeout(300); // the listeners arrive with the page's script
    const before = await state(page);
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(100);
    const after = await state(page);
    const after3D = await scene(page);
    check("opening can be skipped with a key, and 3D is then set up", before.on && !after.on && !after.cover && after.logo === "visible" && after3D, JSON.stringify({ before, after, after3D }));
    await page.context().close();
  }
  {
    // Skipped later, once the name has landed and the line is being drawn: the line is complete at once.
    const page = await open("/", { intro: true, wait: "domcontentloaded" });
    const knot = () => page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#story path.thread")).strokeDashoffset));
    await page.waitForFunction(() => document.documentElement.classList.contains("intro-reveal") && !document.documentElement.classList.contains("intro-out"), null, { timeout: 8000 });
    await page.waitForTimeout(100);
    const mid = await knot();
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(100);
    const after = await knot();
    // Everything that was still on its way is in place, and at rest.
    const late = await page.evaluate(`Object.entries((${parts})()).filter(([, r]) => !r).map(([k]) => k).concat(document.getAnimations().filter((a) => a.animationName && a.timeline === document.timeline && a.playState === "running" && a.effect.getComputedTiming().endTime !== Infinity).map((a) => a.animationName), [...document.documentElement.classList].filter((c) => c === "intro-reveal"))`);
    const after3D = await scene(page);
    check("opening skipped while the page is arriving: the line is whole and every part in place at once, and 3D is then set up", mid < 1 && mid > 0.3 && after < 0.001 && !late.length && after3D && !page.problems.length, JSON.stringify({ mid, after, late, after3D, problems: page.problems }));
    await page.context().close();
  }
  {
    // A window resized, or a phone turned, while it plays: what was measured for the hand-off no longer holds.
    const page = await open("/", { intro: true, wait: "domcontentloaded" });
    await page.waitForFunction(() => document.documentElement.classList.contains("lenis") || document.readyState === "complete");
    await page.waitForTimeout(300);
    const before = await state(page);
    await page.setViewportSize({ width: 1440, height: 700 });
    await page.waitForTimeout(100);
    const shorter = await state(page);
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.waitForTimeout(100);
    const narrower = await state(page);
    check("opening carries on when only the height changes, and ends when the width does", before.on && shorter.on && !narrower.on && !narrower.cover && narrower.logo === "visible", JSON.stringify({ before, shorter, narrower }));
    // Once per session: a reload at the top of the page does not play it again.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.reload({ waitUntil: "domcontentloaded" });
    const again = await state(page);
    check("opening plays once per session: not again on a reload", !again.on && !again.cover && again.logo === "visible", JSON.stringify(again));
    await page.context().close();
  }
  {
    const seen = [];
    for (const [path, opts] of [["/", { reduced: true }], ["/#work", {}], [`/work/${CASES[0]}`, {}]]) {
      const page = await open(path, { ...opts, intro: true, wait: "domcontentloaded" });
      const s = await state(page);
      if (s.on || s.cover || s.logo !== "visible") seen.push(path + JSON.stringify(s));
      await page.context().close();
    }
    check("no opening under reduced motion, on a link into the page, or on a case study", !seen.length, seen.join(" "));
  }
  {
    // Reloading part-way down: the browser restores the place, and the opening must not sit over it.
    const page = await open("/", { intro: true });
    await page.keyboard.press("ArrowDown");
    await page.evaluate(() => scrollTo(0, 3000));
    await page.waitForTimeout(1200);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    const s = { ...(await state(page)), y: await page.evaluate(() => Math.round(scrollY)) };
    check("no opening over a page reloaded part-way down", !s.on && !s.cover && s.logo === "visible" && s.y > 2000, JSON.stringify(s));
    await page.context().close();
  }
  {
    // Coming back to the home page from a case study is not a fresh arrival.
    const page = await open(`/work/${CASES[0]}`, { intro: true });
    await page.click("header a");
    await page.waitForURL((u) => u.pathname === "/");
    await page.waitForTimeout(300);
    const s = await state(page);
    check("no opening when returning to the home page from a case study", !s.on && !s.cover && s.logo === "visible", JSON.stringify(s));
    await page.context().close();
  }
}

// 5c. The header fits where it is tightest: the signature beside "Get in touch" and the switch.
{
  let ok = true;
  const seen = [];
  for (const width of [640, 667, 700, 768]) {
    const page = await open("/", { width });
    const right = await page.evaluate(() => Math.round(innerWidth - document.querySelector("header button").getBoundingClientRect().right));
    seen.push(`${width}:${right}`);
    if (right < 16) ok = false;
    await page.context().close();
  }
  check("header fits from 640 to 768px (theme button inside the page margin)", ok, seen.join(" "));
}

// 5e. Acts IV and V as one scroll-driven system. With 3D live (desktop, WebGL): one canvas in the story, the beats
// come in order, the state is a function of scroll alone (slow wheel, jump and reload agree), and text held on
// screen over the canvas can be clicked. Without it (phone, reduced motion): the 2D drawings, no canvas, one line.
{
  const STORY = "[data-3d]:has([data-beat])";
  const settle = async (page) => {
    let last = -1;
    for (let i = 0; i < 40; i++) {
      const y = await page.evaluate(() => scrollY);
      if (y === last) break;
      last = y;
      await page.waitForTimeout(150);
    }
  };
  const beatAt = async (page) => ({ y: await page.evaluate(() => Math.round(scrollY)), beat: await page.evaluate(() => document.querySelector("[data-beat-active]")?.dataset.beatActive ?? "") });
  const jump = async (page, y) => {
    await page.evaluate((y) => scrollTo(0, y), y);
    await settle(page);
    return beatAt(page);
  };
  const live = async (page) => {
    await page.waitForTimeout(1500);
    return page.waitForSelector(STORY, { timeout: 20000 }).then(() => page.waitForTimeout(600), () => null);
  };
  const flat = (page) =>
    page.evaluate(() => {
      const thread = [...document.querySelectorAll("#depth svg[data-thread], #contact svg[data-thread]")].filter((s) => !s.closest("[data-bend]"));
      return {
        canvas: document.querySelectorAll("#depth canvas, #contact canvas").length,
        live: Boolean(document.querySelector("[data-3d]:has([data-beat])")),
        drawings: [...document.querySelectorAll("[data-flat]")].filter((e) => e.getBoundingClientRect().height > 0).length,
        total: document.querySelectorAll("[data-flat]").length,
        // The gutter line is one piece: every chapter line in the story is drawn, none collapsed.
        broken: thread.filter((s) => s.getBoundingClientRect().height === 0 || getComputedStyle(s).visibility !== "visible").length,
        lines: thread.length,
      };
    });
  const desk = await open("/");
  const webgl = await desk.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl2")));
  if (!webgl) check("Acts IV and V: the system in 3D", true, "no WebGL in this browser: 2D fallback shown");
  else {
    await live(desk);
    const root = await desk.evaluate(() => {
      const s = document.querySelector("[data-3d]:has([data-beat])");
      return { live: Boolean(s), canvas: s?.querySelectorAll("canvas").length, names: [...document.querySelectorAll("[data-beat]")].map((e) => e.dataset.beat), flat: [...document.querySelectorAll("[data-flat]")].filter((e) => e.getBoundingClientRect().height > 0).length };
    });
    check("Acts IV and V: 3D is live, one canvas in the story, the 2D drawings step aside", root.live && root.canvas === 1 && root.flat === 0 && root.names.length > 8, JSON.stringify(root));

    // Slow wheel through the whole story, noting the beat at every step.
    const range = await desk.evaluate(() => {
      const s = document.querySelector("[data-3d]:has([data-beat])").getBoundingClientRect();
      return { from: Math.round(s.top + scrollY - innerHeight), to: Math.round(s.bottom + scrollY) };
    });
    await jump(desk, range.from);
    const seen = [];
    const samples = [];
    // Ten intervals, so at least eight samples land before the page ends.
    const every = Math.floor((range.to - range.from - 900) / 50 / 10);
    for (let i = 0, step = 0; (await desk.evaluate(() => scrollY + innerHeight)) < range.to - 4 && i < 600; i++) {
      await desk.mouse.wheel(0, 60);
      await desk.waitForTimeout(25);
      const b = (await beatAt(desk)).beat;
      if (b !== seen.at(-1)) seen.push(b);
      if (++step % every === 0) {
        await settle(desk);
        samples.push(await beatAt(desk));
      }
    }
    check("beats come in order as the page is scrolled", JSON.stringify(seen.filter(Boolean)) === JSON.stringify(root.names), JSON.stringify({ seen, names: root.names }));

    // The same places reached by a jump, and by a reload, give the same beat.
    const jumped = await open("/");
    await live(jumped);
    const diff = [];
    for (const s of samples) {
      const j = await jump(jumped, s.y);
      if (j.y !== s.y || j.beat !== s.beat) diff.push(`${s.y}: wheel ${s.beat}, jump ${j.beat}@${j.y}`);
    }
    check(`state is a function of scroll: wheel and jump agree at ${samples.length} places`, samples.length >= 8 && !diff.length, diff.join("; "));
    const reloads = [];
    for (const s of [samples[1], samples[Math.floor(samples.length / 2)], samples.at(-2)]) {
      await jumped.evaluate((y) => scrollTo(0, y), s.y);
      await settle(jumped);
      await jumped.waitForTimeout(300);
      await jumped.reload();
      await live(jumped);
      await settle(jumped);
      const r = await beatAt(jumped);
      if (r.beat !== s.beat) reloads.push(`${s.y}: ${s.beat}, after reload ${r.beat}@${r.y}`);
    }
    check("state is a function of scroll: a reload puts the story back at the same beat", !reloads.length, reloads.join("; "));
    await jumped.context().close();

    // Text held over the canvas takes clicks: each essay's "From" link, with its text held on screen.
    const hits = await desk.evaluate(() => {
      const sticky = parseFloat(getComputedStyle(document.querySelector("[data-beat^=essay] > [data-hold]")).top);
      return [...document.querySelectorAll("[data-beat^=essay]")].map((e) => ({ name: e.dataset.beat, y: Math.round(e.getBoundingClientRect().top + scrollY - sticky + 40) }));
    });
    const missed = [];
    for (const h of hits) {
      await jump(desk, h.y);
      const r = await desk.evaluate((name) => {
        const a = document.querySelector(`[data-beat="${name}"] a[href^="/work/"]`);
        const box = a.getClientRects()[0];
        const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return { onScreen: box.top > 0 && box.bottom < innerHeight, hit: top === a || a.contains(top) };
      }, h.name);
      if (!r.onScreen || !r.hit) missed.push(`${h.name} ${JSON.stringify(r)}`);
    }
    check("essay From links are clickable over the canvas while their text is held", hits.length === 3 && !missed.length, missed.join("; "));

    // The Contact link lands with the contact block on screen.
    await jump(desk, 0);
    await desk.click('header a[href="/#contact"], header a[href="#contact"]');
    await desk.waitForTimeout(2500);
    await settle(desk);
    const dl = await desk.evaluate(() => { const r = document.querySelector("#contact dl").getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight }; });
    check("Contact in the menu lands with the contact block on screen", dl.top >= 64 && dl.bottom <= dl.vh, JSON.stringify(dl));
  }
  await desk.context().close();

  for (const [label, opts] of [["phone", { width: 390 }], ["reduced motion", { reduced: true }]]) {
    const page = await open("/", opts);
    await page.waitForTimeout(2500);
    await scrollThrough(page);
    const f = await flat(page);
    check(`Acts IV and V without 3D (${label}): the drawings, no canvas, the gutter line in one piece`, f.canvas === 0 && !f.live && f.total >= 4 && f.drawings === f.total && f.broken === 0 && f.lines > 0, JSON.stringify(f));
    await page.context().close();
  }
}

// 5c. The last line: hidden until it is in view, then written by the pen, and the drawing is of the text under it.
for (const [path, width] of [["/", 390], [`/work/${CASES[0]}`, 1440]]) {
  const page = await open(path, { width });
  const before = await page.evaluate(() => document.querySelector("[data-closing] svg")?.hasAttribute("data-written"));
  await scrollThrough(page);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const written = await page.waitForFunction(() => document.querySelector("[data-closing] svg[data-written]"), null, { timeout: 4000 }).then(() => true, () => false);
  const same = await page.evaluate(() => { const l = document.querySelector("[data-closing]"); return l.querySelector("svg").getAttribute("aria-label") === l.textContent; });
  check(`${path} @${width}: the last line is written by the pen once it is in view, over its own text`, before === false && written && same && !page.problems.length, JSON.stringify({ before, written, same, problems: page.problems }));
  await page.context().close();
}

// 6. Reduced motion: no 3D, no smooth scrolling, no sticky opening, line and text fully visible.
{
  const page = await open("/", { reduced: true });
  await scrollThrough(page);
  const info = await page.evaluate(() => ({
    canvas: document.querySelectorAll("canvas").length,
    lenis: document.documentElement.classList.contains("lenis"),
    heroHeight: document.querySelector("#story").offsetHeight / innerHeight,
    clipped: [...document.querySelectorAll("[data-thread]")].filter((s) => getComputedStyle(s).clipPath !== "none").length,
    dim: [...document.querySelectorAll("[data-words] span, [data-reveal], #story a, #story h1 span, #story p")].filter((s) => +getComputedStyle(s).opacity < 1).length,
    unwritten: document.querySelectorAll("[data-closing] svg:not([data-written])").length,
  }));
  check("reduced motion gives a static page with everything visible", info.canvas === 0 && !info.lenis && info.heroHeight < 1.2 && info.clipped === 0 && info.dim === 0 && info.unwritten === 0, JSON.stringify(info));
  await page.context().close();
}

// 7. 3D: present on desktop (if this Chrome has WebGL), absent below 640px.
{
  const desk = await open("/");
  await desk.waitForTimeout(1500);
  const webgl = await desk.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl2")));
  const canvases = await desk.evaluate(() => document.querySelectorAll("canvas").length);
  check("3D scene mounts on desktop", webgl ? canvases >= 1 : true, webgl ? `${canvases} canvas` : "no WebGL in this browser: 2D fallback shown");
  const lenis = await desk.evaluate(() => document.documentElement.classList.contains("lenis"));
  check("smooth scrolling active on desktop", lenis);
  await desk.click('nav[aria-label="Chapters"] a[href="#work"]');
  await desk.waitForTimeout(2500);
  const top = await desk.evaluate(() => Math.round(document.querySelector("#work").getBoundingClientRect().top));
  const current = await desk.evaluate(() => document.querySelector('nav[aria-label="Chapters"] a[aria-current]')?.getAttribute("aria-label"));
  check("chapter link scrolls to its chapter and marks it current", Math.abs(top - 64) < 40 && current === "Act III, The Work", `top ${top}, current ${current}`);
  await desk.click('#work a[href^="/work/"]');
  await desk.waitForURL("**/work/**");
  await desk.waitForTimeout(900);
  await desk.click('header a:has-text("Get in touch")');
  await desk.waitForURL("**/#contact");
  await desk.waitForTimeout(2500);
  // With 3D the way to the contact is long (the rebuild), so the jump lands on the contact block, not the section's top.
  const contact = await desk.evaluate(() => { const r = document.querySelector("#contact dl").getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight }; });
  check("contact is one action away from a case study", contact.top >= 64 && contact.bottom <= contact.vh, JSON.stringify(contact));
  await desk.context().close();
  const phone = await open("/", { width: 390 });
  await scrollThrough(phone);
  const three = await phone.evaluate(() => ({
    canvas: document.querySelectorAll("canvas").length,
    scripts: performance.getEntriesByType("resource").filter((r) => r.initiatorType === "script").length,
  }));
  check("no 3D on phones (2D versions only)", three.canvas === 0, JSON.stringify(three));
  await phone.context().close();
}

// 8. Keyboard: skip link is first, moves focus to the content; focus ring is the designed one.
{
  const page = await open("/");
  await page.keyboard.press(TAB);
  const first = await page.evaluate(() => document.activeElement.textContent.trim());
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  const hash = await page.evaluate(() => location.hash);
  await page.keyboard.press(TAB);
  const next = await page.evaluate(() => {
    const el = document.activeElement;
    const s = getComputedStyle(el);
    return { inMain: Boolean(el.closest("main")) || el.closest("header") !== null, outline: s.outlineStyle, width: s.outlineWidth };
  });
  check("skip link, then a visible custom focus ring", first === "Skip to content" && hash === "#main" && next.outline === "solid", JSON.stringify({ first, hash, ...next }));
  await page.context().close();
}

// 9. Mobile navigation: sheet opens with focus inside, lists the five acts with their numerals, targets are
// large, Escape closes it and gives focus back, a chapter link closes it and moves the page; "Get in touch" in the bar.
{
  const page = await open("/", { width: 390 });
  const bar = await page.evaluate(() => document.querySelector('button[aria-haspopup="dialog"]').parentElement.querySelector("a")?.textContent.trim());
  // Opened from the keyboard: Safari does not focus a button that is clicked, so there would be nothing to return to.
  await page.focus('button[aria-haspopup="dialog"]');
  await page.keyboard.press("Enter");
  await page.waitForTimeout(600);
  const opened = await page.evaluate(() => ({ focus: Boolean(document.activeElement.closest("dialog")), label: document.querySelector("dialog").getAttribute("aria-label") }));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  const escaped = await page.evaluate(() => ({ open: document.querySelector("dialog").open, back: document.activeElement.getAttribute("aria-haspopup") }));
  await page.click('button[aria-haspopup="dialog"]');
  await page.waitForTimeout(600);
  const sheet = await page.evaluate(() => {
    const d = document.querySelector("dialog");
    return { open: d.open, acts: [...d.querySelectorAll("ol a")].map((a) => a.textContent.trim()).join("|"), minTarget: Math.min(...[...d.querySelectorAll("a, button")].map((e) => e.getBoundingClientRect().height)) };
  });
  const keyboard = bar === "Get in touch" && opened.focus && opened.label === "Chapters" && !escaped.open && escaped.back === "dialog" && sheet.acts === "IThe Opening|IIThe Person|IIIThe Work|IVBeneath the Surface|VThe Next Thing";
  check("mobile sheet: Get in touch in the bar; the sheet takes focus, lists the five acts numbered, Escape closes it", keyboard, JSON.stringify({ bar, opened, escaped, acts: sheet.acts }));
  await page.click('dialog a[href="#work"]');
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => ({ open: document.querySelector("dialog").open, top: Math.round(document.querySelector("#work").getBoundingClientRect().top) }));
  const contact = await page.evaluate(() => {
    const a = [...document.querySelectorAll('a[href="#contact"]')].find((e) => e.getBoundingClientRect().height > 0 && getComputedStyle(e).position !== "static" || e.offsetParent);
    return Boolean(a);
  });
  check("mobile sheet: opens, 44px targets, navigates and closes", sheet.open && sheet.minTarget >= 44 && !after.open && Math.abs(after.top) < 120 && contact, JSON.stringify({ ...sheet, ...after }));
  await page.context().close();
}

// 10. Back navigation keeps the reader's place.
{
  const page = await open("/");
  // Bring the link into view first: clicking would scroll to it anyway, and "before" must be where the reader was.
  await page.locator(`#work a[href="/work/${CASES[1]}"]`).scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  const before = await page.evaluate(() => scrollY);
  await page.click(`#work a[href="/work/${CASES[1]}"]`);
  await page.waitForURL(`**/work/${CASES[1]}`);
  await page.waitForTimeout(500);
  const top = await page.evaluate(() => scrollY);
  await page.goBack();
  await page.waitForTimeout(1500);
  const after = await page.evaluate(() => scrollY);
  check("case study opens at the top; back returns to the same place", top < 50 && Math.abs(after - before) < 80, `${before} -> ${top} -> ${after}`);
  await page.context().close();
}

// 10b. A link clicked while the page is still gliding opens the next page at its top, and stays there.
{
  const page = await open(`/work/${CASES[0]}`);
  await page.waitForTimeout(1200);
  await page.mouse.move(700, 450);
  const link = page.locator('main a[href^="/work/"]').last();
  await link.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, -120);
  await page.waitForTimeout(60);
  const from = await page.evaluate(() => Math.round(scrollY));
  const href = await link.getAttribute("href");
  await link.click({ noWaitAfter: true });
  await page.waitForURL(`**${href}`);
  const trace = [];
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(150);
    trace.push(await page.evaluate(() => Math.round(scrollY)));
  }
  check("a link clicked mid-scroll opens the next case study at the top", from > 500 && Math.max(...trace) < 50, `from ${from}: ${trace.join(" ")}`);
  await page.context().close();
}

// 11. Interactions in the case studies.
{
  let page = await open(`/work/${CASES[1]}`);
  for (let i = 0; i < 4; i++) await page.click('button:has-text("Next")');
  const stage = await page.textContent("figure h3");
  await page.click('button:has-text("Someone not enrolled")');
  const result = await page.textContent('p[aria-live="polite"]:has-text("API")').catch(() => "");
  check("pipeline steps to the API fallback; unknown face is not matched", stage === "API fallback" && result.includes("cannot decide"), stage);
  await page.context().close();

  page = await open(`/work/${CASES[2]}`);
  await page.fill("#chat-input", "Hello");
  await page.keyboard.press("Enter");
  const pending = await page.locator('[data-status="pending"]').count();
  await page.waitForSelector('[data-status="sent"]', { timeout: 4000 });
  await page.waitForTimeout(2200);
  const replies = await page.locator('[data-from="them"]').count();
  check("chat: message shows as pending at once, then settles, then a reply arrives", pending === 1 && replies >= 2, `pending ${pending}, replies ${replies}`);
  await page.context().close();

  page = await open(`/work/${CASES[3]}`);
  await page.click('button:has-text("Capture")');
  await page.waitForSelector('text="1 of 5 uploaded. Next: driver side."', { timeout: 5000 }).catch(() => {});
  const status = await page.textContent('figure p[aria-live="polite"]');
  check("inspection: capture uploads and advances to the next step", status.startsWith("1 of 5"), status);
  await page.context().close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} of ${results.length} checks passed.`);
process.exit(failed.length ? 1 : 0);
