/** A quiet tanpura-like drone and a bell, made in the browser. Returns controls. */
export function startSound() {
  const ctx = new AudioContext();
  const out = ctx.createGain();
  out.gain.value = 0.5;
  out.connect(ctx.destination);

  const pluck = (freq: number, when: number, level: number, length: number, type: OscillatorType) => {
    const osc = ctx.createOscillator();
    const soft = ctx.createBiquadFilter();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    soft.type = 'lowpass';
    soft.frequency.setValueAtTime(freq * 7, when);
    soft.frequency.exponentialRampToValueAtTime(freq * 2, when + length);
    vol.gain.setValueAtTime(0.0001, when);
    vol.gain.exponentialRampToValueAtTime(level, when + 0.03);
    vol.gain.exponentialRampToValueAtTime(0.0001, when + length);
    osc.connect(soft).connect(vol).connect(out);
    osc.start(when);
    osc.stop(when + length);
  };

  // Pa, Sa, Sa, low Sa
  const notes = [196, 261.63, 261.63, 130.81];
  let step = 0;
  const strum = () => {
    pluck(notes[step % 4], ctx.currentTime + 0.05, 0.09, 4.5, 'sawtooth');
    step += 1;
  };
  strum();
  const timer = window.setInterval(strum, 1150);

  return {
    bell() {
      [1046.5, 1568, 2093].forEach((f, i) => pluck(f, ctx.currentTime + i * 0.13, 0.05, 3, 'sine'));
    },
    mute(quiet: boolean) {
      out.gain.setTargetAtTime(quiet ? 0 : 0.5, ctx.currentTime, 0.1);
    },
    stop() {
      window.clearInterval(timer);
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      window.setTimeout(() => void ctx.close(), 2000);
    },
  };
}
