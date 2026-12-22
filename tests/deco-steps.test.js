import test from 'node:test';
import assert from 'node:assert/strict';
import { DESIGNS } from '../src/designs/data.js';
import { designModel } from '../src/designs/model.js';
import { DS } from '../src/designs/strings.js';
import { buildSteps } from '../src/lib/steps.js';
import { isBuilt, looseParts } from '../src/lib/decoParts.js';
import { pieceBox, piecesToBoxes, sceneBounds } from '../src/lib/isoRender.js';

const add = (map, key, n = 1) => map.set(key, (map.get(key) ?? 0) + n);
const sorted = (map) => [...map].sort(([a], [b]) => a.localeCompare(b));

test('a bouquet is a round plate, a stem and six flowers', () => {
  const parts = looseParts({ shape: 'bouquet', color: 'red' });
  assert.deepEqual(parts.map((p) => p.shape), ['roundplate', 'stem', ...Array(6).fill('flower')]);
  assert.ok(parts.slice(2).every((p) => p.color === 'red'));
  assert.equal(looseParts({ shape: 'sunflower', color: 'yellow' }).length, 2);
  assert.equal(looseParts({ shape: 'dial', color: 'mediumazure' }).length, 3);
  assert.equal(looseParts({ shape: 'heart', color: 'pink' }).length, 1);
});

test('the small steps and the single pieces use exactly the decorations of the piece list', () => {
  for (const d of DESIGNS) {
    const model = designModel(d);
    const steps = buildSteps(model);
    const shown = new Map();
    for (const s of steps.filter((x) => x.mini)) for (const p of s.current) add(shown, `${p.shape}:${p.color}`, s.times);
    for (const p of steps.at(-1).current) if (!isBuilt(p.shape)) add(shown, `${p.shape}:${p.color}`);
    const listed = new Map(model.inventory.filter((i) => i.kind === 'deco').map((i) => [`${i.shape}:${i.color}`, i.count]));
    assert.deepEqual(sorted(shown), sorted(listed), d.id);
    assert.equal([...listed.values()].reduce((a, b) => a + b, 0), model.decoCount, d.id);
    assert.equal(model.inventory.filter((i) => i.kind !== 'baseplate').reduce((n, i) => n + i.count, 0), model.totalPieces, d.id);
  }
});

test('bricks first, then the small steps, then all decorations go on the model', () => {
  for (const d of DESIGNS) {
    const model = designModel(d);
    const steps = buildSteps(model);
    const kinds = steps.map((s) => (s.mini ? 'mini' : s.place ? 'place' : 'brick'));
    assert.match(kinds.join(' '), /^(brick )+(mini )*place$/, d.id);
    const place = steps.at(-1);
    assert.equal(place.current.length, d.decorations.length, d.id);
    assert.equal(place.done, model.plates[0].pieces, d.id);
    // Every multi-piece decoration on the model is built, equal ones in one go.
    const built = new Map();
    for (const s of steps.filter((x) => x.mini && x.done.length === x.frame.length)) add(built, s.frame[0].of, s.times);
    const needed = new Map();
    for (const x of d.decorations) if (isBuilt(x.type)) add(needed, x.type);
    assert.deepEqual(sorted(built), sorted(needed), d.id);
  }
});

test('floating pieces stay inside the frame all steps of a decoration share', () => {
  for (const d of DESIGNS) {
    for (const s of buildSteps(designModel(d)).filter((x) => x.mini)) {
      const depth = s.frame[0].h;
      const boxes = piecesToBoxes(s.done, depth);
      assert.equal(boxes.length, 1);
      assert.equal(boxes[0].d, 0);
      const [a, b] = [sceneBounds(boxes), sceneBounds(piecesToBoxes(s.frame, depth))];
      assert.ok(a.minX >= b.minX && a.maxX <= b.maxX && a.minY >= b.minY && a.maxY <= b.maxY, `${d.id} ${s.frame[0].of}`);
    }
  }
});

test('every loose piece has a picture and a Slovak name', () => {
  const items = DESIGNS.flatMap((d) => designModel(d).inventory.filter((i) => i.kind === 'deco'));
  for (const item of items) {
    const b = sceneBounds([pieceBox(item)]);
    assert.ok(b.maxX - b.minX > 0.5 && b.maxY - b.minY > 0.5, item.key);
    assert.ok(!DS.pieceLabel(item).includes('undefined') && !DS.pieceLabel(item).endsWith(item.color), item.key);
    assert.equal(item.dims, item.shape === 'studtile' ? '2x2' : '1x1', item.key);
  }
  assert.equal(DS.pieceLabel({ kind: 'deco', shape: 'heart', color: 'pink' }), 'srdiečko, ružové');
  assert.equal(DS.pieceLabel({ kind: 'deco', shape: 'tap', color: 'black' }), 'kohútik, čierny');
  assert.equal(DS.pieceLabel({ kind: 'deco', shape: 'stem', color: 'stemgreen' }), 'stonka na kvety, tmavozelená');
});
