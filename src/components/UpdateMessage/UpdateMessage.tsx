import { useEffect, useState } from "react";

import { InstallStatus } from "@/models/InstallStatus";
import { type SWConfig, SWRegistrationStatus } from "@/models/SWConfig";
import { register } from "@/serviceWorkerRegistration";
import { useAppStore } from "@/stores/useAppStore";
import styles from "./UpdateMessage.module.css";

function UpdateMessage() {
  const setInstallStatus = useAppStore((state) => state.setInstallStatus);

  const [swUpdateReady, setSWUpdateReady] = useState(false);
  const [swRegistration, setSWRegistration] =
    useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    const onSWEvent: SWConfig = (status, registration) => {
      setSWRegistration(registration ?? null);

      switch (status) {
        case SWRegistrationStatus.REGISTERED:
          setInstallStatus(InstallStatus.INSTALLING);
          break;
        case SWRegistrationStatus.SUCCESS:
          setInstallStatus(InstallStatus.INSTALLED);
          break;
        case SWRegistrationStatus.UPDATE_FOUND:
          setSWUpdateReady(true);
          break;
        case SWRegistrationStatus.NOT_SUPPORTED:
          setInstallStatus(InstallStatus.NOT_SUPPORTED);
          break;
        case SWRegistrationStatus.ERROR:
          setInstallStatus(InstallStatus.ERROR);
          break;
      }
    };

    register(onSWEvent);
  }, [setInstallStatus]);

  useEffect(() => {
    if (!swRegistration?.active) {
      return;
    }

    setInstallStatus(InstallStatus.INSTALLED);
    const pollForUpdates = setInterval(() => {
      void swRegistration.update();
    }, 3_600_000);

    return () => {
      clearInterval(pollForUpdates);
    };
  }, [setInstallStatus, swRegistration]);

  const handleReload = () => {
    setSWUpdateReady(false);
    const waitingWorker = swRegistration?.waiting;
    if (!waitingWorker || !("serviceWorker" in navigator)) {
      window.location.reload();
      return;
    }

    let reloaded = false;
    const reloadOnce = () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener("controllerchange", reloadOnce, {
      once: true,
    });
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
    setTimeout(reloadOnce, 1000);
  };

  if (!swUpdateReady) {
    return null;
  }

  return (
    <section
      aria-label="Application update"
      className={`${styles.banner} page-enter`}
    >
      <span role="status">An update for Dota Hero Hunt is available!</span>
      <button
        type="button"
        className={styles.reloadButton}
        onClick={handleReload}
      >
        Reload now
      </button>
    </section>
  );
}

export default UpdateMessage;
