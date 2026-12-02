// Réglages de PHARE (défense incrémentale). Monde circulaire : le phare au centre, la mer jusqu'à R_SEA.
export const CONFIG = {
  R_SEA: 400,            // les galions naissent au bord
  R_HIT: 34,             // un ennemi qui arrive ici frappe le phare
  WIDE_HALF: 0.62,       // faisceau large : demi-angle (~35°)…
  WIDE_RANGE: 170,       // …portée courte
  WIDE_SPEED: 3.6,       // …tourne vite (rad/s)
  WIDE_DPS: 2.4,         // …dégâts par seconde
  NARROW_HALF: 0.13,     // faisceau étroit (maintenu) : demi-angle (~7°)…
  NARROW_MIN: 120,       // …éclaire de 120 jusqu'au bord
  NARROW_SPEED: 0.8,     // …tourne lentement
  NARROW_DPS: 2.2,       // …dégâts par seconde, multipliés par la concentration
  FOCUS_TIME: 1.5,       // secondes de maintien pour concentrer au maximum…
  FOCUS_MAX: 3,          // …×3
  FLASH_MIN: 0.35,       // relâcher après au moins 0,35 s de maintien déclenche un éclair…
  FLASH_DMG: 3,          // …dégâts × charge (0 à 1) à tout ce qui est à moins de FLASH_RANGE
  FLASH_RANGE: 150,
  GALLEON: { hp: 6, speed: 16, coins: 3, points: 10, r: 11 },  // lent, résistant, vient du large
  SKIFF: { hp: 1.2, speed: 20, coins: 1, points: 4, r: 7 },    // rapide, surgit près du phare
  SKIFF_R_MIN: 110, SKIFF_R_MAX: 175,
  SPAWN_START: 3.0, SPAWN_END: 0.55, RAMP: 90,   // les apparitions accélèrent vite
  SKIFF_SHARE: 0.45,
  HP_GROWTH: 0.015,      // vie des ennemis × (1,015 ^ secondes) : ×2 toutes les ~46 s
  SPEED_GROWTH: 0.004,   // et ils vont un peu plus vite (+0,4 % par seconde)
  TOWER_HP: 3,           // solidité du phare (coups encaissés)
  // --- contenu ajouté (idées de l'agent game design) ---
  ARMOR: { hp: 9, speed: 11, coins: 8, points: 25, r: 14, beamMult: 0.15, flashMult: 1.5, share: 0.12, from: 25 }, // Carapace : seul l'éclair la blesse vraiment
  SPECTER: { hp: 4, speed: 15, coins: 4, points: 15, r: 9, startR: 300, share: 0.15, from: 15 },                   // Spectre : seul le faisceau étroit le touche
  WAVE_TIME: 25,          // une vague dure 25 s d'apparitions, puis on finit de nettoyer
  WAVE_CLEAR_MAX: 8,      // au plus 8 s pour nettoyer, ensuite la vague se termine quand même
  WAVE_SPAWN: 0.88,       // chaque vague, l'intervalle d'apparition × 0,88
  WAVE_HP: 0.015,         // +1,5 % de vie par vague, en plus de la croissance avec le temps
  ECHO: 0,                // amélioration Écho : 2e éclair (0,4 / 0,6 / 0,8 des dégâts)…
  ECHO_DELAY: 0.35,       // …0,35 s après le premier
  COIN_MULT: 1,
  MINE: { hp: 3, speed: 12, coins: 3, points: 12, r: 10, share: 0.1, from: 20, hitDmg: 2, blastR: 70, blastDmg: 4 }, // méduse-mine : explose en coulant
  BUOY_EVERY: 20, BUOY_LIFE: 12, BUOY_NEED: 1.5, BUOY_COINS: 25, // bouée à éclairer : pièces bonus
  FOG_EVERY: 5, FOG_FIRST: 4, FOG_COINS: 1.25,                 // brouillard aux vagues 4, 9, 14… (+25 % de pièces)
  TIERS: [10, 20, 35, 50], TIER_BONUS: 0.05,                   // paliers du phare (vague record) : +5 % de dégâts chacun
  COIN_POWER: 0.8,       // pièces = base × (force de l'ennemi)^0,8 : un ennemi 2× plus résistant rapporte ~1,7×
  RUBY_CHANCE: 0.02,     // chance de rubis par ennemi coulé (Carapace : ×3), +0,2 % par vague
  RUBY_WAVE: 0.002,
  RUBY_ARMOR: 3,
};
