#!/usr/bin/env node
/**
 * Vérifie la source unique des images catalogue.
 *
 * Source unique: web/public/images/{games,operators}
 * Le mobile pointe vers cette source via des symlinks:
 *   mobile/assets/images/games     -> ../../../web/public/images/games
 *   mobile/assets/images/operators -> ../../../web/public/images/operators
 *
 * Usage:
 *   node scripts/sync-catalog-images.mjs          # vérifie les liens
 *   node scripts/sync-catalog-images.mjs --fix    # recrée les liens si besoin
 */
import { existsSync, lstatSync, mkdirSync, readlinkSync, rmSync, symlinkSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fix = process.argv.includes('--fix');

const pairs = [
  { name: 'games', web: 'web/public/images/games', mobile: 'mobile/assets/images/games', target: '../../../web/public/images/games' },
  { name: 'operators', web: 'web/public/images/operators', mobile: 'mobile/assets/images/operators', target: '../../../web/public/images/operators' },
];

let ok = true;
for (const p of pairs) {
  const webAbs = path.join(root, p.web);
  const mobileAbs = path.join(root, p.mobile);
  const files = existsSync(webAbs) ? readdirSync(webAbs).length : 0;
  const isLink = existsSync(mobileAbs) && lstatSync(mobileAbs).isSymbolicLink();
  const current = isLink ? readlinkSync(mobileAbs) : null;
  const good = isLink && current === p.target;

  if (good) {
    console.log(`OK ${p.name}: ${p.mobile} -> ${p.target} (${files} fichiers source)`);
    continue;
  }

  ok = false;
  console.log(`MISMATCH ${p.name}: ${p.mobile} ${isLink ? `-> ${current}` : '(pas un symlink)'}`);
  if (fix) {
    mkdirSync(path.dirname(mobileAbs), { recursive: true });
    rmSync(mobileAbs, { recursive: true, force: true });
    symlinkSync(p.target, mobileAbs);
    console.log(`  fixed: ${p.mobile} -> ${p.target}`);
    ok = true;
  }
}

if (!ok) {
  console.log('Lance avec --fix pour recréer les symlinks.');
  process.exit(1);
}
