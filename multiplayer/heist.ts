// Pure rules shared by the connected game, visual guide and simulations.
// Actions 1..4 select a route. 6 and 7 spend a Double Cross in the sidecar or van.
export type Move = 1 | 2 | 3 | 4 | 6 | 7;
export type Agenda = { job: number; target: number };
export type Escape = {
  round: number;
  event: string;
  informant: number;
  offers: { name: string; seats: number; points: number }[];
};
export type Receipt =
  | { reason: "timeout" | "headcount" | "betrayed" | "collision"; points: 0 }
  | {
      reason: "paid";
      base: number;
      extra: number;
      penalty: number;
      points: number;
    };
export type Outcome = {
  receipts: Receipt[];
  routes: number[];
  points: number[];
  crossed: boolean[];
  exact: boolean[];
  stolen: boolean[];
  raid: number;
  holder: number;
  before: number;
  spent: boolean[];
  hot: boolean[];
};

export function escapePlan(
  created: number,
  turn: number,
  size: number,
): Escape {
  const round = ((turn - 1) % 5) + 1;
  const event = [
    "Split the loot",
    "Double Cross",
    ["Loose Lips", "Budget Cuts", "Witness Protection"][(created + turn) % 3],
    (created + turn) % 2 === 0 ? "Internal Affairs" : "No Honour Among Thieves",
    "Last Flight Out",
  ][round - 1];
  const double = round === 5 ? 2 : 1;
  return {
    round,
    event,
    informant: round < 3 ? -1 : (created + turn) % size,
    offers: [
      {
        name: "Motorbike",
        seats: event === "Budget Cuts" ? -1 : 1,
        points: 5 * double,
      },
      { name: "Sidecar", seats: 2, points: 3 * double },
      { name: "Van", seats: 3, points: 4 * double },
      { name: "Walk", seats: 0, points: 1 },
    ],
  };
}

// Private draws were frozen on admission, before the server assigned the start time.
export function assignment(
  draw: number,
  start: number,
  seat: number,
  size: number,
): Agenda {
  const index = (draw + start) % (5 * (size - 1));
  return { job: index % 5, target: (seat + 1 + Math.floor(index / 5)) % size };
}
export function patrol(plan: Escape, draw: number, start: number): number {
  if (plan.informant < 0) return 0;
  return plan.event === "Budget Cuts"
    ? 2 + ((draw + start) % 2)
    : 1 + ((draw + start) % 3);
}
export function canCross(plan: Escape, spent: boolean): boolean {
  return (
    plan.round >= 2 && (!spent || plan.event === "No Honour Among Thieves")
  );
}
// The offer card and the receipt share the same base payout.
export function rideValue(
  plan: Escape,
  ride: number,
  flagged: boolean,
  riders: number,
): number {
  if (ride === 1 && flagged) return plan.round === 5 ? 2 : 1;
  if (ride === 4 && plan.event === "Witness Protection" && riders === 1)
    return 6;
  return plan.offers[ride - 1].points;
}
export function resolveEscape(
  plan: Escape,
  moves: (Move | null)[],
  previous: Outcome | undefined,
  raid: number,
  start: number,
  draw: number,
): Outcome {
  const routes = moves.map((m) => (m && m > 4 ? m - 4 : (m ?? 0)));
  // Double Cross actions use route + 4.
  const crossed = moves.map((m, i) => {
    if (m !== 6 && m !== 7) return false;
    return canCross(plan, previous?.spent[i] ?? false);
  });
  const spent = crossed.map(
    (used, i) =>
      !!previous?.spent[i] ||
      (used && plan.event !== "No Honour Among Thieves"),
  );
  const riders = [0, 0, 0, 0, 0],
    thieves = [0, 0, 0, 0, 0];
  routes.forEach((ride, i) => {
    riders[ride]++;
    if (crossed[i]) thieves[ride]++;
  });
  const exact = routes.map(
    (ride) =>
      ride === 4 || (ride > 0 && plan.offers[ride - 1].seats === riders[ride]),
  );
  const stolen = routes.map(
    (ride, i) => exact[i] && crossed[i] && thieves[ride] === 1,
  );
  const receipts = routes.map((ride, i): Receipt => {
    if (!ride) return { reason: "timeout", points: 0 };
    if (!exact[i]) return { reason: "headcount", points: 0 };
    if (thieves[ride] === 1 && !crossed[i])
      return { reason: "betrayed", points: 0 };
    if (thieves[ride] > 1 && crossed[i])
      return { reason: "collision", points: 0 };
    const base = rideValue(plan, ride, !!previous?.hot[i], riders[ride]);
    const extra = stolen[i] ? 3 : 0;
    const penalty = ride === raid && ride !== 4 ? 2 : 0;
    return {
      reason: "paid",
      base,
      extra,
      penalty,
      points: Math.max(0, base + extra - penalty),
    };
  });
  const points = receipts.map((item) => item.points);
  const before =
    plan.round === 4 ? start % moves.length : (previous?.holder ?? -1);
  let holder = before;
  if (before >= 0) {
    const thief = stolen.findIndex(
      (won, i) => won && routes[i] === routes[before],
    );
    if (thief >= 0) holder = thief;
    else if (!exact[before]) {
      const escaped = routes.map((_, i) => i).filter((i) => points[i] > 0);
      holder = escaped.length
        ? escaped[(start + Math.floor(draw / 16)) % escaped.length]
        : -1;
    }
  }
  const hot = routes.map(
    (ride, i) => !!previous?.hot[i] || (ride === 1 && exact[i]),
  );
  return {
    routes,
    receipts,
    hot,
    points,
    crossed,
    exact,
    stolen,
    raid,
    holder,
    before,
    spent,
  };
}

export function jobLabel(task: Agenda, names: string[]): string {
  const target = names[task.target];
  return [
    "Bodyguard · Score in the same vehicle as " + target + " once",
    "Undercover · Get the headcount wrong with " + target + " once",
    "Lone Wolf · Escape alone twice, including solo walks",
    "Manipulator · Double-cross " + target + " successfully",
    "Opportunist · Score on three different routes",
  ][task.job];
}
export function jobProgress(
  task: Agenda,
  i: number,
  history: Outcome[],
): [number, number] {
  const target = task.target;
  const together = history.filter(
    (o) =>
      o.routes[i] > 0 && o.routes[i] < 4 && o.routes[i] === o.routes[target],
  );
  switch (task.job) {
    case 0:
      return [
        together.filter((o) => o.points[i] && o.points[target]).length,
        1,
      ];
    case 1:
      return [together.filter((o) => !o.exact[i]).length, 1];
    case 2:
      return [
        history.filter(
          (o) =>
            o.points[i] &&
            o.routes.filter((r) => r === o.routes[i]).length === 1,
        ).length,
        2,
      ];
    case 3:
      return [together.filter((o) => o.stolen[i]).length, 1];
    default:
      return [
        new Set(history.filter((o) => o.points[i]).map((o) => o.routes[i]))
          .size,
        3,
      ];
  }
}
export function payout(
  history: Outcome[],
  i: number,
  task?: Agenda,
): { total: number; bonus: number; gem: number } {
  const final = history.length === 5;
  const [count, need] = task ? jobProgress(task, i, history) : [0, 1];
  const bonus = final && count >= need ? 5 : 0;
  const gem = final && history[4].holder === i ? 5 : 0;
  return {
    total: history.reduce((sum, o) => sum + o.points[i], bonus + gem),
    bonus,
    gem,
  };
}
