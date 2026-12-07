// Proof marks. Anything on the site that is not yet final says so, in one consistent voice,
// the way an editor marks a galley. Remove a mark only when the fact behind it is confirmed.

const labels = {
  confirm: "To confirm",
  draft: "Draft",
  placeholder: "Placeholder",
  illustration: "Illustration",
};

export function Proof({
  kind = "confirm",
  children,
  className = "",
}: {
  kind?: keyof typeof labels;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`proof ${className}`}>
      <b>{labels[kind]}</b> · {children}
    </span>
  );
}
