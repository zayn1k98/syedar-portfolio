/**
 * What arrives as the line's pen tip (68% down the screen) reaches it. Text is simply there; only drawings arrive.
 *
 * - A figure: every stroke of its drawings is drawn along its own length, one after another, and the labels,
 *   fills and dashed lines come in under them. Its looping dots pause while it is off screen.
 * - `draw`: a rule drawn out from its left end (where the line branches into the work list).
 *
 * This is plain markup. One set of observers (see Providers) marks elements as they arrive and CSS does the
 * drawing with the shared motion tokens (see globals.css). Nothing is ever hidden without script, or with
 * motion reduced.
 */
export function Reveal({
  children,
  className,
  as: Tag = "div",
  draw = false,
}: {
  children?: React.ReactNode;
  className?: string;
  as?: "div" | "figure" | "span";
  /** Draw a rule out from its left end instead (used where the line branches). */
  draw?: boolean;
}) {
  return (
    <Tag
      data-reveal={draw ? "draw" : "ink"}
      // The observer may mark this (data-in) before React reaches it; that attribute is the page's, not React's.
      suppressHydrationWarning
      className={className}
    >
      {children}
    </Tag>
  );
}
