// Cartes bonus entre deux vagues (rendu gris) : 3 cartes empilées, on en touche une.
const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
const RES = Math.min(3, window.devicePixelRatio || 1);
const txt = (scene, size, color = '#e8eef5', weight = '700') =>
  scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: `${size}px`, fontStyle: weight, color, resolution: RES, align: 'center' }).setOrigin(0.5).setDepth(31);

export class Cards {
  constructor(scene) {
    this.scene = scene;
    this.dim = scene.add.rectangle(0, 0, 10, 10, 0x0f1620, 0.75).setOrigin(0).setDepth(30);
    this.g = scene.add.graphics().setDepth(30);
    this.head = txt(scene, 22);
    this.items = [0, 1, 2].map(() => ({ name: txt(scene, 18, '#ffe27a'), desc: txt(scene, 14, '#c7d2de', '500') }));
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
    this.head.setText(`Vague ${this.wave} tenue ! Choisis un bonus`).setPosition(w / 2, top - 30).setWordWrapWidth(w - 24);
    const g = this.g.clear();
    this.rects = this.list.map((b, i) => {
      const y = top + i * (ch + gap), x = (w - cw) / 2;
      g.fillStyle(0x1e2b3b, 1).fillRoundedRect(x, y, cw, ch, 12);
      g.lineStyle(2, 0xffe27a, 0.6).strokeRoundedRect(x, y, cw, ch, 12);
      this.items[i].name.setText(b.name).setPosition(w / 2, y + 24);
      this.items[i].desc.setText(b.desc).setPosition(w / 2, y + 52).setWordWrapWidth(cw - 24);
      return { x, y, w: cw, h: ch };
    });
  }

  /** Indice de la carte touchée, ou -1. */
  hit(x, y) { return (this.rects || []).findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h); }
}
