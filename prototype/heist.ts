// A view of one seat. Before the finale the only agenda available here is yours.
type Draws = import("../multiplayer/protocol.ts").Draws;
const deals = new Map<string, Draws>();
const loadingDeals = new Set<number>();
let betray = false;

function clearHeist(): void {
  onlineChoice = null;
  betray = false;
  votes.clear();
  deals.clear();
  loadingVotes.clear();
  loadingDeals.clear();
}

// On resume, fetch the local deal and only the slips opened by past reveals.
// The last round's slip also determines the agenda, so it stays private until then.
function fetchDeals(s: RoomSession, t: RoomTable, n: number): void {
  const ids = orderSeats(t);
  function request(turn: number, players: string[]): void {
    if (loadingDeals.has(turn) || !players.length) return;
    loadingDeals.add(turn);
    const read = (id: string): Promise<Draws> =>
      turn === 0
        ? s.ownDraws()
        : s.revealedDraw(id, turn).then((value) => ({ [turn]: value }));
    void Promise.all(players.map(read))
      .then((records) => {
        if (s !== room) return;
        records.forEach((record, i) =>
          deals.set(players[i], { ...deals.get(players[i]), ...record }),
        );
        render(false);
      })
      .catch(() => {
        if (room === s) {
          requestAfter = s.now() + 1500;
          notifyRoom("Reconnecting to your private cards…");
        }
      })
      .finally(() => {
        if (room === s) loadingDeals.delete(turn);
      });
  }
  if (!deals.has(s.uid)) request(0, [s.uid]);
  for (let k = n - roundNumber(n) + 3; k <= n; k++) {
    if (!t.ends?.[k]) continue;
    const informant = escapePlan(t.created, k, t.size).informant;
    const publicIds = roundNumber(k) === 5 ? ids : [ids[informant]];
    request(
      k,
      publicIds.filter(
        (id) => id !== s.uid && deals.get(id)?.[k] === undefined,
      ),
    );
  }
}

type HeistView = {
  names: string[];
  me: number;
  plan: Escape;
  history: Outcome[];
  task: Agenda;
  tasks: Agenda[];
  tip: number;
  holder: number;
  practice: boolean;
};

function heistView(
  t: RoomTable,
  uid: string,
  now: number,
  practice = false,
): string {
  const n = t.turn!,
    ids = orderSeats(t),
    me = ids.indexOf(uid);
  const plan = escapePlan(t.created, n, t.size);
  const begin = n - plan.round + 1,
    end = begin + 4;
  const names = ids.map((id) => t.players[id]);
  const my = deals.get(uid);
  const history: Outcome[] = [];
  const waiting = '<p class="hint">Opening sealed envelopes…</p>';
  if (!my) return waiting;
  const task = assignment(my[end], t.starts![begin], me, t.size);
  for (let k = begin; k <= n && t.ends?.[k]; k++) {
    const record = votes.get(k);
    const past = escapePlan(t.created, k, t.size);
    const draw = past.informant < 0 ? 0 : deals.get(ids[past.informant])?.[k];
    if (!record || draw === undefined) return waiting;
    const start = t.starts![k];
    history.push(
      resolveEscape(
        past,
        ids.map((id) => record[id] ?? null),
        history.at(-1),
        patrol(past, draw, start),
        start,
        draw,
      ),
    );
  }
  const tasks: Agenda[] = [];
  if (history.length === 5) {
    for (const [i, id] of ids.entries()) {
      const draw = deals.get(id)?.[end];
      if (draw === undefined) return waiting;
      tasks.push(assignment(draw, t.starts![begin], i, t.size));
    }
  }
  const view: HeistView = {
    names,
    me,
    plan,
    task,
    tasks,
    history,
    practice,
    tip: plan.informant === me ? patrol(plan, my[n], t.starts![n]) : 0,
    holder:
      plan.round === 4
        ? t.starts![n] % ids.length
        : (history.at(-1)?.holder ?? -1),
  };
  if (t.ends?.[n])
    return escapeReveal(
      view,
      n,
      practice ? 0 : seconds(t.ends[n] + 5200 - now),
    );
  const remaining = seconds(t.starts![n] + 60000 - now);
  const locked = t.locks?.[uid] === n;
  const bar = `<div class="pulse"><b>Round ${plan.round} / 5</b>${practice ? "<strong>Practice</strong>" : `<strong id="remaining">${remaining}s</strong><span>${locks(t)}/${t.size} locked</span>`}</div>`;
  if (!practice && (locked || pending || !remaining))
    return (
      bar +
      `<div class="sealed">${art(7)}<h1>${pending ? "Confirming…" : locked ? "Lips sealed." : "Time’s up!"}</h1><p>${pending ? "Waiting for the server." : locked ? "Phone down. Keep bluffing." : "Unsubmitted choices score zero."}</p></div>${rulesHelp()}`
    );
  return bar + heistChoice(view) + rulesHelp();
}

