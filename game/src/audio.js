// Kebun Hujan & Lebah — audio: tiny WebAudio blips, no sound files.
// One clear job: short synthesized sounds for plant / water / coin / click.

export function makeSound(world) {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'sine', gain = 0.08) {
    if (world.muted) return;
    const audio = ensure();
    if (!audio) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  }
  return {
    blip(kind) {
      if (kind === 'plant') { tone(520, 0.12, 'triangle'); setTimeout(() => tone(660, 0.1, 'triangle'), 60); }
      else if (kind === 'water') { tone(300, 0.18, 'sine'); setTimeout(() => tone(240, 0.15, 'sine'), 90); }
      else if (kind === 'coin') { tone(880, 0.1, 'square', 0.05); setTimeout(() => tone(1320, 0.14, 'square', 0.05), 70); }
      else if (kind === 'ok') { tone(440, 0.08, 'triangle'); }
      else if (kind === 'bad') { tone(160, 0.15, 'sawtooth', 0.05); }
      else { tone(600, 0.06, 'triangle'); }
    },
  };
}
