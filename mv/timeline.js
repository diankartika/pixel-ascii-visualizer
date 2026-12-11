// =====================================================================
//  TIMELINE: urutan adegan sesuai lagu (04:28)
//  Ubah angka start/end di sini kalau pembagian lagunya berubah.
//  in: transisi masuk dari adegan sebelumnya ('dissolve' = piksel berganti bertahap)
// =====================================================================
const TIMELINE = [
  { start: 0,   end: 18,  id: 'intro',    label: '1 · Muncul di rumput' },
  { start: 18,  end: 46,  id: 'closeup',  label: '2 · Close-up kupu-kupu',      in: 1.2 },
  { start: 46,  end: 65,  id: 'walk',     label: '3 · Keluar hutan, bertemu rusa', in: 1.2 },
  { start: 65,  end: 71,  id: 'toLight',  label: 'Transisi · menuju cahaya' },
  { start: 71,  end: 84,  id: 'river',    label: '4 · Menemukan sungai' },
  { start: 84,  end: 96,  id: 'drink',    label: '5 · Rusa minum (dari atas)',  in: 1.0 },
  { start: 96,  end: 119, id: 'koi',      label: '6 · Ikan koi berputar',       in: 1.5 },
  { start: 119, end: 141, id: 'ride',     label: '7 · Rusa membawa princess',   in: 1.2 },
  { start: 141, end: 166, id: 'log',      label: '8 · Batang kayu & jamur',     in: 1.5 },
  { start: 166, end: 190, id: 'logViz',   label: 'Loop · tarian kunang-kunang' },
  { start: 190, end: 211, id: 'rideNight', label: 'Loop · perjalanan malam',    in: 1.5 },
  { start: 211, end: 217, id: 'converge', label: 'Transisi · cahaya berkumpul' },
  { start: 217, end: 240, id: 'mbox',     label: '9 · Close-up kotak musik' },
  { start: 240, end: 268, id: 'outro',    label: 'Penutup · malam & fade out' },
];
const SONG_END = 268;

// Cara menggambar tiap id (lt = detik sejak adegan mulai)
const SCENES = {
  intro:     lt => S_INTRO.draw(lt),
  closeup:   lt => S_CLOSE.draw(lt),
  walk:      lt => S_WALK.draw(lt),
  toLight:   lt => { S_WALK.draw(19 + lt); whiten(smooth(0.5, 5.5, lt)); },
  river:     lt => { S_RIVER.draw(lt); whiten(1 - smooth(0, 2.2, lt)); },
  drink:     lt => S_DRINK.draw(lt),
  koi:       lt => S_KOI.draw(lt),
  ride:      lt => S_RIDE.draw(lt),
  log:       lt => S_LOG.draw(lt, false),
  logViz:    lt => S_LOG.draw(25 + lt, true),
  rideNight: lt => S_RIDE_NIGHT.draw(lt),
  converge:  lt => S_CONVERGE.draw(lt),
  mbox:      lt => { S_MBOX.draw(lt, 0); whiten(1 - smooth(0, 2.5, lt)); },
  outro:     lt => { S_MBOX.draw(23 + lt, smooth(3, 16, lt)); darken(smooth(21, 27.5, lt)); },
};
const BEATS = {
  intro: S_INTRO, closeup: S_CLOSE, walk: S_WALK, drink: S_DRINK, koi: S_KOI, ride: S_RIDE,
  log: S_LOG, logViz: S_LOG, rideNight: S_RIDE_NIGHT, mbox: S_MBOX, outro: S_MBOX,
};

function cueIndex(T) {
  for (let i = TIMELINE.length - 1; i >= 0; i--) if (T >= TIMELINE[i].start) return i;
  return 0;
}
let lastCue = -1;
function renderAt(T) {
  const i = cueIndex(T), c = TIMELINE[i], lt = T - c.start;
  if (i !== lastCue) { resetEffects(); lastCue = i; }
  if (c.in && i > 0 && lt < c.in) {
    const p = TIMELINE[i - 1];
    simulate = false; lights.length = 0;
    SCENES[p.id](lt + (p.end - p.start));
    snapshot();
    simulate = true;
  }
  lights.length = 0;
  SCENES[c.id](Math.min(lt, c.end - c.start));
  if (c.in && i > 0 && lt < c.in) dissolveFrom(lt / c.in);
  return c;
}

// =====================================================================
//  UI: tombol, bar timeline (klik untuk loncat ke adegan), loop utama
// =====================================================================
const playBtn = document.getElementById('playBtn');
const statusEl = document.getElementById('status');
const bar = document.getElementById('bar');
const head = document.getElementById('head');
const timeEl = document.getElementById('time');
const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

TIMELINE.forEach((c, i) => {
  const seg = document.createElement('div');
  seg.className = 'seg';
  seg.style.left = (c.start / SONG_END * 100) + '%';
  seg.style.width = ((c.end - c.start) / SONG_END * 100) + '%';
  seg.title = `${fmt(c.start)}–${fmt(c.end)}  ${c.label}`;
  seg.textContent = c.label.split(' · ')[0];
  seg.addEventListener('click', e => { e.stopPropagation(); seek(c.start); });
  bar.appendChild(seg);
});
bar.addEventListener('click', e => {
  const r = bar.getBoundingClientRect();
  seek((e.clientX - r.left) / r.width * SONG_END);
});

async function togglePlay() {
  ensureCtx();
  await actx.resume();
  if (playing) pause(); else { if (songTime() >= SONG_END - 0.1) seek(0); play(); }
  playBtn.textContent = playing ? '⏸ Pause' : '▶ Play';
}
playBtn.onclick = togglePlay;
audio.onended = () => { playing = false; playBtn.textContent = '▶ Play'; };
document.getElementById('file').onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  if (playing) pause();
  playBtn.textContent = '▶ Play';
  source = 'file';
  audio.src = URL.createObjectURL(f);
  statusEl.textContent = 'Lagu: ' + f.name;
};
document.getElementById('fsBtn').onclick = () => cv.requestFullscreen && cv.requestFullscreen();
document.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  if (e.code === 'ArrowRight') seek(songTime() + 5);
  if (e.code === 'ArrowLeft') seek(songTime() - 5);
});

let lastNow = 0;
function frame(now) {
  now = now || performance.now();
  dt = Math.min(0.05, (now - (lastNow || now)) / 1000) || 1 / 60;
  lastNow = now;
  t = now / 1000;
  if (analyser) { analyser.getByteFrequencyData(freq); analyser.getByteTimeDomainData(wave); }
  let T = songTime();
  if (T >= SONG_END && playing && source === 'demo') { pause(); demoPos = SONG_END - 0.01; playBtn.textContent = '▶ Play'; }
  T = Math.min(T, SONG_END - 0.01);
  const c = TIMELINE[cueIndex(T)];
  if (detectBeat() && BEATS[c.id] && BEATS[c.id].onBeat) BEATS[c.id].onBeat();
  updateSmooth(bands(32));
  renderAt(T);
  ctx.putImageData(img, 0, 0);
  head.style.left = (T / SONG_END * 100) + '%';
  timeEl.textContent = `${fmt(T)} / ${fmt(SONG_END)} — ${c.label}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
