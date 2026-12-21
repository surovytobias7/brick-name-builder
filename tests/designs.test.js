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

test('the reindeer: nothing overlaps, every step adds new pieces, each sub-build holds together', async () => {
  const { REINDEER } = await import('../src/designs/reindeer.js');
  const { checkPartsDesign, partsDesignModel } = await import('../src/designs/partsModel.js');
  assert.deepEqual(checkPartsDesign(REINDEER), []);
  const m = partsDesignModel(REINDEER);
  const n = REINDEER.parts.length;
  assert.equal(m.totalPieces, n);
  assert.equal(m.inventory.reduce((n, i) => n + i.count, 0), n);
  assert.equal(m.steps.reduce((n, s) => n + s.current.length, 0), n);
  // The last step joins the head to the body and shows everything.
  assert.equal(m.steps.at(-1).current.length, 0);
  assert.equal(m.steps.at(-1).done.length, n);
  for (const s of m.steps.slice(0, -1)) assert.ok(s.current.length > 0);
});

test('checkPartsDesign catches overlapping pieces', async () => {
  const { REINDEER } = await import('../src/designs/reindeer.js');
  const { checkPartsDesign } = await import('../src/designs/partsModel.js');
  const extra = { id: 'x', type: 'brick', params: { w: 1, d: 2 }, color: 'red', at: [0, 0.4, 0] };
  const broken = { ...REINDEER, parts: [...REINDEER.parts, extra], steps: [...REINDEER.steps.slice(0, -1), { build: 1, add: ['x'] }, REINDEER.steps.at(-1)] };
  assert.ok(checkPartsDesign(broken).some((p) => p.startsWith('overlap')));
});

test('piece turns: a quarter turn about x points the studs to the front', async () => {
  const { turn, worldStuds } = await import('../src/designs/parts.js');
  assert.deepEqual(turn([0, 1, 0], [1, 0, 0]).map((v) => Math.round(v) + 0), [0, 0, 1]);
  const studs = worldStuds({ type: 'plate', params: { w: 4, d: 4 }, color: 'tan', at: [1, 4.8, 1.4], rot: [1, 0, 0] });
  assert.equal(studs.length, 16);
  for (const s of studs) assert.deepEqual(s.dir.map((v) => Math.round(v) + 0), [0, 0, 1]);
});

test('pieces whose boxes overlap but whose shapes only meet at a cut corner are fine', async () => {
  const { checkPartsDesign } = await import('../src/designs/partsModel.js');
  const { pieceContains } = await import('../src/designs/parts.js');
  const face = { id: 'face', type: 'wedgePlate', params: {}, color: 'tan', at: [1, 0, 0] };
  // A brick tucked under the face's cut-off corner: the boxes overlap, the shapes do not.
  const corner = { id: 'corner', type: 'brick', params: { w: 1, d: 1 }, color: 'tan', at: [0.7, -0.9, 1.4] };
  const design = { parts: [face, corner], steps: [{ build: 1, add: ['face', 'corner'] }] };
  assert.ok(!checkPartsDesign(design).some((p) => p.startsWith('overlap')));
  // Moved into the plate itself, it does overlap.
  const inside = { ...corner, at: [1.5, -0.9, 0.2] };
  assert.ok(checkPartsDesign({ parts: [face, inside], steps: design.steps }).some((p) => p.startsWith('overlap')));
  // A quarter turn is undone correctly when looking inside a piece.
  const turned = { ...face, rot: [1, 0, 0], at: [1, 0, 0] };
  assert.ok(pieceContains(turned, [3, 1.5, 0.2]));
  assert.ok(!pieceContains(turned, [1.2, 0.1, 0.2]));
});
