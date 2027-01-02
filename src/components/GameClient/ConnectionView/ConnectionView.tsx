import { Loader2, LogIn } from "lucide-react";
import { type FormEvent, useId, useState } from "react";

import {
  startClientJoin,
  updateClientPlayerName,
} from "@/services/gameController";
import { useAppStore } from "@/stores/useAppStore";
import { useSessionStore } from "@/stores/useSessionStore";
import ui from "@/styles/ui.module.css";
import styles from "./ConnectionView.module.css";

function ConnectionView() {
  const playerName = useAppStore((state) => state.playerName);
  const isJoiningGame = useSessionStore((state) => state.isJoiningGame);
  const isNameTaken = useSessionStore((state) => state.isNameTaken);
  const [isNameEmpty, setIsNameEmpty] = useState(false);

  const inputId = useId();
  const errorId = useId();

  const hasError = isNameEmpty || isNameTaken;
  let errorMessage = "";
  if (isNameEmpty) {
    errorMessage = "Please enter a player name.";
  } else if (isNameTaken) {
    errorMessage =
      "This player name has already been taken. Please choose a different name.";
  }

  const handleJoin = (event: FormEvent) => {
    event.preventDefault();
    if (playerName.trim() === "") {
      setIsNameEmpty(true);
      return;
    }
    setIsNameEmpty(false);
    startClientJoin();
  };

  return (
    <section className={`${ui.panel} ${styles.card}`}>
      <h1 className={styles.heading}>Joining Game Session</h1>

      <form className={styles.form} onSubmit={handleJoin}>
        <div>
          <label htmlFor={inputId} className={styles.label}>
            Set your player name
          </label>
          <input
            id={inputId}
            type="text"
            autoComplete="nickname"
            placeholder="Enter your name"
            value={playerName}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : undefined}
            className={`${ui.input} ${styles.input} ${
              hasError ? ui.inputInvalid : ""
            }`}
            onChange={(event) => {
              setIsNameEmpty(false);
              updateClientPlayerName(event.target.value);
            }}
          />
          {hasError && (
            <p id={errorId} className={ui.errorText} role="alert">
              {errorMessage}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isJoiningGame}
          className={`${ui.button} ${ui.buttonPrimary} ${ui.buttonLg} ${styles.submitBtn}`}
        >
          {isJoiningGame ? (
            <>
              <Loader2
                size={18}
                className={styles.spinner}
                aria-hidden="true"
              />
              <span>Joining Game</span>
            </>
          ) : (
            <>
              <LogIn size={18} aria-hidden="true" />
              <span>Join Game</span>
            </>
          )}
        </button>
      </form>
    </section>
  );
}

export default ConnectionView;
