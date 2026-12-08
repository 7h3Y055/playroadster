// A route is read from the start to the finish. Each row lists left, centre and right.
const firstRoute = ['o.#', '..o', '#.o', '.#o', 'oo.', 'o.#', 'o#.', '.o#'];
export const laneNames = ['Left', 'Centre', 'Right'];

export function canDrive(row: string, from: number, to: number): boolean {
  return to >= 0 && to < 3 && Math.abs(to - from) <= 1 && row[to] !== '#';
}

// For each lane, keep the best route ending there. Only its last lane can
// affect which squares are reachable in the following row.
export function solveRoute(rows: string[], startLane = 1) {
  type Candidate = { tokens: number; path: number[] };
  let previous: (Candidate | undefined)[] = [];
  previous[startLane] = { tokens: 0, path: [] };
  for (const row of rows) {
    const next: (Candidate | undefined)[] = [];
    for (let to = 0; to < 3; to++) {
      previous.forEach((prior, from) => {
        if (!prior || !canDrive(row, from, to)) return;
        const tokens = prior.tokens + Number(row[to] === 'o');
        const incumbent = next[to];
        if (!incumbent || tokens > incumbent.tokens) {
          next[to] = { tokens, path: [...prior.path, to] };
        }
      });
    }
    previous = next;
  }
  return previous.reduce<Candidate | undefined>((best, item) =>
    item && (!best || item.tokens > best.tokens) ? item : best, undefined);
}

export function dailyRoute(day: string): string[] {
  let seed = Number(day.replaceAll('-', ''));
  function random(limit: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * limit);
  }
  const patterns = ['o.#', '#.o', 'o#.', '.#o', '#o.', '.o#', '.oo', 'oo.', 'o.o', '.o.', '.#.', '#..', '..#', '##o', 'o##'];
  for (let attempt = 0; attempt < 100; attempt++) {
    const rows = Array.from({ length: 8 }, () => patterns[random(patterns.length)]);
    const best = solveRoute(rows);
    // Demand a reachable finish, plenty of scoring opportunities and at
    // least one row where a visible token has to be passed up on a best route.
    if (best && best.tokens >= 5 && rows.filter(row => row.includes('o')).length > best.tokens) return rows;
  }
  return firstRoute.slice();
}
