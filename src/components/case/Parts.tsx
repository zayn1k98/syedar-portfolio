import { ViewTransition } from "react";
import Link from "next/link";
import { closing } from "@/content/acts";
import { caseIndex, caseStudies } from "@/content/case-studies";
import { SECTION_LABELS, type CaseStudy, type SectionKey } from "@/content/case-studies/types";
import { ClosingLine } from "@/components/ClosingLine";
import { Proof } from "@/components/Proof";
import styles from "./Parts.module.css";

/** Opening of every case study: where you are, the title, and the question the story starts from. */
export function CaseHero({ study }: { study: CaseStudy }) {
  return (
    <header className={`wrap ${styles.hero}`}>
      <p className={styles.place}>
        <span className={styles.num}>
          <span className="sr-only">Case </span>
          {caseIndex(study.slug)}
          <span className="sr-only"> of {caseStudies.length}</span>
        </span>
        <Link href="/#work" className="link hit">
          Work
        </Link>
      </p>
      <ViewTransition name={`title-${study.slug}`} share="morph" default="none">
        <h1 className={styles.title}>{study.title}</h1>
      </ViewTransition>
      <p className={styles.hook}>{study.hook}</p>
      <ul className={`meta ${styles.tags}`}>
        {study.tags.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <Proof kind="confirm" className={styles.heroProof}>
        Not yet attributed to an employer or client. Details marked like this are waiting on Syed.
      </Proof>
    </header>
  );
}

/**
 * One of the eight parts of a case study. The label sits small above the prose so the page
 * reads as a story with signposts, not a form. Layouts place parts wherever they need them.
 */
export function Part({
  study,
  k,
  className = "",
  large,
  children,
}: {
  study: CaseStudy;
  k: SectionKey;
  className?: string;
  /** Set the first paragraph in the display face. */
  large?: boolean;
  children?: React.ReactNode;
}) {
  const s = study.sections[k];
  const id = `${k}-title`;
  return (
    <section aria-labelledby={id} className={`${styles.part} ${className}`}>
      <h2 id={id} className="head">
        {SECTION_LABELS[k]}
      </h2>
      <div className={styles.body}>
        {s.body.map((p, i) => (
          <p key={i} className={large && i === 0 ? styles.large : undefined}>
            {p}
          </p>
        ))}
        {s.draft && (
          <Proof kind="draft">Written from the project facts, not yet in Syed&rsquo;s own words.</Proof>
        )}
        {s.confirm && <Proof>{s.confirm}</Proof>}
      </div>
      {children}
    </section>
  );
}

/** A caption that keeps an illustration from being mistaken for a product screenshot. */
export function Illustration({ children }: { children: React.ReactNode }) {
  return (
    <figcaption className={styles.caption}>
      <Proof kind="illustration">{children}</Proof>
    </figcaption>
  );
}

export function Related({ slug }: { slug: string }) {
  const others = caseStudies.filter((c) => c.slug !== slug);
  return (
    <nav aria-labelledby="related-title" className={`wrap ${styles.related}`}>
      <h2 id="related-title" className="head">
        Related work
      </h2>
      <ul>
        {others.map((c) => (
          <li key={c.slug}>
            <Link href={`/work/${c.slug}`} className={styles.relatedLink}>
              <span className="meta">{caseIndex(c.slug)}</span>
              <span className={styles.relatedTitle}>{c.title}</span>
              <span className={styles.arrow} aria-hidden>
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className={styles.relatedFoot}>
        <Link href="/#work" className="link">
          Back to all work
        </Link>
        <Link href="/#contact" className="link">
          Let&apos;s talk
        </Link>
      </p>
    </nav>
  );
}

/** A case study ends as the home page does: on its last line, written by the pen (ClosingLine). */
export function SignOff() {
  return (
    <footer className={`wrap ${styles.signOff}`}>
      <p>
        <ClosingLine text={closing.lastLine} />
      </p>
    </footer>
  );
}
