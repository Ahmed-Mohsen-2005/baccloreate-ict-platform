import { describe, expect, it } from "vitest";
import { badRegion, correct, score, train, UNTRAINED, type Example } from "@/lib/tiny-model";

const examples: Example[] = [{ x: 0.1, y: 0.2, bad: false }, { x: 0.3, y: 0.1, bad: false }, { x: 0.8, y: 0.9, bad: true }, { x: 0.7, y: 0.7, bad: true }];

describe("the model visitors train", () => {
  it("learns separable examples and judges new ones", () => {
    const m = train(UNTRAINED, examples, 600);
    expect(correct(m, examples)).toBe(4);
    expect(score(m, 0.95, 0.95)).toBeGreaterThan(0.8);
    expect(score(m, 0.05, 0.05)).toBeLessThan(0.2);
  });
  it("shades exactly the side it calls bad", () => {
    const m = train(UNTRAINED, examples, 600);
    const region = badRegion(m);
    expect(region).toContainEqual([1, 1]);
    expect(region).not.toContainEqual([0, 0]);
    for (const [x, y] of region) expect(score(m, x, y)).toBeGreaterThan(0.4999);
    expect(badRegion({ a: 0, b: 0, c: -1 })).toEqual([]);
  });
});
