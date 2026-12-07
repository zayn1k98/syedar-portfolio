import { GUTTER_X } from "@/config";
import { claims } from "@/content/claims";
import { monthlyUsers } from "@/content/case-studies/student-experience";
import type { CaseStudy } from "@/content/case-studies/types";
import { SystemDiagram } from "@/components/acts/SystemDiagram";
import { Chapter } from "@/components/Chapter";
import { Proof } from "@/components/Proof";
import { DotField } from "./DotField";
import { Illustration, Part } from "./Parts";
import styles from "./StudentLayout.module.css";

const Station = ({ n, children }: { n: string; children: string }) => (
  <p className={`meta ${styles.station}`}>
    <span>{n}</span>
    {children}
  </p>
);

/** Student Experience: three stations along the line. Usage, architecture, contributions. */
export function StudentLayout({ study }: { study: CaseStudy }) {
  return (
    <Chapter line={`M${GUTTER_X} 0V100`} labelledBy="problem-title" className={styles.layout}>
      <div className={`wrap ${styles.flow}`}>
        <div className={styles.block}>
          <Station n="01">Usage</Station>
          <Part study={study} k="problem" large className={styles.centre} />
          <figure className={styles.figure}>
            <p className={styles.number}>
              {claims.monthlyUsers.value}
              <span className="meta">students, one month</span>
            </p>
            <DotField count={monthlyUsers} />
            <Illustration>
              One dot for each student. It shows the size of the number and nothing else: there is no trend in it.
            </Illustration>
          </figure>
          <Part study={study} k="context" className={styles.centre} />
        </div>

        <div className={styles.block}>
          <Station n="02">Architecture</Station>
          <div className={`grid ${styles.pair}`}>
            <Part study={study} k="constraints" large />
            <Part study={study} k="decisions" />
          </div>
          <Part study={study} k="architecture" className={styles.wide}>
            <SystemDiagram />
          </Part>
        </div>

        <div className={styles.block}>
          <Station n="03">Contributions</Station>
          <Part study={study} k="implementation" className={styles.centre}>
            <ol className={styles.empty} aria-label="Contributions, not yet supplied">
              {[1, 2, 3].map((n) => (
                <li key={n}>
                  <span className="meta">{String(n).padStart(2, "0")}</span>
                  <Proof kind="placeholder">A contribution, in Syed&rsquo;s words.</Proof>
                </li>
              ))}
            </ol>
          </Part>
          <div className={`grid ${styles.pair}`}>
            <Part study={study} k="outcome" large />
            <Part study={study} k="lessons" />
          </div>
        </div>
      </div>
    </Chapter>
  );
}
