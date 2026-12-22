// Edition 6. Derive the scene, timers and totals from immutable room history.
type NewsPhase =
  "prep" | "handover" | "opening" | "breaking" | "vote" | "closed" | "result";
type NewsClock = { phase: NewsPhase; left: number };
const stories = scandalSource
  .trim()
  .split(/\r?\n/)
  .map((line: string) => line.split("|"));
const exhibits = evidenceSource.trim().split(/[|\r\n]+/);
const stages = [
  [
    "Press conference",
    "“First, I’d like to thank the one person who believed in me…”",
  ],
  ["Public apology", "“I’m sorry that you all found out this way…”"],
  ["Courtroom", "“Your Honour, the real crime here is…”"],
  ["Job interview", "“What this tells you about my leadership skills is…”"],
  ["Awards speech", "“I share this honour with the people who let it happen…”"],
  ["Campaign rally", "“Give me another four years and I promise…”"],
  ["Family meeting", "“Before anyone calls Gran, let me explain…”"],
  ["Sales pitch", "“For three easy payments, you too could…”"],
  ["Documentary", "“Looking back, the warning signs were there…”"],
  [
    "Emergency broadcast",
    "“Stay calm. Only the people in the front row need to…”",
  ],
  ["School assembly", "“When I was your age, I also dreamed of…”"],
  ["Sports interview", "“We gave it 110% out there. Unfortunately…”"],
];
const spins = [
  "Blame a group project.",
  "Claim you did it for love.",
  "Insist you broke a world record.",
  "Pretend this is your second attempt.",
  "Get everyone to clap for the victim.",
  "Hint you were undercover.",
  "Blame a very specific allergy.",
  "Insist this was a rehearsal.",
  "Make the mayor sound responsible.",
  "Threaten to release a tutorial.",
  "Dedicate it to a pet.",
  "Insist this is an ancient tradition.",
  "Claim you were testing a product.",
  "Try to sell a sequel.",
  "Blame a mistranslation.",
  "Ask for a medal.",
  "Thank a sponsor who clearly regrets it.",
  "Pretend it saved the planet.",
  "Claim the whole thing was a surprise gift.",
  "Ask the press to keep it from your mum.",
  "Warn everyone about cheap copies.",
  "Explain how it helps the local economy.",
  "Convince a reporter to join your team.",
  "Blame an inspirational quote.",
  "Argue it should be an Olympic sport.",
  "Insist you did it to save time.",
  "Call it modern art.",
  "Demand a public apology from the press.",
  "Announce a world tour.",
  "Explain what went wrong with the first version.",
  "Praise the staff for staying calm.",
  "Blame an autocorrect disaster.",
  "Make it sound like a retirement plan.",
  "Promise never to do it on a weekday again.",
  "Describe your rigorous training.",
  "Claim it was a school fundraiser.",
  "Offer the room a discount.",
  "Convince a reporter it was their idea.",
  "Blame a fortune cookie.",
  "Explain why the budget tripled.",
];
function speakerIndex(n: number, size: number): number {
  return (n - 1) % size;
}
function liveDuration(size: number): number {
  return 35000 + 5000 * size;
}
function newsClock(t: RoomTable, n: number, now: number): NewsClock {
  const air = t.press?.[n]?.air;
  if (t.ends?.[n])
    return { phase: "result", left: seconds(t.ends[n] + 5200 - now) };
  if (!air) {
    const left = seconds(t.starts![n] + 35000 - now);
    return { phase: left ? "prep" : "handover", left };
  }
  const duration = liveDuration(t.size);
  const ms = air.at + duration - now;
  if (ms > 0)
    return {
      phase: ms > duration / 2 ? "opening" : "breaking",
      left: seconds(ms),
    };
  return { phase: ms > -25000 ? "vote" : "closed", left: seconds(ms + 25000) };
}
// Advancing by 61 visits all 160 cases. Reserve both choices, even on a pass.
function issueNumber(t: RoomTable, n: number, alternate = false): number {
  return (t.issue! + 61 * (2 * (n - 1) + Number(alternate))) % stories.length;
}
function nextIssue(): number {
  try {
    const id = localStorage.getItem("bcg.nextIssue");
    if (id && /^\d+$/.test(id) && Number(id) < stories.length)
      return Number(id);
  } catch {}
  return Math.floor(Math.random() * stories.length);
}
function rememberIssue(t: RoomTable, n: number): void {
  try {
    localStorage.setItem("bcg.nextIssue", String(issueNumber(t, n + 1)));
  } catch {}
}
// Eight disjoint lanes. Each reporter needs at most 7 scoops per game x 10.
// Shuffle only that seat's lane using its private, immutable deal.
function scoopIndex(
  size: number,
  n: number,
  seat: number,
  secret: number,
): number {
  const idx = speakerIndex(n, size);
  const previous =
    Math.floor((n - 1) / size) * (size - 1) + idx - Number(seat < idx);
  const lane = Array.from({ length: 70 }, (_, i) => 8 * i + seat);
  let seed = secret;
  for (let i = lane.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [lane[i], lane[j]] = [lane[j], lane[i]];
  }
  return lane[previous];
}
function pressScore(stars: number, bet: boolean): number {
  return stars + (bet ? (stars ? 2 : -1) : 0);
}
function verdictRows(
  t: RoomTable,
  n: number,
  records: ReadonlyMap<number, Record<string, number>>,
) {
  const seats = orderSeats(t);
  const first = n - speakerIndex(n, t.size);
  const rows = seats.map((uid, seat) => ({
    uid,
    seat,
    stars: 0,
    bet: false,
    points: 0,
    total: 0,
  }));
  for (let k = first; k <= n; k++) {
    const record = records.get(k);
    if (!record) return null;
    const picks = Object.values(record);
    for (const row of rows) {
      row.stars = picks.filter((v) => v === row.seat + 1).length;
      row.bet = t.press?.[k]?.leaks?.[row.uid]?.bet === true;
      row.points = pressScore(row.stars, row.bet);
      row.total += row.points;
    }
  }
  return rows.sort((a, b) => b.total - a.total);
}
