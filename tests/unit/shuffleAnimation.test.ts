import { describe, it, expect } from "vitest";
import { buildShuffleKeyframes } from "@/lib/shuffle-animation";

const base = {
  centerX: 100,
  centerY: 200,
  travel: 88,
  xJitter: 7,
  rotateJitter: 5,
  duration: 2200,
  stagger: 55,
  cardCount: 5,
};

describe("buildShuffleKeyframes", () => {
  it("starts and ends every card at the deck centre", () => {
    for (let i = 0; i < base.cardCount; i++) {
      const k = buildShuffleKeyframes({ ...base, index: i });
      expect(k.x[0]).toBe(base.centerX);
      expect(k.y[0]).toBe(base.centerY);
      expect(k.rotate[0]).toBe(0);
      expect(k.scale[0]).toBe(1);
      expect(k.x.at(-1)).toBe(base.centerX);
      expect(k.y.at(-1)).toBe(base.centerY);
      expect(k.rotate.at(-1)).toBe(0);
      expect(k.scale.at(-1)).toBe(1);
    }
  });

  it("never jumps a full travel span between adjacent keyframes", () => {
    for (let i = 0; i < base.cardCount; i++) {
      const k = buildShuffleKeyframes({ ...base, index: i });
      for (let s = 1; s < k.y.length; s++) {
        expect(Math.abs(k.y[s] - k.y[s - 1])).toBeLessThanOrEqual(base.travel / 2 + 1);
      }
    }
  });

  it("is deterministic across repeated calls", () => {
    const a = buildShuffleKeyframes({ ...base, index: 2 });
    const b = buildShuffleKeyframes({ ...base, index: 2 });
    expect(a).toEqual(b);
  });

  it("mirrors odd cards against even cards", () => {
    const even = buildShuffleKeyframes({ ...base, index: 0 });
    const odd = buildShuffleKeyframes({ ...base, index: 1 });
    // Even cards crest upward first; odd cards start downward.
    expect(even.y[1]).toBeLessThan(base.centerY);
    expect(odd.y[1]).toBeGreaterThan(base.centerY);
  });

  it("fits every staggered card inside the whole beat", () => {
    for (let i = 0; i < base.cardCount; i++) {
      const k = buildShuffleKeyframes({ ...base, index: i });
      expect(k.delay + k.duration).toBeLessThanOrEqual(base.duration);
    }
  });

  it("keeps scale within a narrow, positive band", () => {
    for (let i = 0; i < base.cardCount; i++) {
      const k = buildShuffleKeyframes({ ...base, index: i });
      for (const s of k.scale) {
        expect(s).toBeGreaterThan(0.9);
        expect(s).toBeLessThanOrEqual(1);
      }
    }
  });
});
