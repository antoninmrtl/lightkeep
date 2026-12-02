// Icônes dessinées au trait (style Lucide, sans emoji) sur un Graphics. s = taille en px, centre (x, y).
export function drawIcon(g, name, x, y, s, color, width = 2) {
  const h = s / 2;
  g.lineStyle(width, color, 1);
  const line = (x1, y1, x2, y2) => g.lineBetween(x + x1 * h, y + y1 * h, x + x2 * h, y + y2 * h);
  const poly = (pts, close = true) => g.strokePoints(pts.map(([a, b]) => ({ x: x + a * h, y: y + b * h })), close, close);
  switch (name) {
    case 'coin':
      g.strokeCircle(x, y, h * 0.9); g.strokeCircle(x, y, h * 0.5); break;
    case 'tower': // phare : tronc trapézoïdal, lanterne, toit
      poly([[-0.45, 0.95], [-0.28, -0.3], [0.28, -0.3], [0.45, 0.95]]);
      poly([[-0.35, -0.3], [-0.35, -0.65], [0.35, -0.65], [0.35, -0.3]]);
      poly([[-0.45, -0.65], [0, -0.98], [0.45, -0.65]], false);
      line(-0.36, 0.3, 0.36, 0.3); break;
    case 'wave':
      for (const dy of [-0.3, 0.3]) g.strokePoints(Array.from({ length: 9 }, (_, i) => ({ x: x + (-0.9 + i * 0.225) * h, y: y + (dy + Math.sin(i * 0.8) * 0.18) * h })), false, false);
      break;
    case 'bolt': case 'flash':
      poly([[0.15, -0.95], [-0.5, 0.1], [0, 0.1], [-0.15, 0.95], [0.5, -0.1], [0, -0.1]]); break;
    case 'power': // soleil : cercle + rayons
      g.strokeCircle(x, y, h * 0.38);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; line(Math.cos(a) * 0.58, Math.sin(a) * 0.58, Math.cos(a) * 0.92, Math.sin(a) * 0.92); }
      break;
    case 'spin': // flèche circulaire
      g.beginPath().arc(x, y, h * 0.75, -Math.PI * 0.9, Math.PI * 0.55).strokePath();
      poly([[0.28, 0.72], [-0.12, 0.62], [0.12, 0.98]], false); break;
    case 'reach': // flèche vers l'extérieur + arc
      line(-0.85, 0.85, 0.6, -0.6); poly([[0.05, -0.75], [0.75, -0.75], [0.75, -0.05]], false);
      g.beginPath().arc(x - h * 0.85, y + h * 0.85, h * 0.7, -Math.PI / 2, 0).strokePath(); break;
    case 'echo': // deux ondes
      g.strokeCircle(x, y, h * 0.3); g.beginPath().arc(x, y, h * 0.62, -0.9, 0.9).strokePath(); g.beginPath().arc(x, y, h * 0.92, -0.9, 0.9).strokePath(); break;
    case 'hull': // pierres
      poly([[-0.9, 0.85], [-0.9, 0.1], [0.9, 0.1], [0.9, 0.85]]); poly([[-0.55, 0.1], [-0.55, -0.65], [0.55, -0.65], [0.55, 0.1]]);
      line(0, 0.1, 0, 0.85); break;
    case 'loot': // pile de pièces
      for (const dy of [0.55, 0.05, -0.45]) { g.strokeEllipse(x, y + dy * h, h * 1.5, h * 0.55); }
      break;
    case 'ruby': case 'lens': // gemme taillée
      poly([[-0.85, -0.3], [-0.45, -0.85], [0.45, -0.85], [0.85, -0.3], [0, 0.95]]);
      line(-0.85, -0.3, 0.85, -0.3); line(-0.2, -0.85, 0, 0.95); line(0.2, -0.85, 0, 0.95); break;
    case 'pearl':
      g.strokeCircle(x, y, h * 0.8); g.fillStyle(color, 1).fillCircle(x - h * 0.28, y - h * 0.28, h * 0.16); break;
    default:
      g.strokeCircle(x, y, h * 0.8);
  }
}
