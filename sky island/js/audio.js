/**
 * SKY ISLAND - Procedural Web Audio Engine
 * Provides background music for Menu & Levels 1-3, character SFX,
 * environment ambience (wind, birds, waterfalls, sparkles, chest), and UI sounds.
 */
(function () {
  const NOTE_FREQ = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, Fs3: 185.00, G3: 196.00, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51
  };

  const TRACKS = {
    menu: {
      tempoMs: 420,
      wave: "sine",
      bassWave: "triangle",
      melody: [
        "E4", "G4", "B4", "D5", "E5", null, "D5", "B4",
        "C5", "G4", "E4", "G4", "A4", null, "B4", null,
        "F4", "A4", "C5", "E5", "D5", null, "C5", "A4",
        "G4", "B4", "D5", null, "E5", null, "B4", null
      ],
      bass: [
        "C3", null, null, null, "G3", null, null, null,
        "A3", null, null, null, "E3", null, null, null,
        "F3", null, null, null, "C3", null, null, null,
        "G3", null, null, null, "G3", null, null, null
      ]
    },
    level1: {
      // Peaceful, magical, relaxing G-major fantasy breeze
      tempoMs: 380,
      wave: "triangle",
      bassWave: "sine",
      melody: [
        "G4", "B4", "D5", null, "G5", "Fs5", "D5", null,
        "E5", "D5", "B4", "G4", "A4", null, null, null,
        "B4", "D5", "G5", null, "Fs5", "E5", "D5", null,
        "C5", "B4", "A4", "Fs4", "G4", null, null, null
      ],
      bass: [
        "G3", null, "D3", null, "G3", null, "D3", null,
        "C3", null, "G3", null, "D3", null, "A3", null,
        "E3", null, "B3", null, "D3", null, "G3", null,
        "C3", null, "D3", null, "G3", null, null, null
      ]
    },
    level2: {
      // Exciting adventure + mysterious Dorian forest pulse
      tempoMs: 260,
      wave: "triangle",
      bassWave: "sawtooth",
      melody: [
        "D4", "F4", "A4", "C5", "D5", null, "C5", "A4",
        "Bb4", "A4", "G4", "F4", "E4", null, "A4", null,
        "D5", "E5", "F5", "D5", "C5", "A4", "G4", "A4",
        "Bb4", "C5", "A4", "G4", "F4", "E4", "D4", null
      ],
      bass: [
        "D3", null, "D3", null, "A3", null, "D3", null,
        "Bb3", null, "G3", null, "A3", null, "E3", null,
        "D3", null, "F3", null, "C3", null, "A3", null,
        "G3", null, "A3", null, "D3", null, null, null
      ]
    },
    level3: {
      // Epic fantasy castle theme with heroic momentum
      tempoMs: 230,
      wave: "sawtooth",
      bassWave: "triangle",
      melody: [
        "E4", "G4", "B4", "E5", "D5", "B4", "E5", null,
        "C5", "D5", "E5", "G5", "Fs5", "E5", "D5", null,
        "E5", "B4", "C5", "D5", "C5", "A4", "B4", "G4",
        "A4", "B4", "C5", "D5", "E5", null, "B4", null
      ],
      bass: [
        "E3", "E3", null, "E3", "B3", null, "E3", null,
        "C3", "C3", null, "G3", "D3", null, "B3", null,
        "C3", null, "G3", null, "A3", null, "E3", null,
        "F3", null, "G3", null, "E3", "B3", "E3", null
      ]
    }
  };

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.ambientGain = null;

      this.musicEnabled = true;
      this.sfxEnabled = true;
      this.volume = 0.75;

      this.currentTrack = null;
      this.musicTimer = null;
      this.musicStep = 0;

      this.ambientActive = false;
      this.ambientLevel = 1;
      this.windGain = null;
      this.waterfallGain = null;
      this.ambientTickTimer = null;
      this.noiseBuffer = null;

      this.cooldowns = new Map();
      this.unlocked = false;

      this._loadPrefs();
    }

    _loadPrefs() {
      try {
        const raw = localStorage.getItem("sky_island_audio_v1");
        if (raw) {
          const prefs = JSON.parse(raw);
          if (typeof prefs.musicEnabled === "boolean") this.musicEnabled = prefs.musicEnabled;
          if (typeof prefs.sfxEnabled === "boolean") this.sfxEnabled = prefs.sfxEnabled;
          if (typeof prefs.volume === "number") this.volume = Math.max(0, Math.min(1, prefs.volume));
        }
      } catch (_) {}
    }

    _savePrefs() {
      try {
        localStorage.setItem("sky_island_audio_v1", JSON.stringify({
          musicEnabled: this.musicEnabled,
          sfxEnabled: this.sfxEnabled,
          volume: this.volume
        }));
      } catch (_) {}
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.ambientGain = this.ctx.createGain();

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.ambientGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this._buildNoiseBuffer();
        this._setupContinuousAmbience();
        this._applyGains();
      }

      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }

      this.unlocked = true;
      if (this.currentTrack && this.musicEnabled && !this.musicTimer) {
        this._startSequencer();
      }
      return true;
    }

    _buildNoiseBuffer() {
      const length = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.08) * 0.32;
      }
      this.noiseBuffer = buf;
    }

    _setupContinuousAmbience() {
      if (!this.ctx || !this.noiseBuffer) return;

      // Gentle Wind Loop
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;

      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 340;
      windFilter.Q.value = 1.4;

      const windLfo = this.ctx.createOscillator();
      windLfo.frequency.value = 0.18;
      const windLfoGain = this.ctx.createGain();
      windLfoGain.gain.value = 140;
      windLfo.connect(windLfoGain);
      windLfoGain.connect(windFilter.frequency);
      windLfo.start();

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      windSrc.connect(windFilter);
      windFilter.connect(this.windGain);
      this.windGain.connect(this.ambientGain);
      windSrc.start();

      // Waterfall Rushing Water Loop
      const wfSrc = this.ctx.createBufferSource();
      wfSrc.buffer = this.noiseBuffer;
      wfSrc.loop = true;

      const wfFilter = this.ctx.createBiquadFilter();
      wfFilter.type = "lowpass";
      wfFilter.frequency.value = 950;

      this.waterfallGain = this.ctx.createGain();
      this.waterfallGain.gain.value = 0;
      wfSrc.connect(wfFilter);
      wfFilter.connect(this.waterfallGain);
      this.waterfallGain.connect(this.ambientGain);
      wfSrc.start();
    }

    _applyGains() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.volume, now, 0.03);
      this.musicGain.gain.setTargetAtTime(this.musicEnabled ? 0.34 : 0, now, 0.05);
      this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.72 : 0, now, 0.03);
      this.ambientGain.gain.setTargetAtTime(this.sfxEnabled && this.ambientActive ? 0.45 : 0, now, 0.08);
    }

    setMusicEnabled(val) {
      this.musicEnabled = !!val;
      this._savePrefs();
      this._applyGains();
      if (this.musicEnabled && this.currentTrack && this.unlocked && !this.musicTimer) {
        this._startSequencer();
      } else if (!this.musicEnabled) {
        this._stopSequencer();
      }
    }

    setSfxEnabled(val) {
      this.sfxEnabled = !!val;
      this._savePrefs();
      this._applyGains();
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, Number(val)));
      this._savePrefs();
      this._applyGains();
    }

    _canPlay(key, cooldownMs) {
      const now = performance.now();
      const last = this.cooldowns.get(key) || 0;
      if (now - last < cooldownMs) return false;
      this.cooldowns.set(key, now);
      return true;
    }

    _tone(freq, {
      duration = 0.2,
      type = "sine",
      gain = 0.2,
      slideTo = null,
      delay = 0,
      target = "sfx",
      filterFreq = null
    } = {}) {
      if (!this.ctx || !this.unlocked) return;
      if (target === "sfx" && !this.sfxEnabled) return;
      if (target === "music" && !this.musicEnabled) return;

      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + duration);
      }

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(gain, t + Math.min(0.02, duration * 0.25));
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      let outNode = osc;
      if (filterFreq) {
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = filterFreq;
        osc.connect(filter);
        outNode = filter;
      }

      outNode.connect(env);
      const bus = target === "music" ? this.musicGain : (target === "ambient" ? this.ambientGain : this.sfxGain);
      env.connect(bus);

      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    // --- Background Music ---
    playMusic(trackName) {
      if (this.currentTrack === trackName && this.musicTimer) return;
      this.currentTrack = trackName;
      this.musicStep = 0;
      this._stopSequencer();
      if (this.unlocked && this.musicEnabled && TRACKS[trackName]) {
        this._startSequencer();
      }
    }

    stopMusic() {
      this.currentTrack = null;
      this._stopSequencer();
    }

    _stopSequencer() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    _startSequencer() {
      this._stopSequencer();
      const track = TRACKS[this.currentTrack];
      if (!track) return;

      const stepFn = () => {
        if (!this.ctx || !this.unlocked || !this.musicEnabled) return;
        const idx = this.musicStep % track.melody.length;
        const mNote = track.melody[idx];
        const bNote = track.bass[idx];

        if (mNote && NOTE_FREQ[mNote]) {
          this._tone(NOTE_FREQ[mNote], {
            duration: (track.tempoMs / 1000) * 1.35,
            type: track.wave,
            gain: this.currentTrack === "level3" ? 0.14 : 0.18,
            target: "music",
            filterFreq: this.currentTrack === "level3" ? 1900 : 2400
          });
        }
        if (bNote && NOTE_FREQ[bNote]) {
          this._tone(NOTE_FREQ[bNote], {
            duration: (track.tempoMs / 1000) * 1.9,
            type: track.bassWave,
            gain: track.bassWave === "sawtooth" ? 0.08 : 0.14,
            target: "music",
            filterFreq: 680
          });
        }
        this.musicStep++;
      };

      stepFn();
      this.musicTimer = setInterval(stepFn, track.tempoMs);
    }

    // --- Environment Ambience ---
    startAmbience(levelNumber) {
      this.ambientActive = true;
      this.ambientLevel = levelNumber;
      this._applyGains();

      if (this.windGain && this.ctx) {
        this.windGain.gain.setTargetAtTime(levelNumber === 3 ? 0.22 : 0.15, this.ctx.currentTime, 0.2);
      }

      if (this.ambientTickTimer) clearInterval(this.ambientTickTimer);
      this.ambientTickTimer = setInterval(() => {
        if (!this.ambientActive || !this.sfxEnabled || !this.unlocked) return;
        // Birds chirping in Level 1 & Level 2
        if ((this.ambientLevel === 1 || this.ambientLevel === 2) && Math.random() < 0.45) {
          this.playBirdChirp();
        }
        // Magical sparkles in all levels, especially castle & near crystals
        if (Math.random() < (this.ambientLevel === 3 ? 0.5 : 0.3)) {
          this.playAmbientSparkle();
        }
      }, 2400);
    }

    stopAmbience() {
      this.ambientActive = false;
      if (this.ambientTickTimer) {
        clearInterval(this.ambientTickTimer);
        this.ambientTickTimer = null;
      }
      if (this.windGain && this.ctx) {
        this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
      }
      if (this.waterfallGain && this.ctx) {
        this.waterfallGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
      }
      this._applyGains();
    }

    setWaterfallProximity(intensity01) {
      if (!this.waterfallGain || !this.ctx) return;
      const val = this.ambientActive && this.sfxEnabled ? Math.max(0, Math.min(1, intensity01)) * 0.28 : 0;
      this.waterfallGain.gain.setTargetAtTime(val, this.ctx.currentTime, 0.08);
    }

    playBirdChirp() {
      if (!this._canPlay("bird", 1400) || !this.sfxEnabled || !this.unlocked) return;
      const base = 1750 + Math.random() * 550;
      this._tone(base, { duration: 0.08, type: "sine", gain: 0.07, slideTo: base * 1.32, target: "ambient" });
      this._tone(base * 1.15, { duration: 0.1, type: "sine", gain: 0.06, slideTo: base * 0.92, delay: 0.1, target: "ambient" });
    }

    playAmbientSparkle() {
      if (!this._canPlay("sparkle", 1200) || !this.sfxEnabled || !this.unlocked) return;
      const notes = [1046.5, 1174.66, 1318.51, 1567.98, 1760];
      const f = notes[Math.floor(Math.random() * notes.length)];
      this._tone(f, { duration: 0.25, type: "sine", gain: 0.045, target: "ambient" });
      this._tone(f * 1.5, { duration: 0.22, type: "triangle", gain: 0.03, delay: 0.07, target: "ambient" });
    }

    // --- Character SFX ---
    playJump() {
      if (!this._canPlay("jump", 75)) return;
      this._tone(270, { duration: 0.15, type: "sine", gain: 0.24, slideTo: 540 });
    }

    playDoubleJump() {
      if (!this._canPlay("djump", 75)) return;
      this._tone(440, { duration: 0.14, type: "triangle", gain: 0.24, slideTo: 880 });
      this._tone(660, { duration: 0.16, type: "sine", gain: 0.16, slideTo: 1180, delay: 0.04 });
    }

    playLand(speed = 300) {
      if (!this._canPlay("land", 110)) return;
      const strength = Math.min(1, Math.max(0.25, speed / 650));
      this._tone(135, { duration: 0.09, type: "triangle", gain: 0.18 * strength, slideTo: 65 });
    }

    playStep() {
      if (!this._canPlay("step", 230)) return;
      this._tone(155 + Math.random() * 25, { duration: 0.045, type: "sine", gain: 0.06, slideTo: 95 });
    }

    playCrystal() {
      if (!this._canPlay("crystal", 55)) return;
      this._tone(784, { duration: 0.14, type: "sine", gain: 0.24 });
      this._tone(1046.5, { duration: 0.18, type: "triangle", gain: 0.22, delay: 0.05 });
      this._tone(1568, { duration: 0.24, type: "sine", gain: 0.18, delay: 0.1 });
    }

    playCoin() {
      if (!this._canPlay("coin", 55)) return;
      this._tone(987.77, { duration: 0.08, type: "square", gain: 0.09, filterFreq: 2400 });
      this._tone(1318.51, { duration: 0.18, type: "triangle", gain: 0.2, delay: 0.055 });
    }

    playDamage() {
      if (!this._canPlay("damage", 250)) return;
      this._tone(260, { duration: 0.18, type: "sawtooth", gain: 0.2, slideTo: 110, filterFreq: 950 });
      this._tone(175, { duration: 0.22, type: "triangle", gain: 0.22, slideTo: 75, delay: 0.08 });
    }

    playChestOpen() {
      if (!this._canPlay("chest", 350)) return;
      // Creak + magical shimmer chord
      this._tone(180, { duration: 0.16, type: "sawtooth", gain: 0.12, slideTo: 230, filterFreq: 650 });
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        this._tone(f, { duration: 0.35, type: "triangle", gain: 0.17, delay: 0.12 + i * 0.06 });
      });
    }

    playLevelComplete() {
      if (!this._canPlay("lvlcomplete", 500)) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._tone(f, { duration: 0.26, type: "triangle", gain: 0.22, delay: i * 0.09 });
      });
    }

    // --- UI & State SFX ---
    playClick() {
      if (!this._canPlay("click", 45)) return;
      this._tone(620, { duration: 0.055, type: "sine", gain: 0.14, slideTo: 780 });
    }

    playStartGame() {
      if (!this._canPlay("start", 250)) return;
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        this._tone(f, { duration: 0.22, type: "triangle", gain: 0.18, delay: i * 0.055 });
      });
    }

    playPause() {
      if (!this._canPlay("pause", 150)) return;
      this._tone(523.25, { duration: 0.1, type: "sine", gain: 0.16 });
      this._tone(392.00, { duration: 0.14, type: "sine", gain: 0.16, delay: 0.08 });
    }

    playResume() {
      if (!this._canPlay("resume", 150)) return;
      this._tone(392.00, { duration: 0.1, type: "sine", gain: 0.16 });
      this._tone(523.25, { duration: 0.14, type: "sine", gain: 0.16, delay: 0.08 });
    }

    playGameOver() {
      if (!this._canPlay("gameover", 500)) return;
      [392.00, 349.23, 329.63, 261.63].forEach((f, i) => {
        this._tone(f, { duration: 0.3, type: "triangle", gain: 0.2, delay: i * 0.14 });
      });
    }

    playVictory() {
      if (!this._canPlay("victory", 800)) return;
      const fanfare = [
        { f: 523.25, d: 0.14, t: 0 },
        { f: 659.25, d: 0.14, t: 0.11 },
        { f: 783.99, d: 0.14, t: 0.22 },
        { f: 1046.5, d: 0.42, t: 0.33 },
        { f: 783.99, d: 0.15, t: 0.56 },
        { f: 1046.5, d: 0.55, t: 0.7 }
      ];
      fanfare.forEach((n) => {
        this._tone(n.f, { duration: n.d, type: "triangle", gain: 0.22, delay: n.t });
        this._tone(n.f * 0.5, { duration: n.d, type: "sine", gain: 0.15, delay: n.t });
      });
    }
  }

  window.SkyAudio = new SoundEngine();
})();
