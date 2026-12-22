// Interactive pictures receive only example state. No player or room data.
type GuideStep = {
  title: string;
  caption: string;
  detail?: string;
  note?: string;
  picture: string | (() => GuideScreen);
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
  const box = tour?.querySelector(".worked");
  if (!box) return;
  const step = guideSteps(stage === "room" ? roomGame(table) : featured)[
    guidePage
  ];
  if (!step.example?.options[index]) return;
  lessonPick = index;
  box.outerHTML = decision(step.example);
  const current = tour!.querySelector<HTMLElement>(".worked")!;
  current
    .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    ?.focus({ preventScroll: true });
  current.scrollIntoView?.({ block: "nearest" });
}
function roomGame(t?: RoomTable): number {
  return t?.edition === 7 ? 2 : t?.edition === 6 ? 1 : 0;
}

let guidePage = 0;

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
  <tbody>${["Friend 1", "Friend 2", "You", "Bike rider"].map((name, i) => `<tr><th scope="row">${name}</th>${cell(kept, i)}${cell(broken, i)}</tr>`).join("")}</tbody></table>`;
}
function heistLessons(): GuideStep[] {
  const names = [
    "a passenger",
    "the friend you protect",
    "you",
    "the bike rider",
  ];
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

  return [
    {
      title: "Why would you change rides?",
      picture: scene(
        "Your secret agenda",
        jobLabel(task, names),
        "You both scored in the van. You’ve earned 5 extra points at the end.",
      ),
      caption:
        "Before making a deal, check the private task on your phone. In this game you’re a bodyguard. You need to score in the same vehicle as the person you’re protecting. That’s why you wanted a seat in the van.",
      detail:
        "There’s a reason to try the bike now. The first time you escape on it, you get 5 points. After that the police recognise you, so it pays you just 1 point, or 2 in the finale. Your friends can still earn the full amount until they’ve used it themselves.",
    },
    {
      title: "Round 2 · Double Cross",
      picture: () => rideLesson(plan(2), [first]),
      caption:
        "From round 2 you can betray the people sharing your ride. Pick the van or sidecar and tap <b>Double Cross</b> before locking. You get one use per game. Locking spends it even if the ride fails.",
      detail: `Imagine the van is full. If one passenger betrays the others, that player gets the usual 4 points plus 3 extra. That’s ${betrayal.points[0]} for the traitor and zero for everyone else in the van. If you betray them too, both traitors get zero. The honest passenger still gets ${collision.points[1]}.`,
    },
    {
      title: "Round 3 · Can you trust the tip?",
      picture: scene(
        "What your friend sees",
        "The police are watching the " + plan(3).offers[raid - 1].name + ".",
        "What they tell you instead",
        "“Stay out of the van. It’s crawling with cops.”",
      ),
      caption: `From round 3, one player gets a private police tip each round. They can bluff. You believe your friend and take the sidecar with another player. The police are waiting there. You each lose 2 of your 3 points, leaving ${police.points[2]} each.`,
      detail:
        "The police can’t take you below zero. Walking avoids them. Check the extra rule on your phone too. You might have to whisper, play without the bike or get 6 points for walking alone.",
    },
    {
      title: "Round 4 · Steal the diamond",
      picture: () => rideLesson(plan(4), [first, betrayal, police]),
      caption:
        "One player gets a diamond. It’s worth 5 points to whoever holds it at the end. To steal it, share a van or sidecar with the holder, fill every seat exactly and be the only person to use Double Cross.",
      detail: `Suppose you saved your Double Cross. The holder agrees to take the sidecar with you. You betray them and take the diamond along with ${theft.points[2]} points. They get zero. If they betray you too, you both get zero and they keep the diamond.`,
      note: "Check the round rule first. It either shows who can still betray or gives everyone a free use just this round, even if they’ve used theirs already.",
    },
    {
      title: "Round 5 · Can you hang on to it?",
      picture: scene(
        "Your final score",
        `Your five rides earned ${total.total - total.bonus - total.gem} points, including ${finale.points[2]} for the last van ride.`,
        `You earned ${total.bonus} more for your agenda and ${total.gem} for keeping the diamond.`,
        `You finish with ${total.total} points.`,
      ),
      caption:
        "Vehicles pay double in the last round. Walking still pays 1. A successful betrayal still adds 3 and the police still take 2.",
      detail:
        "You can steal the diamond again. In rounds 4 and 5, if the holder times out or gets the headcount wrong, it goes to a random player who scored. If nobody scored, it’s lost.",
      note: "Add your ride points and bonuses together. The highest total wins. If you tie for first, you share the win.",
    },
  ];
}
function getawayGuide(): GuideStep[] {
  return [
    {
      title: "Who’s getting in the van?",
      picture: lessonArt(0, "Three robbers escape together in a full van."),
      caption:
        "You’ve robbed a casino together. Now you each want to get away with the most points. You have five rounds. Each time, talk your friends into a plan, then secretly choose how you’ll escape.",
      detail:
        "The van needs exactly three people. Tell two friends, “Come with me and we’ll get 4 points each.” The fourth player wants the bike. It pays 5, but there’s only room for one. Do you keep your promise?",
      example: {
        prompt:
          "Your two friends take the van. The other player takes the bike. What do you pick?",
        options: [
          [
            "Van",
            "You fill the third seat. Everyone in the van gets 4 points. The bike rider gets 5.",
          ],
          [
            "Bike",
            "Two riders on a one-seat bike both get 0. The van is short a passenger, so nobody scores.",
          ],
          [
            "Walk",
            "You get 1 point for walking and the bike rider gets 5. The van is short a passenger.",
          ],
        ],
      },
    },
    portableGame
      ? {
          title: "Count down and show fingers",
          picture: handLesson,
          caption:
            "Choose the number of players on the phone and agree who is Player 1. Take about 45 seconds to talk. Then count to three and all show your choices at the same time.",
          detail:
            "Hold up three for the van, two for the sidecar, one for the bike or four to walk. One person enters the numbers clockwise from Player 1 and taps <b>Score round</b>. Keep the same order each round.",
        }
      : {
          title: "Lock your ride in secret",
          picture: () => rideLesson(escapePlan(0, 1, 4), []),
          caption:
            "Everyone uses their own phone. Look at the seats and points on each ride. The bike needs one rider, the sidecar needs two and the van needs three. Any number can walk for 1 point.",
          detail:
            "To keep your promise, tap <b>Van</b>, then <b>Lock Van</b> within 60 seconds. You can change rides until you lock. Everyone’s choices appear together when the last person locks or time runs out. If you forget to lock, you score zero.",
        },
    {
      title: "Every ride needs an exact fit",
      picture: firstReveal(),
      caption:
        "Keep your promise and all four of you score. The van has three people and the bike has one. Both vehicles are exactly full.",
      detail:
        "Now imagine you sneak onto the bike instead. The van is one short and the bike has one rider too many. Everyone scores zero. If you’d walked, you’d have earned 1 and the bike rider would still get 5.",
    },
    ...(portableGame
      ? [
          {
            title: "Check the new seats each round",
            picture: `<div class="heistDemo"><strong>Round 5 · Last ferry</strong><span>Two in the sidecar · +${score(5, [2, 2, 4, 4])[0]} each</span><span>Bike empty · Walk +${score(5, [2, 2, 4, 4])[2]}</span><span>Bike taken · Walk +${score(5, [2, 2, 1, 4])[3]}</span></div>`,
            caption:
              "Before each round, read the new rule out loud. It can change how many people fit in a vehicle or what it pays. If someone entered the wrong number, tap <b>Correct choices</b> before moving on to <b>See scores</b>.",
            detail:
              "In round 5, you and a friend take the sidecar for 6 each. If no one picks the bike, walkers get 3. Even one bike pick drops that to 1. Add all five rounds together. The highest total wins. If you tie for first, you share the win.",
          },
        ]
      : heistLessons()),
  ];
}

function lessonArt(game: 0 | 1 | 2 | 7 | 8, description: string): string {
  return `<div class="lessonArt artFor${game}" role="img" aria-label="${description}"></div>`;
}

function scene(heading: string, ...lines: string[]): string {
  return `<div class="heistDemo"><strong>${heading}</strong>${lines.map((line) => `<span>${line}</span>`).join("")}</div>`;
}

function binGuide(): GuideStep[] {
  const sample = byWordId.get("elephant")!;
  return [
    {
      title: "Help your friend guess the word",
      picture: lessonArt(
        8,
        "Your friend holds the phone against their forehead. You can see Elephant on the screen. They can’t.",
      ),
      caption:
        "Your friend holds the phone against their forehead with the screen facing you. You can see the word <b>Elephant</b>. They have to work out what it is by asking you yes or no questions.",
      detail:
        "They might ask, “Do I have four legs?” You say “Yes.” Then they ask, “Do I have stripes?” You say “No.” Keep the word a secret until they guess it.",
    },
    {
      title: "Tell them the topic",
      picture: () => cardLesson("bin"),
      caption:
        "Choose a category and how many people are playing. Once your friend has the phone facing away from them, tap <b>Show the secret card</b>.",
      detail: `Read only the topic aloud. For this card, say “${sample.topic}”. Keep “${sample.word}” to yourself. If nobody knows the answer, tap <b>Swap once</b> before the first question to get a different card.`,
    },
    {
      title: "What counts as a question?",
      picture: () => cardLesson("bin", 3),
      caption:
        "Your friend gets eight questions. There’s no timer. Say your answer out loud and tap <b>Yes</b> or <b>No</b> so the phone keeps count. Tap <b>Undo</b> if you hit the wrong button.",
      detail:
        "A wrong guess uses a question too. If they guess “Giraffe”, tap <b>No</b>. If they guess “Elephant”, tap <b>Got it! +2</b> straight away. That ends the turn and earns your group 2 points.",
    },
    {
      title: "Would they like a hint?",
      picture: () => cardLesson("bin", 4),
      caption:
        "After four questions, your friend can ask for help. Before you tap <b>Show hints</b>, tell them that a correct guess will drop from 2 points to 1. You can’t undo that choice.",
      detail: `Read the first hint aloud. “${sample.hints[0]}.” Still stuck? Try the second one. “${sample.hints[1]}.” Neither costs a question. When they say “Elephant!”, tap <b>Got it! +1</b>.`,
    },
    {
      title: "What if they use all eight?",
      picture: () => cardLesson("bin", 8),
      caption:
        "After you answer the eighth question, your friend still gets one last guess. You can even show the hints at this point if they ask.",
      detail:
        "Tap <b>Got it!</b> if they get it right or <b>Missed it</b> if they don’t. They can also stop earlier. Tap <b>Give up</b> for zero points. If you marked a guess incorrectly, tap the card on the results screen to change the score.",
    },
    {
      title: "Pass the phone clockwise",
      picture: scene(
        "Four players need 4 points",
        "One person guessed without help and earned 2.",
        "Two people used hints and earned 1 each.",
        "One missed. You still got 4 points together!",
      ),
      caption:
        "Pass the phone to the next person. They’ll hold it against their forehead while someone else reads the screen. Keep going until everyone has had one turn to guess.",
      detail:
        "You’re all on the same team. You win together if you earn at least as many points as there are players. With four people, that’s 4 points.",
    },
  ];
}

function loudGuide(): GuideStep[] {
  return [
    {
      title: "Get your teammate to say it",
      picture: lessonArt(
        7,
        "Your teammate holds the phone against their forehead. You can see Toaster and they can’t.",
      ),
      caption:
        "Split into two teams. Your teammate holds the phone against their forehead with the screen facing you. Tap <b>Start 45 seconds</b> when they’re ready. Your job is to get them to guess as many cards as they can.",
      detail:
        "In the first round, describe what you see without saying any part of the answer. If you see <b>Toaster</b>, try “You put bread in and it jumps out.”",
      example: {
        prompt: "Which clue would you give for Toaster?",
        options: [
          [
            "“Bread pops up.”",
            "That works. If they shout “Toaster!”, tap Got it! and move on.",
          ],
          [
            "“It makes toast.”",
            "“Toast” is part of the answer. Tap Pass for 0 and try the next card.",
          ],
        ],
      },
    },
    {
      title: "Keep going until the buzzer",
      picture: () => cardLesson("loud"),
      caption:
        "Tap <b>Got it!</b> for each correct answer. That’s 1 point and a fresh card. Your teammate can guess as often as they like. If you’re stuck or the other team catches you breaking the clue rule, tap <b>Pass</b>. That card scores zero.",
      detail:
        "Your turn ends after five cards or 45 seconds, whichever comes first. An unfinished card earns zero. Check the results and tap any card you scored incorrectly. Then pass the phone to the other team. They get new cards and the same rule.",
    },
    {
      title: "Feeling confident?",
      picture: dareLesson,
      caption:
        "Before the clock starts, each team can tap <b>Take the dare</b> once per match. Get four or five right and add 2 points to your turn. Get fewer and you lose 1 point. Your turn score can’t drop below zero.",
      detail:
        "Say you got four right with the dare. That’s 6 points. But someone heard you say “toast”. Tap Toaster to correct the recap. Now you have three right and missed the dare, so you only get 2 points.",
    },
    {
      title: "A new way to give clues",
      picture: scene(
        "How would you describe a toaster?",
        "Round 1. “It makes bread jump.”",
        "Round 2. Crouch down, then pop up with a ding.",
        "Round 3. Say “Breakfast.” Wait for a guess before you try “Bread.”",
      ),
      caption:
        "Once both teams have played, pick new guessers. In round two, act out the answer. Sounds are allowed, but you can’t say words. In round three, give one clue word per guess.",
      detail:
        "If you draw a celebrity, you can always say the topic first. Familiar nicknames count as correct guesses. On a rematch, read the new clue rule on the handover screen before starting the clock.",
    },
    {
      title: "Who won?",
      picture: scene(
        "Three rounds, six turns",
        "The Rats scored 2, then 4, then 3. That’s 9.",
        "The Pigeons scored 3, then 3, then 4. That’s 10.",
        "The Pigeons win by 1 point.",
      ),
      caption:
        "Each team plays once per round. After the last turn of round three, check the cards for mistakes. The team with the most points wins. If you tie for first, you share the win.",
      detail:
        "For your next game, choose Objects for everyday things like a toaster. Choose Everything if you want famous people mixed in too.",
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

let tour: HTMLDialogElement | undefined;
let exampleScreen: GuideScreen | undefined;
let sizeObserver: ResizeObserver | undefined;

// A short viewport must never let the forward button skip the explanation.
function trackLessonHeight(dialog: HTMLDialogElement): void {
  const viewport = dialog.querySelector<HTMLElement>(".tourScroll")!;
  const slide = dialog.querySelector<HTMLElement>(".slide")!;
  const forward = dialog.querySelector<HTMLButtonElement>(".forward")!;
  const nextLabel = forward.innerHTML;
  const bottomPadding = parseFloat(getComputedStyle(slide).paddingBottom) || 0;
  function update(): void {
    const more =
      viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight >
      bottomPadding + 1;
    const action = more ? "guide-more" : "guide-next";
    if (forward.dataset.do === action) return;
    forward.dataset.do = action;
    forward.innerHTML = more ? "Read on " + icon("right") : nextLabel;
  }
  sizeObserver?.disconnect();
  if (typeof ResizeObserver !== "undefined") {
    sizeObserver = new ResizeObserver(update);
    sizeObserver.observe(slide);
    sizeObserver.observe(viewport);
  }
  viewport.addEventListener("scroll", update, { passive: true });
  update();
}

function tutorial(game: number): string {
  return button(
    "guide-open",
    `<span>How to play</span><span>Walk through a round ${icon("right")}</span>`,
    `guideLaunch g${game}`,
    'aria-haspopup="dialog"',
  );
}
function closeGuide(restore = true): void {
  if (!tour) return;
  sizeObserver?.disconnect();
  sizeObserver = undefined;
  tour.close?.();
  tour.remove();
  tour = undefined;
  exampleScreen = undefined;
  guidePage = 0;
  lessonPick = -1;
  if (restore)
    app
      .querySelector<HTMLButtonElement>(".guideLaunch")
      ?.focus({ preventScroll: true });
}

function demoMarkup(screen: GuideScreen): string {
  // Keep example controls out of the document's live game and form handlers.
  return `<div class="demoTop"><b>${screen.role} · Example</b>${button("reset", "Reset", "resetDemo")}</div>
   <div class="demoCue" role="status" tabindex="-1">${screen.cue}</div>
   <div class="demoScreen">${screen.draw()}</div>`
    .replaceAll("data-do=", "data-demo=")
    .replaceAll("data-hand=", "data-seat=")
    .replaceAll('id="clock"', "");
}

function tryControl(event: Event): void {
  const el = (event.target as Element).closest<HTMLElement>(
    "[data-demo],[data-seat]",
  );
  if (!el || !exampleScreen || !tour) return;
  event.stopPropagation();
  const action = el.dataset.demo;
  if (event.type === "click" && !action) return;
  if (action === "reset") return changeGuide(String(guidePage));
  exampleScreen.tap(
    action ?? "seat-" + el.dataset.seat + "-" + (el as HTMLSelectElement).value,
  );
  const panel = tour.querySelector<HTMLElement>(".demo")!;
  panel.innerHTML = demoMarkup(exampleScreen);
  const focus =
    panel.querySelector<HTMLElement>(
      action
        ? `[data-demo="${action}"]:enabled`
        : `[data-seat="${el.dataset.seat}"]`,
    ) ?? panel.querySelector<HTMLElement>(".demoCue")!;
  focus.focus({ preventScroll: true });
  panel.scrollIntoView?.({ block: "nearest" });
}

function changeGuide(direction: string): void {
  if (direction === "close") return closeGuide();
  if (direction === "more") {
    const viewport = tour?.querySelector<HTMLElement>(".tourScroll");
    if (viewport) viewport.scrollTop += Math.max(1, viewport.clientHeight - 36);
    return;
  }
  if (direction === "open") {
    if (tour || !app.querySelector(".guideLaunch")) return;
    tour = document.createElement("dialog");
    tour.setAttribute("aria-labelledby", "tourTitle");
    tour.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeGuide();
    });
    tour.addEventListener("click", tryControl);
    tour.addEventListener("change", tryControl);
    document.body.append(tour);
  }
  if (!tour) return;
  const game = stage === "room" ? roomGame(table) : featured;
  const steps = guideSteps(game);
  lessonPick = -1;
  if (direction === "open") guidePage = 0;
  else if (direction === "next") guidePage++;
  else if (direction === "prev") guidePage = Math.max(0, guidePage - 1);
  else if (/^\d+$/.test(direction)) guidePage = Number(direction);
  if (!steps[guidePage]) return closeGuide();
  const step = steps[guidePage];
  exampleScreen =
    typeof step.picture === "function" ? step.picture() : undefined;
  const visual = exampleScreen
    ? `<div class="picture demo">${demoMarkup(exampleScreen)}</div>`
    : `<div class="picture">${step.picture}</div>`;
  const last = guidePage === steps.length - 1;
  tour.className = `guide g${game}`;
  tour.innerHTML = `<div class="tourBar">
    <div class="tourTitle">${coverArt(game)}<div><b id="tourTitle">${games[game].name}</b><span>How to play</span></div></div>
    ${button("guide-close", "×", "tourClose", 'aria-label="Close tutorial"')}
    <div class="progress" aria-hidden="true">${steps.map((_, i) => `<i class="${i <= guidePage ? "filled" : ""}"></i>`).join("")}</div>
  </div>
  <div class="tourScroll">
   <div class="slide">
    <details class="tourSteps"><summary>Step ${guidePage + 1} of ${steps.length} <span>All steps ${icon("right")}</span></summary>
     <div class="lessonMenu">${steps.map((s, i) => button("guide-" + i, `${i + 1}. ${s.title}`, "lessonTab", `aria-pressed="${guidePage === i}"`)).join("")}</div>
    </details>
    <h2 tabindex="-1">${step.title}</h2>
    ${exampleScreen ? `<p class="lead">${step.caption}</p>` : ""}
    ${visual}
    <div class="explain">${exampleScreen ? "" : `<p>${step.caption}</p>`}${step.detail ? `<p>${step.detail}</p>` : ""}${step.note ? `<p>${step.note}</p>` : ""}</div>
    ${decision(step.example)}
   </div>
  </div>
  <div class="guideNav">${button("guide-prev", icon("left") + " Back", "guideBtn", guidePage === 0 ? "disabled" : "")}
  ${button("guide-next", last ? "Finish" : "Next " + icon("right"), "guideBtn forward")}</div>`;
  if (!tour.open) {
    if (tour.showModal) tour.showModal();
    else tour.setAttribute("open", "");
  }
  trackLessonHeight(tour);
  tour.querySelector<HTMLElement>("h2")!.focus({ preventScroll: true });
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
