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
  return t?.edition === 8 ? 9 : t?.edition === 7 ? 2 : t?.edition === 6 ? 1 : 0;
}

let guidePage = 0;

function firstReveal(first: Outcome): string {
  const plan = escapePlan(0, 1, 4);
  const routes = portableGame ? rehearsal.classic : first.routes;
  const actual = portableGame
    ? score(
        1,
        rehearsal.classic.map((n) => n || null),
      )
    : first.points;
  const other = routes[2] === 3 ? 1 : 3;
  const alternative: Move[] = [3, 3, other, 1];
  const comparison = resolveEscape(plan, alternative, undefined, 0, 0, 0);
  function cell(ride: number, points: number): string {
    const label = ["No pick", "Bike", "Sidecar", "Van", "Walk"][ride];
    return `<td class="${points ? "earned" : "busted"}">${label} ${points ? "+" + points : "0"}</td>`;
  }
  const labels = portableGame
    ? ["P1", "P2", "You", "P4"]
    : ["Driver", "Partner", "You", "Bike rider"];
  const heading =
    portableGame || rehearsal.rides[0].choice ? "Your deal" : "Example";
  return `<table class="receipt" aria-label="Compare two endings to round one">
 <thead><tr><th>Player</th><th>${heading}</th><th>${other === 1 ? "Try bike" : "Try van"}</th></tr></thead>
 <tbody>${labels.map((name, i) => `<tr><th scope="row">${name}</th>${cell(routes[i], actual[i])}${cell(alternative[i], comparison.points[i])}</tr>`).join("")}</tbody></table>`;
}

