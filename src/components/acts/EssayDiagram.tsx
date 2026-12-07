import styles from "./acts.module.css";

// Small diagrams for the Act IV notes, in the same language as the system drawing above them:
// a ring is a part, a thin line is a dependency, the coloured line is the request, and a dot travels it.

const Part = ({ x, y, label, below = true, solid }: { x: number; y: number; label: string; below?: boolean; solid?: boolean }) => (
  <g>
    <circle cx={x} cy={y} r="5" className={solid ? styles.dSolid : styles.dPart} />
    <text x={x} y={below ? y + 20 : y - 13} textAnchor="middle" className={styles.dText}>
      {label}
    </text>
  </g>
);

const Signal = ({ d, seconds = 3.2 }: { d: string; seconds?: number }) => (
  <circle r="3.2" className={styles.dSignal} style={{ offsetPath: `path("${d}")`, animationDuration: `${seconds}s` }} />
);

const Box = ({ x, label }: { x: number; label: string }) => (
  <g>
    <rect x={x} y="55" width="80" height="40" rx="6" className={styles.dBox} />
    <text x={x + 40} y="78.5" textAnchor="middle" className={styles.dText}>
      {label}
    </text>
  </g>
);

/** Intent goes one way and state comes back, across one gap between two neighbours. */
const Exchange = ({ x }: { x: number }) => (
  <>
    <path d={`M${x + 3} 68H${x + 25}m-5 -4l5 4l-5 4`} className={styles.dInk} />
    <path d={`M${x + 25} 82H${x + 3}m5 -4l-5 4l5 4`} className={styles.dThread} />
    <Signal d={`M${x + 3} 68H${x + 25}`} seconds={1.6} />
  </>
);

const pictures: Record<string, { label: string; draw: React.ReactNode }> = {
  offline: {
    label:
      "Diagram: detecting, matching and answering all happen on the phone. A dashed, broken link leads to a server, used only if the phone is unsure.",
    draw: (
      <>
        <rect x="10" y="14" width="172" height="122" rx="16" className={styles.dFrame} />
        <text x="26" y="36" className={styles.dText}>
          On the phone
        </text>
        {/* The server is an exception, and the link to it may not be there at all. */}
        <path d="M100 82C100 124 150 126 204 120" className={styles.dDash} />
        <path d="M226 117C244 114 258 108 272 96" className={styles.dDash} />
        <path d="M210 112l6 14m4 -16l6 14" className={styles.dInk} />
        <text x="244" y="142" textAnchor="middle" className={styles.dTextMuted}>
          Only if unsure
        </text>
        <path d="M44 82H156" className={styles.dThread} />
        <Part x={44} y={82} label="Detect" below={false} />
        <Part x={100} y={82} label="Match" below={false} />
        <Part x={156} y={82} label="Answer" below={false} solid />
        <Part x={278} y={90} label="Server" below={false} />
        <Signal d="M44 82H156" />
      </>
    ),
  },
  optimistic: {
    label:
      "Diagram: a sent message is shown on the screen at once and stays marked as pending while the request goes to the server and back, then it is confirmed.",
    draw: (
      <>
        <text x="8" y="49" className={styles.dText}>
          Screen
        </text>
        <text x="8" y="115" className={styles.dText}>
          Server
        </text>
        <path d="M64 46H312M64 112H312" className={styles.dRule} />
        {/* On screen from the first moment: pending (dashed) until the answer is back. */}
        <path d="M84 46H268" className={styles.dPending} />
        <path d="M268 46H312" className={styles.dThread} />
        <path d="M84 46C116 46 138 112 176 112S236 46 268 46" className={styles.dInk} />
        <circle cx="84" cy="46" r="5" className={styles.dSolid} />
        <circle cx="176" cy="112" r="5" className={styles.dPart} />
        <circle cx="268" cy="46" r="5" className={styles.dSolid} />
        <text x="84" y="28" textAnchor="middle" className={styles.dTextAccent}>
          Shown at once
        </text>
        <text x="176" y="34" textAnchor="middle" className={styles.dTextMuted}>
          Pending
        </text>
        <text x="268" y="28" textAnchor="middle" className={styles.dTextAccent}>
          Confirmed
        </text>
        <text x="176" y="134" textAnchor="middle" className={styles.dText}>
          Saved
        </text>
        <Signal d="M84 46C116 46 138 112 176 112S236 46 268 46" seconds={3.6} />
      </>
    ),
  },
  mvvm: {
    label:
      "Diagram: the interface, the state and the services in a row. Each exchanges intent and state only with its neighbour, and the services could be swapped for others without the interface noticing.",
    draw: (
      <>
        {/* What sits behind the last boundary can be replaced. */}
        <rect x="234" y="45" width="80" height="40" rx="6" className={styles.dGhost} />
        <rect x="229" y="50" width="80" height="40" rx="6" className={styles.dGhost} />
        <Box x={8} label="Interface" />
        <Box x={116} label="State" />
        <Box x={224} label="Services" />
        <Exchange x={88} />
        <Exchange x={196} />
        <text x="102" y="44" textAnchor="middle" className={styles.dText}>
          Intent
        </text>
        <text x="102" y="114" textAnchor="middle" className={styles.dTextAccent}>
          State
        </text>
        <text x="272" y="34" textAnchor="middle" className={styles.dTextMuted}>
          Replaceable
        </text>
      </>
    ),
  },
};

/** One idea each, drawn in a 320 x 150 box. The text of each note carries the same idea in words. */
export function EssayDiagram({ id }: { id: string }) {
  const picture = pictures[id];
  return (
    <svg viewBox="0 0 320 150" className={styles.diagram} role="img" aria-label={picture.label}>
      {picture.draw}
    </svg>
  );
}
