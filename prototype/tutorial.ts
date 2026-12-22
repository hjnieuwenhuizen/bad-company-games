// Static examples use the live route artwork and scoring rules. They cannot submit a move.
type GuideStep = {
  title: string;
  caption: string;
  detail?: string;
  picture: string;
  example?: Example;
};

type Example = { prompt: string; options: [string, string][] };
let lessonPick = -1;
function decision(example?: Example): string {
  if (!example) return "";
  const selected = example.options[lessonPick];
  return `<div class="worked"><b>${example.prompt}</b><div>${example.options.map(([label], i) => button("example-" + i, label, "tryPick", `aria-pressed="${i === lessonPick}"`)).join("")}</div>${selected ? `<p role="status">${selected[1]}</p>` : ""}</div>`;
}
function pickExample(index: number): void {
  const box = app.querySelector(".worked");
  if (!box) return;
  const step = guideSteps(stage === "room" ? roomGame(table) : featured)[
    guidePage
  ];
  if (!step.example?.options[index]) return;
  lessonPick = index;
  box.outerHTML = decision(step.example);
  const current = app.querySelector<HTMLElement>(".worked")!;
  current
    .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    ?.focus({ preventScroll: true });
  current.scrollIntoView?.({ block: "nearest" });
}
function roomGame(t?: RoomTable): number {
  return t?.edition === 7 ? 2 : t?.edition === 6 ? 1 : 0;
}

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
      title: "Why you might change rides",
      picture: panel(icon("lock") + " Sam’s secret agenda", [
        jobLabel(task, names),
        "✓ Van with Bo · 1/1 · +5 at the end",
        icon(1) +
          " Dev’s bike · +5 now → +" +
          rideValue(plan(2), 1, true, 1) +
          " next time",
      ]),
      caption:
        "Read your secret agenda before you make a promise. It’s a private task worth 5 extra points at the end. Yours is to score in the same vehicle as Bo. Since you both earned points in the van, you’ve already done it.",
      detail:
        "The police spotted Dev’s bike. From now on, it pays Dev only 1 point, or 2 in the finale. Your bike still pays 5 until you escape on it yourself. Now you have a reason to change your plan.",
    },
    {
      title: "Round 2 · Double Cross",
      picture: panel(icon(3) + " Three in the van", [
        "Ari betrays · Ari +" + betrayal.points[0] + " · Bo 0 · Sam 0",
        "Sam betrays too · Both 0 · Bo +" + collision.points[1],
        "Van → Double Cross → Lock",
      ]),
      caption:
        "From round 2, you can betray the people sharing your ride. Tap Van or Sidecar, then <b>Double Cross</b> before locking. It costs your one use even if the ride fails.",
      detail:
        "Imagine the same three people fill the van again. If only Ari betrays, Ari takes the usual 4 plus 3 extra. You and Bo get zero. If you betray too, both traitors get zero and Bo still earns 4.",
      example: {
        prompt: "Ari already plans to betray you. What happens if you…",
        options: [
          [
            "Betray too",
            "Both traitors get 0. Bo gets " +
              collision.points[1] +
              ". You have spent your Double Cross.",
          ],
          [
            "Save it",
            "Ari takes " +
              betrayal.points[0] +
              ". You score 0 but can still betray the diamond holder later.",
          ],
        ],
      },
    },
    {
      title: "Round 3 · Who’s lying?",
      picture: panel("Dev’s private police tip", [
        "Police on the " + plan(3).offers[raid - 1].name,
        "Dev tells you “It’s the van. Trust me.”",
        icon(2) + " Sam and Ari · 3 − 2 = " + police.points[2] + " each",
      ]),
      caption:
        "From round 3 onwards, one player sees a private police tip each round and can bluff. Dev says to avoid the van, so you and Ari pick the sidecar. Dev lied. The police take 2 points from each of you, leaving 1 each.",
      detail:
        "A penalty can’t take you below zero. Walking avoids the police. Read the extra rule on the screen too. You may have to whisper your deals, play without the bike or get 6 for walking alone.",
    },
    {
      title: "Round 4 · Steal the diamond",
      picture: panel("◆ " + names[theft.before] + " holds the diamond", [
        icon(2) + " Bo + Sam · Exactly 2",
        "Sam arms Double Cross · Bo stays loyal",
        "Bo 0 → ◆ " + names[theft.holder] + " +" + theft.points[2],
      ]),
      caption:
        "Bo has the diamond. Whoever holds it at the end earns 5 extra points. To steal it, join Bo in a van or sidecar, fill every seat exactly and be the only person to use Double Cross.",
      detail:
        "Suppose you saved your Double Cross in round 2. Tell Bo, “Let’s take the sidecar. Easy three points.” Check the rule first. It either shows who can still betray or gives everyone a free use just this round, even if they’ve already used theirs.",
      example: {
        prompt:
          "Bo has the diamond and locks Sidecar. Nobody else joins. You tap…",
        options: [
          [
            "Sidecar",
            "Two seats filled. You both earn 3 and Bo keeps the diamond.",
          ],
          [
            "Sidecar + Double Cross",
            "You lock it. Bo stays loyal so you get " +
              theft.points[2] +
              " and steal the diamond. If Bo also betrays, both get 0 and Bo keeps it.",
          ],
        ],
      },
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
        "Vehicles pay double in the last round. Walking still pays 1. The betrayal bonus stays at 3 and the police still take 2. You can steal the diamond again. In rounds 4 and 5, if its holder times out or gets the headcount wrong, a random scorer gets it. If nobody scored, it’s lost.",
      detail:
        "You kept your promise in round 1, lost to Ari, paid the police, stole the diamond and escaped in a full van. That’s 4 + 0 + 1 + 6 + 8 = 19. Add 5 for your agenda and 5 for keeping the diamond. The highest total wins. If you tie for first, you share the win.",
    },
  ];
}

