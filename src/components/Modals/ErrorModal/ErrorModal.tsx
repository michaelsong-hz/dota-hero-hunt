import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { useNavigate } from "react-router";

import { resetApplication } from "@/services/gameController";
import { useAppStore } from "@/stores/useAppStore";
import ui from "@/styles/ui.module.css";
import { closeDialogAnimated, openDialog } from "@/utils/topLayerAnimation";
import styles from "../Modal.module.css";

type ErrorModalFooterActions = {
  handleHide: () => void;
  handleReturnHome: () => void;
};

type ErrorModalProps = {
  title: string;
  bodyText: string[];
  isDismissible?: boolean;
  footer?: ReactNode | ((actions: ErrorModalFooterActions) => ReactNode);
};

function ErrorModal({
  title,
  bodyText,
  isDismissible = false,
  footer,
}: ErrorModalProps) {
  const navigate = useNavigate();
  const modalCustomMessage = useAppStore((state) => state.modalCustomMessage);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pointerDownOnBackdropRef = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog) {
      openDialog(dialog);
    }
    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  const runAfterClose = (action: () => void) => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      void closeDialogAnimated(dialog).then(action);
      return;
    }
    action();
  };

  const handleHide = () => {
    runAfterClose(resetApplication);
  };

  const handleReturnHome = () => {
    runAfterClose(() => {
      resetApplication();
      navigate("/");
    });
  };

  const paragraphs = [...modalCustomMessage, ...bodyText];

  const renderFooter = () => {
    if (typeof footer === "function") {
      return footer({ handleHide, handleReturnHome });
    }
    if (footer) {
      return footer;
    }
    if (!isDismissible) {
      return (
        <button
          type="button"
          data-autofocus=""
          className={`${ui.button} ${ui.buttonPrimary}`}
          onClick={handleReturnHome}
        >
          Return to Home Page
        </button>
      );
    }
    return (
      <>
        <button
          type="button"
          className={`${ui.button} ${ui.buttonSecondary}`}
          onClick={handleReturnHome}
        >
          Return to Home Page
        </button>
        <button
          type="button"
          data-autofocus=""
          className={`${ui.button} ${ui.buttonPrimary}`}
          onClick={handleHide}
        >
          Try Again
        </button>
      </>
    );
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Backdrop click mirrors Escape dismissal handled by onCancel
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (isDismissible) {
          handleHide();
        }
      }}
      onPointerDown={(event) => {
        pointerDownOnBackdropRef.current = event.target === dialogRef.current;
      }}
      onClick={(event) => {
        if (
          isDismissible &&
          event.target === dialogRef.current &&
          pointerDownOnBackdropRef.current
        ) {
          pointerDownOnBackdropRef.current = false;
          handleHide();
        }
      }}
    >
      <div className={styles.header}>
        <h1 id={titleId} className={styles.title}>
          {title}
        </h1>
        {isDismissible && (
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close modal"
            onClick={handleHide}
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className={styles.body}>
        {paragraphs.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </div>
      <div className={styles.footer}>{renderFooter()}</div>
    </dialog>
  );
}

export default ErrorModal;
