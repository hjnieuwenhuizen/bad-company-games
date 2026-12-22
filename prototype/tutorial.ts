// Static examples use the live route artwork and scoring rules. They cannot submit a move.
type GuideStep = { title: string; caption: string; picture: string };
let guidePage = 0;

function getawayVan(): string {
  const windows = ["Ari", "Bo", "You"]
    .map(
      (name, i) => `
    <g transform="translate(${59 + i * 58} 22)">
      <rect width="51" height="44" rx="6" fill="#171522"/>
      <g transform="translate(26 26) rotate(${[8, -7, 4][i]})" stroke-width="2.2">
        <path fill="${["#a988e7", "#54efda", "#ff8cba"][i]}" d="M-17 -5L-20 -19L-8 -14Q0 -18 8 -14L20 -19L17 -5L21 5L13 6Q0 22 -13 6L-21 5Z"/>
        <path fill="#fff3dc" d="M-16 -4Q0 -1 16 -4L12 7Q0 21 -12 7Z"/>
        <path fill="#181520" d="M-17 -8Q0 -3 17 -8L15 2L6 4L0 0L-6 4L-15 2Z"/>
        <path d="M-11 -4l5 2M11 -4L6 -2" stroke="#fff"/>
        <path d="M-3 4h6l-3 3Z" fill="#181520"/>
      </g>
      <text x="25" y="61" stroke="none" fill="#15131b" font-family="Bang" text-anchor="middle" font-size="16">${name}</text>
    </g>`,
    )
    .join("");
  return `<svg class="vanArt" viewBox="0 0 320 124" role="img" aria-label="Ari, Bo and you fill the three seats in a van">
    <ellipse cx="170" cy="110" rx="130" ry="6" fill="#110f18"/>
    <path d="M5 42h29M18 55h25M4 76h31M13 89h32" stroke="#fff8e9" stroke-width="4" stroke-linecap="round"/>
    <g transform="rotate(-3 165 62)" stroke="#100e18" stroke-width="4" stroke-linejoin="round">
      <path fill="#ffdc33" d="M44 28Q45 12 61 12H225Q238 12 245 24L264 57L288 65Q297 69 297 80V96H44Z"/>
      <path fill="#f5a324" stroke="none" d="M47 86H295V94H47Z"/>
      <path d="M235 25L254 57H235Z" fill="#8fdede"/>
      <path d="M284 70h13v11h-13zM39 87h19v10H39zM280 88h22v10h-22z" fill="#fff8e9"/>
      ${windows}
      ${[63, 250].map((x) => `<circle cx="${x}" cy="96" r="17" fill="#302d40"/><circle cx="${x}" cy="96" r="8" fill="#fff8e9"/>`).join("")}
    </g></svg>`;
}

