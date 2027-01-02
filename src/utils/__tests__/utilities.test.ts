import { describe, expect, it } from "vitest";

import {
  GameSettingErrors,
  type GameSettings,
  GridSizeTypes,
  gridSizes,
} from "@/models/GameSettingsType";
import {
  checkForSettingsErrors,
  getRemoteHostIDFromPathname,
  isClient,
  isGameRoute,
  normalizePathname,
} from "@/utils/utilities";

const baseSettings: GameSettings = {
  gridSize: GridSizeTypes.SMALL,
  rows: gridSizes[GridSizeTypes.SMALL].rows,
  columns: gridSizes[GridSizeTypes.SMALL].cols,
  targetTotalScore: 5,
  targetRoundScore: 3,
  showTargetIcons: true,
  timeBetweenRounds: 3,
};

describe("checkForSettingsErrors", () => {
  it("returns no errors for valid settings", () => {
    expect(checkForSettingsErrors(baseSettings)).toEqual([]);
  });

  it("allows null targetTotalScore for endless mode", () => {
    expect(
      checkForSettingsErrors({ ...baseSettings, targetTotalScore: null }),
    ).toEqual([]);
  });

  it("rejects non-positive targetTotalScore", () => {
    const errors = checkForSettingsErrors({
      ...baseSettings,
      targetTotalScore: 0,
    });
    expect(
      errors.some(([type]) => type === GameSettingErrors.INVALID_POINTS_TO_WIN),
    ).toBe(true);
  });

  it("rejects non-finite targetTotalScore and targetRoundScore", () => {
    const totalErrors = checkForSettingsErrors({
      ...baseSettings,
      targetTotalScore: Number.POSITIVE_INFINITY,
    });
    expect(
      totalErrors.some(
        ([type]) => type === GameSettingErrors.INVALID_POINTS_TO_WIN,
      ),
    ).toBe(true);

    const roundErrors = checkForSettingsErrors({
      ...baseSettings,
      targetRoundScore: Number.POSITIVE_INFINITY,
    });
    expect(
      roundErrors.some(
        ([type]) => type === GameSettingErrors.INVALID_POINTS_TO_ADVANCE,
      ),
    ).toBe(true);
  });

  it("rejects targetRoundScore larger than grid cell count", () => {
    const errors = checkForSettingsErrors({
      ...baseSettings,
      targetRoundScore: 999,
    });
    expect(
      errors.some(
        ([type]) => type === GameSettingErrors.INVALID_POINTS_TO_ADVANCE,
      ),
    ).toBe(true);
  });

  it("rejects null targetRoundScore", () => {
    const errors = checkForSettingsErrors({
      ...baseSettings,
      targetRoundScore: null,
    });
    expect(
      errors.some(
        ([type]) => type === GameSettingErrors.INVALID_POINTS_TO_ADVANCE,
      ),
    ).toBe(true);
  });
});

describe("URL pathname helpers", () => {
  it("normalizes trailing slashes without collapsing root", () => {
    expect(normalizePathname("/")).toBe("/");
    expect(normalizePathname("///")).toBe("/");
    expect(normalizePathname("/settings/")).toBe("/settings");
    expect(normalizePathname("/play/abc-123/")).toBe("/play/abc-123");
  });

  it("detects client routes and extracts host IDs with or without trailing slashes", () => {
    expect(isClient("/")).toBe(false);
    expect(isClient("/settings")).toBe(false);
    expect(isClient("/settings/")).toBe(false);
    expect(isClient("/play/abc-123")).toBe(true);
    expect(isClient("/play/abc-123/")).toBe(true);
    expect(isClient("/play/abc-123/extra")).toBe(false);

    expect(getRemoteHostIDFromPathname("/play/abc-123")).toBe("abc-123");
    expect(getRemoteHostIDFromPathname("/play/abc-123/")).toBe("abc-123");
    expect(getRemoteHostIDFromPathname("/settings/")).toBeNull();
  });

  it("identifies active game routes accurately", () => {
    expect(isGameRoute("/")).toBe(true);
    expect(isGameRoute("/play/abc-123")).toBe(true);
    expect(isGameRoute("/play/abc-123/")).toBe(true);
    expect(isGameRoute("/about")).toBe(false);
    expect(isGameRoute("/about/")).toBe(false);
    expect(isGameRoute("/settings")).toBe(false);
    expect(isGameRoute("/unknown")).toBe(false);
  });
});
