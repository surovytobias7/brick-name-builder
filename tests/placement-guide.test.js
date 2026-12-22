import test from 'node:test';
import assert from 'node:assert/strict';
import { measurePlacement, placementGuide } from '../src/lib/placementGuide.js';
import { buildSteps } from '../src/lib/steps.js';
import { layoutName } from '../src/lib/layout.js';
import { baseplateBoxes, piecesToBoxes, project, sceneBounds } from '../src/lib/isoRender.js';
import { DESIGNS } from '../src/designs/data.js';
import { designModel, roundHasStud } from '../src/designs/model.js';

const design = (id) => designModel(DESIGNS.find((d) => d.id === id));
const measure = (model) => {
  const step = buildSteps(model)[0];
  return measurePlacement(model.plates[step.plate], step.current);
};
const studs = (list) => list.map((r) => r.studs);

/** The runs and the brick groups follow each other from edge to edge and fill the plate. */
function assertFillsPlate(m, width, label) {
  const parts = [...m.groups, ...m.across].sort((a, b) => a.from - b.from || a.to - b.to);
  let x = 0;
  for (const p of parts) {
    assert.equal(p.from, x, `${label}: no hole and no overlap at ${x}`);
    x = p.to;
  }
  assert.equal(x, width, `${label}: up to the right edge`);
  const free = m.across.reduce((n, r) => n + r.studs, 0);
  const bricks = m.groups.reduce((n, g) => n + g.to - g.from, 0);
  assert.equal(free + bricks, width, `${label}: gaps + bricks`);
}

test('LEA: free studs along the row and from the front edge', () => {
  const m = measure(design('lea'));
  // L 3..8, E 10..13, A 15..16 and 19..20 on 24 studs
  assert.deepEqual(studs(m.across), [3, 1, 1, 2, 3]);
  assert.deepEqual(m.groups, [{ from: 3, to: 9 }, { from: 10, to: 14 }, { from: 15, to: 17 }, { from: 19, to: 21 }]);
  assert.deepEqual(m.depth.map((r) => [r.kind, r.studs]), [['front', 2]]);
  assertFillsPlate(m, 24, 'LEA');
});

test('M: two legs on two joined plates', () => {
  const m = measure(design('m'));
  assert.deepEqual(studs(m.across), [2, 5, 1]);
  assert.deepEqual(m.across.map((r) => r.kind), ['left', 'gap', 'right']);
  assert.deepEqual(studs(m.depth), [1]);
  assertFillsPlate(m, 12, 'M');
});

test('ARTUR: every gap of the nine bottom bricks', () => {
  const m = measure(design('artur'));
  assert.deepEqual(studs(m.across), [1, 2, 1, 2, 3, 4, 2, 3, 0]);
  assert.deepEqual(studs(m.depth), [3]);
  assertFillsPlate(m, 36, 'ARTUR');
});

test('round plate: only studs that exist are counted', () => {
  for (const [id, across] of [['i', [1, 1]], ['p-blue', [1, 5]]]) {
    const m = measure(design(id));
    assert.deepEqual(studs(m.across), across, id);
    assert.deepEqual(studs(m.depth), [3], id);
    for (const r of [...m.across, ...m.depth]) {
      assert.equal(r.cells.length, r.studs);
      for (const [x, y] of r.cells) assert.ok(roundHasStud(x, y), `${id}: stud ${x},${y}`);
    }
  }
  // Further back the row is shorter: 6 studs, so a 2-wide brick at x = 2 has one stud on its left.
  const plate = design('i').plates[0];
  const m = measurePlacement(plate, [{ kind: 'brick', x: 2, y: 1, z: 0, w: 2, h: 1 }]);
  assert.deepEqual(studs(m.across), [1, 3]);
});

test('generated names, standing letters: gaps and bricks fill the plate', () => {
  for (const name of ['MIA', 'I', 'TOM', 'WILLIAM']) {
    const model = layoutName(name, { view: 'volume', size: 'auto', baseplate: 'auto' });
    assert.ok(model.fits, name);
    const m = measure(model);
    assertFillsPlate(m, model.bp.w, name);
    const { y, h } = model.plates[0].pieces[0];
    assert.equal(m.depth[0].studs, model.bp.h - y - h, name);
  }
});

test('generated names, flat mosaic: the first letter from the left, front and back edge', () => {
  for (const name of ['MIA', 'TOM', 'JANA']) {
    const model = layoutName(name, { view: 'flat', size: 'm', baseplate: '48x48' });
    const m = measure(model);
    const first = model.letters[0].pieces;
    const x = Math.min(...first.map((p) => p.x));
    const width = Math.max(...first.map((p) => p.x + p.w)) - x;
    const top = Math.min(...first.map((p) => p.y));
    const bottom = Math.max(...first.map((p) => p.y + p.h));
    assert.deepEqual(m.across.map((r) => [r.kind, r.studs]), [['left', x]], name);
    assert.deepEqual(m.groups, [{ from: x, to: x + width }], name);
    assert.deepEqual(m.depth.map((r) => [r.kind, r.studs]), [['front', model.bp.h - bottom], ['back', top]], name);
    // The counted studs lead right up to a piece of the letter.
    const taken = (cx, cy) => first.some((p) => cx >= p.x && cx < p.x + p.w && cy >= p.y && cy < p.y + p.h);
    if (x) assert.ok(taken(x, m.across[0].cells.at(-1)[1]), name);
    assert.ok(taken(m.depth[0].cells[0][0], bottom - 1), name);
    assert.ok(taken(m.depth[1].cells[0][0], top), name);
  }
});

