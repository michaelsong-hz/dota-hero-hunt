import { LogOut } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router";

import PlayerNameModal from "@/components/GameHost/PlayerNameModal";
import ConnectedPlayers from "@/components/GameShared/ConnectedPlayers";
import LobbyInvite from "@/components/GameShared/LobbyInvite";
import GameSettings from "@/components/GameShared/Settings";
import { resetApplication, visitLobbyPage } from "@/services/gameController";
import { useAppStore } from "@/stores/useAppStore";
import { useGameStore } from "@/stores/useGameStore";
import { isSinglePlayerMode, useSessionStore } from "@/stores/useSessionStore";
import ui from "@/styles/ui.module.css";
import { isClient } from "@/utils/utilities";
import styles from "./LobbyView.module.css";

function LobbyView() {
  const hostID = useSessionStore((state) => state.hostID);

  const isSingleP = isSinglePlayerMode(hostID);
  const clientMode = isClient();

  useEffect(() => {
    if (!isClient()) {
      visitLobbyPage(useGameStore.getState().gameSettings);
    }

    return () => {
      useAppStore.getState().setIsInviteLinkCopied(false);
    };
  }, []);

  return (
    <div className={styles.wrapper}>
      <PlayerNameModal />

      {clientMode && (
        <div className={styles.disconnectRow}>
          <Link
            to="/"
            className={`${ui.button} ${ui.buttonDanger}`}
            onClick={resetApplication}
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Disconnect</span>
          </Link>
        </div>
      )}

      <div className={styles.panels}>
        <div
          className={styles.playersSlot}
          data-open={!isSingleP}
          inert={isSingleP || undefined}
        >
          <div className={styles.playersSlotInner}>
            <ConnectedPlayers />
          </div>
        </div>
        <div className={styles.innerPanels}>
          <LobbyInvite />
          <GameSettings />
        </div>
      </div>
    </div>
  );
}

export default LobbyView;
