const {
  createGameState,
  getClosestTargetToAim,
  updateLock,
  pointerToGameCoords,
  Seagull,
  Bomb,
  DEFAULTS,
} = require("../src/game-logic");

const { W, H } = DEFAULTS;

describe("getClosestTargetToAim", () => {
  it("returns null when no entities exist", () => {
    const g = createGameState(W, H);
    expect(getClosestTargetToAim(g)).toBeNull();
  });

  it("returns the closest gull within range", () => {
    const g = createGameState(W, H);
    g.aim = { x: 400, y: 200 };

    const gull = { x: 420, y: 210, size: 30, alive: true };
    g.gulls.push(gull);

    const target = getClosestTargetToAim(g);
    expect(target).not.toBeNull();
    expect(target.type).toBe("gull");
    expect(target.entity).toBe(gull);
  });

  it("ignores gulls that are too far away (> 124)", () => {
    const g = createGameState(W, H);
    g.aim = { x: 400, y: 200 };

    g.gulls.push({ x: 700, y: 200, size: 30 });

    expect(getClosestTargetToAim(g)).toBeNull();
  });

  it("returns the closest bomb within range", () => {
    const g = createGameState(W, H);
    g.aim = { x: 400, y: 200 };

    const bomb = { x: 410, y: 205, radius: 10, alive: true };
    g.bombs.push(bomb);

    const target = getClosestTargetToAim(g);
    expect(target).not.toBeNull();
    expect(target.type).toBe("bomb");
    expect(target.entity).toBe(bomb);
  });

  it("prefers a closer bomb over a farther gull", () => {
    const g = createGameState(W, H);
    g.aim = { x: 400, y: 200 };

    g.gulls.push({ x: 500, y: 200, size: 30 }); // ~100 away
    const bomb = { x: 405, y: 202, radius: 10, alive: true }; // ~5 away
    g.bombs.push(bomb);

    const target = getClosestTargetToAim(g);
    expect(target.type).toBe("bomb");
  });

  it("prefers a closer gull over a farther bomb", () => {
    const g = createGameState(W, H);
    g.aim = { x: 400, y: 200 };

    const gull = { x: 402, y: 201, size: 30 };
    g.gulls.push(gull);
    g.bombs.push({ x: 490, y: 200, radius: 10, alive: true }); // ~90 away

    const target = getClosestTargetToAim(g);
    expect(target.type).toBe("gull");
  });
});

describe("updateLock", () => {
  it("increases lockAmount when target is nearby", () => {
    const g = createGameState(W, H);
    g.aim = { x: 400, y: 200 };
    g.gulls.push({ x: 405, y: 202, size: 30 });

    updateLock(g, 0.5);
    expect(g.lockAmount).toBeGreaterThan(0);
    expect(g.lockTarget).not.toBeNull();
  });

  it("decreases lockAmount when no target is nearby", () => {
    const g = createGameState(W, H);
    g.lockAmount = 0.8;
    g.aim = { x: 400, y: 200 };
    // no entities

    updateLock(g, 0.5);
    expect(g.lockAmount).toBeLessThan(0.8);
    expect(g.lockTarget).toBeNull();
  });

  it("clamps lockAmount to [0, 1]", () => {
    const g = createGameState(W, H);
    g.aim = { x: 400, y: 200 };
    g.gulls.push({ x: 401, y: 200, size: 30 });
    g.lockAmount = 0.99;

    // Large dt to push past 1
    updateLock(g, 10);
    expect(g.lockAmount).toBe(1);
  });

  it("lockAmount does not go below 0", () => {
    const g = createGameState(W, H);
    g.lockAmount = 0.01;
    updateLock(g, 10);
    expect(g.lockAmount).toBe(0);
  });

  it("awards tracking score when lock > 0.25 and target exists", () => {
    const g = createGameState(W, H);
    g.aim = { x: 400, y: 200 };
    g.gulls.push({ x: 401, y: 200, size: 30 });
    g.lockAmount = 0.5;

    const scoreBefore = g.score;
    updateLock(g, 1);
    expect(g.score).toBeGreaterThan(scoreBefore);
  });
});

describe("pointerToGameCoords", () => {
  it("maps canvas centre to game centre", () => {
    const rect = { left: 0, top: 0, width: 640, height: 360 };
    const coords = pointerToGameCoords(320, 180, rect, W, H);
    expect(coords.x).toBeCloseTo(W / 2, 1);
    expect(coords.y).toBeCloseTo(H / 2, 1);
  });

  it("maps top-left to (0, 0)", () => {
    const rect = { left: 100, top: 50, width: 640, height: 360 };
    const coords = pointerToGameCoords(100, 50, rect, W, H);
    expect(coords.x).toBeCloseTo(0, 1);
    expect(coords.y).toBeCloseTo(0, 1);
  });

  it("maps bottom-right to (W, H)", () => {
    const rect = { left: 0, top: 0, width: 640, height: 360 };
    const coords = pointerToGameCoords(640, 360, rect, W, H);
    expect(coords.x).toBeCloseTo(W, 1);
    expect(coords.y).toBeCloseTo(H, 1);
  });

  it("handles offset rect", () => {
    const rect = { left: 200, top: 100, width: 400, height: 200 };
    const coords = pointerToGameCoords(400, 200, rect, W, H);
    expect(coords.x).toBeCloseTo(W / 2, 1);
    expect(coords.y).toBeCloseTo(H / 2, 1);
  });
});
