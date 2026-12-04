// Scène de LIGHTKEEP : défendre le phare avec la lumière, puis améliorer à l'atelier.
// Règles dans src/core, décor dans decor.js, icônes dans icons.js, textes dans platform/i18n.js.
import { CONFIG } from '../core/config.js';
import { createGame, step, inBeam, focus, chooseBlessing } from '../core/rules.js';
import { drawBlessings } from '../core/blessings.js';
import { UPGRADES, costOf, configWith, pearlsFor, tierOf } from '../core/upgrades.js';
import { loadSave, writeSave } from '../platform/storage.js';
import { VERSION } from '../platform/version.js';
import { unlockAudio, killSound, hitSound, flashSound, setHum, rubySound, setMuted, pauseAudio } from '../platform/audio.js';
import { OWN_HOST } from '../platform/host.js';
import { t, toggleLang } from '../platform/i18n.js';
import { FONT_UI as FONT, FONT_TITLE, C as INK } from './art.js';
import { Shop } from './shop.js';
import { Cards } from './cards.js';
import { Decor } from './decor.js';
import { drawIcon } from './icons.js';
import { SidePanel } from './sidepanel.js';

const RES = Math.min(3, window.devicePixelRatio || 1);
const txt = (scene, size, color = INK.lineCss, weight = '600') =>
  scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: `${size}px`, fontStyle: weight, color, resolution: RES, align: 'center' });
const backOut = (p) => { const c = 1.7; return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2; };

export class PlayScene extends Phaser.Scene {
  constructor() { super('play'); }

