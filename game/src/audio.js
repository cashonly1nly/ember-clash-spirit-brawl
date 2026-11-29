// Synthesized sound for Ember Clash: every effect and the music loop are built
// with WebAudio oscillators and noise — no audio files, no network.
let ctx = null;
let master = null;
let musicTimer = null;
let muted = false;
let musicStep = 0;

// Pentatonic-ish sunset groove, one step every 140ms.
const MELODY = [0, 3, 5, 7, 10, 7, 5, 3, 0, -2, 0, 3, 5, 3, 2, 0];
const BASS = [0, 0, -5, -3, 0, 0, -5, -7, 0, 0, -5, -3, -2, -3, -5, -7];

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return true;
}

export function unlockAudio() {
  ensure();
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.35;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ensure() || muted) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(vol || 0.2, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  if (!ensure() || muted) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass || 1200;
  const g = ctx.createGain();
  g.gain.value = vol || 0.25;
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(t);
}

export const sfx = {
  jab() { tone(220, 0.07, 'square', 0.18, 140); noise(0.05, 0.12, 2000); },
  kick() { tone(160, 0.1, 'square', 0.22, 70); noise(0.09, 0.2, 900); },
  sweep() { noise(0.12, 0.22, 600); tone(120, 0.12, 'sine', 0.2, 60); },
  bolt() { tone(880, 0.18, 'sawtooth', 0.14, 220); noise(0.15, 0.1, 3000); },
  clash() { tone(1200, 0.12, 'square', 0.16, 300); noise(0.15, 0.25, 4000); },
  block() { tone(320, 0.06, 'triangle', 0.2, 240); },
  jump() { tone(300, 0.12, 'sine', 0.12, 520); },
  dash() { noise(0.08, 0.1, 1800); },
  ko() { tone(440, 0.5, 'sawtooth', 0.22, 55); noise(0.4, 0.3, 800); tone(110, 0.6, 'sine', 0.25, 40); },
  select() { tone(660, 0.08, 'triangle', 0.18); tone(990, 0.1, 'triangle', 0.15); },
  round() { tone(523, 0.12, 'triangle', 0.2); tone(659, 0.12, 'triangle', 0.2); tone(784, 0.2, 'triangle', 0.22); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.2), i * 130)); },
};

function musicTick() {
  if (!ctx || muted) return;
  const step = musicStep % 16;
  const root = 220;
  const mel = MELODY[step];
  const bass = BASS[step];
  if (step % 2 === 0) tone(root * Math.pow(2, mel / 12), 0.16, 'triangle', 0.07);
  if (step % 4 === 0) tone(root / 2 * Math.pow(2, bass / 12), 0.3, 'sine', 0.12);
  if (step % 8 === 4) noise(0.05, 0.05, 5000);
  musicStep += 1;
}

export function startMusic() {
  if (!ensure() || musicTimer) return;
  musicTimer = setInterval(musicTick, 140);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
