import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutFlat, layoutVolume, splitRun } from '../src/lib/layout.js';
import { buildStaticPages, homeHead } from '../site/pages.js';

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test('splitRun uses the fewest standard pieces', () => {
  assert.deepEqual(splitRun(9, [6, 4, 3, 2, 1]), [6, 3]);
  assert.deepEqual(splitRun(10, [10, 8, 6, 4, 3, 2, 1]), [10]);
  assert.equal(splitRun(7, [8, 6, 4, 3, 2, 1]).reduce((a, b) => a + b), 7);
});

test('flat plates never overlap and stay on their baseplate', () => {
  for (const size of ['s', 'm', 'l']) {
    for (const bp of ['16x32', '32x32']) {
      const m = layoutFlat('CHRISTOPHER COLUMBUS', size, bp);
      for (const plate of m.plates) {
        plate.pieces.forEach((p, i) => {
          assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= plate.w && p.y + p.h <= plate.h, `${size} ${bp} piece off plate`);
          plate.pieces.slice(i + 1).forEach((q) => assert.ok(!overlaps(p, q), `${size} ${bp} overlap`));
        });
      }
    }
  }
});

test('same name always produces the same build', () => {
  assert.deepEqual(layoutFlat('Liam', 'm').inventory, layoutFlat('LIAM', 'm').inventory);
});

test('3D joints are staggered: no internal seam repeats on the next layer', () => {
  for (const size of ['s', 'm', 'l']) {
    const m = layoutVolume('MOW WHEN', size, '32x32');
    for (const plate of m.plates) {
      // An internal seam is where one brick ends and the next one in the same row starts.
      // Keyed by letter row (y) too: on deep baseplates the name wraps into several rows.
      const seams = (layer) => {
        const row = plate.pieces.filter((p) => p.z === layer);
        return new Set(row.filter((p) => row.some((q) => q.y === p.y && q.x === p.x + p.w)).map((p) => `${p.y}:${p.x + p.w}`));
      };
      const top = Math.max(...plate.pieces.map((p) => p.z));
      for (let z = 0; z < top; z++) {
        const below = seams(z);
        for (const x of seams(z + 1)) assert.ok(!below.has(x), `size ${size}: seam at row:x=${x} on layers ${z} and ${z + 1}`);
      }
    }
  }
});

test('unsupported characters leave an empty slot', () => {
  const m = layoutFlat('ÑA', 'm');
  assert.equal(m.letters.length, 2);
  assert.equal(m.letters[0].supported, false);
  assert.equal(m.letters[0].pieces.length, 0);
});

test('static pages exist in all three languages', () => {
  const pages = buildStaticPages();
  for (const f of ['popular-lego-names.html', 'nombres-lego-populares.html', 'popularne-mena-lego.html', 'meno-jakub-lego-3d.html', 'sitemap.xml', '404.html']) {
    assert.ok(pages[f], f);
  }
  assert.match(homeHead('sk').seo, /Generátor mien LEGO/);
});

test('3D letter sizes: S 5x7, M 7x7, L 14x14 (studs x layers)', async () => {
  const { sizeTable } = await import('../site/stats.js');
  assert.deepEqual(
    sizeTable().map((r) => [r.size, r.volStuds, r.layers]),
    [['S', 5, 7], ['M', 7, 7], ['L', 14, 14]],
  );
});

test('custom booklet text drops emoji and respects the length limit', async () => {
  const { cleanText, LIMITS } = await import('../src/lib/customText.js');
  assert.equal(cleanText('Všetko najlepšie 🎉!', 70), 'Všetko najlepšie !');
  assert.equal(cleanText('x'.repeat(900), LIMITS.note).length, LIMITS.note);
});

