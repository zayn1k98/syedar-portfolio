import { GUTTER_X } from "@/config";
import type { CaseStudy } from "@/content/case-studies/types";
import { EssayDiagram } from "@/components/acts/EssayDiagram";
import { Chapter } from "@/components/Chapter";
import { Reveal } from "@/components/Reveal";
import { InspectionFlow } from "./InspectionFlow";
import { Illustration, Part } from "./Parts";
import styles from "./InspectionLayout.module.css";

/** Remote Vehicle Inspection: a checklist. The story runs step by step, like the flow it describes. */
export function InspectionLayout({ study }: { study: CaseStudy }) {
  return (
    <Chapter line={`M${GUTTER_X} 0V100`} labelledBy="problem-title" className={styles.layout}>
      <div className={`wrap ${styles.flow}`}>
        <div className={`grid ${styles.row}`}>
          <Part study={study} k="problem" large className={styles.main} />
          <Part study={study} k="context" className={styles.aside} />
        </div>
        <div className={`grid ${styles.row}`}>
          <Part study={study} k="constraints" className={styles.aside} />
          <Part study={study} k="decisions" large className={styles.main} />
        </div>
        <div className={`grid ${styles.row}`}>
          <Part study={study} k="architecture" className={styles.main}>
            <Reveal as="figure">
              <EssayDiagram id="mvvm" />
              <Illustration>The MVVM shape described above. Class and service names are to be confirmed.</Illustration>
            </Reveal>
          </Part>
        </div>
        <Part study={study} k="implementation" className={styles.wide}>
          <Reveal>
            <InspectionFlow />
          </Reveal>
        </Part>
        <div className={`grid ${styles.row}`}>
          <Part study={study} k="outcome" large className={styles.main} />
          <Part study={study} k="lessons" className={styles.aside} />
        </div>
      </div>
    </Chapter>
  );
}
