#!/usr/bin/env node
/**
 * Converts PNG images in public/ to WebP for smaller file sizes.
 * Run: node scripts/optimize-images.mjs
 */
import sharp from "sharp";
import { readdir, stat } from "fs/promises";
import { join, extname } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, "..", "public");

async function optimizeImages() {
  const files = await readdir(publicDir, { withFileTypes: true });
  for (const ent of files) {
    if (!ent.isFile() || extname(ent.name).toLowerCase() !== ".png") continue;
    const src = join(publicDir, ent.name);
    const dest = src.replace(/\.png$/i, ".webp");
    try {
      await sharp(src)
        .webp({ quality: 85 })
        .toFile(dest);
      const srcStat = await stat(src);
      const destStat = await stat(dest);
      console.log(
        `${ent.name} → ${ent.name.replace(".png", ".webp")} (${(srcStat.size / 1024).toFixed(1)} KB → ${(destStat.size / 1024).toFixed(1)} KB)`
      );
    } catch (err) {
      console.error(`Failed to convert ${ent.name}:`, err.message);
    }
  }
}

optimizeImages();