  create() {
    this.save = loadSave();
    this.mode = 'shop';
    this.g = createGame(Math.random, this.runConfig());
    this.hold = false;
    setMuted(this.save.muted);
    this.decor = new Decor(this);                                   // carte plein écran + vie ambiante
    this.beamG = this.add.graphics().setDepth(1);                   // le faisceau, aplat chaud
    this.gfx = this.add.graphics().setDepth(2);                     // ennemis, sillages, phare
    this.fx = this.add.graphics().setDepth(4);                      // éclairs
    this.hud = this.add.graphics().setDepth(8);                     // icônes du HUD
    this.score = txt(this, 26).setOrigin(0, 0.5).setDepth(8);
    this.runCoins = txt(this, 17, INK.lampCss).setOrigin(0, 0.5).setDepth(8);
    this.runRubies = txt(this, 17, '#E2603F').setOrigin(0, 0.5).setDepth(8);
    this.towerHp = txt(this, 22).setOrigin(1, 0.5).setDepth(8);
    this.scoreBig = txt(this, 30).setOrigin(0.5).setDepth(8);
    this.hint = txt(this, 13, INK.paleCss).setOrigin(0.5, 0).setDepth(8);
    this.banner = txt(this, 46).setFontFamily(FONT_TITLE).setFontStyle('normal').setOrigin(0.5).setDepth(9).setAlpha(0);
    this.shop = new Shop(this);
    this.cards = new Cards(this);
    this.version = txt(this, 11, INK.paleCss).setOrigin(1, 1).setDepth(40).setText(`v${VERSION}`).setVisible(OWN_HOST); // pas sur les portails
    this.flashes = [];
    this.born = new Map(); // id → moment d'apparition (animation « pop » + éclaboussure)

    this.side = new SidePanel(this);
    this.input.mouse?.disableContextMenu();
    this.input.on('pointerdown', (p) => { if (!p.wasTouch && p.button !== 0) return; this.holdId = p.id; this.onDown(p); });
    const up = (p) => { if (p.id === this.holdId) this.hold = false; };
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);
    const release = () => { this.hold = false; this.spaceDown = false; };
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', () => { release(); pauseAudio(document.hidden); });
    const kb = this.input.keyboard;
    kb?.on('keydown-SPACE', (e) => {
      unlockAudio();
      if (this.mode === 'play' && !this.cards.visible) { this.hold = true; this.spaceDown = true; return; }
      if (e.repeat || this.spaceDown || this.cards.visible) return;           // pas de relance avec Espace resté enfoncé
      if (this.mode === 'shop' && this.time.now >= (this.canTapAt || 0)) this.startRun();
    });
    kb?.on('keyup-SPACE', () => { this.hold = false; this.spaceDown = false; });
    kb?.on('keydown-ENTER', () => { if (this.mode === 'shop' && this.time.now >= (this.canTapAt || 0)) this.startRun(); });
    ['ONE', 'TWO', 'THREE'].forEach((k, i) => kb?.on(`keydown-${k}`, () => this.pickCard(i)));
    kb?.on('keydown-M', () => { this.save.muted = !this.save.muted; setMuted(this.save.muted); writeSave(this.save); });
    this.scale.on('resize', () => this.layout());
    this.layout();
    this.shop.show(this.save, t('intro'));
    if (OWN_HOST) window.__lightkeep = this; // tests automatiques (jamais sur un portail)
    document.getElementById('loading')?.remove();
  }

  layout() {
    const { width: w, height: h } = this.scale;
    this.ui = Math.min(1.45, Math.max(1, Math.min(w, h) / 720)); // tailles plus grandes sur grand écran
    const hud = 62 * this.ui;
    this.R = Math.min(w - 16, h - hud - 16) / 2;
    this.cx = w / 2;
    this.cy = hud + (h - hud) / 2;
    this.k = this.R / CONFIG.R_SEA;
    this.decor.layout(w, h, this.cx, this.cy, this.R);
    const u = this.ui;
    this.score.setFontSize(Math.round(24 * u)).setPosition(40 * u, 22 * u);
    this.runCoins.setFontSize(Math.round(18 * u)).setPosition(40 * u, 50 * u);
    this.runRubies.setFontSize(Math.round(18 * u));
    this.towerHp.setFontSize(Math.round(22 * u)).setPosition(w - 14, 22 * u);
    this.scoreBig.setFontSize(Math.round(30 * u)).setPosition(w / 2, 24 * u);
    this.hint.setFontSize(Math.round(15 * u));
    this.banner.setFontSize(Math.round(46 * u));
    this.hint.setPosition(w / 2, this.cy + 30); // état du faisceau, juste sous le phare
    this.banner.setPosition(w / 2, this.cy - this.R * 0.45);
    this.coinTarget = { x: 22 * this.ui, y: 50 * this.ui };
    this.shop.layout();
    this.cards.layout();
    this.version.setPosition(w - 6, h - 4); // coin bas droit
  }

  onDown(p) {
    unlockAudio();
    if (this.cards.visible) { // pause entre deux vagues : choisir une carte
      const i = this.cards.hit(p.x, p.y);
      if (i >= 0) this.pickCard(i);
      this.hold = false;
      return;
    }
    if (this.mode === 'play') { this.hold = true; return; }
    if (this.time.now < (this.canTapAt || 0)) return;
    const hit = this.shop.hit(p.x, p.y);
    if (hit === 'play') return this.startRun();
    if (this.shop.confirm && hit !== 'maree') { this.shop.confirm = false; return this.shop.layout(); }
    if (hit === 'maree') return this.maree();
    if (hit === 'lang') { toggleLang(); return this.shop.show(this.save, t('intro')); }
    if (this.shop.confirm) { this.shop.confirm = false; this.shop.layout(); }
    if (typeof hit === 'number') this.buy(UPGRADES[hit]);
  }

  pickCard(i) {
    if (!this.cards.visible || !this.cards.list[i]) return;
    chooseBlessing(this.g, this.cards.list[i]); this.cards.hide(); this.hold = false;
    this.showBanner(this.g.fog ? t('wave', this.g.wave) : t('wave', this.g.wave));
    if (this.g.fog) this.floatText({ x: this.cx, y: this.cy - this.R * 0.25 }, t('fog'), INK.paleCss, 2600);
  }

  /** Marée (prestige) : 2 touchers. Pièces et améliorations à zéro, perles gagnées pour toujours (les rubis restent). */
  maree() {
    if (!this.shop.confirm) { this.shop.confirm = true; return this.shop.layout(); }
    const gain = pearlsFor(this.save.cycleCoins || 0);
    this.save = { ...this.save, coins: 0, levels: { lens: this.save.levels.lens || 0 }, cycleCoins: 0, bestWave: 0, pearls: (this.save.pearls || 0) + gain };
    writeSave(this.save);
    this.shop.confirm = false;
    this.shop.show(this.save, t('mareeDone', gain));
  }

  buy(u) {
    const lv = this.save.levels[u.id] || 0;
    const cost = costOf(u, lv);
    const field = u.currency === 'ruby' ? 'rubies' : 'coins';
    if (lv >= u.max || (this.save[field] || 0) < cost) return;
    this.save[field] -= cost;
    this.save.levels[u.id] = lv + 1;
    writeSave(this.save);
    this.shop.layout();
  }

  runConfig() { return configWith(CONFIG, this.save.levels, this.save.pearls, tierOf(this.save.bestWaveEver, CONFIG)); }

  startRun() {
    if (this.mode === 'play') return;
    this.g = createGame(Math.random, this.runConfig());
    this.born.clear();
    this.mode = 'play';
    this.hold = false;
    this.shop.hide();
    this.showBanner(t('wave', 1));
  }

  endRun() {
    this.mode = 'shop';
    const g = this.g;
    this.save.coins += g.coins;
    this.save.rubies = (this.save.rubies || 0) + g.rubies;
    this.save.cycleCoins = (this.save.cycleCoins || 0) + g.coins;
    this.save.bestWave = Math.max(this.save.bestWave || 0, g.wave);
    const tierBefore = tierOf(this.save.bestWaveEver, CONFIG);
    this.save.bestWaveEver = Math.max(this.save.bestWaveEver || 0, g.wave);
    const tierNow = tierOf(this.save.bestWaveEver, CONFIG);
    setHum(0);
    const record = g.score > this.save.best;
    if (record) this.save.best = g.score;
    writeSave(this.save);
    this.canTapAt = this.time.now + 600;
    this.shop.show(this.save, t('summary', record, g.wave, g.score, g.coins, g.kills) + (tierNow > tierBefore ? `\n${t('tier', tierNow)} (+5 %)` : ''));
  }

  /** Grande annonce au début de chaque vague : grossit, reste, s'efface. */
  showBanner(text) {
    this.tweens.killTweensOf(this.banner);
    this.banner.setText(text).setAlpha(0).setScale(0.6);
    this.tweens.add({ targets: this.banner, alpha: 1, scale: 1, duration: 260, ease: 'Back.easeOut' });
    this.tweens.add({ targets: this.banner, alpha: 0, delay: 1000, duration: 400 });
  }

  pos(o) { return { x: this.cx + Math.cos(o.a) * o.r * this.k, y: this.cy + Math.sin(o.a) * o.r * this.k }; }

  update(_, deltaMs) {
    const dt = Math.min(deltaMs / 1000, 0.05);
    if (this.mode === 'play') {
      for (const ev of step(this.g, dt, this.hold)) {
        if (ev.type === 'spawn') this.spawnFx(ev.o);
        if (ev.type === 'kill') this.deathFx(ev.o, ev.coins, ev.ruby);
        if (ev.type === 'hit') { this.cameras.main.shake(160, 0.01); this.cameras.main.flash(140, 140, 30, 30); hitSound(); }
        if (ev.type === 'flash') { this.flashes.push({ t: 0, charge: ev.charge }); this.cameras.main.flash(90, 255, 240, 190); flashSound(ev.charge); this.cameras.main.shake(120, 0.002 + 0.006 * ev.charge); }
        if (ev.type === 'waveEnd') { this.hold = false; setHum(0); this.cards.show(ev.wave, drawBlessings()); }
        if (ev.type === 'blast') this.blastFx(ev.o);
        if (ev.type === 'buoy') { const p = this.pos(ev.b); this.floatText(p, `+${ev.coins}`); for (let i = 0; i < 4; i++) this.flyToHud(p, INK.lamp, 4, i * 70); }
        if (ev.type === 'over') this.endRun();
      }
    }
    setHum(this.mode === 'play' && !this.g.paused && this.g.narrow ? (focus(this.g) - 1) / (this.g.cfg.FOCUS_MAX - 1) : 0);
    this.decor.update(dt);
    this.updateCursor();
    this.draw(dt);
    this.side.update(this, null, (g2, kind, x, y, s) => this.drawFoe(g2, { kind, a: -Math.PI / 2, id: 0 }, { x, y }, s, false, 1));
  }

  /** Souris : curseur « main » et surbrillance sur tout ce qui se clique. */
  updateCursor() {
    const p = this.input.activePointer;
    if (!p || p.wasTouch) return;
    let hot = false;
    if (this.cards.visible) hot = this.cards.hit(p.x, p.y) >= 0;
    else if (this.mode === 'shop') { const h = this.shop.hit(p.x, p.y); this.shop.setHover(h); hot = h !== null; }
    const cur = hot ? 'pointer' : 'default';
    if (cur !== this.cursor) { this.cursor = cur; this.input.setDefaultCursor(cur); }
  }

  /** Apparition : éclaboussure en cercle, l'ennemi grossit d'un coup (« pop »). */
  spawnFx(o) {
    this.born.set(o.id, this.time.now);
    const p = this.pos(o);
    const ring = this.add.circle(p.x, p.y, 4).setStrokeStyle(2, INK.line, 0.9).setDepth(3);
    this.tweens.add({ targets: ring, scale: 5, alpha: 0, duration: 450, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
  }

  /** Destruction : flash blanc, onde, débris ; pièces (et parfois un rubis) qui s'envolent vers le compteur. */
  deathFx(o, coins, ruby) {
    const p = this.pos(o), big = o.kind === 'galleon' || o.kind === 'armor';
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
    // pièces qui volent jusqu'au compteur (1 à 4 selon la valeur)
    for (let i = 0; i < Math.min(4, 1 + Math.floor(coins / 4)); i++) this.flyToHud(p, INK.lamp, 4, i * 60, () => this.tweens.add({ targets: this.runCoins, scale: { from: 1.3, to: 1 }, duration: 160 }));
    if (ruby) { // rare : un rubis
      rubySound();
      const gem = this.add.graphics().setDepth(7);
      drawIcon(gem, 'ruby', 0, 0, 18, INK.rust, 2.5);
      gem.setPosition(p.x, p.y).setScale(0.2);
      this.tweens.add({ targets: gem, scale: 1.6, duration: 260, ease: 'Back.easeOut' });
      this.tweens.add({ targets: gem, x: 24, y: 76, scale: 0.8, delay: 520, duration: 520, ease: 'Cubic.easeIn', onComplete: () => gem.destroy() });
      this.floatText({ x: p.x, y: p.y - 22 }, t('rubies'), '#E2603F');
    }
  }

  blastFx(o) {
    const p = this.pos(o);
    const ring = this.add.circle(p.x, p.y, 6).setStrokeStyle(4, INK.rust, 1).setDepth(6);
    this.tweens.add({ targets: ring, scale: (CONFIG.MINE.blastR * this.k) / 6, alpha: 0, duration: 360, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    this.cameras.main.shake(140, 0.006);
  }

  flyToHud(p, color, r, delay, done) {
    const c = this.add.circle(p.x, p.y, r, color).setStrokeStyle(1.5, 0x12304f, 1).setDepth(7);
    this.tweens.add({ targets: c, x: this.coinTarget.x, y: this.coinTarget.y, delay, duration: 520, ease: 'Cubic.easeIn', onComplete: () => { c.destroy(); done?.(); } });
  }

  floatText(p, s, color = INK.lampCss, dur = 650) {
    const tx = txt(this, Math.round(17 * this.ui), color).setOrigin(0.5).setPosition(p.x, p.y).setDepth(6).setText(s).setWordWrapWidth(Math.min(360, this.scale.width - 40));
    this.tweens.add({ targets: tx, y: p.y - 26, alpha: 0, delay: dur > 1000 ? dur - 700 : 0, duration: 650, onComplete: () => tx.destroy() });
  }

  /** Silhouette d'un ennemi (aussi utilisée dans le journal de bord). */
  drawFoe(gfx, o, p, s, lit, alpha = 1, now = this.time.now) {
    const a = o.a + Math.PI, ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca; // a = vers le phare
    const at = (fw, side) => ({ x: p.x + ca * fw * s + px * side * s, y: p.y + sa * fw * s + py * side * s });
    const ink = lit ? 0x12304f : INK.line, fill = lit ? INK.lampHot : INK.page;
    if (o.kind === 'galleon' || o.kind === 'skiff' || o.kind === 'armor') { // sillage
      gfx.lineStyle(1.2, INK.line, 0.35 * alpha);
      const w0 = Math.sin(now / 180 + o.id) * 0.15;
      gfx.lineBetween(at(-1.1, 0.3).x, at(-1.1, 0.3).y, at(-2.4, 0.8 + w0).x, at(-2.4, 0.8 + w0).y);
      gfx.lineBetween(at(-1.1, -0.3).x, at(-1.1, -0.3).y, at(-2.4, -0.8 - w0).x, at(-2.4, -0.8 - w0).y);
    }
    gfx.lineStyle(2, ink, alpha);
    if (o.kind === 'galleon' || o.kind === 'skiff') {
      const w = o.kind === 'galleon' ? 0.62 : 0.45, len = o.kind === 'galleon' ? 1.5 : 1.2;
      const hull = [at(len, 0), at(0.2, w), at(-1, w * 0.8), at(-1, -w * 0.8), at(0.2, -w)];
      gfx.fillStyle(fill, alpha).fillPoints(hull, true).strokePoints(hull, true, true);
      if (o.kind === 'galleon') gfx.lineBetween(at(0.9, 0).x, at(0.9, 0).y, at(-0.7, 0).x, at(-0.7, 0).y);
    } else if (o.kind === 'armor') {
      const hex = (r) => Array.from({ length: 6 }, (_, i) => ({ x: p.x + Math.cos(a + i * Math.PI / 3) * r, y: p.y + Math.sin(a + i * Math.PI / 3) * r }));
      gfx.fillStyle(fill, alpha).fillPoints(hex(s), true).strokePoints(hex(s), true, true);
      gfx.lineStyle(1.5, ink, 0.8 * alpha).strokePoints(hex(s * 0.62), true, true);
    } else if (o.kind === 'mine') { // méduse-mine : dôme + tentacules qui ondulent
      gfx.fillStyle(lit ? INK.lampHot : INK.rust, 0.9 * alpha).beginPath().arc(p.x, p.y, s, Math.PI, 0).closePath().fillPath();
      gfx.lineStyle(2, ink, alpha).beginPath().arc(p.x, p.y, s, Math.PI, 0).closePath().strokePath();
      for (let i = -1; i <= 1; i++) { const x = p.x + i * s * 0.55, wv = Math.sin(now / 150 + i) * s * 0.2; gfx.lineBetween(x, p.y, x + wv, p.y + s * 1.1); }
    } else { // Spectre : cercle en pointillés qui flotte et tourne
      const bob = Math.sin(now / 300 + o.id) * 2;
      if (lit) gfx.fillStyle(INK.lampHot, 0.9 * alpha).fillCircle(p.x, p.y + bob, s);
      gfx.lineStyle(2.6, ink, alpha);
      for (let i = 0; i < 12; i += 2) gfx.beginPath().arc(p.x, p.y + bob, s, (i / 12) * Math.PI * 2 + now / 900, ((i + 1) / 12) * Math.PI * 2 + now / 900).strokePath();
    }
  }

  beamPoly(a, half, r0, r1) {
    const pts = [], n = 18;
    for (let i = 0; i <= n; i++) { const tt = a - half + (2 * half * i) / n; pts.push({ x: this.cx + Math.cos(tt) * r1, y: this.cy + Math.sin(tt) * r1 }); }
    if (r0 <= 0) pts.push({ x: this.cx, y: this.cy });
    else for (let i = n; i >= 0; i--) { const tt = a - half + (2 * half * i) / n; pts.push({ x: this.cx + Math.cos(tt) * r0, y: this.cy + Math.sin(tt) * r0 }); }
    return pts;
  }

  draw(dt) {
    const { g, gfx, cx, cy, k } = this;
    const C = g.cfg, now = this.time.now;
    gfx.clear();
    // portée de l'éclair, en pointillés (rappel discret)
    gfx.lineStyle(1, INK.pale, 0.45);
    for (let i = 0; i < 36; i += 2) gfx.beginPath().arc(cx, cy, C.FLASH_RANGE * k, (i / 36) * Math.PI * 2, ((i + 1) / 36) * Math.PI * 2).strokePath();
    // faisceau : jaune lampe, plus clair et plus dense quand il se concentre
    const f = g.narrow ? focus(g) : 1, fz = (f - 1) / Math.max(0.001, C.FOCUS_MAX - 1);
    const pts = g.narrow ? this.beamPoly(g.angle, C.NARROW_HALF, C.NARROW_MIN * k, this.R) : this.beamPoly(g.angle, C.WIDE_HALF, 0, C.WIDE_RANGE * k);
    const col = g.narrow ? Phaser.Display.Color.GetColor(255, Math.round(201 + 32 * fz), Math.round(74 + 94 * fz)) : INK.lamp;
    this.beamG.clear().fillStyle(col, this.mode === 'play' ? 0.8 + 0.15 * fz : 0.25).fillPoints(pts, true);
    // ennemis : silhouettes au trait blanc ; en brouillard, invisibles hors de la lumière
    for (const o of g.foes) {
      const p = this.pos(o), lit = inBeam(g, o);
      const age = (now - (this.born.get(o.id) ?? now - 1000)) / 260;
      const s = o.size * Math.max(1.1, k * 1.7) * this.ui * (age < 1 ? Math.max(0.05, backOut(age)) : 1); // pop d'apparition
      const alpha = g.fog && !lit ? 0.12 : 1;
      this.drawFoe(gfx, o, p, s, lit, alpha, now);
      const hpf = Math.max(0, o.hp / o.maxHp);
      gfx.lineStyle(2.5, INK.rust, 0.95 * alpha).beginPath().arc(p.x, p.y, s + 6, -Math.PI / 2, -Math.PI / 2 + hpf * Math.PI * 2).strokePath();
    }
    // bouées : anneau blanc à croix, jauge jaune quand on les éclaire
    for (const bu of g.buoys || []) {
      const p = this.pos(bu), r = 8 * this.ui, bob = Math.sin(now / 250 + bu.id) * 1.5;
      gfx.fillStyle(INK.line, 1).fillCircle(p.x, p.y + bob, r);
      gfx.lineStyle(3, INK.rust, 1).lineBetween(p.x - r, p.y + bob, p.x + r, p.y + bob).lineBetween(p.x, p.y + bob - r, p.x, p.y + bob + r);
      gfx.lineStyle(3, INK.lamp, 1).beginPath().arc(p.x, p.y + bob, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.min(1, bu.lit / C.BUOY_NEED) * Math.PI * 2).strokePath();
    }
    // le phare vu de haut : îlot, octogone blanc, lampe qui scintille ; jauge de concentration autour
    gfx.fillStyle(INK.sea, 1).fillCircle(cx, cy, 20);
    gfx.lineStyle(1.5, INK.line, 0.7).strokeCircle(cx, cy, 20);
    const oct = Array.from({ length: 8 }, (_, i) => ({ x: cx + Math.cos(i * Math.PI / 4 + Math.PI / 8) * 12, y: cy + Math.sin(i * Math.PI / 4 + Math.PI / 8) * 12 }));
    gfx.fillStyle(INK.line, 1).fillPoints(oct, true);
    gfx.fillStyle(INK.lamp, 1).fillCircle(cx, cy, 5 + Math.sin(now / 160) * 0.8);
    const tier = tierOf(this.save.bestWaveEver, CONFIG); // palier du phare : une galerie de plus par palier
    for (let i = 0; i < tier; i++) gfx.lineStyle(1.5, INK.lamp, 0.8).strokeCircle(cx, cy, 14 + i * 3);
    if (g.narrow && g.held > 0) {
      const c = Math.min(1, g.held / C.FOCUS_TIME);
      gfx.lineStyle(4, g.held >= C.FLASH_MIN ? INK.lamp : INK.pale, 1).beginPath().arc(cx, cy, 24, -Math.PI / 2, -Math.PI / 2 + c * Math.PI * 2).strokePath();
    }
    // éclairs en cours : cercle qui s'élargit
    this.fx.clear();
    this.flashes = this.flashes.filter((fl) => (fl.t += dt) < 0.35);
    for (const fl of this.flashes) {
      const r = (C.FLASH_RANGE * k) * (0.3 + fl.t / 0.35 * 0.7);
      this.fx.lineStyle(6 * (1 - fl.t / 0.35) + 1, INK.lampHot, (1 - fl.t / 0.35) * (0.5 + 0.5 * fl.charge)).strokeCircle(cx, cy, r);
    }
    // HUD : icônes dessinées (vague, pièce, rubis, phare) + chiffres
    const playing = this.mode === 'play';
    [this.score, this.runCoins, this.runRubies, this.towerHp, this.hint, this.scoreBig].forEach((o) => o.setVisible(playing));
    this.hud.clear();
    if (!playing) return;
    const u = this.ui;
    drawIcon(this.hud, 'wave', 22 * u, 22 * u, 18 * u, INK.line);
    drawIcon(this.hud, 'coin', 22 * u, 50 * u, 16 * u, INK.lamp);
    this.score.setText(t('wave', g.wave));
    this.scoreBig.setText(String(g.score));
    this.runCoins.setText(String(g.coins));
    this.runRubies.setVisible(g.rubies > 0).setText(String(g.rubies)).setPosition(40 * u + this.runCoins.width + 30 * u, 50 * u);
    if (g.rubies > 0) drawIcon(this.hud, 'ruby', 40 * u + this.runCoins.width + 18 * u, 50 * u, 14 * u, INK.rust);
    this.towerHp.setText(`${Math.max(0, g.hp)}/${C.TOWER_HP}`);
    drawIcon(this.hud, 'tower', this.scale.width - 26 * u - this.towerHp.width, 22 * u, 20 * u, INK.line);
    this.hint.setText(g.narrow ? (g.held >= C.FLASH_MIN ? t('release') : t('focus')) : t('wide'));
  }
}