test('every design uses exactly one baseplate, letters side by side in one row', async () => {
  const { layoutName } = await import('../src/lib/layout.js');
  for (const view of ['flat', 'volume']) {
    const m = layoutName('LIAM', { view, size: 's', baseplate: '32x32' });
    assert.ok(m.fits);
    assert.equal(m.plates.length, 1);
    assert.equal(m.inventory.find((i) => i.kind === 'baseplate').count, 1);
    // One row: every piece sits on the same depth row (3D) / the same band (2D).
    const ys = m.plates[0].pieces.map((p) => p.y);
    if (view === 'volume') assert.equal(new Set(ys).size, 1);
    else assert.ok(Math.max(...m.plates[0].pieces.map((p) => p.y + p.h)) - Math.min(...ys) <= 5, 'one line of 5-stud letters');
    for (const p of m.plates[0].pieces) assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= 32 && p.y + p.h <= 32);
  }
});

test('short names are centred on the baseplate', async () => {
  const { layoutName } = await import('../src/lib/layout.js');
  const m = layoutName('LIAM', { view: 'volume', size: 's', baseplate: '16x32' });
  const xs = m.plates[0].pieces;
  const left = Math.min(...xs.map((p) => p.x));
  const right = 32 - Math.max(...xs.map((p) => p.x + p.w));
  assert.ok(Math.abs(left - right) <= 1, `left ${left} vs right ${right}`);
});

test('3D: only the bottom layer must fit; letter tops may overhang the edges', async () => {
  const { layoutName } = await import('../src/lib/layout.js');
  // T at L: 14-stud bar on a 6-stud stem. Two Ts need the stems + what lies between them.
  const tt = layoutName('TT', { view: 'volume', size: 'l', baseplate: '16x16' });
  assert.equal(tt.need.w, 21);
  assert.equal(tt.fits, false);
  const fits = layoutName('TT', { view: 'volume', size: 'l', baseplate: '16x21' });
  assert.ok(fits.fits);
  const bottom = fits.plates[0].pieces.filter((p) => p.z === 0);
  for (const p of bottom) assert.ok(p.x >= 0 && p.x + p.w <= 21, 'bottom layer stays on the plate');
  const all = fits.plates[0].pieces;
  assert.ok(Math.min(...all.map((p) => p.x)) < 0 && Math.max(...all.map((p) => p.x + p.w)) > 21, 'bars overhang both edges');
  // 2D has no overhang: everything lies on the plate.
  assert.equal(layoutName('TT', { view: 'flat', size: 'l', baseplate: '16x16' }).fits, false);
});

test('too-small baseplate is reported with suggestions', async () => {
  const { layoutName, suggestFixes } = await import('../src/lib/layout.js');
  const m = layoutName('TOBIAS', { view: 'volume', size: 'l', baseplate: '16x32' });
  assert.equal(m.fits, false);
  assert.equal(m.totalPieces, 0);
  const fix = suggestFixes('TOBIAS', { view: 'volume', size: 'l', baseplate: '16x32' });
  assert.equal(fix.size, 's');
  assert.equal(fix.baseplate, null); // even 48x48 is too narrow at L
  assert.equal(suggestFixes('TOBIAS', { view: 'flat', size: 'auto', baseplate: '16x32' }).baseplate, '48x48');
});

test('auto size picks the largest letters that fit; custom baseplates work', async () => {
  const { layoutName, plateSpec } = await import('../src/lib/layout.js');
  assert.equal(layoutName('LIAM', { view: 'volume', size: 'auto', baseplate: '16x32' }).size, 's');
  // LIAM at L stands on 63 studs (L and M have full-width bottoms): M on 48x48, L on a custom 16x64.
  assert.equal(layoutName('LIAM', { view: 'volume', size: 'auto', baseplate: '48x48' }).size, 'm');
  assert.equal(layoutName('LIAM', { view: 'volume', size: 'auto', baseplate: '16x64' }).size, 'l');
  assert.equal(layoutName('TOBIAS', { view: 'volume', size: 'auto', baseplate: '16x48' }).size, 'm');
  assert.equal(plateSpec('4x200'), null);
});