test('counted studs are free and lie on the plate', () => {
  const models = [...DESIGNS.map(designModel), ...['volume', 'flat'].map((view) => layoutName('MIA', { view, size: 'auto', baseplate: 'auto' }))];
  for (const model of models) {
    const step = buildSteps(model)[0];
    const plate = model.plates[step.plate];
    const m = measurePlacement(plate, step.current);
    for (const r of [...m.across, ...m.depth]) {
      assert.equal(new Set(r.cells.map(String)).size, r.studs);
      for (const [x, y] of r.cells) {
        assert.ok(x >= 0 && x < plate.w && y >= 0 && y < plate.h);
        assert.ok(!step.current.some((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h), `${model.name}: ${x},${y} is taken`);
      }
    }
  }
});

test('placementGuide: an overlay for the first step only', () => {
  const model = design('lea');
  const steps = buildSteps(model);
  const guide = placementGuide(model, steps[0]);
  assert.equal(typeof guide.draw, 'function');
  assert.ok(guide.points.length && guide.points.every((p) => p.length === 3 && p.every(Number.isFinite)));
  assert.equal(placementGuide(model, steps[1]), null);
  assert.equal(measurePlacement(model.plates[0], []), null);
});

/** Number pills the guide draws in a picture of this size, framed as renderBoxes does it. */
function drawnPills(model, width, height, pad) {
  const step = buildSteps(model)[0];
  const plate = model.plates[step.plate];
  const guide = placementGuide(model, step);
  const b = sceneBounds([...baseplateBoxes(plate), ...piecesToBoxes(plate.pieces, model.bp.h)]);
  for (const p of guide.points) {
    const [sx, sy] = project(...p);
    b.minX = Math.min(b.minX, sx);
    b.maxX = Math.max(b.maxX, sx);
    b.minY = Math.min(b.minY, sy);
    b.maxY = Math.max(b.maxY, sy);
  }
  const scale = Math.min((width - pad * 2) / (b.maxX - b.minX), (height - pad * 2) / (b.maxY - b.minY));
  const ox = (width - (b.maxX - b.minX) * scale) / 2 - b.minX * scale;
  const oy = (height - (b.maxY - b.minY) * scale) / 2 - b.minY * scale;
  const rects = [];
  const texts = [];
  const known = { canvas: { width, height }, roundRect: (x, y, w, h) => rects.push({ x, y, w, h }), fillText: (label) => texts.push(label) };
  const ctx = new Proxy(known, { get: (t, k) => t[k] ?? (() => {}), set: () => true });
  guide.draw(ctx, {
    S: (x, y, d) => {
      const [sx, sy] = project(x, y, d);
      return [ox + sx * scale, oy + sy * scale];
    },
    scale,
    line: 1,
  });
  return { rects: rects.filter((_, i) => i % 2 === 0), texts };
}

test('numbers: all drawn, never overlapping and inside the picture, big and tiny', () => {
  const names = ['MIA', 'I', 'TOM', 'WILLIAM', 'ANNA MARIA', 'HANNAH', 'MAXIMILIAN'];
  const generated = names.flatMap((n) => ['volume', 'flat'].flatMap((view) => ['s', 'auto'].map((size) => layoutName(n, { view, size, baseplate: size === 's' ? '16x96' : 'auto' })))).filter((m) => m.fits);
  assert.ok(generated.length > 20);
  for (const model of [...DESIGNS.map(designModel), ...generated]) {
    const m = measure(model);
    const expected = [...m.depth.filter((r) => r.studs), ...m.across.filter((r) => r.studs || r.kind === 'left')].map((r) => String(r.studs));
    for (const [w, h, pad] of [[1600, 900, 10], [370, 300, 9], [300, 370, 9], [900, 400, 9], [197, 160, 5]]) {
      const { rects, texts } = drawnPills(model, w, h, pad);
      const label = `${model.name} ${model.view} ${model.size} ${w}x${h}`;
      assert.deepEqual(texts, expected, label);
      rects.forEach((a, i) => {
        assert.ok(a.x >= -1 && a.y >= -1 && a.x + a.w <= w + 1 && a.y + a.h <= h + 1, `${label}: ${texts[i]} is cut off`);
        for (const b of rects.slice(i + 1)) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${label}: numbers overlap`);
      });
    }
  }
});
