import { describe, expect, it } from "vitest";

import { heroList } from "@/utils/HeroList";
import { getIconPath } from "@/utils/utilities";
import { buildWinParticles, WIN_FLY_SPEED_DIVISOR } from "@/utils/winParticles";

describe("buildWinParticles", () => {
  it("computes particle count with a minimum of 26 and scales with viewport width", () => {
    expect(buildWinParticles([], 320, 640)).toHaveLength(26);
    expect(buildWinParticles([], 1280, 800)).toHaveLength(64);
  });

  it("evenly distributes unique horizontal slots across -10% to 110%", () => {
    const particles = buildWinParticles([0, 1, 2], 1000, 720);
    const lefts = particles.map((p) => p.left);
    expect(new Set(lefts).size).toBe(particles.length);
    for (const left of lefts) {
      expect(left).toBeGreaterThanOrEqual(-10);
      expect(left).toBeLessThan(110);
    }
  });

  it("staggers launch delays within one flyDuration cycle", () => {
    const viewportHeight = 840;
    const flyDuration = viewportHeight / WIN_FLY_SPEED_DIVISOR;
    const particles = buildWinParticles([], 800, viewportHeight);

    for (const p of particles) {
      expect(p.delay).toBeGreaterThanOrEqual(0);
      expect(p.delay).toBeLessThanOrEqual(flyDuration * 1.1);
    }
  });

  it("includes current board heroes without duplicates when count <= heroList.length", () => {
    const boardHeroes = [0, 5, 10];
    const particles = buildWinParticles(boardHeroes, 800, 800);
    const srcs = particles.map((p) => p.src);

    expect(particles.length).toBeLessThanOrEqual(heroList.length);
    expect(new Set(srcs).size).toBe(particles.length);
    for (const heroIdx of boardHeroes) {
      expect(srcs).toContain(getIconPath(heroList[heroIdx].url));
    }
  });
});
