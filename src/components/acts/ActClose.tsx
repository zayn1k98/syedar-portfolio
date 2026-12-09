import { GUTTER_X } from "@/config";
import { closing } from "@/content/acts";
import { claims } from "@/content/claims";
import { site } from "@/content/site";
import { Chapter } from "@/components/Chapter";
import { Proof } from "@/components/Proof";
import { Reveal } from "@/components/Reveal";
import { ActLabel } from "./ActLabel";
import styles from "./acts.module.css";

const { contact } = site;
const strip = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

const rows: [string, string | null, string | null][] = [
  ["Email", contact.email, contact.email && `mailto:${contact.email}`],
  ["LinkedIn", contact.linkedin && strip(contact.linkedin), contact.linkedin],
  ["GitHub", contact.github && strip(contact.github), contact.github],
];

export function ActClose() {
  return (
    <section id="contact" data-act="contact" aria-labelledby="contact-title">
      <Chapter as="div" line={`M${GUTTER_X} 0V100`} className={styles.act}>
        <div className="wrap">
          <ActLabel id="contact" />
          <div className={`grid ${styles.close}`}>
            <h2 id="contact-title" className={`h2 ${styles.heading}`}>
              {closing.heading}
            </h2>
            <div className={styles.closeText}>
              {closing.paragraphs.map((p, i) => (
                <Reveal as="p" key={i} i={i} className={i === 0 ? "lede" : undefined}>
                  {p}
                </Reveal>
              ))}
            </div>
            <div className={styles.contact}>
              <Reveal>
                <h3 className="head">{closing.contactLabel}</h3>
              </Reveal>
              <dl>
              {rows.map(([label, text, href], i) => (
                <Reveal key={label} i={i} className={styles.contactRow}>
                  <dt className="small">{label}</dt>
                  <dd>
                    {href ? (
                      <a className="textlink" href={href}>
                        {text}
                      </a>
                    ) : (
                      // No address yet, so no link: a dead mailto would be worse than an honest gap.
                      <Proof kind="placeholder">To be added by Syed.</Proof>
                    )}
                  </dd>
                </Reveal>
              ))}
              <Reveal i={rows.length} className={styles.contactRow}>
                <dt className="small">Where</dt>
                <dd>
                  Based in {site.location}. {closing.reach}
                </dd>
              </Reveal>
              </dl>
            </div>
          </div>
        </div>
      </Chapter>

      {/* The line leaves the gutter, opens out across the page, and comes to rest. */}
      <Chapter
        as="div"
        last
        line={`M${GUTTER_X} 0C${GUTTER_X} 64 46 58 97.5 84`}
        // On a phone the footer stacks taller, so the line comes to rest above it.
        lineMobile={`M${GUTTER_X} 0C${GUTTER_X} 36 42 30 97.5 46`}
        className={styles.coda}
      >
        <footer className={`wrap ${styles.footer}`}>
          <p className={styles.lastLine}>{closing.lastLine}</p>
          <div className={`small ${styles.footerRow}`}>
            <span>
              {site.name}, {claims.year.value}
            </span>
            <span className={styles.footerLinks}>
              {contact.resume ? (
                <a href={contact.resume} className="link">
                  Résumé
                </a>
              ) : (
                // No file yet, so no link.
                <Proof kind="placeholder">Résumé: to be added by Syed.</Proof>
              )}
              <a href="#story" className="link hit">
                Back to the start
              </a>
            </span>
          </div>
        </footer>
      </Chapter>
    </section>
  );
}
