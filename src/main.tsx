import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/rajdhani/600.css";
import "@fontsource/rajdhani/700.css";
import "@/styles/tokens.css";
import "@/styles/global.css";

import { browserTracingIntegration, init } from "@sentry/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { audioService } from "@/services/audioService";
import { setupThemeListeners } from "@/stores/useAppStore";
import { initTouchDetection } from "@/utils/touch";
import { getAppVersion } from "@/utils/utilities";
import App from "./App";

if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  void import("@oddbird/popover-polyfill");
}

function getSentryEnv(): string {
  return import.meta.env.VITE_BUILD_ENV ?? __BUILD_ENV__;
}

if (import.meta.env.PROD) {
  const version = getAppVersion();
  const environment = getSentryEnv();

  init({
    dsn: "https://a2a3f71a08d2493a9577082e08d93939@o468033.ingest.sentry.io/5495363",
    integrations: [browserTracingIntegration()],
    tracesSampleRate: 1.0,
    release: version,
    environment,
    ignoreErrors: [
      // Ignore errors thrown by Safari when the share action is cancelled
      "AbortError: Abort due to cancellation of share.",
    ],
  });
}

setupThemeListeners();
initTouchDetection();
audioService.init();

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
