import { Link2, Share2, UserPlus, UserX } from "lucide-react";

import { startHosting, stopHosting } from "@/services/gameController";
import { useAppStore } from "@/stores/useAppStore";
import { isSinglePlayerMode, useSessionStore } from "@/stores/useSessionStore";
import ui from "@/styles/ui.module.css";
import {
  getClientInviteLink,
  getHostInviteLink,
  isClient,
} from "@/utils/utilities";
import styles from "./LobbyInvite.module.css";

function LobbyInvite() {
  const hostID = useSessionStore((state) => state.hostID);
  const isGeneratingLink = useSessionStore((state) => state.isGeneratingLink);
  const isInviteLinkCopied = useAppStore((state) => state.isInviteLinkCopied);
  const setIsInviteLinkCopied = useAppStore(
    (state) => state.setIsInviteLinkCopied,
  );

  const isSingleP = isSinglePlayerMode(hostID);
  const clientMode = isClient();

  const headingText =
    isSingleP && isGeneratingLink
      ? "Generating Invite Link..."
      : "Invite Your Friends";

  const getInviteLink = () =>
    clientMode ? getClientInviteLink() : getHostInviteLink(hostID);

  const handleShare = () => {
    void navigator
      .share?.({
        title: "Invite link for Dota Hero Hunt",
        text: "Let's play Dota Hero Hunt together!",
        url: getInviteLink(),
      })
      .catch(() => {
        // Ignore user-cancelled share sheets
      });
  };

  const handleCopy = () => {
    void navigator.clipboard
      ?.writeText(getInviteLink())
      .then(() => {
        setIsInviteLinkCopied(true);
      })
      .catch(() => {
        // Ignore clipboard errors in unsupported contexts
      });
  };

  return (
    <section className={`${ui.panel} ${styles.card}`}>
      <div className={styles.row}>
        <h2 className={styles.heading}>{headingText}</h2>
        <div
          key={isSingleP ? "single" : "multi"}
          className={`${styles.actions} ${styles.actionsFade}`}
        >
          {isSingleP ? (
            <button
              type="button"
              className={`${ui.button} ${ui.buttonSecondary}`}
              disabled={isGeneratingLink}
              onClick={startHosting}
            >
              <UserPlus size={16} aria-hidden="true" />
              <span>Generate Invite Link</span>
            </button>
          ) : (
            <>
              {!clientMode && (
                <button
                  type="button"
                  className={`${ui.button} ${ui.buttonDanger}`}
                  disabled={isGeneratingLink}
                  onClick={stopHosting}
                >
                  <UserX size={16} aria-hidden="true" />
                  <span>Stop Hosting</span>
                </button>
              )}
              {typeof navigator !== "undefined" &&
                typeof navigator.share === "function" && (
                  <button
                    type="button"
                    className={`${ui.button} ${ui.buttonSecondary}`}
                    onClick={handleShare}
                  >
                    <Share2 size={16} aria-hidden="true" />
                    <span>Share</span>
                  </button>
                )}
              <button
                type="button"
                className={`${ui.button} ${ui.buttonSecondary}`}
                onClick={handleCopy}
              >
                <Link2 size={16} aria-hidden="true" />
                <span>Copy Link</span>
              </button>
            </>
          )}
        </div>
      </div>

      <output
        className={styles.copiedHint}
        data-open={isInviteLinkCopied}
        aria-hidden={!isInviteLinkCopied}
      >
        {isInviteLinkCopied ? "Link copied to clipboard" : "\u00A0"}
      </output>
    </section>
  );
}

export default LobbyInvite;
