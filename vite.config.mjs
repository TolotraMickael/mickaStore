import { defineConfig } from "vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root,
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        store: path.join(root, "index.html"),
        checkout: path.join(root, "checkout.html"),
        admin: path.join(root, "admin.html"),
      },
    },
  },
});
