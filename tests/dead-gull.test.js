const { DeadGull, DEFAULTS } = require("../src/game-logic");

const H = DEFAULTS.H;

function makeFakeGull(overrides = {}) {
  return {
    x: 400,
    y: 200,
    size: 30,
    speed: 130,
    ...overrides,
  };
}

describe("DeadGull", () => {
  describe("constructor", () => {
    it("inherits position and size from the source gull", () => {
      const gull = makeFakeGull();
      const dg = new DeadGull(gull);
      expect(dg.x).toBe(400);
      expect(dg.y).toBe(200);
      expect(dg.size).toBe(30);
    });

    it("derives horizontal velocity from gull speed", () => {
      const dg = new DeadGull(makeFakeGull({ speed: 100 }));
      expect(dg.vx).toBeCloseTo(28, 5);
    });

    it("starts with upward vertical velocity", () => {
      const dg = new DeadGull(makeFakeGull());
      expect(dg.vy).toBe(-90);
    });

    it("sets dir=1 for rightward gulls, dir=-1 for leftward", () => {
      expect(new DeadGull(makeFakeGull({ speed: 50 })).dir).toBe(1);
      expect(new DeadGull(makeFakeGull({ speed: -50 })).dir).toBe(-1);
    });

    it("life starts at 2.2", () => {
      const dg = new DeadGull(makeFakeGull());
      expect(dg.life).toBe(2.2);
      expect(dg.maxLife).toBe(2.2);
    });
  });

  describe("update", () => {
    it("applies gravity over time", () => {
      const dg = new DeadGull(makeFakeGull());
      const vyBefore = dg.vy;
      dg.update(0.1);
      expect(dg.vy).toBeCloseTo(vyBefore + 620 * 0.1, 5);
    });

    it("moves position", () => {
      const dg = new DeadGull(makeFakeGull());
      const xBefore = dg.x;
      dg.update(0.1);
      expect(dg.x).not.toBe(xBefore);
    });

    it("decreases life", () => {
      const dg = new DeadGull(makeFakeGull());
      dg.update(0.5);
      expect(dg.life).toBeCloseTo(1.7, 5);
    });

    it("rotates the dead gull", () => {
      const dg = new DeadGull(makeFakeGull());
      const angleBefore = dg.angle;
      dg.update(0.1);
      expect(dg.angle).not.toBe(angleBefore);
    });
  });

  describe("isGone", () => {
    it("returns false while life > 0 and within screen", () => {
      const dg = new DeadGull(makeFakeGull());
      expect(dg.isGone(H)).toBe(false);
    });

    it("returns true when life reaches 0", () => {
      const dg = new DeadGull(makeFakeGull());
      dg.life = 0;
      expect(dg.isGone(H)).toBe(true);
    });

    it("returns true when life is negative", () => {
      const dg = new DeadGull(makeFakeGull());
      dg.life = -0.1;
      expect(dg.isGone(H)).toBe(true);
    });

    it("returns true when fallen far below screen", () => {
      const dg = new DeadGull(makeFakeGull());
      dg.y = H + 121;
      expect(dg.isGone(H)).toBe(true);
    });

    it("returns false when y is exactly at boundary", () => {
      const dg = new DeadGull(makeFakeGull());
      dg.y = H + 120;
      expect(dg.isGone(H)).toBe(false);
    });
  });
});
