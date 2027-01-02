import { GameStatus } from "@/models/GameStatus";
import {
  addSelectedIcon,
  sendClientIconSelection,
} from "@/services/gameController";
import { useAppStore } from "@/stores/useAppStore";
import { useGameStore } from "@/stores/useGameStore";
import { isClient, isDevCheatsEnabled } from "@/utils/utilities";
import styles from "./HeroIcon.module.css";

interface HeroIconProps {
  src: string;
  heroNumber: number;
  tileIndex: number;
}

function HeroIcon({ src, heroNumber, tileIndex }: HeroIconProps) {
  const playerName = useAppStore((state) => state.playerName);
  const gameStatus = useGameStore((state) => state.gameStatus);
  const selectedIcons = useGameStore((state) => state.selectedIcons);
  const invalidIcons = useGameStore((state) => state.invalidIcons);
  const targetHeroes = useGameStore((state) => state.targetHeroes);

  const isValid = selectedIcons.includes(heroNumber);
  const isInvalid = invalidIcons.includes(heroNumber);
  const isDevTarget = isDevCheatsEnabled() && targetHeroes.includes(heroNumber);
  const isRotating =
    gameStatus === GameStatus.PLAYING_ROUND_END ||
    gameStatus === GameStatus.FINISHED;

  const tileClasses = [styles.tile];
  if (isValid) {
    tileClasses.push(styles.tileValid);
  } else if (isInvalid) {
    tileClasses.push(styles.tileInvalid);
  } else if (isDevTarget) {
    tileClasses.push(styles.tileDev);
  }

  const iconClasses = [styles.icon];
  if (isInvalid) {
    iconClasses.push(styles.iconInvalid);
  }
  if (isRotating) {
    iconClasses.push(styles.iconRotate);
  }

  const handleClick = () => {
    if (isClient()) {
      sendClientIconSelection(heroNumber);
    } else {
      addSelectedIcon(heroNumber, playerName);
    }
  };

  return (
    <button
      type="button"
      className={tileClasses.join(" ")}
      aria-label={`Hero portrait ${tileIndex + 1}`}
      onClick={handleClick}
    >
      <img
        className={iconClasses.join(" ")}
        src={src}
        alt=""
        draggable={false}
      />
    </button>
  );
}

export default HeroIcon;
