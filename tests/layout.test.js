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

test('every design uses exactly one baseplate', async () => {
  const { layoutName } = await import('../src/lib/layout.js');
  for (const view of ['flat', 'volume']) {
    const m = layoutName('TOBIAS', { view, size: 'auto', baseplate: '32x32' });
    assert.equal(m.plates.length, 1);
    assert.equal(m.inventory.find((i) => i.kind === 'baseplate').count, 1);
    for (const p of m.plates[0].pieces) assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= 32 && p.y + p.h <= 32);
  }
});

test('too-small baseplate is reported with suggestions', async () => {
  const { layoutName, suggestFixes } = await import('../src/lib/layout.js');
  const m = layoutName('TOBIAS', { view: 'volume', size: 'l', baseplate: '16x32' });
  assert.equal(m.fits, false);
  assert.equal(m.totalPieces, 0);
  const fix = suggestFixes('TOBIAS', { view: 'volume', size: 'l', baseplate: '16x32' });
  assert.equal(fix.size, 'm');
  assert.ok(layoutName('TOBIAS', { view: 'volume', size: 'l', baseplate: fix.baseplate }).fits);
});

test('auto size picks the largest letters that fit; custom baseplates work', async () => {
  const { layoutName, plateSpec } = await import('../src/lib/layout.js');
  assert.equal(layoutName('LIAM', { view: 'volume', size: 'auto', baseplate: '16x32' }).size, 'm');
  // LIAM at L is 55 studs wide: too wide for one row on 48x48, fine on a custom 16x64.
  assert.equal(layoutName('LIAM', { view: 'volume', size: 'auto', baseplate: '48x48' }).size, 'm');
  assert.equal(layoutName('LIAM', { view: 'volume', size: 'auto', baseplate: '16x64' }).size, 'l');
  const wide = layoutName('TOBIAS', { view: 'volume', size: 'm', baseplate: '16x48' });
  assert.ok(wide.fits);
  assert.equal(wide.lines, 1);
  assert.equal(plateSpec('4x200'), null);
});

test('3D wraps into rows on a deep baseplate', async () => {
  const { layoutName } = await import('../src/lib/layout.js');
  const m = layoutName('TOBIAS', { view: 'volume', size: 'm', baseplate: '16x32' });
  assert.ok(m.fits);
  assert.equal(m.lines, 2);
  assert.equal(new Set(m.plates[0].pieces.map((p) => p.y)).size, 2);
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
