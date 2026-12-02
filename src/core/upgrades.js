// Atelier : améliorations permanentes achetées avec les pièces. Chaque niveau coûte COST × GROWTH^niveau.
export const UPGRADES = [
  { id: 'power', name: 'Puissance', desc: 'Tous les faisceaux brûlent plus fort', base: 8, growth: 1.55, max: 20, apply: (c, n) => { c.WIDE_DPS *= 1 + 0.18 * n; c.NARROW_DPS *= 1 + 0.18 * n; } },
  { id: 'spin', name: 'Rotation', desc: 'Le faisceau large tourne plus vite', base: 10, growth: 1.6, max: 10, apply: (c, n) => { c.WIDE_SPEED *= 1 + 0.08 * n; } },
  { id: 'reach', name: 'Portée', desc: 'Le faisceau large éclaire plus loin', base: 12, growth: 1.6, max: 10, apply: (c, n) => { c.WIDE_RANGE += 12 * n; c.NARROW_MIN = Math.min(c.NARROW_MIN, c.WIDE_RANGE - 40); } },
  { id: 'flash', name: 'Éclair', desc: 'L\'éclair au relâcher est plus fort', base: 10, growth: 1.55, max: 15, apply: (c, n) => { c.FLASH_DMG *= 1 + 0.25 * n; c.FLASH_RANGE += 6 * n; } },
  { id: 'hull', name: 'Solidité', desc: 'Le phare encaisse un coup de plus', base: 25, growth: 2.2, max: 5, apply: (c, n) => { c.TOWER_HP += n; } },
  { id: 'loot', name: 'Butin', desc: '+15 % de pièces', base: 15, growth: 1.7, max: 10, apply: (c, n) => { c.COIN_MULT = 1 + 0.15 * n; } },
];

export const costOf = (u, level) => Math.round(u.base * u.growth ** level);

/** Config de la partie selon les niveaux achetés { power: 2, ... }. */
export function configWith(base, levels = {}) {
  const c = { ...base, COIN_MULT: 1 };
  for (const u of UPGRADES) if (levels[u.id]) u.apply(c, levels[u.id]);
  return c;
}
