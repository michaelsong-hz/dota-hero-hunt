import { Infinity as InfinityIcon } from "lucide-react";

import { useGameStore } from "@/stores/useGameStore";
import { isSinglePlayerMode, useSessionStore } from "@/stores/useSessionStore";
import styles from "./TargetScore.module.css";

function TargetScore() {
  const targetTotalScore = useGameStore(
    (state) => state.gameSettings.targetTotalScore,
  );
  const players = useGameStore((state) => state.players);
  const hostID = useSessionStore((state) => state.hostID);

  const isSingleP = isSinglePlayerMode(hostID);
  const firstPlayerScore = Object.values(players)[0]?.score ?? 0;

  if (isSingleP) {
    return (
      <div className={styles.singleScorePill}>
        <span className={styles.singleScoreLabel}>Score</span>
        <span className={styles.singleScoreValues}>
          <span className={styles.singleScoreCurrent}>{firstPlayerScore}</span>
          <span className={styles.singleScoreDivider}>/</span>
          <span className={styles.singleScoreTarget}>
            {targetTotalScore === null ? (
              <InfinityIcon size={18} aria-label="Endless" />
            ) : (
              targetTotalScore
            )}
          </span>
        </span>
      </div>
    );
  }

  return (
    <div className={styles.score}>
      <span>Score to win:</span>
      <span className={styles.highlight}>
        {targetTotalScore === null ? (
          <InfinityIcon size={24} aria-label="Endless" />
        ) : (
          targetTotalScore
        )}
      </span>
    </div>
  );
}

export default TargetScore;
