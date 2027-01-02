import { useMemo } from "react";
import { createPortal } from "react-dom";
import { Route, Routes, useLocation } from "react-router";

import AboutPage from "@/components/AboutPage";
import GameClientPage from "@/components/GameClient/GameClientPage";
import GameHostPage from "@/components/GameHost/GameHostPage";
import HeroIconWinning from "@/components/GameShared/HeroIconWinning";
import LobbyView from "@/components/GameShared/LobbyView";
import NotFoundPage from "@/components/NotFoundPage";
import { GameStatus } from "@/models/GameStatus";
import { useGameStore } from "@/stores/useGameStore";
import { isGameRoute } from "@/utils/utilities";
import { buildWinParticles, type WinParticle } from "@/utils/winParticles";

function AppRoutes() {
  const location = useLocation();
  const gameStatus = useGameStore((state) => state.gameStatus);

  const winningIcons = useMemo<WinParticle[]>(() => {
    if (gameStatus !== GameStatus.FINISHED) {
      return [];
    }
    const boardHeroes = useGameStore.getState().currentHeroes.flat();
    return buildWinParticles(
      boardHeroes,
      window.innerWidth || 1024,
      window.innerHeight || 800,
    );
  }, [gameStatus]);

  return (
    <>
      {winningIcons.length > 0 &&
        isGameRoute(location.pathname) &&
        typeof document !== "undefined" &&
        createPortal(
          <div aria-hidden="true">
            {winningIcons.map((item) => (
              <HeroIconWinning
                key={item.id}
                src={item.src}
                left={item.left}
                delay={item.delay}
              />
            ))}
          </div>,
          document.body,
        )}
      <div key={location.pathname} className="page-enter">
        <Routes location={location}>
          <Route path="/play/:remoteHostID" element={<GameClientPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/settings" element={<LobbyView />} />
          <Route path="/" element={<GameHostPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>
    </>
  );
}

export default AppRoutes;
