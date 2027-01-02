import { Loader2, LogIn } from "lucide-react";
import { type FormEvent, useId } from "react";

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

  const inputId = useId();
  const errorId = useId();

  const handleJoin = (event: FormEvent) => {
    event.preventDefault();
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
            aria-invalid={isNameTaken}
            aria-describedby={isNameTaken ? errorId : undefined}
            className={`${ui.input} ${styles.input} ${
              isNameTaken ? ui.inputInvalid : ""
            }`}
            onChange={(event) => updateClientPlayerName(event.target.value)}
          />
          {isNameTaken && (
            <p id={errorId} className={ui.errorText} role="alert">
              This player name has already been taken. Please choose a different
              name.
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
