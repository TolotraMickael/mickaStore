#!/usr/bin/env node
/**
 * Synchronise les images du catalogue (source unique -> mobile).
 *
 * Source unique: web/public/images/{games,operators}
 * Cible mobile:   mobile/assets/images/{games,operators} (copie réelle)
 *
 * Pourquoi une copie (pas un symlink) : Metro bundler ne résout pas
 * correctement les assets importés via des dossiers symlinkés hors du projet
 * mobile (ex: ../../../web/public/images/...), ce qui casse le build APK.
 *
 * Usage:
 *   node scripts/sync-catalog-images.mjs
 *   node scripts/sync-catalog-images.mjs --dry-run
 */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dryRun = process.argv.includes('--dry-run');

const pairs = [
  { name: 'games', src: 'web/public/images/games', dst: 'mobile/assets/images/games' },
  { name: 'operators', src: 'web/public/images/operators', dst: 'mobile/assets/images/operators' },
];

let copied = 0;
for (const p of pairs) {
  const src = path.join(root, p.src);
  const dst = path.join(root, p.dst);
  if (!existsSync(src)) throw new Error(`Source manquante: ${p.src}`);
  mkdirSync(path.dirname(dst), { recursive: true });
  // Replace symlink/dir with a real directory
  if (existsSync(dst)) {
    const st = statSync(dst, { throwIfNoEntry: false });
    // lstat to detect symlink
    const { lstatSync } = await import('node:fs');
    const lst = lstatSync(dst);
    if (lst.isSymbolicLink() || lst.isDirectory()) {
      if (!dryRun) rmSync(dst, { recursive: true, force: true });
      console.log(`${dryRun ? '[dry] ' : ''}reset ${p.dst}`);
    }
  }
  if (!dryRun) mkdirSync(dst, { recursive: true });
  for (const f of readdirSync(src)) {
    const from = path.join(src, f);
    if (!statSync(from).isFile()) continue;
    if (dryRun) console.log(`[dry] copy ${p.src}/${f} -> ${p.dst}/${f}`);
    else cpSync(from, path.join(dst, f));
    copied++;
  }
}
console.log(`${dryRun ? 'Would copy' : 'Copied'} ${copied} file(s) from web/public/images -> mobile/assets/images.`);
