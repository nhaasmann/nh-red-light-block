// Renders NH Lichtschutz Apple-glow icons using Playwright Chromium + NHIconEngine v3.0.0.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '/Users/macmininick/upgrade-protocol-inner-circle/portal/node_modules/playwright/index.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const EXPORTS = [
  ['Resources/icon_1024.png', 1024, { mode: 'default', emblem: 'lichtschutz', atmosphere: 'crimson', ss: 2, clipSquircle: true }, false],
  ['Resources/icon_1024_square.png', 1024, { mode: 'default', emblem: 'lichtschutz', atmosphere: 'crimson', ss: 2 }, true],
  ['Resources/icon_1024_dark.png', 1024, { mode: 'dark', emblem: 'lichtschutz', atmosphere: 'crimson', ss: 2, clipSquircle: true }, false],
  ['Resources/icon_512.png', 512, { mode: 'default', emblem: 'lichtschutz', atmosphere: 'crimson', ss: 4, clipSquircle: true }, false],
  ['Resources/icon_192.png', 192, { mode: 'default', emblem: 'lichtschutz', atmosphere: 'crimson', ss: 4, clipSquircle: true }, false],
  ['Resources/apple_touch_icon.png', 180, { mode: 'default', emblem: 'lichtschutz', atmosphere: 'crimson', ss: 4 }, true],
];

async function run() {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(join(here, 'icon-export.html')).href, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof window.renderPNG === 'function');

    for (const [rel, size, opts, opaque] of EXPORTS) {
      const out = join(root, rel);
      const url = await page.evaluate(([s, o]) => window.renderPNG(s, o), [size, opts]);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
      try {
        const args = [out, '-strip', '-set', 'colorspace', 'sRGB', '-define', 'png:compression-level=9'];
        if (opaque) args.push('-background', 'white', '-alpha', 'remove', '-alpha', 'off', `PNG24:${out}`);
        else args.push(`PNG32:${out}`);
        execFileSync('magick', args);
      } catch { /* magick optional */ }
      console.log(`Rendered ${rel} (${size}x${size})`);
    }
  } finally {
    await browser.close();
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
