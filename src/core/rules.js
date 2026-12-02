// Règles de PHARE, sans Phaser (utilisées par le jeu ET la simulation node).
import { CONFIG } from './config.js';

export function makeRng(seed = Date.now()) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(rng = Math.random, cfg = CONFIG) {
  return { cfg, rng, t: 0, angle: -Math.PI / 2, narrow: false, things: [], nextId: 1, nextSpawn: 1, score: 0, lives: cfg.LIVES, saved: 0, lost: 0, over: false };
}

/** Écart d'angle signé, ramené entre -π et π. */
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Vrai si la chose est dans le faisceau actuel (large ou étroit). */
export function inBeam(g, o) {
  const { cfg } = g;
  const d = Math.abs(angleDiff(o.a, g.angle));
  if (g.narrow) return d <= cfg.NARROW_HALF && o.r >= cfg.NARROW_MIN && o.r <= cfg.R_SEA;
  return d <= cfg.WIDE_HALF && o.r <= cfg.WIDE_RANGE;
}

function spawn(g) {
  const { cfg, rng } = g;
  const boat = rng() < cfg.BOAT_SHARE;
  const o = boat
    ? { id: g.nextId++, kind: 'boat', a: rng() * Math.PI * 2, r: cfg.BOAT_R_MIN + rng() * (cfg.BOAT_R_MAX - cfg.BOAT_R_MIN), lit: 0, age: 0 }
    : { id: g.nextId++, kind: 'ship', a: rng() * Math.PI * 2, r: cfg.R_SEA, lit: 0, age: 0 };
  g.things.push(o);
  return o;
}

/** Avance le temps. `hold` = le joueur maintient (faisceau étroit). Renvoie les événements. */
export function step(g, dt, hold) {
  const ev = [];
  if (g.over) return ev;
  const { cfg } = g;
  g.t += dt;
  g.narrow = !!hold;
  g.angle = (g.angle + dt * (g.narrow ? cfg.NARROW_SPEED : cfg.WIDE_SPEED)) % (Math.PI * 2);

  g.nextSpawn -= dt;
  if (g.nextSpawn <= 0) {
    const p = Math.min(1, g.t / cfg.RAMP);
    g.nextSpawn += cfg.SPAWN_START + (cfg.SPAWN_END - cfg.SPAWN_START) * p;
    ev.push({ type: 'spawn', o: spawn(g) });
  }

  for (const o of g.things) {
    o.age += dt;
    if (inBeam(g, o)) o.lit += dt;
    if (o.kind === 'ship') {
      o.r -= cfg.SHIP_SPEED * dt;
      if (!o.safe && o.lit >= cfg.SHIP_NEED) { o.safe = true; ev.push({ type: 'safe', o }); }
      if (!o.safe && o.r <= cfg.R_REEF) o.dead = 'wreck';
      else if (o.safe && o.r <= cfg.R_PORT) o.done = true;
    } else {
      if (o.lit >= cfg.BOAT_NEED) o.done = true;
      else if (o.age >= cfg.BOAT_LIFE) o.dead = 'wreck';
    }
  }
  for (const o of g.things) {
    if (o.done) { g.score += o.kind === 'ship' ? cfg.SHIP_POINTS : cfg.BOAT_POINTS; g.saved++; ev.push({ type: 'saved', o }); }
    if (o.dead) { g.lives--; g.lost++; ev.push({ type: 'wreck', o }); }
  }
  g.things = g.things.filter((o) => !o.done && !o.dead);
  if (g.lives <= 0) { g.over = true; ev.push({ type: 'over' }); }
  return ev;
}
