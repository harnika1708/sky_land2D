/**
 * SKY ISLAND - Level Definitions
 * Exactly 3 handcrafted levels:
 * 1. The Beginning (Tutorial)
 * 2. The Floating Forest
 * 3. The Sky Castle
 */
(function () {
  function cloneLevel(def) {
    return JSON.parse(JSON.stringify(def));
  }

  const LEVELS = {
    1: {
      id: 1,
      name: "Level 1: The Beginning",
      shortName: "The Beginning",
      musicTrack: "level1",
      theme: "meadow",
      worldWidth: 2240,
      fallLimitY: 760,
      spawn: { x: 110, y: 450 },
      completionMessage: "Great! You are ready for your adventure!",
      platforms: [
        // Starting green floating island
        { x: 40, y: 500, w: 340, h: 64, style: "grass", trees: [85, 315] },
        // Gentle jump step
        { x: 440, y: 465, w: 165, h: 48, style: "grass", trees: [545] },
        // Wide meadow island (extends under high platform so missing double jump is safe!)
        { x: 670, y: 450, w: 330, h: 60, style: "grass", trees: [720] },
        // Higher platform requiring Double Jump
        { x: 935, y: 315, w: 235, h: 52, style: "grass", trees: [1110] },
        // Crystal & Obstacle training island
        { x: 1245, y: 350, w: 360, h: 58, style: "grass", trees: [1285, 1560] },
        // Easy stepping island
        { x: 1675, y: 320, w: 140, h: 46, style: "grass" },
        // Finish portal island
        { x: 1885, y: 295, w: 290, h: 68, style: "grass", trees: [1930, 2130] }
      ],
      waterfalls: [],
      crystals: [
        { x: 245, y: 460 },
        { x: 520, y: 422 },
        { x: 785, y: 408 },
        { x: 985, y: 272 },
        { x: 1085, y: 272 },
        { x: 1320, y: 308 },
        { x: 1420, y: 255 },
        { x: 1745, y: 278 }
      ],
      coins: [
        { x: 410, y: 420 },
        { x: 635, y: 400 },
        { x: 895, y: 355 },
        { x: 1525, y: 312 }
      ],
      spikes: [
        { x: 1402, y: 332, w: 42, h: 18 }
      ],
      enemies: [
        { type: "slime", x: 1485, y: 318, minX: 1465, maxX: 1575, speed: 58, w: 34, h: 32 }
      ],
      chests: [],
      decorSignposts: [
        { x: 185, y: 500, label: "MOVE" },
        { x: 355, y: 500, label: "JUMP" },
        { x: 895, y: 450, label: "2x JUMP" },
        { x: 1345, y: 350, label: "AVOID!" }
      ],
      portal: { x: 2045, y: 205, w: 58, h: 90, kind: "portal" }
    },

    2: {
      id: 2,
      name: "Level 2: The Floating Forest",
      shortName: "The Floating Forest",
      musicTrack: "level2",
      theme: "forest",
      worldWidth: 3000,
      fallLimitY: 780,
      spawn: { x: 95, y: 465 },
      completionMessage: "Amazing! You mastered the Floating Forest and unlocked the Sky Castle!",
      platforms: [
        // Entry forest island
        { x: 40, y: 520, w: 265, h: 66, style: "forest", trees: [80, 240] },
        // Mossy rock hop
        { x: 375, y: 478, w: 150, h: 46, style: "forest", trees: [470] },
        // Moving horizontal rock
        { x: 590, y: 448, w: 125, h: 28, style: "moving_wood", moveX: 130, moveY: 0, speed: 1.55 },
        // Waterfall cliff island
        { x: 895, y: 418, w: 270, h: 64, style: "forest", trees: [935, 1125] },
        // Upper canopy branch (double jump)
        { x: 1205, y: 282, w: 185, h: 44, style: "forest", trees: [1335] },
        // Hidden lower treasure rock!
        { x: 1210, y: 520, w: 205, h: 52, style: "forest", secret: true, trees: [1245] },
        // Upper stepping stone
        { x: 1455, y: 255, w: 105, h: 36, style: "forest" },
        // Vertical lift from secret area back to main path
        { x: 1465, y: 495, w: 100, h: 26, style: "moving_wood", moveX: 0, moveY: -165, speed: 1.5 },
        // Ancient forest bridge island
        { x: 1620, y: 315, w: 285, h: 58, style: "forest", trees: [1660, 1860] },
        // Moving glider 2
        { x: 1965, y: 325, w: 120, h: 28, style: "moving_wood", moveX: 115, moveY: 0, speed: 1.8 },
        // Twin waterfall spire
        { x: 2255, y: 280, w: 175, h: 54, style: "forest", trees: [2370] },
        // Vertical moving elevator
        { x: 2495, y: 345, w: 110, h: 28, style: "moving_wood", moveX: 0, moveY: -120, speed: 1.75 },
        // Final forest shrine island
        { x: 2680, y: 245, w: 270, h: 68, style: "forest", trees: [2720, 2905] }
      ],
      waterfalls: [
        { x: 225, y: 550, w: 34, h: 240 },
        { x: 1050, y: 448, w: 42, h: 340 },
        { x: 2300, y: 308, w: 38, h: 460 }
      ],
      crystals: [
        { x: 210, y: 478 },
        { x: 450, y: 435 },
        { x: 690, y: 392 },
        { x: 965, y: 375 },
        { x: 1295, y: 238 },
        { x: 1508, y: 212 },
        { x: 1765, y: 240 },
        { x: 2075, y: 270 },
        { x: 2340, y: 236 },
        { x: 2550, y: 182 }
      ],
      coins: [
        { x: 340, y: 425 },
        { x: 555, y: 405 },
        { x: 760, y: 392 },
        { x: 1110, y: 375 },
        // Secret island coins
        { x: 1245, y: 478 },
        { x: 1365, y: 478 },
        { x: 1680, y: 274 },
        { x: 1840, y: 274 },
        { x: 2210, y: 245 },
        { x: 2735, y: 205 }
      ],
      spikes: [
        { x: 1005, y: 400, w: 46, h: 18 },
        { x: 1735, y: 297, w: 46, h: 18 }
      ],
      enemies: [
        { type: "wisp", x: 1665, y: 274, minX: 1640, maxX: 1865, speed: 95, w: 32, h: 32 },
        { type: "beetle", x: 2145, y: 235, minX: 2090, maxX: 2230, speed: 75, w: 34, h: 28, flying: true },
        { type: "wisp", x: 2720, y: 204, minX: 2700, maxX: 2815, speed: 88, w: 32, h: 32 }
      ],
      chests: [
        { x: 1295, y: 484, w: 44, h: 36, opened: false, bonusCrystals: 2, bonusCoins: 5, label: "Hidden Forest Treasure!" }
      ],
      decorSignposts: [],
      portal: { x: 2845, y: 155, w: 58, h: 90, kind: "portal" }
    },

    3: {
      id: 3,
      name: "Level 3: The Sky Castle",
      shortName: "The Sky Castle",
      musicTrack: "level3",
      theme: "castle",
      worldWidth: 3060,
      fallLimitY: 780,
      spawn: { x: 85, y: 465 },
      completionMessage: "CONGRATULATIONS! YOU HAVE COMPLETED SKY ISLAND!",
      platforms: [
        // Castle gatehouse bridge
        { x: 40, y: 520, w: 250, h: 64, style: "castle" },
        // Floating marble arch
        { x: 370, y: 455, w: 120, h: 38, style: "castle_bridge" },
        // Fast sky bridge 1
        { x: 560, y: 420, w: 115, h: 26, style: "moving_castle", moveX: 145, moveY: 0, speed: 2.05 },
        // Battlement tower
        { x: 895, y: 365, w: 220, h: 58, style: "castle" },
        // High sky pillar (double jump)
        { x: 1190, y: 235, w: 115, h: 42, style: "castle_bridge" },
        // Vertical castle lift
        { x: 1385, y: 335, w: 105, h: 26, style: "moving_castle", moveX: 0, moveY: -135, speed: 2.05 },
        // Treasure Keep Bridge
        { x: 1575, y: 280, w: 295, h: 58, style: "castle" },
        // Shattered bridge stone
        { x: 1945, y: 262, w: 100, h: 32, style: "castle_bridge" },
        // Diagonal moving sky bridge
        { x: 2120, y: 248, w: 105, h: 26, style: "moving_castle", moveX: 140, moveY: -50, speed: 2.15 },
        // Royal staircase stone
        { x: 2435, y: 205, w: 120, h: 36, style: "castle_bridge" },
        // Grand Sky Castle Summit!
        { x: 2630, y: 175, w: 365, h: 82, style: "castle_summit" }
      ],
      waterfalls: [
        { x: 1070, y: 395, w: 32, h: 380 },
        { x: 2655, y: 215, w: 36, h: 540 }
      ],
      crystals: [
        { x: 210, y: 478 },
        { x: 430, y: 412 },
        { x: 675, y: 368 },
        { x: 1005, y: 295 },
        { x: 1248, y: 190 },
        { x: 1438, y: 165 },
        { x: 1630, y: 238 },
        { x: 1995, y: 218 },
        { x: 2255, y: 162 },
        { x: 2495, y: 160 },
        // Final castle crystal trio
        { x: 2690, y: 132 },
        { x: 2745, y: 112 },
        { x: 2800, y: 132 }
      ],
      coins: [
        { x: 330, y: 415 },
        { x: 525, y: 385 },
        { x: 830, y: 345 },
        { x: 1150, y: 265 },
        { x: 1530, y: 215 },
        { x: 1815, y: 238 },
        { x: 2085, y: 200 },
        { x: 2395, y: 165 }
      ],
      spikes: [
        { x: 985, y: 347, w: 46, h: 18 },
        { x: 1665, y: 262, w: 42, h: 18 }
      ],
      enemies: [
        { type: "knight", x: 915, y: 325, minX: 905, maxX: 1075, speed: 102, w: 36, h: 40 },
        { type: "orb", x: 1715, y: 185, minX: 1615, maxX: 1825, speed: 115, w: 30, h: 30, flying: true },
        { type: "knight", x: 1755, y: 240, minX: 1730, maxX: 1845, speed: 95, w: 36, h: 40 },
        { type: "orb", x: 2350, y: 148, minX: 2295, maxX: 2425, speed: 105, w: 30, h: 30, flying: true }
      ],
      chests: [
        { x: 1735, y: 244, w: 46, h: 36, opened: false, bonusCrystals: 3, bonusCoins: 6, label: "Royal Sky Treasure!" }
      ],
      decorSignposts: [],
      portal: { x: 2880, y: 65, w: 72, h: 110, kind: "castle_gate" }
    }
  };

  window.SkyLevels = {
    getLevel(num) {
      const def = LEVELS[num];
      return def ? cloneLevel(def) : null;
    },
    totalLevels: 3
  };
})();
