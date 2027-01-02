import { useMemo } from "react";

import PlaceholderIcon from "@/images/Placeholder_icon.png";
import styles from "./HeroIconStarting.module.css";

function HeroIconStarting() {
  const delay = useMemo(
    () => Math.floor(Math.random() * 5) + Math.random(),
    [],
  );

  return (
    <div className={styles.wrapper} aria-hidden="true">
      <img
        className={styles.icon}
        style={{ animationDelay: `-${delay}s` }}
        src={PlaceholderIcon}
        alt=""
        draggable={false}
      />
    </div>
  );
}

export default HeroIconStarting;
