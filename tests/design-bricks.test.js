import test from 'node:test';
import assert from 'node:assert/strict';
import { DESIGNS } from '../src/designs/data.js';
import { checkDesign, designModel } from '../src/designs/model.js';

const design = (id) => DESIGNS.find((d) => d.id === id);

/** Brick counts of one colour by size, e.g. { '1x2': 6, '2x6': 3 }. */
const bricksOf = (id, color) =>
  Object.fromEntries(
    designModel(design(id))
      .inventory.filter((i) => i.kind === 'brick' && i.color === color)
      .map((i) => [i.dims, i.count]),
  );

test('M: the reddish brown bricks are six 1x3', () => {
  assert.deepEqual(bricksOf('m', 'reddishbrown'), { '1x3': 6 });
});

test('LEA: the small pink bricks are six 1x1, the 2x2 stay', () => {
  assert.deepEqual(bricksOf('lea', 'pink'), { '1x1': 6, '2x2': 7 });
});

test('ARTUR: the short orange bricks are six 1x2, the bars three 2x6', () => {
  assert.deepEqual(bricksOf('artur', 'orange'), { '1x2': 6, '2x6': 3 });
});

test('the designs with split bricks can still be built', () => {
  for (const id of ['m', 'lea', 'artur']) assert.deepEqual(checkDesign(design(id)), [], id);
});
