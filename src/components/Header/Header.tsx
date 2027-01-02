import { Monitor, Moon, Sun, Volume2, VolumeX } from "lucide-react";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Link, useLocation } from "react-router";

import HeroHuntIcon from "@/images/HeroHuntIcon.svg";
import type { ThemePreference } from "@/models/ApplicationSettings";
import { useAppStore } from "@/stores/useAppStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { GlobalConstants } from "@/utils/constants";
import { closePopoverAnimated, openPopover } from "@/utils/topLayerAnimation";
import { normalizePathname } from "@/utils/utilities";
import styles from "./Header.module.css";

function Header() {
  const volume = useAppStore((state) => state.volume);
  const setVolume = useAppStore((state) => state.setVolume);
  const themePreference = useAppStore((state) => state.themePreference);
  const systemTheme = useAppStore((state) => state.systemTheme);
  const systemThemeSupported = useAppStore(
    (state) => state.systemThemeSupported,
  );
  const setThemePreference = useAppStore((state) => state.setThemePreference);
  const remoteHostID = useSessionStore((state) => state.remoteHostID);

  const location = useLocation();
  const volumePopoverId = useId();
  const volumeBtnRef = useRef<HTMLButtonElement>(null);
  const volumePopoverRef = useRef<HTMLDivElement>(null);
  const lastNonZeroVolumeRef = useRef(volume > 0 ? volume : 30);
  const [isVolumeOpen, setIsVolumeOpen] = useState(false);

  const rootPath = remoteHostID !== null ? `/play/${remoteHostID}` : "/";
  const normalizedPathname = normalizePathname(location.pathname);
  const isAboutActive = normalizedPathname === "/about";

  const closeVolumePopover = useCallback(() => {
    const popover = volumePopoverRef.current;
    setIsVolumeOpen(false);
    if (popover) {
      void closePopoverAnimated(popover);
    }
  }, []);

  const handleToggleVolumePopover = () => {
    const popover = volumePopoverRef.current;
    if (!popover) return;

    if (isVolumeOpen) {
      closeVolumePopover();
    } else {
      openPopover(popover);
      setIsVolumeOpen(true);
    }
  };

  useEffect(() => {
    if (!isVolumeOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (
        volumePopoverRef.current?.contains(target) ||
        volumeBtnRef.current?.contains(target)
      ) {
        return;
      }
      closeVolumePopover();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeVolumePopover();
        volumeBtnRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isVolumeOpen, closeVolumePopover]);

  const handleVolumeChange = (nextVolume: number) => {
    if (nextVolume > 0) {
      lastNonZeroVolumeRef.current = nextVolume;
    }
    setVolume(nextVolume);
  };

  const handleToggleMute = () => {
    if (volume > 0) {
      lastNonZeroVolumeRef.current = volume;
      setVolume(0);
    } else {
      setVolume(lastNonZeroVolumeRef.current || 30);
    }
  };

  const systemResolvedLabel = systemThemeSupported
    ? `System theme (currently ${systemTheme})`
    : "System theme";

  const themeOptions: Array<{
    value: ThemePreference;
    label: string;
    icon: typeof Sun;
  }> = systemThemeSupported
    ? [
        { value: "light", label: "Light theme", icon: Sun },
        { value: "system", label: systemResolvedLabel, icon: Monitor },
        { value: "dark", label: "Dark theme", icon: Moon },
      ]
    : [
        { value: "light", label: "Light theme", icon: Sun },
        { value: "dark", label: "Dark theme", icon: Moon },
      ];

  const activeThemeIndex = Math.max(
    0,
    themeOptions.findIndex((option) => option.value === themePreference),
  );

  return (
    <header className={styles.header}>
      <nav className={styles.inner} aria-label="Primary navigation">
        <div className={styles.brandGroup}>
          <Link
            to={rootPath}
            className={styles.brand}
            onClick={
              rootPath === normalizedPathname
                ? (event) => event.preventDefault()
                : undefined
            }
          >
            <img
              alt="Dota Hero Hunt logo"
              width={30}
              height={30}
              src={HeroHuntIcon}
              className={styles.brandLogo}
            />
            <span className={styles.brandText}>Dota Hero Hunt</span>
          </Link>
          <div className={styles.navLinks}>
            <Link
              to="/about"
              className={`${styles.navLink} ${isAboutActive ? styles.navLinkActive : ""}`}
              aria-current={isAboutActive ? "page" : undefined}
              onClick={
                isAboutActive ? (event) => event.preventDefault() : undefined
              }
            >
              About
            </Link>
          </div>
        </div>

        <div className={styles.controls}>
          <button
            ref={volumeBtnRef}
            type="button"
            className={`${styles.iconButton} ${styles.volumeTrigger}`}
            aria-label="Adjust sound volume"
            aria-expanded={isVolumeOpen}
            aria-controls={volumePopoverId}
            title="Sound volume"
            onClick={handleToggleVolumePopover}
          >
            {volume > 0 ? (
              <Volume2 size={18} aria-hidden="true" />
            ) : (
              <VolumeX size={18} aria-hidden="true" />
            )}
          </button>

          <div
            ref={volumePopoverRef}
            id={volumePopoverId}
            popover="manual"
            className={styles.volumePopover}
          >
            <div className={styles.volumeHeader}>
              <label htmlFor={`${volumePopoverId}-slider`}>Volume</label>
              <span className={styles.volumeValue}>{volume}%</span>
            </div>
            <div className={styles.volumeRow}>
              <button
                type="button"
                className={styles.volumeMuteBtn}
                onClick={handleToggleMute}
                aria-label={volume > 0 ? "Mute audio" : "Unmute audio"}
              >
                {volume > 0 ? (
                  <Volume2 size={16} aria-hidden="true" />
                ) : (
                  <VolumeX size={16} aria-hidden="true" />
                )}
              </button>
              <input
                id={`${volumePopoverId}-slider`}
                type="range"
                min={0}
                max={100}
                step={GlobalConstants.VOLUME_STEP}
                value={volume}
                onChange={(event) =>
                  handleVolumeChange(Number.parseInt(event.target.value, 10))
                }
                className={styles.volumeSlider}
              />
            </div>
          </div>

          <fieldset
            className={styles.themeToggle}
            style={
              {
                margin: 0,
                minInlineSize: "auto",
                "--theme-index": activeThemeIndex,
              } as CSSProperties
            }
            aria-label="Color theme"
          >
            <span className={styles.themeIndicator} aria-hidden="true" />
            {themeOptions.map((option) => {
              const Icon = option.icon;
              const isSelected = themePreference === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-label={option.label}
                  aria-pressed={isSelected}
                  title={option.label}
                  className={`${styles.themeOption} ${
                    isSelected ? styles.themeOptionActive : ""
                  }`}
                  onClick={() => setThemePreference(option.value)}
                >
                  <Icon size={15} aria-hidden="true" />
                </button>
              );
            })}
          </fieldset>
        </div>
      </nav>
    </header>
  );
}

export default Header;
