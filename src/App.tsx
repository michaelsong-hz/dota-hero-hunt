import { useEffect } from "react";
import { BrowserRouter } from "react-router";
import Header from "@/components/Header";
import SharedModal from "@/components/Modals/SharedModal";
import UpdateMessage from "@/components/UpdateMessage";
import AppRoutes from "@/Routes";
import { useSessionStore } from "@/stores/useSessionStore";

function App() {
  const hostID = useSessionStore((state) => state.hostID);
  const remoteHostID = useSessionStore((state) => state.remoteHostID);

  // Confirm before leaving when hosting or connected to a multiplayer game
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (hostID !== null || remoteHostID !== null) {
        event.preventDefault();
        event.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hostID, remoteHostID]);

  return (
    <>
      <UpdateMessage />
      <BrowserRouter>
        <SharedModal />
        <Header />
        <main>
          <AppRoutes />
        </main>
      </BrowserRouter>
    </>
  );
}

export default App;
