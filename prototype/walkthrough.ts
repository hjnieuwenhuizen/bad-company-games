// A new, disposable scene for each lesson. The live session is never passed in.
type GuideScreen = {
  role: string;
  cue: string;
  draw(): string;
  tap(action: string): void;
};

function rideLesson(plan: Escape, history: Outcome[]): GuideScreen {
  const round = plan.round;
  const names = ["Ari", "Bo", "Sam", "Dev"];
  let choice: Route | null = round === 1 ? null : round === 2 ? 3 : 2;
  let armed = false;
  let result: Outcome | undefined;
  return {
    role: "Sam’s phone",
    cue:
      round === 1
        ? "Try tapping Van, then Lock Van. The clock is paused."
        : round === 2
          ? "Ari will betray the van. Try Double Cross, then lock."
          : "Bo has the diamond. Try Double Cross, then lock the sidecar.",
    draw() {
      if (result)
        return `<div class="dcRow"><b>Sam · ${plan.offers[result.routes[2] - 1].name}</b><strong>+${result.points[2]}</strong></div>`;
      return `<section class="heist"><div class="pulse"><b>Round ${round} / 5</b><strong>32s</strong><span>2/4 locked</span></div>${rideControls(plan, false, round !== 1, choice, armed, true)}</section>`;
    },
    tap(action) {
      if (action.startsWith("ride-")) {
        const next = +action.slice(5) as Route;
        if (choice !== next) armed = false;
        choice = next;
      } else if (action === "betray") armed = !armed;
      if (!choice) return;
      if (action === "commit") {
        const move = lockedMove(choice, armed);
        const moves: Move[] =
          round === 1
            ? [3, 3, move, 1]
            : round === 2
              ? [7, 3, move, 4]
              : [4, 2, move, 1];
        result = resolveEscape(
          plan,
          moves,
          history.at(-1),
          round === 4 ? patrol(plan, 2, 1) : 0,
          round === 4 ? 1 : 0,
          2,
        );
        this.cue =
          scoreReason(
            { plan, history: [...history, result], me: 2, names },
            2,
          ) +
          (round === 4
            ? result.holder === 2
              ? " · You stole the diamond!"
              : result.holder < 0
                ? " Diamond lost."
                : " · " + names[result.holder] + " has the diamond."
            : "");
      } else
        this.cue = armed
          ? "Lock to spend your Double Cross. Tap it again to undo."
          : "Tap Lock " +
            plan.offers[choice - 1].name +
            " to see your score, or change your ride.";
    },
  };
}

function handLesson(): GuideScreen {
  const picks: Route[] = [3, 3, 3, 1];
  let points: number[] | undefined;
  return {
    role: "Shared phone",
    cue: "Sam is P3. Score these picks, then reset and try 1 for Sam.",
    draw() {
      return (
        `<div class="fingerKey">${offers(1)
          .map((r, i) => `<span>${icon(i + 1)}<b>${i + 1}</b> ${r.name}</span>`)
          .join("")}</div>` +
        (points
          ? scene(
              "Round 1",
              points.map((n, i) => `P${i + 1} +${n}`).join(" · "),
            )
          : handControls(4, picks))
      );
    },
    tap(action) {
      if (action === "count") {
        points = score(1, picks);
        this.cue =
          "Sam earns " + points[2] + ". Check the seats before you move on.";
      } else {
        const [, i, n] = action.split("-");
        picks[+i] = +n as Route;
      }
    },
  };
}

