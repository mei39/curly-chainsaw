// Audio synthesis using Web Audio API

class SoundEffectsManager {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Synthesize a click sound
  playClick() {
    this.init();
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
    
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.1);
  }

  // Synthesize a snap/lock sound
  playSnap() {
    this.init();
    const now = this.ctx.currentTime;
    
    // Primary chime
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.exponentialRampToValueAtTime(1046.50, now + 0.08); // C6
    
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.15);
    
    // Secondary sparkling chime
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1318.51, now + 0.05); // E6
    
    gain2.gain.setValueAtTime(0, now);
    gain2.gain.setValueAtTime(0.08, now + 0.05);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    
    osc2.connect(gain2);
    gain2.connect(this.ctx.destination);
    
    osc2.start(now + 0.05);
    osc2.stop(now + 0.25);
  }

  // Synthesize a cat "meow" sound
  playMeow() {
    this.init();
    const now = this.ctx.currentTime;
    const duration = 0.45;
    
    // Main vocal cord simulator (triangle wave for soft tone, plus bandpass filter for nasal cat tone)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    
    osc1.type = 'triangle';
    osc2.type = 'sawtooth'; // Sawtooth filtered gives a nice cat nasal quality
    
    // Meow frequency sweep: "m-e-o-w" -> starting low-ish, sweeping up, then sliding down
    // e.g. 400Hz -> 650Hz -> 480Hz
    const startFreq = 440; // A4
    const peakFreq = 620;
    const endFreq = 480;
    
    osc1.frequency.setValueAtTime(startFreq, now);
    osc1.frequency.exponentialRampToValueAtTime(peakFreq, now + duration * 0.25);
    osc1.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    
    // Slightly detuned second oscillator for richness
    osc2.frequency.setValueAtTime(startFreq * 1.01, now);
    osc2.frequency.exponentialRampToValueAtTime(peakFreq * 1.01, now + duration * 0.25);
    osc2.frequency.exponentialRampToValueAtTime(endFreq * 1.01, now + duration);
    
    // Bandpass filter to create "vowel" nasal sound (formants)
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(3.0, now);
    // Vowel sweep: formant frequency moves
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.exponentialRampToValueAtTime(1500, now + duration * 0.3);
    filter.frequency.exponentialRampToValueAtTime(700, now + duration);
    
    // Amplitude envelope
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.12, now + duration * 0.15); // soft attack "m"
    gainNode.gain.exponentialRampToValueAtTime(0.08, now + duration * 0.6); // sustain "e-o"
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration); // release "w"
    
    // Mix and connect
    const mixGain = this.ctx.createGain();
    mixGain.gain.setValueAtTime(0.7, now); // Osc 1 level
    osc1.connect(mixGain);
    
    const mixGain2 = this.ctx.createGain();
    mixGain2.gain.setValueAtTime(0.3, now); // Osc 2 level (quieter sawtooth)
    osc2.connect(mixGain2);
    
    mixGain.connect(filter);
    mixGain2.connect(filter);
    
    filter.connect(gainNode);
    gainNode.connect(this.ctx.destination);
    
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration);
    osc2.stop(now + duration);
  }

  // Synthesize a fanfare clear chord
  playClearFanfare() {
    this.init();
    const now = this.ctx.currentTime;
    
    const playTone = (freq, startTime, duration, type = 'triangle', maxGain = 0.06) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(maxGain, startTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    // Arpeggio / Chords: C4 - E4 - G4 - C5 (C Major)
    const baseTime = now;
    playTone(261.63, baseTime, 1.2, 'triangle', 0.08);       // C4
    playTone(329.63, baseTime + 0.15, 1.05, 'triangle', 0.08);  // E4
    playTone(392.00, baseTime + 0.30, 0.9, 'triangle', 0.08);   // G4
    playTone(523.25, baseTime + 0.45, 1.5, 'sine', 0.1);       // C5
    playTone(659.25, baseTime + 0.45, 1.5, 'sine', 0.06);      // E5
    
    // A secondary sparkling trill at the end
    playTone(1046.50, baseTime + 0.8, 0.8, 'sine', 0.04);      // C6
    playTone(1318.51, baseTime + 0.9, 0.7, 'sine', 0.04);      // E6
  }
}

// Global instance
window.sfx = new SoundEffectsManager();

