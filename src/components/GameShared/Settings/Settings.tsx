import { Crosshair, Infinity as InfinityIcon, Tag } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { useNavigate } from "react-router";

import {
  GameSettingErrors,
  GridSizeTypes,
  gridSizes,
} from "@/models/GameSettingsType";
import {
  modifyGameSettings,
  openPlayerNameModal,
  saveGameSettings,
} from "@/services/gameController";
import { useGameStore } from "@/stores/useGameStore";
import { useSessionStore } from "@/stores/useSessionStore";
import ui from "@/styles/ui.module.css";
import { checkForSettingsErrors, isClient } from "@/utils/utilities";
import styles from "./Settings.module.css";

const GRID_SIZE_OPTIONS: Array<{
  type: GridSizeTypes;
  label: string;
  dims: string;
}> = [
  {
    type: GridSizeTypes.SMALL,
    label: "Small",
    dims: `${gridSizes[GridSizeTypes.SMALL].rows}×${gridSizes[GridSizeTypes.SMALL].cols}`,
  },
  {
    type: GridSizeTypes.MEDIUM,
    label: "Medium",
    dims: `${gridSizes[GridSizeTypes.MEDIUM].rows}×${gridSizes[GridSizeTypes.MEDIUM].cols}`,
  },
  {
    type: GridSizeTypes.LARGE_SQUARE,
    label: "Large",
    dims: `${gridSizes[GridSizeTypes.LARGE_SQUARE].rows}×${gridSizes[GridSizeTypes.LARGE_SQUARE].cols}`,
  },
  {
    type: GridSizeTypes.LARGE,
    label: "Wide",
    dims: `${gridSizes[GridSizeTypes.LARGE].rows}×${gridSizes[GridSizeTypes.LARGE].cols}`,
  },
];

