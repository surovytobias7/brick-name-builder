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