function getawayGuide(): GuideStep[] {
  return [
    {
      title: "Make a deal out loud",
      picture: `<div class="planArt">${getawayVan()}<b>${icon(1)} Dev · “I call the bike!”</b></div>`,
      caption:
        "You robbed a casino together. Now each of you wants to get away with the most points. You have five rounds to do it. You can promise your friends a seat and then pick a different ride.",
      detail:
        "You’re Sam. The van needs exactly three people. Tell Ari and Bo, “Let’s take the van. That’s 4 points each.” Dev says he’s taking the bike alone for 5. Do you believe him?",
      example: {
        prompt: "Ari and Bo choose the van. Dev takes the bike. Your move?",
        options: [
          [
            "Van",
            "You fill the third seat. You, Ari and Bo get 4 each. Dev escapes alone for 5.",
          ],
          [
            "Bike",
            "You and Dev both get 0. The bike only fits one. Ari and Bo are a person short, so they get 0 too.",
          ],
          [
            "Walk",
            "You take a safe 1. Dev gets 5. With only two in the van, Ari and Bo get 0.",
          ],
        ],
      },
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
            "Choose the number of players on the phone and agree who is Player 1. Take about 45 seconds to talk. Then count to three and all show your choices at the same time.",
          detail:
            "Hold up three for the van, two for the sidecar, one for the bike or four to walk. One person enters the numbers clockwise from Player 1 and taps <b>Score round</b>. Keep the same order each round.",
        }
      : {
          title: "Lock your ride in secret",
          picture: rideSnapshot(),
          caption:
            "Everyone uses their own phone. Look at the seats and points on each ride. The bike needs one rider, the sidecar needs two and the van needs three. Any number can walk for 1 point.",
          detail:
            "To keep your promise, tap <b>Van</b>, then <b>Lock Van</b> within 60 seconds. You can change rides until you lock. Everyone reveals together when all players lock or time runs out. No lock means zero.",
        },
    {
      title: "Every ride needs an exact fit",
      picture: firstReveal(),
      caption:
        "Read the two columns as different endings. In the first, you kept your promise. The van has three riders and Dev gets the bike. All four of you score.",
      detail:
        "In the second, you tried to beat Dev to the bike. The van is one short and the bike has one rider too many. Everyone scores zero. If you’d walked instead, you’d have earned 1 and Dev would still get 5.",
    },
    ...(portableGame
      ? [
          {
            title: "Check the new seats each round",
            picture: `<div class="heistDemo"><strong>Round 5 · Last ferry</strong><span>Two in the sidecar · +${score(5, [2, 2, 4, 4])[0]} each</span><span>Bike empty · Walk +${score(5, [2, 2, 4, 4])[2]}</span><span>Bike taken · Walk +${score(5, [2, 2, 1, 4])[3]}</span></div>`,
            caption:
              "Before each round, read the new rule out loud. It can change how many people fit in a vehicle or what it pays. If someone entered the wrong number, tap <b>Correct choices</b> before moving on to <b>See scores</b>.",
            detail:
              "In round 5, you and Bo take the sidecar for 6 each. If no one picks the bike, walkers get 3. Even one bike pick drops that to 1. Add all five rounds together. The highest total wins. If you tie for first, you share the win.",
          },
        ]
      : heistLessons()),
  ];
}

