const { rand, clamp, distance, easeOutCubic } = require("../src/game-logic");

// ---------------------------------------------------------------------------
// rand
// ---------------------------------------------------------------------------
describe("rand(min, max)", () => {
  it("returns a value within [min, max)", () => {
    for (let i = 0; i < 200; i++) {
      const v = rand(5, 10);
      expect(v).toBeGreaterThanOrEqual(5);
      expect(v).toBeLessThan(10);
    }
  });

  it("returns min when Math.random() returns 0", () => {
    jest.spyOn(Math, "random").mockReturnValue(0);
    expect(rand(3, 7)).toBe(3);
    Math.random.mockRestore();
  });

  it("approaches max when Math.random() approaches 1", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.9999);
    expect(rand(0, 100)).toBeCloseTo(99.99, 1);
    Math.random.mockRestore();
  });

  it("handles negative ranges", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.5);
    expect(rand(-10, -2)).toBeCloseTo(-6, 5);
    Math.random.mockRestore();
  });
});

// ---------------------------------------------------------------------------
// clamp
// ---------------------------------------------------------------------------
describe("clamp(value, min, max)", () => {
  it("returns value when within range", () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it("clamps to min", () => {
    expect(clamp(-3, 0, 10)).toBe(0);
  });

  it("clamps to max", () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it("handles equal min and max", () => {
    expect(clamp(42, 5, 5)).toBe(5);
  });

  it("handles negative range", () => {
    expect(clamp(-50, -20, -5)).toBe(-20);
    expect(clamp(-1, -20, -5)).toBe(-5);
  });
});

// ---------------------------------------------------------------------------
// distance
// ---------------------------------------------------------------------------
describe("distance(a, b)", () => {
  it("returns 0 for same point", () => {
    expect(distance({ x: 3, y: 4 }, { x: 3, y: 4 })).toBe(0);
  });

  it("calculates Euclidean distance", () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  it("is commutative", () => {
    const a = { x: 1, y: 2 };
    const b = { x: 7, y: 9 };
    expect(distance(a, b)).toBeCloseTo(distance(b, a), 10);
  });

  it("handles negative coordinates", () => {
    expect(distance({ x: -3, y: -4 }, { x: 0, y: 0 })).toBe(5);
  });
});

// ---------------------------------------------------------------------------
// easeOutCubic
// ---------------------------------------------------------------------------
describe("easeOutCubic(t)", () => {
  it("returns 0 at t=0", () => {
    expect(easeOutCubic(0)).toBe(0);
  });

  it("returns 1 at t=1", () => {
    expect(easeOutCubic(1)).toBe(1);
  });

  it("is monotonically increasing on [0,1]", () => {
    let prev = -1;
    for (let t = 0; t <= 1; t += 0.05) {
      const v = easeOutCubic(t);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });

  it("returns 0.875 at t=0.5", () => {
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875, 5);
  });
});
