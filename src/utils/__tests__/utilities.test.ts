import { describe, expect, it } from "vitest";

import {
  GameSettingErrors,
  type GameSettings,
  GridSizeTypes,
  gridSizes,
} from "@/models/GameSettingsType";
import { checkForSettingsErrors } from "@/utils/utilities";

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
