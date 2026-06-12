/**
 * Pure game-logic helpers and entity classes extracted from the inline
 * <script> in index.html so they can be unit-tested in isolation.
 *
 * index.html still works stand-alone – this file is consumed only by
 * the test suite.
 */

// ---------------------------------------------------------------------------
// Utility helpers
// ---------------------------------------------------------------------------

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

// ---------------------------------------------------------------------------
// Default world constants (match index.html defaults)
// ---------------------------------------------------------------------------

const DEFAULTS = Object.freeze({
  W: 1280,
  H: 720,
  SHIFT_LENGTH: 90,
  INITIAL_HEALTH: 120,
  INITIAL_SPAWN_RATE: 1.25,
});

// ---------------------------------------------------------------------------
// Entity classes
// ---------------------------------------------------------------------------

class Seagull {
  constructor(gameLevel, W, H) {
    const fromLeft = Math.random() < 0.5;
    this.x = fromLeft ? -90 : W + 90;
    this.y = rand(78, H * 0.42);
    this.baseY = this.y;
    this.size = rand(25, 39);
    this.speed = (fromLeft ? 1 : -1) * rand(102, 158 + gameLevel * 12);
    this.wave = rand(12, 48);
    this.phase = rand(0, Math.PI * 2);
    this.flap = rand(0, Math.PI * 2);
    this.alive = true;
    this.value = Math.round(35 + this.size + gameLevel * 3);
    this.dropCooldown = rand(1.4, 3.1);
    this.hasDroppedRecently = false;
    this.tint = Math.random() < 0.18 ? "big" : "normal";
    if (this.tint === "big") {
      this.size *= 1.18;
      this.speed *= 0.82;
      this.value += 20;
    }
  }

  update(dt) {
    this.x += this.speed * dt;
    this.phase += dt * 2.5;
    this.flap += dt * 12;
    this.y = this.baseY + Math.sin(this.phase) * this.wave;
    this.dropCooldown -= dt;
  }

  isOffscreen(W) {
    return this.x < -170 || this.x > W + 170;
  }
}

class DeadGull {
  constructor(gull) {
    this.x = gull.x;
    this.y = gull.y;
    this.size = gull.size;
    this.vx = gull.speed * 0.28;
    this.vy = -90;
    this.gravity = 620;
    this.angle = 0;
    this.spin = rand(-7, 7) || 4;
    this.life = 2.2;
    this.maxLife = 2.2;
    this.dir = gull.speed > 0 ? 1 : -1;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += this.gravity * dt;
    this.angle += this.spin * dt;
    this.life -= dt;
  }

  isGone(H) {
    return this.life <= 0 || this.y > H + 120;
  }
}

class Bomb {
  constructor(x, y, vx, gameLevel) {
    this.x = x;
    this.y = y;
    this.vx = vx * 0.05 + rand(-16, 16);
    this.vy = rand(112, 148) + gameLevel * 5;
    this.gravity = 235;
    this.radius = rand(8, 12);
    this.alive = true;
    this.rotation = rand(0, Math.PI * 2);
    this.spin = rand(-4, 4);
  }

  update(dt, roofHitY) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += this.gravity * dt;
    this.rotation += this.spin * dt;

    if (this.y >= roofHitY) {
      this.alive = false;
    }
  }
}

// ---------------------------------------------------------------------------
// Game-state factory
// ---------------------------------------------------------------------------

function createGameState(W, H) {
  const WAREHOUSE_TOP = H - 245;
  const ROOF_PEAK_Y = WAREHOUSE_TOP - 52;

  return {
    running: false,
    over: false,
    won: false,
    time: DEFAULTS.SHIFT_LENGTH,
    score: 0,
    hits: 0,
    misses: 0,
    bombsShot: 0,
    health: DEFAULTS.INITIAL_HEALTH,
    level: 1,
    wave: 1,
    gulls: [],
    deadGulls: [],
    bombs: [],
    splats: [],
    particles: [],
    shots: [],
    warnings: [],
    spawnTimer: 0,
    spawnRate: DEFAULTS.INITIAL_SPAWN_RATE,
    lockAmount: 0,
    lockTarget: null,
    lastTime: 0,
    aim: { x: W / 2, y: H / 2 },
    turret: { x: W / 2, y: ROOF_PEAK_Y },
    screenShake: 0,
    muted: false,
    audioReady: false,
    audioCtx: null,
  };
}

