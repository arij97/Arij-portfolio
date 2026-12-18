// The hero computer's sounds, synthesised in code (no files): a short key clack and a small blip.
// Only ever played after the visitor has turned sound on, and only on their own key press.

let ctx: AudioContext | null = null;

/** A key clack (a filtered noise burst) and a rising blip, as the screen changes */
export function clackAndBlip() {
  const AC = typeof window !== "undefined" ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
  if (!AC) return;
  ctx ??= new AC();
  const c = ctx;
  if (c.state === "suspended") void c.resume();
  const t = c.currentTime;
  // the clack
  const len = Math.floor(c.sampleRate * 0.05);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 4;
  const noise = c.createBufferSource();
  noise.buffer = buf;
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 2400;
  band.Q.value = 1.2;
  const g1 = c.createGain();
  g1.gain.value = 0.3;
  noise.connect(band).connect(g1).connect(c.destination);
  noise.start(t);
  // the blip
  const osc = c.createOscillator();
  const g2 = c.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(880, t + 0.03);
  osc.frequency.exponentialRampToValueAtTime(1320, t + 0.08);
  g2.gain.setValueAtTime(0.0001, t + 0.03);
  g2.gain.exponentialRampToValueAtTime(0.05, t + 0.04);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  osc.connect(g2).connect(c.destination);
  osc.start(t + 0.03);
  osc.stop(t + 0.14);
}
