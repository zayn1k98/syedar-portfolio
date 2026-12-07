import { acts, numeral, type ActId } from "@/content/site";
import styles from "./acts.module.css";

/** The small title card that opens each act. */
export function ActLabel({ id }: { id: ActId }) {
  return (
    <p className={styles.label}>
      <span className="meta">Act {numeral(id)}</span>
      <span className={styles.labelTitle}>{acts.find((a) => a.id === id)!.title}</span>
    </p>
  );
}
