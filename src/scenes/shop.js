// Atelier : les pièces achètent des améliorations permanentes, Marée (prestige), langue, puis « Jouer ».
import { UPGRADES, costOf, pearlsFor, pearlMult, MAREE_WAVE } from '../core/upgrades.js';
import { FONT_UI as FONT, FONT_TITLE, C as INK } from './art.js';
import { drawIcon } from './icons.js';
import { t, upgradeText } from '../platform/i18n.js';

const RES = Math.min(3, window.devicePixelRatio || 1);
const txt = (scene, size, color = INK.lineCss, weight = '600') =>
  scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: `${size}px`, fontStyle: weight, color, resolution: RES }).setDepth(21);
const title = (scene, size, color) => txt(scene, size, color).setFontFamily(FONT_TITLE).setFontStyle('normal');
const ease = (p) => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3;

export class Shop {
  constructor(scene) {
    this.scene = scene;
    this.bg = scene.add.rectangle(0, 0, 10, 10, INK.page, 0.9).setOrigin(0).setDepth(20);
    this.g = scene.add.graphics().setDepth(20);
    this.icons = scene.add.graphics().setDepth(22);
    this.title = title(scene, 42).setOrigin(0.5, 0);
    this.coins = txt(scene, 20, INK.lampCss).setOrigin(0, 0.5);
    this.summary = txt(scene, 14, INK.paleCss).setOrigin(0.5, 0).setAlign('center');
    this.rows = UPGRADES.map(() => ({ name: title(scene, 18, INK.ink), desc: txt(scene, 12, INK.inkSoft), cost: txt(scene, 16).setOrigin(0.5) }));
    this.play = title(scene, 26, INK.ink).setOrigin(0.5);
    this.maree = txt(scene, 15).setOrigin(0.5);
    this.lang = txt(scene, 13).setOrigin(0.5);
    this.confirm = false;
    this.visible = false;
    this.reveal = 1;
  }

  /** save = { coins, levels, best, pearls… } ; summary = texte de la dernière partie (ou ''). */
  show(save, summary = '') {
    this.save = save; this.summaryText = summary; this.setVisible(true);
    this.reveal = 0; // entrée animée : les fiches arrivent l'une après l'autre
    this.scene.tweens.addCounter({ from: 0, to: 1, duration: 650, onUpdate: (tw) => { this.reveal = tw.getValue(); this.layout(); } });
    this.layout();
  }
  hide() { this.setVisible(false); }
  setVisible(v) {
    this.visible = v;
    [this.bg, this.g, this.icons, this.title, this.coins, this.summary, this.play, this.maree, this.lang, ...this.rows.flatMap((r) => [r.name, r.desc, r.cost])].forEach((o) => o.setVisible(v));
  }

