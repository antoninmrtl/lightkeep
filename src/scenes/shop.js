// Atelier responsive : 1 colonne sur mobile (cibles ≥ 44 px, textes qui ne débordent pas), 2 colonnes sur PC,
// tailles proportionnelles au grand écran, survol à la souris, Marée avec confirmation explicite.
import { UPGRADES, costOf, pearlsFor, pearlMult, MAREE_WAVE } from '../core/upgrades.js';
import { FONT_UI as FONT, FONT_TITLE, C as INK } from './art.js';
import { drawIcon } from './icons.js';
import { t, upgradeText } from '../platform/i18n.js';

const RES = Math.min(3, window.devicePixelRatio || 1);
const txt = (scene, size, color = INK.lineCss) =>
  scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: `${size}px`, fontStyle: '600', color, resolution: RES }).setDepth(21);
const title = (scene, size, color) => txt(scene, size, color).setFontFamily(FONT_TITLE).setFontStyle('normal');
const ease = (p) => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3;

/** Écrit `str` dans le texte en coupant avec « … » s'il dépasse maxW. */
function fitText(o, str, maxW) {
  o.setText(str);
  if (o.width <= maxW) return o;
  let s = str;
  while (s.length > 2 && o.width > maxW) { s = s.slice(0, -1); o.setText(s.trimEnd() + '…'); }
  return o;
}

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
    this.maree = txt(scene, 15).setOrigin(0.5).setAlign('center');
    this.lang = txt(scene, 14).setOrigin(0.5);
    this.keys = txt(scene, 12, INK.paleCss).setOrigin(0.5, 1);
    this.confirm = false;
    this.visible = false;
    this.reveal = 1;
    this.hover = null;
  }

  show(save, summary = '') {
    this.save = save; this.summaryText = summary; this.confirm = false; this.setVisible(true);
    this.reveal = 0; // entrée animée : les fiches arrivent l'une après l'autre
    this.scene.tweens.addCounter({ from: 0, to: 1, duration: 650, onUpdate: (tw) => { this.reveal = tw.getValue(); this.layout(); } });
    this.layout();
  }
  hide() { this.setVisible(false); }
  setVisible(v) {
    this.visible = v;
    [this.bg, this.g, this.icons, this.title, this.coins, this.summary, this.play, this.maree, this.lang, this.keys, ...this.rows.flatMap((r) => [r.name, r.desc, r.cost])].forEach((o) => o.setVisible(v));
  }
  setHover(h) { if (h !== this.hover) { this.hover = h; this.layout(); } }

  layout() {
    if (!this.visible) return;
    const { width: w, height: h } = this.scene.scale;
    const ui = Math.min(1.45, Math.max(1, Math.min(w, h) / 720)); // grandit sur grand écran, jamais sous 1
    const twoCols = w >= 900;
    const cw = twoCols ? Math.min(1060 * ui, w - 48) : Math.min(460, w - 20), x0 = (w - cw) / 2;
    const colW = twoCols ? (cw - 16 * ui) / 2 : cw, perCol = twoCols ? 4 : 8;
    const g = this.g.clear(), ic = this.icons.clear();
    this.bg.setSize(w, h);
    // en-tête : titre, langue (cible ≥ 44 px), pièces / rubis / perles, résumé
    this.title.setFontSize(Math.round(40 * ui)).setText('Lightkeep').setPosition(w / 2, 8 * ui).setScale(0.9 + 0.1 * ease(this.reveal * 2));
    const lw = 96 * ui, lh = 44;
    this.langRect = { x: w - lw - 8, y: 8, w: lw, h: lh };
    g.fillStyle(INK.page, 1).fillRoundedRect(this.langRect.x, 8, lw, lh, 6);
    g.lineStyle(this.hover === 'lang' ? 2.5 : 1.5, this.hover === 'lang' ? INK.lamp : INK.pale, 0.9).strokeRoundedRect(this.langRect.x, 8, lw, lh, 6);
    this.lang.setFontSize(Math.round(14 * ui)).setText(t('lang')).setPosition(this.langRect.x + lw / 2, 8 + lh / 2);
    const coinY = 8 * ui + this.title.height + 4;
    const line = `${this.save.coins} ${t('coins')}${this.save.rubies ? `     ${this.save.rubies} ${t('rubies')}` : ''}${this.save.pearls ? `     ${this.save.pearls} ${t('pearls')} ×${pearlMult(this.save.pearls).toFixed(2)}` : ''}`;
    this.coins.setFontSize(Math.round(20 * ui)).setText(line);
    const cx0 = w / 2 - this.coins.width / 2 + 12 * ui;
    this.coins.setPosition(cx0, coinY);
    drawIcon(ic, 'coin', cx0 - 14 * ui, coinY, 16 * ui, INK.lamp);
    const summary = this.confirm ? `${t('mareeConfirm2', this.save.coins)}\n${t('cancel')}` : (this.summaryText || t('record', this.save.best));
    this.summary.setFontSize(Math.round(14 * ui)).setColor(this.confirm ? '#E2603F' : INK.paleCss).setText(summary).setPosition(w / 2, coinY + 16 * ui).setWordWrapWidth(Math.min(cw, w - 24));
    const top = coinY + 16 * ui + this.summary.height + 10 * ui;
    // fiches d'amélioration
    const footer = 52 + 14 + (twoCols ? 26 : 0);
    const rowH = twoCols ? Math.min(78 * ui, (h - top - footer - 10) / perCol) : Math.max(54, Math.min(64, (h - top - footer - 6) / perCol));
    this.rects = [];
    UPGRADES.forEach((u, i) => {
      const lv = this.save.levels[u.id] || 0, maxed = lv >= u.max, cost = costOf(u, lv);
      const wallet = u.currency === 'ruby' ? this.save.rubies || 0 : this.save.coins;
      const can = !maxed && wallet >= cost;
      const col = twoCols ? Math.floor(i / perCol) : 0, rowI = twoCols ? i % perCol : i;
      const p = ease(this.reveal * 1.8 - i * 0.1), dy = (1 - p) * 18;
      const x = x0 + col * (colW + 16 * ui), y = top + rowI * rowH + dy, hh = rowH - 6;
      const bw = Math.max(76, 84 * ui), bh = Math.max(44, hh - 10), hov = this.hover === i;
      const [name, desc] = upgradeText(u.id);
      g.fillStyle(INK.paper, p).fillRoundedRect(x, y, colW, hh, 6);
      if (hov) g.lineStyle(2.5, INK.lamp, p).strokeRoundedRect(x + 1, y + 1, colW - 2, hh - 2, 6);
      const bx = x + colW - bw - 6, by = y + (hh - bh) / 2;
      g.fillStyle(maxed ? INK.paper : can ? (hov ? INK.lampHot : INK.lamp) : INK.off, p).fillRoundedRect(bx, by, bw, bh, 6);
      g.lineStyle(1.5, 0x12304f, 0.6 * p).strokeRoundedRect(bx, by, bw, bh, 6);
      drawIcon(ic, u.id, x + 22 * ui, y + hh / 2, 22 * ui, 0x12304f);
      if (u.currency === 'ruby' && !maxed) drawIcon(ic, 'ruby', bx + 14, y + hh / 2, 13 * ui, INK.rust);
      const r = this.rows[i], textX = x + 44 * ui, textW = bx - textX - 8;
      r.name.setFontSize(Math.round(18 * ui)).setPosition(textX, y + hh / 2 - 2).setOrigin(0, 1).setAlpha(p);
      fitText(r.name, `${name}  ${t('level')} ${lv}`, textW);
      r.desc.setFontSize(Math.round(12 * ui)).setPosition(textX, y + hh / 2 + 2).setOrigin(0, 0).setAlpha(p);
      fitText(r.desc, desc, textW);
      r.cost.setFontSize(Math.round(16 * ui)).setText(maxed ? t('max') : `${cost}`).setPosition(bx + bw / 2 + (u.currency === 'ruby' && !maxed ? 6 : 0), y + hh / 2).setColor(can ? INK.ink : INK.offCss).setAlpha(p);
      this.rects.push({ x: bx, y: by, w: bw, h: bh, i });
    });
    // pied : Jouer (+ Marée à côté quand elle est débloquée), raccourcis clavier sur PC
    const by = top + perCol * rowH + 8, bh = 52;
    const canMaree = (this.save.bestWave || 0) >= MAREE_WAVE;
    const total = Math.min(cw, canMaree ? 520 * ui : 260 * ui), gap = 10;
    const pw = canMaree ? total * 0.56 : total, mw = canMaree ? total - pw - gap : 0, px = w / 2 - total / 2;
    const pulse = 1 + 0.03 * Math.sin(this.scene.time.now / 260);
    g.fillStyle(this.hover === 'play' ? INK.lampHot : INK.lamp, 1).fillRoundedRect(px + pw * (1 - pulse) / 2, by, pw * pulse, bh, 6);
    this.play.setFontSize(Math.round(26 * ui)).setText(t('play')).setPosition(px + pw / 2, by + bh / 2);
    this.playRect = { x: px, y: by, w: pw, h: bh };
    this.maree.setVisible(this.visible && canMaree);
    this.mareeRect = null;
    if (canMaree) {
      const mx = px + pw + gap;
      g.fillStyle(this.confirm ? INK.rust : INK.page, 1).fillRoundedRect(mx, by, mw, bh, 6);
      g.lineStyle(2, this.hover === 'maree' ? INK.lamp : INK.line, 0.9).strokeRoundedRect(mx, by, mw, bh, 6);
      this.maree.setFontSize(Math.round(14 * ui)).setText(this.confirm ? t('mareeConfirm') : t('mareeBtn', pearlsFor(this.save.cycleCoins || 0))).setWordWrapWidth(mw - 10).setPosition(mx + mw / 2, by + bh / 2);
      this.mareeRect = { x: mx, y: by, w: mw, h: bh };
    }
    this.keys.setVisible(this.visible && twoCols).setFontSize(Math.round(12 * ui)).setText(t('keys')).setPosition(w / 2, h - 8);
  }

  /** 'play', 'maree', 'lang', un indice d'amélioration, ou null selon le point. */
  hit(x, y) {
    if (!this.visible) return null;
    const inR = (r) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    if (inR(this.playRect)) return 'play';
    if (inR(this.mareeRect)) return 'maree';
    if (inR(this.langRect)) return 'lang';
    const r = (this.rects || []).find(inR);
    return r ? r.i : null;
  }
}
