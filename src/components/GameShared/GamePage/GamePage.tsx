import { isSinglePlayerMode, useSessionStore } from "@/stores/useSessionStore";
import ui from "@/styles/ui.module.css";
import ConnectedPlayers from "../ConnectedPlayers";
import HeroGrid from "../HeroGrid";
import SettingsButton from "../SettingsButton";
import TargetScore from "../TargetScore";
import styles from "./GamePage.module.css";

function GamePage() {
  const hostID = useSessionStore((state) => state.hostID);
  const isSingleP = isSinglePlayerMode(hostID);

  return (
    <div className={styles.wrapper}>
      <div className={styles.hud}>
        <TargetScore />
        <SettingsButton />
      </div>

      <div className={styles.panels}>
        {!isSingleP && <ConnectedPlayers />}
        <section
          className={`${ui.panel} ${styles.arenaPanel}`}
          aria-label="Game board"
        >
          <HeroGrid />
        </section>
      </div>
    </div>
  );
}

export default GamePage;
