// =====================================================================
//  ANALYSER UNTUK EKSPOR
//  Meniru AnalyserNode browser (FFT 2048, jendela Blackman, smoothing 0.82,
//  rentang -100..-30 dB) supaya reaksi visual di video sama dengan di browser.
// =====================================================================
const N = 2048, BINS = N / 2, SMOOTH = 0.82, MIN_DB = -100, MAX_DB = -30;

export class OfflineAnalyser {
  private samples: Float32Array;
  private sampleRate: number;
  private win = new Float64Array(N);
  private re = new Float64Array(N);
  private im = new Float64Array(N);
  private smoothMag = new Float64Array(BINS);
  private rev = new Uint32Array(N);

  constructor(samples: Float32Array, sampleRate: number) {
    this.samples = samples;
    this.sampleRate = sampleRate;
    for (let i = 0; i < N; i++) {
      const a = 2 * Math.PI * i / N;
      this.win[i] = 0.42 - 0.5 * Math.cos(a) + 0.08 * Math.cos(2 * a);
    }
    const bits = Math.log2(N);
    for (let i = 0; i < N; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
      this.rev[i] = r;
    }
  }

  /** Isi spektrum (freq, 1024) dan gelombang (wave, 2048) untuk detik ke-T lagu */
  analyse(T: number, freq: Uint8Array, wave: Uint8Array): void {
    const { re, im, win, samples } = this;
    const end = Math.floor(T * this.sampleRate);
    for (let i = 0; i < N; i++) {
      const idx = end - N + i, s = idx >= 0 && idx < samples.length ? samples[idx] : 0;
      re[i] = s * win[i]; im[i] = 0;
      wave[i] = Math.max(0, Math.min(255, 128 + s * 128));
    }
    this.fft();
    for (let k = 0; k < BINS; k++) {
      const mag = Math.hypot(re[k], im[k]) / N;
      this.smoothMag[k] = SMOOTH * this.smoothMag[k] + (1 - SMOOTH) * mag;
      const db = 20 * Math.log10(this.smoothMag[k] || 1e-12);
      freq[k] = Math.max(0, Math.min(255, Math.floor(255 / (MAX_DB - MIN_DB) * (db - MIN_DB))));
    }
  }

  private fft(): void {
    const { re, im, rev } = this;
    for (let i = 0; i < N; i++) if (i < rev[i]) {
      [re[i], re[rev[i]]] = [re[rev[i]], re[i]];
      [im[i], im[rev[i]]] = [im[rev[i]], im[i]];
    }
    for (let size = 2; size <= N; size <<= 1) {
      const half = size >> 1, ang = -2 * Math.PI / size;
      for (let s = 0; s < N; s += size)
        for (let k = 0; k < half; k++) {
          const wr = Math.cos(ang * k), wi = Math.sin(ang * k);
          const a = s + k, b = a + half;
          const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
    }
  }
}
