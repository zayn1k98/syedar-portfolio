# Placeholders: what Syed needs to supply

Everything below is marked on the site ("Placeholder", "Draft" or "To confirm") so nothing unverified reads as fact. The site should not be published until section 1 is done.

## 1. Must be done before publishing

| What | Now | Where to change it |
|---|---|---|
| Site address | `http://localhost:3000` | Set the `NEXT_PUBLIC_SITE_URL` environment variable. It drives canonical URLs, the sitemap, `robots.txt` and share images. |
| Email | "To be added by Syed" | `src/content/site.ts`, `contact.email` |
| LinkedIn | Placeholder | `src/content/site.ts`, `contact.linkedin` (full URL) |
| GitHub | Placeholder | `src/content/site.ts`, `contact.github` (full URL) |
| Résumé | Placeholder, in the footer since iteration 3 (it is no longer part of the contact block) | Put the PDF in `public/`, set `contact.resume` to its path |
| 61,000 monthly users | Shown, marked "To confirm" | `src/content/claims.ts`, `monthlyUsers`. Confirm the figure, the period, and that it may be published. |
| Alumni Connect: "about eight seconds" faster | Shown, marked "To confirm" | `claims.ts`, `loadImprovement`. Needs the before and after figures, which screen, and how it was measured. |
| Vehicle Inspection: "about 20%" lower upload latency | Shown, marked "To confirm" | `claims.ts`, `uploadImprovement`. Needs the baseline and how it was measured. |
| Permission to describe each project | Not attributed to any employer or client | Confirm each case study can be published as written, with or without a name. |

Until the contact details are filled in, the site has no working way to reach Syed. The contact section says so plainly.

## 2. Written as drafts, to be replaced with Syed's own words

No personal writing was supplied, so these were composed from the facts in the brief only. They contain no invented events, people, dates or numbers.

| Passage | Where |
|---|---|
| Act II, "Most problems arrive as a tangle." (three paragraphs, first person) | `src/content/acts.ts`, `person` |
| Act IV, three short essays: assuming the network will fail, showing a result before it is confirmed, keeping layers separate | `src/content/acts.ts`, `depth.essays` (flag: `essaysDraft`) |
| "Lessons" section of all four case studies | each file in `src/content/case-studies/` |
| "Decisions" section of Student Experience | `student-experience.ts` |
| Act IV's illustration note: "Each dot is a part and each line is something it depends on. The heavy line is one request finding its way down…" | `src/content/acts.ts`, `depth.diagramNote` (needs new wording, below) |

That note still describes the old dots-and-lines drawing. Act IV is now one 3D system that is taken apart and put back together (see `docs/CREATIVE-RATIONALE.md`), so the note needs new wording from Syed. It keeps its "Illustration" mark.

Delete the `draft: true` (or `essaysDraft: true`) flag beside a passage once it is rewritten and the mark disappears.

### Every first-person sentence on the site

| Passage | Marked "Draft" on the page? | Basis |
|---|---|---|
| Act I, the headline: "The Art of Figuring Things Out." (`tagline` in `site.ts`, set in three lines in `src/components/acts/ActOne.tsx`) | No | **Syed's original line.** In iteration 3 they asked for the best line for this place, "similar to the original". The original was kept word for word, and the work went into how it is set. No new wording was written. "Curious by habit. Careful by craft." (iteration 2) is no longer on the site. |
| Act I, under the headline: "I build mobile and web products. This is a record of how I work things out." (`src/components/acts/ActOne.tsx`) | **No.** A mark on the first screen would compete with the headline. | "Mobile and web products" is from the brief. The sentence itself was written for the site, not by Syed. |
| Act II, three paragraphs (`person` in `acts.ts`) | Yes | Written from the brief. |
| Act V: the heading, both sentences, "Happy to talk across time zones." and the footer's "Still figuring it out." (`closing` in `acts.ts`) | No | **Supplied by Syed** in iteration 3, word for word. "Based in Bangalore, India." is built from `location` in `site.ts`. The job-search wording (countries, remote work, sponsorship) is no longer shown anywhere on the site. |
| "What I took from it" sections, all four case studies | Yes | Written from the project facts. |
| The chat sketch's messages in Alumni Connect ("Send me something…") | Marked "Illustration" | The voice of the demo, not of Syed. |

