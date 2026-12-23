// Answer ids are 1-based. Zero always means a pass.
type LineSetup = { phrase: string; tag: string };
type LineVotes = Record<string, number>;
const lineSetups: LineSetup[] = setupSource
  .trim()
  .split(/\r?\n/)
  .map((row: string) => {
    const [phrase, tag] = row.split("|");
    return { phrase, tag };
  });
const lineCards: string[] = lineSource.trim().split(/[|\r\n]+/);
// Each pack has eight rows, one per setup. Reserve the first four cards
// in each row until their setup appears. The last four are wildcards.
function lineIndex(stock: number, n: number, size: number): number {
  const game = Math.floor((n - 1) / size);
  const pack = (stock + game) % 10;
  const row = (Math.floor(stock / 10) + ((n - 1) % size) * 3 + game * 5) % 8;
  return pack * 8 + row;
}
function lineSetup(stock: number, n: number, size: number): LineSetup {
  return lineSetups[lineIndex(stock, n, size)];
}
function lineOrder(ids: number[], seed: number): number[] {
  const result = [...ids];
  let state = seed >>> 0;
  for (let i = result.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
// Replay earlier hands from the same private seed on
// reconnect. Prefer unused options and never bring a revealed joke back.
function lineHand(
  stock: number,
  n: number,
  size: number,
  seat: number,
  seed: number,
  history: ReadonlyMap<number, LineVotes>,
): number[] {
  const series = Math.floor((n - 1) / size);
  const first = series * size + 1;
  const base = 64 * ((stock + series) % 10);
  const order = lineOrder(
    Array.from({ length: 64 }, (_, i) => i + base + 1),
    seed ^ Math.imul(first, 2654435761),
  );
  const shown = new Set<number>(),
    played = new Set<number>();
  const wild = new Set(order.filter((id) => (id - 1) % 8 >= 4));
  for (let turn = first; turn <= n; turn++) {
    const offset = lineIndex(stock, turn, size) * 8;
    const paired = order.filter((id) => id > offset && id <= offset + 4);
    if (turn - first !== seat) {
      const pool = order.filter((id) => wild.has(id) && !played.has(id));
      const hand = [paired[0]];
      for (const id of [...pool.filter((id) => !shown.has(id)), ...pool]) {
        if (hand.length === 4) break;
        if (!hand.includes(id)) hand.push(id);
      }
      if (turn === n) return lineOrder(hand, seed ^ Math.imul(n, 1013904223));
      for (const id of hand) shown.add(id);
    }
    for (const id of paired) wild.add(id);
    for (const id of Object.values(history.get(turn) ?? {}))
      if (id) played.add(id);
  }
  return [];
}
function linePoint(card: number | undefined, winner: number): number {
  return Number(winner > 0 && card === winner);
}
function lineScores(
  ids: string[],
  history: ReadonlyMap<number, LineVotes>,
  awards: Record<number, { card: number }>,
  n: number,
): { id: string; total: number }[] {
  const first = n - ((n - 1) % ids.length);
  return ids
    .map((id) => {
      let total = 0;
      for (let t = first; t <= n; t++)
        total += linePoint(history.get(t)?.[id], awards[t]?.card ?? 0);
      return { id, total };
    })
    .sort((a, b) => b.total - a.total);
}
