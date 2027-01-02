import { type CSSProperties, useMemo } from "react";

import { WIN_FLY_SPEED_DIVISOR } from "@/utils/winParticles";
import styles from "./HeroIconWinning.module.css";

interface HeroIconWinningProps {
  src: string;
  /** Pre-computed left position (%) from the parent — ensures uniform X distribution */
  left: number;
  /** Pre-computed animation delay (s) from the parent — ensures uniform time distribution */
  delay: number;
}

/**
 * A single floating hero particle used in the win animation.
 * Uses a three-element approach: fly (outer) -> drift (middle) -> spin (inner),
 * each animating only its own GPU-composited `transform`.
 */
function HeroIconWinning({ src, left, delay }: HeroIconWinningProps) {
  const { outerStyle, driftClass, driftStyle, innerStyle, directionClass } =
    useMemo(() => {
      const flySpeedVariance = Math.random();
      const viewportHeight =
        typeof window !== "undefined" ? window.innerHeight || 800 : 800;
      const flyDuration = Math.max(
        1.5,
        viewportHeight / WIN_FLY_SPEED_DIVISOR - flySpeedVariance,
      );

      const outerStyle: CSSProperties = {
        left: `${left}%`,
        animationDuration: `${flyDuration}s`,
        animationDelay: `${delay}s`,
      };

      const spinSpeed = Math.floor(Math.random() * 2) + 3 + Math.random();
      const innerStyle: CSSProperties = {
        animationDuration: `${spinSpeed}s`,
        animationDelay: `${delay}s`,
      };
      const directionClass =
        Math.random() < 0.5 ? styles.clockwise : styles.counterClockwise;

      const roll = Math.random();
      let driftClass = "";
      let driftStyle: CSSProperties = {};

      if (roll < 0.3) {
        // No drift — flies straight up
      } else if (roll < 0.7) {
        const sign = Math.random() < 0.5 ? 1 : -1;
        const driftPx = (Math.floor(Math.random() * 13) + 12) * sign;
        const driftDuration = flyDuration * (1.5 + Math.random() * 1.5);
        driftClass = styles.driftLean;
        driftStyle = {
          "--drift-px": `${driftPx}px`,
          animationDuration: `${driftDuration}s`,
          animationDelay: `${delay}s`,
        } as CSSProperties;
      } else {
        const driftPx = Math.floor(Math.random() * 13) + 12;
        const driftDuration = flyDuration * (0.7 + Math.random() * 0.9);
        driftClass = styles.driftSwing;
        driftStyle = {
          "--drift-px": `${driftPx}px`,
          animationDuration: `${driftDuration}s`,
          animationDelay: `${delay}s`,
        } as CSSProperties;
      }

      return {
        outerStyle,
        driftClass,
        driftStyle,
        innerStyle,
        directionClass,
      };
    }, [left, delay]);

  const spinEl = (
    <div className={`${styles.spin} ${directionClass}`} style={innerStyle}>
      <img className={styles.icon} src={src} alt="" draggable={false} />
    </div>
  );

  return (
    <div className={styles.fly} style={outerStyle}>
      {driftClass ? (
        <div className={driftClass} style={driftStyle}>
          {spinEl}
        </div>
      ) : (
        spinEl
      )}
    </div>
  );
}

export default HeroIconWinning;
