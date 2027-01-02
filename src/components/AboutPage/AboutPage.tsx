import HeroHuntIcon from "@/images/HeroHuntIcon.svg";
import { InstallStatus } from "@/models/InstallStatus";
import { useAppStore } from "@/stores/useAppStore";
import ui from "@/styles/ui.module.css";
import { getAppVersion } from "@/utils/utilities";
import styles from "./AboutPage.module.css";

function AboutPage() {
  const installStatus = useAppStore((state) => state.installStatus);

  let statusLabel = "Checking";
  let statusBadgeClass = ui.badge;
  let statusDescription = <p>Checking Dota Hero Hunt installation status...</p>;

  switch (installStatus) {
    case InstallStatus.INSTALLING:
      statusLabel = "Installing";
      statusBadgeClass = `${ui.badge} ${ui.badgeGold}`;
      statusDescription = (
        <p>
          Downloading assets for Dota Hero Hunt to optimize your gameplay
          experience...
        </p>
      );
      break;
    case InstallStatus.INSTALLED:
      statusLabel = "Installed";
      statusDescription = (
        <p>
          Assets for Dota Hero Hunt have been saved for offline use, allowing
          you to play in single player mode without an internet connection. This
          takes up approximately 3 MB of device space. This also speeds up the
          performance of Dota Hero Hunt when loading hero icons between rounds.
        </p>
      );
      break;
    case InstallStatus.NOT_SUPPORTED:
      statusLabel = "Not Supported";
      statusBadgeClass = `${ui.badge} ${ui.badgeGold}`;
      statusDescription = (
        <div className={styles.paragraphGroup}>
          <p>
            Dota Hero Hunt would like to save some files in your browser so that
            you can play in single player mode without an internet connection,
            and to speed up the performance of Dota Hero Hunt when loading hero
            icons between rounds. This takes up approximately 3 MB of device
            space.
          </p>
          <p>
            Your current browser does not support this (or you are running a
            development build). To take advantage of this feature, try turning
            off incognito or private mode, or using the latest version of
            Firefox or Google Chrome.
          </p>
        </div>
      );
      break;
    case InstallStatus.ERROR:
      statusLabel = "Error";
      statusBadgeClass = `${ui.badge} ${ui.badgeDanger}`;
      statusDescription = (
        <p>
          An error was encountered while saving assets for Dota Hero Hunt on
          this device.
        </p>
      );
      break;
    default:
      break;
  }

  return (
    <div className={styles.container}>
      <section className={`${ui.panel} ${styles.card}`}>
        <div className={styles.titleRow}>
          <img
            alt="Dota Hero Hunt logo"
            width={56}
            height={56}
            src={HeroHuntIcon}
            className={styles.logo}
          />
          <div>
            <h1 className={styles.title}>About Dota Hero Hunt</h1>
            <p className={styles.versionTag}>Version {getAppVersion()}</p>
          </div>
        </div>

        <div className={styles.paragraphGroup}>
          <p>
            First seen in The International 10 Battle Pass, Dota Hero Hunt is a
            recreation of the beloved Dota minigame which you can play anywhere,
            anytime!
          </p>
          <p>
            All hero icons and sounds are from the video game{" "}
            <a
              className={styles.link}
              target="_blank"
              href="https://www.dota2.com"
              rel="noreferrer"
            >
              Dota 2
            </a>{" "}
            by{" "}
            <a
              className={styles.link}
              target="_blank"
              href="https://www.valvesoftware.com"
              rel="noreferrer"
            >
              Valve
            </a>
            .
          </p>
        </div>
      </section>

      <section className={`${ui.panel} ${styles.card}`}>
        <h2 className={styles.sectionTitle}>
          Installation Status
          <span className={statusBadgeClass}>{statusLabel}</span>
        </h2>
        {statusDescription}
      </section>

      <section className={`${ui.panel} ${styles.card}`}>
        <h2 className={styles.sectionTitle}>Licensing Information</h2>
        <div className={styles.paragraphGroup}>
          <p>
            Dota Hero Hunt is licensed under the GNU Affero General Public
            License. You can view the{" "}
            <a
              className={styles.link}
              target="_blank"
              href="https://raw.githubusercontent.com/michaelsong-hz/dota-hero-hunt/main/NOTICE"
              rel="noreferrer"
            >
              copyright notice
            </a>{" "}
            and{" "}
            <a
              className={styles.link}
              target="_blank"
              href="https://github.com/michaelsong-hz/dota-hero-hunt/blob/main/LICENSE.md"
              rel="noreferrer"
            >
              license
            </a>{" "}
            on GitHub, along with the{" "}
            <a
              className={styles.link}
              target="_blank"
              href="https://github.com/michaelsong-hz/dota-hero-hunt"
              rel="noreferrer"
            >
              source code
            </a>
            .
          </p>
          <p>
            Dota Hero Hunt also uses libraries made freely available to the
            community. Attributions can be viewed at{" "}
            <a
              className={styles.link}
              target="_blank"
              href="/attributions.txt"
              rel="noreferrer"
            >
              attributions.txt
            </a>
            .
          </p>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;
