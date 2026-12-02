// Règles de PHARE (défense incrémentale), sans Phaser : utilisées par le jeu ET la simulation.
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
  return {
    cfg, rng, t: 0, angle: -Math.PI / 2, narrow: false, held: 0, foes: [], nextId: 1, nextSpawn: 1.2,
    score: 0, coins: 0, kills: 0, hp: cfg.TOWER_HP, over: false,
  };
}

export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Concentration actuelle du faisceau étroit : 1 → FOCUS_MAX selon le temps de maintien. */
export const focus = (g) => 1 + (g.cfg.FOCUS_MAX - 1) * Math.min(1, g.held / g.cfg.FOCUS_TIME);

/** Vrai si l'ennemi est dans le faisceau actuel. */
export function inBeam(g, o) {
  const { cfg } = g;
  const d = Math.abs(angleDiff(o.a, g.angle));
  if (g.narrow) return d <= cfg.NARROW_HALF + o.size / Math.max(o.r, 1) && o.r >= cfg.NARROW_MIN;
  return d <= cfg.WIDE_HALF && o.r <= cfg.WIDE_RANGE;
}

function spawn(g) {
  const { cfg, rng } = g;
  const skiff = rng() < cfg.SKIFF_SHARE;
  const k = skiff ? cfg.SKIFF : cfg.GALLEON;
  const hp = k.hp * (1 + cfg.HP_GROWTH) ** g.t; // difficulté exponentielle
  const o = {
    id: g.nextId++, kind: skiff ? 'skiff' : 'galleon', a: rng() * Math.PI * 2,
    r: skiff ? cfg.SKIFF_R_MIN + rng() * (cfg.SKIFF_R_MAX - cfg.SKIFF_R_MIN) : cfg.R_SEA,
    hp, maxHp: hp, speed: k.speed * (1 + cfg.SPEED_GROWTH * g.t), size: k.r, coins: k.coins, points: k.points,
  };
  g.foes.push(o);
  return o;
}

function kill(g, o, ev) {
  o.dead = true;
  const coins = Math.max(1, Math.round(o.coins * (g.cfg.COIN_MULT || 1)));
  g.coins += coins; g.score += o.points; g.kills++;
  ev.push({ type: 'kill', o, coins });
}

/** Avance le temps. `hold` = le joueur maintient (faisceau étroit qui se concentre). */
export function step(g, dt, hold) {
  const ev = [];
  if (g.over) return ev;
  const { cfg } = g;
  g.t += dt;

  // relâcher après un maintien assez long : éclair autour du phare
  if (!hold && g.narrow && g.held >= cfg.FLASH_MIN) {
    const charge = Math.min(1, g.held / cfg.FOCUS_TIME);
    ev.push({ type: 'flash', charge });
    for (const o of g.foes) if (!o.dead && o.r <= cfg.FLASH_RANGE) { o.hp -= cfg.FLASH_DMG * charge; if (o.hp <= 0) kill(g, o, ev); }
  }
  g.held = hold ? g.held + dt : 0;
  g.narrow = !!hold;
  g.angle = (g.angle + dt * (g.narrow ? cfg.NARROW_SPEED : cfg.WIDE_SPEED)) % (Math.PI * 2);

  g.nextSpawn -= dt;
  if (g.nextSpawn <= 0) {
    const p = Math.min(1, g.t / cfg.RAMP);
    g.nextSpawn += cfg.SPAWN_START + (cfg.SPAWN_END - cfg.SPAWN_START) * p;
    ev.push({ type: 'spawn', o: spawn(g) });
  }

  const dps = g.narrow ? cfg.NARROW_DPS * focus(g) : cfg.WIDE_DPS;
  for (const o of g.foes) {
    if (o.dead) continue;
    o.r -= o.speed * dt;
    if (inBeam(g, o)) { o.hp -= dps * dt; o.lit = true; } else o.lit = false;
    if (o.hp <= 0) kill(g, o, ev);
    else if (o.r <= cfg.R_HIT) { o.dead = true; g.hp--; ev.push({ type: 'hit', o }); }
  }
  g.foes = g.foes.filter((o) => !o.dead);
  if (g.hp <= 0) { g.over = true; ev.push({ type: 'over' }); }
  return ev;
}
