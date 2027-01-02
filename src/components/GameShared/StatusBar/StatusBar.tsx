import { useEffect, useState } from "react";

import PlaceholderIcon from "@/images/Placeholder_icon.png";
import { GameStatus } from "@/models/GameStatus";
import { startGame } from "@/services/gameController";
import { useGameStore } from "@/stores/useGameStore";
import ui from "@/styles/ui.module.css";
import { Constants } from "@/utils/constants";
import { heroList } from "@/utils/HeroList";
import { getIconPath, isClient } from "@/utils/utilities";
import styles from "./StatusBar.module.css";

function GameStatusBar() {
  const targetHeroes = useGameStore((state) => state.targetHeroes);
  const showTargetIcons = useGameStore(
    (state) => state.gameSettings.showTargetIcons,
  );
  const targetRoundScore = useGameStore(
    (state) => state.gameSettings.targetRoundScore,
  );
  const gameStatus = useGameStore((state) => state.gameStatus);
  const statusText = useGameStore((state) => state.statusText);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    if (!showTargetIcons || targetHeroes.length === 0) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const loadImage = (heroNumber: number) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.src = getIconPath(heroList[heroNumber].url);
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });

    void Promise.all(targetHeroes.map(loadImage)).then(() => {
      if (!cancelled) {
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [showTargetIcons, targetHeroes]);

  const isCountdown = gameStatus === GameStatus.PLAYING_COUNTDOWN;
  const isFinished = gameStatus === GameStatus.FINISHED;

  const headingClasses = [styles.statusHeading];
  if (isCountdown) {
    headingClasses.push(styles.statusCountdown, styles.countdownLayer);
    if (statusText !== "Get Ready!") {
      headingClasses.push(styles.countdownFade);
    }
  } else if (isFinished) {
    headingClasses.push(styles.statusVictory);
  }

  const placeholderCount = Math.max(1, targetRoundScore ?? 1);
  const placeholderKeys: string[] = [];
  for (let i = 1; i <= placeholderCount; i += 1) {
    placeholderKeys.push(`sizer-target-${i}`);
  }
  const isSingleRow = targetHeroes.length <= 3;
  const isPlaceholderSingleRow = placeholderCount <= 3;

  return (
    <div
      className={`${styles.statusBar} ${
        !showTargetIcons ? styles.statusBarCompact : ""
      } ${isCountdown ? styles.statusBarOverlay : ""}`}
    >
      {isCountdown && (
        <div className={styles.countdownSizer} aria-hidden="true">
          <div className={styles.statusHeading}>
            {Constants.GAME_STATUS_DEFAULT}
          </div>
          <div
            className={`${styles.targetsRow} ${
              isPlaceholderSingleRow ? styles.targetsRowSingle : ""
            }`}
          >
            {placeholderKeys.map((key) => (
              <div key={key} className={styles.targetCard}>
                {showTargetIcons && <div className={styles.targetIcon} />}
                <span className={styles.targetName}>Phantom Assassin</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <h1
        key={isCountdown ? `countdown-${statusText}` : "status"}
        className={headingClasses.join(" ")}
      >
        {statusText}
      </h1>

      {isFinished && !isClient() && (
        <button
          type="button"
          className={`${ui.button} ${ui.buttonPrimary} ${ui.buttonLg} page-enter`}
          onClick={startGame}
        >
          New Game
        </button>
      )}

      {targetHeroes.length > 0 && (
        <div
          className={`${styles.targetsRow} ${
            isSingleRow ? styles.targetsRowSingle : ""
          }`}
        >
          {targetHeroes.map((heroNumber) => {
            const hero = heroList[heroNumber];
            const src = loading ? PlaceholderIcon : getIconPath(hero.url);
            return (
              <div key={`${hero.name}-target`} className={styles.targetCard}>
                {showTargetIcons && (
                  <img
                    className={styles.targetIcon}
                    src={src}
                    width={44}
                    height={44}
                    alt={`${hero.name} icon`}
                    draggable={false}
                  />
                )}
                <span className={styles.targetName}>{hero.name}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default GameStatusBar;
