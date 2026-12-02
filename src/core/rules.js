// Règles de PHARE (défense incrémentale, en vagues), sans Phaser : utilisées par le jeu ET la simulation.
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
    cfg: { ...cfg }, rng, t: 0, angle: -Math.PI / 2, narrow: false, held: 0, foes: [], nextId: 1, nextSpawn: 1.2,
    score: 0, coins: 0, rubies: 0, kills: 0, hp: cfg.TOWER_HP, over: false,
    wave: 1, waveT: 0, paused: false, echo: null, buoys: [], nextBuoy: cfg.BUOY_EVERY, fog: false, bestFlash: 0,
  };
}

export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Concentration du faisceau étroit : 1 → FOCUS_MAX selon le temps de maintien. */
export const focus = (g) => 1 + (g.cfg.FOCUS_MAX - 1) * Math.min(1, g.held / g.cfg.FOCUS_TIME);

/** Vrai si l'ennemi est dans le faisceau actuel (le Spectre n'est touché que par l'étroit). */
export function inBeam(g, o) {
  const { cfg } = g;
  const d = Math.abs(angleDiff(o.a, g.angle));
  if (g.narrow) return d <= cfg.NARROW_HALF + o.size / Math.max(o.r, 1) && o.r >= cfg.NARROW_MIN;
  return o.kind !== 'specter' && d <= cfg.WIDE_HALF && o.r <= cfg.WIDE_RANGE;
}

function pickKind(g) {
  const { cfg, rng } = g;
  const x = rng();
  if (g.t >= cfg.ARMOR.from && x < cfg.ARMOR.share) return 'armor';
  if (g.t >= cfg.SPECTER.from && x < cfg.ARMOR.share + cfg.SPECTER.share) return 'specter';
  if (g.t >= cfg.MINE.from && x < cfg.ARMOR.share + cfg.SPECTER.share + cfg.MINE.share) return 'mine';
  return rng() < cfg.SKIFF_SHARE ? 'skiff' : 'galleon';
}

function spawn(g) {
  const { cfg, rng } = g;
  const kind = pickKind(g);
  const k = { galleon: cfg.GALLEON, skiff: cfg.SKIFF, armor: cfg.ARMOR, specter: cfg.SPECTER, mine: cfg.MINE }[kind];
  const hp = k.hp * (1 + cfg.HP_GROWTH) ** g.t * (1 + cfg.WAVE_HP * (g.wave - 1)); // difficulté exponentielle
  const r = kind === 'skiff' ? cfg.SKIFF_R_MIN + rng() * (cfg.SKIFF_R_MAX - cfg.SKIFF_R_MIN) : kind === 'specter' ? k.startR : cfg.R_SEA;
  const o = { id: g.nextId++, kind, a: rng() * Math.PI * 2, r, hp, maxHp: hp, baseHp: k.hp, speed: k.speed * (1 + cfg.SPEED_GROWTH * g.t), size: k.r, coins: k.coins, points: k.points };
  g.foes.push(o);
  return o;
}

function kill(g, o, ev) {
  o.dead = true;
  const { cfg } = g;
  const strength = o.maxHp / (o.baseHp || o.maxHp);                                   // ennemi plus fort = plus de pièces
  const coins = Math.max(1, Math.round(o.coins * strength ** cfg.COIN_POWER * cfg.COIN_MULT * (g.fog ? cfg.FOG_COINS : 1)));
  const rubyChance = (cfg.RUBY_CHANCE + cfg.RUBY_WAVE * (g.wave - 1)) * (o.kind === 'armor' ? cfg.RUBY_ARMOR : 1);
  const ruby = g.rng() < rubyChance;                                                   // rare : un rubis
  g.coins += coins; g.score += o.points; g.kills++; if (ruby) g.rubies++;
  ev.push({ type: 'kill', o, coins, ruby });
  if (o.kind === 'mine') { // la méduse-mine explose : elle blesse les ennemis proches
    ev.push({ type: 'blast', o });
    for (const e of g.foes) {
      if (e.dead || e === o) continue;
      const d = Math.hypot(e.r * Math.cos(e.a) - o.r * Math.cos(o.a), e.r * Math.sin(e.a) - o.r * Math.sin(o.a));
      if (d <= cfg.MINE.blastR) { e.hp -= cfg.MINE.blastDmg * strength; if (e.hp <= 0) kill(g, e, ev); }
    }
  }
}

/** Éclair circulaire : dégâts × charge à tout ce qui est près du phare (la Carapace y est sensible). */
function flash(g, charge, ev, mult = 1, echo = false) {
  const { cfg } = g;
  ev.push({ type: 'flash', charge, echo });
  const before = g.kills;
  for (const o of g.foes) {
    if (o.dead || o.r > cfg.FLASH_RANGE) continue;
    o.hp -= cfg.FLASH_DMG * charge * mult * (o.kind === 'armor' ? cfg.ARMOR.flashMult : 1);
    if (o.hp <= 0) kill(g, o, ev);
  }
  g.bestFlash = Math.max(g.bestFlash, g.kills - before); // meilleur éclair (ennemis coulés d'un coup)
}

