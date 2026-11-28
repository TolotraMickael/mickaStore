import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    "SUPABASE_URL et SUPABASE_ANON_KEY doivent être définis dans les variables d'environnement Vercel.",
  );
  process.exit(1);
}

execFileSync("npm", ["run", "css"], { cwd: root, stdio: "inherit" });

const localConfig = path.join(root, "js", "core", "config.js");
const entries = ["index.html", "checkout.html", "admin.html", "Pages", "Css", "images", "js"];

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

for (const entry of entries) {
  const source = path.join(root, entry);
  if (!fs.existsSync(source)) continue;
  fs.cpSync(source, path.join(dist, entry), {
    recursive: true,
    filter: (file) => file !== localConfig,
  });
}

const config = `// @ts-nocheck

window.MICKASTORE_CONFIG = {
  supabaseUrl: ${JSON.stringify(supabaseUrl)},
  supabaseAnonKey: ${JSON.stringify(supabaseAnonKey)},
  paymentProvider: "manual",
  paymentSandbox: false,
  requireBackend: true,
};
`;

fs.writeFileSync(path.join(dist, "js", "core", "config.js"), config, "utf8");
console.log("Build Vercel prêt dans dist/");
