/**
 * SKY ISLAND - Main Game Controller
 * Physics, collision detection, tutorial tracking, level progression,
 * audio integration, and UI state management.
 */
(function () {
  const STORAGE_KEY = "sky_island_progress_v1";

  const TUTORIAL_STEPS = [
    {
      tag: "STEP 1 OF 5 • MOVEMENT",
      title: "Move Left & Right",
      desc: "Press <kbd>←</kbd> Left Arrow or <kbd>→</kbd> Right Arrow to walk across the island."
    },
    {
      tag: "STEP 2 OF 5 • JUMPING",
      title: "Jump Across Gaps",
      desc: "Press <kbd>Spacebar</kbd> to jump onto the next floating grass island."
    },
    {
      tag: "STEP 3 OF 5 • DOUBLE JUMP",
      title: "Soar With Double Jump!",
      desc: "Press <kbd>Spacebar</kbd> once to jump, then press <kbd>Spacebar</kbd> again in mid-air to reach the high island!"
    },
    {
      tag: "STEP 4 OF 5 • CRYSTALS & HAZARDS",
      title: "Collect Crystals & Avoid Obstacles",
      desc: "Grab glowing blue crystals and jump cleanly over sharp spikes and sky-slimes!"
    },
    {
      tag: "STEP 5 OF 5 • FINISH",
      title: "Reach the Sky Portal!",
      desc: "Hop across the final island and enter the glowing portal to unlock Level 2!"
    }
  ];

  const PHYSICS = {
    gravity: 1350,
    moveSpeed: 290,
    accelGround: 2400,
    accelAir: 1650,
    jumpVel: -540,
    doubleJumpVel: -490,
    maxFall: 820,
    coyoteMax: 0.11,
    jumpBufferMax: 0.12
  };

  class SkyIslandGame {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.renderer = new window.SkyRenderer(this.canvas);
      this.audio = window.SkyAudio;

      this.state = "menu"; // menu | welcome | playing | paused | complete | gameover | victory_anim | victory
      this.audioReturnState = null;

      this.progress = this._loadProgress();
      this.selectedLevel = Math.min(3, this.progress.unlockedLevel);

      this.level = window.SkyLevels.getLevel(1);
      this.player = null;
      this.camera = { x: 0, y: 0 };
      this.particles = [];
      this.time = 0;

      this.keys = { left: false, right: false };
      this.tutorialStep = 0;
      this.tutorialMovedLeft = false;
      this.tutorialMovedRight = false;

      this.crystalsCollected = 0;
      this.totalLevelCrystals = 0;
      this.coinsCollected = 0;
      this.victoryTimer = 0;
      this.toastTimer = null;

      this._bindUI();
      this._bindInput();
      this.renderer.resize();
      window.addEventListener("resize", () => this.renderer.resize());

      this._refreshMenuCards();
      this._syncAudioUI();

      this.lastFrame = performance.now();
      requestAnimationFrame((ts) => this._loop(ts));
    }

    _loadProgress() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            unlockedLevel: Math.max(1, Math.min(3, Number(parsed.unlockedLevel) || 1)),
            bestCrystals: parsed.bestCrystals || {},
            totalCoins: Number(parsed.totalCoins) || 0
          };
        }
      } catch (_) {}
      return { unlockedLevel: 1, bestCrystals: {}, totalCoins: 0 };
    }

    _saveProgress() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
      } catch (_) {}
    }

    _bindInput() {
      const unlockAudioOnce = () => {
        const firstUnlock = !this.audio.unlocked;
        this.audio.unlock();
        if (firstUnlock && this.state === "menu") {
          this.audio.playMusic("menu");
        }
      };

      window.addEventListener("pointerdown", unlockAudioOnce, { passive: true });

      window.addEventListener("keydown", (e) => {
        unlockAudioOnce();

        if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(e.code)) {
          e.preventDefault();
        }

        if (e.code === "ArrowLeft" || e.code === "KeyA") {
          this.keys.left = true;
          if (this.state === "playing" && this.level.id === 1) this.tutorialMovedLeft = true;
        }
        if (e.code === "ArrowRight" || e.code === "KeyD") {
          this.keys.right = true;
          if (this.state === "playing" && this.level.id === 1) this.tutorialMovedRight = true;
        }
        if (e.code === "Space" || e.code === "ArrowUp") {
          if (this.state === "playing" && !e.repeat) {
            this.player.jumpBuffer = PHYSICS.jumpBufferMax;
          }
        }
        if ((e.code === "Escape" || e.code === "KeyP") && !e.repeat) {
          if (this.state === "playing") this.pauseGame();
          else if (this.state === "paused") this.resumeGame();
        }
        if (e.code === "KeyR" && !e.repeat) {
          if (this.state === "playing" || this.state === "paused") {
            this.audio.playClick();
            this.startLevel(this.level.id, false);
          }
        }
      });

      window.addEventListener("keyup", (e) => {
        if (e.code === "ArrowLeft" || e.code === "KeyA") this.keys.left = false;
        if (e.code === "ArrowRight" || e.code === "KeyD") this.keys.right = false;
      });
    }

    _bindUI() {
      const byId = (id) => document.getElementById(id);

      // Level select cards
      document.querySelectorAll(".level-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          const lvl = Number(btn.dataset.level);
          if (lvl > this.progress.unlockedLevel) return;
          this.audio.unlock();
          this.audio.playClick();
          this.selectedLevel = lvl;
          this._refreshMenuCards();
        });
      });

      byId("btn-start-game").addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playStartGame();
        this.startLevel(this.selectedLevel, this.selectedLevel === 1);
      });

      byId("btn-begin-tutorial").addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playStartGame();
        byId("welcome-overlay").classList.add("hidden");
        this.state = "playing";
        this.audio.startAmbience(1);
        this._updateTutorialBanner();
      });

      // HUD Buttons
      byId("btn-hud-music").addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playClick();
        this.audio.setMusicEnabled(!this.audio.musicEnabled);
        this._syncAudioUI();
      });

      byId("btn-hud-sfx").addEventListener("click", () => {
        this.audio.unlock();
        this.audio.setSfxEnabled(!this.audio.sfxEnabled);
        if (this.audio.sfxEnabled) this.audio.playClick();
        this._syncAudioUI();
      });

      byId("btn-hud-audio").addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playClick();
        this._openAudioModal();
      });

      byId("btn-open-audio-menu").addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playClick();
        this._openAudioModal();
      });

      byId("btn-audio-from-pause").addEventListener("click", () => {
        this.audio.playClick();
        this._openAudioModal();
      });

      byId("btn-close-audio").addEventListener("click", () => {
        this.audio.playClick();
        byId("audio-overlay").classList.add("hidden");
        if (this.audioReturnState === "menu") {
          byId("menu-overlay").classList.remove("hidden");
        } else if (this.audioReturnState === "paused") {
          byId("pause-overlay").classList.remove("hidden");
        }
      });

      byId("btn-toggle-music").addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playClick();
        this.audio.setMusicEnabled(!this.audio.musicEnabled);
        this._syncAudioUI();
      });

      byId("btn-toggle-sfx").addEventListener("click", () => {
        this.audio.unlock();
        this.audio.setSfxEnabled(!this.audio.sfxEnabled);
        if (this.audio.sfxEnabled) this.audio.playClick();
        this._syncAudioUI();
      });

      byId("volume-slider").addEventListener("input", (e) => {
        this.audio.unlock();
        this.audio.setVolume(Number(e.target.value) / 100);
        this._syncAudioUI();
      });

      byId("btn-hud-pause").addEventListener("click", () => {
        if (this.state === "playing") this.pauseGame();
      });

      byId("btn-hud-restart").addEventListener("click", () => {
        this.audio.playClick();
        this.startLevel(this.level.id, false);
      });

      byId("btn-resume-game").addEventListener("click", () => this.resumeGame());

      byId("btn-restart-from-pause").addEventListener("click", () => {
        this.audio.playClick();
        this.startLevel(this.level.id, false);
      });

      byId("btn-menu-from-pause").addEventListener("click", () => {
        this.audio.playClick();
        this.goToMainMenu();
      });

      byId("btn-next-level").addEventListener("click", () => {
        this.audio.playStartGame();
        const next = Math.min(3, this.level.id + 1);
        this.startLevel(next, false);
      });

      byId("btn-replay-level").addEventListener("click", () => {
        this.audio.playClick();
        this.startLevel(this.level.id, false);
      });

      byId("btn-menu-from-complete").addEventListener("click", () => {
        this.audio.playClick();
        this.goToMainMenu();
      });

      byId("btn-retry-level").addEventListener("click", () => {
        this.audio.playStartGame();
        this.startLevel(this.level.id, false);
      });

      byId("btn-menu-from-gameover").addEventListener("click", () => {
        this.audio.playClick();
        this.goToMainMenu();
      });

      byId("btn-play-again").addEventListener("click", () => {
        this.audio.playStartGame();
        this.selectedLevel = 1;
        this.startLevel(1, false);
      });

      byId("btn-menu-from-victory").addEventListener("click", () => {
        this.audio.playClick();
        this.goToMainMenu();
      });
    }

    _openAudioModal() {
      const menuEl = document.getElementById("menu-overlay");
      const pauseEl = document.getElementById("pause-overlay");

      if (!menuEl.classList.contains("hidden")) {
        this.audioReturnState = "menu";
        menuEl.classList.add("hidden");
      } else if (!pauseEl.classList.contains("hidden")) {
        this.audioReturnState = "paused";
        pauseEl.classList.add("hidden");
      } else {
        this.audioReturnState = this.state;
        if (this.state === "playing") {
          this.state = "paused";
          this.audio.stopAmbience();
          this.audioReturnState = "paused";
        }
      }
      document.getElementById("audio-overlay").classList.remove("hidden");
    }

    _syncAudioUI() {
      const mBtn = document.getElementById("btn-hud-music");
      const sBtn = document.getElementById("btn-hud-sfx");
      const mToggle = document.getElementById("btn-toggle-music");
      const sToggle = document.getElementById("btn-toggle-sfx");
      const volSlider = document.getElementById("volume-slider");
      const volLabel = document.getElementById("volume-label");

      mBtn.textContent = this.audio.musicEnabled ? "🎵 ON" : "🎵 OFF";
      mBtn.classList.toggle("muted", !this.audio.musicEnabled);

      sBtn.textContent = this.audio.sfxEnabled ? "🔊 ON" : "🔇 OFF";
      sBtn.classList.toggle("muted", !this.audio.sfxEnabled);

      mToggle.textContent = this.audio.musicEnabled ? "ON" : "OFF";
      mToggle.classList.toggle("active", this.audio.musicEnabled);

      sToggle.textContent = this.audio.sfxEnabled ? "ON" : "OFF";
      sToggle.classList.toggle("active", this.audio.sfxEnabled);

      const pct = Math.round(this.audio.volume * 100);
      volSlider.value = pct;
      volLabel.textContent = `${pct}%`;
    }

    _refreshMenuCards() {
      for (let lvl = 1; lvl <= 3; lvl++) {
        const card = document.querySelector(`.level-card[data-level="${lvl}"]`);
        const status = document.getElementById(`status-lvl-${lvl}`);
        const unlocked = lvl <= this.progress.unlockedLevel;

        card.classList.toggle("locked", !unlocked);
        card.classList.toggle("selected", lvl === this.selectedLevel);
        card.disabled = !unlocked;
        status.textContent = unlocked ? (lvl < this.progress.unlockedLevel ? "Completed ★" : "Unlocked") : "Locked 🔒";
      }
    }

    _hideAllModals() {
      [
        "menu-overlay",
        "welcome-overlay",
        "pause-overlay",
        "audio-overlay",
        "complete-overlay",
        "gameover-overlay",
        "victory-overlay"
      ].forEach((id) => document.getElementById(id).classList.add("hidden"));
    }

    goToMainMenu() {
      this.audio.stopAmbience();
      this.audio.playMusic("menu");
      this.state = "menu";
      this._hideAllModals();
      document.getElementById("hud-bar").classList.add("hidden");
      document.getElementById("tutorial-banner").classList.add("hidden");
      document.getElementById("controls-bar").classList.add("hidden");
      document.getElementById("menu-overlay").classList.remove("hidden");
      this._refreshMenuCards();
      this.level = window.SkyLevels.getLevel(1);
      this.player = this._createPlayer(this.level.spawn);
    }

    startLevel(levelNum, showWelcome = false) {
      this._hideAllModals();
      this.level = window.SkyLevels.getLevel(levelNum);

      // Initialize moving platform base coordinates
      for (const p of this.level.platforms) {
        p.baseX = p.x;
        p.baseY = p.y;
        p.dx = 0;
        p.dy = 0;
      }
      for (const e of this.level.enemies) {
        e.dir = 1;
      }
      for (const c of this.level.crystals) c.collected = false;
      for (const c of this.level.coins) c.collected = false;

      this.player = this._createPlayer(this.level.spawn);
      this.particles = [];
      this.crystalsCollected = 0;
      this.coinsCollected = 0;
      this.totalLevelCrystals = this.level.crystals.length + this.level.chests.reduce((acc, ch) => acc + ch.bonusCrystals, 0);

      this.tutorialStep = 0;
      this.tutorialMovedLeft = false;
      this.tutorialMovedRight = false;
      this.keys.left = false;
      this.keys.right = false;

      document.getElementById("hud-bar").classList.remove("hidden");
      document.getElementById("controls-bar").classList.remove("hidden");
      document.getElementById("hud-level-badge").textContent = this.level.name;

      this._updateHUD();
      this.audio.playMusic(this.level.musicTrack);

      if (showWelcome && levelNum === 1) {
        this.state = "welcome";
        this.audio.stopAmbience();
        document.getElementById("welcome-overlay").classList.remove("hidden");
        document.getElementById("tutorial-banner").classList.add("hidden");
      } else {
        this.state = "playing";
        this.audio.startAmbience(levelNum);
        this._updateTutorialBanner();
      }
      this._updateCamera(true);
    }

    _createPlayer(spawn) {
      return {
        x: spawn.x,
        y: spawn.y,
        w: 32,
        h: 44,
        vx: 0,
        vy: 0,
        facing: 1,
        onGround: false,
        standingPlatform: null,
        coyoteTimer: 0,
        jumpBuffer: 0,
        jumpsRemaining: 2,
        spinTimer: 0,
        invulnTimer: 0,
        lives: 3,
        maxLives: 3,
        checkpoint: { x: spawn.x, y: spawn.y },
        stepCooldown: 0
      };
    }

    pauseGame() {
      if (this.state !== "playing") return;
      this.state = "paused";
      this.audio.playPause();
      this.audio.stopAmbience();
      document.getElementById("pause-overlay").classList.remove("hidden");
    }

    resumeGame() {
      if (this.state !== "paused") return;
      this.state = "playing";
      this.audio.playResume();
      this.audio.startAmbience(this.level.id);
      document.getElementById("pause-overlay").classList.add("hidden");
    }

    _updateHUD() {
      const heartsEl = document.getElementById("hud-hearts");
      let html = "";
      for (let i = 0; i < this.player.maxLives; i++) {
        html += `<span class="${i < this.player.lives ? "heart-on" : "heart-off"}">♥</span>`;
      }
      heartsEl.innerHTML = html;
      document.getElementById("hud-crystals").textContent = `${this.crystalsCollected} / ${this.totalLevelCrystals}`;
      document.getElementById("hud-coins").textContent = `${this.coinsCollected}`;
    }

    _updateTutorialBanner() {
      const banner = document.getElementById("tutorial-banner");
      if (this.level.id !== 1 || this.state !== "playing") {
        banner.classList.add("hidden");
        return;
      }
      banner.classList.remove("hidden");
      const info = TUTORIAL_STEPS[this.tutorialStep] || TUTORIAL_STEPS[0];
      document.getElementById("tutorial-step-tag").textContent = info.tag;
      document.getElementById("tutorial-title").textContent = info.title;
      document.getElementById("tutorial-desc").innerHTML = info.desc;

      const dotsEl = document.getElementById("tutorial-dots");
      dotsEl.innerHTML = TUTORIAL_STEPS.map((_, idx) => {
        const cls = idx < this.tutorialStep ? "t-dot done" : (idx === this.tutorialStep ? "t-dot active" : "t-dot");
        return `<span class="${cls}"></span>`;
      }).join("");
    }

    _showToast(msg) {
      const el = document.getElementById("toast-banner");
      el.textContent = msg;
      el.classList.remove("hidden");
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => el.classList.add("hidden"), 2500);
    }

    _loop(timestamp) {
      const dt = Math.min(0.033, Math.max(0.001, (timestamp - this.lastFrame) / 1000));
      this.lastFrame = timestamp;
      this.time += dt;

      if (this.state === "playing") {
        this._updatePlaying(dt);
      } else if (this.state === "victory_anim") {
        this._updateVictoryAnim(dt);
      } else {
        this._updateParticles(dt);
      }

      if (!this.player) {
        this.player = this._createPlayer(this.level.spawn);
      }

      this.renderer.render({
        level: this.level,
        player: this.player,
        camera: this.camera,
        time: this.time,
        particles: this.particles,
        tutorialStep: this.tutorialStep,
        victoryAnim: this.state === "victory_anim" || this.state === "victory"
      });

      requestAnimationFrame((ts) => this._loop(ts));
    }

    _updatePlaying(dt) {
      // 1. Update moving platforms and compute per-frame deltas
      for (const plat of this.level.platforms) {
        const oldX = plat.x;
        const oldY = plat.y;
        if (plat.moveX || plat.moveY) {
          const t = (Math.sin(this.time * plat.speed) + 1) * 0.5; // 0..1 smooth oscillation
          plat.x = plat.baseX + (plat.moveX || 0) * t;
          plat.y = plat.baseY + (plat.moveY || 0) * t;
        }
        plat.dx = plat.x - oldX;
        plat.dy = plat.y - oldY;
      }

      // 2. Carry player with standing moving platform
      const p = this.player;
      if (p.onGround && p.standingPlatform) {
        p.x += p.standingPlatform.dx;
        p.y += p.standingPlatform.dy;
      }

      // 3. Horizontal movement
      const inputDir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      const targetVx = inputDir * PHYSICS.moveSpeed;
      const accel = p.onGround ? PHYSICS.accelGround : PHYSICS.accelAir;
      if (p.vx < targetVx) p.vx = Math.min(targetVx, p.vx + accel * dt);
      else if (p.vx > targetVx) p.vx = Math.max(targetVx, p.vx - accel * dt);

      if (inputDir !== 0) p.facing = inputDir;

      // Walking sound cadence
      if (p.onGround && Math.abs(p.vx) > 90) {
        p.stepCooldown -= dt;
        if (p.stepCooldown <= 0) {
          this.audio.playStep();
          p.stepCooldown = 0.25;
        }
      }

      // 4. Timers & Jump / Double Jump
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.spinTimer > 0) p.spinTimer = Math.max(0, p.spinTimer - dt);
      if (p.jumpBuffer > 0) p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      if (p.onGround) {
        p.coyoteTimer = PHYSICS.coyoteMax;
        p.jumpsRemaining = 2;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      if (p.jumpBuffer > 0) {
        if (p.coyoteTimer > 0) {
          // Primary Jump
          p.vy = PHYSICS.jumpVel;
          p.onGround = false;
          p.standingPlatform = null;
          p.coyoteTimer = 0;
          p.jumpsRemaining = 1;
          p.jumpBuffer = 0;
          this.audio.playJump();
          this._spawnBurst(p.x + p.w / 2, p.y + p.h, 7, "#ffffff", 75);
        } else if (p.jumpsRemaining > 0) {
          // Double Jump!
          p.vy = PHYSICS.doubleJumpVel;
          p.jumpsRemaining = 0;
          p.jumpBuffer = 0;
          p.spinTimer = 0.32;
          this.audio.playDoubleJump();
          this._spawnBurst(p.x + p.w / 2, p.y + p.h - 6, 14, "#5ce1e6", 130);
        }
      }

      // 5. Gravity & Position Integration + AABB Collision
      p.vy = Math.min(PHYSICS.maxFall, p.vy + PHYSICS.gravity * dt);

      // Move X
      p.x += p.vx * dt;
      if (p.x < 12) {
        p.x = 12;
        p.vx = 0;
      }
      if (p.x + p.w > this.level.worldWidth - 12) {
        p.x = this.level.worldWidth - 12 - p.w;
        p.vx = 0;
      }

      for (const plat of this.level.platforms) {
        if (this._aabb(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
          if (p.vx > 0) p.x = plat.x - p.w;
          else if (p.vx < 0) p.x = plat.x + plat.w;
          p.vx = 0;
        }
      }

      // Move Y
      const wasOnGround = p.onGround;
      const prevBottom = p.y + p.h;
      const fallSpeed = p.vy;
      p.y += p.vy * dt;
      p.onGround = false;
      p.standingPlatform = null;

      for (const plat of this.level.platforms) {
        if (this._aabb(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
          if (p.vy >= 0 && prevBottom <= plat.y + 18 + Math.abs(plat.dy)) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.onGround = true;
            p.standingPlatform = plat;
            if (!plat.moveX && !plat.moveY) {
              p.checkpoint = {
                x: Math.max(plat.x + 14, Math.min(plat.x + plat.w - p.w - 14, p.x)),
                y: plat.y - p.h - 4
              };
            }
            if (!wasOnGround && fallSpeed > 150) {
              this.audio.playLand(fallSpeed);
              this._spawnBurst(p.x + p.w / 2, p.y + p.h, 6, "#e2e8f0", 60);
            }
          } else if (p.vy < 0) {
            p.y = plat.y + plat.h;
            p.vy = 0;
          }
        }
      }

      // 6. Enemies patrol & collision
      for (const en of this.level.enemies) {
        en.x += en.dir * en.speed * dt;
        if (en.x <= en.minX) {
          en.x = en.minX;
          en.dir = 1;
        } else if (en.x + en.w >= en.maxX) {
          en.x = en.maxX - en.w;
          en.dir = -1;
        }

        if (this._aabb(p.x + 4, p.y + 4, p.w - 8, p.h - 6, en.x + 3, en.y + 3, en.w - 6, en.h - 6)) {
          this._damagePlayer(false);
        }
      }

      // 7. Spikes collision
      for (const sp of this.level.spikes) {
        if (this._aabb(p.x + 5, p.y + 6, p.w - 10, p.h - 6, sp.x + 4, sp.y + 4, sp.w - 8, sp.h - 4)) {
          this._damagePlayer(false);
        }
      }

      // 8. Collectibles (Crystals & Coins)
      for (const cry of this.level.crystals) {
        if (!cry.collected && this._circleRect(cry.x, cry.y, 16, p.x, p.y, p.w, p.h)) {
          cry.collected = true;
          this.crystalsCollected++;
          this.audio.playCrystal();
          this._spawnBurst(cry.x, cry.y, 14, "#5ce1e6", 140);
          this._updateHUD();
        }
      }

      for (const coin of this.level.coins) {
        if (!coin.collected && this._circleRect(coin.x, coin.y, 14, p.x, p.y, p.w, p.h)) {
          coin.collected = true;
          this.coinsCollected++;
          this.audio.playCoin();
          this._spawnBurst(coin.x, coin.y, 10, "#fde047", 110);
          this._updateHUD();
        }
      }

      // 9. Treasure Chests
      for (const ch of this.level.chests) {
        if (!ch.opened && this._aabb(p.x, p.y, p.w, p.h, ch.x - 6, ch.y - 6, ch.w + 12, ch.h + 12)) {
          ch.opened = true;
          this.crystalsCollected += ch.bonusCrystals;
          this.coinsCollected += ch.bonusCoins;
          this.audio.playChestOpen();
          this._spawnBurst(ch.x + ch.w / 2, ch.y + 8, 24, "#fde047", 190);
          this._spawnBurst(ch.x + ch.w / 2, ch.y + 8, 16, "#5ce1e6", 170);
          this._updateHUD();
          this._showToast(`${ch.label} +${ch.bonusCrystals} Crystals, +${ch.bonusCoins} Coins!`);
        }
      }

      // 10. Fall out of sky check
      if (p.y > this.level.fallLimitY) {
        this._damagePlayer(true);
      }

      // 11. Waterfall proximity audio
      let maxWfProx = 0;
      for (const wf of this.level.waterfalls) {
        const dist = Math.hypot((p.x + p.w / 2) - (wf.x + wf.w / 2), (p.y + p.h / 2) - (wf.y + 80));
        const prox = Math.max(0, 1 - dist / 460);
        if (prox > maxWfProx) maxWfProx = prox;
      }
      this.audio.setWaterfallProximity(maxWfProx);

      // 12. Tutorial step progression (Level 1)
      if (this.level.id === 1) {
        this._advanceTutorial();
      }

      // 13. Finish Portal / Castle Gate
      const pt = this.level.portal;
      if (this._aabb(p.x, p.y, p.w, p.h, pt.x + 8, pt.y + 10, pt.w - 16, pt.h - 10)) {
        this._completeLevel();
      }

      this._updateParticles(dt);
      this._updateCamera(false);
    }

    _advanceTutorial() {
      const p = this.player;
      let nextStep = this.tutorialStep;

      if (this.tutorialStep === 0 && ((this.tutorialMovedLeft && this.tutorialMovedRight) || p.x > 290)) {
        nextStep = 1;
      }
      if (this.tutorialStep <= 1 && p.x > 440) {
        nextStep = 2;
      }
      if (this.tutorialStep <= 2 && p.x > 930 && p.y < 330) {
        nextStep = 3;
      }
      if (this.tutorialStep <= 3 && p.x > 1650) {
        nextStep = 4;
      }

      if (nextStep !== this.tutorialStep) {
        this.tutorialStep = nextStep;
        this._updateTutorialBanner();
      }
    }

    _damagePlayer(fellIntoVoid) {
      const p = this.player;
      if (!fellIntoVoid && p.invulnTimer > 0) return;

      p.lives = Math.max(0, p.lives - 1);
      p.invulnTimer = 1.5;
      this.audio.playDamage();
      this._spawnBurst(p.x + p.w / 2, p.y + p.h / 2, 16, "#fb7185", 150);
      this._updateHUD();

      if (p.lives <= 0) {
        this.state = "gameover";
        this.audio.stopAmbience();
        this.audio.playGameOver();
        document.getElementById("gameover-overlay").classList.remove("hidden");
        return;
      }

      if (fellIntoVoid) {
        p.x = p.checkpoint.x;
        p.y = p.checkpoint.y;
        p.vx = 0;
        p.vy = 0;
        p.jumpsRemaining = 2;
        this._showToast("Saved by a passing cloud! -1 Life");
      } else {
        p.vy = -310;
        p.vx = -p.facing * 180;
      }
    }

    _completeLevel() {
      this.audio.stopAmbience();

      // Update saved progression
      if (this.level.id < 3) {
        this.progress.unlockedLevel = Math.max(this.progress.unlockedLevel, this.level.id + 1);
      }
      const prevBest = this.progress.bestCrystals[this.level.id] || 0;
      this.progress.bestCrystals[this.level.id] = Math.max(prevBest, this.crystalsCollected);
      this.progress.totalCoins += this.coinsCollected;
      this._saveProgress();

      if (this.level.id === 3) {
        // Trigger celebratory victory animation above the Sky Castle!
        this.state = "victory_anim";
        this.victoryTimer = 2.4;
        this.audio.playVictory();
        this._spawnFireworks(this.player.x + 16, this.player.y - 80);
        return;
      }

      this.state = "complete";
      this.audio.playLevelComplete();
      document.getElementById("tutorial-banner").classList.add("hidden");
      document.getElementById("complete-eyebrow").textContent = `LEVEL ${this.level.id} CLEARED`;
      document.getElementById("complete-title").textContent = `${this.level.shortName} Complete!`;
      document.getElementById("complete-message").textContent = this.level.completionMessage;
      document.getElementById("complete-stats").innerHTML = `
        <div><strong>Magical Crystals:</strong> ${this.crystalsCollected} / ${this.totalLevelCrystals}</div>
        <div><strong>Golden Coins:</strong> ${this.coinsCollected}</div>
        <div><strong>Remaining Lives:</strong> ${this.player.lives} ♥</div>
      `;
      document.getElementById("complete-overlay").classList.remove("hidden");
    }

    _updateVictoryAnim(dt) {
      this.victoryTimer -= dt;
      if (Math.random() < 0.25) {
        const fx = this.camera.x + 150 + Math.random() * (this.renderer.width - 300);
        const fy = 90 + Math.random() * 200;
        this._spawnFireworks(fx, fy);
      }
      this._updateParticles(dt);

      if (this.victoryTimer <= 0) {
        this.state = "victory";
        document.getElementById("victory-stats").innerHTML = `
          <div><strong>Final Castle Crystals:</strong> ${this.crystalsCollected} / ${this.totalLevelCrystals}</div>
          <div><strong>Golden Coins Found:</strong> ${this.coinsCollected}</div>
          <div><strong>Lives Remaining:</strong> ${this.player.lives} ♥</div>
        `;
        document.getElementById("victory-overlay").classList.remove("hidden");
      }
    }

    _spawnBurst(x, y, count, color, speed) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.3 + Math.random() * 0.7) * speed;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          size: 3 + Math.random() * 3.5,
          color,
          life: 0.45 + Math.random() * 0.3,
          maxLife: 0.75
        });
      }
    }

    _spawnFireworks(x, y) {
      const colors = ["#fde047", "#5ce1e6", "#f472b6", "#4ade80", "#ffffff"];
      const color = colors[Math.floor(Math.random() * colors.length)];
      this._spawnBurst(x, y, 24, color, 220);
    }

    _updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
    }

    _updateCamera(instant) {
      const targetX = Math.max(
        0,
        Math.min(this.level.worldWidth - this.renderer.width, this.player.x + this.player.w / 2 - this.renderer.width * 0.38)
      );
      const targetY = Math.max(
        -120,
        Math.min(140, this.player.y + this.player.h / 2 - this.renderer.height * 0.58)
      );

      if (instant) {
        this.camera.x = targetX;
        this.camera.y = targetY;
      } else {
        this.camera.x += (targetX - this.camera.x) * 0.14;
        this.camera.y += (targetY - this.camera.y) * 0.12;
      }
    }

    _aabb(ax, ay, aw, ah, bx, by, bw, bh) {
      return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    _circleRect(cx, cy, cr, rx, ry, rw, rh) {
      const nearestX = Math.max(rx, Math.min(cx, rx + rw));
      const nearestY = Math.max(ry, Math.min(cy, ry + rh));
      const dx = cx - nearestX;
      const dy = cy - nearestY;
      return dx * dx + dy * dy <= cr * cr;
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.skyIslandGame = new SkyIslandGame();
  });
})();
