/**
 * SKY ISLAND - 2D Cartoon Renderer
 * Handles parallax skies, clouds, waterfalls, floating islands, castle architecture,
 * animated hero & enemies, Level 1 visual tutorial demos, and particle effects.
 */
(function () {
  const THEMES = {
    meadow: {
      skyTop: "#38bdf8",
      skyMid: "#7dd3fc",
      skyBot: "#fef9c3",
      sunColor: "#fde047",
      farIsland: "#7dd3a8",
      farRock: "#64748b",
      cloudColor: "rgba(255, 255, 255, 0.92)",
      cloudShadow: "rgba(186, 230, 253, 0.75)"
    },
    forest: {
      skyTop: "#0f766e",
      skyMid: "#2dd4bf",
      skyBot: "#d9f99d",
      sunColor: "#fef08a",
      farIsland: "#15803d",
      farRock: "#334155",
      cloudColor: "rgba(240, 253, 250, 0.86)",
      cloudShadow: "rgba(153, 246, 228, 0.6)"
    },
    castle: {
      skyTop: "#1e1b4b",
      skyMid: "#4c1d95",
      skyBot: "#f59e0b",
      sunColor: "#fde68a",
      farIsland: "#312e81",
      farRock: "#1e293b",
      cloudColor: "rgba(254, 243, 199, 0.72)",
      cloudShadow: "rgba(167, 139, 250, 0.45)"
    }
  };

  class SkyRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 1280;
      this.height = 720;

      // Pre-generate fluffy parallax clouds & background islets
      this.clouds = Array.from({ length: 16 }, (_, i) => ({
        x: (i * 220) % 2400,
        y: 55 + (i % 5) * 85 + (i % 2) * 20,
        scale: 0.65 + (i % 4) * 0.28,
        speed: 10 + (i % 3) * 9,
        layer: i % 2
      }));

      this.bgIslands = Array.from({ length: 7 }, (_, i) => ({
        x: i * 420 + 80,
        y: 260 + (i % 3) * 75,
        w: 130 + (i % 3) * 45,
        h: 42 + (i % 2) * 18
      }));

      this.stars = Array.from({ length: 45 }, (_, i) => ({
        x: (i * 197) % 1600,
        y: (i * 113) % 420,
        r: 1 + (i % 3) * 0.8,
        phase: i * 0.7
      }));
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(320, rect.width || window.innerWidth);
      this.height = Math.max(240, rect.height || window.innerHeight);
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    render(state) {
      const ctx = this.ctx;
      const { level, player, camera, time, particles, tutorialStep, victoryAnim } = state;
      const theme = THEMES[level.theme] || THEMES.meadow;

      ctx.clearRect(0, 0, this.width, this.height);
      this._drawSky(ctx, theme, level.theme, time, camera);
      this._drawParallaxIslands(ctx, theme, level.theme, camera, time);
      this._drawClouds(ctx, theme, camera, time, 0);

      ctx.save();
      ctx.translate(-camera.x, -camera.y);

      // Waterfalls behind platforms
      for (const wf of level.waterfalls) {
        this._drawWaterfall(ctx, wf, time);
      }

      // Platforms & islands
      for (const plat of level.platforms) {
        this._drawPlatform(ctx, plat, time);
      }

      // Castle tower backdrop on Level 3 summit
      if (level.id === 3) {
        const summit = level.platforms[level.platforms.length - 1];
        this._drawCastleBackdrop(ctx, summit, time);
      }

      // Level 1 Tutorial visual demos & arrows
      if (level.id === 1 && !victoryAnim) {
        this._drawTutorialDemos(ctx, level, tutorialStep, time);
      }

      // Spikes / Thorns
      for (const sp of level.spikes) {
        this._drawSpikes(ctx, sp, level.theme);
      }

      // Treasure Chests
      for (const ch of level.chests) {
        this._drawChest(ctx, ch, time);
      }

      // Finish Portal / Castle Gate
      this._drawPortal(ctx, level.portal, time);

      // Collectibles (Coins & Crystals)
      for (const coin of level.coins) {
        if (!coin.collected) this._drawCoin(ctx, coin, time);
      }
      for (const cry of level.crystals) {
        if (!cry.collected) this._drawCrystal(ctx, cry, time);
      }

      // Enemies
      for (const en of level.enemies) {
        this._drawEnemy(ctx, en, time);
      }

      // Player Character
      this._drawPlayer(ctx, player, time, victoryAnim);

      // Particles
      this._drawParticles(ctx, particles);

      ctx.restore();

      // Foreground drifting wispy cloud layer
      this._drawClouds(ctx, theme, camera, time, 1);
    }

    _drawSky(ctx, theme, themeKey, time, camera) {
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      grad.addColorStop(0, theme.skyTop);
      grad.addColorStop(0.58, theme.skyMid);
      grad.addColorStop(1, theme.skyBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      if (themeKey === "castle") {
        // Twinkling stars & aurora wave
        for (const s of this.stars) {
          const sx = ((s.x - camera.x * 0.04) % this.width + this.width) % this.width;
          const alpha = 0.4 + 0.55 * Math.sin(time * 2.2 + s.phase);
          ctx.fillStyle = `rgba(255, 250, 220, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        const aurGrad = ctx.createLinearGradient(0, 40, this.width, 190);
        aurGrad.addColorStop(0, "rgba(92, 225, 230, 0.0)");
        aurGrad.addColorStop(0.5, "rgba(110, 231, 183, 0.22)");
        aurGrad.addColorStop(1, "rgba(192, 132, 252, 0.0)");
        ctx.fillStyle = aurGrad;
        ctx.beginPath();
        ctx.moveTo(0, 140);
        for (let x = 0; x <= this.width; x += 60) {
          ctx.lineTo(x, 110 + Math.sin(x * 0.008 + time * 0.7) * 28);
        }
        ctx.lineTo(this.width, 220);
        ctx.lineTo(0, 220);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Sun / Moon orb
      const sunX = this.width * 0.82 - camera.x * 0.03;
      const sunY = themeKey === "castle" ? 110 : 95;
      const glow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 95);
      glow.addColorStop(0, theme.sunColor);
      glow.addColorStop(0.45, themeKey === "castle" ? "rgba(253, 230, 138, 0.35)" : "rgba(254, 240, 138, 0.45)");
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 95, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = theme.sunColor;
      ctx.beginPath();
      ctx.arc(sunX, sunY, themeKey === "castle" ? 28 : 34, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawParallaxIslands(ctx, theme, themeKey, camera, time) {
      for (let i = 0; i < this.bgIslands.length; i++) {
        const isl = this.bgIslands[i];
        const px = ((isl.x - camera.x * 0.16) % (this.width + 500) + (this.width + 500)) % (this.width + 500) - 200;
        const py = isl.y + Math.sin(time * 0.9 + i) * 6 - camera.y * 0.08;

        ctx.save();
        ctx.globalAlpha = 0.72;
        // Tapered rocky bottom
        ctx.fillStyle = theme.farRock;
        ctx.beginPath();
        ctx.moveTo(px + 10, py + 12);
        ctx.lineTo(px + isl.w - 10, py + 12);
        ctx.lineTo(px + isl.w * 0.56, py + isl.h + 44);
        ctx.lineTo(px + isl.w * 0.38, py + isl.h + 36);
        ctx.closePath();
        ctx.fill();

        // Top greenery or castle spires
        ctx.fillStyle = theme.farIsland;
        this._roundRect(ctx, px, py, isl.w, 22, 11);
        ctx.fill();

        if (themeKey === "castle") {
          ctx.fillStyle = "#4338ca";
          ctx.fillRect(px + isl.w * 0.25, py - 28, 16, 28);
          ctx.fillRect(px + isl.w * 0.62, py - 36, 20, 36);
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath();
          ctx.moveTo(px + isl.w * 0.25 - 3, py - 28);
          ctx.lineTo(px + isl.w * 0.25 + 8, py - 44);
          ctx.lineTo(px + isl.w * 0.25 + 19, py - 28);
          ctx.fill();
        } else {
          ctx.fillStyle = themeKey === "forest" ? "#166534" : "#4ade80";
          ctx.beginPath();
          ctx.arc(px + isl.w * 0.3, py - 6, 15, 0, Math.PI * 2);
          ctx.arc(px + isl.w * 0.45, py - 12, 18, 0, Math.PI * 2);
          ctx.arc(px + isl.w * 0.7, py - 5, 13, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawClouds(ctx, theme, camera, time, layer) {
      const parallax = layer === 0 ? 0.22 : 0.42;
      for (const c of this.clouds) {
        if (c.layer !== layer) continue;
        const span = this.width + 420;
        const cx = ((c.x + time * c.speed - camera.x * parallax) % span + span) % span - 210;
        const cy = (layer === 0 ? c.y : this.height - 65 + (c.y % 45)) - camera.y * parallax * 0.2;
        const s = c.scale;

        ctx.save();
        ctx.globalAlpha = layer === 0 ? 0.85 : 0.42;
        ctx.fillStyle = theme.cloudShadow;
        ctx.beginPath();
        ctx.ellipse(cx + 38 * s, cy + 16 * s, 48 * s, 16 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = theme.cloudColor;
        ctx.beginPath();
        ctx.arc(cx + 18 * s, cy + 8 * s, 20 * s, 0, Math.PI * 2);
        ctx.arc(cx + 40 * s, cy, 26 * s, 0, Math.PI * 2);
        ctx.arc(cx + 64 * s, cy + 8 * s, 20 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawWaterfall(ctx, wf, time) {
      ctx.save();
      const grad = ctx.createLinearGradient(wf.x, wf.y, wf.x + wf.w, wf.y);
      grad.addColorStop(0, "rgba(56, 189, 248, 0.78)");
      grad.addColorStop(0.5, "rgba(186, 230, 253, 0.92)");
      grad.addColorStop(1, "rgba(14, 165, 233, 0.78)");
      ctx.fillStyle = grad;
      ctx.fillRect(wf.x, wf.y, wf.w, wf.h);

      // Animated rushing water foam lines
      ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const lx = wf.x + 6 + (i * (wf.w - 12)) / 3;
        const offset = (time * 210 + i * 48) % 60;
        ctx.beginPath();
        for (let y = wf.y + offset; y < wf.y + wf.h; y += 60) {
          ctx.moveTo(lx, y);
          ctx.lineTo(lx, Math.min(wf.y + wf.h, y + 26));
        }
        ctx.stroke();
      }

      // Top & bottom mist puffs
      for (let i = 0; i < 4; i++) {
        const mx = wf.x + (i / 3) * wf.w + Math.sin(time * 4 + i) * 5;
        const r = 10 + Math.sin(time * 5 + i * 2) * 3;
        ctx.fillStyle = "rgba(240, 249, 255, 0.65)";
        ctx.beginPath();
        ctx.arc(mx, wf.y + 4, r, 0, Math.PI * 2);
        ctx.arc(mx, wf.y + wf.h - 10, r * 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawPlatform(ctx, plat, time) {
      const { x, y, w, h, style } = plat;
      ctx.save();

      if (style === "moving_wood" || style === "moving_castle") {
        // Enchanted levitating platform
        const glowColor = style === "moving_castle" ? "rgba(250, 204, 21, 0.45)" : "rgba(92, 225, 230, 0.45)";
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h + 8, w * 0.35, 7 + Math.sin(time * 6) * 2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = style === "moving_castle" ? "#475569" : "#78350f";
        this._roundRect(ctx, x, y, w, h, 8);
        ctx.fill();

        ctx.fillStyle = style === "moving_castle" ? "#fbbf24" : "#34d399";
        this._roundRect(ctx, x, y, w, 7, 6);
        ctx.fill();

        // Glowing rune gem in center
        ctx.fillStyle = style === "moving_castle" ? "#fde047" : "#5ce1e6";
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 2 + 2, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      // Draw trees behind the grass edge if specified
      if (plat.trees) {
        for (const tx of plat.trees) {
          this._drawTree(ctx, tx, y, style === "forest" ? "forest" : "meadow");
        }
      }

      // Tapered floating island rock body
      const rockGrad = ctx.createLinearGradient(x, y, x, y + h + 28);
      if (style === "castle" || style === "castle_bridge" || style === "castle_summit") {
        rockGrad.addColorStop(0, "#64748b");
        rockGrad.addColorStop(1, "#1e293b");
      } else if (style === "forest") {
        rockGrad.addColorStop(0, "#7c583c");
        rockGrad.addColorStop(1, "#3f2e21");
      } else {
        rockGrad.addColorStop(0, "#a16207");
        rockGrad.addColorStop(1, "#713f12");
      }

      ctx.fillStyle = rockGrad;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 14);
      ctx.lineTo(x + w - 8, y + 14);
      ctx.lineTo(x + w - 22, y + h);
      ctx.lineTo(x + w * 0.65, y + h + 22);
      ctx.lineTo(x + w * 0.35, y + h + 16);
      ctx.lineTo(x + 20, y + h);
      ctx.closePath();
      ctx.fill();

      // Top cap (Grass / Moss / Castle Marble)
      if (style === "castle" || style === "castle_bridge" || style === "castle_summit") {
        ctx.fillStyle = "#e2e8f0";
        this._roundRect(ctx, x, y, w, 16, 6);
        ctx.fill();
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(x + 4, y + 12, w - 8, 4);
        // Stone brick lines
        ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
        ctx.lineWidth = 2;
        for (let bx = x + 28; bx < x + w - 16; bx += 36) {
          ctx.beginPath();
          ctx.moveTo(bx, y + 16);
          ctx.lineTo(bx, y + h - 4);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = style === "forest" ? "#16a34a" : "#22c55e";
        this._roundRect(ctx, x - 3, y, w + 6, 18, 9);
        ctx.fill();

        // Fluffy grass overhangs & wildflowers
        ctx.fillStyle = style === "forest" ? "#4ade80" : "#86efac";
        ctx.fillRect(x + 6, y + 2, w - 12, 5);

        for (let fx = x + 22; fx < x + w - 22; fx += 44) {
          ctx.fillStyle = fx % 88 < 44 ? "#fde047" : "#f472b6";
          ctx.beginPath();
          ctx.arc(fx, y - 2, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (plat.secret) {
        ctx.fillStyle = "rgba(255, 209, 102, 0.9)";
        ctx.font = "bold 11px Trebuchet MS, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("★ SECRET ISLE ★", x + w / 2, y + h - 10);
      }

      ctx.restore();
    }

    _drawTree(ctx, x, groundY, kind) {
      ctx.save();
      const trunkH = kind === "forest" ? 56 : 40;
      ctx.fillStyle = "#78350f";
      ctx.fillRect(x - 6, groundY - trunkH, 12, trunkH);

      ctx.fillStyle = kind === "forest" ? "#15803d" : "#16a34a";
      ctx.beginPath();
      ctx.arc(x, groundY - trunkH - 12, 24, 0, Math.PI * 2);
      ctx.arc(x - 16, groundY - trunkH, 18, 0, Math.PI * 2);
      ctx.arc(x + 16, groundY - trunkH, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = kind === "forest" ? "#4ade80" : "#86efac";
      ctx.beginPath();
      ctx.arc(x - 5, groundY - trunkH - 18, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawCastleBackdrop(ctx, summit, time) {
      ctx.save();
      const bx = summit.x + 215;
      const by = summit.y;

      // Castle towers behind the summit gate
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(bx, by - 145, 130, 145);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(bx - 16, by - 175, 34, 175);
      ctx.fillRect(bx + 112, by - 175, 34, 175);

      // Spire roofs
      ctx.fillStyle = "#4f46e5";
      [bx - 16, bx + 112].forEach((tx) => {
        ctx.beginPath();
        ctx.moveTo(tx - 6, by - 175);
        ctx.lineTo(tx + 17, by - 220);
        ctx.lineTo(tx + 40, by - 175);
        ctx.closePath();
        ctx.fill();

        // Fluttering golden pennant
        const wave = Math.sin(time * 5 + tx) * 4;
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.moveTo(tx + 17, by - 220);
        ctx.lineTo(tx + 44, by - 213 + wave);
        ctx.lineTo(tx + 17, by - 204);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#4f46e5";
      });
      ctx.restore();
    }

    _drawTutorialDemos(ctx, level, step, time) {
      ctx.save();
      const bounce = Math.sin(time * 5) * 6;

      // Signposts on the islands
      for (const sign of level.decorSignposts) {
        ctx.fillStyle = "#78350f";
        ctx.fillRect(sign.x - 3, sign.y - 34, 6, 34);
        ctx.fillStyle = "#fef3c7";
        this._roundRect(ctx, sign.x - 32, sign.y - 56, 64, 24, 6);
        ctx.fill();
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#78350f";
        ctx.font = "bold 11px Trebuchet MS, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(sign.label, sign.x, sign.y - 40);
      }

      // Step 1: Animated Left & Right arrows around starting area
      if (step === 0) {
        this._drawAnimatedArrow(ctx, 75, 430 + bounce * 0.4, "←", "LEFT");
        this._drawAnimatedArrow(ctx, 215, 430 + bounce * 0.4, "→", "RIGHT");
      }

      // Step 2: Single Jump arc demonstration over first gap
      if (step <= 1) {
        this._drawJumpArc(ctx, 360, 480, 465, 445, 75, time, "#fde047", "SPACE: JUMP");
      }

      // Step 3: Double Jump visual demonstration (two-stage arc!)
      if (step <= 2) {
        this._drawJumpArc(ctx, 880, 430, 925, 365, 55, time, "#5ce1e6", "");
        this._drawJumpArc(ctx, 925, 365, 975, 295, 55, time + 0.5, "#fde047", "SPACE x2: DOUBLE JUMP!");
        // Mid-air sparkle indicator at second jump apex
        ctx.strokeStyle = "rgba(92, 225, 230, 0.85)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(925, 365, 13 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Step 4: Crystal & Obstacle warning arrows
      if (step <= 3) {
        this._drawAnimatedArrow(ctx, 1320, 260 + bounce, "↓", "CRYSTAL");
        this._drawAnimatedArrow(ctx, 1423, 280 + bounce, "⚠", "JUMP OVER!");
      }

      // Step 5: Portal beacon arrow
      this._drawAnimatedArrow(ctx, 2074, 155 + bounce, "★", "FINISH!");

      ctx.restore();
    }

    _drawAnimatedArrow(ctx, x, y, symbol, label) {
      ctx.save();
      ctx.fillStyle = "rgba(15, 29, 60, 0.85)";
      this._roundRect(ctx, x - 34, y - 26, 68, 30, 10);
      ctx.fill();
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 14px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(symbol, x, y - 6);

      if (label) {
        ctx.font = "bold 10px Trebuchet MS, sans-serif";
        ctx.fillStyle = "#f8fafc";
        ctx.fillText(label, x, y - 32);
      }
      ctx.restore();
    }

    _drawJumpArc(ctx, x1, y1, x2, y2, lift, time, color, label) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -time * 36;
      const cx = (x1 + x2) / 2;
      const cy = Math.min(y1, y2) - lift;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ghost dot traveling along arc
      const t = (time * 0.75) % 1;
      const gx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
      const gy = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(gx, gy, 5, 0, Math.PI * 2);
      ctx.fill();

      if (label) {
        ctx.font = "bold 11px Trebuchet MS, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#fff";
        ctx.fillText(label, cx, cy - 8);
      }
      ctx.restore();
    }

    _drawSpikes(ctx, sp, theme) {
      ctx.save();
      const count = Math.max(2, Math.floor(sp.w / 14));
      const sw = sp.w / count;
      for (let i = 0; i < count; i++) {
        const sx = sp.x + i * sw;
        ctx.fillStyle = theme === "forest" ? "#be123c" : "#e11d48";
        ctx.beginPath();
        ctx.moveTo(sx, sp.y + sp.h);
        ctx.lineTo(sx + sw / 2, sp.y);
        ctx.lineTo(sx + sw, sp.y + sp.h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#fda4af";
        ctx.beginPath();
        ctx.moveTo(sx + sw * 0.25, sp.y + sp.h);
        ctx.lineTo(sx + sw / 2, sp.y + 4);
        ctx.lineTo(sx + sw * 0.55, sp.y + sp.h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawChest(ctx, ch, time) {
      ctx.save();
      const cx = ch.x + ch.w / 2;
      const cy = ch.y + ch.h / 2;

      if (!ch.opened) {
        const pulse = 0.35 + 0.25 * Math.sin(time * 4);
        ctx.fillStyle = `rgba(255, 209, 102, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      // Chest base
      ctx.fillStyle = "#92400e";
      this._roundRect(ctx, ch.x, ch.y + 12, ch.w, ch.h - 12, 4);
      ctx.fill();

      // Gold bands
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(ch.x + 6, ch.y + 12, 5, ch.h - 12);
      ctx.fillRect(ch.x + ch.w - 11, ch.y + 12, 5, ch.h - 12);

      // Lid
      ctx.save();
      if (ch.opened) {
        ctx.translate(ch.x, ch.y + 12);
        ctx.rotate(-0.65);
        ctx.fillStyle = "#b45309";
        this._roundRect(ctx, 0, -14, ch.w, 15, 6);
        ctx.fill();
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(0, -3, ch.w, 4);
      } else {
        ctx.fillStyle = "#b45309";
        this._roundRect(ctx, ch.x - 1, ch.y, ch.w + 2, 16, 7);
        ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.fillRect(cx - 4, ch.y + 10, 8, 8);
      }
      ctx.restore();
      ctx.restore();
    }

    _drawPortal(ctx, portal, time) {
      ctx.save();
      const cx = portal.x + portal.w / 2;
      const cy = portal.y + portal.h / 2;

      // Outer stone/gold arch
      ctx.fillStyle = portal.kind === "castle_gate" ? "#fbbf24" : "#94a3b8";
      this._roundRect(ctx, portal.x, portal.y, portal.w, portal.h, 28);
      ctx.fill();

      // Swirling magical vortex inside
      const vortex = ctx.createRadialGradient(cx, cy, 4, cx, cy, portal.w * 0.52);
      vortex.addColorStop(0, "#ffffff");
      vortex.addColorStop(0.45, portal.kind === "castle_gate" ? "#fde047" : "#5ce1e6");
      vortex.addColorStop(1, portal.kind === "castle_gate" ? "#f59e0b" : "#3b82f6");
      ctx.fillStyle = vortex;
      this._roundRect(ctx, portal.x + 8, portal.y + 10, portal.w - 16, portal.h - 12, 22);
      ctx.fill();

      // Orbiting sparkles
      for (let i = 0; i < 4; i++) {
        const ang = time * 3 + (i * Math.PI) / 2;
        const sx = cx + Math.cos(ang) * (portal.w * 0.36);
        const sy = cy + Math.sin(ang) * (portal.h * 0.34);
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawCrystal(ctx, cry, time) {
      const bob = Math.sin(time * 4 + cry.x * 0.05) * 5;
      const cx = cry.x;
      const cy = cry.y + bob;

      ctx.save();
      const aura = ctx.createRadialGradient(cx, cy, 2, cx, cy, 22);
      aura.addColorStop(0, "rgba(92, 225, 230, 0.7)");
      aura.addColorStop(1, "rgba(92, 225, 230, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();

      // Diamond crystal facets
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx + 10, cy);
      ctx.lineTo(cx, cy + 14);
      ctx.lineTo(cx - 10, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#cffafe";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx + 5, cy - 1);
      ctx.lineTo(cx, cy + 14);
      ctx.lineTo(cx - 4, cy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawCoin(ctx, coin, time) {
      const bob = Math.sin(time * 4.5 + coin.x * 0.07) * 4;
      const spin = Math.max(0.3, Math.abs(Math.cos(time * 4 + coin.x * 0.03)));
      const cx = coin.x;
      const cy = coin.y + bob;

      ctx.save();
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 10 * spin, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 7 * spin, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawEnemy(ctx, en, time) {
      ctx.save();
      const cx = en.x + en.w / 2;
      const cy = en.y + en.h / 2;

      if (en.type === "slime") {
        const squish = Math.sin(time * 8) * 2.5;
        ctx.fillStyle = "#ec4899";
        ctx.beginPath();
        ctx.ellipse(cx, en.y + en.h - 10 + squish * 0.3, 17 + squish * 0.5, 13 - squish * 0.4, 0, Math.PI, Math.PI * 2);
        ctx.lineTo(cx + 17 + squish * 0.5, en.y + en.h);
        ctx.lineTo(cx - 17 - squish * 0.5, en.y + en.h);
        ctx.closePath();
        ctx.fill();
        // Cute angry eyes
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(cx - 5, cy + 1, 3.5, 0, Math.PI * 2);
        ctx.arc(cx + 5, cy + 1, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(cx - 5 + (en.dir > 0 ? 1 : -1), cy + 1, 1.8, 0, Math.PI * 2);
        ctx.arc(cx + 5 + (en.dir > 0 ? 1 : -1), cy + 1, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (en.type === "wisp" || en.type === "orb") {
        const hover = Math.sin(time * 6 + en.x * 0.05) * 4;
        const glow = ctx.createRadialGradient(cx, cy + hover, 3, cx, cy + hover, 22);
        glow.addColorStop(0, "#fff");
        glow.addColorStop(0.45, en.type === "orb" ? "#c084fc" : "#fb7185");
        glow.addColorStop(1, "rgba(251, 113, 133, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy + hover, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = en.type === "orb" ? "#a855f7" : "#f43f5e";
        ctx.beginPath();
        ctx.arc(cx, cy + hover, 11, 0, Math.PI * 2);
        ctx.fill();

        // Glowing eyes
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(cx - 4, cy + hover - 1, 2.2, 0, Math.PI * 2);
        ctx.arc(cx + 4, cy + hover - 1, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (en.type === "beetle") {
        const hover = Math.sin(time * 9) * 3;
        // Wings
        ctx.fillStyle = "rgba(224, 242, 254, 0.85)";
        const wingAng = Math.sin(time * 24) * 0.4;
        ctx.beginPath();
        ctx.ellipse(cx - 8, cy - 8 + hover, 8, 4, -0.4 + wingAng, 0, Math.PI * 2);
        ctx.ellipse(cx + 8, cy - 8 + hover, 8, 4, 0.4 - wingAng, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.ellipse(cx, cy + hover, 15, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(cx + (en.dir > 0 ? 7 : -7), cy - 2 + hover, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (en.type === "knight") {
        // Storm Castle Guardian
        ctx.fillStyle = "#475569";
        this._roundRect(ctx, en.x + 4, en.y + 10, en.w - 8, en.h - 12, 6);
        ctx.fill();
        // Helmet & plume
        ctx.fillStyle = "#94a3b8";
        this._roundRect(ctx, en.x + 6, en.y + 2, en.w - 12, 16, 6);
        ctx.fill();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(cx, en.y + 2, 6, Math.PI, Math.PI * 2);
        ctx.fill();
        // Visor glow
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(cx + (en.dir > 0 ? 1 : -8), en.y + 8, 7, 3);
      }

      ctx.restore();
    }

    _drawPlayer(ctx, p, time, victoryAnim) {
      if (p.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) return;

      ctx.save();
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;
      ctx.translate(cx, p.y + p.h);

      // Squash/stretch & victory hop
      let scaleX = 1;
      let scaleY = 1;
      let offsetY = 0;
      if (victoryAnim) {
        offsetY = -Math.abs(Math.sin(time * 8)) * 16;
      } else if (!p.onGround) {
        scaleX = 0.92;
        scaleY = 1.08;
      } else if (Math.abs(p.vx) > 20) {
        scaleY = 1 + Math.sin(time * 18) * 0.04;
      }
      ctx.translate(0, offsetY);
      ctx.scale(p.facing * scaleX, scaleY);

      // Double-jump mid-air spin tilt
      if (p.spinTimer > 0) {
        ctx.translate(0, -p.h / 2);
        ctx.rotate((1 - p.spinTimer / 0.32) * Math.PI * 2);
        ctx.translate(0, p.h / 2);
      }

      // Fluttering Adventurer Cape
      const capeWave = Math.sin(time * 14) * 3 + (Math.abs(p.vx) > 10 ? -6 : 0);
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(-4, -30);
      ctx.lineTo(-16 + capeWave, -11);
      ctx.lineTo(-4, -14);
      ctx.closePath();
      ctx.fill();

      // Legs (animated run cycle)
      const stride = p.onGround && Math.abs(p.vx) > 15 ? Math.sin(time * 18) * 6 : (p.onGround ? 0 : 4);
      ctx.fillStyle = "#1e293b";
      this._roundRect(ctx, -8 + stride, -11, 7, 11, 3);
      ctx.fill();
      this._roundRect(ctx, 2 - stride, -11, 7, 11, 3);
      ctx.fill();

      // Tunic Body
      ctx.fillStyle = "#2563eb";
      this._roundRect(ctx, -10, -29, 20, 20, 6);
      ctx.fill();

      // Gold Belt
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(-10, -16, 20, 3);

      // Head
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.arc(0, -35, 11, 0, Math.PI * 2);
      ctx.fill();

      // Eye
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(5, -36, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Adventurer Hat & Feather
      ctx.fillStyle = "#1d4ed8";
      ctx.beginPath();
      ctx.moveTo(-13, -40);
      ctx.lineTo(13, -40);
      ctx.lineTo(2, -53);
      ctx.lineTo(-10, -48);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.ellipse(-6, -48, 6, 2.5, -0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawParticles(ctx, particles) {
      for (const pt of particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }
  }

  window.SkyRenderer = SkyRenderer;
})();
