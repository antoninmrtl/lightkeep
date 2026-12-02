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
};
