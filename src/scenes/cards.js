// Cartes bonus entre deux vagues (rendu gris) : 3 cartes empilées, on en touche une.
import { FONT_UI as FONT, FONT_TITLE, C as INK } from './art.js';
import { t, blessingText } from '../platform/i18n.js';
const RES = Math.min(3, window.devicePixelRatio || 1);
const txt = (scene, size, color = INK.lineCss, weight = '600') =>
  scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: `${size}px`, fontStyle: weight, color, resolution: RES, align: 'center' }).setOrigin(0.5).setDepth(31);

export class Cards {
  constructor(scene) {
    this.scene = scene;
    this.dim = scene.add.rectangle(0, 0, 10, 10, INK.page, 0.82).setOrigin(0).setDepth(30);
    this.g = scene.add.graphics().setDepth(30);
    this.head = txt(scene, 24).setFontFamily(FONT_TITLE).setFontStyle('normal');
    this.items = [0, 1, 2].map(() => ({ name: txt(scene, 21, INK.ink).setFontFamily(FONT_TITLE).setFontStyle('normal'), desc: txt(scene, 14, INK.inkSoft) }));
    this.setVisible(false);
  }

  show(wave, list) { this.list = list; this.wave = wave; this.setVisible(true); this.layout(); }
  hide() { this.setVisible(false); }
  setVisible(v) { this.visible = v; [this.dim, this.g, this.head, ...this.items.flatMap((i) => [i.name, i.desc])].forEach((o) => o.setVisible(v)); }

  layout() {
    if (!this.visible) return;
    const { width: w, height: h } = this.scene.scale;
    const cw = Math.min(320, w - 32), ch = 78, gap = 12, total = 3 * ch + 2 * gap;
    const top = Math.max(70, (h - total) / 2);
    this.dim.setSize(w, h);
    this.head.setText(t('waveHeld', this.wave)).setPosition(w / 2, top - 30).setWordWrapWidth(w - 24);
    const g = this.g.clear();
    this.rects = this.list.map((b, i) => {
      const y = top + i * (ch + gap), x = (w - cw) / 2;
      g.fillStyle(INK.paper, 1).fillRoundedRect(x, y, cw, ch, 6);
      g.lineStyle(3, INK.lamp, 1).strokeRoundedRect(x + 3, y + 3, cw - 6, ch - 6, 4);
      this.items[i].name.setText(blessingText(b.id)[0]).setPosition(w / 2, y + 24);
      this.items[i].desc.setText(blessingText(b.id)[1]).setPosition(w / 2, y + 52).setWordWrapWidth(cw - 24);
      return { x, y, w: cw, h: ch };
    });
  }

  /** Indice de la carte touchée, ou -1. */
  hit(x, y) { return (this.rects || []).findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h); }
}
