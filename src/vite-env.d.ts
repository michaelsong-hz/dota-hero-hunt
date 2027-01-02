/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/info" />

declare const __APP_VERSION__: string;
declare const __BUILD_ENV__: string;

interface ImportMetaEnv {
  readonly VITE_VERSION?: string;
  readonly VITE_BUILD_ENV?: string;
  readonly VITE_CDN_URL?: string;
  readonly VITE_PEER_JS_HOST?: string;
  readonly VITE_PEER_JS_PORT?: string;
  readonly VITE_PEER_JS_PATH?: string;
  readonly VITE_DEV_CHEATS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
