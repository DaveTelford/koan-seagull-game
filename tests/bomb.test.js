const { Bomb, DEFAULTS } = require("../src/game-logic");

const H = DEFAULTS.H;
const WAREHOUSE_TOP = H - 245;
const ROOF_HIT_Y = WAREHOUSE_TOP - 8;

describe("Bomb", () => {
  beforeEach(() => {
    jest.spyOn(Math, "random").mockReturnValue(0.5);
  });

  afterEach(() => {
    Math.random.mockRestore();
  });

  describe("constructor", () => {
    it("starts alive", () => {
      const b = new Bomb(400, 200, 100, 1);
      expect(b.alive).toBe(true);
    });

    it("stores initial position", () => {
      const b = new Bomb(300, 150, 0, 1);
      expect(b.x).toBe(300);
      expect(b.y).toBe(150);
    });

    it("has downward velocity", () => {
      const b = new Bomb(0, 0, 0, 1);
      expect(b.vy).toBeGreaterThan(0);
    });

    it("vy increases with game level", () => {
      const b1 = new Bomb(0, 0, 0, 1);
      Math.random.mockReturnValue(0.5); // reset for identical rng
      const b5 = new Bomb(0, 0, 0, 5);
      expect(b5.vy).toBeGreaterThan(b1.vy);
    });

    it("radius is within expected range", () => {
      Math.random.mockRestore();
      for (let i = 0; i < 50; i++) {
        const b = new Bomb(0, 0, 0, 1);
        expect(b.radius).toBeGreaterThanOrEqual(8);
        expect(b.radius).toBeLessThanOrEqual(12);
      }
      // Re-install the mock for afterEach
      jest.spyOn(Math, "random").mockReturnValue(0.5);
    });
  });

  describe("update", () => {
    it("moves downward", () => {
      const b = new Bomb(400, 100, 0, 1);
      const yBefore = b.y;
      b.update(0.016, ROOF_HIT_Y);
      expect(b.y).toBeGreaterThan(yBefore);
    });

    it("applies gravity to vy", () => {
      const b = new Bomb(400, 100, 0, 1);
      const vyBefore = b.vy;
      b.update(0.1, ROOF_HIT_Y);
      expect(b.vy).toBeCloseTo(vyBefore + 235 * 0.1, 5);
    });

    it("rotates over time", () => {
      // With mock random=0.5, spin = rand(-4,4) = 0, so use real random
      Math.random.mockRestore();
      // Create multiple bombs to ensure at least one has non-zero spin
      let rotated = false;
      for (let i = 0; i < 20; i++) {
        const b = new Bomb(400, 100, 0, 1);
        const rotBefore = b.rotation;
        b.update(0.1, ROOF_HIT_Y);
        if (b.rotation !== rotBefore) { rotated = true; break; }
      }
      expect(rotated).toBe(true);
      jest.spyOn(Math, "random").mockReturnValue(0.5);
    });

    it("dies when reaching roof hit zone", () => {
      const b = new Bomb(400, ROOF_HIT_Y - 1, 0, 1);
      b.vy = 1000; // ensure it crosses threshold
      b.update(0.1, ROOF_HIT_Y);
      expect(b.alive).toBe(false);
    });

    it("stays alive while above roof", () => {
      const b = new Bomb(400, 100, 0, 1);
      b.update(0.016, ROOF_HIT_Y);
      expect(b.alive).toBe(true);
    });
  });
});