function escapeExample(cross: boolean): string {
  const plan = escapePlan(0, 2, 4);
  const cases: [string, Move[]][] = cross
    ? [
        ["Nobody betrays", [3, 3, 3, 1]],
        ["You betray", [3, 3, 7, 1]],
        ["You & Bo betray", [3, 7, 7, 1]],
      ]
    : [
        ["Three in the van", [3, 3, 3, 1]],
        ["Two in the van", [3, 3, 4, 1]],
        ["Four in the van", [3, 3, 3, 3]],
      ];
  const rows = cases.map(([label, moves]) => {
    const result = resolveEscape(plan, moves, undefined, 0, 0, 0);
    const values = cross ? result.points.slice(0, 3) : [result.points[0]];
    return `<tr><th scope="row">${label}</th>${values.map((n) => `<td class="${n ? "earned" : "busted"}">${n ? "+" + n : "0"}</td>`).join("")}</tr>`;
  });
  const labels = cross ? ["Ari", "Bo", "You"] : ["Each"];
  return `<table class="receipt ${cross ? "trick" : ""}" aria-label="Van payouts in points">
  <thead><tr><th><span>${icon(3)} Van · 3 seats</span></th>${labels.map((label) => `<th scope="col">${label}</th>`).join("")}</tr></thead>
  <tbody>${rows.join("")}</tbody></table>`;
}
function rideSnapshot(): string {
  const plan = escapePlan(0, 1, 4);
  return `<div class="screenCut"><div class="pulse"><b>Round 1 / 5</b><strong>32s</strong><span>2/4 locked</span></div>
  <div class="rideGrid">${plan.offers.map((_, i) => `<div class="route${i === 2 ? " chosen" : ""}">${rideFace(plan, i, false)}</div>`).join("")}</div>
  <span class="lockSample">${icon("lock")} Lock Van</span></div>`;
}
function getawayGuide(): GuideStep[] {
  const steps: GuideStep[] = [
    {
      title: "Make a deal out loud",
      picture: getawayVan(),
      caption:
        "You robbed a casino together. Win by scoring the most points over five rounds. Ari and Bo need a third person for the van. Tell them “I’m in!”",
    },
    portableGame
      ? {
          title: "Count down and show fingers",
          picture: `<div class="fingerKey">${offers(1)
            .map(
              (r, i) => `<span>${icon(i + 1)}<b>${i + 1}</b> ${r.name}</span>`,
            )
            .join("")}</div>`,
          caption:
            "Everyone shows 1–4 fingers at the same time. Hold up three for the van. One person enters the numbers clockwise on the phone.",
        }
      : {
          title: "Lock your ride in secret",
          picture: rideSnapshot(),
          caption:
            "Tap Van, then Lock Van. Or lie and take the bike for 5 if you’re alone. Lock within 60 seconds or score zero. All picks appear together.",
        },
    {
      title: "Fill every seat exactly",
      picture: escapeExample(false),
      caption:
        "Three in the van? You each get 4 points. Leave Ari and Bo alone and they get zero. Four riders also get zero. Walking always scores.",
    },
  ];
  if (portableGame)
    return [
      ...steps,
      {
        title: "Play five rounds",
        picture: `<div class="sampleScore">${icon("users")} You +4 <span>Bo +4</span> Ari +4</div>`,
        caption:
          "Read the new rule aloud each round. The phone adds up the points. Highest total after five rounds wins.",
      },
    ];
  return [
    ...steps,
    {
      title: "Betray your passengers",
      picture: escapeExample(true),
      caption:
        "You get one Double Cross from round 2. Tap it before locking a van or sidecar. Betray alone for 3 extra points. Two traitors? Only honest riders score.",
    },
    {
      title: "Keep your secrets",
      picture: `<div class="secrets"><div class="mission"><small>${icon("lock")} Your agenda · +5</small>Score on three different routes</div><div class="intercept">Police tip · Van −2</div></div>`,
      caption:
        "Finish your private task for 5 extra points. From round 3, one player knows which ride loses 2 points. Ask them. They can bluff.",
    },
    {
      title: "Steal the diamond",
      picture: `<div class="loot"><svg viewBox="0 0 96 76" aria-hidden="true"><path d="M3 26L22 4H74L93 26L48 72Z" fill="#70efdb"/><path d="M3 26H93M22 4L31 26L48 72L65 26L74 4M31 26L48 4L65 26" stroke="#173b4d" stroke-width="4" fill="none"/></svg><strong>+5</strong></div>`,
      caption:
        "In round 4, someone gets the diamond. Betray them in the same full ride to steal it. Keep it for 5 points. Vehicles pay double in round 5. Highest total wins.",
    },
  ];
}

function foreheadGuide(loud: boolean): GuideStep[] {
  const card = loud ? "Lawn mower" : "Sock";
  return [
    {
      title: "Screen facing your friends",
      picture: `<svg role="img" aria-label="Guesser holding the phone above their eyes, with the word facing the group" class="vanArt" viewBox="0 0 300 126"><g stroke="#100e18" stroke-width="5" stroke-linejoin="round"><path fill="#fcad75" d="M96 20H204V78Q150 160 96 78Z"/><path d="M114 73l16 3M186 73l-16 3M133 93Q150 110 167 93" fill="none"/><rect x="64" y="6" width="172" height="54" rx="9" fill="var(--tag)"/><path d="M27 135L47 57Q50 24 64 34L78 51L69 77L57 135M273 135L253 57Q250 24 236 34L222 51L231 77L243 135" fill="#fcad75"/></g><text x="150" y="44" font-family="Bang" font-size="30" fill="#100e18" text-anchor="middle">${card}</text></svg>`,
      caption:
        (loud ? "Split into two teams. " : "") +
        "One person holds the phone against their forehead. A friend starts the turn so the guesser can’t see the word.",
    },
    {
      title: loud ? "Give clues out loud" : "Ask yes or no questions",
      picture: `<div class="dialogue"><b>${loud ? "“It gives the garden a haircut.”" : "“Do I go on a foot?”"}</b><b>${loud ? "“A lawn mower!”" : "“Yes!”"}</b></div>`,
      caption: loud
        ? "Your team describes the card without saying the answer. A friend taps Got it for a point or Pass for zero. Guess up to five cards in 45 seconds."
        : "A friend says and taps Yes or No. A wrong guess uses one question. After four questions a friend can mime a clue.",
    },
    {
      title: loud ? "Swap teams" : "Take a final guess",
      picture: `<div class="lockSample">${loud ? "The Rats +1" : "Sock · Got it! +1"}</div>`,
      caption: loud
        ? "Both teams get a turn with the same clue rule. Then switch guessers and follow the next rule. Highest score after three rounds wins."
        : "After eight questions make one last guess. Each correct answer earns the group a point. Pass clockwise until everyone has played.",
    },
  ];
}

