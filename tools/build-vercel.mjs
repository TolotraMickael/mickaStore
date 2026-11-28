import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const whatsappPhone = process.env.WHATSAPP_PHONE || "";

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    "SUPABASE_URL et SUPABASE_ANON_KEY doivent être définis dans les variables d'environnement Vercel.",
  );
  process.exit(1);
}

const configPath = path.join(root, "js", "core", "config.js");
const previousConfig = fs.existsSync(configPath)
  ? fs.readFileSync(configPath, "utf8")
  : null;

const config = `// @ts-nocheck

window.MICKASTORE_CONFIG = {
  supabaseUrl: ${JSON.stringify(supabaseUrl)},
  supabaseAnonKey: ${JSON.stringify(supabaseAnonKey)},
  paymentProvider: "manual",
  paymentSandbox: false,
  requireBackend: true,
  whatsappPhone: ${JSON.stringify(whatsappPhone)},
};
`;

try {
  fs.writeFileSync(configPath, config, "utf8");
  execFileSync("npm", ["run", "build"], { cwd: root, stdio: "inherit" });
} finally {
  if (previousConfig === null) {
    fs.rmSync(configPath, { force: true });
  } else {
    fs.writeFileSync(configPath, previousConfig, "utf8");
  }
}

console.log(`Build Vercel prêt dans ${path.relative(root, dist)}/`);
