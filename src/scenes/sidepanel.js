// Journal de bord (PC, écran large) : à gauche les ennemis et leur faiblesse, à droite les chiffres de la partie.
// Masqué si la place manque à côté de la mer (mobile, portrait) : le mobile ne change pas.
import { FONT_UI, FONT_TITLE, C as INK } from './art.js';
import { t, foeText } from '../platform/i18n.js';

const RES = Math.min(3, window.devicePixelRatio || 1);
const KINDS = ['galleon', 'skiff', 'armor', 'specter', 'mine'];

export class SidePanel {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(7);
    const mk = (font, size, color) => scene.add.text(0, 0, '', { fontFamily: font, fontSize: `${size}px`, fontStyle: font === FONT_UI ? '600' : 'normal', color, resolution: RES }).setDepth(7);
    this.leftTitle = mk(FONT_TITLE, 22, INK.ink);
    this.rightTitle = mk(FONT_TITLE, 22, INK.ink);
    this.foes = KINDS.map(() => ({ name: mk(FONT_TITLE, 17, INK.ink), weak: mk(FONT_UI, 13, INK.inkSoft) }));
    this.stats = mk(FONT_UI, 16, INK.ink).setLineSpacing(8);
    this.on = false;
  }

  /** Dessine le journal ; `drawFoe(g, kind, x, y, s)` dessine la silhouette d'un ennemi. */
  update(scene, g0, drawFoe) {
    const { width: w } = scene.scale;
    const side = scene.cx - scene.R;                  // place libre à gauche de la mer
    this.on = scene.mode === 'play' && side >= 230;
    const all = [this.leftTitle, this.rightTitle, this.stats, ...this.foes.flatMap((f) => [f.name, f.weak])];
    all.forEach((o) => o.setVisible(this.on));
    const g = this.g.clear();
    if (!this.on) return;
    const ui = Math.min(1.4, Math.max(1, scene.scale.height / 760));
    const pw = Math.min(300 * ui, side - 40), top = 90;
    const card = (x, h) => {
      g.fillStyle(0x0d2a4a, 0.5).fillRect(x + 4, top + 4, pw, h);
      g.fillStyle(INK.paper, 0.95).fillRect(x, top, pw, h);
      g.lineStyle(1.5, 0x12304f, 0.7).strokeRect(x + 6, top + 6, pw - 12, h - 12);
    };
    // gauche : ennemis rencontrés (silhouette, nom, faiblesse)
    const lx = 20, rowH = 50 * ui, lh = 54 * ui + KINDS.length * rowH;
    card(lx, lh);
    this.leftTitle.setFontSize(Math.round(22 * ui)).setText(t('journal')).setPosition(lx + 18, top + 14);
    KINDS.forEach((k, i) => {
      const y = top + 54 * ui + i * rowH, [name, weak] = foeText(k);
      drawFoe(g, k, lx + 30 * ui, y + rowH / 2 - 4, 11 * ui);
      this.foes[i].name.setFontSize(Math.round(17 * ui)).setText(name).setPosition(lx + 58 * ui, y);
      this.foes[i].weak.setFontSize(Math.round(13 * ui)).setText(weak).setPosition(lx + 58 * ui, y + 22 * ui).setWordWrapWidth(pw - 70 * ui);
    });
    // droite : chiffres de la partie
    const gm = scene.g, rx = w - pw - 20;
    const perMin = gm.t > 5 ? Math.round(gm.coins / (gm.t / 60)) : 0;
    card(rx, 220 * ui);
    this.rightTitle.setFontSize(Math.round(22 * ui)).setText(t('stats')).setPosition(rx + 18, top + 14);
    this.stats.setFontSize(Math.round(16 * ui)).setPosition(rx + 18, top + 54 * ui).setText([
      `${t('wave', gm.wave)}`, `${t('score')} ${gm.score}`, `${perMin} ${t('coinsMin')}`,
      `${gm.kills} ${t('kills')}`, `${t('bestFlash')} : ${gm.bestFlash}`,
    ].join('\n'));
    void g0;
  }
}
