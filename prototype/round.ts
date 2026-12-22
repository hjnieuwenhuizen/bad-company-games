// Original rules, no proposed balance changes. Seat order is fixed for this study.
type Route = 1 | 2 | 3 | 4;
type Offer = { name: string; seats: number | null; points: number };
const crew = ["Ari", "Bo", "Cleo", "Dev", "Eli"];
const twists = [
  [
    "The usual suspects",
    "Fill a ride exactly or everyone on it gets zero. Walking always pays.",
  ],
  [
    "Clown college reunion",
    "The sidecar needs four people. Each gets 5. Yes, four.",
  ],
  ["Surge pricing", "Bike pays 7. Walking pays 2. The pavement has investors."],
  ["One of you is luggage", "Two in the van. Exactly two. Worth 5 each."],
  [
    "The last ferry",
    "Sidecar pays 6 each. If the bike stays empty, walkers get 3 instead of 1.",
  ],
];
const plans = [
  "Ari, Bo and Cleo agree on the van. Dev promises to walk. Eli called the bike.",
  "Ari wants four in the sidecar. Bo is asking who gets to breathe.",
  "Eli wants the bike again. Everyone suddenly loves a long walk.",
  "Ari offers Bo the front seat. Cleo says there’s room in the boot.",
  "Dev wants everyone off the bike. Eli is suspiciously quiet.",
];
const scripted: Route[][] = [
  [3, 3, 1, 4, 1],
  [2, 2, 2, 2, 1],
  [3, 3, 3, 4, 1],
  [3, 3, 1, 2, 2],
  [2, 2, 4, 4, 4],
];
function offers(round: number): Offer[] {
  return [
    { name: "Motorbike", seats: 1, points: round === 3 ? 7 : 5 },
    {
      name: "Sidecar",
      seats: round === 2 ? 4 : 2,
      points: round === 2 ? 5 : round === 5 ? 6 : 3,
    },
    { name: "Van", seats: round === 4 ? 2 : 3, points: round === 4 ? 5 : 4 },
    { name: "Walk", seats: null, points: round === 3 ? 2 : 1 },
  ];
}
function score(round: number, picks: (Route | null)[]): number[] {
  const routes = offers(round);
  return picks.map((pick) => {
    if (pick === null) return 0;
    const { seats, points } = routes[pick - 1];
    if (seats !== null && picks.filter((v) => v === pick).length !== seats)
      return 0;
    if (round === 5 && pick === 4 && !picks.includes(1)) return 3;
    return points;
  });
}
