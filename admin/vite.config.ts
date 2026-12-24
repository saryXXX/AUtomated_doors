// The staff dashboard: its own small app, served by the API at /admin/. Build: npm run build:admin
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

export default defineConfig({
  root: here,
  base: "/admin/",
  plugins: [react()],
  // No data: URLs: the admin's security policy only loads fonts and images from its own address.
  build: { outDir: path.join(here, "..", "dist-admin"), emptyOutDir: true, sourcemap: false, chunkSizeWarningLimit: 900, assetsInlineLimit: 0 },
  server: {
    port: 5174,
    // In development the API runs separately (cd server && npm start).
    proxy: { "/api": "http://127.0.0.1:8787", "/media/u": "http://127.0.0.1:8787" },
  },
});
