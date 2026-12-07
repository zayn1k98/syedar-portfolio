/**
 * Line-by-line reveal: opacity and a small rise, once, as the element enters the viewport.
 * `i` is the element's place in its group and sets the stagger.
 *
 * This is plain markup. One IntersectionObserver (see Providers) marks elements as they
 * arrive and CSS does the transition with the shared motion tokens (see globals.css), so
 * dozens of reveals cost nothing to hydrate. Content is only ever hidden when JavaScript
 * is running and motion is allowed.
 */
export function Reveal({
  children,
  i = 0,
  className,
  as: Tag = "div",
  draw = false,
}: {
  children?: React.ReactNode;
  i?: number;
  className?: string;
  as?: "div" | "li" | "p" | "figure" | "span";
  /** Draw a rule out from its left end instead of fading in (used where the line branches). */
  draw?: boolean;
}) {
  return (
    <Tag
      data-reveal={draw ? "draw" : ""}
      // The observer may mark this (data-in) before React reaches it; that attribute is the page's, not React's.
      suppressHydrationWarning
      className={className}
      style={i ? ({ "--d": i } as React.CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}
