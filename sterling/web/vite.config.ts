import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base: "./" makes built asset paths relative, so the same build works when
// hosted at a domain root (Vercel) and when loaded from a file:// URL inside
// the Electron desktop app.
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: {
    port: 5173,
    proxy: {
      // Proxy API calls to the local backend during development so the web app
      // can use a same-origin "/api" path.
      "/api": {
        target: "http://localhost:4000",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
