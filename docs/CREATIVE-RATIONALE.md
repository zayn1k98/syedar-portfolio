# Creative rationale

## The idea

The site is about one habit: taking something tangled and working it out. So the site does that, once, in front of the reader. A single line starts as a knot on the first screen and ends as a straight, resolved stroke on the last.

A reader who gives it ten seconds sees a name, a role, a place and a line coming undone. A reader who gives it ten minutes follows that line through four problems.

The headline is "The Art of Figuring Things Out.", Syed's original line. In iteration 3 they asked for the best tagline for this place, similar to the original. The original is the answer, word for word, for a reason that is on the page: the last act is headed "The next thing to figure out." and the footer's last line is "Still figuring it out." Both are Syed's, and both answer the first screen. A new line would have broken that. So the wording was left alone and the work went into how it is set.

It is set in three lines: "The Art of", "Figuring", "Things Out." Each line rises out of its own edge, one after the other. "Figuring" is the one word in italic and in the accent colour. (In iteration 3 it also arrived scrambled and sorted itself out; that was removed when the opening became one thread, so that nothing competes with it.) Screen readers get the plain sentence. It is also the tab title and the text of the share image, so the card matches the page it opens.

### The opening

On a full load of the home page, a pen writes the name across the centre of the screen in the signature's script. The finished name rests for a moment, then travels to the top-left corner and becomes the header's signature while the page appears behind it. This is the Unfolding Line's idea applied to the name: something being written, then put where it belongs. It takes about five and a half seconds, of which the writing is 3.2, plays once per session, and any key, click, tap or scroll ends it.

**The pen.** The brief for this version was a fountain pen writing a signature: understated, and not a typewriter effect, a fade or a wipe. Four things carry that.

- **What appears is the typeface itself.** The letters on screen are Pinyon Script's own outlines, read out of the font file and placed where the browser places them, so the written name has the proportions and the thick and thin of the type and is the same signature the header then shows. Nothing is redrawn or approximated.
- **It appears along the path a pen takes.** Down the middle of every letter runs a single line, and the pen follows it: in along the swash of the S, round its loop and down the shaded stroke; out of the tail of the y and on through the e; up to the top of a d's stem without pressure, then down it. That route was set down by hand, stroke by stroke, in the order and direction of writing: eleven strokes for the three words. Letters that join are one stroke ("dur", "ahm", "an"), so the pen does not stop between them. The ink is uncovered only where the pen has been, as wide as the letter is at that point, so a hairline arrives as a hairline and a stem swells as the pen comes down it.
- **It moves at a hand's speed.** A hand slows into a tight turn and runs on a straight, and the pen does the same (its speed follows the curve of the line), easing away from where a stroke starts, stops or doubles back. Between strokes it lifts for a moment and crosses to the next, and for longer between words.
- **The tip.** A small dot in the accent colour sits on the end of the line while it writes, dims while the pen is in the air, and is gone once the name is whole. It waits over the first stroke before the writing starts, so the screen is not empty while the page's script arrives on a slow connection.

**The thread.** When the name is whole, the Unfolding Line takes over (Syed kept this from the version before). It leaves the last letter, crosses the screen over the top and drops straight down into the first point of the line in Act I, which is then drawn from there. So the line the page is about starts at the end of the name. Until that hand-off the name is all there is on screen. The name leaves for the corner at once and settles there slowly, so that it is out of the line's way before the thread arrives (on a phone its way up runs through the place where the line starts). The page then arrives behind it, in reading order: the headline rises as the thread reaches the line, the sentence follows, and the header's links appear as the name comes to rest among them. In the light theme the thread is black with a blue dot, because the line it becomes is black there. The thin thread that used to run ahead of the ink inside the name is gone: the pen writes, and the thread begins where the pen stops.

What it is not: Syed's own handwriting, or a calligrapher's stroke order. The route was worked out from the letterforms. And where two strokes cross, the first one to pass uncovers a sliver of the second's ink before the pen gets to it (under 3% of the ink, measured; it reads as the strokes touching).

**The last line.** The page ends in the same hand. Its last line, "Still figuring it out.", is set in the signature's script, and when it is all in view the same pen writes it, once, in a second and a half; each case study ends on it too. Its route was set down the same way, thirteen strokes: each word in one, then its dots and bars. The words stay in the page under the writing, so they are read aloud and shown without script, and the line is simply there with reduced motion.

It is a layer over a page that is already there, not a loading screen: the first screen is painted underneath from the first frame, so nothing waits on it. It does not play on case studies, on links into the middle of the page, when coming back to the home page from a case study, or with reduced motion.

### The first screen

Each fact is on the first screen once. The name is the signature in the header and nowhere else in view (it is still in the page heading for screen readers and search engines). Nothing sits above the headline. The role, the stack and the city are one quiet line under the sentence, in the body face and the same column, so the eye goes headline, sentence, facts, and the line stays in the background. The sentence is set smaller and quieter than before so it does not compete with the headline.

There is no scroll cue. The line beside the headline already runs off the bottom of the screen, and that is what says the page goes on.

The five marks on the right edge are the chapter index. Each has a short name (Story, Person, Work, Beneath, Next). The current chapter's name is always shown; pointing at the index, or tabbing into it, shows all five. The names sit above their marks and are set small enough to stay inside the page margin, so the current name never covers content. There is no "Journey": the career timeline was left out (see the end of this document).

## The Unfolding Line

The line is the only decorative element, and it does a job in every act:

