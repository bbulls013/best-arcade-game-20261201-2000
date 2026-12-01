// All sound is synthesized with WebAudio oscillators — no audio files.
// A tiny step-sequencer plays a bass pulse under the action; effects are
// short blips whose pitch follows the combo so streaks sound hotter.

const MASTER_VOLUME = 0.22;

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicTimer = 0;
  let step = 0;

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = MASTER_VOLUME;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(gain).connect(master);
    src.start(t);
  }

  const sfx = {
    shoot() { tone(880, 0.07, 'square', 0.05, 420); },
    hit(combo) { tone(300 + combo * 60, 0.09, 'sawtooth', 0.09, 140); },
    explode() { noise(0.28, 0.16); tone(120, 0.3, 'triangle', 0.12, 40); },
    hurt() { tone(200, 0.35, 'sawtooth', 0.16, 60); noise(0.2, 0.1); },
    pickup() { tone(660, 0.09, 'sine', 0.1); setTimeout(() => tone(990, 0.12, 'sine', 0.1), 60); },
    power() { tone(523, 0.1, 'triangle', 0.11); setTimeout(() => tone(784, 0.14, 'triangle', 0.11), 70); },
    dash() { noise(0.12, 0.07); tone(500, 0.12, 'sine', 0.05, 900); },
    wave() { tone(392, 0.14, 'triangle', 0.12); setTimeout(() => tone(587, 0.18, 'triangle', 0.12), 110); },
    over() { tone(330, 0.3, 'triangle', 0.14, 110); },
    graze() { tone(1400, 0.04, 'sine', 0.04, 1800); },
  };

  // Bass pulse: two bars of A minor arpeggio, faster as waves climb.
  const BASS = [110, 110, 131, 110, 98, 98, 147, 131];
  function updateMusic(dt, intensity) {
    if (!ctx || muted) return;
    musicTimer -= dt;
    if (musicTimer > 0) return;
    musicTimer = Math.max(0.16, 0.3 - intensity * 0.012);
    tone(BASS[step % BASS.length], 0.18, 'triangle', 0.07);
    if (step % 4 === 2) tone(BASS[step % BASS.length] * 2, 0.1, 'sine', 0.03);
    step++;
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function unlock() {
    if (ensure() && ctx.state === 'suspended') ctx.resume();
  }

  return { sfx, updateMusic, toggleMute, unlock, isMuted: () => muted };
}
