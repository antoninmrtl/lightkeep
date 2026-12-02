// Bénédictions : entre deux vagues, le joueur choisit 1 carte parmi 3 (valable pour la partie en cours).
export const BLESSINGS = [
  { id: 'power', name: 'Lumière vive', desc: '+25 % de dégâts des faisceaux', weight: 3, apply: (c) => { c.WIDE_DPS *= 1.25; c.NARROW_DPS *= 1.25; } },
  { id: 'flash', name: 'Éclair fort', desc: '+30 % de dégâts d\'éclair', weight: 3, apply: (c) => { c.FLASH_DMG *= 1.3; } },
  { id: 'zone', name: 'Grand éclair', desc: 'L\'éclair porte 25 plus loin', weight: 3, apply: (c) => { c.FLASH_RANGE += 25; } },
  { id: 'spin', name: 'Vent arrière', desc: 'Le faisceau large tourne 15 % plus vite', weight: 2, apply: (c) => { c.WIDE_SPEED *= 1.15; } },
  { id: 'loot', name: 'Pillage', desc: '+25 % de pièces cette partie', weight: 2, apply: (c) => { c.COIN_MULT *= 1.25; } },
  { id: 'focus', name: 'Œil fixe', desc: 'La concentration monte 25 % plus vite', weight: 2, apply: (c) => { c.FOCUS_TIME *= 0.75; } },
  { id: 'hull', name: 'Pierre neuve', desc: '+1 solidité du phare', weight: 1, apply: (c, g) => { c.TOWER_HP += 1; g.hp += 1; } },
];

/** Tire 3 cartes différentes, selon leur poids (« Pierre neuve » est rare). */
export function drawBlessings(rng = Math.random) {
  const pool = [...BLESSINGS], out = [];
  while (out.length < 3 && pool.length) {
    let x = rng() * pool.reduce((s, b) => s + b.weight, 0);
    const i = pool.findIndex((b) => (x -= b.weight) < 0);
    out.push(pool.splice(i < 0 ? 0 : i, 1)[0]);
  }
  return out;
}