test('stored booklet texts: old format migrates, junk is cleaned', async () => {
  const { normalizeCustom, countCustom } = await import('../src/lib/customText.js');
  const old = normalizeCustom({ dedication: 'Pre Tobiasa', note: 'Ahoj!' });
  assert.equal(old.dedication, 'Pre Tobiasa');
  assert.equal(old.noteEnabled, true);
  assert.equal(old.tips, null);
  const junk = normalizeCustom({ tips: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], stepNotes: { 2: 'Pozor', x: 'bad', 3: '' } });
  assert.equal(junk.tips.length, 6);
  assert.deepEqual(junk.stepNotes, { 2: 'Pozor' });
  assert.equal(countCustom(junk), 2);
  assert.equal(countCustom(normalizeCustom(null)), 0);
});

test('3D: every brick of every letter is held (no floating bricks), all sizes', async () => {
  const { layoutVolume } = await import('../src/lib/layout.js');
  const { floatingBricks } = await import('../src/lib/stability.js');
  for (const size of ['s', 'm', 'l']) {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      const m = layoutVolume(ch, size, '48x96');
      assert.equal(floatingBricks(m.plates[0].pieces).length, 0, `${ch} at ${size.toUpperCase()} has floating bricks`);
    }
  }
});

test('popular Slovak names (and Ada, Adriana, Peta, Petra, Iveta, Dusan) build cleanly in 2D and 3D', async () => {
  const { DEFAULT_NAMES, checkName } = await import('../scripts/check-names.mjs');
  for (const name of DEFAULT_NAMES) {
    const report = checkName(name);
    assert.deepEqual(report.issues, [], `${name}: ${report.issues.join('; ')}`);
  }
});

test('colours: design styles use only the chosen palette; random is repeatable per seed', async () => {
  const { layoutName } = await import('../src/lib/layout.js');
  const { applyColors } = await import('../src/lib/colors.js');
  for (const view of ['flat', 'volume']) {
    const base = layoutName('TOBIAS', { view, size: 's', baseplate: '48x48' });
    assert.ok(base.fits && base.totalPieces > 20);
    assert.equal(applyColors(base, { mode: 'design', style: 'classic', palette: ['red', 'green', 'blue', 'yellow'] }), base);
    const palette = ['orange', 'purple', 'white'];
    for (const style of ['classic', 'random', 'layers', 'letters']) {
      const m = applyColors(base, { mode: 'design', style, palette, seed: 5 });
      assert.equal(m.totalPieces, base.totalPieces);
      assert.ok(Object.keys(m.byColor).every((c) => palette.includes(c)), `${view} ${style}`);
    }
    const letters = applyColors(base, { mode: 'design', style: 'letters', palette, seed: 1 });
    letters.letters.forEach((l, i) => assert.ok(l.pieces.every((p) => p.color === palette[i % 3])));
    const colorsOf = (seed) => applyColors(base, { mode: 'design', style: 'random', palette, seed }).plates[0].pieces.map((p) => p.color).join();
    assert.equal(colorsOf(7), colorsOf(7));
    assert.notEqual(colorsOf(7), colorsOf(8));
  }
});

test('colours: "my bricks" never uses more bricks of a colour than the user has', async () => {
  const { layoutName } = await import('../src/lib/layout.js');
  const { applyColors, pieceTypes, typeKey } = await import('../src/lib/colors.js');
  const base = layoutName('ANNA', { view: 'volume', size: 'm', baseplate: '32x32' });
  assert.ok(base.fits && base.totalPieces > 20);
  const types = pieceTypes(base);
  // Enough of every type except the first, which is one short.
  const stock = Object.fromEntries(types.map((t, i) => [t.key, { blue: Math.ceil(t.count / 2), yellow: t.count - Math.ceil(t.count / 2) - (i === 0 ? 1 : 0) }]));
  const m = applyColors(base, { mode: 'stock', stock });
  assert.equal(m.totalPieces, base.totalPieces);
  assert.equal(m.byColor.any, 1);
  const used = {};
  for (const p of m.plates[0].pieces) used[`${typeKey(p)}:${p.color}`] = (used[`${typeKey(p)}:${p.color}`] ?? 0) + 1;
  for (const [type, counts] of Object.entries(stock)) for (const [c, n] of Object.entries(counts)) assert.ok((used[`${type}:${c}`] ?? 0) <= n);
  assert.equal(applyColors(base, { mode: 'stock', stock: {} }).byColor.any, base.totalPieces);
});
