import Link from "next/link";
import { GUTTER_X, PORT_X } from "@/config";
import { depth } from "@/content/acts";
import { caseStudies } from "@/content/case-studies";
import { Chapter } from "@/components/Chapter";
import { Proof } from "@/components/Proof";
import { Reveal } from "@/components/Reveal";
import { SystemFlat } from "@/components/SystemStory";
import { ActLabel } from "./ActLabel";
import { EssayDiagram } from "./EssayDiagram";
import styles from "./acts.module.css";

const gutter = `M${GUTTER_X} 0V100`;

/**
 * Act IV is the first half of the system story (see SystemStory): a header, then the track the 3D stage is pinned
 * beside. Each [data-beat] is one step of the scene. The drawings in [data-flat] are what is seen without 3D.
 */
export function ActFour() {
  return (
    <section id="depth" data-act="depth" aria-labelledby="depth-title">
      <Chapter as="div" line={gutter} className={`${styles.act} ${styles.head}`}>
        <div className="wrap">
          <ActLabel id="depth" />
          <div className={`grid ${styles.intro}`}>
            <h2 id="depth-title" className={`h2 ${styles.heading}`}>
              {depth.heading}
            </h2>
            <p className={`lede ${styles.lede}`}>{depth.intro}</p>
          </div>
        </div>
      </Chapter>

      {/* With the 3D stage only: the line leaves the gutter for the stage's entry port, where the scene takes it on. */}
      <div data-bend>
        <Chapter as="div" line={`M${GUTTER_X} 0C${GUTTER_X} 50 ${PORT_X} 30 ${PORT_X} 75V100`} className={styles.bend} />
      </div>

      <div data-track="in">
        <Chapter as="div" line={gutter}>
          <div className={`wrap grid ${styles.track}`}>
            <ol className={styles.layers}>
              {depth.layers.map((l, i) => (
                <li key={l.id} data-beat={`layer-${l.id}`}>
                  {/* With 3D, held beside the scene while this layer comes apart. */}
                  <div data-hold className={styles.layer}>
                    <span className={`meta ${styles.layerNum}`}>{String(i + 1).padStart(2, "0")}</span>
                    <h3 className={styles.layerName}>{l.name}</h3>
                    <p className={styles.layerBody}>{l.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div data-beat="overview" className={styles.overview}>
              <div data-flat>
                <Reveal>
                  <SystemFlat />
                </Reveal>
              </div>
              <div data-hold>
                <Proof kind="illustration">{depth.diagramNote}</Proof>
              </div>
            </div>

            {depth.essays.map((e, i) => {
              const from = caseStudies.find((c) => c.slug === e.from)!;
              return (
                <article key={e.id} data-beat={`essay-${e.id}`} className={styles.essay}>
                  <div data-flat>
                    <Reveal>
                      <EssayDiagram id={e.id} />
                    </Reveal>
                  </div>
                  {/* With 3D, held in view (sticky) while the scene demonstrates it. */}
                  <div data-hold className={styles.essayText}>
                    <h3 className={styles.essayTitle}>{e.title}</h3>
                    {e.body.map((p, j) => (
                      <p key={j}>{p}</p>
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
                  </div>
                </article>
              );
            })}
          </div>
        </Chapter>
      </div>
    </section>
  );
}
