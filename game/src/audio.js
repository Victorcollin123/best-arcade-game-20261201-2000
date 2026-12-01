// All sound is synthesised with WebAudio — no audio files, no network.
// One AudioContext, lazily created on the first user gesture (browsers block
// audio before interaction), with a mute toggle persisted in localStorage.
const MUTE_KEY = 'starforge-drift-muted';

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch { muted = false; }

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return true;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.32;
    master.connect(context.destination);
    return true;
  }

  function tone({ freq, freqEnd, type, seconds, volume, delay = 0 }) {
    if (!ensure() || muted) return;
    const t0 = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise({ seconds, volume, lowpass, delay = 0 }) {
    if (!ensure() || muted) return;
    const t0 = context.currentTime + delay;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  return {
    unlock() { ensure(); },
    isMuted() { return muted; },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* storage unavailable */ }
      if (master) master.gain.value = muted ? 0 : 0.32;
      return muted;
    },
    shoot() { tone({ freq: 880, freqEnd: 220, type: 'square', seconds: 0.09, volume: 0.16 }); },
    boom() { noise({ seconds: 0.35, volume: 0.5, lowpass: 900 }); tone({ freq: 120, freqEnd: 30, type: 'sine', seconds: 0.3, volume: 0.4 }); },
    smallPop() { noise({ seconds: 0.16, volume: 0.3, lowpass: 1600 }); },
    shard() { tone({ freq: 1320, freqEnd: 1980, type: 'sine', seconds: 0.08, volume: 0.2 }); },
    nearMiss() { tone({ freq: 1560, freqEnd: 2340, type: 'triangle', seconds: 0.1, volume: 0.22 }); },
    powerup() {
      [523, 659, 784, 1047].forEach((freq, i) => tone({ freq, type: 'triangle', seconds: 0.12, volume: 0.22, delay: i * 0.07 }));
    },
    shieldHit() { tone({ freq: 300, freqEnd: 90, type: 'sawtooth', seconds: 0.22, volume: 0.3 }); noise({ seconds: 0.15, volume: 0.2, lowpass: 2400 }); },
    waveClear() {
      [392, 523, 659].forEach((freq, i) => tone({ freq, type: 'triangle', seconds: 0.16, volume: 0.24, delay: i * 0.09 }));
    },
    bossAlarm() {
      tone({ freq: 220, freqEnd: 220, type: 'sawtooth', seconds: 0.18, volume: 0.25 });
      tone({ freq: 220, freqEnd: 220, type: 'sawtooth', seconds: 0.18, volume: 0.25, delay: 0.24 });
    },
    gameOver() {
      [392, 330, 262, 196].forEach((freq, i) => tone({ freq, type: 'triangle', seconds: 0.28, volume: 0.24, delay: i * 0.16 }));
    },
  };
}
