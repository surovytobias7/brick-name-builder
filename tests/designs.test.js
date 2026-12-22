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

test('overlaps along a cut edge: hairlines are the normal fit, a real overlap is found', async () => {
  const { checkPartsDesign } = await import('../src/designs/partsModel.js');
  const face = { id: 'face', type: 'wedgePlate', params: {}, color: 'tan', at: [0, 0, 0] };
  const brick = (at) => ({ id: 'b', type: 'brick', params: { w: 1, d: 1 }, color: 'tan', at });
  const overlaps = (at) => checkPartsDesign({ parts: [face, brick(at)], steps: [{ build: 1, add: ['face', 'b'] }] }).some((p) => p.startsWith('overlap'));
  // Less than a tenth of a stud (under a millimetre) into the cut edge: a fit, not a clash.
  assert.ok(!overlaps([-0.8, 0, 0.34]));
  // A quarter of a stud into it is a clash.
  assert.ok(overlaps([-0.6, 0, 0.25]));
  assert.ok(overlaps([-0.75, 0, 0]));
});

test('a piece only touching another, not clipped onto its studs, is reported', async () => {
  const { checkPartsDesign } = await import('../src/designs/partsModel.js');
  const { REINDEER } = await import('../src/designs/reindeer.js');
  // The back antler and its star moved a tenth of a stud backwards: its stud no longer
  // reaches into the front antler, although their boxes still touch.
  const back = (p) => (['antlerBackL', 'starL1'].includes(p.id) ? { ...p, at: [p.at[0], p.at[1], p.at[2] - 0.1] } : p);
  const problems = checkPartsDesign({ ...REINDEER, parts: REINDEER.parts.map(back) });
  assert.ok(problems.some((p) => p.includes('antlerBackL')), problems.join('; '));
});

test('a step naming an unknown piece is reported, not a crash', async () => {
  const { checkPartsDesign } = await import('../src/designs/partsModel.js');
  const face = { id: 'face', type: 'wedgePlate', params: {}, color: 'tan', at: [0, 0, 0] };
  const problems = checkPartsDesign({ parts: [face], steps: [{ build: 1, add: ['face', 'unknown'] }] });
  assert.deepEqual(problems, ['unknown piece unknown']);
});

test('left and right wedged bricks are told apart with their LDraw numbers', async () => {
  const { PART_TYPES, partKey } = await import('../src/designs/parts.js');
  const w = PART_TYPES.wedgedBrick;
  // Tip at +x, curved side at z = 0: the left one (29120).
  assert.equal(w.part({ cut: [1, 0] }), '29120');
  assert.equal(w.part({ cut: [0, 1] }), '29120');
  assert.equal(w.part({ cut: [0, 0] }), '29119');
  assert.notEqual(partKey('wedgedBrick', { cut: [1, 0] }), partKey('wedgedBrick', { cut: [0, 0] }));
});

test('one-page plans use the booklet texts that fit on one page, defaults elsewhere', async () => {
  const { onePageTexts } = await import('../src/lib/onePageTexts.js');
  const { EMPTY_CUSTOM } = await import('../src/lib/customText.js');
  const model = { label: 'Sob' };
  const base = { partsTitle: 'Potrebné dieliky', done: 'Hotovo!', foldHere: 'prelož' };
  const plain = { ...base, title: 'Sob', subtitle: '', dedication: '', backText: '', stepNotes: {} };
  assert.deepEqual(onePageTexts(model, base, undefined), plain);
  assert.deepEqual(onePageTexts(model, base, EMPTY_CUSTOM), plain);
  const own = onePageTexts(model, base, { ...EMPTY_CUSTOM, coverTitle: ' Sob pre Žofku ', dedication: 'Všetko najlepšie', finalCaption: 'Je hotový', backText: 'Postavené pre Leu', stepNotes: { 2: 'Pozor', 3: '  ' } });
  assert.equal(onePageTexts(model, base, { ...EMPTY_CUSTOM, coverSubtitle: 'a\nb\n\nc' }).subtitle, 'a b c');
  assert.deepEqual(own, { ...plain, title: 'Sob pre Žofku', dedication: 'Všetko najlepšie', done: 'Je hotový', backText: 'Postavené pre Leu', stepNotes: { 2: 'Pozor' } });
});

test('texts wrap into lines that fit, long words and own line breaks included', async () => {
  const { wrapLines } = await import('../src/lib/onePageTexts.js');
  const wrap = (s, w) => wrapLines(s, w, (x) => x.length);
  assert.deepEqual(wrap('jeden dva tri', 9), ['jeden dva', 'tri']);
  assert.deepEqual(wrap('a\nb', 9), ['a', 'b']);
  assert.deepEqual(wrap('ab nekonecneslovo x', 6), ['ab', 'nekone', 'cneslo', 'vo x']);
  for (const line of wrap('Spojku drž tak, aby výstupky mierili dopredu.', 12)) assert.ok(line.length <= 12, line);
});

test('a text too long for its line is cut with an ellipsis that still fits', async () => {
  const { clipText } = await import('../src/lib/onePageTexts.js');
  const len = (x) => x.length;
  assert.equal(clipText('Hotovo!', 7, len), 'Hotovo!');
  assert.equal(clipText('Hotovo, sobík', 7, len), 'Hotovo…');
  assert.equal(clipText('dva', 3, len, true), 'dv…');
});
