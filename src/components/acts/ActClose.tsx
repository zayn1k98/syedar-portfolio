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
/** Where the line comes to rest, in % of the last stretch's height: the middle of the last line (acts.module.css). */
const REST = 78;
const strip = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

// The ways to reach Syed, email first: the one to act on. A null value is shown as an honest placeholder, unlinked.
const channels: { label: string; text: string | null; href: string | null }[] = [
  { label: "Email", text: contact.email, href: contact.email && `mailto:${contact.email}` },
  { label: "LinkedIn", text: contact.linkedin && strip(contact.linkedin), href: contact.linkedin },
  { label: "GitHub", text: contact.github && strip(contact.github), href: contact.github },
];

// The heading's last words in the hero's italic accent, a callback to "Figuring". Plain if the wording changes.
const KEY = "figure out.";
const keyAt = closing.heading.lastIndexOf(KEY);
const lineAt = closing.heading.lastIndexOf(" ", keyAt - 2) + 1;

export function ActClose() {
  return (
    <section id="contact" data-act="contact" aria-labelledby="contact-title">
      {/* The end of the system story's track (see SystemStory): the stage is still pinned beside these beats. The
          label and heading are the rebuild's beat, the paragraphs the rest's. */}
      <div data-track="out">
        <Chapter as="div" line={gutter} className={`${styles.act} ${styles.closeAct}`}>
          <div className="wrap">
            <div data-beat="rebuild" className={styles.rebuild}>
              <ActLabel id="contact" />
              <div className={`grid ${styles.close}`}>
                <h2 id="contact-title" className={styles.closeHeading}>
                  {keyAt > 0 ? (
                    <>
                      {closing.heading.slice(0, lineAt)}
                      {/* The line breaks before the word that leads into the key: "The next thing / to figure out." */}
                      <span className={styles.keyLine}>
                        {closing.heading.slice(lineAt, keyAt)}
                        <em className={styles.key}>{KEY}</em>
                      </span>
                    </>
                  ) : (
                    closing.heading
                  )}
                </h2>
              </div>
            </div>
            <div className={`grid ${styles.close}`}>
              <div data-beat="rest" className={styles.closeText}>
                {closing.paragraphs.map((p, i) => (
                  <p key={i} className={i === 0 ? styles.closeLede : styles.closeBody}>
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

      {/* The invitation, the calm after the story: one large line on one side, the ways to reach Syed on the other. */}
      <Chapter as="div" line={gutter} className={styles.reach}>
        <div className="wrap">
          <div className={`grid ${styles.talk}`}>
            <h3 className={styles.invite}>{closing.contactLabel}</h3>
            <div className={styles.channels}>
              <dl>
                {channels.map(({ label, text, href }, i) => (
                  <div key={label} className={i === 0 ? `${styles.channel} ${styles.primary}` : styles.channel}>
                    <dt className="meta">{label}</dt>
                    <dd>
                      {href ? (
                        <a className={styles.channelLink} href={href}>
                          {text}
                          <span className={styles.arrow} aria-hidden>
                            {i === 0 ? "→" : "↗"}
                          </span>
                        </a>
                      ) : (
                        // No address yet, so no link: a dead mailto would be worse than an honest gap.
                        <Proof kind="placeholder">To be added by Syed.</Proof>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className={styles.where}>
                Based in {site.location}. {closing.reach}
              </p>
            </div>
          </div>
        </div>
      </Chapter>

      {/* The line comes down the gutter and leans in to rest at the last line, where the pen writes it. The last
          line is set at REST of this stretch's height (see .lastLine), so the line meets it at any size; the footer
          follows. */}
      <Chapter
        as="div"
        last
        line={`M${GUTTER_X} 0V${REST - 22}C${GUTTER_X} ${REST - 8} ${GUTTER_X + 0.3} ${REST - 2} ${GUTTER_X + 1.3} ${REST}`}
        lineMobile={`M${GUTTER_X} 0V${REST - 22}C${GUTTER_X} ${REST - 8} ${GUTTER_X + 0.4} ${REST - 2} ${GUTTER_X + 1.6} ${REST}`}
        className={styles.coda}
      >
        <p className={`wrap ${styles.lastLine}`}>
          <ClosingLine text={closing.lastLine} />
        </p>
      </Chapter>
      <footer className={`wrap ${styles.footer}`}>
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
    </section>
  );
}
