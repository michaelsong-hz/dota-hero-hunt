import { GameStatus } from "@/models/GameStatus";
import { useGameStore } from "@/stores/useGameStore";
import ui from "@/styles/ui.module.css";
import styles from "./ConnectedPlayers.module.css";

function ConnectedPlayers() {
  const gameStatus = useGameStore((state) => state.gameStatus);
  const players = useGameStore((state) => state.players);

  const entries = Object.entries(players);

  return (
    <aside className={`${ui.panel} ${styles.panel}`} aria-label="Players">
      <h2 className={styles.heading}>
        <span>Players</span>
        <span className={styles.countBadge}>{entries.length}</span>
      </h2>
      <ul className={styles.list}>
        {entries.map(([rawName, player]) => {
          const displayName =
            rawName === "" && gameStatus !== GameStatus.LOBBY
              ? "Your score"
              : rawName || "Host";
          return (
            <li key={`player-${rawName}`} className={styles.row}>
              <span className={styles.name}>{displayName}</span>
              {gameStatus !== GameStatus.LOBBY && (
                <span className={styles.score}>{player.score}</span>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

export default ConnectedPlayers;
