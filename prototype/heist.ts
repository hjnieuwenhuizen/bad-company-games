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
  if (t.edition === 6 || t.edition === 7) return;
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
  matchIndex: number;
  holder: number;
};

function heistView(t: RoomTable, uid: string, now: number): string {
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
    tip: plan.informant === me ? patrol(plan, my[n], t.starts![n]) : 0,
    matchIndex: Math.floor((n - 1) / 5),
    holder:
      plan.round === 4
        ? t.starts![n] % ids.length
        : (history.at(-1)?.holder ?? -1),
  };
  if (t.ends?.[n])
    return escapeReveal(view, n, seconds(t.ends[n] + 5200 - now));
  const remaining = seconds(t.starts![n] + 60000 - now);
  const locked = t.locks?.[uid] === n;
  const bar = `<div class="pulse"><b>Round ${plan.round} / 5</b><strong id="remaining">${remaining}s</strong><span>${locks(t)}/${t.size} locked</span></div>`;
  if (locked || pending || !remaining)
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
      return "Most points after 5 rounds wins. Match the seat count exactly or score zero. Walk for a safe +1.";
    case "Double Cross":
      return "Optional on a full van or sidecar. Betray alone for 3 extra and your partners get zero. Multiple traitors? Only honest riders score.";
    case "Loose Lips":
      return "Whisper your deals. No announcements.";
    case "Budget Cuts":
      return "The bike’s been repossessed. Find a partner.";
    case "Witness Protection":
      return "Walk alone for 6. Two or more walkers get 1 each.";
    case "Internal Affairs":
      return "Can still betray · " + (available.join(", ") || "Nobody") + ".";
    case "No Honour Among Thieves":
      return "Free Double Cross this round, even if you used yours.";
    default:
      return "Last ride! Vehicle payouts double. The diamond and completed agendas pay 5 each.";
  }
}
function rideFace(plan: Escape, i: number, hot: boolean): string {
  const offer = plan.offers[i];
  const closed = offer.seats < 0;
  const soloWalk = i === 3 && plan.event === "Witness Protection";
  const value = rideValue(plan, i + 1, hot, 1);
  const payout = soloWalk ? "" : "+" + value;
  const details = closed
    ? "Closed"
    : !i && hot
      ? "1 · Flagged"
      : offer.seats
        ? "Exactly " + offer.seats
        : soloWalk
          ? `Solo +${value} · Group +${rideValue(plan, 4, false, 2)}`
          : "Any number";
  return `<span class="symbol">${icon(i + 1)}</span><span><b>${offer.name}</b><span>${details}</span></span><strong>${closed ? "×" : payout}</strong>`;
}
function lockHint(plan: Escape, used: boolean): string {
  if (plan.round === 1)
    return "Tap a ride, then Lock within 60 seconds or score zero. After one bike escape, the bike pays 1 until the finale.";
  if (plan.event === "No Honour Among Thieves")
    return "This free betrayal won’t spend your regular one.";
  if (used) return "Check the seats. One extra passenger can ruin a deal.";
  return "One Double Cross per game. Locking it spends it even if the ride fails.";
}
function heistChoice(v: HeistView): string {
  const { plan, history, names, me, holder } = v;
  const prev = history.at(-1);
  const hasCross = canCross(plan, !!prev?.spent[me]);
  const [done, need] = jobProgress(v.task, me, history);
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
        : `<b class="gem">◆ ${names[holder]} holds the diamond. ${plan.round === 4 ? "Worth +5 at the finish. Be the only traitor in their full ride to steal it." : "Keep it or steal it with a successful Double Cross for +5."}</b>`;
  return `<section class="heist">
    <h1>${plan.event}</h1>
    <div class="brief">${briefing(v)}${tip}${gem}</div>
    <div class="say"><b>${plan.event === "Loose Lips" ? "Whisper" : "Try saying"}</b> ${tableTalk(v)}</div>
    <div class="mission"><small>${icon("lock")} ${names[me]} · Secret agenda +5 · ${Math.min(done, need)}/${need}</small>${jobLabel(v.task, names)}</div>
    ${rideControls(plan, !!prev?.hot[me], hasCross, onlineChoice, betray, connected)}
    ${betray ? "" : `<p class="hint">${lockHint(plan, !hasCross)}</p>`}
  </section>`;
}

