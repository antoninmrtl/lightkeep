// Décor de la carte marine (plein écran) et vie ambiante : quadrillage, sondes, îlots, rose des vents,
// vaguelettes qui ondulent, mouettes qui passent. Rien de tout cela ne touche aux règles.
import { FONT_UI, C as INK } from './art.js';

const RES = Math.min(3, window.devicePixelRatio || 1);

/** Petit générateur pseudo-aléatoire stable : le décor ne change pas à chaque redimensionnement. */
function seeded(seed) { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

export class Decor {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(-2);   // carte fixe
    this.life = scene.add.graphics().setDepth(5); // vaguelettes et mouettes
    this.sounds = [];                              // chiffres de profondeur
    this.birds = [];
    this.nextBird = 2;
    this.t = 0;
  }

  layout(w, h, cx, cy, R) {
    Object.assign(this, { w, h, cx, cy, R });
    const g = this.g.clear(), rnd = seeded(7);
    g.fillStyle(INK.page, 1).fillRect(0, 0, w, h);
    // quadrillage des latitudes / longitudes, avec graduations sur les bords
    const step = Math.max(56, Math.round(Math.min(w, h) / 6));
    g.lineStyle(1, INK.pale, 0.14);
    for (let x = (cx % step); x < w; x += step) g.lineBetween(x, 0, x, h);
    for (let y = (cy % step); y < h; y += step) g.lineBetween(0, y, w, y);
    g.lineStyle(1, INK.pale, 0.5);
    for (let x = (cx % (step / 4)); x < w; x += step / 4) { g.lineBetween(x, h - 6, x, h); g.lineBetween(x, 0, x, 6); }
    for (let y = (cy % (step / 4)); y < h; y += step / 4) { g.lineBetween(0, y, 6, y); g.lineBetween(w - 6, y, w, y); }
    // lignes de cap qui partent du phare jusqu'aux bords de la feuille
    g.lineStyle(1, INK.pale, 0.1);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.lineBetween(cx, cy, cx + Math.cos(a) * 2000, cy + Math.sin(a) * 2000); }
    // îlots et récifs au trait, hors de la zone de jeu
    const islands = [];
    for (let k = 0; k < 40 && islands.length < 6; k++) {
      const x = rnd() * w, y = rnd() * h, r = 14 + rnd() * 26;
      if (Math.hypot(x - cx, y - cy) < R + r + 12 || x < r || y < r + 50 || x > w - r || y > h - r) continue;
      islands.push({ x, y, r });
      const n = 11, pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, rr = r * (0.7 + rnd() * 0.45); return { x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr * 0.75 }; });
      g.fillStyle(INK.sea, 1).fillPoints(pts, true);
      g.lineStyle(1.5, INK.line, 0.8).strokePoints(pts, true, true);
      g.lineStyle(1, INK.pale, 0.35); // lignes de côte (hachures)
      for (let j = 1; j <= 2; j++) g.strokePoints(pts.map((p) => ({ x: x + (p.x - x) * (1 + 0.25 * j), y: y + (p.y - y) * (1 + 0.25 * j) })), true, true);
    }
    // la mer de jeu : un disque un peu plus clair, l'horizon en pointillés
    g.fillStyle(INK.sea, 0.75).fillCircle(cx, cy, R);
    g.lineStyle(1.5, INK.line, 0.6);
    for (let i = 0; i < 72; i += 2) g.beginPath().arc(cx, cy, R, (i / 72) * Math.PI * 2, ((i + 1) / 72) * Math.PI * 2).strokePath();
    // rose des vents, dans le coin le plus libre
    const corners = [[60, h - 60], [w - 60, h - 60], [60, 110], [w - 60, 110]];
    const [rx, ry] = corners.sort((a, b) => Math.hypot(b[0] - cx, b[1] - cy) - Math.hypot(a[0] - cx, a[1] - cy))[0];
    if (Math.hypot(rx - cx, ry - cy) > R + 45) this.rose(g, rx, ry, 38);
    // chiffres de profondeur (sondes), comme sur une vraie carte
    this.sounds.forEach((s) => s.destroy());
    this.sounds = [];
    const count = Math.round((w * h) / 9000);
    for (let i = 0; i < count; i++) {
      const x = 8 + rnd() * (w - 16), y = 56 + rnd() * (h - 70), d = Math.round(4 + rnd() * 60);
      if (Math.abs(Math.hypot(x - cx, y - cy) - R) < 10 || islands.some((s) => Math.hypot(x - s.x, y - s.y) < s.r * 1.6)) continue;
      this.sounds.push(this.scene.add.text(x, y, String(d), { fontFamily: FONT_UI, fontSize: '10px', color: INK.paleCss, resolution: RES }).setOrigin(0.5).setAlpha(0.45).setDepth(-1));
    }
    // vaguelettes : petits arcs qui ondulent sur place
    this.waves = Array.from({ length: Math.round((w * h) / 16000) }, () => ({ x: rnd() * w, y: 56 + rnd() * (h - 60), p: rnd() * 6.28, s: 5 + rnd() * 5 }));
  }

  rose(g, x, y, r) {
    g.lineStyle(1, INK.pale, 0.7).strokeCircle(x, y, r * 0.62).strokeCircle(x, y, r * 0.7);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2, long = i % 2 === 0 ? r : r * 0.55, w = r * 0.13;
      const tip = { x: x + Math.cos(a) * long, y: y + Math.sin(a) * long };
      const l = { x: x + Math.cos(a - Math.PI / 2) * w, y: y + Math.sin(a - Math.PI / 2) * w };
      const rr = { x: x + Math.cos(a + Math.PI / 2) * w, y: y + Math.sin(a + Math.PI / 2) * w };
      g.fillStyle(i === 0 ? INK.lamp : INK.line, i % 2 === 0 ? 0.85 : 0.5).fillTriangle(tip.x, tip.y, l.x, l.y, x, y);
      g.lineStyle(1, INK.line, 0.7).strokeTriangle(tip.x, tip.y, rr.x, rr.y, x, y);
    }
  }

  update(dt) {
    this.t += dt;
    const g = this.life.clear();
    // vaguelettes
    g.lineStyle(1.2, INK.pale, 0.35);
    for (const wv of this.waves || []) {
      const k = Math.sin(this.t * 1.3 + wv.p), x = wv.x + k * 3;
      g.beginPath().arc(x, wv.y, wv.s, Math.PI * 1.15, Math.PI * 1.85).strokePath();
    }
    // mouettes : un « v » qui bat des ailes, de temps en temps
    if ((this.nextBird -= dt) <= 0 && this.w) {
      this.nextBird = 5 + Math.random() * 8;
      const left = Math.random() < 0.5, y = 70 + Math.random() * (this.h - 140);
      const n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) this.birds.push({ x: left ? -20 - i * 22 : this.w + 20 + i * 22, y: y + i * 12, vx: (left ? 1 : -1) * (40 + Math.random() * 25), p: Math.random() * 6, s: 6 + Math.random() * 3 });
    }
    g.lineStyle(1.8, INK.line, 0.85);
    for (const b of this.birds) {
      b.x += b.vx * dt; b.y += Math.sin(this.t * 1.7 + b.p) * 0.2;
      const flap = Math.sin(this.t * 9 + b.p) * 0.5;
      g.lineBetween(b.x - b.s, b.y - b.s * (0.3 + flap), b.x, b.y);
      g.lineBetween(b.x, b.y, b.x + b.s, b.y - b.s * (0.3 + flap));
    }
    this.birds = this.birds.filter((b) => b.x > -80 && b.x < this.w + 80);
  }
}
