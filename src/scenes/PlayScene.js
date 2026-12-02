// Scène de LIGHTKEEP (ex-PHARE) (rendu gris) : défendre le phare avec la lumière, puis améliorer à l'atelier.
import { CONFIG } from '../core/config.js';
import { createGame, step, inBeam, focus, chooseBlessing } from '../core/rules.js';
import { drawBlessings } from '../core/blessings.js';
import { Cards } from './cards.js';
import { UPGRADES, costOf, configWith, pearlsFor } from '../core/upgrades.js';
import { loadSave, writeSave } from '../platform/storage.js';
import { Shop } from './shop.js';
import { VERSION } from '../platform/version.js';
import { unlockAudio, killSound, hitSound, flashSound, setHum } from '../platform/audio.js';

import { FONT_UI as FONT, C as INK } from './art.js';
const RES = Math.min(3, window.devicePixelRatio || 1);
const txt = (scene, size, color = INK.lineCss, weight = '600') =>
  scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: `${size}px`, fontStyle: weight, color, resolution: RES, align: 'center' });

export class PlayScene extends Phaser.Scene {
  constructor() { super('play'); }

  create() {
    this.save = loadSave();
    this.mode = 'shop';
    this.g = createGame(Math.random, configWith(CONFIG, this.save.levels, this.save.pearls));
    this.hold = false;
    this.gfx = this.add.graphics();
    this.fx = this.add.graphics().setDepth(4);
    this.seaG = this.add.graphics().setDepth(0);  // la carte : mer et lignes
    this.beamG = this.add.graphics().setDepth(1); // le faisceau, aplat chaud
    this.gfx.setDepth(2);                         // ennemis et phare par-dessus
    this.score = txt(this, 26).setOrigin(0, 0);
    this.runCoins = txt(this, 15, INK.lampCss).setOrigin(0, 0);
    this.towerHp = txt(this, 22).setOrigin(1, 0);
    this.hint = txt(this, 13, INK.paleCss, '600').setOrigin(0.5, 0);
    this.shop = new Shop(this);
    this.cards = new Cards(this);
    this.version = txt(this, 11, INK.paleCss, '600').setOrigin(1, 1).setDepth(40).setText(`v${VERSION}`);
    this.flashes = [];

    this.input.on('pointerdown', (p) => this.onDown(p));
    this.input.on('pointerup', () => { this.hold = false; });
    this.input.on('pointerupoutside', () => { this.hold = false; });
    this.input.keyboard?.on('keydown-SPACE', () => { unlockAudio(); if (this.mode === 'play') this.hold = true; else this.startRun(); });
    this.input.keyboard?.on('keyup-SPACE', () => { this.hold = false; });
    this.scale.on('resize', () => this.layout());
    this.layout();
    this.shop.show(this.save, 'Maintiens : concentre la lumière au loin.\nRelâche : éclair autour du phare.');
    window.__lightkeep = this; // tests automatiques
  }

  layout() {
    const { width: w, height: h } = this.scale;
    const hud = 60;
    this.R = Math.min(w, h - hud - 12) / 2 - 6;
    this.cx = w / 2;
    this.cy = hud + (h - hud) / 2;
    this.k = this.R / CONFIG.R_SEA;
    this.score.setPosition(14, 10);
    this.runCoins.setPosition(14, 40);
    this.towerHp.setPosition(w - 14, 12);
    this.hint.setPosition(w / 2, 16);
    this.shop.layout();
    this.cards.layout();
    this.version.setPosition(w - 6, h - 4); // coin bas droit
  }

  onDown(p) {
    unlockAudio();
    if (this.cards.visible) { // pause entre deux vagues : choisir une carte
      const i = this.cards.hit(p.x, p.y);
      if (i >= 0) { chooseBlessing(this.g, this.cards.list[i]); this.cards.hide(); this.hold = false; }
      return;
    }
    if (this.mode === 'play') { this.hold = true; return; }
    if (this.time.now < (this.canTapAt || 0)) return;
    const hit = this.shop.hit(p.x, p.y);
    if (hit === 'play') return this.startRun();
    if (hit === 'maree') return this.maree();
    if (this.shop.confirm) { this.shop.confirm = false; this.shop.layout(); }
    if (typeof hit === 'number') this.buy(UPGRADES[hit]);
  }

