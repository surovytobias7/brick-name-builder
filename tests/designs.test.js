import test from 'node:test';
import assert from 'node:assert/strict';
import { DESIGNS } from '../src/designs/data.js';
import { checkDesign, designModel } from '../src/designs/model.js';

test('every ready-made design can be built: no overlaps, nothing floating, decorations on free studs', () => {
  for (const d of DESIGNS) assert.deepEqual(checkDesign(d), [], d.id);
});

test('ready-made designs: 7 layers, piece list adds up', () => {
  assert.equal(DESIGNS.length, 7);
  for (const d of DESIGNS) {
    const m = designModel(d);
    assert.equal(m.layers, 7, d.id);
    const listed = m.inventory.filter((i) => i.kind !== 'baseplate').reduce((n, i) => n + i.count, 0);
    assert.equal(listed, m.totalPieces, d.id);
    assert.equal(m.inventory.filter((i) => i.kind === 'baseplate').reduce((n, i) => n + i.count, 0), d.bases.length, d.id);
  }
});

test('checkDesign catches a floating brick', () => {
  const d = DESIGNS[0];
  const broken = { ...d, bricks: [...d.bricks, { x: 0, y: 0, z: 5, w: 2, h: 2, color: 'red' }] };
  assert.ok(checkDesign(broken).some((p) => p.startsWith('floating')));
});

test('every booklet step only adds bricks that hold on to what is built', async () => {
  const { buildSteps } = await import('../src/lib/steps.js');
  const { layoutName } = await import('../src/lib/layout.js');
  const models = [
    ...DESIGNS.map(designModel),
    ...['s', 'm', 'l'].map((size) => layoutName('MW', { view: 'volume', size, baseplate: '48x48' })),
    ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].flatMap((ch) =>
      ['s', 'm', 'l'].map((size) => layoutName(ch, { view: 'volume', size, baseplate: '48x48' })),
    ),
  ];
  for (const model of models) assert.ok(model.totalPieces > 0, `${model.name} has no pieces`);
  const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const model of models) {
    for (const [i, step] of buildSteps(model).entries()) {
      // Everything built so far must hang together, starting from the bricks on the plate.
      const built = step.done.filter((x) => x.kind !== 'deco');
      const reached = new Set(built.filter((p) => p.z === 0));
      for (let grew = true; grew; ) {
        grew = false;
        for (const p of built) {
          if (!reached.has(p) && [...reached].some((q) => Math.abs(q.z - p.z) === 1 && overlaps(p, q))) {
            reached.add(p);
            grew = true;
          }
        }
      }
      const loose = built.find((p) => !reached.has(p));
      assert.ok(!loose, `${model.name} step ${i + 1}: brick at x${loose?.x} z${loose?.z} hangs in the air`);
    }
  }
});
