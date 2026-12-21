/** Seeded random helpers so generated demo data is identical on server and client. */
export function seeded(seed: number) {
  let s = seed;
  const rand = () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    rand,
    int: (min: number, max: number) => min + Math.floor(rand() * (max - min + 1)),
    pick: <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)],
    chance: (p: number) => rand() < p,
  };
}
