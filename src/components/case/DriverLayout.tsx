import { GUTTER_X } from "@/config";
import type { CaseStudy } from "@/content/case-studies/types";
import { Chapter } from "@/components/Chapter";
import { Reveal } from "@/components/Reveal";
import { EmbeddingSpace } from "./EmbeddingSpace";
import { Part } from "./Parts";
import { Pipeline } from "./Pipeline";
import styles from "./DriverLayout.module.css";

/** Driver Identity: a schematic. The story is told through a pipeline the reader steps along. */
export function DriverLayout({ study }: { study: CaseStudy }) {
  return (
    <Chapter line={`M${GUTTER_X} 0V100`} labelledBy="problem-title" className={styles.layout}>
      <div className={`wrap ${styles.flow}`}>
        <div className={`grid ${styles.opening}`}>
          <Part study={study} k="problem" large className={styles.problem} />
          <Part study={study} k="context" className={styles.context} />
          <Part study={study} k="constraints" className={styles.constraints} />
        </div>

        <Part study={study} k="decisions" large className={styles.decisions} />

        <Part study={study} k="architecture" className={styles.wide}>
          <Reveal>
            <Pipeline />
          </Reveal>
        </Part>

        <Part study={study} k="implementation" className={styles.narrow} />

        <section aria-labelledby="space-title" className={styles.wide}>
          <h2 id="space-title" className={`h2 ${styles.spaceTitle}`}>
            Recognition is a question of distance.
          </h2>
          <Reveal>
            <EmbeddingSpace />
          </Reveal>
        </section>

        <div className={`grid ${styles.closing}`}>
          <Part study={study} k="outcome" large className={styles.outcome} />
          <Part study={study} k="lessons" className={styles.lessons} />
        </div>
      </div>
    </Chapter>
  );
}
