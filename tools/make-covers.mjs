// Photographie tools/covers.html aux 3 tailles CrazyGames (1920×1080, 800×1200, 800×800) dans store/covers/.
// Usage (serveur du jeu lancé sur le port 5175) : node tools/make-covers.mjs
// Playwright est installé une seule fois pour tous les jeux, dans Jeux/.outils
const { chromium } = await import(new URL('../../.outils/node_modules/playwright/index.mjs', import.meta.url).href);
import { mkdirSync } from 'node:fs';

const SIZES = [['landscape', 1920, 1080], ['portrait', 800, 1200], ['square', 800, 800]];
const out = new URL('../store/covers/', import.meta.url);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const [name, w, h] of SIZES) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`http://localhost:5175/tools/covers.html?w=${w}&h=${h}`);
  await page.waitForFunction(() => document.title === 'ready');
  await page.screenshot({ path: new URL(`lightkeep-${name}-${w}x${h}.png`, out).pathname.replace(/^\/([A-Z]:)/, '$1') });
  // vignette 128 px pour juger la lisibilité en petit (checklist des vignettes)
  if (name === 'square') {
    await page.setViewportSize({ width: 800, height: 800 });
    await page.screenshot({ path: new URL('preview-square.png', out).pathname.replace(/^\/([A-Z]:)/, '$1') });
  }
  await page.close();
}
await browser.close();
console.log('couvertures écrites dans store/covers/');
