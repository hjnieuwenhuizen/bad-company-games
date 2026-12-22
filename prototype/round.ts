// Round numbers track progress. Twist IDs determine vehicles and payouts.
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
  ["The tandem menace", "Two on the motorbike. Exactly two. Worth 6 each."],
  [
    "Witness protection",
    "One person in the van gets 7. Bring a witness and you both get zero.",
  ],
  [
    "The getaway parade",
    "Three in the sidecar for 6 each. The bike pays just 2. It’s a rental.",
  ],
];

// Rotation uses public, immutable room data. Rejoining clients reconstruct the same order.
function heistOrder(matchIndex: number, seed: number): number[] {
  if (matchIndex === 0) return [1, 2, 3, 4, 5];
  // Every other entry forms one set of three. Moving back one slot swaps sets.
  const cycle = [6, 7, 8, 2, 3, 4];
  const start =
    ((seed % 3) + (matchIndex - 1) * (cycle.length - 1)) % cycle.length;
  return [1, ...[0, 1, 2].map((i) => cycle[(start + 2 * i) % cycle.length]), 5];
}

function icebreaker(twist: number, name: string): string {
  const prompts = [
    "sell the crew on a van trip. Who’s coming?",
    "pick three friends you’d trust in a sidecar.",
    "promise the bike to someone. Do you mean it?",
    "pick a getaway partner. Ask for an alibi.",
    "can you convince everyone to leave the bike alone?",
    "who gets your spare helmet?",
    "explain why you deserve a whole van to yourself.",
    "recruit two people for a very small parade.",
  ];
  return name + ", " + prompts[twist - 1];
}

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
function offers(twist: number): Offer[] {
  const bike: Offer = { name: "Motorbike", seats: 1, points: 5 };
  const sidecar: Offer = { name: "Sidecar", seats: 2, points: 3 };
  const van: Offer = { name: "Van", seats: 3, points: 4 };
  const walk: Offer = { name: "Walk", seats: null, points: 1 };
  switch (twist) {
    case 2:
      sidecar.seats = 4;
      sidecar.points = 5;
      break;
    case 3:
      bike.points = 7;
      walk.points = 2;
      break;
    case 4:
      van.seats = 2;
      van.points = 5;
      break;
    case 5:
      sidecar.points = 6;
      break;
    case 6:
      bike.seats = 2;
      bike.points = 6;
      break;
    case 7:
      van.seats = 1;
      van.points = 7;
      break;
    case 8:
      sidecar.seats = 3;
      sidecar.points = 6;
      bike.points = 2;
      break;
  }
  return [bike, sidecar, van, walk];
}
function score(twist: number, picks: (Route | null)[]): number[] {
  const routes = offers(twist);
  return picks.map((pick) => {
    if (pick === null) return 0;
    const { seats, points } = routes[pick - 1];
    if (seats !== null && picks.filter((v) => v === pick).length !== seats)
      return 0;
    if (twist === 5 && pick === 4 && !picks.includes(1)) return 3;
    return points;
  });
}