function briefing(v: HeistView): string {
  const { plan, names, history } = v;
  const available = names.filter((_, i) => !history.at(-1)?.spent[i]);
  switch (plan.event) {
    case "Split the loot":
      return "Talk first. Who’s in the van? Fill a ride exactly to score. You can lie.";
    case "Double Cross":
      return "Once per game, betray a full van or sidecar. One traitor gets +3 extra and the others get zero. Two or more traitors lose. Honest riders still score.";
    case "Loose Lips":
      return "Whisper your deals. No announcements.";
    case "Budget Cuts":
      return "The bike’s been repossessed. Find a partner.";
    case "Witness Protection":
      return "Walk alone for 6. Two or more walkers get 1 each.";
    case "Internal Affairs":
      return "Can still betray · " + (available.join(", ") || "Nobody") + ".";
    case "No Honour Among Thieves":
      return "Free Double Cross this round. Save your own.";
    default:
      return "Last ride! Vehicle payouts double. The diamond and completed agendas pay 5 each.";
  }
}
const rehearsalLines = [
  "Ari and Bo want you in the van. Eli calls the bike.",
  "Ari offers you the sidecar. Pick it, then try Double Cross.",
  "Ari whispers “No cops on the bike.” Check your tip. Bo and Eli take the sidecar.",
  "Join Ari and Bo in the van. Try stealing the diamond.",
  "Ari wants the sidecar with you. Remember what you did to Ari?",
];

function heistChoice(v: HeistView): string {
  const { plan, history, names, me, holder, practice } = v;
  const prev = history.at(-1);
  const hasCross = canCross(plan, !!prev?.spent[me]);
  const shared = onlineChoice === 2 || onlineChoice === 3;
  const [done, need] = jobProgress(v.task, me, history);
  const options = plan.offers
    .map((offer, i) => {
      const closed = offer.seats < 0;
      const value =
        i === 0 && prev?.hot[me] ? (plan.round === 5 ? 2 : 1) : offer.points;
      const details = closed
        ? "Closed"
        : !i && prev?.hot[me]
          ? "1 · Flagged"
          : offer.seats
            ? "Exactly " + offer.seats
            : "Any number";
      return button(
        "ride-" + (i + 1),
        `<span class="symbol">${icon(i + 1)}</span><span><b>${offer.name}</b><span>${details}</span></span><strong>${closed ? "×" : "+" + value}</strong>`,
        "route",
        `aria-pressed="${onlineChoice === i + 1}" ${closed ? "disabled" : ""}`,
      );
    })
    .join("");
  const tip =
    plan.round < 3
      ? ""
      : v.tip
        ? `<b class="tip">Only you know · Police on the ${plan.offers[v.tip - 1].name}. Riders lose 2. Tell the truth or bluff.</b>`
        : `<b>Ask ${names[plan.informant]} where the cops are. That ride loses 2. They can lie.</b>`;
  const gem =
    plan.round < 4
      ? ""
      : holder < 0
        ? "Diamond lost."
        : `<b class="gem">◆ ${names[holder]} holds the diamond. ${plan.round === 4 ? "Betray the holder to steal it. A failed ride passes it to a random scorer." : "Keep it for +5."}</b>`;
  const action =
    plan.round === 1
      ? ""
      : !hasCross
        ? '<span class="used">Double Cross spent</span>'
        : button(
            "betray",
            betray
              ? "Double Cross armed · Undo"
              : shared
                ? "Double Cross · Risk it for +3"
                : "Double Cross · Pick van or sidecar",
            "betray",
            `aria-pressed="${betray}" ${shared ? "" : "disabled"}`,
          );
  const name = onlineChoice ? plan.offers[onlineChoice - 1].name : "choice";
  return `<section class="heist">
    <h1>${plan.event}</h1>
    <div class="brief">${briefing(v)}${tip}${gem}</div>
    ${practice ? `<p class="coach">${rehearsalLines[plan.round - 1]}</p>` : ""}
    <div class="mission"><small>${icon("lock")} ${names[me]} · Secret agenda +5 · ${Math.min(done, need)}/${need}</small>${jobLabel(v.task, names)}</div>
    <div class="routes">${options}</div>
    ${action}
    ${button("commit", icon("lock") + " Lock " + name + (betray ? " + Double Cross" : ""), "primary", !onlineChoice || (!practice && !connected) ? "disabled" : "")}
    <p class="hint">${plan.round === 1 ? "Your first solo bike escape pays 5. After that, your plates are flagged and the bike pays 1." : "Only exact headcounts pay. A Double Cross is spent even if the ride fails."}</p>
  </section>`;
}

