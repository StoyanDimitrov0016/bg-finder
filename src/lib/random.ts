/**
 * A small deterministic generator (mulberry32): the same seed always gives the same numbers, so
 * a plate stays the same on every render and every player in a room is dealt the same game.
 */
export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A new seed, for a game nobody has dealt yet. */
export function newSeed() {
  return Math.floor(Math.random() * 2 ** 31);
}

/** A shuffled copy (Fisher-Yates). */
export function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = copy[i];
    const b = copy[j];
    if (a !== undefined && b !== undefined) {
      copy[i] = b;
      copy[j] = a;
    }
  }

  return copy;
}
