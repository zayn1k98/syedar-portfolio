import { GUTTER_X } from "@/config";
import type { CaseStudy } from "@/content/case-studies/types";
import { EssayDiagram } from "@/components/acts/EssayDiagram";
import { Chapter } from "@/components/Chapter";
import { Reveal } from "@/components/Reveal";
import { ChatDemo } from "./ChatDemo";
import { Illustration, Part } from "./Parts";
import styles from "./AlumniLayout.module.css";

/** Alumni Connect: a conversation at phone width stays beside the story while it is told. */
export function AlumniLayout({ study }: { study: CaseStudy }) {
  return (
    <Chapter line={`M${GUTTER_X} 0V100`} labelledBy="problem-title" className={styles.layout}>
      <div className={`wrap ${styles.split}`}>
        <div className={styles.phone}>
          <ChatDemo />
        </div>
        <div className={styles.story}>
          <Part study={study} k="problem" large />
          <Part study={study} k="context" />
          <Part study={study} k="constraints" />
          <Part study={study} k="decisions" large />
          <Part study={study} k="architecture">
            <Reveal as="figure">
              <EssayDiagram id="optimistic" />
              <Illustration>The shape of an optimistic update. The transport is to be confirmed.</Illustration>
            </Reveal>
          </Part>
          <Part study={study} k="implementation" className={styles.tryIt} />
          <Part study={study} k="outcome" large />
          <Part study={study} k="lessons" />
        </div>
      </div>
    </Chapter>
  );
}
