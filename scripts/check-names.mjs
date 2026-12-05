// Checks a list of names in 2D and 3D at every size and baseplate, and prints a report.
//   node scripts/check-names.mjs [Name ...]
import { layoutName, STANDARD_PLATES, SIZES } from '../src/lib/layout.js';
import { floatingBricks } from '../src/lib/stability.js';

export const DEFAULT_NAMES = [
  // requested
  'Ada', 'Adriana', 'Peta', 'Petra', 'Iveta', 'Dusan',
  // well-known Slovak names (A–Z spelling)
  'Jakub', 'Samuel', 'Adam', 'Michal', 'Martin', 'Peter', 'Tomas', 'Lukas', 'Filip', 'Matej',
  'Jozef', 'Marek', 'Sofia', 'Ema', 'Nina', 'Viktoria', 'Natalia', 'Lucia', 'Maria', 'Zuzana',
];

const overlap2d = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Problems found in one layout (empty array = all good). */
export function checkModel(m) {
  const issues = [];
  if (!m.fits) return issues; // not fitting is reported separately, it is not a defect
  const pieces = m.plates[0].pieces;
  const name = m.name.trim();
  const letters = m.letters;
  if (letters.length !== name.replace(/ /g, '').length) issues.push('letter count');
  for (const l of letters) {
    if (!l.supported) issues.push(`unsupported ${l.char}`);
    else if (!l.pieces.length) issues.push(`empty letter ${l.char}`);
  }
  // overlaps (same layer for 3D)
  for (let i = 0; i < pieces.length; i++) {
    for (let j = i + 1; j < pieces.length; j++) {
      const a = pieces[i];
      const b = pieces[j];
      if ((a.z ?? 0) === (b.z ?? 0) && overlap2d(a, b)) {
        issues.push(`overlap at ${a.x},${a.y}${a.z !== undefined ? ` layer ${a.z}` : ''}`);
        i = pieces.length;
        break;
      }
    }
  }
  if (m.view === 'flat') {
    if (pieces.some((p) => p.x < 0 || p.y < 0 || p.x + p.w > m.bp.w || p.y + p.h > m.bp.h)) issues.push('piece off the baseplate');
  } else {
    if (pieces.some((p) => p.z === 0 && (p.x < 0 || p.x + p.w > m.bp.w))) issues.push('bottom layer off the baseplate');
    if (pieces.some((p) => p.y < 0 || p.y + p.h > m.bp.h)) issues.push('letters off the baseplate depth');
    const floating = floatingBricks(pieces).length;
    if (floating) issues.push(`${floating} floating bricks`);
    // joints: a seam (brick end touching the next brick) should not repeat on the next layer
    const seams = new Map();
    for (const p of pieces) {
      if (pieces.some((q) => q.z === p.z && q.x === p.x + p.w)) {
        const key = `${p.z}:${p.x + p.w}`;
        seams.set(key, true);
      }
    }
    let aligned = 0;
    for (const key of seams.keys()) {
      const [z, x] = key.split(':').map(Number);
      if (seams.has(`${z + 1}:${x}`)) aligned += 1;
    }
    if (aligned) issues.push(`${aligned} aligned joints`);
  }
  const counted = m.inventory.filter((i) => i.kind !== 'baseplate').reduce((n, i) => n + i.count, 0);
  if (counted !== m.totalPieces) issues.push('inventory does not add up');
  const noPart = m.inventory.filter((i) => !i.part && i.kind !== 'baseplate');
  if (noPart.length) issues.push(`no part number: ${noPart.map((i) => i.dims).join(',')}`);
  return issues;
}

export function checkName(name) {
  const report = { name, issues: [], auto: {} };
  for (const view of ['flat', 'volume']) {
    for (const size of SIZES) {
      for (const plate of [...STANDARD_PLATES, '16x96']) {
        const m = layoutName(name, { view, size, baseplate: plate });
        for (const issue of checkModel(m)) report.issues.push(`${view} ${size.toUpperCase()} ${plate}: ${issue}`);
      }
    }
    const auto = layoutName(name, { view, size: 'auto', baseplate: 'auto' });
    report.auto[view] = auto.fits ? `${auto.size.toUpperCase()} on ${auto.baseplate}, ${auto.totalPieces} pcs` : 'does not fit any standard baseplate';
  }
  return report;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('check-names.mjs')) {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_NAMES;
  let bad = 0;
  for (const name of names) {
    const r = checkName(name);
    const status = r.issues.length ? `✗ ${r.issues.length} issue(s)` : '✓';
    console.log(`${name.padEnd(9)} ${status.padEnd(14)} 2D: ${r.auto.flat.padEnd(32)} 3D: ${r.auto.volume}`);
    for (const i of r.issues.slice(0, 6)) console.log(`            - ${i}`);
    if (r.issues.length) bad += 1;
  }
  console.log(`\n${names.length - bad}/${names.length} names without issues`);
}
