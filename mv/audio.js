// =====================================================================
//  AUDIO: sumber suara, demo musik, analisis, dan "jam" lagu
// =====================================================================
const audio = document.getElementById('audio');
let actx = null, analyser = null, demoBus = null, noiseBuf = null;
let freq = new Uint8Array(1024), wave = new Uint8Array(2048).fill(128);
let source = 'demo', playing = false;
let demoStart = 0, demoPos = 0, demoTimer = null, nextTime = 0, step = 0;

function makeReverb(seconds) {
  const len = Math.floor(actx.sampleRate * seconds);
  const buf = actx.createBuffer(2, len, actx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  const conv = actx.createConvolver();
  conv.buffer = buf;
  return conv;
}

function ensureCtx() {
  if (actx) return;
  actx = new AudioContext();
  analyser = actx.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.82;
  analyser.connect(actx.destination);
  freq = new Uint8Array(analyser.frequencyBinCount);
  wave = new Uint8Array(analyser.fftSize);
  actx.createMediaElementSource(audio).connect(analyser);

  demoBus = actx.createGain();
  demoBus.gain.value = 0.55;
  const rev = makeReverb(2.8), wet = actx.createGain();
  wet.gain.value = 0.45;
  demoBus.connect(analyser);
  demoBus.connect(rev); rev.connect(wet); wet.connect(analyser);

  noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

// Waktu lagu saat ini (detik). Inilah "jam" yang menggerakkan timeline.
function songTime() {
  if (source === 'file') return audio.currentTime || 0;
  if (playing && actx) return actx.currentTime - demoStart;
  return demoPos;
}
function seek(sec) {
  sec = Math.max(0, Math.min(SONG_END - 0.05, sec));
  resetEffects();
  if (source === 'file') audio.currentTime = sec;
  else {
    demoPos = sec;
    if (playing) { demoStart = actx.currentTime - sec; step = Math.floor(sec / STEP) % 64; }
  }
}
function play() {
  if (source === 'file') audio.play();
  else { demoStart = actx.currentTime - demoPos; startDemo(); }
  playing = true;
}
function pause() {
  if (source === 'file') audio.pause();
  else { demoPos = songTime(); stopDemo(); }
  playing = false;
}

// --- Demo musik dreamy (dipakai kalau belum memilih lagu) ---
const BPM = 80, STEP = 60 / BPM / 4, BAR = STEP * 16;
const CHORDS = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]];
const ARP_ORDER = [0, 1, 2, 3, 2, 1, 3, 2];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function startDemo() {
  nextTime = actx.currentTime + 0.05;
  step = Math.floor(demoPos / STEP) % 64;
  demoTimer = setInterval(sched, 25);
}
function stopDemo() { clearInterval(demoTimer); demoTimer = null; }
function sched() {
  while (nextTime < actx.currentTime + 0.15) {
    playStep(step, nextTime); nextTime += STEP; step = (step + 1) % 64;
  }
}
function playStep(s, t0) {
  const i = s % 16, chord = CHORDS[Math.floor(s / 16)];
  if (i === 0) chord.forEach(n => pad(mtof(n), t0));
  if (i === 0 || i === 8) { kick(t0); tone('sine', mtof(chord[0] - 12), t0, 0.25, 1.2, 600); }
  if (i % 2 === 0) tone('sine', mtof(chord[ARP_ORDER[i / 2]] + 24), t0, 0.09, 0.9, 6000);
  if (i % 4 === 2) shaker(t0);
}
function pad(f, t0) {
  for (const det of [-6, 6]) {
    const o = actx.createOscillator(), fl = actx.createBiquadFilter(), g = actx.createGain();
    o.type = 'triangle'; o.frequency.value = f; o.detune.value = det;
    fl.type = 'lowpass'; fl.frequency.value = 1400;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.035, t0 + 0.9);
    g.gain.linearRampToValueAtTime(0.0001, t0 + BAR + 0.6);
    o.connect(fl).connect(g).connect(demoBus);
    o.start(t0); o.stop(t0 + BAR + 0.7);
  }
}
function tone(type, f, t0, peak, dec, cutoff) {
  const o = actx.createOscillator(), fl = actx.createBiquadFilter(), g = actx.createGain();
  o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cutoff;
  g.gain.setValueAtTime(peak, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dec);
  o.connect(fl).connect(g).connect(demoBus); o.start(t0); o.stop(t0 + dec + 0.05);
}
function kick(t0) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(42, t0 + 0.18);
  g.gain.setValueAtTime(0.7, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
  o.connect(g).connect(demoBus); o.start(t0); o.stop(t0 + 0.5);
}
function shaker(t0) {
  const s = actx.createBufferSource(), fl = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf; fl.type = 'highpass'; fl.frequency.value = 6000;
  g.gain.setValueAtTime(0.06, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
  s.connect(fl).connect(g).connect(demoBus); s.start(t0); s.stop(t0 + 0.1);
}

// --- Analisis: 32 pita frekuensi, bass/mid/treble yang dihaluskan, deteksi beat ---
function bands(n) {
  const N = freq.length, out = new Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.floor(Math.pow(N, i / n));
    const b = Math.max(a + 1, Math.floor(Math.pow(N, (i + 1) / n)));
    let s = 0;
    for (let k = a; k < b; k++) s += freq[k];
    out[i] = Math.min(1, (s / (b - a)) / 255 * (1 + 0.6 * i / n));
  }
  return out;
}
const sm = { bands: new Array(32).fill(0), bass: 0, mid: 0, treble: 0, energy: 0 };
const avg = (a, i0, i1) => { let s = 0; for (let i = i0; i < i1; i++) s += a[i]; return s / (i1 - i0); };
function updateSmooth(b) {
  for (let i = 0; i < 32; i++) sm.bands[i] += (b[i] - sm.bands[i]) * 0.25;
  sm.bass += (avg(b, 0, 8) - sm.bass) * 0.25;
  sm.mid += (avg(b, 8, 22) - sm.mid) * 0.12;
  sm.treble += (avg(b, 22, 32) - sm.treble) * 0.25;
  sm.energy += (avg(b, 0, 32) - sm.energy) * 0.1;
}
let bassAvg = 0, beat = 0;
function detectBeat() {
  let bass = 0;
  for (let k = 1; k < 10; k++) bass += freq[k];
  bass /= 9 * 255;
  bassAvg = bassAvg * 0.95 + bass * 0.05;
  let hit = false;
  if (bass > bassAvg * 1.3 && bass > 0.3 && beat < 0.2) { beat = 1; hit = true; }
  beat *= 0.92;
  return hit;
}
