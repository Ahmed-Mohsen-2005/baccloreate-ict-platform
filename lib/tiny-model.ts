/** A real two-input classifier (logistic regression), small enough to train on a phone while the visitor watches. */
export type Example = { x: number; y: number; bad: boolean };
export type Model = { a: number; b: number; c: number };
export const UNTRAINED: Model = { a: 0, b: 0, c: 0 };

/** How sure the model is that a message is bad, from 0 to 1. Inputs run from 0 to 1. */
export const score = (m: Model, x: number, y: number) => 1 / (1 + Math.exp(-(m.a * (x - 0.5) + m.b * (y - 0.5) + m.c)));

/** Gradient descent. The small penalty keeps the line steady when a few examples could be split in many ways. */
export function train(from: Model, examples: Example[], steps: number): Model {
  let { a, b, c } = from;
  const n = examples.length;
  if (n === 0) return UNTRAINED;
  for (let s = 0; s < steps; s++) {
    let da = 0, db = 0, dc = 0;
    for (const e of examples) {
      const miss = score({ a, b, c }, e.x, e.y) - Number(e.bad);
      da += miss * (e.x - 0.5); db += miss * (e.y - 0.5); dc += miss;
    }
    a -= 3 * (da / n + 0.004 * a); b -= 3 * (db / n + 0.004 * b); c -= 3 * (dc / n);
  }
  return { a, b, c };
}

export const correct = (m: Model, examples: Example[]) => examples.filter((e) => score(m, e.x, e.y) >= 0.5 === e.bad).length;

/** The part of the unit square the model calls bad, as polygon corners. */
export function badRegion(m: Model): [number, number][] {
  const side = ([x, y]: [number, number]) => m.a * (x - 0.5) + m.b * (y - 0.5) + m.c;
  const corners: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  return corners.flatMap((p, i) => {
    const q = corners[(i + 1) % 4]!;
    const sp = side(p), sq = side(q);
    const out: [number, number][] = sp > 0 ? [p] : [];
    if (sp > 0 !== sq > 0) { const k = sp / (sp - sq); out.push([p[0] + k * (q[0] - p[0]), p[1] + k * (q[1] - p[1])]); }
    return out;
  });
}
