// Static examples use the live route artwork and scoring rules. They cannot submit a move.
type GuideStep = { title: string; caption: string; picture: string };
let guidePage = 0;

function getawayVan(): string {
  const windows = ["Ari", "Bo", "Sam"]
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
  return `<svg class="vanArt" viewBox="0 0 320 124" role="img" aria-label="Ari, Bo and Sam plan to share the van">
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

function firstReveal(): string {
  const plan = escapePlan(0, 1, 4);
  const kept = resolveEscape(plan, [3, 3, 3, 1], undefined, 0, 0, 0);
  const broken = resolveEscape(plan, [3, 3, 1, 1], undefined, 0, 0, 0);
  const cell = (result: Outcome, i: number): string => {
    const points = result.points[i];
    const ride = result.routes[i];
    return `<td class="${points ? "earned" : "busted"}">${ride === 1 ? "Bike" : "Van"} ${points ? "+" + points : "0"}</td>`;
  };
  return `<table class="receipt" aria-label="Compare two endings to round one">
  <thead><tr><th>Player</th><th>You stick</th><th>You switch</th></tr></thead>
  <tbody>${["Ari", "Bo", "Sam (you)", "Dev"].map((name, i) => `<tr><th scope="row">${name}</th>${cell(kept, i)}${cell(broken, i)}</tr>`).join("")}</tbody></table>`;
}
function rideSnapshot(): string {
  const plan = escapePlan(0, 1, 4);
  return `<div class="screenCut"><div class="pulse"><b>Round 1 / 5</b><strong>32s</strong><span>2/4 locked</span></div>
  <div class="rideGrid">${plan.offers.map((_, i) => `<div class="route${i === 2 ? " chosen" : ""}">${rideFace(plan, i, false)}</div>`).join("")}</div>
  <span class="lockSample">${icon("lock")} Lock Van</span></div>`;
}

function heistLessons(): GuideStep[] {
  const names = ["Ari", "Bo", "Sam", "Dev"];
  const task = { job: 0, target: 1 };
  const plan = (n: number) => escapePlan(0, n, 4);
  const first = resolveEscape(plan(1), [3, 3, 3, 1], undefined, 0, 0, 0);
  const betrayal = resolveEscape(plan(2), [7, 3, 3, 4], first, 0, 0, 0);
  const collision = resolveEscape(plan(2), [7, 3, 7, 4], first, 0, 0, 0);
  const raid = patrol(plan(3), 1, 0);
  const police = resolveEscape(plan(3), [2, 4, 2, 1], betrayal, raid, 0, 1);
  const theft = resolveEscape(
    plan(4),
    [4, 2, 6, 1],
    police,
    patrol(plan(4), 2, 1),
    1,
    2,
  );
  const finale = resolveEscape(
    plan(5),
    [3, 3, 3, 4],
    theft,
    patrol(plan(5), 0, 0),
    0,
    0,
  );
  const total = payout([first, betrayal, police, theft, finale], 2, task);
  const panel = (label: string, lines: string[]) =>
    `<div class="heistDemo"><strong>${label}</strong>${lines.map((line) => `<span>${line}</span>`).join("")}</div>`;
  return [
    {
      title: "Your secret job and a hot bike",
      picture: panel(icon("lock") + " Sam’s secret agenda", [
        jobLabel(task, names),
        "✓ Van with Bo · 1/1 · +5 at the end",
        icon(1) +
          " Dev’s bike · +5 now → +" +
          rideValue(plan(2), 1, true, 1) +
          " next time",
      ]),
      caption:
        "Check your private agenda before making deals. Sam and Bo both scored in the van, so Sam’s task is done. Dev’s first bike escape flags the bike for Dev alone. It now pays 1, or 2 in the finale.",
    },
    {
      title: "Round 2 · Double Cross",
      picture: panel(icon(3) + " Three in the van", [
        "Ari betrays · Ari +" + betrayal.points[0] + " · Bo 0 · Sam 0",
        "Sam betrays too · Both 0 · Bo +" + collision.points[1],
        "Van → Double Cross → Lock",
      ]),
      caption:
        "Pick the van or sidecar and tap Double Cross before locking. In a full ride, one traitor takes the fare plus 3. Two or more traitors get zero and honest riders score. It costs your one use even if the ride fails.",
    },
    {
      title: "Round 3 · Who’s lying?",
      picture: panel("Dev’s private police tip", [
        "Police on the " + plan(3).offers[raid - 1].name,
        "Dev tells you “It’s the van. Trust me.”",
        icon(2) + " Sam and Ari · 3 − 2 = " + police.points[2] + " each",
      ]),
      caption:
        "From now on one player knows which ride loses 2 points and can bluff. Walking is safe. Check this round’s extra rule too. You might have to whisper, lose the bike or get 6 for walking alone.",
    },
    {
      title: "Round 4 · Steal the diamond",
      picture: panel("◆ " + names[theft.before] + " holds the diamond", [
        icon(2) + " Bo + Sam · Exactly 2",
        "Sam arms Double Cross · Bo stays loyal",
        "Bo 0 → ◆ " + names[theft.holder] + " +" + theft.points[2],
      ]),
      caption:
        "Join the holder’s van or sidecar. Fill every seat and be the only traitor. Now you hold the diamond. Watch the round banner for a free Double Cross or a list of who can still betray.",
    },
    {
      title: "Round 5 · Keep it or lose it",
      picture: panel("◆ Sam’s final score", [
        "Van with no traitors · 4 × 2 = " + finale.points[2],
        "Five rounds · " +
          (total.total - total.bonus - total.gem) +
          " ride points",
        "Agenda +" +
          total.bonus +
          " · Diamond +" +
          total.gem +
          " · Total " +
          total.total,
      ]),
      caption:
        "Vehicles pay double. Walking stays at 1. You can steal the diamond again. If the holder times out or gets the headcount wrong, a random scorer gets it. Nobody scores? It’s lost. High score wins. Ties share the win.",
    },
  ];
}

function getawayGuide(): GuideStep[] {
  return [
    {
      title: "Make a deal out loud",
      picture: `<div class="planArt">${getawayVan()}<b>${icon(1)} Dev · “I call the bike!”</b></div>`,
      caption:
        "You’re Sam. Tell Ari and Bo “I’ll join you in the van.” Dev wants the bike. You can lie. Score the most points over five rounds to win.",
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
            "Everyone shows 1–4 fingers together. Hold up three for the van or one for the bike. One player enters each number clockwise.",
        }
      : {
          title: "Lock your ride in secret",
          picture: rideSnapshot(),
          caption:
            "Tap Van, then Lock Van within 60 seconds. Or risk the bike for 5 points. Is Dev bluffing? Everyone reveals together. No lock means zero.",
        },
    {
      title: "Every ride needs an exact fit",
      picture: firstReveal(),
      caption:
        "Keep the deal and all four score. Switch to Dev’s bike and nobody scores. The van is one short and the bike has two riders. Walking always pays.",
    },
    ...(portableGame ? [] : heistLessons()),
  ];
}

function foreheadGuide(loud: boolean): GuideStep[] {
  const card = loud ? "Lawn mower" : "Sock";
  const choice = loud ? ["Pass", "Got it! +1"] : ["Yes", "No"];
  return [
    {
      title: "Sam guesses. Jo taps.",
      picture: `<svg role="img" aria-label="Guesser holding the phone above their eyes, with the word facing the group" class="vanArt" viewBox="0 0 300 126"><g stroke="#100e18" stroke-width="5" stroke-linejoin="round"><path fill="#fcad75" d="M96 20H204V78Q150 160 96 78Z"/><path d="M114 73l16 3M186 73l-16 3M133 93Q150 110 167 93" fill="none"/><rect x="64" y="6" width="172" height="54" rx="9" fill="var(--tag)"/><path d="M27 135L47 57Q50 24 64 34L78 51L69 77L57 135M273 135L253 57Q250 24 236 34L222 51L231 77L243 135" fill="#fcad75"/></g><text x="150" y="44" font-family="Bang" font-size="30" fill="#100e18" text-anchor="middle">${card}</text></svg>`,
      caption: loud
        ? "Split into two teams. Sam holds the screen facing teammates. Jo taps Start and gives clues. Most points after three rounds wins."
        : "Sam holds the screen facing friends. Jo taps Show and reads the topic aloud. For Sock, say “Things you wear”. Aim for a group total of one point per player.",
    },
    {
      title: loud ? "Describe it without naming it" : "Narrow it down",
      picture: `<div class="exampleTurn"><div class="dialogue"><b>${loud ? "Jo · “It cuts the grass.”" : "Sam · “Do I go on a foot?”"}</b><b>${loud ? "Sam · “Lawn mower!”" : "Jo · “Yes!”"}</b></div><div class="sampleTaps"><span>${choice[0]}</span><span>${choice[1]}</span></div></div>`,
      caption: loud
        ? "Jo taps Got it for 1 point. Saying “lawn” breaks the rule. Tap Pass for zero. Try five cards in 45 seconds."
        : "Jo says and taps Yes. Sam guesses “Shoe?” Jo taps No. That uses two of eight questions. Sam still gets a final guess.",
    },
    {
      title: loud
        ? "Take turns and change the rules"
        : "Choose help or go for two",
      picture: `<div class="exampleScores"><span>${loud ? "4 right" : "Sock · No help"}<b>+${loud ? 4 : 2}</b></span><span>${loud ? "4 right with dare" : "Sock · With help"}<b>+${loud ? turnPoints(4, true) : 1}</b></span><span>${loud ? "3 right with dare" : "Missed it"}<b>${loud ? "+" + turnPoints(3, true) : "0"}</b></span></div>`,
      caption: loud
        ? "Both teams play the same rule. Swap guessers next round. Each team can take one dare before a turn. Four or five right earns 2 extra. Otherwise lose 1, minimum zero."
        : "After four questions, Sam can trade a point for the first letter and a mime. Jo taps Got it for a correct guess. Pass clockwise until everyone has played.",
    },
  ];
}

function guideSteps(game: number): GuideStep[] {
  return game === 1
    ? newsGuide()
    : game === 0
      ? getawayGuide()
      : foreheadGuide(game === 7);
}
function tutorial(game: number, steps: GuideStep[] = guideSteps(game)): string {
  const step = steps[guidePage];
  const last = guidePage === steps.length - 1;
  return `<section class="guide g${game}" aria-label="How to play">
  <div class="guideHeading"><h2>How to play</h2><span>Step ${guidePage + 1} of ${steps.length}</span></div>
  ${game === 0 && steps.length === 8 ? `<div class="lessonMenu">${["Deal", "Lock", "Seats", "Agenda + bike", "Double Cross", "Police", "Steal the diamond", "Finale"].map((name, i) => button("guide-" + i, name, "lessonTab", `aria-pressed="${guidePage === i}"`)).join("")}</div>` : ""}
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
  const game = stage === "room" ? (table?.edition === 6 ? 1 : 0) : featured;
  const steps = guideSteps(game);
  guidePage = /^\d$/.test(direction)
    ? Number(direction)
    : direction === "next"
      ? (guidePage + 1) % steps.length
      : Math.max(0, guidePage - 1);
  guide.outerHTML = tutorial(game, steps);
  const moved = app.querySelector<HTMLElement>(".guide")!;
  moved
    .querySelector<HTMLButtonElement>(
      `[data-do="guide-${/^\d$/.test(direction) ? direction : guidePage === 0 ? "next" : direction}"]`,
    )
    ?.focus({ preventScroll: true });
  if (
    moved.getBoundingClientRect().bottom > window.innerHeight ||
    moved.getBoundingClientRect().top < 0
  )
    moved.scrollIntoView?.({ block: "nearest" });
}
function rulesHelp(): string {
  const full = stage === "room" && (table?.edition ?? 0) >= 4;
  return `<details class="help"><summary>How to play</summary><p>Make deals out loud, then choose in secret. Walking always pays. Score the most points over five rounds to win.</p>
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
