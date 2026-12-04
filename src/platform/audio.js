// Sons synthétisés (WebAudio), aucun fichier. Le son ne démarre qu'après un premier toucher (règle iOS).
let ctx = null, master = null;

export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.45; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}

function tone(freq, { type = 'sine', dur = 0.18, vol = 0.3, bend = 0.5, delay = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * bend, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur = 0.25, vol = 0.25) {
  if (!ctx) return;
  const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const src = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 900;
  src.buffer = buf; g.gain.value = vol; src.connect(f).connect(g).connect(master); src.start();
}

const PENTA = [0, 2, 4, 7, 9];
/** Destruction : « combo » = rang dans une série rapide de destructions → note plus aiguë. */
export function killSound(big, combo = 0) {
  const step = Math.min(combo, 12);
  const f = 330 * 2 ** ((PENTA[step % 5] + 12 * Math.floor(step / 5)) / 12);
  tone(f * (big ? 0.75 : 1.2), { type: 'triangle', vol: big ? 0.3 : 0.2, dur: big ? 0.3 : 0.14, bend: 0.45 });
  if (big) noise(0.35, 0.3);
}
export function hitSound() { tone(110, { type: 'sawtooth', vol: 0.25, dur: 0.4, bend: 0.5 }); noise(0.3, 0.25); }
export function flashSound(charge) { tone(520 + 400 * charge, { type: 'sine', vol: 0.18 + 0.15 * charge, dur: 0.35, bend: 1.8 }); }

// Bourdonnement pendant la concentration : la note monte avec la charge (180 → 600 Hz).
let hum = null;
export function setHum(level) {
  if (!ctx) return;
  if (level <= 0) { if (hum) { hum.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03); const h = hum; setTimeout(() => h.o.stop(), 200); hum = null; } return; }
  if (!hum) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; g.gain.value = 0.0001; o.connect(g).connect(master); o.start();
    hum = { o, g };
  }
  hum.o.frequency.setTargetAtTime(180 + 420 * level, ctx.currentTime, 0.05);
  hum.g.gain.setTargetAtTime(0.05, ctx.currentTime, 0.05);
}

/** Rubis : petit carillon cristallin, trois notes qui montent. */
export function rubySound() { [1320, 1760, 2640].forEach((f, i) => tone(f, { type: 'sine', vol: 0.12, dur: 0.25, bend: 1, delay: i * 0.07 })); }

/** Couper / remettre le son (touche M, enregistré dans la sauvegarde). */
let muted = false;
export function setMuted(m) { muted = !!m; if (master) master.gain.value = muted ? 0 : 0.45; }
export const isMuted = () => muted;

/** Onglet caché : le son s'arrête (règle des portails) ; il reprend au retour. */
export function pauseAudio(hidden) {
  try { if (!ctx) return; if (hidden) ctx.suspend(); else ctx.resume(); } catch { /* ignoré */ }
}
