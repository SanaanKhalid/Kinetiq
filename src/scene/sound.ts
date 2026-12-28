import type { Shot } from "../journey";

// Opt-in, synthesized locally. One context and a single loop of filtered
// noise, with short one-shot voices driven by the same clock as the image.
export function soundscape() {
  const ctx = new AudioContext();
  void ctx.resume().catch(() => {});
  const output = ctx.createGain();
  output.gain.value = 0;
  output.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const wash = ctx.createBufferSource();
  wash.buffer = noise;
  wash.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.frequency.value = 180;
  const drift = ctx.createStereoPanner();
  wash.connect(filter).connect(drift).connect(output);
  wash.start();

  // A slow, wide pad under the foreground sounds. Delay taps are fed
  // only by the pitched effects so the heartbeat stays clear and centered.
  const echo = ctx.createDelay(0.4);
  echo.delayTime.value = 0.215;
  const tail = ctx.createGain();
  tail.gain.value = 0.24;
  echo.connect(tail).connect(output);
  tail.connect(echo);
  for (const [i, hz] of [55, 82.41, 110.26, 164.82, 220.36].entries()) {
    const tone = ctx.createOscillator(),
      amp = ctx.createGain(),
      pan = ctx.createStereoPanner();
    tone.frequency.value = hz;
    amp.gain.value = 3.7 / hz;
    pan.pan.value = i === 0 ? 0 : i % 2 ? -0.55 : 0.55;
    tone.connect(amp).connect(pan).connect(output);
    tone.start();
  }
  function note(
    from: number,
    to: number,
    volume: number,
    duration: number,
    pan = 0,
    delay = 0,
    attack = 0.03,
  ) {
    const t = ctx.currentTime + delay;
    const voice = ctx.createOscillator(),
      level = ctx.createGain();
    voice.frequency
      .setValueAtTime(from, t)
      .exponentialRampToValueAtTime(to, t + duration * 0.49);
    level.gain
      .setValueAtTime(0, t)
      .linearRampToValueAtTime(volume, t + attack)
      .exponentialRampToValueAtTime(0.0001, t + duration);
    voice.connect(level);
    if (pan) {
      const place = ctx.createStereoPanner();
      place.pan
        .setValueAtTime(pan, t)
        .linearRampToValueAtTime(-pan * 0.4, t + duration);
      level.connect(place).connect(output);
      place.connect(echo);
    } else level.connect(output);
    voice.start(t);
    voice.stop(t + duration + 0.01);
  }
  let last = -1;
  let current: Shot["stage"] | undefined;
  let volume = -1;
  let distance = 0;
  function gain(value: number) {
    if (value === volume) return;
    volume = value;
    output.gain.setTargetAtTime(
      value,
      ctx.currentTime,
      value === 0 ? 0.018 : 0.08,
    );
  }
  return {
    sync(
      shot: Shot | null,
      seconds: number,
      playing: boolean,
      hidden: boolean,
      view: "cinematic" | "first" | "whole",
    ) {
      gain(
        hidden
          ? 0
          : !shot
            ? 0.16
            : !playing
              ? 0
              : view === "whole"
                ? 0.36
                : 0.5,
      );
      if (!shot || !playing || hidden) {
        if (!shot) current = undefined;
        last = -1;
        return;
      }
      const { stage, progress } = shot;
      const blood =
        stage.interior === "vessel" ||
        stage.organ === "Heart" ||
        stage.organ === "Arteries";
      const liquid = ["gastric", "villi", "passage", "depot"].includes(
        stage.interior ?? "",
      );
      const electric = stage.interior === "receptor" || stage.organ === "Brain";
      const near = view === "first" ? 1.24 : view === "whole" ? 0.58 : 1;
      const change = stage !== current;
      const advancing = last !== -1 && seconds >= last && seconds - last < 0.4;
      if (change || near !== distance) {
        const frequency = blood ? 680 : liquid ? 415 : electric ? 220 : 315;
        filter.frequency.setTargetAtTime(
          near * frequency,
          ctx.currentTime,
          0.3,
        );
        distance = near;
      }
      if (change) {
        // A two-note rise follows the gold tracer across the cut.
        const root = electric ? 392 : 196;
        note(root * 0.83, root, 0.046, 0.95, -0.54, 0, 0.11);
        note(root * 1.45, root * 1.5, 0.037, 1.36, 0.63, 0.079, 0.14);
      }
      // Count crossings instead of using background timers. A pause or
      // large seek never queues up the intervening beats or bubbles.
      if (advancing) {
        const tick = (rate: number, phase = 0) =>
          Math.floor(seconds * rate - phase) > Math.floor(last * rate - phase);
        if (tick(1.2, 0.08)) note(107, 42, blood ? 0.31 : 0.12, 0.29);
        if (tick(1.2, 0.33)) note(89, 49, blood ? 0.195 : 0.071, 0.22);
        if (tick(5))
          drift.pan.setTargetAtTime(
            Math.sin(seconds * 1.37) * 0.48,
            ctx.currentTime,
            0.22,
          );
        if (liquid && tick(2.4)) {
          const offset = Math.sin(23 * Math.floor(seconds * 2.4));
          const pitch = 305 + offset * 125;
          note(pitch, pitch * 1.9, 0.025, 0.143, 0.73 * offset, 0, 0.01);
        }
        if (
          stage.interior === "receptor" &&
          progress >= 0.58 &&
          progress - (seconds - last) / stage.seconds < 0.58
        ) {
          [392, 587, 784].forEach((hz, i) =>
            note(hz * 0.98, hz, 0.073, 1.36, (i - 1) * 0.55, 0.08 * i),
          );
        }
        if (stage.organ === "Brain" && tick(1.6)) {
          const i = Math.floor(seconds * 1.6);
          const hz = [587, 880, 659, 1175, 784][i % 5];
          note(hz * 0.96, hz, 0.025, 0.69, Math.sin(i * 17));
        }
      }
      last = seconds;
      current = stage;
    },
    close() {
      gain(0);
      window.setTimeout(() => void ctx.close(), 110);
    },
  };
}