function foreheadPicture(card: string): string {
  return `<svg role="img" aria-label="Guesser holding the phone above their eyes, with the word facing the group" class="vanArt" viewBox="0 0 300 126"><g stroke="#100e18" stroke-width="5" stroke-linejoin="round"><path fill="#fcad75" d="M96 20H204V78Q150 160 96 78Z"/><path d="M114 73l16 3M186 73l-16 3M133 93Q150 110 167 93" fill="none"/><rect x="64" y="6" width="172" height="54" rx="9" fill="var(--tag)"/><path d="M27 135L47 57Q50 24 64 34L78 51L69 77L57 135M273 135L253 57Q250 24 236 34L222 51L231 77L243 135" fill="#fcad75"/></g><text x="150" y="44" font-family="Bang" font-size="${card.length > 12 ? 21 : 30}" fill="#100e18" text-anchor="middle">${card}</text></svg>`;
}

function scene(heading: string, ...lines: string[]): string {
  return `<div class="heistDemo"><strong>${heading}</strong>${lines.map((line) => `<span>${line}</span>`).join("")}</div>`;
}

function binGuide(): GuideStep[] {
  const sample = byWordId.get("sunflowerseeds")!;
  return [
    {
      title: "Can you guess what’s on your forehead?",
      picture: foreheadPicture(sample.word),
      caption:
        "You’re all on one team. Choose a category and the number of players. Everyone gets one turn to guess a secret answer. With four players, you need at least 4 points between you to win.",
      detail: `Sam holds the phone against their forehead with the screen facing Jo. Jo taps <b>Show the secret card</b> and reads only the topic aloud. If nobody recognises the answer, tap <b>Swap once</b> before the first question.`,
      example: {
        prompt: "You’re Jo. What do you say to Sam?",
        options: [
          [
            sample.topic,
            "Exactly. Sam now has up to eight yes/no questions to figure out which one.",
          ],
          [
            sample.word,
            "That’s the answer! Tap Swap once and read just the new topic.",
          ],
        ],
      },
    },
    {
      title: "Answer out loud, then tap",
      picture: scene(
        "Jo says “" + sample.topic + "”",
        "Sam · “Am I a nut?”  →  No",
        "Sam · “Do I grow on a tree?”  →  No",
        "Sam · “Do I have a shell?”  →  Yes",
      ),
      caption:
        "Sam can ask up to eight questions. Jo says the answer and taps <b>Yes</b> or <b>No</b> each time. There’s no timer. If Jo taps the wrong button, <b>Undo</b> removes the last answer.",
      detail:
        "Sam tries “Pumpkin seeds?” Jo taps <b>No</b>. A wrong guess uses a question too. That was the fourth, so Sam has four left. If Sam names the card correctly, tap <b>Got it! +2</b> straight away.",
    },
    {
      title: "Ask for a hint or play for two",
      picture: hintList(sample),
      caption:
        "After four questions, Sam can ask for help. Jo taps <b>Show hints</b> and reads the first hint aloud. If Sam is still stuck, Jo can read the second one too. Neither hint uses a question.",
      detail:
        "Showing hints drops the reward from 2 points to 1 for this turn. That choice can’t be taken back. Sam hears “From a tall yellow flower” and guesses “Sunflower seeds!”",
      example: {
        prompt: "Which button should Jo tap now?",
        options: [
          [
            "Got it! +1",
            "Correct. Sam earns 1 instead of 2 because Jo opened the hints. The turn ends.",
          ],
          [
            "Yes",
            "Yes records a question. Tap Got it! to score a correct guess and finish the turn.",
          ],
        ],
      },
    },
    {
      title: "You get one last guess",
      picture: scene(
        "What if Sam needs all eight?",
        "8 questions used · Final guess",
        "Sam · “Sunflower seeds?”",
        "Right without hints +2 · With hints +1",
      ),
      caption:
        "After the eighth answer, Sam gets one last guess. Jo can still open the hints before Sam guesses. Tap <b>Got it!</b> if Sam gets it right or <b>Missed it</b> for zero.",
      detail:
        "If Sam wants to stop earlier, tap <b>Give up</b> for zero. Made a scoring mistake? Tap the card on the results screen to correct it before passing the phone.",
    },
    {
      title: "Pass the phone clockwise",
      picture: scene(
        "Four friends need 4 points",
        "Sam used hints +1 · Jo solved it alone +2",
        "Ari missed +0 · Dev used hints +1",
        "Total 4 · Everyone wins!",
      ),
      caption:
        "Now it’s Jo’s turn to hold the phone. Pick a new reader. Make sure the screen faces away from Jo before revealing the next card.",
      detail:
        "Keep going until everyone has guessed once. Add up your points and compare them with the number of players. You can still win together even if someone misses their card.",
    },
  ];
}

