// Atelier (rendu gris) : les pièces gagnées achètent des améliorations permanentes, puis « Jouer ».
import { UPGRADES, costOf, pearlsFor, pearlMult, MAREE_WAVE } from '../core/upgrades.js';

const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
const RES = Math.min(3, window.devicePixelRatio || 1);
const txt = (scene, size, color = '#e8eef5', weight = '700') =>
  scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: `${size}px`, fontStyle: weight, color, resolution: RES }).setDepth(21);

export class Shop {
  constructor(scene) {
    this.scene = scene;
    this.bg = scene.add.rectangle(0, 0, 10, 10, 0x0f1620, 0.94).setOrigin(0).setDepth(20);
    this.g = scene.add.graphics().setDepth(20);
    this.title = txt(scene, 34).setOrigin(0.5, 0);
    this.coins = txt(scene, 20, '#ffe27a').setOrigin(0.5, 0);
    this.summary = txt(scene, 14, '#9fb0c3', '500').setOrigin(0.5, 0).setAlign('center');
    this.rows = UPGRADES.map(() => ({ name: txt(scene, 16), desc: txt(scene, 12, '#9fb0c3', '500'), cost: txt(scene, 15).setOrigin(0.5) }));
    this.play = txt(scene, 22, '#0f1620').setOrigin(0.5);
    this.maree = txt(scene, 15, '#bfe3ff').setOrigin(0.5);
    this.confirm = false;
    this.visible = false;
  }

  /** save = { coins, levels, best } ; summary = texte de la dernière partie (ou ''). */
  show(save, summary = '') { this.save = save; this.summaryText = summary; this.setVisible(true); this.layout(); }
  hide() { this.setVisible(false); }
  setVisible(v) {
    this.visible = v;
    [this.bg, this.g, this.title, this.coins, this.summary, this.play, this.maree, ...this.rows.flatMap((r) => [r.name, r.desc, r.cost])].forEach((o) => o.setVisible(v));
  }

  layout() {
    if (!this.visible) return;
    const { width: w, height: h } = this.scene.scale;
    const cw = Math.min(420, w - 24), x0 = (w - cw) / 2;
    const rowH = Math.max(46, Math.min(58, (h - 290) / UPGRADES.length));
    this.bg.setSize(w, h);
    this.title.setText('LIGHTKEEP').setPosition(w / 2, 14);
    this.coins.setText(`${this.save.coins} pièces${this.save.pearls ? `   ${this.save.pearls} perles (×${pearlMult(this.save.pearls).toFixed(2)})` : ''}`).setPosition(w / 2, 56);
    this.summary.setText(this.summaryText || `Record : ${this.save.best}`).setPosition(w / 2, 86);
    const top = 86 + this.summary.height + 14;
    const g = this.g.clear();
    this.rects = [];
    UPGRADES.forEach((u, i) => {
      const lv = this.save.levels[u.id] || 0, maxed = lv >= u.max, cost = costOf(u, lv);
      const can = !maxed && this.save.coins >= cost;
      const y = top + i * rowH, bw = 92;
      g.fillStyle(0x1e2b3b, 1).fillRoundedRect(x0, y, cw, rowH - 6, 10);
      g.fillStyle(maxed ? 0x2d3a4a : can ? 0x3f9d5a : 0x394656, 1).fillRoundedRect(x0 + cw - bw - 6, y + 5, bw, rowH - 16, 8);
      const r = this.rows[i];
      r.name.setText(`${u.name}  niv. ${lv}`).setPosition(x0 + 12, y + 6);
      r.desc.setText(u.desc).setPosition(x0 + 12, y + 28).setWordWrapWidth(cw - bw - 30);
      r.cost.setText(maxed ? 'max' : `${cost}`).setPosition(x0 + cw - bw / 2 - 6, y + (rowH - 6) / 2).setColor(can ? '#ffffff' : '#8796a8');
      this.rects.push({ x: x0 + cw - bw - 6, y: y + 5, w: bw, h: rowH - 16, i });
    });
    const by = top + UPGRADES.length * rowH + 8, bwp = Math.min(240, cw), bh = 54;
    g.fillStyle(0xffe27a, 1).fillRoundedRect(w / 2 - bwp / 2, by, bwp, bh, bh / 2);
    this.play.setText('Jouer').setPosition(w / 2, by + bh / 2);
    this.playRect = { x: w / 2 - bwp / 2, y: by, w: bwp, h: bh };
    // Marée (prestige) : dès la vague 6, on échange pièces + améliorations contre des Perles permanentes
    const can = (this.save.bestWave || 0) >= MAREE_WAVE;
    this.maree.setVisible(this.visible && can);
    this.mareeRect = null;
    if (can) {
      const my = by + bh + 10, mh = 44;
      g.lineStyle(2, 0xbfe3ff, 0.8).strokeRoundedRect(w / 2 - bwp / 2, my, bwp, mh, mh / 2);
      const n = pearlsFor(this.save.cycleCoins || 0);
      this.maree.setText(this.confirm ? 'Confirmer : tout remettre à zéro ?' : `Marée : +${n} perle${n > 1 ? 's' : ''}`).setPosition(w / 2, my + mh / 2).setWordWrapWidth(bwp - 16);
      this.mareeRect = { x: w / 2 - bwp / 2, y: my, w: bwp, h: mh };
    }
  }

  /** Renvoie 'play', un indice d'amélioration, ou null selon où on a touché. */
  hit(x, y) {
    const inR = (r) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    if (inR(this.playRect)) return 'play';
    if (inR(this.mareeRect)) return 'maree';
    const r = this.rects.find(inR);
    return r ? r.i : null;
  }
}
