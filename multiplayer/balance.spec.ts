// A reproducible model of table behaviour. The agents don't read opposing private cards.
import assert from "node:assert/strict";
import {
  assignment,
  escapePlan,
  resolveEscape,
  patrol,
  canCross,
  payout,
  type Move,
  type Outcome,
} from "./heist.ts";
let state = 15239;
function roll(n: number): number {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0;
  return Math.floor((state / 4294967296) * n);
}
function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = roll(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const games = 1000;
for (const size of [4, 5, 6, 7, 8]) {
  for (const mode of ["honest", "mixed", "walk", "bike", "chaos"]) {
    let wins = 0,
      flip = 0,
      zeros = 0,
      steals = 0,
      collisions = 0,
      swing = 0,
      total = 0,
      gemMoves = 0;
    const deals = Array(5).fill(0),
      successes = Array(5).fill(0);
    for (let k = 0; k < games; k++) {
      const created = roll(1e8);
      const history: Outcome[] = [];
      const jobs = Array.from({ length: size }, (_, i) =>
        assignment(roll(1e8), created + 7, i, size),
      );
      let oldLeader = -1;
      for (let n = 1; n <= 5; n++) {
        const start = created + (n === 1 ? 7 : roll(1e7));
        const plan = escapePlan(created, n, size);
        // Negotiate a legal, randomly ordered split. Some agents defect, or a single
        // test agent always walks/claims the bike after the deal. No simulated speech.
        const split: Move[] = [];
        for (const ride of shuffle([1, 2, 3] as Move[])) {
          const cap = plan.offers[ride - 1].seats;
          if (cap > 0 && split.length + cap <= size)
            for (let j = 0; j < cap; j++) split.push(ride);
        }
        while (split.length < size) split.push(4);
        const actions = shuffle(split).map((r, i): Move | null => {
          if (i === 0 && mode === "walk") return 4;
          if (i === 0 && mode === "bike")
            return plan.offers[0].seats > 0 ? 1 : 4;
          if (mode === "chaos" && roll(20) === 0) return null;
          if (mode === "chaos" || (mode !== "honest" && roll(10) === 0))
            r = (plan.offers[0].seats < 0 ? 2 + roll(3) : 1 + roll(4)) as Move;
          if (
            mode !== "honest" &&
            (r === 2 || r === 3) &&
            canCross(plan, !!history.at(-1)?.spent[i]) &&
            roll(100) < (n === 5 ? 65 : 28)
          )
            return (r + 4) as Move;
          return r;
        });
        const draw = roll(1e8);
        const o = resolveEscape(
          plan,
          actions,
          history.at(-1),
          patrol(plan, draw, start),
          start,
          draw,
        );
        history.push(o);
        if (o.before >= 0 && o.holder !== o.before) gemMoves++;
        for (let i = 0; i < size; i++) {
          assert(
            Number.isInteger(o.points[i]) &&
              o.points[i] >= 0 &&
              o.points[i] <= 11,
          );
          if (!o.exact[i]) assert.equal(o.points[i], 0);
          if (o.stolen[i]) steals++;
          if (o.exact[i] && o.crossed[i] && !o.stolen[i]) collisions++;
          if (o.points[i] === 0) zeros++;
        }
        if (n === 4) {
          const scores = jobs.map((_, i) => payout(history, i).total);
          oldLeader = scores.indexOf(Math.max(...scores));
        }
      }
      const scores = jobs.map((job, i) => {
        const p = payout(history, i, job);
        deals[job.job]++;
        successes[job.job] += p.bonus ? 1 : 0;
        assert.equal(
          p.total,
          history.reduce((s, o) => s + o.points[i], p.gem + p.bonus),
        );
        total += p.total;
        return p.total;
      });
      const high = Math.max(...scores);
      if (scores[0] === high)
        wins += 1 / scores.filter((s) => s === high).length;
      if (scores[oldLeader] < high) flip++;
      if (history.some((o) => o.stolen.some(Boolean))) swing++;
    }
    const pct = (num: number, den = games) => Math.round((100 * num) / den);
    console.log(
      size,
      mode,
      "win0%",
      pct(wins),
      "avg",
      +(total / (games * size)).toFixed(1),
      "zeros%",
      pct(zeros, games * 5 * size),
      "stealGame%",
      pct(swing),
      "steals",
      steals,
      "foiled",
      collisions,
      "gemMoves",
      gemMoves,
      "leadLost%",
      pct(flip),
      "jobs%",
      successes.map((s, i) => pct(s, deals[i])).join("/"),
    );
  }
}

// Counterfactual pairs. Keep seats, timing and jobs identical. One player secretly
// betrays their first eligible ride in the second run, with nobody else defecting.
for (const size of [4, 5, 6, 7, 8]) {
  const shares = [0, 0];
  let possible = 0;
  for (let k = 0; k < games; k++) {
    const created = roll(1e8);
    const crew = Array.from({ length: size }, (_, i) =>
      assignment(roll(1e8), created + 1, i, size),
    );
    const versions: Outcome[][] = [[], []];
    let used = false;
    for (let n = 1; n <= 5; n++) {
      const plan = escapePlan(created, n, size);
      const start = created + n;
      const slips = roll(1e8);
      const split: Move[] =
        size === 4 ? (roll(2) ? [3, 3, 3, 4] : [2, 2, 4, 4]) : [2, 2, 3, 3, 3];
      while (split.length < size) split.push(4);
      if (plan.event !== "Budget Cuts" && split.includes(4))
        split[split.indexOf(4)] = 1;
      shuffle(split);
      for (const [index, history] of versions.entries()) {
        if (
          index === 1 &&
          !used &&
          n > 1 &&
          (split[0] === 2 || split[0] === 3)
        ) {
          used = true;
          split[0] = split[0] === 2 ? 6 : 7;
        }
        history.push(
          resolveEscape(
            plan,
            split,
            history.at(-1),
            patrol(plan, slips, start),
            start,
            slips,
          ),
        );
      }
    }
    if (used) possible++;
    for (const [index, history] of versions.entries()) {
      const scores = crew.map((job, i) => payout(history, i, job).total);
      if (scores[0] === Math.max(...scores))
        shares[index] += 1 / scores.filter((s) => s === scores[0]).length;
    }
  }
  console.log(
    size,
    "paired honest / one betrayal win %",
    shares.map((s) => Math.round((s * 1000) / games) / 10).join(" / "),
    "eligible",
    possible,
  );
}
