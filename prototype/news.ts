let alternateStory = false,
  callLawyer = false,
  useBet = false,
  star = -1;
function resetNews(): void {
  alternateStory = false;
  callLawyer = false;
  useBet = false;
  star = -1;
}

function newsGuide(): GuideStep[] {
  return [
    {
      title: "Sam defends the scandal",
      picture: () => reporterLesson("prep"),
      caption:
        "One person has to explain a ridiculous scandal. Everyone else plays a reporter trying to poke holes in the story. The funniest answers and interruptions earn votes. Everyone gets one turn to defend themselves.",
      detail:
        "Sam hosts, so Sam goes first. “I sold tickets to my funeral so my family would turn up on time.” Keep the scandal or tap <b>Try the other scandal</b>. For backup, tap <b>Bring a lawyer</b> before going live. The next player helps Sam make up an excuse. They can still play evidence, but should make it sound innocent.",
    },
    {
      title: "Interrupt with your evidence",
      picture: () => reporterLesson("drop"),
      caption:
        "In this example Sam goes solo. Sam taps <b>Go live</b>, reads the scandal aloud and starts talking. Each reporter gets one private piece of evidence. After five seconds, Jo can tap <b>Drop evidence</b>, read the card aloud and ask a question. Give Sam time to answer. The next reporter must wait four seconds.",
      detail:
        "Jo asks “Why VIP seats?” Sam replies “Better view of the coffin.” Before dropping a card, a reporter can tap <b>Risk front page</b> once per match. Get at least one star and earn 2 extra points. Get none and lose 1 point, even if that takes you below zero.",
    },
    {
      title: "Talk your way out of the twist",
      picture: `<div class="dc">${bulletin("Breaking news · Explain this too", "You arrived late to your own funeral.", "dcBreak")}${bulletin("You defend", sampleHeadline)}</div>`,
      caption:
        "The defence lasts 50–75 seconds, depending on the group size. At the halfway twist, everyone sees a new detail. Sam has to explain it without contradicting the story so far. “I was outside checking tickets. Half of you were on the guest list twice.”",
      detail:
        "Reporters can keep interrupting until the buzzer. Jo has already used her card, so it’s Ari’s chance. If Ari would rather sit this one out, just keep the card private. Unplayed evidence can’t earn stars.",
    },
    {
      title: "Vote for the funniest moment",
      picture: () => reporterLesson("vote"),
      caption:
        "Everyone has 25 seconds to vote privately. Tap a name, then <b>Lock star</b>. Choose the speaker or a reporter who actually dropped evidence. You can’t vote for yourself. If nobody is eligible, tap <b>Sit out this vote</b> and confirm. A missed vote gives no star.",
      detail:
        "In this case, Jo and Ari vote for Sam. Sam votes for Jo. Each star is worth 1 point. Sam got two stars, but Jo risked Front page. Her one star plus the two bonus points puts her ahead. Ari kept quiet and scores zero.",
    },
    {
      title: "Now it’s Jo’s turn to explain",
      picture: `<div class="dcTable demoVerdict">${verdictRow("2 · Jo", "Front page +2", 1, pressScore(1, true))}${verdictRow("1 · Sam", "Defence", 2, pressScore(2, false))}${verdictRow("3 · Ari", "No evidence", 0, 0)}</div>`,
      caption:
        "Tap <b>Next case</b>. Jo now gets two scandals to choose from. Sam and Ari get fresh evidence. If the speaker hasn’t started after 35 seconds of setup, anyone can start the case for them.",
      detail:
        "You keep your points when you change roles. When everyone has defended once, the highest total wins. If you tie for first, you share the win. In a rematch, scores reset and everyone can risk Front page again.",
    },
  ];
}
function dcHelp(): string {
  return `<details class="help"><summary>How to play · Clock keeps running</summary>
 <p>One defence each. Read your scandal aloud. Explain it, the evidence and the halfway twist without changing your story. A lawyer can help you speak.</p>
 <p>Reporters, interrupt one at a time. Tap Drop evidence, then read it aloud. A lawyer also has a card and should try to make it sound innocent. Skip by keeping quiet.</p>
 <p>Once per match, a reporter can risk Front page before publishing. Get any stars this turn for +2 extra. No stars costs 1. You can go below zero.</p>
 <p>Everyone has 25 seconds to vote for another player’s funniest defence or published interruption. One point per star. No vote gives no star. Highest total wins. If you tie for first, you share the win.</p></details>`;
}
function dcBtn(
  action: string,
  title: string,
  cls = "primary",
  disabled = false,
  pressed?: boolean,
  available = connected && !pending,
): string {
  return button(
    "dc-" + action,
    title,
    cls,
    (!available || disabled ? "disabled " : "") +
      (pressed === undefined ? "" : `aria-pressed="${pressed}"`),
  );
}
const newsName = (t: RoomTable, id: string): string =>
  `${orderSeats(t).indexOf(id) + 1} · ${t.players[id]}`;