function GameSettings() {
  const navigate = useNavigate();

  const storeGameSettings = useGameStore((state) => state.gameSettings);
  const modifiedGameSettings = useGameStore(
    (state) => state.modifiedGameSettings,
  );
  const hostID = useSessionStore((state) => state.hostID);

  const [pointsToWinInvalid, setPointsToWinInvalid] = useState<string>();
  const [pointsToAdvanceInvalid, setPointsToAdvanceInvalid] =
    useState<string>();

  const showIconsId = useId();
  const pointsToWinId = useId();
  const pointsToWinErrorId = useId();
  const roundHeroesId = useId();
  const roundHeroesErrorId = useId();

  const disabled = isClient();
  const currentSettings = disabled ? storeGameSettings : modifiedGameSettings;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    const errors = checkForSettingsErrors(currentSettings);
    if (errors.length === 0) {
      saveGameSettings(currentSettings);
      navigate("/");
      return;
    }

    for (const [errorType, message] of errors) {
      if (errorType === GameSettingErrors.INVALID_POINTS_TO_WIN) {
        setPointsToWinInvalid(message);
      } else if (errorType === GameSettingErrors.INVALID_POINTS_TO_ADVANCE) {
        setPointsToAdvanceInvalid(message);
      }
    }
  };

  const handleShowTargetIconsChange = (checked: boolean) => {
    modifyGameSettings({
      ...currentSettings,
      showTargetIcons: checked,
    });
  };

  const handleGridChange = (gridSizeType: GridSizeTypes) => {
    modifyGameSettings({
      ...currentSettings,
      gridSize: gridSizeType,
      rows: gridSizes[gridSizeType].rows,
      columns: gridSizes[gridSizeType].cols,
    });
  };

  const handlePointsToWinChange = (raw: string | null) => {
    setPointsToWinInvalid(undefined);
    modifyGameSettings({
      ...currentSettings,
      targetTotalScore: raw ? Number.parseInt(raw, 10) : null,
    });
  };

  const handleRoundScoreChange = (raw: string) => {
    setPointsToAdvanceInvalid(undefined);
    modifyGameSettings({
      ...currentSettings,
      targetRoundScore: raw ? Number.parseInt(raw, 10) : null,
    });
  };

  const isEndless = currentSettings.targetTotalScore === null;

  return (
    <section className={`${ui.panel} ${styles.card}`}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.headerRow}>
          <div className={styles.headingGroup}>
            <h1 className={styles.heading}>Game Settings</h1>
            {disabled && <span className={ui.badge}>Read Only</span>}
          </div>

          <div className={styles.actions}>
            {hostID !== null && (
              <button
                type="button"
                className={`${ui.button} ${ui.buttonSecondary}`}
                onClick={openPlayerNameModal}
              >
                <Tag size={15} aria-hidden="true" />
                <span>Change Name</span>
              </button>
            )}
            <button
              type="submit"
              disabled={disabled}
              className={`${ui.button} ${ui.buttonPrimary}`}
            >
              <Crosshair size={16} aria-hidden="true" />
              <span>{disabled ? "Waiting to Start" : "Start Game"}</span>
            </button>
          </div>
        </div>

        <div className={styles.grid}>
          <div className={styles.fieldFull}>
            <span className={styles.fieldLabel}>Grid size</span>
            <fieldset
              className={styles.sizeSelector}
              aria-label="Grid size"
              disabled={disabled}
            >
              {GRID_SIZE_OPTIONS.map((option) => {
                const isSelected = currentSettings.gridSize === option.type;
                return (
                  <button
                    key={option.type}
                    type="button"
                    aria-pressed={isSelected}
                    disabled={disabled}
                    className={`${styles.sizeCard} ${
                      isSelected ? styles.sizeCardActive : ""
                    }`}
                    onClick={() => handleGridChange(option.type)}
                  >
                    <span className={styles.sizeName}>{option.label}</span>
                    <span className={styles.sizeMeta}>{option.dims}</span>
                  </button>
                );
              })}
            </fieldset>
          </div>

          <div>
            <label htmlFor={pointsToWinId} className={styles.fieldLabel}>
              Points to win
            </label>
            <div className={styles.pointsRow}>
              <input
                id={pointsToWinId}
                type="number"
                min={1}
                disabled={disabled}
                placeholder="Endless"
                value={
                  currentSettings.targetTotalScore === null ||
                  Number.isNaN(currentSettings.targetTotalScore)
                    ? ""
                    : String(currentSettings.targetTotalScore)
                }
                aria-invalid={Boolean(pointsToWinInvalid)}
                aria-describedby={
                  pointsToWinInvalid ? pointsToWinErrorId : undefined
                }
                className={`${ui.input} ${styles.pointsInput} ${
                  pointsToWinInvalid ? ui.inputInvalid : ""
                }`}
                onChange={(event) =>
                  handlePointsToWinChange(event.target.value)
                }
              />
              <button
                type="button"
                disabled={disabled}
                aria-label="Set endless score mode"
                aria-pressed={isEndless}
                title="Endless mode"
                className={`${styles.infinityBtn} ${
                  isEndless ? styles.infinityBtnActive : ""
                }`}
                onClick={() => handlePointsToWinChange(null)}
              >
                <InfinityIcon size={18} aria-hidden="true" />
              </button>
            </div>
            <div
              className={styles.errorDisclosure}
              data-open={Boolean(pointsToWinInvalid)}
              aria-hidden={!pointsToWinInvalid}
            >
              <div className={styles.errorDisclosureInner}>
                {pointsToWinInvalid ? (
                  <p
                    id={pointsToWinErrorId}
                    className={styles.errorAlert}
                    role="alert"
                  >
                    {pointsToWinInvalid}
                  </p>
                ) : (
                  <span className={styles.errorPlaceholder} aria-hidden="true">
                    &nbsp;
                  </span>
                )}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor={roundHeroesId} className={styles.fieldLabel}>
              Heroes per round
            </label>
            <input
              id={roundHeroesId}
              type="number"
              min={1}
              disabled={disabled}
              value={
                currentSettings.targetRoundScore === null ||
                Number.isNaN(currentSettings.targetRoundScore)
                  ? ""
                  : String(currentSettings.targetRoundScore)
              }
              aria-invalid={Boolean(pointsToAdvanceInvalid)}
              aria-describedby={
                pointsToAdvanceInvalid ? roundHeroesErrorId : undefined
              }
              className={`${ui.input} ${styles.pointsInput} ${
                pointsToAdvanceInvalid ? ui.inputInvalid : ""
              }`}
              onChange={(event) => handleRoundScoreChange(event.target.value)}
            />
            <div
              className={styles.errorDisclosure}
              data-open={Boolean(pointsToAdvanceInvalid)}
              aria-hidden={!pointsToAdvanceInvalid}
            >
              <div className={styles.errorDisclosureInner}>
                {pointsToAdvanceInvalid ? (
                  <p
                    id={roundHeroesErrorId}
                    className={styles.errorAlert}
                    role="alert"
                  >
                    {pointsToAdvanceInvalid}
                  </p>
                ) : (
                  <span className={styles.errorPlaceholder} aria-hidden="true">
                    &nbsp;
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className={styles.fieldFull}>
            <label htmlFor={showIconsId} className={styles.switchLabel}>
              <input
                id={showIconsId}
                type="checkbox"
                role="switch"
                aria-checked={currentSettings.showTargetIcons}
                disabled={disabled}
                checked={currentSettings.showTargetIcons}
                className={styles.switchInput}
                onChange={(event) =>
                  handleShowTargetIconsChange(event.target.checked)
                }
              />
              <span>Show target hero icons above the board</span>
            </label>
          </div>
        </div>
      </form>
    </section>
  );
}

export default GameSettings;