function escapeReveal(v: HeistView, n: number, wait: number): string {
  const { plan, names, me, history, tasks, practice } = v;
  const o = history.at(-1)!,
    final = plan.round === 5;
  const ranking = names
    .map((name, i) => ({ name, i, ...payout(history, i, tasks[i]) }))
    .sort((a, b) => b.total - a.total);
  const headline = final
    ? ranking[0].total === ranking[1].total
      ? "Shared glory!"
      : ranking[0].name + " wins!"
    : o.stolen.some(Boolean)
      ? "Sold out!"
      : o.crossed.some(Boolean)
        ? "Busted bluff!"
        : o.exact.every(Boolean)
          ? "Clean getaway!"
          : "Who got away?";
  const beats: string[] = [];
  if (o.raid)
    beats.push(
      "Police raided the " +
        plan.offers[o.raid - 1].name +
        ". Payout cut by 2.",
    );
  for (const ride of [2, 3]) {
    const liars = names.filter((_, i) => o.crossed[i] && o.routes[i] === ride);
    if (!liars.length) continue;
    const thief = o.stolen.findIndex((won, i) => won && o.routes[i] === ride);
    const others = names.filter(
      (_, i) => o.routes[i] === ride && !o.crossed[i],
    );
    beats.push(
      thief >= 0
        ? names[thief] + " sold out " + others.join(" & ") + " for +3!"
        : liars.join(" & ") +
            " tried to betray the " +
            plan.offers[ride - 1].name +
            ". " +
            (o.exact[o.routes.indexOf(ride)]
              ? "Too many traitors."
              : "Wrong headcount."),
    );
  }
  if (o.before >= 0)
    beats.push(
      o.holder === -1
        ? "◆ No escapees. The diamond is lost."
        : o.before === o.holder
          ? "◆ " + names[o.holder] + " kept the diamond."
          : "◆ " +
            names[o.before] +
            " lost the diamond to " +
            names[o.holder] +
            "!",
    );
  const results = ranking
    .map(({ name, i, total, bonus, gem }) => {
      const ride = o.routes[i],
        offer = plan.offers[ride - 1];
      const count = o.routes.filter((r) => r === ride).length;
      const flagged = ride === 1 && history.at(-2)?.hot[i];
      const label = !ride
        ? "Timed out"
        : offer.name +
          (offer.seats ? " · " + count + "/" + offer.seats : "") +
          (o.crossed[i] ? " · Cross" : flagged ? " · Flagged" : "");
      const job = final
        ? `<span class="job">${bonus ? "+5" : "✗"} ${jobLabel(tasks[i], names)}${gem ? " · ◆ +5" : ""}</span>`
        : "";
      return `<div class="resultLine"><div class="outcome">${ride ? icon(ride) : "–"}<div><b>${name}${i === me ? " (you)" : ""}</b><br>${label}</div><strong>+${o.points[i]}</strong><b>${total} pts</b></div>${job}</div>`;
    })
    .join("");
  const next = final
    ? practice
      ? "Practise again"
      : "Rematch"
    : "Start round " + (plan.round + 1);
  return `<section class="report"><small>Round ${plan.round} / 5 · ${plan.event}</small>
  <div class="revealTitle">${art(8)}<h1>${headline}</h1></div>
  <div class="beats">${beats.map((line) => "<div>" + line + "</div>").join("")}</div>
  <div class="results">${results}</div>
  <p class="hint">${final ? "Total includes ◆ and agenda bonuses." : "Round points in yellow. Total in white. Anyone can advance."}</p>
  ${n < 50 ? button("advance", wait ? "Results · " + wait + "s" : next, "primary", !practice && (wait || pending || !connected) ? "disabled" : "") : "<p>Room limit reached. Create a new room.</p>"}
  ${practice ? button("open-0", "Back to Getaway", "link") : ""}</section>`;
}

// Untimed rehearsal shares the actual choice screen, agenda evaluator and scoreboard.
let rehearsal: RoomTable;
function startRehearsal(): void {
  clearHeist();
  rehearsal = {
    edition: 4,
    created: 105,
    size: 4,
    turn: 1,
    players: { you: "Rookie", a: "Ari", b: "Bo", e: "Eli" },
    seats: { 1: "you", 2: "a", 3: "b", 4: "e" },
    starts: { 1: 100, 2: 200, 3: 300, 4: 401, 5: 500 },
    ends: {},
  };
  deals.set("you", { 3: 0, 4: 3, 5: 4 });
  deals.set("a", { 3: 1, 4: 1, 5: 5 });
  deals.set("b", { 3: 2, 4: 2, 5: 7 });
  deals.set("e", { 3: 3, 4: 3, 5: 9 });
  go("drill");
}
function drill(): string {
  return (
    "<small>Getaway · Three simulated friends</small>" +
    heistView(rehearsal, "you", 0, true)
  );
}
function drillAction(action: string): void {
  const n = rehearsal.turn!;
  if (action === "advance") {
    if (n === 5) return startRehearsal();
    rehearsal.turn = n + 1;
  } else if (action === "commit" && onlineChoice) {
    const partners: Move[][] = [
      [3, 3, 1],
      [2, 1, 4],
      [3, 2, 2],
      [3, 3, 1],
      [6, 3, 3],
    ];
    const [a, b, e] = partners[n - 1];
    votes.set(n, { you: lockedMove(onlineChoice), a, b, e });
    rehearsal.ends![n] = 1;
  }
  onlineChoice = null;
  betray = false;
  render();
}
function lockedMove(route: Route): Move {
  if (!betray) return route;
  return route === 2 ? 6 : route === 3 ? 7 : route;
}
