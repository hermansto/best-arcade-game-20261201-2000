// Comet Courier — tiny synthesised sound effects. Everything is WebAudio
// oscillators and filtered noise: no audio files, no network, nothing to load.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
  }

  // Browsers only let audio start after a gesture, so the context is built
  // lazily on the first key press or click and resumed on every call.
  ensure() {
    if (this.context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') void this.context.resume();
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freqFrom, freqTo, seconds, type, volume) {
    if (this.muted || !this.ensure()) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  noise(seconds, volume, lowpass) {
    if (this.muted || !this.ensure()) return;
    const now = this.context.currentTime;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  pickup(combo) {
    const step = 520 + combo * 70;
    this.tone(step, step * 1.5, 0.12, 'sine', 0.5);
    this.tone(step * 2, step * 2.4, 0.1, 'triangle', 0.25);
  }

  nearMiss() {
    this.tone(1400, 1900, 0.08, 'square', 0.14);
  }

  hit() {
    this.noise(0.35, 0.7, 900);
    this.tone(160, 40, 0.35, 'sawtooth', 0.5);
  }

  waveClear() {
    this.tone(523, 523, 0.1, 'triangle', 0.35);
    setTimeout(() => this.tone(659, 659, 0.1, 'triangle', 0.35), 90);
    setTimeout(() => this.tone(784, 784, 0.18, 'triangle', 0.4), 180);
  }

  gameOver() {
    this.tone(392, 392, 0.16, 'triangle', 0.4);
    setTimeout(() => this.tone(311, 311, 0.16, 'triangle', 0.4), 160);
    setTimeout(() => this.tone(233, 130, 0.5, 'triangle', 0.45), 320);
  }

  launch() {
    this.tone(220, 880, 0.25, 'sawtooth', 0.18);
  }
}
