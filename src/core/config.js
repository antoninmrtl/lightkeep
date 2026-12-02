// Réglages de PHARE. Monde circulaire : le phare au centre, la mer jusqu'au rayon R_SEA.
export const CONFIG = {
  R_SEA: 400,            // rayon de la mer visible
  R_REEF: 150,           // ceinture de récifs : un navire non éclairé qui l'atteint s'échoue
  R_PORT: 40,            // un navire éclairé qui atteint le port rapporte des points
  WIDE_HALF: 0.62,       // faisceau large : demi-angle (rad, ~35°)…
  WIDE_RANGE: 170,       // …portée courte (éclaire 0 → 170)
  WIDE_SPEED: 3.8,       // …tourne vite (rad/s)
  NARROW_HALF: 0.14,     // faisceau étroit : demi-angle (~8°)…
  NARROW_MIN: 150,       // …n'éclaire que le large (150 → 400)
  NARROW_SPEED: 0.9,     // …tourne lentement
  SHIP_SPEED: 18,        // vitesse des navires vers le port
  SHIP_NEED: 0.45,       // secondes d'éclairage pour qu'un navire soit sauvé
  BOAT_LIFE: 5,          // une barque doit être éclairée avant ce délai…
  BOAT_NEED: 0.2,        // …pendant ce temps
  BOAT_R_MIN: 70, BOAT_R_MAX: 140, // où naissent les barques
  SPAWN_START: 3.6,      // secondes entre deux apparitions au début…
  SPAWN_END: 1.3,        // …et après RAMP secondes
  RAMP: 150,
  BOAT_SHARE: 0.4,       // part des barques parmi les apparitions
  LIVES: 3,
  SHIP_POINTS: 10, BOAT_POINTS: 5,
};
