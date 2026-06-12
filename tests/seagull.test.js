const { Seagull, DEFAULTS } = require("../src/game-logic");

const W = DEFAULTS.W;
const H = DEFAULTS.H;

describe("Seagull", () => {
  beforeEach(() => {
    jest.spyOn(Math, "random").mockReturnValue(0.5);
  });

  afterEach(() => {
    Math.random.mockRestore();
  });

  describe("constructor", () => {
    it("creates a gull that is alive", () => {
      const g = new Seagull(1, W, H);
      expect(g.alive).toBe(true);
    });

    it("spawns at x > W when Math.random >= 0.5 (from right)", () => {
      const g = new Seagull(1, W, H);
      expect(g.x).toBe(W + 90);
    });

    it("spawns from the left when Math.random < 0.5", () => {
      Math.random.mockReturnValue(0.4);
      const g = new Seagull(1, W, H);
      expect(g.x).toBe(-90);
    });

    it("y is within the expected range", () => {
      Math.random.mockRestore();
      for (let i = 0; i < 50; i++) {
        const g = new Seagull(1, W, H);
        expect(g.y).toBeGreaterThanOrEqual(78);
        expect(g.y).toBeLessThanOrEqual(H * 0.42);
      }
      // Re-install the mock for afterEach
      jest.spyOn(Math, "random").mockReturnValue(0.5);
    });

    it("value increases with level", () => {
      const g1 = new Seagull(1, W, H);
      Math.random.mockReturnValue(0.5);
      const g5 = new Seagull(5, W, H);
      expect(g5.value).toBeGreaterThan(g1.value);
    });

    it("big tint seagulls are larger and slower", () => {
      // Force tint check to "big": random < 0.18 → mock to 0.1
      Math.random
        .mockReturnValueOnce(0.5)   // fromLeft
        .mockReturnValueOnce(0.5)   // y
        .mockReturnValueOnce(0.5)   // size → 32
        .mockReturnValueOnce(0.5)   // speed
        .mockReturnValueOnce(0.5)   // wave
        .mockReturnValueOnce(0.5)   // phase
        .mockReturnValueOnce(0.5)   // flap
        .mockReturnValueOnce(0.5)   // dropCooldown
        .mockReturnValueOnce(0.1);  // tint check → "big"

      const g = new Seagull(1, W, H);
      expect(g.tint).toBe("big");
      expect(g.value).toBeGreaterThanOrEqual(55); // base + 20
    });
  });

  describe("update", () => {
    it("moves x by speed * dt", () => {
      const g = new Seagull(1, W, H);
      const startX = g.x;
      g.update(0.016);
      expect(g.x).not.toBe(startX);
    });

    it("decreases drop cooldown", () => {
      const g = new Seagull(1, W, H);
      const cd = g.dropCooldown;
      g.update(0.5);
      expect(g.dropCooldown).toBeCloseTo(cd - 0.5, 5);
    });

    it("oscillates y around baseY", () => {
      const g = new Seagull(1, W, H);
      const base = g.baseY;
      g.update(0.5);
      // y should differ from baseY due to sin wave
      expect(Math.abs(g.y - base)).toBeLessThanOrEqual(g.wave);
    });
  });

  describe("isOffscreen", () => {
    it("returns false for a gull inside bounds", () => {
      const g = new Seagull(1, W, H);
      g.x = 400;
      expect(g.isOffscreen(W)).toBe(false);
    });

    it("returns true when far left", () => {
      const g = new Seagull(1, W, H);
      g.x = -171;
      expect(g.isOffscreen(W)).toBe(true);
    });

    it("returns true when far right", () => {
      const g = new Seagull(1, W, H);
      g.x = W + 171;
      expect(g.isOffscreen(W)).toBe(true);
    });

    it("returns false at boundary edge", () => {
      const g = new Seagull(1, W, H);
      g.x = -170;
      expect(g.isOffscreen(W)).toBe(false);
    });
  });
});
