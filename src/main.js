// Point d'entrée (prototype gris) : Phaser est chargé localement par lib/phaser.min.js.
import { PlayScene } from './scenes/PlayScene.js';

async function boot() {
  try { await Promise.all([document.fonts.load('20px "IM Fell English"'), document.fonts.load('600 20px "Barlow Semi Condensed"')]); } catch { /* police de secours */ }
  new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#173B63',
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  input: { activePointers: 3 },
  banner: false,
  scene: [PlayScene],
  });
}
boot();

// Service worker (sw.js) : seulement sur le site d'Antonin, pour voir les mises à jour tout de suite.
// Jamais sur les portails (CrazyGames, Poki) ni en local.
if ('serviceWorker' in navigator && /(^|\.)(github\.io|amartel\.website)$/.test(location.hostname)) {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { /* pas grave */ });
}
