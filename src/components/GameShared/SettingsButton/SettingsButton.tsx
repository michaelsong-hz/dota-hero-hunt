import { LogOut, Settings } from "lucide-react";
import { Link } from "react-router";

import { resetApplication } from "@/services/gameController";
import ui from "@/styles/ui.module.css";
import { isClient } from "@/utils/utilities";
import styles from "./SettingsButton.module.css";

function SettingsButton() {
  if (isClient()) {
    return (
      <Link
        to="/"
        className={`${ui.button} ${ui.buttonDanger}`}
        onClick={resetApplication}
      >
        <LogOut size={16} aria-hidden="true" />
        <span>Disconnect</span>
      </Link>
    );
  }

  return (
    <Link to="/settings" className={`${ui.button} ${ui.buttonPrimary}`}>
      <Settings size={16} aria-hidden="true" />
      <span>
        Settings<span className={styles.extraLabel}> / Invite Friends</span>
      </span>
    </Link>
  );
}

export default SettingsButton;