function cardLesson(mode: ForeheadMode, used = 0): GuideScreen {
  const game = newMatch(mode, 4);
  const loud = mode === "loud";
  const cards = ["toaster", "umbrella", "elephant", "banana", "guitar"];
  const sample = (id: string) => byWordId.get(id)!;
  game.current = sample(loud ? cards[0] : "sunflowerseeds");
  game.answers = [false, false, true, false, false, true, false, true].slice(
    0,
    used,
  );
  game.endAt = loud ? 32000 : 0;
  return {
    role: "Jo’s view",
    cue: loud
      ? "Jo says “Bread pops up.” Sam says “Toaster!” Tap Got it! The clock is paused."
      : used === 3
        ? "Sam asks “Pumpkin seeds?” Say no and tap No to record question four."
        : used === 4
          ? "Try Show hints. Watch what happens to Got it!"
          : "Sam’s last guess is “Sunflower seeds!” Tap Got it! to score.",
    draw() {
      return game.current
        ? card(game, 32)
        : `<div class="standings"><b>${loud ? "The Rats" : "Sam"}</b><b>+${resultPoints(game)} this turn</b></div><div class="review">${reviewCards(game)}</div>`;
    },
    tap(action) {
      if (action.startsWith("correct-")) {
        adjustCard(game, Number(action.split("-")[1]));
        this.cue =
          "The total changed. Tap the same card again to undo the correction.";
      } else if (action === "rescue") {
        takeRescue(game);
        this.cue = `Read the hints aloud. Sam guesses “${game.current!.word}!” Tap Got it! for 1.`;
      } else if (action === "undo") {
        undoAnswer(game);
        this.cue =
          "Last answer removed. Say the answer again and tap the right button.";
      } else if (action === "swap") {
        game.current = sample("pumpkinseeds");
        game.swapped = true;
        this.cue =
          "New answer. Read only the new topic. You’ve used your swap.";
      } else if (action.startsWith("answer-")) {
        game.answers.push(action === "answer-yes");
        if (
          used === 3 &&
          game.answers.length === 4 &&
          !game.swapped &&
          action === "answer-yes"
        ) {
          this.cue =
            "That was a wrong guess. Tap Undo, then No. A correct guess needs Got it!";
          return;
        }
        this.cue =
          game.answers.length === 8
            ? "Eight answers used. Ask for one final guess."
            : game.answers.length === 4
              ? "Four questions left. Ask Sam if they want hints for a lower score."
              : "Answer recorded. Keep going or tap Undo to correct it.";
      } else if (action === "got" || action === "miss") {
        const done = finishCard(game, action === "got", 0, () =>
          sample(cards[game.cards.length]),
        );
        this.cue = done
          ? "Check the score before you pass the phone. Tap a card to correct it."
          : (action === "got" ? "One point!" : "Passed for zero.") +
            " Now give a clue for the new card.";
      }
    },
  };
}

function dareLesson(): GuideScreen {
  const game = newMatch("loud", 4);
  return {
    role: "The Rats",
    cue: "Try the dare. Compare the scores for three and four correct cards.",
    draw() {
      return (
        dareOption(game) +
        `<div class="standings"><span>3 right <b>+${turnPoints(3, game.risk)}</b></span><span>4 right <b>+${turnPoints(4, game.risk)}</b></span></div>`
      );
    },
    tap() {
      toggleRisk(game);
      this.cue = game.risk
        ? "Four right earns 6. Three right earns just 2. Undo before starting to play it safe."
        : "One point per correct answer. The dare is still available.";
    },
  };
}
const sampleHeadline = "You sold tickets to your own funeral.";
const sampleEvidence = "A seating plan with a VIP section";
function reporterLesson(phase: "prep" | "drop" | "vote"): GuideScreen {
  let alternate = false,
    lawyer = false,
    bet = false,
    starPick = -1;
  let sealed = false;
  const headline = () =>
    alternate
      ? "You charged your guests to leave your birthday party."
      : sampleHeadline;
  const option = (action: string, title: string, on: boolean) =>
    dcBtn(action, title, "dcOption", false, on, true);
  const submit = (action: string, title: string, disabled = false) =>
    dcBtn(action, title, "primary", disabled, undefined, true);
  return {
    role:
      phase === "drop"
        ? "Jo’s phone"
        : phase === "vote"
          ? "Ari’s phone"
          : "Sam’s phone",
    cue:
      phase === "prep"
        ? "Try bringing Jo as your lawyer, then go live. The clock is paused."
        : phase === "drop"
          ? "Five seconds have passed. Try Risk front page before you drop the evidence."
          : "Vote for Sam’s excuse or Jo’s interruption, then lock your star.",
    draw() {
      if (sealed)
        return phase === "prep"
          ? bulletin(
              "You defend" + (lawyer ? " · Lawyer 2 · Jo" : ""),
              headline(),
            )
          : phase === "drop"
            ? bulletin(
                bet
                  ? "Read aloud · Front page"
                  : "Read aloud · Let them answer",
                sampleEvidence,
                "dcPrivate",
              )
            : "<b>Vote sealed.</b>";
      const body =
        phase === "prep"
          ? bulletin("Your scandal · Read aloud when live", headline()) +
            dcBtn(
              "swap",
              "Try the other scandal",
              "link",
              false,
              undefined,
              true,
            ) +
            option(
              "lawyer",
              (lawyer ? "Lawyer on" : "Bring a lawyer") + " · 2 · Jo",
              lawyer,
            ) +
            submit("air", "Go live · " + liveDuration(3) / 1000 + "s")
          : phase === "drop"
            ? bulletin(
                "Private · Wait for a gap",
                sampleEvidence,
                "dcPrivate",
              ) +
              submit("drop", dropLabel(0, bet)) +
              option(
                "bet",
                bet ? "Front page on · Undo" : "Risk front page",
                bet,
              )
            : option(
                "pick1",
                "<b>1 · Sam</b><span>The defence · " +
                  sampleHeadline +
                  "</span>",
                starPick === 1,
              ) +
              option(
                "pick2",
                "<b>2 · Jo</b><span>" + sampleEvidence + "</span>",
                starPick === 2,
              ) +
              option("pick0", "Sit out this vote", starPick === 0) +
              submit(
                "seal",
                starPick === 0
                  ? "Confirm no vote"
                  : starPick > 0
                    ? "Lock star · " + (starPick === 1 ? "Sam" : "Jo")
                    : "Lock your star",
                starPick < 0,
              );
      return `<section class="dc">${body}</section>`;
    },
    tap(action) {
      switch (action) {
        case "dc-swap":
          alternate = !alternate;
          this.cue =
            "Pick the scandal you can explain with a straight face. Our story follows the funeral.";
          break;
        case "dc-lawyer":
          lawyer = !lawyer;
          this.cue = lawyer
            ? "It costs nothing. Jo helps you speak and can still play evidence."
            : "You’ll be defending yourself solo.";
          break;
        case "dc-air":
          sealed = true;
          this.cue =
            "Read it aloud. You have five seconds before the first interruption.";
          break;
        case "dc-bet":
          bet = !bet;
          this.cue = bet
            ? "Get a star for 2 extra points. No stars would lose 1 point. Drop to commit."
            : "No risk. Each star earns 1 point.";
          break;
        case "dc-drop":
          sealed = true;
          this.cue =
            "Read it out and challenge Sam. With one star Jo earns " +
            pressScore(1, bet) +
            (bet ? " points." : " point.");
          break;
        case "dc-seal":
          sealed = true;
          this.cue =
            starPick === 0
              ? "You gave nobody a star."
              : (starPick === 1 ? "Sam" : "Jo") +
                " gets your star. You can’t change your vote now.";
          break;
        default:
          starPick = Number(action.slice(-1));
          this.cue = "You can change your mind until you confirm.";
      }
    },
  };
}