function getawayGuide(): GuideStep[] {
  const history = practiceEscape(rehearsal.rides);
  const [first, , third, fourth, final] = history;
  const { total, gem, bonus } = payout(history, 2, practiceTask);
  const spent = third.spent[2];
  const kept = first.points[2] === 4;
  const firstScore = portableGame
    ? score(
        1,
        rehearsal.classic.map((n) => n || null),
      )[2]
    : first.points[2];
  const intro: GuideStep = {
    title: "Who’s getting in the van?",
    picture: lessonArt(0, "Three robbers escape together in a full van."),
    caption:
      "You’ve robbed a casino together. Now you each want to get away with the most points. You have five rounds. Each time, talk your friends into a plan, then secretly choose how you’ll escape.",
    detail:
      "The van needs exactly three people. Tell two friends, “Come with me and we’ll get 4 points each.” The fourth player wants the bike. It pays 5, but there’s only room for one.",
    note: portableGame
      ? "Make your choice in secret. Everyone shows it together."
      : "First, look at your secret agenda. Yours is Bodyguard. If you and your partner both score in the same vehicle even once, you earn 5 extra points at the end. Your partner wants the van. Do you keep your promise?",
  };
  const compare: GuideStep = {
    title: "Every ride needs an exact fit",
    picture: firstReveal(first),
    caption: `${portableGame ? "Player 3" : rehearsal.rides[0].choice ? "Your first escape" : "Example with the van"} earned ${firstScore} ${firstScore === 1 ? "point" : "points"}. Compare two ways that deal could go. Three people in the van and one on the bike all score.`,
    detail:
      "What if you and the bike rider both pick the bike? The van is one short and the bike has one rider too many. Everyone scores zero. Walking earns 1 even if the other rides fail.",
  };
  if (portableGame)
    return [
      intro,
      {
        title: "Count down and show fingers",
        picture: handLesson,
        caption:
          "Choose the number of players on the phone and agree who is Player 1. Take about 45 seconds to talk. Count to three and show your choices together.",
        detail:
          "Hold up three for the van, two for the sidecar, one for the bike or four to walk. One person enters the numbers clockwise from Player 1 and taps <b>Score round</b>. Keep the same order each round.",
      },
      compare,
      {
        title: "Check the new seats each round",
        picture: scene(
          "Round 5 · Last ferry",
          "Two in the sidecar · +" + score(5, [2, 2, 4, 4])[0] + " each",
          "Bike empty · Walk +" + score(5, [2, 2, 4, 4])[2],
          "Bike taken · Walk +" + score(5, [2, 2, 1, 4])[3],
        ),
        caption:
          "Read the new rule aloud before making deals. It can change how many people fit or what a ride pays. Tap <b>Correct choices</b> to fix mistakes before <b>See scores</b>.",
        detail:
          "In round 5 two people in the sidecar get 6 each. If no one picks the bike, walkers get 3. Even one bike pick drops that to 1. Add all five rounds together. The highest total wins. If you tie for first, you share the win.",
        example: {
          prompt:
            "Two people pick the bike in round five. You walk. What do you earn?",
          options: [
            [
              "1 point",
              "Right. Someone picked the bike, even though it failed.",
            ],
            [
              "3 points",
              "The bike must be empty for you to earn 3. You get 1.",
            ],
          ],
        },
      },
    ];
  const earned = history.map((o) => o.points[2]);
  const demoRounds = rehearsal.rides.flatMap((r, i) =>
    r.choice ? [] : [i + 1],
  );
  return [
    intro,
    {
      title: "Lock your ride in secret",
      picture: () => rideLesson(1),
      caption:
        "Everyone uses their own phone. The bike needs one rider, the sidecar needs two and the van needs three. Any number can walk for 1 point.",
      detail:
        "To keep your promise, tap <b>Van</b>, then <b>Lock Van</b> within 60 seconds. You can change rides until you lock. Everyone reveals together when the last person locks or time runs out. If you forget to lock, you score zero.",
      note: "Play all five rounds here or just read along. If you skip a round, we’ll play an example move for you.",
    },
    compare,
    {
      title: "Why would you change rides?",
      picture: scene(
        "Your secret agenda",
        jobLabel(
          practiceTask,
          practiceNames.map((name) => name.toLowerCase()),
        ),
        kept
          ? "You both scored in the van. You’ve earned 5 extra points at the end."
          : "You didn’t score together. You still have four chances.",
      ),
      caption:
        "Keep your agenda private. Your friends have their own tasks, so you can’t assume they’ll keep the same deal next time.",
      detail:
        "Want the bike? The first time you escape on it, you get 5 points before any police penalty, or 10 in the finale. After that the police recognise you, so it pays you just 1 point, or 2 in the finale. Other riders can still earn the full amount.",
    },
    {
      title: "Round 2 · Double Cross",
      picture: () => rideLesson(2),
      caption:
        "From round 2 you can betray the people sharing your ride. Pick the van or sidecar and tap <b>Double Cross</b> before locking. You get one use per game. Locking spends it even if the ride fails.",
      detail:
        "Imagine the van is full. One traitor takes the usual 4 plus 3 extra. That’s 7 for the traitor and zero for everyone else in the van. If two people betray, both traitors get zero. The honest passenger still gets 4.",
      note: "If you use it now, you might miss your chance to steal the diamond in round 4.",
    },
    {
      title: "Round 3 · Trust the tip?",
      picture: () => rideLesson(3),
      caption:
        "From round 3, one player gets a private police tip each round. They can bluff. The police take 2 points from everyone who scores on the watched ride. You can’t earn less than zero. Walking avoids them.",
      detail:
        "If the police catch two honest riders in the sidecar, they take 2 of their 3 points, leaving 1 each. Here you must whisper your deals. Other games might ban the bike or pay 6 for walking alone.",
    },
    {
      title: "Round 4 · Steal the diamond",
      picture: () => rideLesson(4),
      caption:
        "One player gets a diamond. It’s worth 5 points to whoever holds it at the end. To steal it, share a van or sidecar with the holder, fill every seat exactly and be the only person to use Double Cross.",
      detail: rehearsal.rides[3].locked
        ? fourth.stolen[2]
          ? "That was your one Double Cross. Your partner still has theirs. Now you need to keep the diamond for one more round."
          : "The diamond is worth nothing until the end. Check who has it and who can still use Double Cross before you make your last deal."
        : spent
          ? "This round shows who can still betray. A passenger who sees you’ve spent yours can take your share. Walking guarantees a point."
          : "This round shows who can still betray. You saved yours. Betray your partner in a full sidecar and you can take the diamond along with 6 points if the police miss you.",
      note: "If two riders betray each other, both get zero and the holder keeps the diamond. In some matches everyone gets a free use just this round, even if they spent theirs already.",
    },
    {
      title: "Round 5 · Your last escape",
      picture: () => rideLesson(5),
      caption:
        "Vehicles pay double in the last round. Walking still pays 1. A successful betrayal still adds 3 and the police still take 2.",
      detail:
        "You can steal the diamond again. In rounds 4 and 5, if the holder times out or gets the headcount wrong, it goes to a random player who scored. If nobody scored, it’s lost.",
      note:
        fourth.holder === 2
          ? "Walking protects the diamond. You can’t get the headcount wrong and nobody can betray you on foot. Is a bigger payout worth the risk?"
          : "Check who has the diamond and who can still betray. Do you chase the bonus or go for the biggest fare?",
    },
    {
      title: "Where did your points come from?",
      picture: scene(
        "You finish with " + total + " points",
        history
          .map(
            (o, i) =>
              escapePlan(0, i + 1, 4).offers[o.routes[2] - 1].name +
              (o.crossed[2] ? " (Double Cross)" : ""),
          )
          .join(" → "),
        earned.join(" + ") + " = " + (total - bonus - gem),
        "Bodyguard +" + bonus + " · Diamond +" + gem,
        diamondReport(final),
      ),
      caption:
        (bonus
          ? "You and your partner both scored on the same ride at least once. That earns 5."
          : "You never both scored in the same vehicle, so Bodyguard earns zero.") +
        (gem
          ? " You finished with the diamond for 5 more."
          : " You didn’t finish with the diamond."),
      detail:
        "The highest total wins. If you tie for first, you share the win. Use Back and Reset to try a different ride and see how that changes the result.",
      note: demoRounds.length
        ? "We filled in the rounds you skipped (" + demoRounds.join(", ") + ")."
        : undefined,
      example: {
        prompt:
          "Next game. You hold the diamond and need to keep it. Which choice guarantees that?",
        options: [
          [
            "Walk",
            "Right. Nobody can steal from a walker and the headcount always works.",
          ],
          [
            "Take the bike",
            "One unexpected rider ruins the bike. You could lose the diamond. Walking guarantees you keep it.",
          ],
        ],
      },
    },
  ];
}

