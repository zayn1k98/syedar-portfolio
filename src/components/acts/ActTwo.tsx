import Image from "next/image";
import Link from "next/link";
import portrait from "@/assets/portrait.jpg";
import { GUTTER_X, LINE_X } from "@/config";
import { person } from "@/content/acts";
import { site } from "@/content/site";
import { Chapter } from "@/components/Chapter";
import { Proof } from "@/components/Proof";
import { Reveal } from "@/components/Reveal";
import { Words } from "@/components/Words";
import { ActLabel } from "./ActLabel";
import styles from "./acts.module.css";

// The line leaves Act I as a straight drop, then becomes a path: it crosses the page
// and settles in the left gutter, where the reader follows it for the rest of the story.
const sweep = (x: number) => `M${x} 0C${x} 62 ${GUTTER_X} 38 ${GUTTER_X} 100`;
const gutter = `M${GUTTER_X} 0V100`;

const list = new Intl.ListFormat("en-GB", { type: "conjunction" });

export function ActTwo() {
  return (
    <section id="about" data-act="about" aria-labelledby="about-title">
      <Chapter as="div" line={sweep(LINE_X.desktop)} lineMobile={sweep(LINE_X.mobile)} className={styles.bridge}>
        <div className="wrap">
          <ActLabel id="about" />
        </div>
      </Chapter>

      <Chapter as="div" line={gutter} className={styles.act}>
        <div className={`wrap grid ${styles.person}`}>
          <h2 id="about-title" className={`h2 ${styles.heading}`}>
            {person.heading}
          </h2>

          <div className={styles.passage}>
            {person.paragraphs.map((p) => (
              <Words key={p} text={p} className={styles.statement} />
            ))}
            {person.draft && (
              <Proof kind="draft">
                This passage was written from the facts in the brief. It stands in for Syed&rsquo;s own words.
              </Proof>
            )}
          </div>

          <Reveal as="figure" className={styles.portrait}>
            {/* Below the first screen, so it loads lazily; the blurred preview holds its place. */}
            <Image
              src={portrait}
              alt={`Portrait of ${site.name}`}
              placeholder="blur"
              sizes="(min-width: 640px) 25vw, 75vw"
              className={styles.photo}
            />
          </Reveal>

          <div className={styles.brief}>
            <Reveal>
              <h3 className="head">In brief</h3>
            </Reveal>
            <Reveal as="p" i={1} className={styles.briefText}>
              {person.brief.lead.map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))} {person.brief.workLead}{" "}
              {person.brief.work.map((w, i, all) => (
                <span key={w.slug}>
                  <Link href={`/work/${w.slug}`} className={styles.briefLink}>
                    {w.text}
                  </Link>
                  {i < all.length - 2 ? ", " : i === all.length - 2 ? " and " : "."}
                </span>
              ))}
            </Reveal>
            {/* The stack is one click away, not in the way. Every item is read from src/content/site.ts. */}
            <Reveal i={2}>
              <details className={styles.toolkit}>
                <summary className="small">{person.brief.toolkitLabel}</summary>
                <p>
                  Mostly {list.format(site.stack.primary)}. Also {list.format(site.stack.also)}. Ways of working:{" "}
                  {site.stack.practice.join("; ")}. Currently learning {list.format(site.stack.learning)}.
                </p>
              </details>
            </Reveal>
          </div>
        </div>
      </Chapter>
    </section>
  );
}