function offerLesson(
  kind: "favourite" | "catch" | "purchase" | "prediction",
): GuideScreen {
  const seller = kind === "catch" || kind === "prediction";
  const final = kind === "purchase" || kind === "prediction";
  let choice: number | null = null;
  let locked = false;
  const labels =
    kind === "catch"
      ? ["Only indoors", "A very loud takeoff"]
      : kind === "prediction"
        ? ["0", "1"]
        : ["A", "B"];
  const pair = `<div class="fpPair">${powerDeal("A · 1 · Sam", "Fly", final ? "Only indoors" : undefined, 1)}${powerDeal("B · 2 · Jo", "Read minds", final ? "You bark out loud" : undefined)}</div>`;
  return {
    role: seller ? "Jo · Seller B" : "Ari · Buyer",
    cue:
      kind === "favourite"
        ? "Sam promises no traffic. Jo promises you’ll win at poker. Pick your favourite."
        : kind === "catch"
          ? "You’re selling B. Choose a catch for Sam’s flight and lock it."
          : kind === "prediction"
            ? "Ari is the only buyer. Predict how many sales Jo will make."
            : "You liked A. Read both catches and try switching to B.",
    draw() {
      if (locked) return "<b>Sealed!</b>";
      const picks = labels
        .map((label, i) =>
          dealButton(kind === "prediction" ? i : i + 1, label, choice, false),
        )
        .join("");
      return `<section class="fp dc">${pair}${kind === "catch" ? `<p class="fpSecret">${icon("lock")} Secretly ruin A’s power. Pick one catch.</p>${picks}` : `<div class="fpCounts">${picks}</div>`}${button("sign", icon("lock") + "Lock " + kind, "primary", choice === null ? "disabled" : "")}</section>`;
    },
    tap(action) {
      if (action !== "sign") {
        choice = +action.split("-")[1];
        this.cue =
          "Tap Lock " + kind + " to confirm. You can still change your mind.";
        return;
      }
      locked = true;
      this.cue =
        kind === "favourite"
          ? choice === 1
            ? "Sam has your interest. Will the catch change your mind?"
            : "Jo has your interest. You can still switch after the reveal."
          : kind === "catch"
            ? choice === 1
              ? "You ruined Sam’s commute. Could Sam sell flight to someone who works in a warehouse?"
              : "Can Sam convince you the noise only lasts a second?"
            : kind === "purchase"
              ? choice === 2
                ? "You switched. Jo gets a sale and the switch bonus."
                : "You stayed with Sam. One sale, no switch bonus."
              : choice === 1
                ? "Ari buys B in our example. Jo earns the prediction bonus!"
                : "Ari buys B in our example. Jo misses the bonus.";
    },
  };
}
