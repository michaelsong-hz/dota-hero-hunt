import { type SWConfig, SWRegistrationStatus } from "@/models/SWConfig";

const isLocalhost = Boolean(
  window.location.hostname === "localhost" ||
    window.location.hostname === "[::1]" ||
    window.location.hostname.match(
      /^127(?:\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3}$/,
    ),
);

function getServiceWorkerUrl(): string {
  const base = import.meta.env.BASE_URL.endsWith("/")
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${base}service-worker.js`;
}

function registerImp(swEvent: SWConfig): void {
  const swUrl = getServiceWorkerUrl();

  if (isLocalhost) {
    checkValidServiceWorker(swUrl, swEvent);
  } else {
    registerValidSW(swUrl, swEvent);
  }
}

export function register(swEvent: SWConfig): void {
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    const publicUrl = new URL(import.meta.env.BASE_URL, window.location.href);
    if (publicUrl.origin !== window.location.origin) {
      return;
    }

    if (document.readyState === "complete") {
      registerImp(swEvent);
    } else {
      window.addEventListener("load", () => {
        registerImp(swEvent);
      });
    }
  } else {
    swEvent(SWRegistrationStatus.NOT_SUPPORTED);
  }
}

function registerValidSW(swUrl: string, swEvent: SWConfig): void {
  navigator.serviceWorker
    .register(swUrl)
    .then((registration) => {
      swEvent(SWRegistrationStatus.REGISTERED, registration);
      if (registration.waiting && navigator.serviceWorker.controller) {
        swEvent(SWRegistrationStatus.UPDATE_FOUND, registration);
      }
      registration.onupdatefound = () => {
        const installingWorker = registration.installing;
        if (installingWorker == null) {
          return;
        }
        installingWorker.onstatechange = () => {
          if (installingWorker.state === "installed") {
            if (navigator.serviceWorker.controller) {
              swEvent(SWRegistrationStatus.UPDATE_FOUND, registration);
            } else {
              swEvent(SWRegistrationStatus.SUCCESS, registration);
            }
          }
        };
      };
    })
    .catch((error) => {
      console.error("Error during service worker registration:", error);
      swEvent(SWRegistrationStatus.ERROR);
    });
}

function checkValidServiceWorker(swUrl: string, swEvent: SWConfig): void {
  fetch(swUrl, {
    headers: { "Service-Worker": "script" },
  })
    .then((response) => {
      const contentType = response.headers.get("content-type");
      if (
        response.status === 404 ||
        (contentType != null && contentType.indexOf("javascript") === -1)
      ) {
        navigator.serviceWorker.ready.then((registration) => {
          registration.unregister().then(() => {
            window.location.reload();
          });
        });
      } else {
        registerValidSW(swUrl, swEvent);
      }
    })
    .catch(() => {
      console.log(
        "No internet connection found. App is running in offline mode.",
      );
    });
}

export function unregister(): void {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready
      .then((registration) => {
        registration.unregister();
      })
      .catch((error) => {
        console.error(error.message);
      });
  }
}
