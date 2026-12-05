// Structural check for standing (3D) letters: every brick must be connected to the
// baseplate through bricks it actually clutches. Two bricks are connected only when
// they are in neighbouring layers and overlap — bricks side by side in the same
// layer do not hold each other.

/** Bricks of one baseplate row that have no path down to the baseplate. */
export function floatingBricks(pieces) {
  const bricks = pieces.filter((p) => p.kind === 'brick');
  const overlaps = (a, b) => a.y === b.y && Math.abs(a.z - b.z) === 1 && a.x < b.x + b.w && b.x < a.x + a.w;
  const held = new Set(bricks.filter((b) => b.z === 0));
  const queue = [...held];
  while (queue.length) {
    const cur = queue.pop();
    for (const b of bricks) {
      if (!held.has(b) && overlaps(cur, b)) {
        held.add(b);
        queue.push(b);
      }
    }
  }
  return bricks.filter((b) => !held.has(b));
}
