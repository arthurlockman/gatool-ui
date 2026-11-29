import { defineConfig, transformWithOxc } from "vite";
import react from "@vitejs/plugin-react";
import jsconfigPaths from "vite-jsconfig-paths";
import { VitePWA } from "vite-plugin-pwa";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { previewProxy } from "./scripts/preview-proxy.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Treat all `.js` files under `src/` as JSX so we don't have to mass-rename
// the handful of legacy `.js` files that contain JSX (Handshake, appUpdates,
// fouls/foulsFTC, useNotifications, fetchLocal, generated/helpDocsHtml).
function jsAsJsx() {
  const root = path.resolve(__dirname, "src");
  return {
    name: "treat-src-js-as-jsx",
    enforce: "pre",
    async transform(code, id) {
      if (!id.startsWith(root)) return null;
      if (!id.endsWith(".js")) return null;
      return transformWithOxc(code, id, {
        lang: "jsx",
        jsx: { runtime: "automatic" },
      });
    },
  };
}

export default defineConfig({
  plugins: [
    jsAsJsx(),
    react(),
    jsconfigPaths(),
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src",
      filename: "service-worker.js",
      // We register the SW ourselves via src/serviceWorkerRegistration.js,
      // gated by ServiceWorkerContext. Don't let the plugin auto-inject.
      injectRegister: false,
      // We ship our own public/manifest.json — don't generate one.
      manifest: false,
      injectManifest: {
        // Keep precache list in line with what CRA precached: the JS/CSS/HTML
        // build output plus icons/manifest.
        globPatterns: ["**/*.{js,css,html,ico,png,svg,json}"],
        // Some bundles (especially with the help-docs HTML) can exceed the 2MB default.
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
      },
      devOptions: {
        // Don't run the SW in dev — matches CRA behaviour (SW only in prod).
        enabled: false,
      },
    }),
  ],
  // CRA-compat: serve from root, output to build/ (Azure SWA reads build/).
  base: "/",
  server: {
    port: 3000,
    open: false,
  },
  preview: {
    proxy: process.env.VITE_LOCAL_API_PROXY === "true"
      ? { "/__gatool_api": previewProxy }
      : undefined,
  },
  build: {
    outDir: "build",
    emptyOutDir: true,
    // Test iOS 12 on Cloudflare's beta branch; production remains on iPadOS 14.
    target: ["chrome111", "edge111", "firefox114", "safari16.4",
      process.env.GATOOL_EXPERIMENTAL_IOS12 === "true" ||
      (process.env.CF_PAGES === "1" && process.env.CF_PAGES_BRANCH === "beta")
        ? "ios12" : "ios14"],
    // Sourcemaps are opt-in via env so the Cloudflare Pages build emits none
    // (nothing to serve publicly). The New Relic sourcemap workflow sets
    // SOURCEMAP=hidden. 'hidden' emits .map files but omits the
    // //# sourceMappingURL comment, so the emitted JS is byte-identical to a
    // no-sourcemap build — which is what lets CI reproduce Cloudflare's
    // content hashes. New Relic matches on javascriptUrl, not the comment.
    sourcemap: process.env.SOURCEMAP === "hidden" ? "hidden" : false,
    chunkSizeWarningLimit: 1100,
    commonjsOptions: {
      // react-quill / quill 1.x mix CJS+ESM; let Rollup interop them.
      transformMixedEsModules: true,
    },
    rollupOptions: {
      output: {
        // Split heavy / stable vendor libs into their own chunks. Reduces
        // any single chunk size, lets the browser parallelize fetches, and
        // lets vendor chunks stay cached across app deploys.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          // Match by path segment to avoid e.g. `react-bootstrap` matching the
          // bare `/react/` rule and creating circular chunks.
          const seg = (name) => id.includes(`/node_modules/${name}/`);
          if (seg("xlsx")) return "vendor-xlsx";
          if (seg("docxtemplater") || seg("pizzip") || seg("file-saver")) return "vendor-docx";
          if (seg("react-quill-new") || seg("quill")) return "vendor-quill";
          if (id.includes("/node_modules/@dnd-kit/")) return "vendor-dnd";
          if (seg("react-bootstrap") || seg("bootstrap") || seg("react-bootstrap-icons")) return "vendor-bootstrap";
          if (seg("lodash") || seg("lodash-es")) return "vendor-lodash";
          if (seg("moment")) return "vendor-moment";
          if (seg("marked")) return "vendor-marked";
          if (seg("react-quizlet-flashcard")) return "vendor-flashcard";
          if (
            seg("react") ||
            seg("react-dom") ||
            seg("react-router") ||
            seg("react-router-dom") ||
            seg("scheduler") ||
            id.includes("/node_modules/@remix-run/router/")
          ) {
            return "vendor-react";
          }
          return "vendor";
        },
      },
    },
  },
  optimizeDeps: {
    // Pre-bundle Quill so dev import works without manual interop.
    include: ["react-quill-new", "quill"],
    rolldownOptions: {
      // Some node_modules ship `.js` files containing JSX-ish content; this
      // matches CRA's permissive Babel pipeline. (Vite 8 replaced the esbuild
      // dep optimizer with rolldown, so `esbuildOptions.loader` is gone.)
      moduleTypes: {
        ".js": "jsx",
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: [
      path.resolve(__dirname, "src/setupTests.js"),
      path.resolve(__dirname, "src/test/setup.js"),
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "text-summary", "json-summary", "lcov"],
      reportsDirectory: "./coverage",
    },
  },
});
