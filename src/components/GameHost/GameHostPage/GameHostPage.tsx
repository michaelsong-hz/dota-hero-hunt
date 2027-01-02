import { useEffect } from "react";

import GamePage from "@/components/GameShared/GamePage";
import { startGame } from "@/services/gameController";

function GameHostPage() {
  useEffect(() => {
    startGame();
  }, []);

  return <GamePage />;
}

export default GameHostPage;
