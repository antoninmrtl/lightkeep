// Record local, dans un try/catch (navigation privée, iframe de portail).
let memory = 0;
export function loadBest() { try { return Number(localStorage.getItem('phare.record')) || memory; } catch { return memory; } }
export function saveBest(s) { memory = Math.max(memory, s); try { localStorage.setItem('phare.record', String(memory)); } catch { /* ignoré */ } }
