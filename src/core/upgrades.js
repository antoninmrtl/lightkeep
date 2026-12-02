// Atelier : améliorations permanentes achetées avec les pièces. Chaque niveau coûte COST × GROWTH^niveau.
export const UPGRADES = [
  { id: 'power', name: 'Puissance', desc: 'Tous les faisceaux brûlent plus fort', base: 8, growth: 1.55, max: 20, apply: (c, n) => { c.WIDE_DPS *= 1 + 0.18 * n; c.NARROW_DPS *= 1 + 0.18 * n; } },
  { id: 'spin', name: 'Rotation', desc: 'Le faisceau large tourne plus vite', base: 10, growth: 1.6, max: 10, apply: (c, n) => { c.WIDE_SPEED *= 1 + 0.08 * n; } },
  { id: 'reach', name: 'Portée', desc: 'Le faisceau large éclaire plus loin', base: 12, growth: 1.6, max: 10, apply: (c, n) => { c.WIDE_RANGE += 12 * n; c.NARROW_MIN = Math.min(c.NARROW_MIN, c.WIDE_RANGE - 40); } },
  { id: 'flash', name: 'Éclair', desc: 'L\'éclair au relâcher est plus fort', base: 10, growth: 1.55, max: 15, apply: (c, n) => { c.FLASH_DMG *= 1 + 0.25 * n; c.FLASH_RANGE += 6 * n; } },
  { id: 'echo', name: 'Écho', desc: 'Un 2e éclair suit le premier', base: 40, growth: 2.0, max: 3, apply: (c, n) => { c.ECHO = [0, 0.4, 0.6, 0.8][n]; } },
  { id: 'lens', currency: 'ruby', name: 'Lentille de rubis', desc: '+10 % de dégâts (payée en rubis)', base: 1, growth: 1.5, max: 10, apply: (c, n) => { c.WIDE_DPS *= 1 + 0.1 * n; c.NARROW_DPS *= 1 + 0.1 * n; c.FLASH_DMG *= 1 + 0.1 * n; } },
  { id: 'hull', name: 'Solidité', desc: 'Le phare encaisse un coup de plus', base: 25, growth: 2.2, max: 5, apply: (c, n) => { c.TOWER_HP += n; } },
  { id: 'loot', name: 'Butin', desc: '+15 % de pièces', base: 15, growth: 1.7, max: 10, apply: (c, n) => { c.COIN_MULT = 1 + 0.15 * n; } },
];

export const costOf = (u, level) => Math.round(u.base * u.growth ** level);

/** Bonus permanent des Perles (prestige « Marée ») : +4 % dégâts et pièces par perle, au plus ×3. */
export const pearlMult = (pearls = 0) => Math.min(3, 1 + 0.04 * pearls);

/** Perles gagnées en lançant une Marée : floor(√(pièces gagnées depuis la dernière Marée / 50)), au moins 1. */
export const pearlsFor = (cycleCoins) => Math.max(1, Math.floor(Math.sqrt(cycleCoins / 50)));
export const MAREE_WAVE = 6; // la Marée se débloque après avoir atteint la vague 6

/** Config de la partie selon les niveaux achetés { power: 2, ... } et les perles. */
/** Palier du phare selon la vague record de tous les temps (10, 20, 35, 50). */
export const tierOf = (bestWaveEver = 0, cfg) => cfg.TIERS.filter((w) => bestWaveEver >= w).length;

export function configWith(base, levels = {}, pearls = 0, tier = 0) {
  const c = { ...base, COIN_MULT: 1 };
  for (const u of UPGRADES) if (levels[u.id]) u.apply(c, levels[u.id]);
  const m = pearlMult(pearls) * (1 + c.TIER_BONUS * tier);
  c.WIDE_DPS *= m; c.NARROW_DPS *= m; c.FLASH_DMG *= m; c.COIN_MULT *= m;
  return c;
}
