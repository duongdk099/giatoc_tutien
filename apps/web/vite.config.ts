import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/",
  publicDir: "../assets",
  build: {
    outDir: "../../dist/client",
    emptyOutDir: true,
    sourcemap: true,
    // Three.js is isolated behind the already-lazy WorldMap/PersonalLife routes.
    // Its 136 kB gzip shared chunk is intentional and cached across both scenes.
    chunkSizeWarningLimit: 600,
  },
});