// ---------------------------------------------------------------------------
// Pure game-logic functions (no DOM, no canvas)
// ---------------------------------------------------------------------------

function levelUp(game) {
  const nextLevel = Math.floor(game.hits / 7) + 1;
  if (nextLevel > game.level) {
    game.level = nextLevel;
    game.wave = Math.min(9, game.level);
    game.spawnRate = Math.max(0.55, 1.25 - game.level * 0.075);
    game.warnings.push({
      text: "Wave " + game.wave + " - gulls getting angrier",
      life: 1.8,
      maxLife: 1.8,
    });
    return true;
  }
  return false;
}

function damageWarehouse(game, amount, x, y) {
  game.health = clamp(game.health - amount, 0, 100);
  game.screenShake = Math.min(14, game.screenShake + 8);
  game.splats.push({ x, y, size: rand(22, 38), life: 8 });
  game.warnings.push({ text: "Roof hit!", life: 0.8, maxLife: 0.8 });
  return game.health <= 0;
}

function getClosestTargetToAim(game) {
  let best = null;
  let bestDist = Infinity;

  for (const gull of game.gulls) {
    const d = distance(game.aim, gull);
    const hitRadius = Math.max(48, gull.size * 1.45);
    if (d < bestDist && d < 124) {
      best = { type: "gull", entity: gull, x: gull.x, y: gull.y, hitRadius };
      bestDist = d;
    }
  }

  for (const bomb of game.bombs) {
    const d = distance(game.aim, bomb);
    const hitRadius = 38;
    if (d < bestDist && d < 100) {
      best = { type: "bomb", entity: bomb, x: bomb.x, y: bomb.y, hitRadius };
      bestDist = d;
    }
  }

  return best;
}

function updateLock(game, dt) {
  const target = getClosestTargetToAim(game);

  if (target) {
    game.lockTarget = target;
    const d = distance(game.aim, target);
    const closeness = clamp(1 - d / 90, 0, 1);
    game.lockAmount += dt * (0.75 + closeness * 2.2);
  } else {
    game.lockTarget = null;
    game.lockAmount -= dt * 1.2;
  }

  game.lockAmount = clamp(game.lockAmount, 0, 1);

  if (game.lockTarget && game.lockAmount > 0.25) {
    game.score += Math.floor(dt * 10 * game.lockAmount);
  }
}

function resetGame(game) {
  game.running = true;
  game.over = false;
  game.won = false;
  game.time = DEFAULTS.SHIFT_LENGTH;
  game.score = 0;
  game.hits = 0;
  game.misses = 0;
  game.bombsShot = 0;
  game.health = DEFAULTS.INITIAL_HEALTH;
  game.level = 1;
  game.wave = 1;
  game.gulls = [];
  game.deadGulls = [];
  game.bombs = [];
  game.splats = [];
  game.particles = [];
  game.shots = [];
  game.warnings = [];
  game.spawnTimer = 0.22;
  game.spawnRate = DEFAULTS.INITIAL_SPAWN_RATE;
  game.lockAmount = 0;
  game.lockTarget = null;
  game.screenShake = 0;
}

function endGame(game, won) {
  if (game.over) return null;
  game.running = false;
  game.over = true;
  game.won = won;

  const shots = game.hits + game.misses + game.bombsShot;
  const accuracy =
    shots > 0
      ? Math.round(((game.hits + game.bombsShot) / shots) * 100)
      : 0;

  return {
    title: won ? "Shift Complete" : "Warehouse Overrun",
    verdict: won
      ? "You kept the KOAN warehouse running. Seagull threat contained."
      : "The roof took too much damage. The gulls won this shift.",
    score: game.score,
    hits: game.hits,
    bombsShot: game.bombsShot,
    misses: game.misses,
    accuracy,
    level: game.level,
    healthRemaining: Math.ceil(game.health / 1.2),
  };
}

function pointerToGameCoords(clientX, clientY, rect, W, H) {
  const x = ((clientX - rect.left) / rect.width) * W;
  const y = ((clientY - rect.top) / rect.height) * H;
  return { x, y };
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

module.exports = {
  rand,
  clamp,
  distance,
  easeOutCubic,
  DEFAULTS,
  Seagull,
  DeadGull,
  Bomb,
  createGameState,
  levelUp,
  damageWarehouse,
  getClosestTargetToAim,
  updateLock,
  resetGame,
  endGame,
  pointerToGameCoords,
};
