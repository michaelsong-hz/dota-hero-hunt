/// <reference lib="webworker" />

import { clientsClaim } from "workbox-core";
import {
  createHandlerBoundToURL,
  type PrecacheEntry,
  precacheAndRoute,
} from "workbox-precaching";
import { registerRoute } from "workbox-routing";

import { heroList } from "@/utils/HeroList";
import { soundEffectList } from "@/utils/SoundEffectList";
import { getIconPath, prependCDN } from "@/utils/utilities";

declare const self: ServiceWorkerGlobalScope;

clientsClaim();

precacheAndRoute(self.__WB_MANIFEST);

const baseUrl = import.meta.env.BASE_URL.endsWith("/")
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;
const fileExtensionRegexp = /\/[^/?]+\.[^/]+$/;

registerRoute(
  ({ request, url }: { request: Request; url: URL }) => {
    if (request.mode !== "navigate") {
      return false;
    }
    if (url.pathname.startsWith("/_")) {
      return false;
    }
    if (url.pathname.match(fileExtensionRegexp)) {
      return false;
    }
    return true;
  },
  createHandlerBoundToURL(`${baseUrl}index.html`),
);

// Only precache CDN hero icons and sounds when VITE_CDN_URL is configured
if ((import.meta.env.VITE_CDN_URL ?? "").trim() !== "") {
  const targetsToCache: Array<PrecacheEntry | string> = [];
  for (const heroIcon of heroList) {
    targetsToCache.push({
      url: getIconPath(heroIcon.url),
      revision: "icons_1",
    });
  }
  for (const soundEffect of soundEffectList) {
    targetsToCache.push({
      url: prependCDN(soundEffect.url),
      revision: "sounds_1",
    });
  }
  precacheAndRoute(targetsToCache);
}

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
