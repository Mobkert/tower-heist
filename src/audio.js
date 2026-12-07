let ctx;

function context() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  return ctx;
}

export function unlockAudio() {
  const audio = context();
  if (audio && audio.state === "suspended") audio.resume();
}

function beep(freq, dur, type, gain, when) {
  const audio = context();
  if (!audio) return;
  const t = audio.currentTime + (when || 0);
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type || "square";
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain ?? 0.03, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp);
  amp.connect(audio.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

const cues = {
  start() {
    beep(520, 0.07, "square", 0.03, 0);
    beep(780, 0.1, "square", 0.03, 0.08);
  },
  tick() {
    beep(720, 0.025, "square", 0.015, 0);
  },
  key() {
    beep(220 + Math.random() * 260, 0.016, "square", 0.014, 0);
  },
  ok() {
    beep(660, 0.06, "square", 0.03, 0);
    beep(880, 0.09, "square", 0.03, 0.07);
  },
  deny() {
    beep(150, 0.16, "sawtooth", 0.025, 0);
  },
  reveal() {
    beep(523, 0.12, "triangle", 0.04, 0);
    beep(659, 0.12, "triangle", 0.04, 0.11);
    beep(784, 0.22, "triangle", 0.045, 0.22);
  },
  tock() {
    beep(440, 0.045, "square", 0.02, 0);
  },
  alarm() {
    beep(196, 0.14, "square", 0.03, 0);
    beep(146, 0.22, "square", 0.028, 0.1);
  },
  secret() {
    beep(392, 0.14, "triangle", 0.03, 0);
    beep(311, 0.24, "triangle", 0.032, 0.16);
  },
  powerdown() {
    beep(1640, 0.02, "square", 0.02, 0.02);
    beep(720, 0.018, "square", 0.016, 0.05);
    beep(1280, 0.016, "square", 0.014, 0.09);
    beep(240, 0.04, "sawtooth", 0.02, 0.13);
    const audio = context();
    if (!audio) return;
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(360, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.62);
    amp.gain.setValueAtTime(0.028, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.7);
  },
};

export function play(name) {
  const cue = cues[name];
  if (cue) cue();
}
