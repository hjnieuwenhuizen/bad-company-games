// Riot Club · live and shared-phone games
type Stage =
  | "room"
  | "shelf"
  | "details"
  | "join"
  | "lobby"
  | "talk"
  | "pick"
  | "locked"
  | "reveal"
  | "scores"
  | "hands"
  | "practice"
  | "ready"
  | "card"
  | "recap";
const app = document.querySelector<HTMLElement>("#app")!;
let stage: Stage = "shelf",
  featured = 0,
  guest = false,
  player = 2,
  round = 1;
let selected: Route | null = null,
  locked: Partial<Record<number, Route>> = {},
  totals = crew.map(() => 0);
let deadline = 0,
  hands: Route[] = [],
  handCount = 5;
let picks: Route[] = [];
let order = [1, 2, 3, 4, 5];
const twistId = (): number => order[round - 1];
let practiceAnswer = "";
let match = newMatch("loud", 4);
let guessers = 4;
const filters = ["", "", ""];
const games = [
  [
    "Getaway",
    4,
    8,
    10,
    "Bluffing",
    "Rob a casino together. Leave separately.",
    "You robbed a casino together. Agree on a ride, then secretly pick your escape. Score the most points over five rounds.",
  ],
  [
    "Damage Control",
    3,
    8,
    15,
    "Comedy",
    "The horse in the lift was an isolated incident.",
    "Give a public apology. Halfway through, someone hands you a receipt for six more horses. Keep talking.",
  ],
  [
    "The Fine Print",
    3,
    8,
    10,
    "Comedy",
    "You can fly. Only indoors.",
    "Pitch a superpower. Your neighbour reveals the terms. The table votes on which deal they’d still take.",
  ],
  [
    "Mouth Trap",
    4,
    10,
    120,
    "Bluffing",
    "Make someone say “moist” before dessert.",
    "Plant a phrase in a friend’s mouth while the evening carries on. A false accusation gives them a point.",
  ],
  [
    "Cut the Wrong Wire",
    2,
    5,
    10,
    "Co-op",
    "One bomb. Four conflicting manuals.",
    "One person gets a panel. Everyone else gets a rule. Talk your way past the button marked ‘Probably Fine’.",
  ],
  [
    "Last Biscuit",
    3,
    6,
    10,
    "Chaos",
    "Bank the biscuits or risk the tin.",
    "One more biscuit? Before the lid comes off, another player can swap your tin. Listen for the rattle.",
  ],
  [
    "Pocket Poltergeist",
    2,
    6,
    15,
    "Co-op",
    "Your teacup is making threats.",
    "Hide a ghost on one phone. Pass it around. The others hold contradictory clues. Three guesses, optional camera.",
  ],
  [
    "Loud &amp; Wrong",
    4,
    10,
    6,
    "Teams",
    "",
    "Split into two teams. One player holds the phone against their forehead. Their team has 45 seconds to help them guess five cards.",
  ],
  [
    "Am I a Bin?",
    2,
    10,
    10,
    "Questions",
    "",
    "Hold the phone to your forehead. Ask up to eight yes/no questions to figure out what you are. Everyone gets a turn.",
  ],
].map(([name, min, max, time, mood, line, pitch]) => ({
  name: String(name),
  min: Number(min),
  max: Number(max),
  time: Number(time),
  mood: String(mood),
  line: String(line),
  pitch: String(pitch),
}));
const paths: Record<string, string> = {
  users:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-2a7 6 0 0114 0v2M16 5a3 3 0 010 6m2 3q4 1 4 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',
  mood: '<circle cx="12" cy="12" r="9"/><path d="M8 14q4 5 8 0M9 9v1m6-1v1"/>',
  join: '<path d="M3 12h12m-5-5 5 5-5 5M14 3h7v18h-7"/>',
  right: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  left: '<path d="M21 12H3m7-7-7 7 7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3m-4 5v2"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.2M16 8h.2M8 16h.2M16 16h.2M12 12h.2" stroke-width="3.4"/>',
  1: '<circle cx="6" cy="16" r="4"/><circle cx="19" cy="16" r="4"/><path d="M6 16l4-7h5l-4 7H6m13 0-5-12h-3M5 8h4"/>',
  2: '<path d="M2 11h9v5H2zM13 16h6l-3-11h-3m0 5 4-1"/><circle cx="6" cy="18" r="2"/><circle cx="19" cy="17" r="3"/>',
  3: '<path d="M3 17V6h13l5 6v5h-1M8 17h8M3 12h18M14 6v6M8 6v6"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  4: '<circle cx="14" cy="4" r="2"/><path d="M6 13l2-4 4-1 4 5h3M12 8l-2 6 5 3 1 5M10 14l-2 5-4 2"/>',
};
const icon = (name: string | number): string =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const coverArt = (i: number): string =>
  i < 7 ? art(i) : `<span aria-hidden="true" class="art fresh art${i}"></span>`;
