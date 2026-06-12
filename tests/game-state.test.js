const {
  createGameState,
  resetGame,
  endGame,
  levelUp,
  damageWarehouse,
  DEFAULTS,
} = require("../src/game-logic");

const { W, H } = DEFAULTS;

describe("createGameState", () => {
  it("returns an object with expected default fields", () => {
    const g = createGameState(W, H);
    expect(g.running).toBe(false);
    expect(g.over).toBe(false);
    expect(g.won).toBe(false);
    expect(g.time).toBe(DEFAULTS.SHIFT_LENGTH);
    expect(g.score).toBe(0);
    expect(g.health).toBe(DEFAULTS.INITIAL_HEALTH);
    expect(g.level).toBe(1);
    expect(g.wave).toBe(1);
    expect(g.gulls).toEqual([]);
    expect(g.bombs).toEqual([]);
  });

  it("turret is centred horizontally", () => {
    const g = createGameState(W, H);
    expect(g.turret.x).toBe(W / 2);
  });

  it("aim starts at screen centre", () => {
    const g = createGameState(W, H);
    expect(g.aim.x).toBe(W / 2);
    expect(g.aim.y).toBe(H / 2);
  });
});

describe("resetGame", () => {
  it("restores game to initial running state", () => {
    const g = createGameState(W, H);
    g.score = 999;
    g.hits = 50;
    g.health = 10;
    g.over = true;
    g.running = false;

    resetGame(g);

    expect(g.running).toBe(true);
    expect(g.over).toBe(false);
    expect(g.score).toBe(0);
    expect(g.hits).toBe(0);
    expect(g.health).toBe(DEFAULTS.INITIAL_HEALTH);
    expect(g.level).toBe(1);
    expect(g.spawnRate).toBe(DEFAULTS.INITIAL_SPAWN_RATE);
  });

  it("clears all entity arrays", () => {
    const g = createGameState(W, H);
    g.gulls = [1, 2, 3];
    g.bombs = [4, 5];
    g.particles = [6];
    resetGame(g);
    expect(g.gulls).toEqual([]);
    expect(g.bombs).toEqual([]);
    expect(g.particles).toEqual([]);
  });
});

describe("endGame", () => {
  it("returns summary when game ends as win", () => {
    const g = createGameState(W, H);
    g.running = true;
    g.hits = 10;
    g.misses = 5;
    g.bombsShot = 3;
    g.score = 500;
    g.level = 3;
    g.health = 80;

    const result = endGame(g, true);

    expect(g.running).toBe(false);
    expect(g.over).toBe(true);
    expect(g.won).toBe(true);
    expect(result.title).toBe("Shift Complete");
    expect(result.accuracy).toBe(72); // (10+3)/18 * 100
    expect(result.score).toBe(500);
  });

  it("returns summary when game ends as loss", () => {
    const g = createGameState(W, H);
    g.running = true;
    g.health = 0;

    const result = endGame(g, false);

    expect(g.won).toBe(false);
    expect(result.title).toBe("Warehouse Overrun");
  });

  it("returns null if game is already over (no double-end)", () => {
    const g = createGameState(W, H);
    g.over = true;
    expect(endGame(g, true)).toBeNull();
  });

  it("accuracy is 0 when no shots fired", () => {
    const g = createGameState(W, H);
    g.running = true;
    const result = endGame(g, true);
    expect(result.accuracy).toBe(0);
  });
});

describe("levelUp", () => {
  it("does not level up when hits < 7", () => {
    const g = createGameState(W, H);
    g.hits = 6;
    expect(levelUp(g)).toBe(false);
    expect(g.level).toBe(1);
  });

  it("levels up when hits reaches 7", () => {
    const g = createGameState(W, H);
    g.hits = 7;
    expect(levelUp(g)).toBe(true);
    expect(g.level).toBe(2);
    expect(g.wave).toBe(2);
  });

  it("levels up to 3 at 14 hits", () => {
    const g = createGameState(W, H);
    g.hits = 14;
    levelUp(g);
    expect(g.level).toBe(3);
  });

  it("caps wave at 9", () => {
    const g = createGameState(W, H);
    g.hits = 70; // level 11
    levelUp(g);
    expect(g.wave).toBe(9);
  });

  it("spawn rate decreases with level but never below 0.55", () => {
    const g = createGameState(W, H);
    g.hits = 100; // very high
    levelUp(g);
    expect(g.spawnRate).toBe(0.55);
  });

  it("does not level up when already at the correct level", () => {
    const g = createGameState(W, H);
    g.hits = 7;
    g.level = 2;
    expect(levelUp(g)).toBe(false);
  });

  it("adds a warning message on level up", () => {
    const g = createGameState(W, H);
    g.hits = 7;
    levelUp(g);
    expect(g.warnings.length).toBe(1);
    expect(g.warnings[0].text).toMatch(/Wave 2/);
  });
});

describe("damageWarehouse", () => {
  it("reduces health by the given amount", () => {
    const g = createGameState(W, H);
    damageWarehouse(g, 20, 400, 400);
    expect(g.health).toBe(DEFAULTS.INITIAL_HEALTH - 20);
  });

  it("health never goes below 0", () => {
    const g = createGameState(W, H);
    damageWarehouse(g, 9999, 400, 400);
    expect(g.health).toBe(0);
  });

  it("returns true when health drops to 0", () => {
    const g = createGameState(W, H);
    g.health = 5;
    expect(damageWarehouse(g, 10, 400, 400)).toBe(true);
  });

  it("returns false when health is still positive", () => {
    const g = createGameState(W, H);
    expect(damageWarehouse(g, 1, 400, 400)).toBe(false);
  });

  it("increases screen shake", () => {
    const g = createGameState(W, H);
    expect(g.screenShake).toBe(0);
    damageWarehouse(g, 5, 400, 400);
    expect(g.screenShake).toBe(8);
  });

  it("caps screen shake at 14", () => {
    const g = createGameState(W, H);
    g.screenShake = 10;
    damageWarehouse(g, 5, 400, 400);
    expect(g.screenShake).toBe(14);
  });

  it("adds a splat and a warning", () => {
    const g = createGameState(W, H);
    damageWarehouse(g, 5, 123, 456);
    expect(g.splats.length).toBe(1);
    expect(g.splats[0].x).toBe(123);
    expect(g.splats[0].y).toBe(456);
    expect(g.warnings.length).toBe(1);
    expect(g.warnings[0].text).toBe("Roof hit!");
  });
});
