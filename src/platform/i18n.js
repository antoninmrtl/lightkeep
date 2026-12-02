// Textes de LIGHTKEEP en anglais et en français. Langue : choix enregistré, sinon celle du navigateur (anglais par défaut).
const TEXT = {
  en: {
    play: 'Play', max: 'max', level: 'lv.', coins: 'coins', pearls: 'pearls', rubies: 'rubies', record: (n) => `Best: ${n}`,
    intro: 'Hold: focus the light far out.\nRelease: flash around the lighthouse.',
    summary: (rec, w, s, c, k) => `${rec ? 'New record! ' : ''}Wave ${w}, score ${s}\n+${c} coins, ${k} ships sunk`,
    mareeBtn: (n) => `Tide: +${n} pearl${n > 1 ? 's' : ''}`, mareeConfirm: 'Confirm: reset everything?',
    mareeDone: (n) => `Tide! +${n} pearl${n > 1 ? 's' : ''}: your light burns brighter and pays more, forever.`,
    wave: (n) => `Wave ${n}`, waveHeld: (n) => `Wave ${n} held! Pick a bonus`,
    wide: 'wide', focus: 'focusing…', release: 'release: flash!', lang: 'Français', score: 'Score',
    mareeConfirm2: (c) => `Confirm: lose ${c} coins and all upgrades (rubies and lens stay)`, cancel: 'Tap anywhere else to cancel',
    fog: 'Fog: enemies only show in the light (+25 % coins)', buoy: 'Buoy', tier: (n) => `Lighthouse tier ${n}`,
    journal: 'Ship log', stats: 'This run', coinsMin: 'coins / min', bestFlash: 'best flash', kills: 'sunk',
    keys: 'Space hold · 1-2-3 cards · Enter play · M sound',
    foes: { galleon: ['Galleon', 'slow, tough'], skiff: ['Skiff', 'fast, close in'], armor: ['Armor', 'only the flash hurts'], specter: ['Specter', 'narrow beam only'], mine: ['Jelly mine', 'hits twice; flash it to blow up'] },
    upgrades: {
      power: ['Power', 'All beams burn harder'], spin: ['Rotation', 'The wide beam turns faster'],
      reach: ['Reach', 'The wide beam lights further'], flash: ['Flash', 'The release flash hits harder'],
      echo: ['Echo', 'A 2nd flash follows the first'], lens: ['Ruby lens', '+10 % damage (paid in rubies)'], hull: ['Stone', 'The lighthouse takes one more hit'],
      loot: ['Plunder', '+15 % coins'],
    },
    blessings: {
      power: ['Bright light', '+25 % beam damage'], flash: ['Strong flash', '+30 % flash damage'],
      zone: ['Wide flash', 'The flash reaches 25 further'], spin: ['Tailwind', 'The wide beam turns 15 % faster'],
      loot: ['Plunder', '+25 % coins this run'], focus: ['Steady eye', 'Focus builds 25 % faster'],
      hull: ['New stone', '+1 lighthouse stone'],
    },
  },
  fr: {
    play: 'Jouer', max: 'max', level: 'niv.', coins: 'pièces', pearls: 'perles', rubies: 'rubis', record: (n) => `Record : ${n}`,
    intro: 'Maintiens : concentre la lumière au loin.\nRelâche : éclair autour du phare.',
    summary: (rec, w, s, c, k) => `${rec ? 'Nouveau record ! ' : ''}Vague ${w}, score ${s}\n+${c} pièces, ${k} navires coulés`,
    mareeBtn: (n) => `Marée : +${n} perle${n > 1 ? 's' : ''}`, mareeConfirm: 'Confirmer : tout remettre à zéro ?',
    mareeDone: (n) => `Marée ! +${n} perle${n > 1 ? 's' : ''} : ta lumière brûle plus fort et rapporte plus, pour toujours.`,
    wave: (n) => `Vague ${n}`, waveHeld: (n) => `Vague ${n} tenue ! Choisis un bonus`,
    wide: 'large', focus: 'concentre…', release: 'relâche : éclair !', lang: 'English', score: 'Score',
    mareeConfirm2: (c) => `Confirmer : perdre ${c} pièces et toutes les améliorations (rubis et lentille gardés)`, cancel: 'Touche ailleurs pour annuler',
    fog: 'Brouillard : les ennemis ne se voient que dans la lumière (+25 % de pièces)', buoy: 'Bouée', tier: (n) => `Palier du phare ${n}`,
    journal: 'Journal de bord', stats: 'Cette partie', coinsMin: 'pièces / min', bestFlash: 'meilleur éclair', kills: 'coulés',
    keys: 'Espace maintenir · 1-2-3 cartes · Entrée jouer · M son',
    foes: { galleon: ['Galion', 'lent, résistant'], skiff: ['Barque', 'rapide, surgit près'], armor: ['Carapace', "seul l'éclair la blesse"], specter: ['Spectre', 'faisceau étroit seulement'], mine: ['Méduse-mine', "frappe 2 fois ; l'éclair la fait sauter"] },
    upgrades: {
      power: ['Puissance', 'Tous les faisceaux brûlent plus fort'], spin: ['Rotation', 'Le faisceau large tourne plus vite'],
      reach: ['Portée', 'Le faisceau large éclaire plus loin'], flash: ['Éclair', "L'éclair au relâcher est plus fort"],
      echo: ['Écho', 'Un 2e éclair suit le premier'], lens: ['Lentille de rubis', '+10 % de dégâts (payée en rubis)'], hull: ['Solidité', 'Le phare encaisse un coup de plus'],
      loot: ['Butin', '+15 % de pièces'],
    },
    blessings: {
      power: ['Lumière vive', '+25 % de dégâts des faisceaux'], flash: ['Éclair fort', "+30 % de dégâts d'éclair"],
      zone: ['Grand éclair', "L'éclair porte 25 plus loin"], spin: ['Vent arrière', 'Le faisceau large tourne 15 % plus vite'],
      loot: ['Pillage', '+25 % de pièces cette partie'], focus: ['Œil fixe', 'La concentration monte 25 % plus vite'],
      hull: ['Pierre neuve', '+1 solidité du phare'],
    },
  },
};

let lang = (() => {
  try { const s = localStorage.getItem('lightkeep.lang'); if (s === 'fr' || s === 'en') return s; } catch { /* ignoré */ }
  return /^fr\b/i.test(navigator.language || '') ? 'fr' : 'en';
})();
document.documentElement.lang = lang;

export const getLang = () => lang;
export function toggleLang() {
  lang = lang === 'fr' ? 'en' : 'fr';
  document.documentElement.lang = lang;
  try { localStorage.setItem('lightkeep.lang', lang); } catch { /* ignoré */ }
}

/** Texte traduit : t('play'), t('wave', 3)… */
export function t(key, ...args) {
  const v = TEXT[lang][key] ?? TEXT.en[key];
  return typeof v === 'function' ? v(...args) : v;
}
export const foeText = (kind) => TEXT[lang].foes[kind] || [kind, ''];
export const upgradeText = (id) => TEXT[lang].upgrades[id] || [id, ''];
export const blessingText = (id) => TEXT[lang].blessings[id] || [id, ''];