const art = (i: number): string =>
  `<span class="art col-${i % 3} row-${Math.floor(i / 3)}" aria-hidden="true"></span>`;
const button = (
  action: string,
  title: string,
  cls = "primary",
  extra = "",
): string =>
  `<button class="${cls}" data-do="${action}" ${extra}>${title}</button>`;
const logo = `<svg class="logo" viewBox="0 0 50 48" aria-hidden="true"><path fill="currentColor" d="M4 3l12 8L24 0l8 11L46 3l-3 14H7zM6 20h38v7a19 19 0 01-38 0z"/><path d="m13 23 8 4-8 2m24-6-8 4 8 2M15 34q10 10 20 0" stroke="var(--bg)" stroke-width="3" fill="none"/></svg>`;
function header(): string {
  const brand = button(
    "shelf",
    `${logo}<span>Bad Company <em>Games</em></span>`,
    "brand",
  );
  return `<header>${brand}${stage === "shelf" ? (onlineAvailable ? button("onlineJoin", icon("join") + " Join room", "join") : button("join", icon("join") + " Join demo", "join")) : button("shelf", icon("left") + " Shelf", "join")}</header>`;
}
function meta(i: number): string {
  const g = games[i];
  return `<span class="meta"><span class="sr">Players </span>${icon("users")}${g.min}–${g.max} ${icon("clock")}${g.time === 120 ? "All night" : g.time + " min"}</span>`;
}
function filterBar(): string {
  return `<div class="filters">${["Players", "Mood", "Time"]
    .map((name, i) => {
      const opts = [
        ["2", "3", "4", "5", "6", "7", "8", "9", "10"],
        ["Teams", "Questions", "Bluffing", "Comedy", "Co-op", "Chaos"],
        ["6", "10", "15", "120"],
      ][i];
      const show = (v: string) =>
        [v + " players", v, v === "120" ? "All night" : "≤ " + v + " min"][i];
      return `<label>${icon(["users", "mood", "clock"][i])}<span>${filters[i] ? show(filters[i]) : name}</span>${icon("down")}<select data-filter="${i}" aria-label="${name}"><option value="">${["Any group", "Any mood", "Any length"][i]}</option>${opts.map((v) => `<option value="${v}" ${v === filters[i] ? "selected" : ""}>${show(v)}</option>`).join("")}</select></label>`;
    })
    .join("")}</div>`;
}
function visible(): number[] {
  const [count, mood, time] = filters;
  return games.flatMap((g, i) =>
    (!count || (+count >= g.min && +count <= g.max)) &&
    (!mood || g.mood === mood) &&
    (!time || (+time === 120 ? g.time === 120 : g.time <= +time))
      ? [i]
      : [],
  );
}
function riot(ids: number[], live: boolean): string {
  return `<section class="shelf">${ids.map((i) => button("open-" + i, `<span class="cover">${coverArt(i)}<span class="sticker">${games[i].mood}</span><strong>${games[i].name}</strong></span><span class="foot"><span>${meta(i)}${live ? `<span class="devices">${i === 0 && onlineAvailable ? "Multiplayer · 1 phone each" : "1 shared phone"}</span>` : ""}</span><span class="go">${icon("right")}</span></span>`, "box g" + i)).join("")}${live && ids.length > 1 ? button("random", icon("dice") + "Surprise me", "random") : ""}</section>`;
}
const playable = [0, 7, 8];
function inPlay(): number[] {
  const ids = visible();
  return playable.filter((id) => ids.includes(id));
}
function shelf(): string {
  const live = inPlay(),
    later = visible().filter((id) => !playable.includes(id));
  return `${onlineAvailable && rememberedCode() ? button("resume", "Resume Getaway · " + rememberedCode(), "link") : ""}<section class="intro"><div><h1>Pick your <em>poison.</em></h1><p>Good friends. Terrible decisions. Pick a game.</p></div>${filterBar()}</section>
 ${live.length ? `<h2 class="divider">Play now</h2>${riot(live, true)}` : `<div class="empty"><h2>No playable match.</h2>${button("clear", "Clear filters")}</div>`}
 ${later.length ? `<h2 class="divider later">On the drawing board · Previews only</h2>${riot(later, false)}` : ""}`;
}
function details(): string {
  const g = games[featured];
  const live = playable.includes(featured);
  if (featured === 0 && onlineAvailable)
    return `<section class="details">${coverArt(0)}<div><small>Multiplayer · One phone per player</small><h1>Getaway</h1>${meta(0)}<p>${g.pitch}</p>
  ${button("onlineHost", "Host a room " + icon("right"))}${button("onlineJoin", "Join with a code", "link")}
  ${button("practice", "Try a practice turn", "link")}${button("hands", "One shared phone · Hand signals", "link")}</div></section>`;
  const quick =
    featured === 0
      ? button("hands", "Play with hand signals", "link") +
        button("host", "Simulate a room", "link")
      : button("ready", "Skip practice · Play now", "link");
  return `<section class="details">${coverArt(featured)}<div><small>${g.mood} · ${live ? "1 shared phone" : "Concept only"}</small><h1>${g.name}</h1>${meta(featured)}<p>${g.pitch}</p>${live ? button("practice", "Try a practice turn " + icon("right")) + quick : button("shelf", "Back to the shelf")}</div></section>`;
}
const code = "HEIST5";
function join(): string {
  return `<small>Getaway · Guest</small><h1>Join a room</h1><p>Try the sample code <b>${code}</b> or simulate a scan.</p><form id="code"><input id="pin" aria-label="Room code" placeholder="Room code" maxlength="6" autocomplete="off" autocapitalize="characters"><p role="alert" id="error"></p><button class="primary">Join as Ari ${icon("right")}</button></form>${button("scan", "Simulate QR scan", "link")}`;
}
function lobby(): string {
  return `<small>Getaway · Room ${code}</small><h1>The usual suspects</h1><div class="lobby"><div class="ticket"><img src="assets/room.svg" alt="Sample QR code containing HEIST5"><strong>${code}</strong>${button("join", "Try guest join", "link")}</div><div class="crew">${crew.map((name, i) => `<div><span class="avatar a${i}">${name[0]}</span>${name}<small>${i === player ? "You" : "Sim"}${i === 2 ? " · Host" : ""}</small></div>`).join("")}</div></div><p>QR contains the code only. Four simulated players, one local preview.</p>${button("talk", guest ? "Simulate host starting" : "Start the heist " + icon("right"))}`;
}
const roundTag = (): string =>
  `<small>Getaway &nbsp; / &nbsp; Round ${round} of 5</small>`;
