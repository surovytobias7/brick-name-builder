import test from 'node:test';
import assert from 'node:assert/strict';
import { REINDEER } from '../src/designs/reindeer.js';
import { PART_TYPES, partKey, partShape, pieceContains, solidBoxes, worldStuds } from '../src/designs/parts.js';
import { checkPartsDesign, partsDesignModel } from '../src/designs/partsModel.js';

test('the reindeer is made of exactly the 33 pieces of the real set', () => {
  const count = {};
  for (const p of REINDEER.parts) {
    const key = `${PART_TYPES[p.type].part(p.params)} ${p.color}`;
    count[key] = (count[key] ?? 0) + 1;
  }
  assert.deepEqual(count, {
    '6141 black': 5,
    '99207 darkblue': 1,
    '5841 darktan': 2,
    '30136 nougat': 3,
    '11609 pearlgold': 4,
    '79491 reddishbrown': 4,
    '3003 tan': 1,
    '70681 tan': 2,
    '3665 tan': 2,
    '29119 tan': 2,
    '29120 tan': 2,
    '3021 tan': 1,
    '51739 tan': 1,
    '1745 white': 1,
    '98138pr9981 white': 2,
  });
  assert.equal(REINDEER.parts.length, 33);
  // The parts list of the plan counts turned and mirrored copies of a part together.
  const listed = Object.fromEntries(partsDesignModel(REINDEER).inventory.map((i) => [`${i.part} ${i.color}`, i.count]));
  assert.deepEqual(listed, count);
});

test('the reindeer can be built: nothing overlaps, every step adds pieces that hold on', () => {
  assert.deepEqual(checkPartsDesign(REINDEER), []);
  const m = partsDesignModel(REINDEER);
  assert.equal(m.steps.reduce((n, s) => n + s.current.length, 0), 33);
  let done = 0;
  for (const s of m.steps) {
    assert.ok(s.current.length > 0 && s.current.length <= 4);
    done += s.current.length;
    assert.equal(s.done.length, done);
    assert.ok(s.done.every((p) => s.frame.includes(p)), 'the picture is framed on everything in it');
    // One build from the bottom to the top: no numbered bags.
    assert.equal(s.plate, 0);
  }
  assert.equal(m.steps.at(-1).done.length, 33);
  assert.equal(m.plates.length, 1);
  assert.equal(m.plates[0].pieces.length, 33);
});

test('checkPartsDesign reports a step that adds nothing', () => {
  const steps = [...REINDEER.steps, { stage: 3, add: [] }];
  assert.deepEqual(checkPartsDesign({ ...REINDEER, steps }), [`step ${steps.length} adds nothing`]);
});

test('turned and mirrored copies of the reindeer pieces are the same part', () => {
  assert.equal(partKey('palisade', { w: 1, d: 2 }), partKey('palisade', { w: 2, d: 1 }));
  assert.equal(partKey('curvedTop', { high: 'left' }), partKey('curvedTop', { high: 'right' }));
  assert.notEqual(partKey('invSlope', { d: 1 }), partKey('invSlope', { d: 2 }));
  for (const [type, params] of [['palisade', { w: 2, d: 1 }], ['palisade', { w: 1, d: 2 }], ['curvedTop', { high: 'left' }], ['curvedTop', { high: 'right' }], ['invSlope', { d: 1 }]]) {
    // Every solid stays inside the nominal box, every stud stands on top of it.
    const { size } = partShape(type, params);
    const piece = { type, params, at: [0, 0, 0] };
    for (const b of solidBoxes(piece)) for (let i = 0; i < 3; i++) assert.ok(b.min[i] >= -1e-9 && b.max[i] <= size[i] + 1e-9, type);
    for (const { c } of worldStuds(piece)) {
      assert.ok(pieceContains(piece, [c[0], c[1] - 0.05, c[2]]), type);
      assert.ok(!pieceContains(piece, [c[0], c[1] + 0.05, c[2]]), type);
    }
  }
});

test('the wedged slope is thin and cut at its tip, tall and full at its wide end', () => {
  for (const cut of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
    const piece = { type: 'wedgedBrick', params: { cut }, at: [0, 0, 0] };
    // Seen from the wide end (u = 0) to the tip (u = 2), v = 0 on the cut side.
    const inside = (u, y, v) => pieceContains(piece, [cut[0] ? u : 2 - u, y, cut[1] ? 1 - v : v]);
    assert.ok(inside(0.1, 0.75, 0.05) && inside(0.1, 0.75, 0.95));
    assert.ok(!inside(0.5, 0.2, 0.5), 'the wide half is raised by a plate');
    assert.ok(inside(1.2, 0.2, 0.5) && inside(1.7, 0.2, 0.9));
    assert.ok(!inside(1.7, 0.5, 0.9), 'the top bends down');
    assert.ok(!inside(1.7, 0.2, 0.5), 'the side is cut off');
    assert.ok(!inside(1.95, 0.1, 0.95));
  }
});
