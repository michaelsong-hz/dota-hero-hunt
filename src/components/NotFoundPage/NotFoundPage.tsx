import { useNavigate } from "react-router";

import ui from "@/styles/ui.module.css";
import styles from "./NotFoundPage.module.css";

function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <section className={`${ui.panel} ${styles.wrapper}`}>
      <p className={styles.code}>404</p>
      <h1 className={styles.title}>Page Not Found</h1>
      <p>
        The requested page could not be found. Either the link you followed was
        incorrect, or the page has been removed.
      </p>
      <button
        type="button"
        className={`${ui.button} ${ui.buttonPrimary} ${ui.buttonLg}`}
        onClick={() => navigate("/")}
      >
        Return Home
      </button>
    </section>
  );
}

export default NotFoundPage;