The three Act IV essays are not in the first person, and are marked "Draft". Since iteration 1 they are written as general engineering principles (assume the network will fail; show the result, then confirm it; keep each part ignorant of the rest), each linked to the case study it comes from. They are still my wording. Two or three lines from Syed on how they actually approach a system would let this section sound like them.

"In brief" in Act II is not in the first person and was rewritten in iteration 3 to drop the jargon. It now reads: "A software engineer in Bangalore who builds apps for phones and the web. So far: a learning app for students, a face check that works without a signal, a place for alumni to talk in real time and a way to inspect a vehicle from a distance." **The four project descriptions are my plain-language wording** of the four case studies, each linked to its page; they add no fact that is not on those pages, but Syed should check that each is a fair description ("a learning app" is the original copy's own description of the student product; what it does for a student is still listed to confirm in section 4). The tools are still listed, unchanged, behind "The toolkit, for those who want it". "Open to roles in…" was removed from this block to match the new Act V.

## 3. Missing assets

| Asset | Now | Where |
|---|---|---|
| Portrait | **Supplied by Syed in iteration 3** and in place (Act II). The file was converted from PNG to JPEG and is cropped to 4:5 by the layout; nothing else was done to it. | `src/assets/portrait.jpg`. Its alt text is "Portrait of Syed Abdur Rahman". |
| Product screenshots or recordings | None used. Each case study has a labelled illustration instead. | Add to the layouts in `src/components/case/` if cleared for publication. |
| Logo and favicon | The logo is the name set in Pinyon Script, an open-licensed typeface in the style of Edwardian Script (`src/app/layout.tsx`, `src/components/Nav.module.css`). It is type, not Syed's handwriting, and should not be used as a legal signature. The favicon is the signature's own capital S, thickened to stay legible at 16 px (`src/app/icon.svg`). | If Syed owns a licence for Edwardian Script ITC, or has a mark of their own, swap the font in `layout.tsx` or replace the icon. |

## 4. Details to confirm in each case study

Each of these is shown on its page as a "To confirm" note under the section it belongs to.

**Student Experience**
- What the app does for a student, and Syed's role and time on it.
- The real constraints: devices, connectivity, release cadence, team size.
- The decisions Syed actually made, and why.
- The real architecture. The diagram shown is a general shape.
- Syed's contributions: features built, areas owned, problems fixed. The page lists none until Syed supplies them.
- Any measured change Syed's work produced.

**Driver Identity Verification**
- Where the check sits in the product: start of shift, per trip or on demand.
- The product, the team and Syed's role.
- Target devices, model size limits, time allowed for one verification.
- Which representation model, the distance measure and threshold, how reference faces are enrolled and stored.
- How frames are sampled and what triggers the API fallback.
- Measured results: on-device match rate, time per verification, share of checks that needed the API.
- That the app used BlazeFace's standard output (six landmarks).

**Alumni Connect**
- What the product is, who it serves and Syed's role.
- Product and team context.
- Which screen was slow, on what devices and network, and the load time before the work.
- Which OAuth providers, and the real-time transport.

**Remote Vehicle Inspection**
- Who carries out the inspection and what it is used for.
- The product, the team and Syed's role.
- Typical number and size of files, and the network conditions.
- How files reach S3, and any compression or transcoding step.

## 5. Left out on purpose

| Item | Why | To add it |
|---|---|---|
| Employers, job titles, dates and the career timeline | Syed asked to skip the employment section for now. | README, "The career timeline". |
| Employer and client names on case studies | Not cleared for publication. | Add an attribution line to each case-study file once cleared. |
| infinipoint.ai website and dashboard, NestJS kanban APIs, open-source Flutter package fixes | Each is marked [VERIFY] in the brief. | Add to the "Related work" block once confirmed, with links. |
| Quotes, endorsements, awards | None supplied. | Not applicable until supplied. |
