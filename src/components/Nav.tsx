"use client";

import { createContext, useContext, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { acts, numeral, site, type ActId } from "@/content/site";
import { caseStudies } from "@/content/case-studies";
import { motionTokens } from "@/design/tokens";
import { useActiveAct } from "@/lib/hooks";
import styles from "./Nav.module.css";

function switchTheme(e: React.MouseEvent<HTMLButtonElement>) {
  const root = document.documentElement;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  const set = () => {
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("no-motion")) return set();
  const ms = motionTokens.duration.medium * 1000;
  if (!document.startViewTransition) {
    // No view transitions: the colours blend instead.
    root.classList.add("theme-switching");
    set();
    setTimeout(() => root.classList.remove("theme-switching"), ms + 30);
    return;
  }
  // Ink: the new theme spreads from the switch in a circle until it covers the screen.
  const b = e.currentTarget.getBoundingClientRect();
  const x = b.left + b.width / 2;
  const y = b.top + b.height / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add("theme-ink");
  const t = document.startViewTransition(set);
  t.ready.then(() =>
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: ms, easing: `cubic-bezier(${motionTokens.ease.inOut})`, pseudoElement: "::view-transition-new(root)" },
    ),
  );
  t.finished.finally(() => root.classList.remove("theme-ink"));
}

function ThemeSwitch({ className }: { className?: string }) {
  // Both targets are in the markup and CSS shows the one that applies, so the server never has to guess
  // the theme (a fixed aria-label would be wrong in one of them). The icon shows where the switch leads;
  // the text is the button's name, a tooltip in the header and written out in the sheet.
  return (
    <button type="button" className={`${styles.theme} ${className ?? ""}`} onClick={switchTheme}>
      <span className={styles.toDark}>
        <svg viewBox="0 0 20 20" aria-hidden>
          <path d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7Z" />
        </svg>
        <span className={styles.tip}>Switch to dark theme</span>
      </span>
      <span className={styles.toLight}>
        <svg viewBox="0 0 20 20" aria-hidden>
          <circle cx="10" cy="10" r="3.5" />
          <path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6 16 16M4 16l1.4-1.4M14.6 5.4 16 4" />
        </svg>
        <span className={styles.tip}>Switch to light theme</span>
      </span>
    </button>
  );
}

const NavContext = createContext({ onHome: true, active: null as string | null, close: () => {} });

// On the home page a plain anchor lets the browser (or smooth scrolling) move within
// the page; from anywhere else it is a route change back to that chapter.
function ActLink({
  id,
  className,
  children,
  plain,
  label,
}: {
  id: ActId;
  className?: string;
  children: React.ReactNode;
  /** Not a chapter marker (the name, the contact shortcut): never shown as "current". */
  plain?: boolean;
  /** The accessible name, where the visible text is a short form of it. */
  label?: string;
}) {
  const { onHome, active, close } = useContext(NavContext);
  const props = {
    className,
    "aria-current": !plain && active === id ? ("location" as const) : undefined,
    "aria-label": label,
    onClick: close,
    children,
  };
  return onHome ? <a href={`#${id}`} {...props} /> : <Link href={`/#${id}`} {...props} />;
}

export function Nav() {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const active = useActiveAct(onHome) ?? (onHome ? "story" : null);
  const sheet = useRef<HTMLDialogElement>(null);
  const study = caseStudies.find((c) => pathname === `/work/${c.slug}`);

  const current = acts.find((a) => a.id === active);

  return (
    <NavContext value={{ onHome, active, close: () => sheet.current?.close() }}>
      <header className={styles.header}>
        <ActLink id="story" className={styles.logo} plain>
          {site.name}
        </ActLink>
        {/* The only link beside the name: the chapters are the index's (desktop) or the sheet's (phones). */}
        <ActLink id="contact" className={styles.reach} plain>
          <span className={styles.reachText}>Let&apos;s talk</span>
          <svg className={styles.arrow} viewBox="0 0 12 12" aria-hidden>
            <path d="M1.5 6h8.5M6.5 2.5 10 6l-3.5 3.5" />
          </svg>
        </ActLink>
        <ThemeSwitch />
      </header>

      {onHome && (
        <nav aria-label="Chapters" className={styles.chapters}>
          <ol>
            {acts.map((a) => (
              <li key={a.id}>
                <ActLink id={a.id} label={`Act ${numeral(a.id)}, ${a.title}`}>
                  <span className={styles.chapterLabel}>{a.short}</span>
                  <span className={styles.chapterNum}>
                    <span className={styles.numeral}>{numeral(a.id)}</span>
                    <span className={styles.mark} />
                  </span>
                </ActLink>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* Mobile: a bottom bar within thumb reach. The current chapter opens the sheet; contact is always one tap. */}
      <div className={styles.bar}>
        <button
          type="button"
          className={styles.where}
          aria-haspopup="dialog"
          onClick={() => sheet.current?.showModal()}
        >
          <span className="sr-only">Open chapters. Now reading: </span>
          <span className={styles.whereTitle}>{current ? current.title : (study?.title ?? "Syed Abdur Rahman")}</span>
          <span className={styles.caret} aria-hidden />
        </button>
        <ActLink id="contact" className={styles.barContact} plain>
          Let&apos;s talk
        </ActLink>
      </div>

      <dialog
        ref={sheet}
        className={styles.sheet}
        aria-label="Chapters"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <div className={styles.sheetInner}>
          <ol>
            {acts.map((a) => (
              <li key={a.id}>
                <ActLink id={a.id} className={styles.sheetLink}>
                  <span className={styles.whereNum}>{numeral(a.id)}</span>
                  {a.title}
                </ActLink>
              </li>
            ))}
          </ol>
          <div className={styles.sheetFoot}>
            <ThemeSwitch />
            <button type="button" className={styles.close} onClick={() => sheet.current?.close()}>
              Close
            </button>
          </div>
        </div>
      </dialog>
    </NavContext>
  );
}
