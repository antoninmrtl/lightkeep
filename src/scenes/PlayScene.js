// Scène unique du prototype gris : la mer, le phare, le faisceau, navires et barques.
import { CONFIG } from '../core/config.js';
import { createGame, step, inBeam } from '../core/rules.js';
import { loadBest, saveBest } from '../platform/storage.js';

const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
const RES = Math.min(3, window.devicePixelRatio || 1);
const txt = (scene, size, color = '#e8eef5', weight = '700') =>
  scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: `${size}px`, fontStyle: weight, color, resolution: RES, align: 'center' });

export class PlayScene extends Phaser.Scene {
  constructor() { super('play'); }

  create() {
    this.mode = 'title';
    this.g = createGame(Math.random, CONFIG);
    this.best = loadBest();
    this.hold = false;
    this.gfx = this.add.graphics();
    this.score = txt(this, 28).setOrigin(0, 0);
    this.lives = txt(this, 28).setOrigin(1, 0);
    this.info = txt(this, 13, '#8796a8', '500').setOrigin(0.5, 0);
    this.dim = this.add.rectangle(0, 0, 10, 10, 0x000000, 0.55).setOrigin(0).setDepth(10);
    this.title = txt(this, 46).setOrigin(0.5).setDepth(11);
    this.sub = txt(this, 17, '#c7d2de', '500').setOrigin(0.5).setDepth(11).setLineSpacing(6);

    this.input.on('pointerdown', () => this.press(true));
    this.input.on('pointerup', () => this.press(false));
    this.input.on('pointerupoutside', () => this.press(false));
    this.input.keyboard?.on('keydown-SPACE', () => this.press(true));
    this.input.keyboard?.on('keyup-SPACE', () => this.press(false));
    this.scale.on('resize', () => this.layout());
    this.layout();
    this.showOverlay('PHARE', 'Maintiens : faisceau étroit et lointain.\nRelâche : faisceau large et proche.\n\nTouche pour jouer');
    window.__phare = this; // tests automatiques
  }

  layout() {
    const { width: w, height: h } = this.scale;
    const hud = 56;
    this.R = Math.min(w, h - hud - 16) / 2 - 6; // rayon de la mer à l'écran
    this.cx = w / 2;
    this.cy = hud + (h - hud) / 2;
    this.k = this.R / CONFIG.R_SEA;
    this.score.setPosition(14, 12);
    this.lives.setPosition(w - 14, 12);
    this.info.setPosition(w / 2, 18);
    this.dim.setSize(w, h);
    this.title.setPosition(w / 2, h * 0.4);
    this.sub.setPosition(w / 2, h * 0.56).setWordWrapWidth(w * 0.85);
  }

  showOverlay(t, s) { [this.dim, this.title, this.sub].forEach((o) => o.setVisible(true)); this.title.setText(t); this.sub.setText(s); }

  press(down) {
    if (this.mode === 'play') { this.hold = down; return; }
    if (down && this.time.now >= (this.canStartAt || 0)) this.start();
  }

  start() {
    this.g = createGame(Math.random, CONFIG);
    this.mode = 'play';
    this.hold = false;
    [this.dim, this.title, this.sub].forEach((o) => o.setVisible(false));
  }

  finish() {
    this.mode = 'over';
    const s = this.g.score;
    const record = s > this.best;
    if (record) { this.best = s; saveBest(s); }
    this.canStartAt = this.time.now + 700;
    this.showOverlay(String(s), `${record ? 'Nouveau record !' : `Record : ${this.best}`}\nSauvés : ${this.g.saved} · tenu ${Math.round(this.g.t)} s\n\nTouche pour rejouer`);
  }

  pos(o) { return { x: this.cx + Math.cos(o.a) * o.r * this.k, y: this.cy + Math.sin(o.a) * o.r * this.k }; }

  update(_, deltaMs) {
    const dt = Math.min(deltaMs / 1000, 0.05);
    if (this.mode === 'play') {
      for (const ev of step(this.g, dt, this.hold)) {
        if (ev.type === 'wreck') { this.cameras.main.shake(160, 0.008); this.cameras.main.flash(120, 120, 20, 20); }
        if (ev.type === 'saved') this.floatText(this.pos(ev.o), `+${ev.o.kind === 'ship' ? CONFIG.SHIP_POINTS : CONFIG.BOAT_POINTS}`);
        if (ev.type === 'over') this.finish();
      }
    }
    this.draw();
  }