  /** Marée (prestige) : 2 touchers. Pièces et améliorations à zéro, perles gagnées pour toujours. */
  maree() {
    if (!this.shop.confirm) { this.shop.confirm = true; return this.shop.layout(); }
    const gain = pearlsFor(this.save.cycleCoins || 0);
    this.save = { ...this.save, coins: 0, levels: {}, cycleCoins: 0, bestWave: 0, pearls: (this.save.pearls || 0) + gain };
    writeSave(this.save);
    this.shop.confirm = false;
    this.shop.show(this.save, `Marée ! +${gain} perle${gain > 1 ? 's' : ''} : tout brûle plus fort et rapporte plus, pour toujours.`);
  }

  buy(u) {
    const lv = this.save.levels[u.id] || 0;
    const cost = costOf(u, lv);
    if (lv >= u.max || this.save.coins < cost) return;
    this.save.coins -= cost;
    this.save.levels[u.id] = lv + 1;
    writeSave(this.save);
    this.shop.layout();
  }

  startRun() {
    if (this.mode === 'play') return;
    this.g = createGame(Math.random, configWith(CONFIG, this.save.levels, this.save.pearls));
    this.mode = 'play';
    this.hold = false;
    this.shop.hide();
  }

  endRun() {
    this.mode = 'shop';
    const g = this.g;
    this.save.coins += g.coins;
    this.save.cycleCoins = (this.save.cycleCoins || 0) + g.coins;
    this.save.bestWave = Math.max(this.save.bestWave || 0, g.wave);
    setHum(0);
    const record = g.score > this.save.best;
    if (record) this.save.best = g.score;
    writeSave(this.save);
    this.canTapAt = this.time.now + 600;
    this.shop.show(this.save, `${record ? 'Nouveau record ! ' : ''}Vague ${g.wave}, score ${g.score}\n+${g.coins} pièces, ${g.kills} ennemis détruits`);
  }

  pos(o) { return { x: this.cx + Math.cos(o.a) * o.r * this.k, y: this.cy + Math.sin(o.a) * o.r * this.k }; }

  update(_, deltaMs) {
    const dt = Math.min(deltaMs / 1000, 0.05);
    if (this.mode === 'play') {
      for (const ev of step(this.g, dt, this.hold)) {
        if (ev.type === 'kill') this.deathFx(ev.o, ev.coins);
        if (ev.type === 'hit') { this.cameras.main.shake(160, 0.01); this.cameras.main.flash(140, 140, 30, 30); hitSound(); }
        if (ev.type === 'flash') { this.flashes.push({ t: 0, charge: ev.charge }); this.cameras.main.flash(90, 255, 240, 190); flashSound(ev.charge); this.cameras.main.shake(120, 0.002 + 0.006 * ev.charge); }
        if (ev.type === 'waveEnd') { this.hold = false; setHum(0); this.cards.show(ev.wave, drawBlessings()); }
        if (ev.type === 'over') this.endRun();
      }
    }
    setHum(this.mode === 'play' && !this.g.paused && this.g.narrow ? (focus(this.g) - 1) / (this.g.cfg.FOCUS_MAX - 1) : 0);
    this.draw(dt);
  }

