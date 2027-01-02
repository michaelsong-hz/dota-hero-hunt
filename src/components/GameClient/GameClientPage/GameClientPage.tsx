import ConnectionView from "@/components/GameClient/ConnectionView";
import GamePage from "@/components/GameShared/GamePage";
import LobbyView from "@/components/GameShared/LobbyView";
import { GameStatus } from "@/models/GameStatus";
import { useGameStore } from "@/stores/useGameStore";
import { useSessionStore } from "@/stores/useSessionStore";

function GameClientPage() {
  const remoteHostID = useSessionStore((state) => state.remoteHostID);
  const gameStatus = useGameStore((state) => state.gameStatus);

  if (remoteHostID === null) {
    return (
      <div className="page-enter">
        <ConnectionView />
      </div>
    );
  }

  if (gameStatus === GameStatus.LOBBY) {
    return (
      <div className="page-enter">
        <LobbyView />
      </div>
    );
  }

  return (
    <div className="page-enter">
      <GamePage />
    </div>
  );
}

export default GameClientPage;
