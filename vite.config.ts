import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(
  readFileSync(resolve(__dirname, "package.json"), "utf-8"),
) as { version: string; dependencies?: Record<string, string> };

function getAppVersion(): string {
  if (process.env.VITE_VERSION) {
    return process.env.VITE_VERSION;
  }
  if (process.env.CF_PAGES_BRANCH === "production") {
    return pkg.version;
  }
  if (process.env.CF_PAGES_BRANCH) {
    const parts = pkg.version.split(".");
    if (parts.length === 3) {
      const patch = Number.parseInt(parts[2], 10);
      if (!Number.isNaN(patch)) {
        return `${parts[0]}.${parts[1]}.${patch + 1}`;
      }
    }
  }
  return pkg.version;
}

function getBuildEnv(): string {
  if (process.env.VITE_BUILD_ENV) {
    return process.env.VITE_BUILD_ENV;
  }
  if (process.env.CF_PAGES_BRANCH === "production") {
    return "production";
  }
  if (process.env.CF_PAGES_BRANCH) {
    return "preview";
  }
  return "development";
}

interface PackageMeta {
  name?: string;
  version?: string;
  license?: string | { type?: string };
  homepage?: string;
  repository?: string | { url?: string };
  dependencies?: Record<string, string>;
}

function collectRuntimePackages(): string[] {
  const nodeModulesDir = resolve(__dirname, "node_modules");
  const visited = new Set<string>();
  const queue = Object.keys(pkg.dependencies ?? {});
  const entries: string[] = [];

  while (queue.length > 0) {
    const depName = queue.shift();
    if (!depName || visited.has(depName)) continue;
    visited.add(depName);

    const depDir = join(nodeModulesDir, depName);
    const depPkgPath = join(depDir, "package.json");
    if (!existsSync(depPkgPath)) continue;

    let meta: PackageMeta;
    try {
      meta = JSON.parse(readFileSync(depPkgPath, "utf-8")) as PackageMeta;
    } catch {
      continue;
    }

    const license =
      typeof meta.license === "string"
        ? meta.license
        : (meta.license?.type ?? "See repository for license");
    const repoUrl =
      typeof meta.repository === "string"
        ? meta.repository
        : (meta.repository?.url ?? meta.homepage ?? "");
    const cleanUrl = repoUrl
      .replace(/^git\+/, "")
      .replace(/\.git$/, "")
      .replace(/^ssh:\/\/git@github\.com\//, "https://github.com/");

    let licenseText = "";
    try {
      const files = readdirSync(depDir);
      const licenseFile = files.find((file) =>
        /^(licen[sc]e|copying|notice)/i.test(file),
      );
      if (licenseFile) {
        licenseText = readFileSync(join(depDir, licenseFile), "utf-8").trim();
      }
    } catch {
      // Ignore unreadable license files
    }

    const header = [
      meta.name ?? depName,
      `${meta.version ?? "unknown"}${cleanUrl ? ` <${cleanUrl}>` : ""}`,
      `${license}`,
    ].join("\n");

    entries.push(licenseText ? `${header}\n\n${licenseText}` : header);

    for (const transitive of Object.keys(meta.dependencies ?? {})) {
      if (!visited.has(transitive)) {
        queue.push(transitive);
      }
    }
  }

  return entries;
}

function generateAttributionsText(): string {
  const entries = collectRuntimePackages();
  return `${entries.join("\n\n******************************\n\n")}\n`;
}

function attributionsPlugin(): Plugin {
  let cached: string | null = null;
  const getText = () => {
    if (cached === null) {
      cached = generateAttributionsText();
    }
    return cached;
  };

  return {
    name: "dota-hero-hunt-attributions",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === "/attributions.txt") {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.end(getText());
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "attributions.txt",
        source: getText(),
      });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    attributionsPlugin(),
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src",
      filename: "service-worker.ts",
      injectRegister: false,
      manifest: false,
      injectManifest: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(getAppVersion()),
    __BUILD_ENV__: JSON.stringify(getBuildEnv()),
  },
  build: {
    outDir: "dist",
    sourcemap: process.env.GENERATE_SOURCEMAP === "false" ? false : "hidden",
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
  },
});