  /** Destruction d'un ennemi : flash blanc, onde, débris à sa couleur ; galion = morceaux de coque + secousse. */
  deathFx(o, coins) {
    const p = this.pos(o), big = o.kind === 'galleon';
    const col = INK.line, s = o.size * Math.max(0.8, this.k * 1.6);
    this.combo = this.time.now - (this.lastKill || 0) < 600 ? (this.combo || 0) + 1 : 0; // série rapide
    this.lastKill = this.time.now;
    killSound(big, this.combo);
    const flash = this.add.circle(p.x, p.y, s * 1.6, 0xffffff, 0.9).setDepth(6);
    this.tweens.add({ targets: flash, scale: 0.2, alpha: 0, duration: 140, onComplete: () => flash.destroy() });
    const ring = this.add.circle(p.x, p.y, s).setStrokeStyle(3, INK.lampHot, 1).setDepth(6);
    this.tweens.add({ targets: ring, scale: big ? 3.2 : 2.2, alpha: 0, duration: big ? 420 : 280, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    const n = big ? 14 : 8;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = s * (2 + Math.random() * (big ? 3.5 : 2));
      const shard = big && i % 2 === 0
        ? this.add.triangle(p.x, p.y, 0, 0, s * 0.7, s * 0.2, s * 0.1, s * 0.6, col).setDepth(6)   // morceau de coque
        : this.add.circle(p.x, p.y, Math.max(1.5, s * (0.15 + Math.random() * 0.2)), i % 3 ? col : INK.lamp).setDepth(6); // étincelle
      this.tweens.add({ targets: shard, x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, angle: (Math.random() - 0.5) * 540, alpha: 0, scale: 0.4, duration: 380 + Math.random() * 300, ease: 'Quad.easeOut', onComplete: () => shard.destroy() });
    }
    if (big) this.cameras.main.shake(90, 0.004);
    this.floatText(p, `+${coins}`);
  }

  floatText(p, s) {
    const t = txt(this, 17, INK.lampCss).setOrigin(0.5).setPosition(p.x, p.y).setDepth(5);
    this.tweens.add({ targets: t, y: p.y - 26, alpha: 0, duration: 650, onComplete: () => t.destroy() });
  }

  beamPoly(a, half, r0, r1) {
    const pts = [], n = 18;
    for (let i = 0; i <= n; i++) { const t = a - half + (2 * half * i) / n; pts.push({ x: this.cx + Math.cos(t) * r1, y: this.cy + Math.sin(t) * r1 }); }
    if (r0 <= 0) pts.push({ x: this.cx, y: this.cy });
    else for (let i = n; i >= 0; i--) { const t = a - half + (2 * half * i) / n; pts.push({ x: this.cx + Math.cos(t) * r0, y: this.cy + Math.sin(t) * r0 }); }
    return pts;
  }

  draw(dt) {
    const { g, gfx, cx, cy, k } = this;
    const C = g.cfg;
    gfx.clear();
    this.seaG.clear();
    this.seaG.fillStyle(INK.sea, 1).fillCircle(cx, cy, this.R);                               // la mer, sur la carte
    this.seaG.lineStyle(1, INK.pale, 0.22);                                                     // lignes de profondeur
    for (const f of [0.28, 0.5, 0.72]) gfx.strokeCircle(cx, cy, this.R * f);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; this.seaG.lineBetween(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, cx + Math.cos(a) * this.R, cy + Math.sin(a) * this.R); }
    this.seaG.lineStyle(2, INK.line, 0.9).strokeCircle(cx, cy, this.R);                         // bord de la carte
    this.seaG.lineStyle(1, INK.pale, 0.5);                                                       // portée de l'éclair, en pointillés
    for (let i = 0; i < 36; i += 2) gfx.beginPath().arc(cx, cy, C.FLASH_RANGE * k, (i / 36) * Math.PI * 2, ((i + 1) / 36) * Math.PI * 2).strokePath();
    // faisceau : jaune lampe, plus clair et plus dense quand il se concentre
    const f = g.narrow ? focus(g) : 1, fz = (f - 1) / Math.max(0.001, C.FOCUS_MAX - 1);
    const pts = g.narrow ? this.beamPoly(g.angle, C.NARROW_HALF, C.NARROW_MIN * k, this.R) : this.beamPoly(g.angle, C.WIDE_HALF, 0, C.WIDE_RANGE * k);
    const col = g.narrow ? Phaser.Display.Color.GetColor(255, Math.round(201 + 32 * fz), Math.round(74 + 94 * fz)) : INK.lamp;
    this.beamG.clear().fillStyle(col, this.mode === 'play' ? 0.8 + 0.15 * fz : 0.25).fillPoints(pts, true);
    // ennemis : silhouettes au trait blanc ; éclairés, ils se « réchauffent »
    for (const o of g.foes) {
      const p = this.pos(o), s = o.size * Math.max(0.8, k * 1.6), lit = inBeam(g, o);
      const a = o.a + Math.PI, ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca; // a = vers le phare
      const at = (fw, side) => ({ x: p.x + ca * fw * s + px * side * s, y: p.y + sa * fw * s + py * side * s });
      gfx.lineStyle(2, lit ? 0x12304f : INK.line, 1);
      if (o.kind === 'galleon' || o.kind === 'skiff') {                                   // coque pointue vers le phare
        const w = o.kind === 'galleon' ? 0.62 : 0.45, len = o.kind === 'galleon' ? 1.5 : 1.2;
        const hull = [at(len, 0), at(0.2, w), at(-1, w * 0.8), at(-1, -w * 0.8), at(0.2, -w)];
        gfx.fillStyle(lit ? INK.lampHot : INK.page, 1).fillPoints(hull, true).strokePoints(hull, true, true);
        if (o.kind === 'galleon') gfx.lineBetween(at(0.9, 0).x, at(0.9, 0).y, at(-0.7, 0).x, at(-0.7, 0).y); // pont
      } else if (o.kind === 'armor') {                                                     // Carapace : hexagone à double trait
        const hex = (r) => Array.from({ length: 6 }, (_, i) => ({ x: p.x + Math.cos(a + i * Math.PI / 3) * r, y: p.y + Math.sin(a + i * Math.PI / 3) * r }));
        gfx.fillStyle(lit ? INK.lampHot : INK.page, 1).fillPoints(hex(s), true).strokePoints(hex(s), true, true);
        gfx.lineStyle(1.5, lit ? 0x12304f : INK.line, 0.8).strokePoints(hex(s * 0.62), true, true);
      } else {                                                                              // Spectre : cercle en pointillés
        if (lit) gfx.fillStyle(INK.lampHot, 0.9).fillCircle(p.x, p.y, s);
        for (let i = 0; i < 12; i += 2) gfx.beginPath().arc(p.x, p.y, s, (i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2).strokePath();
      }
      const hpf = Math.max(0, o.hp / o.maxHp);                                              // vie : arc rouille
      gfx.lineStyle(2.5, INK.rust, 0.95).beginPath().arc(p.x, p.y, s + 6, -Math.PI / 2, -Math.PI / 2 + hpf * Math.PI * 2).strokePath();
    }
    // le phare vu de haut : octogone blanc, la lampe au centre ; jauge de concentration autour
    const oct = Array.from({ length: 8 }, (_, i) => ({ x: cx + Math.cos(i * Math.PI / 4 + Math.PI / 8) * 12, y: cy + Math.sin(i * Math.PI / 4 + Math.PI / 8) * 12 }));
    gfx.fillStyle(INK.line, 1).fillPoints(oct, true);
    gfx.fillStyle(INK.lamp, 1).fillCircle(cx, cy, 5);
    if (g.narrow && g.held > 0) {
      const c = Math.min(1, g.held / C.FOCUS_TIME);
      gfx.lineStyle(4, g.held >= C.FLASH_MIN ? INK.lamp : INK.pale, 1).beginPath().arc(cx, cy, 19, -Math.PI / 2, -Math.PI / 2 + c * Math.PI * 2).strokePath();
    }
    // éclairs en cours : cercle qui s'élargit
    this.fx.clear();
    this.flashes = this.flashes.filter((fl) => (fl.t += dt) < 0.35);
    for (const fl of this.flashes) {
      const r = (C.FLASH_RANGE * k) * (0.3 + fl.t / 0.35 * 0.7);
      this.fx.lineStyle(6 * (1 - fl.t / 0.35) + 1, INK.lampHot, (1 - fl.t / 0.35) * (0.5 + 0.5 * fl.charge)).strokeCircle(cx, cy, r);
    }
    const playing = this.mode === 'play'; // le HUD n'apparaît qu'en partie (pas derrière l'atelier)
    [this.score, this.runCoins, this.towerHp, this.hint].forEach((t) => t.setVisible(playing));
    this.score.setText(String(g.score));
    this.runCoins.setText(this.mode === 'play' ? `+${g.coins} pièces` : '');
    this.towerHp.setText(`Phare ${Math.max(0, g.hp)}/${C.TOWER_HP}`);
    this.hint.setText(this.mode === 'play' ? `Vague ${g.wave}\n` + (g.narrow ? (g.held >= C.FLASH_MIN ? 'relâche : éclair !' : 'concentre…') : 'large') : '');
  }
}
