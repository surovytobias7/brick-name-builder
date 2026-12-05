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
      const seams = (layer) => {
        const row = plate.pieces.filter((p) => p.z === layer);
        return new Set(row.filter((p) => row.some((q) => q.x === p.x + p.w)).map((p) => p.x + p.w));
      };
      const top = Math.max(...plate.pieces.map((p) => p.z));
      for (let z = 0; z < top; z++) {
        const below = seams(z);
        for (const x of seams(z + 1)) assert.ok(!below.has(x), `size ${size}: seam at x=${x} on layers ${z} and ${z + 1}`);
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