function guideSteps(game: number): GuideStep[] {
  return game === 0 ? getawayGuide() : foreheadGuide(game === 7);
}
function tutorial(game: number, steps: GuideStep[] = guideSteps(game)): string {
  const step = steps[guidePage];
  const last = guidePage === steps.length - 1;
  return `<section class="guide g${game}" aria-label="How to play">
  <div class="guideHeading"><h2>How to play</h2><span>Step ${guidePage + 1} of ${steps.length}</span></div>
  <div class="slide" aria-live="polite" aria-atomic="true">
    <div class="picture">${step.picture}</div>
    <h3>${step.title}</h3><p>${step.caption}</p>
  </div>
  <div class="guideNav">${button("guide-prev", icon("left") + " Back", "guideBtn", guidePage === 0 ? "disabled" : "")}
  <div class="guideDots" aria-hidden="true">${steps.map((_, i) => `<i class="${i === guidePage ? "on" : ""}"></i>`).join("")}</div>
  ${button("guide-next", last ? "Read again" : "Next " + icon("right"), "guideBtn forward")}</div></section>`;
}
function changeGuide(direction: string): void {
  const guide = app.querySelector<HTMLElement>(".guide");
  if (!guide) return;
  const game = stage === "room" ? 0 : featured;
  const steps = guideSteps(game);
  guidePage =
    direction === "next"
      ? (guidePage + 1) % steps.length
      : Math.max(0, guidePage - 1);
  guide.outerHTML = tutorial(game, steps);
  const moved = app.querySelector<HTMLElement>(".guide")!;
  moved
    .querySelector<HTMLButtonElement>(
      `[data-do="guide-${guidePage === 0 ? "next" : direction}"]`,
    )
    ?.focus({ preventScroll: true });
  if (
    moved.getBoundingClientRect().bottom > window.innerHeight ||
    moved.getBoundingClientRect().top < 0
  )
    moved.scrollIntoView?.({ block: "nearest" });
}
function rulesHelp(): string {
  const full = stage === "room" && table?.edition === 4;
  return `<details class="help"><summary>How to play</summary><p>Make deals out loud, then choose in secret. Walking always pays. Most points after five rounds wins.</p>
    <p>Check the seats each round. “Exactly 2” means both riders score the listed points. One or three riders get zero.</p>
    ${
      full
        ? `<ul class="gloss">
      <li><b>Secret agenda</b> · Finish your private task for +5 at the end. Never show your phone.</li>
      <li><b>Motorbike</b> · Escape on it once and the cops flag your plates. Future bike rides pay 1, or 2 in the finale.</li>
      <li><b>Double Cross</b> · From round 2, pick the van or sidecar and arm it before locking. Spend it once, even on a miss. One traitor takes the ride payout plus 3. Their partners score zero. If two or more betray, only honest passengers score.</li>
      <li><b>Police</b> · From round 3, one person sees the raided ride. They can lie. A raid cuts payouts by 2, never below zero.</li>
      <li><b>Diamond</b> · From round 4, betray its holder on the same ride to steal it. A wrong headcount or timeout passes it to a random scorer. If nobody scores it’s lost. Keep it for +5 at the finish.</li>
      <li><b>Finale</b> · Vehicles pay double. Bonuses stay fixed. Ties share the win.</li>
    </ul>`
        : ""
    }
    <p>${stage === "room" ? "You can change your mind until you lock. After that, your choice is final. The timer keeps running while you read." : "Show the route number with your fingers at the same time. One player records the picks clockwise."}</p>
  </details>`;
}