function loudGuide(): GuideStep[] {
  return [
    {
      title: "Who can guess the most cards?",
      picture: foreheadPicture("Toaster"),
      caption:
        "Split into two teams, the Rats and the Pigeons. The Rats go first. Sam guesses and Jo gives clues. The other team listens for broken rules. The team with the most points after three rounds wins.",
      detail:
        "Sam holds the phone against their forehead so only the others see the screen. Jo taps <b>Start 45 seconds</b>. In round one, describe the card without saying any part of its name.",
      example: {
        prompt: "The card says Toaster. Which clue would you give?",
        options: [
          [
            "Bread pops up",
            "Sam shouts “Toaster!” Tap Got it! to score a point and see the next card.",
          ],
          [
            "It makes toast",
            "“Toast” gives away part of the answer. Tap Pass for 0 and keep going.",
          ],
        ],
      },
    },
    {
      title: "Keep guessing until the buzzer",
      picture: scene(
        "One turn for the Rats",
        "Jo · “Bread goes in. Breakfast jumps out.”",
        "Sam · “Toaster!”  →  Got it! +1",
        "Next card · Umbrella",
      ),
      caption:
        "Jo taps <b>Got it!</b> for each correct answer. There’s no limit on guesses per card. If you’re stuck or someone breaks the rule, tap <b>Pass</b>. That card scores zero.",
      detail:
        "The turn ends after five cards or 45 seconds, whichever comes first. An unfinished card earns zero. Pass the phone to the Pigeons. They play the same rule with fresh cards.",
    },
    {
      title: "Would you risk the dare?",
      picture: scene(
        "Same five cards, different scores",
        "4 right normally → 4 points",
        "4 right with the dare → " + turnPoints(4, true) + " points",
        "3 right with the dare → " + turnPoints(3, true) + " points",
      ),
      caption:
        "Before the clock starts, each team can tap <b>Take the dare</b> once per match. Get four or five right and add 2 points. Get fewer and lose 1 point from this turn. The score can’t drop below zero.",
      detail:
        "Jo counted four right, but the other team heard “toast”. Tap that card on the results screen to correct the recap. The game recalculates the dare too.",
      example: {
        prompt: "What would three correct cards earn?",
        options: [
          ["No dare", "Three correct cards earn 3 points."],
          [
            "Dare",
            "The team missed the target. This turn earns 2 points. That one broken rule cost the Rats four points.",
          ],
        ],
      },
    },
    {
      title: "The clue rule changes each round",
      picture: scene(
        "Imagine Toaster in every round",
        "1 · “It makes bread jump.”",
        "2 · Crouch down, then pop up with a ding.",
        "3 · “Breakfast.” Wait for a guess. “Bread.”",
      ),
      caption:
        "When both teams have played, switch guessers. In round two, act out the answer. Sounds are allowed, but words aren’t. In round three, give one clue word per guess. Wait for Sam to guess before giving the next word.",
      detail:
        "With a celebrity card you can always say the topic first, and nicknames count. On a rematch the clue rules change. Read the example on the handover screen together.",
    },
    {
      title: "Play six turns in total",
      picture: scene(
        "Three rounds · Six turns",
        "Rats · 2 + 4 + 3 = 9",
        "Pigeons · 3 + 3 + 4 = 10",
        "The Pigeons win by 1 point",
      ),
      caption:
        "Each team gets one turn per round. After both teams finish round three, check the last cards for mistakes. The higher total wins. If you tie for first, you share the win.",
      detail:
        "You can change the category before a new match. Choose Objects for familiar things like a toaster, or Everything to include famous people too.",
    },
  ];
}

