import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng, hash32 } from "../../src/data/rng.ts";

test("same seed gives the same sequence", () => {
  const a = createRng("v1/cspm"), b = createRng("v1/cspm");
  for (let i = 0; i < 1000; i++) assert.equal(a.next(), b.next());
});

test("different seeds diverge", () => {
  const a = createRng("v1/cspm"), b = createRng("v1/kspm");
  const same = Array.from({ length: 50 }, () => a.next() === b.next()).filter(Boolean).length;
  assert.ok(same < 2);
});

test("pinned values: a change here means every chart in the demo would change", () => {
  assert.equal(hash32("aran"), 2449873085);
  const r = createRng("v1/stability");
  assert.deepEqual([r.int(0, 999), r.int(0, 999), r.int(0, 999)], [201, 994, 479]);
});

test("helpers stay in range", () => {
  const r = createRng("range");
  for (let i = 0; i < 500; i++) {
    const n = r.int(3, 7); assert.ok(n >= 3 && n <= 7 && Number.isInteger(n));
    const f = r.float(1, 2, 2); assert.ok(f >= 1 && f <= 2);
  }
  const w = r.walk(100, 50, 0, 10, 0, 100);
  assert.equal(w.length, 100);
  assert.ok(w.every((v) => v >= 0 && v <= 100));
});

test("fork is deterministic and independent", () => {
  const a = createRng("root").fork("x"), b = createRng("root").fork("x"), c = createRng("root").fork("y");
  const av = a.next();
  assert.equal(av, b.next());
  assert.notEqual(av, c.next());
});