  layout() {
    if (!this.visible) return;
    const { width: w, height: h } = this.scene.scale;
    const cw = Math.min(440, w - 24), x0 = (w - cw) / 2;
    const rowH = Math.max(46, Math.min(58, (h - 300) / UPGRADES.length));
    const g = this.g.clear(), ic = this.icons.clear();
    this.bg.setSize(w, h);
    this.title.setText('Lightkeep').setPosition(w / 2, 12).setScale(0.9 + 0.1 * ease(this.reveal * 2));
    // bouton de langue, en haut à droite
    const lw = 84, lh = 32;
    this.langRect = { x: w - lw - 10, y: 10, w: lw, h: lh };
    g.lineStyle(1.5, INK.pale, 0.9).strokeRoundedRect(this.langRect.x, 10, lw, lh, 6);
    this.lang.setText(t('lang')).setPosition(this.langRect.x + lw / 2, 10 + lh / 2);
    // pièces et perles, avec icônes
    const coinLine = `${this.save.coins} ${t('coins')}${this.save.rubies ? `     ${this.save.rubies} ${t('rubies')}` : ''}${this.save.pearls ? `     ${this.save.pearls} ${t('pearls')} ×${pearlMult(this.save.pearls).toFixed(2)}` : ''}`;
    this.coins.setText(coinLine);
    const cx0 = w / 2 - this.coins.width / 2 + 12;
    this.coins.setPosition(cx0, 70);
    drawIcon(ic, 'coin', cx0 - 14, 70, 16, INK.lamp);

    this.summary.setText(this.summaryText || t('record', this.save.best)).setPosition(w / 2, 90);
    const top = 90 + this.summary.height + 12;
    this.rects = [];
    UPGRADES.forEach((u, i) => {
      const lv = this.save.levels[u.id] || 0, maxed = lv >= u.max, cost = costOf(u, lv);
      const wallet = u.currency === 'ruby' ? this.save.rubies || 0 : this.save.coins;
      const can = !maxed && wallet >= cost;
      const p = ease(this.reveal * 1.8 - i * 0.12), dy = (1 - p) * 18;
      const y = top + i * rowH + dy, bw = 88;
      const [name, desc] = upgradeText(u.id);
      g.fillStyle(INK.paper, p).fillRoundedRect(x0, y, cw, rowH - 6, 6);
      g.fillStyle(maxed ? INK.paper : can ? INK.lamp : INK.off, p).fillRoundedRect(x0 + cw - bw - 6, y + 5, bw, rowH - 16, 6);
      g.lineStyle(1.5, 0x12304f, 0.6 * p).strokeRoundedRect(x0 + cw - bw - 6, y + 5, bw, rowH - 16, 6);
      drawIcon(ic, u.id, x0 + 22, y + (rowH - 6) / 2, 22, 0x12304f);
      ic.setAlpha(1);
      const r = this.rows[i];
      r.name.setText(`${name}  ${t('level')} ${lv}`).setPosition(x0 + 44, y + 5).setAlpha(p);
      r.desc.setText(desc).setPosition(x0 + 44, y + 27).setWordWrapWidth(cw - bw - 60).setAlpha(p);
      if (u.currency === 'ruby' && !maxed) drawIcon(ic, 'ruby', x0 + cw - bw + 10, y + (rowH - 6) / 2, 13, 0xe2603f);
      r.cost.setText(maxed ? t('max') : `${cost}`).setPosition(x0 + cw - bw / 2 - 6, y + (rowH - 6) / 2).setColor(can ? INK.ink : INK.offCss).setAlpha(p);
      this.rects.push({ x: x0 + cw - bw - 6, y: y + 5, w: bw, h: rowH - 16, i });
    });
    const by = top + UPGRADES.length * rowH + 8, bwp = Math.min(240, cw), bh = 56;
    const pulse = 1 + 0.03 * Math.sin(this.scene.time.now / 260); // le bouton « Jouer » respire
    g.fillStyle(INK.lamp, 1).fillRoundedRect(w / 2 - (bwp * pulse) / 2, by, bwp * pulse, bh, 6);
    this.play.setText(t('play')).setPosition(w / 2, by + bh / 2);
    this.playRect = { x: w / 2 - bwp / 2, y: by, w: bwp, h: bh };
    // Marée (prestige) : dès la vague 6, pièces + améliorations contre des Perles permanentes
    const can = (this.save.bestWave || 0) >= MAREE_WAVE;
    this.maree.setVisible(this.visible && can);
    this.mareeRect = null;
    if (can) {
      const my = by + bh + 10, mh = 44;
      g.lineStyle(2, INK.line, 0.8).strokeRoundedRect(w / 2 - bwp / 2, my, bwp, mh, 6);
      const n = pearlsFor(this.save.cycleCoins || 0);
      this.maree.setText(this.confirm ? t('mareeConfirm') : t('mareeBtn', n)).setPosition(w / 2, my + mh / 2).setWordWrapWidth(bwp - 16);
      this.mareeRect = { x: w / 2 - bwp / 2, y: my, w: bwp, h: mh };
    }
  }

  /** Renvoie 'play', 'maree', 'lang', un indice d'amélioration, ou null selon où on a touché. */
  hit(x, y) {
    const inR = (r) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    if (inR(this.playRect)) return 'play';
    if (inR(this.mareeRect)) return 'maree';
    if (inR(this.langRect)) return 'lang';
    const r = this.rects.find(inR);
    return r ? r.i : null;
  }
}