| Act | What the line does |
|---|---|
| I. The Opening | A knot in three dimensions. Scrolling untangles it. |
| II. The Person | It sweeps to the margin and runs beside the text. |
| III. The Work | It becomes a trunk, with a branch to each case study. |
| IV. Beneath the Surface | It becomes one request, finding its way down through the system. |
| V. The Next Thing | It opens across the page and comes to rest. |

Its tip stays at one height in the window, so the line appears to be drawn by reading. The same thread runs down the margin of every case study. A small nib, the accent dot the opening's pen has, rides the end being drawn, so the pen stays with the reader all the way down; at the end of the page it rests where the line does. The drawing is a scroll-driven animation in the browser itself, so no script runs on a scroll frame (browsers without it draw the line from script, without the nib).

## Two themes

Light is paper: warm ivory, charcoal ink, cobalt, a faint grain, the line in ink. Dark is not the light theme inverted. It is an instrument at night, where the line itself is electric blue and the brightest thing on the page.

Switching spreads the new theme out from the switch, like ink taking to paper (420 ms); with reduced motion it changes at once.

| | Background | Ink | Secondary | Accent | The line |
|---|---|---|---|---|---|
| Light | `#F4F0E7` | `#1C1B19` | `#5F5B53` | `#2242C7` | `#1C1B19` |
| Dark | `#0C0D10` | `#ECEAE5` | `#9EA2A9` | `#7AA2FF` | `#7AA2FF` |

## Type

The name in the header is a signature, set in Pinyon Script: an English roundhand in the manner of Edwardian Script, which Syed asked for. Edwardian Script ITC itself is a commercial typeface and cannot be served as a web font without a licence; Pinyon Script is open-licensed (SIL OFL) and was the closest and most legible of seven candidates rendered at header size. It is a fourth typeface, used for those three words only, and it is set large for a header (28 to 42 px) because it is now the only place the name is shown. It writes itself in once, left to right. Instrument Serif for headings, because the site is a story. Geist for reading. Geist Mono for labels and for anything marked as a fact, a draft or a placeholder: if it is in mono, it is metadata.

## Four case studies, four shapes

Each answers the same eight questions, and is laid out around what makes it different. Student Experience is about scale, so it opens with 61,000 dots. Driver Identity Verification is about a decision, so it has a pipeline to step through and a cloud of points where "the same person" means "close together". Alumni Connect is about a feeling of speed, so it has a chat you can type into. Remote Vehicle Inspection is about a sequence, so it walks through one. Each is labelled as an illustration, never as a screenshot.

## Motion and 3D

Motion is used where it explains something. All of it runs on one set of tokens: 180 ms for small responses, 420 ms for transitions, 900 ms for reveals; an ease-out curve (`0.22, 1, 0.36, 1`) for things arriving and an ease-in-out (`0.65, 0, 0.35, 1`) for things changing state; 70 ms between staggered items. Nothing is hidden behind motion: with it reduced, or JavaScript off, the whole page is there from the start.

Text does not fade or rise into place; it is simply there. Only drawings arrive, and they arrive the way the line does: when the line's pen tip (68% down the screen, the same point that draws the line and its branches) reaches a drawing, each of its strokes is drawn along its own length, one after another, and its labels and dashed lines come in under them. The dots that travel the drawings pause while a drawing is off screen.

Opening a case study from the work list, its title moves from the row into the top of the page rather than being replaced, and "Back to all work" moves it back. (The browser's own Back and Forward buttons do not animate: the router keeps those instant so the reader's place is restored exactly.)

There are exactly three 3D moments (the knot, the point cloud, the system model), each showing something a flat drawing shows less well. Each has a 2D version that paints first, and is all a phone ever loads. With a mouse or trackpad, the knot turns a little towards the pointer and tilts a few degrees towards its height, less as it straightens; the easing follows elapsed time, not frames, so it moves the same at 60 and 120 Hz.

### Beneath the Surface

The first version of this act drew five flat slabs, which showed that a system has layers and nothing else. The new one shows what the layers are for. Twenty-four parts sit on five planes (interface, state, services, backend, storage) and forty-one links run between them, each part depending on the two nearest below it. Small signals travel the busiest links all the time. One heavier line, in the line's own colour, is a single request picking its way from the top plane to the bottom and back. Choosing a layer in the list lights up that plane and everything it touches.

The point it makes is the one the act's text makes: what a person sees is one plane out of five, and the interesting work is in the crossings. The picture is a general shape for a client and the services behind it. It is labelled as an illustration and is not the architecture of any product. The 2D and 3D versions are drawn from the same list of parts and links, so they cannot disagree.

The three small diagrams under it were redrawn in the same language (a ring is a part, a thin line a dependency, the heavy line the request, a dot travelling it): the work staying on the phone with a broken link to the server; a message shown at once and confirmed later; three neighbours exchanging intent and state, with the last one replaceable. Each moves one dot, and is complete without it.

## Honesty as part of the design

Nothing was to be invented. Unverified figures carry a "To confirm" mark, passages not yet in Syed's words carry "Draft", missing assets are labelled placeholders, and sketches are labelled illustrations. The marks use the system's own type and accent, so they look intended, and they come off one at a time as each item is confirmed.

## Left out on purpose

The career timeline and all employer names, at Syed's request. A timeline with no employers or dates would be decoration, so the act was removed rather than faked, and the site runs as five acts. Sound, cursor effects and loading sequences were left out because none helps a reader understand the work.
