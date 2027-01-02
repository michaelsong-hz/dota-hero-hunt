import { type CSSProperties, useEffect, useRef, useState } from "react";

import HeroIcon from "@/components/GameShared/HeroIcon";
import HeroIconStarting from "@/components/GameShared/HeroIconStarting";
import GameStatusBar from "@/components/GameShared/StatusBar";
import PlaceholderIcon from "@/images/Placeholder_icon.png";
import { GameStatus } from "@/models/GameStatus";
import { useGameStore } from "@/stores/useGameStore";
import { heroList } from "@/utils/HeroList";
import { getIconPath } from "@/utils/utilities";
import styles from "./HeroGrid.module.css";

function HeroGrid() {
  const currentHeroes = useGameStore((state) => state.currentHeroes);
  const gameStatus = useGameStore((state) => state.gameStatus);
  const gameRows = useGameStore((state) => state.gameSettings.rows);
  const gameCols = useGameStore((state) => state.gameSettings.columns);

  const [loading, setLoading] = useState(true);
  const isAnimatingCountdownOut = useRef(false);

  const prevGameStatus = useRef(gameStatus);
  if (
    prevGameStatus.current === GameStatus.PLAYING_COUNTDOWN &&
    gameStatus === GameStatus.LOBBY
  ) {
    isAnimatingCountdownOut.current = true;
  }
  prevGameStatus.current = gameStatus;

  useEffect(() => {
    let cancelled = false;
    const flatHeroes = currentHeroes.flat();
    if (flatHeroes.length === 0) {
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

    void Promise.all(flatHeroes.map(loadImage)).then(() => {
      if (!cancelled) {
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [currentHeroes]);

  const showCountdown =
    gameStatus === GameStatus.PLAYING_COUNTDOWN ||
    isAnimatingCountdownOut.current;

  const flatHeroes = currentHeroes.flat();
  const cols =
    showCountdown || currentHeroes.length === 0
      ? gameCols
      : (currentHeroes[0]?.length ?? gameCols);

  const gridStyle = { "--grid-cols": cols } as CSSProperties;

  return (
    <div className={styles.container}>
      <GameStatusBar />

      {showCountdown ? (
        <div className={styles.grid} style={gridStyle}>
          {Array.from({ length: gameRows * gameCols }, (_, idx) => {
            const row = Math.floor(idx / gameCols);
            const col = idx % gameCols;
            return <HeroIconStarting key={`iconStarting-r${row}-c${col}`} />;
          })}
        </div>
      ) : (
        <div className={styles.grid} style={gridStyle}>
          {flatHeroes.map((heroNumber, index) => (
            <HeroIcon
              key={`heroTile-${heroNumber}`}
              src={
                loading
                  ? PlaceholderIcon
                  : getIconPath(heroList[heroNumber].url)
              }
              heroNumber={heroNumber}
              tileIndex={index}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default HeroGrid;
