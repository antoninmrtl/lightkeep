// Simule PHARE : façons de jouer × niveau d'améliorations. On veut : aucune façon simple ne suffit,
// et chaque palier d'améliorations fait tenir un peu plus longtemps (sans jamais tenir indéfiniment).
import { CONFIG } from '../src/core/config.js';
import { configWith, UPGRADES } from '../src/core/upgrades.js';
import { createGame, makeRng, step, angleDiff, chooseBlessing } from '../src/core/rules.js';
import { drawBlessings } from '../src/core/blessings.js';

const DT = 1 / 60;
const REACTION = 0.12;

const STRATEGIES = {
  'toujours large': () => false,
  'toujours étroit': () => true,
  'au hasard': (g, mem) => { if (g.t >= mem.next) { mem.v = g.rng() < 0.5; mem.next = g.t + 0.6; } return mem.v; },
  'joueur malin': (g) => {
    const { cfg } = g;
    const near = g.foes.filter((o) => o.r <= cfg.FLASH_RANGE);
    const danger = near.filter((o) => o.r < 75);
    if (g.narrow && g.held >= cfg.FLASH_MIN && (danger.length || (near.length >= 2 && g.held >= 0.9))) return false; // éclair
    if (danger.length && !g.narrow && !danger.some((o) => o.kind === 'armor')) return false; // danger proche : faisceau large
    if (near.some((o) => o.kind === 'armor')) return !(g.held >= 1.2);    // carapace : charger puis éclair
    if (near.length >= 2) return true;                                   // charger un éclair
    const far = g.foes.filter((o) => o.r > cfg.NARROW_MIN).sort((x, y) => x.r - y.r)[0];
    if (!far) return false;
    const off = Math.abs(angleDiff(far.a, g.angle));
    return g.narrow ? off <= cfg.NARROW_HALF * 1.6 : off <= cfg.NARROW_HALF;
  },
};

function play(pick, seed, cfg) {
  const g = createGame(makeRng(seed), cfg);
  const mem = { v: false, next: 0 };
  let hold = false, next = 0;
  while (!g.over && g.t < 900) {
    if (g.paused) { chooseBlessing(g, drawBlessings(g.rng)[Math.floor(g.rng() * 3)]); continue; } // carte au hasard
    if (g.t >= next) { hold = pick(g, mem); next = g.t + REACTION; }
    step(g, DT, hold);
  }
  return { duree: g.t, score: g.score, pieces: g.coins, vague: g.wave };
}

export function evaluate(cfg, runs = 40) {
  const res = {};
  for (const [name, pick] of Object.entries(STRATEGIES)) {
    const all = Array.from({ length: runs }, (_, i) => play(pick, 900 + i, cfg));
    const avg = (k) => Math.round(all.reduce((s, r) => s + r[k], 0) / runs);
    res[name] = `vague ${(all.reduce((s, r) => s + r.vague, 0) / runs).toFixed(1)}, ${avg('duree')} s, ${avg('pieces')} pièces`;
  }
  return res;
}

if (process.argv[1]?.endsWith('simulate.js')) {
  const runs = +process.argv[2] || 40;
  const all = (n) => Object.fromEntries(UPGRADES.map((u) => [u.id, Math.min(n, u.max)]));
  for (const n of [0, 3, 6, 10]) {
    console.log(`\n=== Améliorations niveau ${n} partout ===`);
    console.table(evaluate(configWith(CONFIG, all(n)), runs));
  }
}