function scoreReason(
  v: Pick<HeistView, "history" | "names" | "plan" | "me">,
  i: number,
): string {
  const { history, names, plan } = v;
  const o = history.at(-1)!;
  const item = o.receipts[i];
  const ride = o.routes[i];
  const count = o.routes.filter((r) => r === ride).length;
  switch (item.reason) {
    case "timeout":
      return "No ride locked before time ran out.";
    case "headcount": {
      const seats = plan.offers[ride - 1].seats;
      return (
        (count < seats ? "Too few" : "Too many") +
        " riders. Needed " +
        seats +
        ", got " +
        count +
        "."
      );
    }
    case "betrayed":
      return (
        names[o.stolen.findIndex((won, j) => won && o.routes[j] === ride)] +
        " betrayed " +
        (i === v.me ? "you" : names[i]) +
        "."
      );
    case "collision":
      return "Multiple traitors. All traitors lose.";
    case "paid": {
      const why =
        ride === 4
          ? item.base === 6
            ? "Walked alone"
            : plan.event === "Witness Protection"
              ? "Walked together"
              : "Safe walk"
          : ride === 1 && history.at(-2)?.hot[i]
            ? "Flagged bike"
            : plan.round === 5
              ? "Double fare"
              : "Exact fit";
      return (
        why +
        " +" +
        item.base +
        (item.extra ? " · Betrayal +" + item.extra : "") +
        (item.penalty
          ? " · Police −" +
            item.penalty +
            (item.base < item.penalty ? " (minimum 0)" : "")
          : "")
      );
    }
  }
}
function escapeReveal(v: HeistView, n: number, wait: number): string {
  const { plan, names, me, history, tasks } = v;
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
        : o.points.every(Boolean)
          ? "Clean getaway!"
          : o.points.every((p) => p === 0)
            ? "Nobody got away!"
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
          : !o.exact[o.before]
            ? "◆ " +
              names[o.before] +
              " failed to escape. " +
              names[o.holder] +
              " got the diamond at random."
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
      const spent = o.crossed[i]
        ? plan.event === "No Honour Among Thieves"
          ? " · Free Cross"
          : " · Cross spent"
        : "";
      const reason = `<div class="reason">${scoreReason(v, i)}${spent}</div>`;
      const job = final
        ? `<span class="job">${bonus ? "+5" : "✗"} ${jobLabel(tasks[i], names)}${gem ? " · ◆ +5" : ""}</span>`
        : "";
      return `<div class="resultLine"><div class="outcome">${ride ? icon(ride) : "–"}<div><b>${name}${i === me ? " (you)" : ""}</b><br>${label}</div><strong>+${o.points[i]}</strong><b>${total} pts</b></div>${reason}${job}</div>`;
    })
    .join("");
  const next = final ? "Rematch" : "Start round " + (plan.round + 1);
  return `<section class="report"><small>Round ${plan.round} / 5 · ${plan.event}</small>
  <div class="revealTitle">${art(8)}<h1>${headline}</h1></div>
  <div class="beats">${beats.map((line) => "<div>" + line + "</div>").join("")}</div>
  <div class="results">${results}</div>
  <p class="hint">${final ? "Total includes ◆ and agenda bonuses." : "Round points in yellow. Total in white. Anyone can advance."}</p>
  ${n < 50 ? button("advance", wait ? "Results · " + wait + "s" : next, "primary", wait || pending || !connected ? "disabled" : "") : "<p>Room limit reached. Create a new room.</p>"}
  </section>`;
}
function lockedMove(route: Route, armed = betray): Move {
  if (!armed) return route;
  return route === 2 ? 6 : route === 3 ? 7 : route;
}

function rideControls(
  plan: Escape,
  hot: boolean,
  hasCross: boolean,
  choice: Route | null,
  armed: boolean,
  enabled: boolean,
): string {
  const shared = choice === 2 || choice === 3;
  const options = plan.offers
    .map((offer, i) => {
      const closed = offer.seats < 0;
      return button(
        "ride-" + (i + 1),
        rideFace(plan, i, hot),
        "route",
        `aria-pressed="${choice === i + 1}" ${closed ? "disabled" : ""}`,
      );
    })
    .join("");
  const action =
    plan.round === 1
      ? ""
      : !hasCross
        ? '<span class="used">Double Cross spent</span>'
        : button(
            "betray",
            armed
              ? "Double Cross armed · Undo"
              : shared
                ? "Double Cross · Risk it for +3"
                : "Double Cross · Pick van or sidecar",
            "betray",
            `aria-pressed="${armed}" ${shared ? "" : "disabled"}`,
          );
  const name = choice ? plan.offers[choice - 1].name : "choice";
  return `<div class="routes">${options}</div>
    ${action}
    ${armed ? `<div class="risk">${plan.event === "No Honour Among Thieves" ? "Free this round." : "This spends your only Double Cross, even on a miss."} Two traitors get zero.</div>` : ""}
    ${button("commit", icon("lock") + " Lock " + name + (armed ? " + Double Cross" : ""), "primary", !choice || !enabled ? "disabled" : "")}`;
}
