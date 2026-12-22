// A duel is two sealed ballots. The same functions drive worked examples and reveals.
type ContractVotes = Readonly<Record<string, number>>;
type ContractRoles = {
  first: number;
  duel: number;
  series: number;
  sellers: string[];
  buyers: string[];
};
type ContractScore = {
  sales: number;
  switched: number;
  guess?: number;
  exact: boolean;
  eligible: boolean;
  points: number;
};
function rosterFor(ids: readonly string[], turn: number): ContractRoles {
  const i = Math.floor((turn - 1) / 2),
    duel = i % ids.length,
    series = Math.floor(i / ids.length);
  const sellers = [
    ids[duel],
    ids[(duel + 1 + (series % (ids.length - 1))) % ids.length],
  ];
  return {
    first: 2 * i + 1,
    duel,
    series,
    sellers,
    buyers: ids.filter((id) => !sellers.includes(id)),
  };
}
function handKeys(series: number, side: number): [number, number] {
  const start = series * 4 + side * 2 + 1;
  return [start, start + 1];
}
function settle(
  roles: ContractRoles,
  pitch: ContractVotes,
  final: ContractVotes,
): ContractScore[] {
  const cast = roles.buyers.filter((id) => final[id]);
  return roles.sellers.map((id, side) => {
    const sales = cast.filter((b) => final[b] === side + 1);
    const switched = sales.filter((b) => pitch[b] === 2 - side).length;
    const eligible = pitch[id] != null,
      guess = final[id];
    const exact = cast.length > 0 && guess === sales.length;
    return {
      sales: sales.length,
      switched,
      eligible,
      guess,
      exact,
      points: eligible
        ? sales.length + Number(switched > 0) + Number(exact)
        : 0,
    };
  });
}
const powers: string[] = powerSource.trim().split(/[|\r\n]+/);
const penalties: string[] = clauseSource.trim().split(/[|\r\n]+/);
const exceptions = [
  "Free pass · Name one place where the catch won’t apply.",
  "Gift receipt · One willing friend can take the catch. What’s their bribe?",
  "Quiet hours · Pick one hour each day with no catch.",
  "Trial period · First use is free. What do you do with it?",
  "Escape clause · Invent a silly ritual to cancel one use of the catch.",
  "Fine print · Find a loophole in the exact wording. No new words.",
  "Family plan · Bring a friend who gets the power and shares the catch.",
  "Weekend deal · Ignore the catch on Sundays. Sell a perfect Sunday.",
  "Buyout · Put a price on skipping the catch once. Buyers haggle.",
  "Emergency use · One catch-free rescue. What counts as an emergency?",
  "Delay button · Postpone the catch for a day. Where will you hide?",
  "Double trouble · Double the power and the catch. Is it worth it?",
  "Limited edition · You get three uses in your life. Make them count.",
  "Witness clause · No catch when completely alone. Where will you go?",
  "Trade-in · Give up one hobby to cancel the catch. Pick the hobby.",
  "Secret identity · Your disguise stops the catch. What must you wear?",
  "Job perk · No catch while at work. Invent the perfect job.",
  "Guarantee · Offer the buyer a ridiculous consolation prize.",
  "Plus one · You can give the power away once. The catch stays with you.",
  "Time share · Six months on, six months off. Choose the best season.",
  "Public holiday · Create an annual day when the catch disappears.",
  "Charity clause · Skip the catch if it helps a stranger. Give an example.",
  "Return policy · Walk away after one use. What would tempt you back?",
  "Grand opening · No catch during a party. What are you celebrating?",
];
function fineStock(): number {
  try {
    const s = localStorage.getItem("bcg.offers");
    if (s && /^\d+$/.test(s) && +s < 120) return +s;
  } catch {}
  return Math.floor(Math.random() * 120);
}
function keepStock(t: RoomTable, n: number): void {
  try {
    localStorage.setItem(
      "bcg.offers",
      String((t.stock! + Math.ceil(n / 2)) % 120),
    );
  } catch {}
}
// Pair powers in matching tiers and shuffle the second column independently
// per room. Each block of 120 pairs consumes all 240 powers exactly once.
function powerPair(t: RoomTable, first: number): [number, number] {
  const pos = (t.stock! + (first - 1) / 2) % 120;
  const base = (pos % 3) * 80,
    i = Math.floor(pos / 3);
  const pair: [number, number] = [
    base + ((i * 17) % 40),
    base + 40 + ((i * 23 + (t.created % 40)) % 40),
  ];
  return (pos + t.created) % 2 === 0 ? pair : [pair[1], pair[0]];
}
function totalsFor(
  t: RoomTable,
  n: number,
  history: ReadonlyMap<number, ContractVotes>,
): number[] | null {
  const ids = orderSeats(t),
    totals = ids.map(() => 0);
  const start = Math.floor((n - 1) / (2 * t.size)) * 2 * t.size + 1;
  for (let turn = start; turn < n; turn += 2) {
    const before = history.get(turn),
      after = history.get(turn + 1);
    if (!before || !after) return null;
    const roles = rosterFor(ids, turn);
    settle(roles, before, after).forEach(
      (row, i) => (totals[ids.indexOf(roles.sellers[i])] += row.points),
    );
  }
  return totals;
}
