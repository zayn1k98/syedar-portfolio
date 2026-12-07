import styles from "./Notice.module.css";

/** A full-screen, quiet message: used by the 404 and error states. */
export function Notice({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <section className={`wrap ${styles.notice}`}>
      <p className="meta">{label}</p>
      <h1 className={styles.title}>{title}</h1>
      {children && <div className={styles.body}>{children}</div>}
    </section>
  );
}
