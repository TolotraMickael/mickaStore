import { defineConfig } from "vite";
import { cpSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root,
  plugins: [
    {
      name: "copy-static-images",
      closeBundle() {
        cpSync(path.join(root, "images"), path.join(root, "dist", "images"), {
          recursive: true,
          force: true,
        });
      },
    },
  ],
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