function lessonArt(game: 0 | 1 | 2 | 7 | 8, description: string): string {
  return `<div class="lessonArt artFor${game}" role="img" aria-label="${description}"></div>`;
}

function scene(heading: string, ...lines: string[]): string {
  return `<div class="heistDemo"><strong>${heading}</strong>${lines.map((line) => `<span>${line}</span>`).join("")}</div>`;
}

function binGuide(): GuideStep[] {
  const game = rehearsal.cards;
  const sample = byWordId.get(game.swapped ? "giraffe" : "elephant")!;
  const other = game.swapped ? "Elephant" : "Giraffe";
  const points = resultPoints(game),
    total = 3 + points;
  const done = !game.current;
  return [
    {
      title: "Help your friend guess the word",
      picture: lessonArt(
        8,
        "Your friend holds the phone against their forehead. You can see Elephant on the screen. They can’t.",
      ),
      caption:
        "Your friend holds the phone against their forehead with the screen facing you. You can see the word <b>Elephant</b>. They have to work out what it is by asking you yes or no questions.",
      detail: binConversation(),
      note: "You’re all on one team. Everyone gets one turn to guess. With four players you need 4 points together.",
    },
    {
      title: "Tell them the topic",
      picture: cardLesson,
      caption:
        "Choose a category and how many people are playing. Once your friend has the screen facing you, tap <b>Show the secret card</b>. Read only the topic aloud. If nobody knows the answer, tap <b>Swap once</b> before the first question.",
      detail: game.swapped
        ? "You swapped Elephant for Giraffe. The topic is still Wild mammals. Keep the new word secret."
        : "Try answering your friend’s first few questions. If you tap Next, we’ll fill in any missing answers to reach the next part of the turn.",
    },
    {
      title: "What counts as a question?",
      picture: cardLesson,
      caption:
        "Your friend gets eight questions. There’s no timer. Say your answer out loud and tap <b>Yes</b> or <b>No</b> so the phone keeps count. Tap <b>Undo</b> if you hit the wrong button.",
      detail: `A wrong guess uses a question too. If they guess “${other}”, tap <b>No</b>. If they guess “${sample.word}”, tap <b>Got it!</b> straight away. A correct guess without hints earns 2 points.`,
    },
    {
      title: "Would they like a hint?",
      picture: cardLesson,
      caption:
        "After four questions, your friend can ask for help. Before you tap <b>Show hints</b>, tell them that a correct guess will drop from 2 points to 1. You can’t undo that choice.",
      detail: `${done ? "Your turn is over. Here’s how hints work. " : ""}Read the first hint aloud. “${sample.hints[0]}.” Still stuck? Try the second one. “${sample.hints[1]}.” Neither costs a question.`,
      note: done
        ? undefined
        : "If they’re still guessing, Next takes you to their last chance.",
    },
    {
      title: "What if they use all eight?",
      picture: cardLesson,
      caption:
        "After you answer the eighth question, your friend still gets one last guess. They can ask for hints even now.",
      detail:
        "Tap <b>Got it!</b> if they get it right or <b>Missed it</b> if they don’t. They can also stop earlier. Tap <b>Give up</b> for zero points. Tap a card on the results screen to correct the score.",
      note: done
        ? "You’ve already finished this turn. Your score stays the same unless you correct it."
        : "Try scoring the guess. If you skip, we’ll count a correct answer.",
    },
    {
      title: "Pass the phone clockwise",
      picture: scene(
        "Four players need 4 points",
        sample.word +
          " earned " +
          points +
          (game.rescued ? " with hints." : " without hints."),
        "Suppose the other three earn 2, 1 and 0.",
        "Your group scored " +
          total +
          ". " +
          (total >= 4 ? "You win together!" : "One point short."),
      ),
      caption:
        "The next person holds the phone against their forehead while someone else reads the screen. Keep going until everyone has had one turn to guess.",
      detail:
        "You win together if you earn at least as many points as there are players. With four people, that’s 4 points.",
      note: rehearsal.filled
        ? "We counted the final guess as correct because you skipped it."
        : undefined,
      example: {
        prompt:
          "Next turn. Your friend uses their eighth question and still hasn’t guessed the word. What now?",
        options: [
          [
            "Pass the phone",
            "They still have one last guess. Only pass after you’ve scored it.",
          ],
          [
            "Let them guess",
            "Right. They can make one last guess and even ask for hints first.",
          ],
        ],
      },
    },
    {
      title: "Now you’re the guesser",
      picture: mysteryLesson,
      caption:
        "New turn. Keep the screen in front of you for this solo example. We’ve hidden an animal and we’ll answer for your friend.",
      detail:
        "Watch the list shrink with each answer. A broad question can rule out several animals at once. A wrong guess uses a question too. After eight questions you get one last guess.",
      note: "In the real game, hold the phone against your forehead. Ask your own questions out loud. Your friends answer and tap.",
    },
  ];
}
function loudGuide(): GuideStep[] {
  const g = rehearsal.cards;
  const sprint = rehearsal.sprint;
  const pts = resultPoints(g),
    total = pts + 7;
  return [
    {
      title: "Get your teammate to say it",
      picture: lessonArt(
        7,
        "Your teammate holds the phone against their forehead. You can see Toaster and they can’t.",
      ),
      caption:
        "Split into two teams. Your team picks a guesser. They hold the phone against their forehead with the screen facing you. Everyone else on your team can give clues. Choose one of you to tap the buttons. Let’s say that’s you.",
      detail:
        "In round one, describe the card without saying any part of the answer. For <b>Toaster</b>, try “You put bread in and it jumps out.” The other team listens for broken rules.",
    },
    {
      title: "Feeling confident?",
      picture: dareLesson,
      caption:
        "Before the clock starts, each team can tap <b>Take the dare</b> once per match. Get four or five right and add 2 points to your turn. Get fewer and you lose 1 point. Your turn score can’t drop below zero.",
      detail:
        "In the game, tap <b>Start 45 seconds</b> when the guesser is ready. Here, tap Next and take your time. The practice clock stays paused.",
    },
    {
      title: "Keep going until the buzzer",
      picture: cardLesson,
      caption:
        "Tap <b>Got it!</b> for each correct answer. That’s 1 point and a fresh card. Your teammate can guess as often as they like. If you’re stuck or someone breaks the rule, tap <b>Pass</b>. That card scores zero.",
      detail:
        "Your turn ends after five cards or 45 seconds, whichever comes first. An unfinished card earns zero. In practice, Next plays any remaining cards for you.",
    },
    {
      title: "Check your cards",
      picture: cardLesson,
      caption:
        "If someone said “toast”, the clue broke the rule. Tap Toaster to correct the recap if you counted it by mistake. Tap it again to undo.",
      detail: g.risk
        ? "The dare changes with the score. Four correct earns 6. Change that to three correct and you lose the bonus and take a penalty, leaving 2."
        : "You played it safe. Each correct card is worth one point. A pass earns zero.",
      note:
        (rehearsal.filled
          ? "We played the last " +
            rehearsal.filled +
            (rehearsal.filled === 1 ? " card" : " cards") +
            " for you. "
          : "") +
        "Pass the phone to the other team. They get new cards and the same rule." +
        passScene(),
    },
    {
      title: "A new way to give clues",
      picture: clueWorkshop,
      caption:
        "After both teams play, pick new guessers. In round two, act out the answer. Sounds are allowed, but you can’t say words. In round three, give one clue word per guess. Take turns so your team only gives one word at a time.",
      detail:
        "If you draw a celebrity, you can always say the topic first. Familiar nicknames count as correct guesses. On a rematch, read the new clue rule before starting.",
    },
    {
      title: "Who won?",
      picture: scene(
        "Three rounds, six turns",
        "Your team earned " +
          pts +
          " this turn. Suppose you get 4 and 3 next. That makes " +
          total +
          ".",
        "The Pigeons score 3, 3 and 4. That makes 10.",
        total === 10
          ? "You tie!"
          : total > 10
            ? "You win by " + (total - 10) + "!"
            : "The Pigeons win by " + (10 - total) + ".",
      ),
      caption:
        "Each team plays once per round. After the last turn of round three, check the cards for mistakes. The team with the most points wins. If you tie for first, you share the win.",
      detail:
        "For your next game, choose Objects for everyday things like a toaster. Choose Everything if you want famous people mixed in too.",
      example: {
        prompt:
          "It’s the one-word round. You said “Breakfast” and your teammate is thinking. What can you do?",
        options: [
          [
            "Say “Bread”",
            "That would be a second clue before a guess. Wait until they try an answer.",
          ],
          [
            "Wait for a guess",
            "Right. After a guess you can give one more word.",
          ],
        ],
      },
    },
    {
      title: "Ready for a quick round?",
      picture: sprintLesson,
      caption: sprint.started
        ? ""
        : "Grab a teammate for a separate 20-second turn with five fresh cards. You give clues and tap. The real game gives you 45 seconds.",
      detail: sprint.started
        ? ""
        : "The clock starts only when you tap Start. You can pause, or tap Finish to leave without playing.",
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
    case 9:
      return lineGuide();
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
  stopPitch();
  if (!tour) return;
  sizeObserver?.disconnect();
  sizeObserver = undefined;
  if (rehearsal.sprint.game.endAt)
    sprintTap(rehearsal.sprint, "pause", Date.now());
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
  return `<div class="demoTop"><b>${screen.role} · Example</b>${screen.replay ? button("replay", "Replay", "resetDemo playAgain", 'aria-label="Replay animation"') : ""}${button("reset", screen.resetLabel ?? "Reset", "resetDemo")}</div>
   <div class="demoCue" role="status" tabindex="-1">${screen.cue}${screen.pendingAction ? " Moving ahead also confirms this practice choice." : ""}</div>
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
  if (
    event instanceof MouseEvent &&
    event.detail > 1 &&
    (action === "got" || action === "miss" || action?.startsWith("buy-"))
  )
    return;
  if (action === "replay") {
    refreshPractice(action);
    return;
  }
  if (action === "listen") {
    exampleScreen.tap(action);
    return;
  }
  if (action === "reset") {
    stopPitch();
    exampleScreen.reset();
  } else
    exampleScreen.tap(
      action ??
        "seat-" + el.dataset.seat + "-" + (el as HTMLSelectElement).value,
    );
  comicTone(action ?? "tap");
  refreshPractice(action, el.dataset.seat);
}
function refreshPractice(action?: string, seat?: string): void {
  if (!tour) return;
  const panel = tour.querySelector<HTMLElement>(".demo")!;
  const step = guideSteps(stage === "room" ? roomGame(table) : featured)[
    guidePage
  ];
  if (typeof step.picture !== "function") return;
  exampleScreen = step.picture();
  const alreadyFlipped = !!panel.querySelector(".flipped");
  panel.innerHTML = demoMarkup(exampleScreen);
  if (alreadyFlipped && action !== "replay")
    panel.querySelector(".flipped")?.classList.add("settled");
  tour.querySelector<HTMLElement>(".lead")!.innerHTML = step.caption;
  tour.querySelector<HTMLElement>(".explain")!.innerHTML = explanation(
    step,
    true,
  );
  const focus =
    panel.querySelector<HTMLElement>(
      action ? `[data-demo="${action}"]:enabled` : `[data-seat="${seat}"]`,
    ) ?? panel.querySelector<HTMLElement>(".demoCue")!;
  focus.focus({ preventScroll: true });
  const reply =
    action?.startsWith("pitch-") || action?.startsWith("excuse-")
      ? panel.querySelector(".demoScreen>.comic:last-child")
      : null;
  const answer = action?.startsWith("line-")
    ? panel.querySelector(".linePaper")
    : action?.startsWith("ask-") || action?.startsWith("guess-")
      ? panel.querySelector(".speech")
      : null;
  // A long reveal can otherwise keep the old lock button's scroll position,
  // leaving the player's own result above the viewport.
  const reveal =
    action === "commit" || action === "replay" || action?.startsWith("buy-");
  (reply ?? answer ?? panel).scrollIntoView?.({
    block: reveal ? "start" : "nearest",
  });
}

function explanation(step: GuideStep, interactive: boolean): string {
  return [interactive ? undefined : step.caption, step.detail, step.note]
    .filter((line): line is string => !!line)
    .map((line) => (line.includes("<div") ? line : "<p>" + line + "</p>"))
    .join("");
}
function changeGuide(direction: string): void {
  if (direction === "sound" && tour) {
    soundEnabled = !soundEnabled;
    comicTone("toggle");
    const control = tour.querySelector("button.comicAudio")!;
    control.setAttribute("aria-pressed", String(soundEnabled));
    control.textContent = soundEnabled ? "Sound on" : "Sound off";
    return;
  }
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
  stopPitch();
  if (direction === "open") rehearsal = newPractice(game);
  else if (rehearsal.sprint.game.endAt)
    sprintTap(rehearsal.sprint, "pause", Date.now());
  if (
    (direction === "next" || Number(direction) > guidePage) &&
    exampleScreen?.pendingAction
  )
    exampleScreen.tap(exampleScreen.pendingAction);
  lessonPick = -1;
  if (direction === "open") guidePage = 0;
  else if (direction === "next") guidePage++;
  else if (direction === "prev") guidePage = Math.max(0, guidePage - 1);
  else if (/^\d+$/.test(direction)) guidePage = Number(direction);
  advancePractice(rehearsal, game, guidePage);
  const steps = guideSteps(game);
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
    ${soundButton()}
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
    <div class="explain">${explanation(step, !!exampleScreen)}</div>
    ${decision(step.example)}
   </div>
  </div>
  <div class="guideNav">${button("guide-prev", icon("left") + " Back", "guideBtn", guidePage === 0 ? "disabled" : "")}
  ${button("guide-next", last ? "Finish" : "Next " + icon("right"), "guideBtn forward")}</div>`;
  if (direction === "next") comicTone("next");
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