  floatText(p, s) {
    const t = txt(this, 18, '#ffe27a').setOrigin(0.5).setPosition(p.x, p.y).setDepth(5);
    this.tweens.add({ targets: t, y: p.y - 30, alpha: 0, duration: 700, onComplete: () => t.destroy() });
  }

  /** Secteur ou anneau du faisceau, en polygone. */
  beamPoly(a, half, r0, r1) {
    const pts = [], n = 18;
    for (let i = 0; i <= n; i++) { const t = a - half + (2 * half * i) / n; pts.push({ x: this.cx + Math.cos(t) * r1, y: this.cy + Math.sin(t) * r1 }); }
    if (r0 <= 0) pts.push({ x: this.cx, y: this.cy });
    else for (let i = n; i >= 0; i--) { const t = a - half + (2 * half * i) / n; pts.push({ x: this.cx + Math.cos(t) * r0, y: this.cy + Math.sin(t) * r0 }); }
    return pts;
  }

  draw() {
    const { g, gfx, cx, cy, k } = this;
    const C = CONFIG;
    gfx.clear();
    gfx.fillStyle(0x1b2838, 1).fillCircle(cx, cy, this.R);                       // mer
    gfx.lineStyle(2, 0x5f6f84, 1);                                                // récifs en pointillés
    for (let i = 0; i < 48; i += 2) gfx.beginPath().arc(cx, cy, C.R_REEF * k, (i / 48) * Math.PI * 2, ((i + 1) / 48) * Math.PI * 2).strokePath();
    // faisceau
    const pts = g.narrow ? this.beamPoly(g.angle, C.NARROW_HALF, C.NARROW_MIN * k, this.R) : this.beamPoly(g.angle, C.WIDE_HALF, 0, C.WIDE_RANGE * k);
    gfx.fillStyle(0xfff1b0, this.mode === 'play' ? 0.32 : 0.15).fillPoints(pts, true);
    // navires (triangles pointés vers le port) et barques (ronds avec compte à rebours)
    for (const o of g.things) {
      const p = this.pos(o);
      const lit = inBeam(g, o);
      if (o.kind === 'ship') {
        const s = 9, a = o.a + Math.PI; // pointe vers le centre
        const col = o.safe ? 0x9be7a5 : lit ? 0xffe27a : 0xc8d2de;
        gfx.fillStyle(col, 1).fillTriangle(p.x + Math.cos(a) * s * 1.4, p.y + Math.sin(a) * s * 1.4, p.x + Math.cos(a + 2.4) * s, p.y + Math.sin(a + 2.4) * s, p.x + Math.cos(a - 2.4) * s, p.y + Math.sin(a - 2.4) * s);
        if (!o.safe && o.lit > 0) gfx.lineStyle(3, 0xffe27a, 1).beginPath().arc(p.x, p.y, 15, -Math.PI / 2, -Math.PI / 2 + (o.lit / C.SHIP_NEED) * Math.PI * 2).strokePath();
      } else {
        const left = 1 - o.age / C.BOAT_LIFE;
        gfx.fillStyle(lit ? 0xffe27a : 0xe08a6b, 1).fillCircle(p.x, p.y, 7);
        gfx.lineStyle(2, left < 0.35 ? 0xff5a4a : 0x9aa8b8, 1).beginPath().arc(p.x, p.y, 12, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2).strokePath();
      }
    }
    gfx.fillStyle(0xf4f7fb, 1).fillCircle(cx, cy, 10);                             // le phare
    gfx.lineStyle(2, 0x0f1620, 1).strokeCircle(cx, cy, 10);
    this.score.setText(String(g.score));
    this.lives.setText(`Vies ${Math.max(0, g.lives)}`);
    this.info.setText(this.mode === 'play' ? (g.narrow ? 'étroit (maintenu)' : 'large') : `record ${this.best}`);
  }
}