function routes(interactive: boolean): string {
  return `<div class="routes">${offers(twistId())
    .map((r, i) => {
      const text = `<span class="symbol">${stage === "hands" ? i + 1 : icon(i + 1)}</span><span><b>${r.name}</b><span>${r.seats ? "Exactly " + r.seats : "Any number"}</span></span><strong>+${r.points}${i === 3 && round === 5 ? " / 3" : ""}</strong>`;
      return interactive
        ? button(
            "route-" + (i + 1),
            text,
            "route",
            `aria-pressed="${selected === i + 1}"`,
          )
        : `<div class="route">${text}</div>`;
    })
    .join("")}</div>`;
}
function talk(): string {
  return `${roundTag()}<h1>${twists[twistId() - 1][0]}</h1><p>${twists[twistId() - 1][1]} ${round === 1 ? "Most points after five escapes wins." : ""}</p>${routes(false)}<div class="prompt"><strong id="time">${timeLabel()}</strong><div><b>Make a deal out loud.</b><br>${plans[twistId() - 1]}</div></div>${button("pick", "Choose in secret " + icon("lock"))}`;
}
function privateView(): string {
  const other = player === 2 ? 0 : 2;
  const swap = button(
    "swap",
    "View as " + crew[other] + " · simulation",
    "link",
  );
  const tag =
    roundTag() +
    `<p class="private">${icon("lock")} ${crew[player]}’s phone · Private</p>`;
  if (locked[player])
    return `${tag}<div class="sealed">${art(7)}<h1>Lips sealed.</h1><p>Phone down. Give them your most trustworthy face.</p></div>${button("reveal", "Reveal together " + icon("right"))}${swap}`;
  return `${tag}<h1>What’s the real plan?</h1><p>${round === 1 ? (player === 2 ? "You promised Ari and Bo the van. Pick the bike to betray them." : "Bo and Cleo promised to join you in the van. Do you trust them?") : twists[twistId() - 1][1]}</p>${routes(true)}<p class="hint">Points per person. Wrong headcount pays zero.</p>${button("lock", icon("lock") + " Lock " + (selected ? offers(twistId())[selected - 1].name : "choice"), "primary", selected ? "" : "disabled")}${swap}`;
}
function result(): string {
  const points = score(twistId(), picks);
  const original = !hands.length && round === 1 && picks.join() === "3,3,1,4,1";
  const title = original
    ? "Dev walks away."
    : points.every((p) => p === 0)
      ? "Nobody got away."
      : points.every(Boolean)
        ? "A clean getaway!"
        : "Collateral damage.";
  const story = original
    ? "Cleo ditched the van. Eli brought one helmet. Dev brought sensible shoes."
    : !hands.length && round === 1 && picks[2] === 3 && picks[0] === 3
      ? "Cleo kept the promise. The van scores 4 each. Eli gets the bike."
      : picks.filter((p) => p === 1).length > 1
        ? "One bike. Several owners. A brief but passionate custody battle."
        : points.every(Boolean)
          ? "Everyone made it. This is highly suspicious."
          : picks.includes(4)
            ? "The walkers have requested a moment of smug silence."
            : "Those who got caught can split the cab fare.";
  return `<div class="revealTitle">${art(8)}<div>${roundTag()}<h1>${title}</h1></div></div><p>${story}</p><div class="results">${offers(
    round,
  )
    .map((r, i) => {
      const names = picks.flatMap((p, j) =>
        p === i + 1 ? [hands.length ? "P" + (j + 1) : crew[j]] : [],
      );
      if (!names.length) return "";
      const n = points[picks.indexOf((i + 1) as Route)];
      return `<div class="outcome">${icon(i + 1)}<div><b>${r.name} · ${r.seats ? names.length + "/" + r.seats : "Safe"}</b><br>${names.join(", ")}</div><strong>${n ? "+" + n : "Caught · 0"}</strong></div>`;
    })
    .join(
      "",
    )}</div><p class="hint">Points each · ${hands.length ? "Hand signals" : crew[player] + " scored " + points[player]}</p>${button("scores", "See scores " + icon("right"))}${button("retry", hands.length ? "Correct signals" : "Try another choice", "link")}`;
}
function scores(): string {
  const points = score(twistId(), picks);
  const ranking = points
    .map((n, i) => ({
      name: hands.length ? "Player " + (i + 1) : crew[i],
      n,
      total: totals[i] + n,
    }))
    .sort((a, b) => b.total - a.total);
  const leaders = ranking.filter((r) => r.total === ranking[0].total);
  return `${roundTag()}<h1>${round === 5 ? (leaders.length > 1 ? "Shared glory!" : leaders[0].name + " wins!") : "The loot"}</h1><div class="ranking">${ranking.map((r) => `<div><b>${r.name}</b><span>+${r.n}</span><strong>${r.total} pts</strong></div>`).join("")}</div>${round < 5 ? button("next", "Round " + (round + 1) + " " + icon("right")) : ""}${button("rematch", "Rematch · Shuffle twists", round === 5 ? "primary" : "link")}`;
}
function onePhone(): string {
  return `${roundTag()}<h1>${twists[twistId() - 1][0]}</h1>${round === 1 ? `<label>Players <select id="count">${[4, 5, 6, 7, 8].map((n) => `<option ${handCount === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}<p>${twists[twistId() - 1][1]} Make deals for 45 seconds. On three, all show 1–4 fingers together.</p>${routes(false)}<p>Each number picks a route, even when seats change. Enter fingers clockwise from the same seat.</p><div class="signals">${Array.from({ length: handCount }, (_, i) => `<label>P${i + 1} <select data-hand="${i}"><option value="">–</option>${[1, 2, 3, 4].map((n) => `<option ${hands[i] === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>`).join("")}</div>${button("count", "Score signals", "primary", hands.filter(Boolean).length === handCount ? "" : "disabled")}`;
}
function timeLabel(): string {
  const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  return s ? "0:" + String(s).padStart(2, "0") : "Pick!";
}
setInterval(() => {
  const timer = document.getElementById("time");
  if (timer) timer.textContent = timeLabel();
}, 500);
function render(focus = true): void {
  document.body.classList.toggle("playing", stage === "card");
  const pages: Record<Stage, () => string> = {
    practice,
    ready,
    card,
    recap,
    room: onlineRoom,
    shelf,
    details,
    join,
    lobby,
    talk,
    pick: privateView,
    locked: privateView,
    reveal: result,
    scores,
    hands: onePhone,
  };
  app.innerHTML =
    (stage === "card" ? "" : header()) +
    `<main tabindex="-1" class="${stage === "shelf" ? "catalog" : stage === "details" ? "feature" : "play"}">${pages[stage]()}</main>`;
  if (focus) {
    app.querySelector("main")!.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
function go(page: Stage): void {
  stage = page;
  if (stage === "talk") deadline = Date.now() + 45000;
  render();
}
function clearRound(): void {
  locked = {};
  selected = null;
  picks = [];
  hands = [];
}
function start(asGuest = false): void {
  order = [1, 2, 3, 4, 5];
  guest = asGuest;
  player = guest ? 0 : 2;
  round = 1;
  totals = Array(8).fill(0);
  clearRound();
}
document.addEventListener("submit", (e) => {
  if ((e.target as HTMLElement).id !== "code") return;
  e.preventDefault();
  if (
    document
      .querySelector<HTMLInputElement>("#pin")!
      .value.trim()
      .toUpperCase() !== code
  ) {
    document.getElementById("error")!.textContent = "Unknown room. Use HEIST5.";
    return;
  }
  start(true);
  go("lobby");
});
document.addEventListener("change", (e) => {
  const target = e.target as HTMLSelectElement;
  if (target.id === "guessers") {
    guessers = +target.value;
    match.turns = guessers;
  } else if (target.dataset.filter) {
    filters[+target.dataset.filter] = target.value;
    render(false);
    app
      .querySelector<HTMLElement>(`[data-filter="${target.dataset.filter}"]`)
      ?.focus({ preventScroll: true });
  } else if (target.id === "count") {
    handCount = +target.value;
    hands = [];
    render(false);
  } else if (target.dataset.hand) {
    hands[+target.dataset.hand] = +target.value as Route;
    document.querySelector<HTMLButtonElement>('[data-do="count"]')!.disabled =
      hands.filter(Boolean).length !== handCount;
  }
});
function practice(): string {
  const title = `<small>${games[featured].name} · Practice · No points</small>`;
  const next =
    featured === 0
      ? onlineAvailable
        ? button("onlineHost", "Host a room") +
          button("onlineJoin", "Join room", "link") +
          button("hands", "One shared phone · Hand signals", "link")
        : button("hands", "Play with hand signals") +
          button("host", "Simulate a room", "link")
      : button("ready", "Play for real " + icon("right"));
  const options = (a: string, b: string) =>
    `<div class="choices">${button("demo-a", a, "tile")}${button("demo-b", b, "tile")}</div>`;
  if (featured === 0) {
    const van = practiceAnswer === "a";
    return (
      title +
      `<h1>Two in the van.</h1><p>Ari and Bo saved you the third seat. Eli swears he’s taking the one-seat bike. Pick a ride.</p>
   ${
     practiceAnswer
       ? `<div class="lesson"><strong>${van ? "Perfect fit! +4 each" : "Two on a bike. Ouch."}</strong>${van ? "You filled the van. Eli rides alone for 5." : "Eli meant it. The bike has one rider too many and the van has one too few. All four of you get zero."}</div>
    <p>Fill a ride exactly to score. Walking always pays. Most points after five rounds wins.</p>${next}${button("practice", "Try the other ride", "link")}`
       : options(icon(3) + " Van · 4 pts", icon(1) + " Bike · 5 pts")
   }`
    );
  }
  const loud = featured === 7;
  if (!loud && !practiceAnswer)
    return (
      title +
      `<h1>What’s on my head?</h1><p>You’re the guesser. The others can only answer yes or no. Which question works?</p>${options("Am I alive?", "What colour am I?")}`
    );
  if (!loud && practiceAnswer === "b")
    return (
      title +
      `<h1>Make it yes or no.</h1><p>“What colour?” needs more than a yes or no. Try asking if you’re alive.</p>${button("demo-a", "Am I alive?")}`
    );
  const picked = practiceAnswer === "right" || practiceAnswer === "wrong";
  const first = loud ? "A lawn mower" : "A sock",
    second = loud ? "A blender" : "A dragon";
  return (
    title +
    `<h1>${loud ? "Guess from the clue." : "Am I alive?"}</h1>
 <div class="lesson"><small>${loud ? "Your teammate says" : "Your friends answer"}</small>
 <strong>${loud ? "“It gives the garden a haircut.”" : "“No.”"}</strong>${loud ? "They can’t say any part of the answer." : "Next you ask, “Do I go on a foot?” They say yes."}</div>
 ${picked ? `<p><b>${practiceAnswer === "right" ? "Got it!" : "Close call."} ${loud ? "It’s a lawn mower." : "You’re a sock."}</b> ${loud ? "A teammate taps Got it for a point or Pass to move on." : "You have eight questions, then one final guess. Your friends tap the answers."}</p>${next}` : `<div class="choices">${button("demo-right", first, "tile")}${button("demo-wrong", second, "tile")}</div>`}`
  );
}

function ready(): string {
  const loud = match.mode === "loud";
  const [title, rule] = clueRounds[Math.floor(match.turn / 2)] ?? [];
  const setup =
    match.turn === 0 && !loud
      ? `<label class="people">Players <select id="guessers">${Array.from({ length: 9 }, (_, i) => `<option ${guessers === i + 2 ? "selected" : ""}>${i + 2}</option>`).join("")}</select></label>`
      : "";
  return `<small>${games[featured].name} · ${loud ? "Round " + (1 + Math.floor(match.turn / 2)) + " of 3" : "One turn each"}</small>
 <h1>${loud ? teamNames[match.turn % 2] : "Player " + (match.turn + 1)}, you’re up!</h1>
 ${setup}
 <div class="lesson"><strong>${loud ? title : "Eight yes/no questions"}</strong>
 ${loud ? rule + " Five cards in 45 seconds. One point per correct guess." : "Ask up to eight questions, then make one final guess. Each correct guess earns the group a point."}</div>
 <div class="handoff">${coverArt(featured)}<div><b>${loud ? (match.turn < 2 ? "Pick your team’s guesser." : "Switch guessers.") : "Guesser, no peeking."}</b> Hold the phone to your forehead, screen facing out. A friend taps below.</div></div>
 ${button("begin", loud ? "Start 45 seconds" : "Show the secret card")}
 <p class="hint">${loud ? "Two teams take turns. Highest total after three rounds wins." : "Pass the phone clockwise after each guess."}</p>`;
}
function secondsLeft(): number {
  return Math.max(0, Math.ceil((match.endAt - Date.now()) / 1000));
}
function card(): string {
  const loud = match.mode === "loud",
    used = match.answers.length;
  const last = used === 8;
  const rule = loud
    ? clueRounds[Math.floor(match.turn / 2)][1]
    : last
      ? "Tell them to make one final guess."
      : "Say yes or no and tap it. A wrong guess counts as a no.";
  const count = loud
    ? `<span>${teamNames[match.turn % 2]} · ${match.cards.length + 1}/5</span><strong id="clock">${secondsLeft()}s</strong>`
    : `<span>Player ${match.turn + 1}</span><strong>${last ? "Final guess" : used === 7 ? "1 question left" : 8 - used + " questions left"}</strong>`;
  return `<div class="face ${loud ? "pink" : "aqua"}">
 <div class="status">${count}</div>
 <div class="word"><h1 class="${match.word.split(" ").some((part) => part.length > 9) ? "long" : ""}">${match.word}</h1></div>
 <div class="instructions">${rule}${!loud && used ? button("undo", "Undo", "undo") : ""}</div>
 <div>${loud || last ? "" : `<div class="choices">${button("answer-yes", "Yes", "tile")}${button("answer-no", "No", "tile")}</div>`}
 <div class="choices">${button("miss", loud ? "Pass" : last ? "Missed it" : "Give up", "tile")}${button("got", "Got it! +1", "tile hit")}</div></div>
 </div>`;
}
function recap(): string {
  const loud = match.mode === "loud";
  const [a, b] = match.scores;
  const final = match.turn === match.turns - 1;
  const earned = match.cards.filter((v) => v.correct).length;
  const headline = final
    ? loud
      ? a === b
        ? "A glorious tie!"
        : teamNames[a > b ? 0 : 1] + " win!"
      : a === match.turns
        ? "A clean sweep!"
        : a + " out of " + match.turns + "!"
    : loud
      ? earned === 5
        ? "Five for five!"
        : earned + " out of 5"
      : earned
        ? "Mystery solved!"
        : "Identity crisis.";
  const review = match.cards
    .map(({ word, correct }, i) =>
      button(
        "correct-" + i,
        `<span>${word}</span><b>${correct ? "✓ +1" : "0 pts"}</b>`,
        "adjust",
        `aria-label="Change score for ${word}" aria-pressed="${correct}"`,
      ),
    )
    .join("");
  return `<small>${games[featured].name} · ${final ? "Final score" : "Turn " + (match.turn + 1) + " of " + match.turns}</small>
 <h1>${headline}</h1><div class="standings">${loud ? `<span>The Rats <b>${a}</b></span><span>The Pigeons <b>${b}</b></span>` : `<span>Group score <b>${a} / ${match.turns}</b></span>`}</div>
 <div class="review">${review}</div><p class="hint">Tap a card to correct its score.</p>
 ${final ? button("ready", "Rematch · Fresh cards") + button("shelf", "Back to shelf", "link") : button("handoff", "Pass to " + (loud ? teamNames[(match.turn + 1) % 2] : "Player " + (match.turn + 2)) + " " + icon("right"))}`;
}
function submitCard(correct: boolean): void {
  if (stage !== "card") return;
  go(finishCard(match, correct, Date.now()) ? "recap" : "card");
}
function tick(): void {
  if (stage !== "card" || match.mode !== "loud") return;
  const seconds = secondsLeft();
  if (!seconds) return submitCard(false);
  const el = document.getElementById("clock")!;
  el.textContent = seconds + "s";
  el.classList.toggle("urgent", seconds <= 10);
}
setInterval(tick, 250);
document.addEventListener("visibilitychange", tick);
document.addEventListener("click", (event) => {
  const el = (event.target as Element).closest<HTMLButtonElement>("[data-do]");
  if (!el) return;
  const [action, n] = el.dataset.do!.split("-");
  switch (action) {
    case "onlineHost":
      return showForm(true);
    case "onlineJoin":
      return showForm(false);
    case "resume":
      showForm(false, rememberedCode());
      void enterRoom("", rememberedCode(), false);
      return;
    case "launch":
    case "advance":
    case "ride":
    case "commit":
    case "copy":
    case "close":
      return onlineAction(action, n);
    case "practice":
      practiceAnswer = "";
      return go("practice");
    case "demo":
      practiceAnswer = n;
      return go("practice");
    case "ready":
      match = newMatch(featured === 7 ? "loud" : "bin", guessers);
      return go("ready");
    case "begin":
      beginTurn(match, Date.now());
      return go("card");
    case "undo":
      match.answers.pop();
      return render(false);
    case "answer":
      if (match.answers.length < 8) match.answers.push(n === "yes");
      return render(false);
    case "miss":
    case "got":
      return submitCard(action === "got");
    case "handoff":
      match.turn++;
      return go("ready");
    case "correct": {
      const item = match.cards[+n];
      item.correct = !item.correct;
      match.scores[match.mode === "loud" ? match.turn % 2 : 0] += item.correct
        ? 1
        : -1;
      return render(false);
    }
    case "clear":
      filters.fill("");
      return go("shelf");
    case "shelf":
      if (stage === "room") exitRoom();
      start();
      return go("shelf");
    case "open":
      featured = +n;
      return go("details");
    case "random": {
      const ids = inPlay();
      featured = ids[Math.floor(Math.random() * ids.length)];
      return go("details");
    }
    case "host":
      start();
      return go("lobby");
    case "scan":
      start(true);
      return go("lobby");
    case "hands":
      start();
      return go("hands");
    case "route":
      selected = +n as Route;
      document
        .querySelectorAll(".routes button")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === el)));
      const submit =
        document.querySelector<HTMLButtonElement>('[data-do="lock"]')!;
      submit.disabled = false;
      submit.innerHTML =
        icon("lock") + " Lock " + offers(twistId())[selected - 1].name;
      return;
    case "swap":
      player = player === 2 ? 0 : 2;
      selected = null;
      return go(locked[player] ? "locked" : "pick");
    case "lock":
      if (selected) locked[player] = selected;
      selected = null;
      return go("locked");
    case "reveal":
      picks = scripted[twistId() - 1].map((p, i) => locked[i] ?? p);
      return go("reveal");
    case "count":
      picks = [...hands];
      return go("reveal");
    case "retry":
      if (hands.length) return go("hands");
      clearRound();
      return go("pick");
    case "next": {
      const offline = hands.length > 0;
      score(twistId(), picks).forEach((value, i) => (totals[i] += value));
      round++;
      clearRound();
      return go(offline ? "hands" : "talk");
    }
    case "rematch": {
      const offline = hands.length > 0;
      const previous = order;
      start(guest);
      const middle = shuffled([2, 3, 4]);
      if (middle[0] === previous[1]) middle.push(middle.shift()!);
      order = [1, ...middle, 5];
      return go(offline ? "hands" : "talk");
    }
    case "talk":
    case "join":
    case "pick":
    case "scores":
      return go(action);
  }
});
render();
bootRoom();
