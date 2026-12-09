import { ViewTransition } from "react";
import Link from "next/link";
import { GUTTER_X } from "@/config";
import { work } from "@/content/acts";
import { caseIndex, caseStudies } from "@/content/case-studies";
import { Chapter } from "@/components/Chapter";
import { Reveal } from "@/components/Reveal";
import { ActLabel } from "./ActLabel";
import styles from "./acts.module.css";

export function ActThree() {
  return (
    <Chapter id="work" act line={`M${GUTTER_X} 0V100`} className={styles.act}>
      <div className="wrap">
        <ActLabel id="work" />
        <div className={`grid ${styles.intro}`}>
          <h2 id="work-title" className={`h2 ${styles.heading}`}>
            {work.heading}
          </h2>
          <p className={`lede ${styles.lede}`}>{work.intro}</p>
        </div>

        {/* The line branches: one path out of the gutter for each case study. */}
        <ol className={styles.index}>
          {caseStudies.map((c) => {
            const fact = work.facts[c.slug];
            return (
              <li key={c.slug}>
                <Reveal draw as="span" className={styles.branch} />
                <Link href={`/work/${c.slug}`} prefetch className={styles.row}>
                  <span className={`meta ${styles.rowNum}`}>{caseIndex(c.slug)}</span>
                  {/* The same title opens the case study: it moves there rather than being replaced (see CaseHero). */}
                  <ViewTransition name={`title-${c.slug}`} share="morph" default="none">
                    <span className={styles.rowTitle}>
                      <span>{c.title}</span>
                    </span>
                  </ViewTransition>
                  <span className={styles.rowHook}>{c.hook}</span>
                  <span className={`meta ${styles.rowFact}`}>
                    {fact.text}
                    {fact.verify && <span className={styles.toConfirm}> · to confirm</span>}
                  </span>
                  <span className={styles.rowArrow} aria-hidden>
                    →
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </Chapter>
  );
}
