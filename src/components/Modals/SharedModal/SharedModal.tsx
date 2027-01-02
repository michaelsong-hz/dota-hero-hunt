import { captureException, setContext } from "@sentry/react";
import { useNavigate } from "react-router";

import ErrorModal from "@/components/Modals/ErrorModal";
import { OtherErrorTypes, RegularModals } from "@/models/Modals";
import { PeerJSErrorTypes } from "@/models/PeerErrors";
import { resetApplication } from "@/services/gameController";
import { useAppStore } from "@/stores/useAppStore";
import ui from "@/styles/ui.module.css";

function SharedModal() {
  const navigate = useNavigate();
  const modalToShow = useAppStore((state) => state.modalToShow);

  const handleHide = () => {
    resetApplication();
  };

  const handleReturnHome = () => {
    resetApplication();
    navigate("/");
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  if (modalToShow === null || modalToShow === RegularModals.PLAYER_NAME_MODAL) {
    return null;
  }

  switch (modalToShow) {
    case PeerJSErrorTypes.BROWSER_INCOMPATIBLE:
      return (
        <ErrorModal
          title="Browser Multiplayer Error"
          bodyText={[
            "Sorry, your browser is incompatible with dotaherohunt.com's multiplayer features.",
            "Please try again on a different browser or device.",
          ]}
        />
      );
    case PeerJSErrorTypes.NETWORK:
      return (
        <ErrorModal
          title="Connection Lost"
          bodyText={[
            "The connection to the Dota Hero Hunt game coordinator has been lost, and the game session you were hosting has been terminated.",
            "Please check your internet connection, or try again later.",
          ]}
          isDismissible
        />
      );
    case PeerJSErrorTypes.SERVER_ERROR:
      return (
        <ErrorModal
          title="Error Contacting Game Coordinator"
          bodyText={[
            "Sorry, we were unable to contact the Dota Hero Hunt game coordinator.",
            "Please check your internet connection, or try again later.",
          ]}
          isDismissible
        />
      );
    case PeerJSErrorTypes.PEER_UNAVAILABLE:
      return (
        <ErrorModal
          title="Error Connecting to Game Session"
          bodyText={[
            "Sorry, we were unable to connect you to the game session.",
            "Either the person who invited you has closed their game, or the invite link you entered is incorrect. Please double check your invite link and try again.",
          ]}
          isDismissible
        />
      );
    case PeerJSErrorTypes.LOST_CONN_TO_HOST:
      return (
        <ErrorModal
          title="Lost Connection to Host"
          bodyText={[
            "Sorry, it looks like we lost the connection to the host of this game.",
            "Either the person who invited you has closed their game, or one of your internet connections is unstable.",
          ]}
          isDismissible
        />
      );
    case OtherErrorTypes.HOST_DISCONNECTED:
      return (
        <ErrorModal
          title="Game Over"
          bodyText={["The host has disconnected from the game."]}
        />
      );
    case OtherErrorTypes.PEER_JS_SERVER_DISCONNECTED:
      return (
        <ErrorModal
          title="Lost Connection to Server"
          bodyText={[
            "The connection to the game server has been lost.",
            "Please check your internet connection, or try again later.",
          ]}
        />
      );
    case OtherErrorTypes.APP_VERSION_MISMATCH:
      return (
        <ErrorModal
          title="Application Version Mismatch"
          bodyText={[]}
          isDismissible
          footer={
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
                className={`${ui.button} ${ui.buttonSecondary}`}
                onClick={handleRefresh}
              >
                Refresh Page
              </button>
              <button
                type="button"
                className={`${ui.button} ${ui.buttonPrimary}`}
                onClick={handleHide}
              >
                Try Again
              </button>
            </>
          }
        />
      );
    default: {
      try {
        setContext("Unknown Modal", { modal: String(modalToShow) });
      } catch {
        // Ignore serialization failure
      }
      captureException(new Error("Tried to show an unknown modal"));

      return (
        <ErrorModal
          title="A Critical Error has Occurred"
          bodyText={[
            "Sorry! It looks like something went critically wrong, and dotaherohunt.com needs to restart. Please try your action again.",
          ]}
          footer={
            <button
              type="button"
              className={`${ui.button} ${ui.buttonPrimary}`}
              onClick={handleRefresh}
            >
              Reload Application
            </button>
          }
        />
      );
    }
  }
}

export default SharedModal;
