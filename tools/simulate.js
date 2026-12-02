// Simule des façons de jouer : « toujours large », « toujours étroit », « au hasard » et « joueur malin ».
// Si « toujours large » ou « toujours étroit » tient longtemps, la règle est à revoir.
import { CONFIG } from '../src/core/config.js';
import { createGame, makeRng, step, angleDiff } from '../src/core/rules.js';

const DT = 1 / 60;
const REACTION = 0.12; // un humain change d'avis au plus ~8 fois par seconde

const STRATEGIES = {
  'toujours large': () => false,
  'toujours étroit': () => true,
  'au hasard': (g, mem) => { if (g.t >= mem.next) { mem.v = g.rng() < 0.5; mem.next = g.t + 0.5; } return mem.v; },
  'joueur malin': (g) => {
    const { cfg } = g;
    // urgence de chaque chose non sauvée : temps qui lui reste
    const todo = g.things.filter((o) => !o.safe).map((o) => ({
      o, left: o.kind === 'ship' ? (o.r - cfg.R_REEF) / cfg.SHIP_SPEED : cfg.BOAT_LIFE - o.age,
    })).sort((x, y) => x.left - y.left);
    const target = todo[0]?.o;
    if (!target) return false;
    if (target.kind === 'boat') return false; // barque : faisceau large, rapide
    // navire : on tourne vite jusqu'à lui, puis on maintient quand il est dans le cône étroit
    return Math.abs(angleDiff(target.a, g.angle)) <= cfg.NARROW_HALF * 0.9;
  },
};

function play(pick, seed, cfg) {
  const g = createGame(makeRng(seed), cfg);
  const mem = { v: false, next: 0 };
  let hold = false, nextDecision = 0;
  while (!g.over && g.t < 600) {
    if (g.t >= nextDecision) { hold = pick(g, mem); nextDecision = g.t + REACTION; }
    step(g, DT, hold);
  }
  return { score: g.score, duree: g.t, sauves: g.saved };
}

export function evaluate(cfg = CONFIG, runs = 100) {
  const res = {};
  for (const [name, pick] of Object.entries(STRATEGIES)) {
    const all = Array.from({ length: runs }, (_, i) => play(pick, 500 + i, cfg));
    const avg = (k) => all.reduce((s, r) => s + r[k], 0) / runs;
    res[name] = { score: Math.round(avg('score')), duree: Math.round(avg('duree')), sauves: Math.round(avg('sauves')) };
  }
  return res;
}

if (process.argv[1]?.endsWith('simulate.js')) {
  const runs = +process.argv[2] || 100;
  console.table(evaluate(CONFIG, runs));
}
