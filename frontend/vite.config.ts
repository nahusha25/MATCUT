import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  base: "/assets/matcut_web/frontend/",
  build: {
    outDir: path.resolve(__dirname, "../matcut_web/public/frontend"),
    emptyOutDir: true,
    manifest: true,
    rollupOptions: {
      input: path.resolve(__dirname, "index.html"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "^/(api|assets|files)": {
        target: "http://localhost:8001",
        changeOrigin: true,
      },
    },
  },
});
