// Sauvegarde locale de PHARE : pièces, niveaux d'améliorations, record. try/catch (navigation privée, iframe).
const KEY = 'lightkeep.save';
let memory = { coins: 0, levels: {}, best: 0, pearls: 0, cycleCoins: 0, bestWave: 0, rubies: 0, bestWaveEver: 0, muted: false };

export function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') return { coins: Math.max(0, +s.coins || 0), levels: s.levels || {}, best: +s.best || 0, pearls: +s.pearls || 0, cycleCoins: +s.cycleCoins || 0, bestWave: +s.bestWave || 0, rubies: +s.rubies || 0, bestWaveEver: +s.bestWaveEver || 0, muted: !!s.muted };
  } catch { /* ignoré */ }
  return { ...memory, levels: { ...memory.levels } };
}

export function writeSave(save) {
  memory = { ...save, levels: { ...save.levels } };
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* ignoré */ }
}
