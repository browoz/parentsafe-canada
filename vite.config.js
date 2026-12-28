import path from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(import.meta.dirname, "index.html"),
        pa: path.resolve(import.meta.dirname, "pa/index.html"),
        hi: path.resolve(import.meta.dirname, "hi/index.html"),
        notFound: path.resolve(import.meta.dirname, "404.html"),
      },
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/three")) return "three";
          if (id.includes("node_modules/gsap")) return "gsap";
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
});