function guideSteps(game: number): GuideStep[] {
  switch (game) {
    case 0:
      return getawayGuide();
    case 1:
      return newsGuide();
    case 2:
      return fineGuide();
    case 7:
      return loudGuide();
    case 8:
      return binGuide();
    default:
      throw Error("Missing tutorial");
  }
}
function tutorial(game: number, steps: GuideStep[] = guideSteps(game)): string {
  const step = steps[guidePage];
  const last = guidePage === steps.length - 1;
  return `<section class="guide g${game}" aria-label="How to play">
  <div class="guideHeading"><h2>How to play</h2><span>Step ${guidePage + 1} of ${steps.length}</span></div>
  ${game === 0 && steps.length === 8 ? `<div class="lessonMenu">${["Deal", "Lock", "Seats", "Agenda + bike", "Double Cross", "Police", "Steal the diamond", "Finale"].map((name, i) => button("guide-" + i, name, "lessonTab", `aria-pressed="${guidePage === i}"`)).join("")}</div>` : ""}
  <div class="slide" aria-live="polite" aria-atomic="true">
    <div class="picture">${step.picture}</div>
    <h3>${step.title}</h3><p>${step.caption}</p>${step.detail ? `<p>${step.detail}</p>` : ""}${decision(step.example)}
  </div>
  <div class="guideNav">${button("guide-prev", icon("left") + " Back", "guideBtn", guidePage === 0 ? "disabled" : "")}
  <div class="guideDots" aria-hidden="true">${steps.map((_, i) => `<i class="${i === guidePage ? "on" : ""}"></i>`).join("")}</div>
  ${button("guide-next", last ? "Read again" : "Next " + icon("right"), "guideBtn forward")}</div></section>`;
}
function changeGuide(direction: string): void {
  const guide = app.querySelector<HTMLElement>(".guide");
  if (!guide) return;
  const game = stage === "room" ? roomGame(table) : featured;
  lessonPick = -1;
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
    moved.scrollIntoView?.({ block: "start" });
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
      <li><b>Finale</b> · Vehicles pay double. Bonuses stay fixed. If you tie for first, you share the win.</li>
    </ul>`
        : ""
    }
    <p>${stage === "room" ? "You can change your mind until you lock. After that, your choice is final. The timer keeps running while you read." : "Show the route number with your fingers at the same time. One player records the picks clockwise."}</p>
  </details>`;
}
