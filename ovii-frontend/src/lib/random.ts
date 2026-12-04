/**
 * Deterministic pseudo-random number in [0, 1) for decorative layouts.
 * Unlike Math.random() it returns the same value on the server and the
 * client, so animated backgrounds don't cause hydration mismatches.
 */
export function seededRandom(index: number, salt = 0): number {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
