// =====================================================================
//  DEMO MUSIK (khusus browser)
//  Musik dreamy yang disintesis langsung, dipakai kalau belum memilih lagu:
//  pad lembut + music box + bass + kick pelan + shaker.
//
//  ✏️  Ganti akor di CHORDS, tempo di BPM.
// =====================================================================
export const BPM = 80, STEP = 60 / BPM / 4, BAR = STEP * 16;
const CHORDS = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]; // Fmaj7 Em7 Dm7 Cmaj7
const ARP_ORDER = [0, 1, 2, 3, 2, 1, 3, 2];
const mtof = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

interface Synth { ac: AudioContext; out: AudioNode; noise: AudioBuffer }
let syn: Synth | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
let nextTime = 0, step = 0;

/** Mulai memutar dari detik ke-fromSec (supaya pola musik nyambung saat di-seek) */
export function startDemo(ac: AudioContext, out: AudioNode, noise: AudioBuffer, fromSec: number): void {
  stopDemo();
  syn = { ac, out, noise };
  nextTime = ac.currentTime + 0.05;
  step = Math.floor(fromSec / STEP) % 64;
  timer = setInterval(sched, 25);
}
export function stopDemo(): void {
  clearInterval(timer);
  timer = undefined;
}

function sched(): void {
  if (!syn) return;
  while (nextTime < syn.ac.currentTime + 0.15) {
    playStep(syn, step, nextTime);
    nextTime += STEP;
    step = (step + 1) % 64;
  }
}
function playStep(s: Synth, n: number, t0: number): void {
  const i = n % 16, chord = CHORDS[Math.floor(n / 16)];
  if (i === 0) chord.forEach(m => pad(s, mtof(m), t0));
  if (i === 0 || i === 8) { kick(s, t0); tone(s, 'sine', mtof(chord[0] - 12), t0, 0.25, 1.2, 600); }
  if (i % 2 === 0) tone(s, 'sine', mtof(chord[ARP_ORDER[i / 2]] + 24), t0, 0.09, 0.9, 6000);
  if (i % 4 === 2) shaker(s, t0);
}
function pad({ ac, out }: Synth, f: number, t0: number): void {
  for (const det of [-6, 6]) {
    const o = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.value = f; o.detune.value = det;
    fl.type = 'lowpass'; fl.frequency.value = 1400;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.035, t0 + 0.9);
    g.gain.linearRampToValueAtTime(0.0001, t0 + BAR + 0.6);
    o.connect(fl).connect(g).connect(out);
    o.start(t0); o.stop(t0 + BAR + 0.7);
  }
}
function tone({ ac, out }: Synth, type: OscillatorType, f: number, t0: number, peak: number, dec: number, cutoff: number): void {
  const o = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain();
  o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cutoff;
  g.gain.setValueAtTime(peak, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dec);
  o.connect(fl).connect(g).connect(out); o.start(t0); o.stop(t0 + dec + 0.05);
}
function kick({ ac, out }: Synth, t0: number): void {
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(42, t0 + 0.18);
  g.gain.setValueAtTime(0.7, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
  o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.5);
}
function shaker({ ac, out, noise }: Synth, t0: number): void {
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; fl.type = 'highpass'; fl.frequency.value = 6000;
  g.gain.setValueAtTime(0.06, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
  s.connect(fl).connect(g).connect(out); s.start(t0); s.stop(t0 + 0.1);
}
