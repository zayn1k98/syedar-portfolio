import { GUTTER_X, PORT_X } from "@/config";
import { closing } from "@/content/acts";
import { claims } from "@/content/claims";
import { site } from "@/content/site";
import { Chapter } from "@/components/Chapter";
import { ClosingLine } from "@/components/ClosingLine";
import { Proof } from "@/components/Proof";
import { ActLabel } from "./ActLabel";
import styles from "./acts.module.css";

const { contact } = site;
const gutter = `M${GUTTER_X} 0V100`;
const strip = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

const rows: [string, string | null, string | null][] = [
  ["Email", contact.email, contact.email && `mailto:${contact.email}`],
  ["LinkedIn", contact.linkedin && strip(contact.linkedin), contact.linkedin],
  ["GitHub", contact.github && strip(contact.github), contact.github],
];

export function ActClose() {
  return (
    <section id="contact" data-act="contact" aria-labelledby="contact-title">
      {/* The end of the system story's track (see SystemStory): the stage is still pinned beside these beats. */}
      <div data-track="out">
        <Chapter as="div" line={gutter} className={styles.act}>
          <div className="wrap">
            <ActLabel id="contact" />
            <div className={`grid ${styles.close}`}>
              <h2 id="contact-title" data-beat="rebuild" className={`h2 ${styles.heading}`}>
                {closing.heading}
              </h2>
              <div data-beat="rest" className={styles.closeText}>
                {closing.paragraphs.map((p, i) => (
                  <p key={i} className={i === 0 ? "lede" : undefined}>
                    {p}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </Chapter>
      </div>

      {/* With the 3D stage only: the line leaves the stage's exit port and comes back to the gutter. */}
      <div data-bend>
        <Chapter as="div" line={`M${PORT_X} 0V25C${PORT_X} 70 ${GUTTER_X} 50 ${GUTTER_X} 100`} className={styles.bend} />
      </div>

      <Chapter as="div" line={gutter} className={styles.reach}>
        <div className="wrap">
          <div className={`grid ${styles.close}`}>
            <div className={styles.contact}>
              <h3 className="head">{closing.contactLabel}</h3>
              <dl>
                {rows.map(([label, text, href]) => (
                  <div key={label} className={styles.contactRow}>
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
                  </div>
                ))}
                <div className={styles.contactRow}>
                  <dt className="small">Where</dt>
                  <dd>
                    Based in {site.location}. {closing.reach}
                  </dd>
                </div>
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
          <p>
            <ClosingLine text={closing.lastLine} />
          </p>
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
