import Link from "next/link";
import { GUTTER_X } from "@/config";
import { depth } from "@/content/acts";
import { caseStudies } from "@/content/case-studies";
import { Chapter } from "@/components/Chapter";
import { Proof } from "@/components/Proof";
import { Reveal } from "@/components/Reveal";
import { ActLabel } from "./ActLabel";
import { EssayDiagram } from "./EssayDiagram";
import { SystemDiagram } from "./SystemDiagram";
import styles from "./acts.module.css";

export function ActFour() {
  return (
    <Chapter id="depth" act line={`M${GUTTER_X} 0V100`} className={styles.act}>
      <div className="wrap">
        <ActLabel id="depth" />
        <div className={`grid ${styles.intro}`}>
          <h2 id="depth-title" className={`h2 ${styles.heading}`}>
            {depth.heading}
          </h2>
          <Reveal as="p" className={`lede ${styles.lede}`}>
            {depth.intro}
          </Reveal>
        </div>

        <Reveal>
          <SystemDiagram />
        </Reveal>

        <div className={`grid ${styles.essays}`}>
          {depth.essays.map((e, i) => {
            const from = caseStudies.find((c) => c.slug === e.from)!;
            return (
              <article key={e.id} className={styles.essay}>
                <Reveal>
                  <EssayDiagram id={e.id} />
                </Reveal>
                <Reveal i={1}>
                  <h3 className="h3">{e.title}</h3>
                </Reveal>
                {e.body.map((p, j) => (
                  <Reveal as="p" key={j} i={j + 2}>
                    {p}
                  </Reveal>
                ))}
                <p className={`small ${styles.essayFrom}`}>
                  From{" "}
                  <Link href={`/work/${from.slug}`} className="textlink">
                    {from.title}
                  </Link>
                </p>
                {i === depth.essays.length - 1 && depth.essaysDraft && (
                  <Proof kind="draft" className={styles.essayDraft}>
                    These three notes were written from the project facts. They stand in for Syed&rsquo;s own reasoning.
                  </Proof>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </Chapter>
  );
}
