import { heroList } from "@/utils/HeroList";
import { getIconPath } from "@/utils/utilities";

/**
 * Controls how fast winning hero particles fly up. Lower = faster.
 * flyDuration (seconds) = viewportHeight / WIN_FLY_SPEED_DIVISOR
 */
export const WIN_FLY_SPEED_DIVISOR = 120;

export interface WinParticle {
  id: string;
  left: number;
  delay: number;
  src: string;
}

/**
 * Pre-computes winning particle positions, delays, and hero icon assignments.
 * X slots are evenly distributed then shuffled (Fisher-Yates) so position and
 * delay are decoupled — every horizontal column is visited uniformly.
 */
export function buildWinParticles(
  boardHeroes: number[],
  viewportWidth: number,
  viewportHeight: number,
): WinParticle[] {
  const count = Math.max(26, Math.round(viewportWidth / 20));
  const flyDuration = viewportHeight / WIN_FLY_SPEED_DIVISOR;

  // 1. Collect unique valid hero indices from the current game board first
  const selectedSet = new Set<number>();
  for (const heroIndex of boardHeroes) {
    if (heroIndex >= 0 && heroIndex < heroList.length) {
      selectedSet.add(heroIndex);
    }
  }
  const selectedHeroes = Array.from(selectedSet);

  // 2. Fill remaining needed slots with shuffled unused heroes from the full pool
  const availableHeroes: number[] = [];
  for (let i = 0; i < heroList.length; i += 1) {
    if (!selectedSet.has(i)) {
      availableHeroes.push(i);
    }
  }
  for (let i = availableHeroes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [availableHeroes[i], availableHeroes[j]] = [
      availableHeroes[j],
      availableHeroes[i],
    ];
  }

  const needed = count - selectedHeroes.length;
  if (needed > 0) {
    for (let i = 0; i < needed && i < availableHeroes.length; i += 1) {
      selectedHeroes.push(availableHeroes[i]);
    }
  }

  // 3. Shuffle the selected heroes pool
  for (let i = selectedHeroes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [selectedHeroes[i], selectedHeroes[j]] = [
      selectedHeroes[j],
      selectedHeroes[i],
    ];
  }

  // 4. Generate evenly distributed, shuffled horizontal slots across -10%..110%
  const xSlots = Array.from(
    { length: count },
    (_, i) => (i / count) * 120 - 10,
  );
  for (let i = xSlots.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [xSlots[i], xSlots[j]] = [xSlots[j], xSlots[i]];
  }

  return xSlots.map((left, i) => {
    const baseDelay = (i / count) * flyDuration;
    const jitter = (Math.random() - 0.5) * (flyDuration / count) * 0.2;
    const heroIndex = selectedHeroes[i % selectedHeroes.length];
    return {
      id: `winHero-${i}-${heroIndex}`,
      left,
      delay: Math.max(0, baseDelay + jitter),
      src: getIconPath(heroList[heroIndex].url),
    };
  });
}
