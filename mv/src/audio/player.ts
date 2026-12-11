// =====================================================================
//  PEMUTAR AUDIO (khusus browser)
//  Memutar lagu pilihanmu atau demo musik, dan menyediakan time() =
//  posisi lagu saat ini (detik). Inilah "jam" yang menggerakkan timeline.
//  readAnalyser() mengisi audio/analysis.ts (freq, wave) setiap frame.
// =====================================================================
import { freq, wave } from './analysis.ts';
import { startDemo, stopDemo } from './demo-music.ts';

export type Source = 'demo' | 'file';

export class AudioPlayer {
  source: Source = 'demo';
  playing = false;
  private el: HTMLAudioElement;
  private ac: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private demoBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private demoStart = 0;
  private demoPos = 0;

  constructor(el: HTMLAudioElement) {
    this.el = el;
    el.addEventListener('ended', () => { this.playing = false; });
  }

  /** Browser hanya mengizinkan suara setelah ada klik, jadi dipanggil dari tombol Play */
  async ready(): Promise<void> {
    if (!this.ac) this.build();
    await this.ac!.resume();
  }
  private build(): void {
    const ac = new AudioContext();
    const an = ac.createAnalyser();
    an.fftSize = 2048;                    // 1024 pita frekuensi, sama dengan panjang `freq`
    an.smoothingTimeConstant = 0.82;
    an.connect(ac.destination);
    ac.createMediaElementSource(this.el).connect(an);

    const bus = ac.createGain();
    bus.gain.value = 0.55;
    const rev = makeReverb(ac, 2.8), wet = ac.createGain();
    wet.gain.value = 0.45;
    bus.connect(an);                      // suara kering
    bus.connect(rev); rev.connect(wet); wet.connect(an);   // gema biar dreamy

    const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    this.ac = ac; this.analyser = an; this.demoBus = bus; this.noise = noise;
  }

  /** Ganti sumber ke file lagu dari komputer */
  loadFile(file: File): void {
    if (this.playing) this.pause();
    this.source = 'file';
    this.el.src = URL.createObjectURL(file);
  }

  /** Posisi lagu saat ini (detik) */
  time(): number {
    if (this.source === 'file') return this.el.currentTime || 0;
    if (this.playing && this.ac) return this.ac.currentTime - this.demoStart;
    return this.demoPos;
  }

  seek(sec: number): void {
    if (this.source === 'file') { this.el.currentTime = sec; return; }
    this.demoPos = sec;
    if (this.playing && this.ac) {
      this.demoStart = this.ac.currentTime - sec;
      startDemo(this.ac, this.demoBus!, this.noise!, sec);
    }
  }

  play(): void {
    if (this.source === 'file') void this.el.play();
    else if (this.ac) {
      this.demoStart = this.ac.currentTime - this.demoPos;
      startDemo(this.ac, this.demoBus!, this.noise!, this.demoPos);
    }
    this.playing = true;
  }

  pause(): void {
    if (this.source === 'file') this.el.pause();
    else { this.demoPos = this.time(); stopDemo(); }
    this.playing = false;
  }

  /** Salin spektrum & gelombang terbaru ke audio/analysis.ts */
  readAnalyser(): void {
    if (!this.analyser) return;
    this.analyser.getByteFrequencyData(freq);
    this.analyser.getByteTimeDomainData(wave);
  }
}

function makeReverb(ac: AudioContext, seconds: number): ConvolverNode {
  const len = Math.floor(ac.sampleRate * seconds);
  const buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  const conv = ac.createConvolver();
  conv.buffer = buf;
  return conv;
}
