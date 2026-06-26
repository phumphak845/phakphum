class AudioManager {
  private ctx: AudioContext | null = null;
  private bgmOscs: OscillatorNode[] = [];
  private bgmGain: GainNode | null = null;
  private bgmInterval: any = null;
  private isBgmPlaying: boolean = false;
  private sfxVolume: number = 0.5;
  private bgmVolume: number = 0.3;

  constructor() {
    // Lazy initialize when user interacts
  }

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setVolumes(sfx: number, bgm: number) {
    this.sfxVolume = sfx;
    this.bgmVolume = bgm;
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setValueAtTime(this.bgmVolume * 0.1, this.ctx.currentTime);
    }
  }

  playClick() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, this.ctx.currentTime + 0.1);
    
    gain.gain.setValueAtTime(this.sfxVolume * 0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  playJump() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(450, this.ctx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(this.sfxVolume * 0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  playCollect() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, this.ctx.currentTime); // C5
    osc.frequency.setValueAtTime(659.25, this.ctx.currentTime + 0.08); // E5
    
    gain.gain.setValueAtTime(this.sfxVolume * 0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.2);
  }

  playHit() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(40, this.ctx.currentTime + 0.35);
    
    gain.gain.setValueAtTime(this.sfxVolume * 0.5, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.35);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.35);
  }

  playDash() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.12);
    
    gain.gain.setValueAtTime(this.sfxVolume * 0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.12);
  }

  playLevelUp() {
    this.init();
    if (!this.ctx) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(261.63, this.ctx.currentTime); // C4
    osc1.frequency.setValueAtTime(329.63, this.ctx.currentTime + 0.1); // E4
    osc1.frequency.setValueAtTime(392.00, this.ctx.currentTime + 0.2); // G4
    osc1.frequency.setValueAtTime(523.25, this.ctx.currentTime + 0.3); // C5
    
    gain.gain.setValueAtTime(this.sfxVolume * 0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.55);
    
    osc1.connect(gain);
    gain.connect(this.ctx.destination);
    osc1.start();
    osc1.stop(this.ctx.currentTime + 0.55);
  }

  startBgm() {
    this.init();
    if (!this.ctx || this.isBgmPlaying) return;
    this.isBgmPlaying = true;
    
    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.setValueAtTime(this.bgmVolume * 0.1, this.ctx.currentTime);
    this.bgmGain.connect(this.ctx.destination);

    // Retro-like pentatonic background sequence
    const notes = [
      196.00, 220.00, 246.94, 293.66, 329.63, // G3, A3, B3, D4, E4
      392.00, 440.00, 493.88, 587.33, 659.25  // G4, A4, B4, D5, E5
    ];
    
    // Play sequence on loops
    let step = 0;
    const tempo = 135; // BPM
    const stepDuration = 60 / tempo / 2; // Eighth note

    const playStep = () => {
      if (!this.isBgmPlaying || !this.ctx || !this.bgmGain) return;
      
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      
      // Determine note based on step
      let noteFreq = notes[2]; // fallback
      
      // Fun retro bassline/melody combo
      if (step % 8 === 0) {
        noteFreq = notes[0]; // Bass beat G3
      } else if (step % 8 === 4) {
        noteFreq = notes[1]; // Bass beat A3
      } else if (step % 4 === 2) {
        noteFreq = notes[Math.floor(Math.random() * 4) + 4]; // Random melody notes
      } else if (step % 16 === 11) {
        noteFreq = notes[Math.floor(Math.random() * 3) + 7]; // High splash
      } else {
        // Skip some steps for rhythm
        step = (step + 1) % 32;
        this.bgmInterval = setTimeout(playStep, stepDuration * 1000);
        return;
      }
      
      osc.type = step % 8 === 0 || step % 8 === 4 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(noteFreq, this.ctx.currentTime);
      
      const noteLength = step % 8 === 0 || step % 8 === 4 ? stepDuration * 1.8 : stepDuration * 0.9;
      oscGain.gain.setValueAtTime(this.bgmVolume * 0.15, this.ctx.currentTime);
      oscGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + noteLength);
      
      osc.connect(oscGain);
      oscGain.connect(this.bgmGain);
      
      osc.start();
      osc.stop(this.ctx.currentTime + noteLength);
      
      step = (step + 1) % 32;
      this.bgmInterval = setTimeout(playStep, stepDuration * 1000);
    };

    playStep();
  }

  stopBgm() {
    this.isBgmPlaying = false;
    if (this.bgmInterval) {
      clearTimeout(this.bgmInterval);
      this.bgmInterval = null;
    }
    if (this.bgmGain) {
      try {
        this.bgmGain.disconnect();
      } catch (e) {}
      this.bgmGain = null;
    }
  }
}

export const audioManager = new AudioManager();