function bulletin(label: string, line: string, cls = ""): string {
  return `<div class="dcStory ${cls}"><small>${label}</small><strong>${line}</strong></div>`;
}
function micWait(t: RoomTable, n: number, now: number): number {
  const live = t.press?.[n];
  if (!live?.air) return 0;
  return seconds((live.mic ? live.mic + 4000 : live.air.at + 5000) - now);
}
function dropLabel(wait: number, bet = useBet): string {
  return wait
    ? "Let them speak · " + wait + "s"
    : bet
      ? "Drop evidence · Front page"
      : "Drop evidence";
}
function pressRoom(t: RoomTable, s: RoomSession, n: number): string {
  const { phase, left } = newsClock(t, n, s.now());
  const seats = orderSeats(t),
    idx = speakerIndex(n, t.size),
    focus = seats[idx],
    ally = seats[(idx + 1) % t.size];
  const speaking = focus === s.uid,
    item = t.press?.[n],
    air = item?.air,
    leaks = item?.leaks ?? {};
  const [scene, opener] = stages[(t.issue! + n - 1) % stages.length];
  const [headline, twist] =
    stories[issueNumber(t, n, air?.alternate ?? alternateStory)];
  const name = newsName(t, focus);
  const tip = spins[(t.issue! + n - 1) % spins.length];
  const duration = liveDuration(t.size) / 1000;
  const top = `<div class="dcBar"><span>Case ${idx + 1}/${t.size} · ${scene}</span><b id="newsLeft">${left ? left + "s" : ""}</b></div>`;
  const leak = leaks[s.uid];
  const lawyer = air?.lawyer && s.uid === ally;
  const secret = deals.get(s.uid)?.[3];
  const card =
    secret === undefined || speaking
      ? null
      : scoopIndex(t.size, n, seats.indexOf(s.uid), secret);
  const exhibit =
    card === null ? "Finding your private evidence…" : exhibits[card];
  function wrap(body: string): string {
    return `<section class="dc g1" data-phase="${phase}">${top}${body}${dcHelp()}</section>`;
  }
  if (phase === "result") return wrap(newsResults(t, s, n, left));
  if (!air) {
    const allowed = speaking || phase === "handover";
    return wrap(`<h1>${speaking ? "You’re up!" : name + " defends"}</h1>
 ${
   allowed
     ? `${bulletin("Your scandal · Read aloud when live", headline)}
 ${dcBtn("swap", "Try the other scandal", "link")}
 <p>Explain the evidence as friends interrupt. Expect a twist halfway through.</p>
 <div class="dcTip">Stuck? Start with ${opener}</div>
 ${dcBtn("lawyer", callLawyer ? "Lawyer on · " + newsName(t, ally) : "Bring a lawyer · " + newsName(t, ally), "dcOption", false, callLawyer)}
 <p class="hint">Optional · They help you speak and still play.</p>
 ${dcBtn("air", "Go live · " + duration + "s")}
 <p class="hint">${speaking ? "Pick when ready. After 35s anyone can start for you." : "The speaker hasn’t started. You can get things moving."}</p>`
     : `${bulletin("Only you can see this · Keep quiet", exhibit, "dcPrivate")}
 <p>When ${t.players[focus]} starts, listen for a gap. Tap <b>Drop evidence</b> and read your card out loud. Make them explain it.</p><p class="hint">Wait for the scandal. Anyone can start when this countdown ends.</p>`
 }`);
  }
  if (phase === "vote" || phase === "closed") {
    const locked = t.locks?.[s.uid] === n;
    if (locked || phase === "closed")
      return wrap(
        `<h1>${locked ? "Vote sealed." : "Voting closed"}</h1><p>${locks(t)} / ${t.size} votes in. ${locked ? "No changing your mind." : "Missing votes give no stars."}</p>`,
      );
    return wrap(`<h1>Who stole the show?</h1><p>${speaking && !Object.keys(leaks).length ? "Nobody dropped evidence. Sit out this vote. You can’t vote for yourself." : "Vote privately for the funniest moment. Each star earns 1. You can’t pick yourself."}</p>
 ${seats.map((id, i) => (id === s.uid || (!leaks[id] && id !== focus) ? "" : dcBtn("pick" + (i + 1), `<b>${newsName(t, id)}</b><span>${id === focus ? "The defence · " + headline : exhibits[leaks[id].card]}</span>`, "dcOption", false, star === i + 1))).join("")}
 ${dcBtn("pick0", "Sit out this vote", "dcOption", false, star === 0)}
 <div class="dcLock">${dcBtn("seal", star === 0 ? "Confirm no vote" : star > 0 ? "Lock star · " + t.players[seats[star - 1]] : "Lock your star", "primary", star < 0)}</div><p class="hint">Only the speaker and reporters who dropped evidence are eligible. Votes are final.</p>`);
  }
  const canBet = (t.bets?.[s.uid] ?? 0) <= n - idx - 1;
  const lead =
    phase === "breaking"
      ? bulletin("Breaking news · Explain this too", twist, "dcBreak")
      : "";
  const wait = micWait(t, n, s.now());
  const choices = leak
    ? bulletin(
        leak.bet ? "Read aloud · Front page" : "Read aloud · Let them answer",
        exhibits[leak.card],
        "dcPrivate",
      )
    : `
 ${bulletin(lawyer ? "Your evidence · Make it sound innocent" : "Private · Wait for a gap", exhibit, "dcPrivate")}
 ${dcBtn("drop", dropLabel(wait), "primary", card === null || wait > 0)}
 <p class="hint">Drop once. Read aloud. Let them reply.</p>
 ${canBet ? dcBtn("bet", useBet ? "Front page on · Undo" : "Risk front page", "dcOption", false, useBet) + `<p class="hint">Once per game. Any stars? +2 extra. None? Lose 1. Spent when you drop.</p>` : "<p class='hint'>Front page already used.</p>"}`;
  const feed = Object.entries(leaks)
    .filter(([uid]) => uid !== s.uid)
    .sort(([, a], [, b]) => b.at - a.at)
    .map(([uid, l]) =>
      bulletin(
        newsName(t, uid) + (l.bet ? " · Front page" : ""),
        exhibits[l.card],
        "dcLeak",
      ),
    )
    .join("");
  const callback =
    idx === t.size - 1
      ? stories[issueNumber(t, n - idx, t.press?.[n - idx]?.air?.alternate)][0]
      : "";
  return wrap(`${lead}${bulletin((speaking ? "You defend" : name + " defends") + (air.lawyer ? " · Lawyer " + newsName(t, ally) : ""), headline)}
 ${speaking ? `<p class="dcTip">${phase === "opening" ? "Read the scandal aloud. Try " + opener : "Explain the twist and every interruption."}</p>` : choices}
 ${feed}
 ${speaking ? `<p>${callback ? "Try linking back to case 1 · " + callback : "Private challenge · " + tip}</p>` : ""}
 ${phase === "opening" ? '<p class="hint">Watch for breaking news halfway through.</p>' : ""}`);
}
function verdictRow(
  name: string,
  reason: string,
  stars: number,
  points: number,
  total = points,
): string {
  return `<div class="dcRow"><div><b>${name}</b><span>${reason} · ${stars} ★</span></div><strong>${points >= 0 ? "+" : ""}${points}</strong><b>${total} pts</b></div>`;
}
function newsResults(
  t: RoomTable,
  s: RoomSession,
  n: number,
  wait: number,
): string {
  const rows = verdictRows(t, n, votes);
  if (!rows) return "<h1>Counting stars…</h1>";
  const ids = orderSeats(t),
    final = n % t.size === 0;
  const leaders = rows.filter((r) => r.total === rows[0].total);
  const title = !final
    ? "The verdict"
    : leaders.length === 1
      ? t.players[leaders[0].uid] + " wins!"
      : "Shared victory!";
  const results = rows
    .map((r) => {
      const reason =
        r.seat === speakerIndex(n, t.size)
          ? "Defence"
          : !t.press?.[n].leaks?.[r.uid]
            ? "No evidence"
            : r.bet
              ? r.stars
                ? "Front page +2"
                : "Front page −1"
              : "Reported";
      return verdictRow(
        newsName(t, r.uid) + (s.uid === r.uid ? " (you)" : ""),
        reason,
        r.stars,
        r.points,
        r.total,
      );
    })
    .join("");
  const cast = votes.get(n)!;
  const missing = ids.filter((id) => cast[id] === undefined).length,
    pass = ids.filter((id) => cast[id] === 0).length;
  return `<h1>${title}</h1><p class="hint">${missing} timed out · ${pass} skipped voting. One point per star.</p><div class="dcTable">${results}</div>
 <p>${final ? "Everyone’s had the mic. If you tie for first, you share the win." : "Up next · " + newsName(t, ids[n % t.size])}</p>
 ${n >= 10 * t.size ? "<p>Ten games done. Open a fresh room.</p>" : button("advance", wait ? "Results · " + wait + "s" : final ? "Rematch · Fresh scandals" : "Next case", "primary", wait || pending || !connected ? "disabled" : "")}`;
}
function newsAction(key: string): void {
  const s = room,
    t = table,
    n = t?.turn;
  if (!s || !t || !n || pending || !connected || t.edition !== 6) return;
  const { phase } = newsClock(t, n, s.now());
  if (phase === "prep" || phase === "handover") {
    if (key === "swap") alternateStory = !alternateStory;
    if (key === "lawyer") callLawyer = !callLawyer;
    if (key === "air")
      return void roomCommand(
        () => s.broadcast(n, alternateStory, callLawyer),
        "The case may already be live.",
      );
  } else if (phase === "opening" || phase === "breaking") {
    if (key === "bet") useBet = !useBet;
    const secret = deals.get(s.uid)?.[3];
    if (key === "drop" && secret !== undefined) {
      const id = scoopIndex(t.size, n, orderSeats(t).indexOf(s.uid), secret);
      return void roomCommand(
        () => s.publish(n, id, useBet),
        "Another reporter may have jumped in. Try again when the mic is free.",
      );
    }
  } else if (phase === "vote") {
    if (key.startsWith("pick")) star = Number(key.slice(4));
    if (key === "seal" && star >= 0)
      return void roomCommand(
        () => s.verdict(n, star),
        "Couldn’t submit the vote. Check the clock.",
      );
  }
  render(false);
}
