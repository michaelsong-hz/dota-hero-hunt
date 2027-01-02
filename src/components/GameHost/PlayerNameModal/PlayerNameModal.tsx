import { X } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";

import styles from "@/components/Modals/Modal.module.css";
import { RegularModals } from "@/models/Modals";
import { submitPlayerName } from "@/services/gameController";
import { useAppStore } from "@/stores/useAppStore";
import { useGameStore } from "@/stores/useGameStore";
import ui from "@/styles/ui.module.css";
import { closeDialogAnimated, openDialog } from "@/utils/topLayerAnimation";

enum PlayerNameErrors {
  NONE,
  EMPTY,
  TAKEN,
}

function PlayerNameModal() {
  const players = useGameStore((state) => state.players);
  const playerName = useAppStore((state) => state.playerName);
  const modalToShow = useAppStore((state) => state.modalToShow);
  const closeModal = useAppStore((state) => state.closeModal);

  const isOpen = modalToShow === RegularModals.PLAYER_NAME_MODAL;

  const [wasNameSetOnOpen, setWasNameSetOnOpen] = useState(playerName !== "");
  const [errorState, setErrorState] = useState(PlayerNameErrors.NONE);
  const [typedPlayerName, setTypedPlayerName] = useState(playerName);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevIsOpenRef = useRef(false);
  const pointerDownOnBackdropRef = useRef(false);
  const titleId = useId();
  const inputId = useId();
  const errorId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !prevIsOpenRef.current) {
      setWasNameSetOnOpen(playerName !== "");
      setTypedPlayerName(playerName);
      setErrorState(PlayerNameErrors.NONE);
      openDialog(dialog);
      inputRef.current?.focus();
    } else if (!isOpen && dialog.open) {
      void closeDialogAnimated(dialog);
    }

    prevIsOpenRef.current = isOpen;
  }, [isOpen, playerName]);

  useEffect(() => {
    return () => {
      const appState = useAppStore.getState();
      if (appState.modalToShow === RegularModals.PLAYER_NAME_MODAL) {
        appState.closeModal();
      }
    };
  }, []);

  const validateName = (value: string): boolean => {
    const trimmed = value.trim();
    if (trimmed === "") {
      setErrorState(PlayerNameErrors.EMPTY);
      return false;
    }

    for (const existingPlayerName of Object.keys(players)) {
      if (playerName !== existingPlayerName && trimmed === existingPlayerName) {
        setErrorState(PlayerNameErrors.TAKEN);
        return false;
      }
    }

    return true;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (validateName(typedPlayerName)) {
      submitPlayerName(typedPlayerName.trim());
    }
  };

  const handleCancel = () => {
    closeModal();
  };

  let feedback = "";
  if (errorState === PlayerNameErrors.EMPTY) {
    feedback = "Please enter a player name.";
  } else if (errorState === PlayerNameErrors.TAKEN) {
    feedback =
      "This player name has already been taken. Please choose a different name.";
  }

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Backdrop click mirrors Escape dismissal handled by onCancel
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        handleCancel();
      }}
      onPointerDown={(event) => {
        pointerDownOnBackdropRef.current = event.target === dialogRef.current;
      }}
      onClick={(event) => {
        if (
          event.target === dialogRef.current &&
          pointerDownOnBackdropRef.current
        ) {
          pointerDownOnBackdropRef.current = false;
          handleCancel();
        }
      }}
      onClose={() => {
        if (isOpen) {
          closeModal();
        }
      }}
    >
      <form onSubmit={handleSubmit}>
        <div className={styles.header}>
          <h1 id={titleId} className={styles.title}>
            Set Your Player Name
          </h1>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close modal"
            onClick={handleCancel}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.body}>
          {!wasNameSetOnOpen && (
            <p>
              To invite your friends to play with you, you first need to set a
              player name.
            </p>
          )}
          <div>
            <label htmlFor={inputId} className={styles.fieldLabel}>
              Player name
            </label>
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              autoComplete="nickname"
              placeholder="Enter your name"
              value={typedPlayerName}
              aria-invalid={errorState !== PlayerNameErrors.NONE}
              aria-describedby={
                errorState !== PlayerNameErrors.NONE ? errorId : undefined
              }
              className={`${ui.input} ${
                errorState !== PlayerNameErrors.NONE ? ui.inputInvalid : ""
              }`}
              onChange={(event) => {
                setErrorState(PlayerNameErrors.NONE);
                setTypedPlayerName(event.target.value);
              }}
            />
            {feedback && (
              <p id={errorId} className={ui.errorText} role="alert">
                {feedback}
              </p>
            )}
          </div>
        </div>

        <div className={styles.footer}>
          <button
            type="button"
            className={`${ui.button} ${ui.buttonSecondary}`}
            onClick={handleCancel}
          >
            Cancel
          </button>
          <button type="submit" className={`${ui.button} ${ui.buttonPrimary}`}>
            {!wasNameSetOnOpen ? "Continue" : "Submit"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default PlayerNameModal;