/** Choix d'une carte bonus pendant la pause entre deux vagues : la partie reprend. */
export function chooseBlessing(g, b) {
  b.apply(g.cfg, g);
  g.paused = false;
  g.wave++;
  g.waveT = 0;
  g.fog = g.wave >= g.cfg.FOG_FIRST && (g.wave - g.cfg.FOG_FIRST) % g.cfg.FOG_EVERY === 0; // vague de brouillard
  g.nextSpawn = 1;
}

/** Avance le temps. `hold` = le joueur maintient (faisceau étroit qui se concentre). */
export function step(g, dt, hold) {
  const ev = [];
  if (g.over || g.paused) return ev;
  const { cfg } = g;
  g.t += dt;
  g.waveT += dt;

  if (!hold && g.narrow && g.held >= cfg.FLASH_MIN) {          // relâcher après un maintien : éclair
    const charge = Math.min(1, g.held / cfg.FOCUS_TIME);
    flash(g, charge, ev);
    if (cfg.ECHO > 0) g.echo = { t: cfg.ECHO_DELAY, charge };
  }
  if (g.echo && (g.echo.t -= dt) <= 0) { flash(g, g.echo.charge, ev, cfg.ECHO, true); g.echo = null; } // Écho
  g.held = hold ? g.held + dt : 0;
  g.narrow = !!hold;
  g.angle = (g.angle + dt * (g.narrow ? cfg.NARROW_SPEED : cfg.WIDE_SPEED)) % (Math.PI * 2);

  if (g.waveT < cfg.WAVE_TIME) {                                  // apparitions pendant la vague
    g.nextSpawn -= dt;
    if (g.nextSpawn <= 0) {
      g.nextSpawn += Math.max(cfg.SPAWN_END, cfg.SPAWN_START * cfg.WAVE_SPAWN ** (g.wave - 1));
      ev.push({ type: 'spawn', o: spawn(g) });
    }
  }

  const dps = g.narrow ? cfg.NARROW_DPS * focus(g) : cfg.WIDE_DPS;
  for (const o of g.foes) {
    if (o.dead) continue;
    o.r -= o.speed * dt;
    if (inBeam(g, o)) { o.hp -= dps * dt * (o.kind === 'armor' ? cfg.ARMOR.beamMult : 1); o.lit = true; } else o.lit = false;
    if (o.hp <= 0) kill(g, o, ev);
    else if (o.r <= cfg.R_HIT) { o.dead = true; g.hp -= o.kind === 'mine' ? cfg.MINE.hitDmg : 1; ev.push({ type: 'hit', o }); }
  }
  g.foes = g.foes.filter((o) => !o.dead);
  // bouées : apparaissent au large, il faut les éclairer 1,5 s (n'importe quel faisceau) avant qu'elles coulent
  if ((g.nextBuoy -= dt) <= 0) { g.nextBuoy = cfg.BUOY_EVERY; g.buoys.push({ id: g.nextId++, a: g.rng() * Math.PI * 2, r: cfg.R_SEA * 0.72, size: 8, lit: 0, age: 0 }); }
  for (const b of g.buoys) {
    b.age += dt;
    const d = Math.abs(angleDiff(b.a, g.angle));
    const lit = g.narrow ? d <= cfg.NARROW_HALF + 0.05 && b.r >= cfg.NARROW_MIN : d <= cfg.WIDE_HALF && b.r <= cfg.WIDE_RANGE;
    if (lit) b.lit += dt;
    if (b.lit >= cfg.BUOY_NEED) { b.done = true; const c = Math.round(cfg.BUOY_COINS * (1 + 0.1 * (g.wave - 1)) * cfg.COIN_MULT); g.coins += c; ev.push({ type: 'buoy', b, coins: c }); }
    else if (b.age >= cfg.BUOY_LIFE) b.done = true;
  }
  g.buoys = g.buoys.filter((b) => !b.done);
  if (g.hp <= 0) { g.over = true; ev.push({ type: 'over' }); return ev; }

  // fin de vague : plus d'apparitions et cuve nettoyée (ou trop longue) -> pause et cartes bonus
  if (g.waveT >= cfg.WAVE_TIME && (g.foes.length === 0 || g.waveT >= cfg.WAVE_TIME + cfg.WAVE_CLEAR_MAX)) {
    g.paused = true;
    ev.push({ type: 'waveEnd', wave: g.wave });
  }
  return ev;
}
