/**
 * Vite configuration of the Guardrails reports package, for its development page only (`npm run dev`), against a Smarter
 * dev server on port 9357. The package has no build of its own: the web console (@smarter/console) imports its
 * component, and its build bundles it.
 */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  // the web console's global stylesheets, which index.html links, are served by the Django dev server.
  server: {
    proxy: {
      "/assets": {
        target: "http://localhost:9357",
        changeOrigin: true,
        rewrite: (path: string) => `/static${path}`,
      },
      "/api": {
        target: "http://localhost:9357",
        changeOrigin: true,
      },
      "/common-styles.css": {
        target: "http://localhost:9357",
        changeOrigin: true,
        rewrite: (path: string) => `/static${path}`,
      },
    },
  },
});
