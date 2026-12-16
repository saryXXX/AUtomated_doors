import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Set by the GitHub Pages workflow, where the site lives in a sub-folder.
  base: process.env.BASE_PATH || "/",
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
  preview: { port: 4500 },
});
