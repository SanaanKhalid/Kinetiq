// A quiet, opt-in soundscape. One context per unmute, with no network audio.
export function soundscape() {
  const context = new AudioContext();
  const output = context.createGain();
  output.gain.value = 0;
  output.connect(context.destination);
  const filter = context.createBiquadFilter();
  filter.frequency.value = 280;
  filter.connect(output);
  const noise = context.createBuffer(
    1,
    context.sampleRate * 4,
    context.sampleRate,
  );
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() - 0.5;
  const wash = context.createBufferSource();
  wash.buffer = noise;
  wash.loop = true;
  wash.connect(filter);
  wash.start();
  for (const hz of [55, 82.41, 110.26, 164.82, 220.36]) {
    const osc = context.createOscillator();
    osc.frequency.value = hz;
    const amp = context.createGain();
    amp.gain.value = 4 / hz;
    osc.connect(amp).connect(output);
    osc.start();
  }
  const pulse = (t: number, level: number) => {
    const osc = context.createOscillator(),
      gain = context.createGain();
    osc.frequency
      .setValueAtTime(92, t)
      .exponentialRampToValueAtTime(42, t + 0.16);
    gain.gain
      .setValueAtTime(0, t)
      .linearRampToValueAtTime(level, t + 0.032)
      .exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(gain).connect(output);
    osc.start(t);
    osc.stop(t + 0.31);
  };
  let playing = false;
  const beat = window.setInterval(() => {
    if (!playing) return;
    pulse(context.currentTime, 0.18);
    pulse(context.currentTime + 0.215, 0.115);
  }, 1010);
  return {
    update(running: boolean, blood: boolean, paused: boolean) {
      playing = running;
      output.gain.setTargetAtTime(
        paused ? 0 : running ? 0.52 : 0.19,
        context.currentTime,
        0.11,
      );
      filter.frequency.setTargetAtTime(
        blood ? 800 : running ? 400 : 180,
        context.currentTime,
        0.32,
      );
    },
    cue(binding: boolean) {
      // A short, pitched swell marks a change of scale.
      const t = context.currentTime;
      for (const hz of binding ? [392, 587, 784] : [196, 294]) {
        const tone = context.createOscillator(),
          level = context.createGain();
        tone.frequency
          .setValueAtTime(hz * 0.95, t)
          .exponentialRampToValueAtTime(hz, t + 0.21);
        level.gain
          .setValueAtTime(0, t)
          .linearRampToValueAtTime(0.038, t + 0.06)
          .exponentialRampToValueAtTime(0.0001, t + 1.12);
        tone.connect(level).connect(output);
        tone.start(t);
        tone.stop(t + 1.14);
      }
    },
    close() {
      window.clearInterval(beat);
      output.gain.setTargetAtTime(0, context.currentTime, 0.016);
      window.setTimeout(() => void context.close(), 110);
    },
  };
}
