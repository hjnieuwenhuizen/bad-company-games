// A new, disposable scene for each lesson. The live session is never passed in.
type GuideScreen = {
  role: string;
  cue: string;
  draw(): string;
  tap(action: string): void;
};

function rideLesson(plan: Escape, history: Outcome[]): GuideScreen {
  const round = plan.round;
  const names = ["Another passenger", "Your partner", "You", "The bike rider"];
  let choice: Route | null = round === 1 ? null : round === 2 ? 3 : 2;
  let armed = false;
  let result: Outcome | undefined;
  return {
    role: "Your phone",
    cue:
      round === 1
        ? "Try tapping Van, then Lock Van. The clock is paused."
        : round === 2
          ? "Another passenger plans to betray you. Try Double Cross, then lock the van."
          : "Your partner has the diamond. Try Double Cross, then lock the sidecar.",
    draw() {
      if (result)
        return `<div class="dcRow"><b>You · ${plan.offers[result.routes[2] - 1].name}</b><strong>+${result.points[2]}</strong></div>`;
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
    cue: "You’re player 3. Tap Score round, then reset and try picking 1 for the bike.",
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
          "You earn " + points[2] + ". Check the seats before you move on.";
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
  const sample = (id: string): WordCard => byWordId.get(id)!;
  game.current = sample(loud ? cards[0] : "elephant");
  game.answers = [true, false, true, false, false, true, false, true].slice(
    0,
    used,
  );
  game.endAt = loud ? 32000 : 0;
  function question(): string {
    const count = game.answers.length;
    if (count === 8)
      return `Your friend’s last guess is “${game.current!.word}!” Tap Got it! to score.`;
    if (game.swapped)
      return "The new answer is Giraffe. Read the topic again. You’ve used your swap.";
    return (
      [
        "Say “Wild mammals”. Your friend asks, “Do I have four legs?” Say yes and tap Yes.",
        "“Do I have stripes?” Say no and tap No.",
        "“Do I eat plants?” Say yes and tap Yes.",
        "Three questions down. Your friend guesses “Giraffe”. Say no and tap No.",
        "Four questions left. Try Show hints and see how the points change.",
      ][count] ??
      "Keep answering questions. When they guess the word, tap Got it!"
    );
  }
  return {
    role: loud ? "Giving clues" : "What you see",
    cue: loud
      ? "You say “Bread pops up.” Your teammate shouts “Toaster!” Tap Got it! The clock is paused."
      : question(),
    draw() {
      return game.current
        ? card(game, 32)
        : `<div class="standings"><b>${loud ? "The Rats" : "Your group"}</b><b>+${resultPoints(game)} this turn</b></div><div class="review">${reviewCards(game)}</div>`;
    },
    tap(action) {
      if (action.startsWith("correct-")) {
        adjustCard(game, Number(action.split("-")[1]));
        this.cue =
          "The total changed. Tap the same card again to undo the correction.";
      } else if (action === "rescue") {
        takeRescue(game);
        this.cue = `Read the first hint. Your friend guesses “${game.current!.word}!” Tap Got it! for 1 point.`;
      } else if (action === "undo") {
        undoAnswer(game);
        this.cue = question();
      } else if (action === "swap") {
        game.current = sample("giraffe");
        game.swapped = true;
        this.cue = question();
      } else if (action.startsWith("answer-")) {
        const i = game.answers.length;
        const yes = action === "answer-yes";
        game.answers.push(yes);
        if (!game.swapped && i < 4 && yes !== [true, false, true, false][i]) {
          this.cue =
            i === 3
              ? "That was a wrong guess. Tap Undo, then No. Use Got it! when they guess correctly."
              : "That answer would send them in the wrong direction. Tap Undo and try again.";
        } else this.cue = question();
      } else if (action === "got" || action === "miss") {
        const scoredWrongGuess =
          !loud &&
          !game.swapped &&
          game.answers.length === 3 &&
          action === "got";
        const done = finishCard(game, action === "got", 0, () =>
          sample(cards[game.cards.length]),
        );
        if (scoredWrongGuess) {
          this.cue =
            "They guessed Giraffe, but the answer was Elephant. Tap Elephant below to take back the points. Next time, tap No so they can keep guessing.";
          return;
        }
        this.cue = done
          ? "Check the score before you pass the phone. Tap a card to correct it."
          : (action === "got" ? "One point!" : "You passed for zero points.") +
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
        ? "Reporter’s phone"
        : phase === "vote"
          ? "Other reporter’s phone"
          : "Your phone",
    cue:
      phase === "prep"
        ? "Try bringing a lawyer, then go live. The clock is paused."
        : phase === "drop"
          ? "The reporter can play this card now. Try Risk front page, then Drop evidence."
          : "The other reporter can vote for your excuse or the VIP question. Try picking one and locking the vote.",
    draw() {
      if (sealed)
        return phase === "prep"
          ? bulletin(
              "You defend" + (lawyer ? " · Your lawyer is here" : ""),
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
              (lawyer ? "Lawyer on" : "Bring a lawyer") + " · Next player",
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
                "<b>Speaker</b><span>The defence · " +
                  sampleHeadline +
                  "</span>",
                starPick === 1,
              ) +
              option(
                "pick2",
                "<b>Reporter</b><span>" + sampleEvidence + "</span>",
                starPick === 2,
              ) +
              option("pick0", "Sit out this vote", starPick === 0) +
              submit(
                "seal",
                starPick === 0
                  ? "Confirm no vote"
                  : starPick > 0
                    ? "Lock star · " + (starPick === 1 ? "Speaker" : "Reporter")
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
            ? "It costs nothing. Your lawyer helps you speak and can still play evidence."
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
            ? "A star earns 2 extra points. No stars means losing 1 point. The bet counts once the evidence goes public."
            : "No risk. Each star earns 1 point.";
          break;
        case "dc-drop":
          sealed = true;
          this.cue =
            "The reporter asks about the VIP seats. With one star the reporter earns " +
            pressScore(1, bet) +
            (bet ? " points." : " point.");
          break;
        case "dc-seal":
          sealed = true;
          this.cue =
            starPick === 0
              ? "The voter sat this one out."
              : (starPick === 1 ? "The speaker" : "The reporter") +
                " gets the star. That vote is final.";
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
  const pair = `<div class="fpPair">${powerDeal("A", "Fly", final ? "Only indoors" : undefined, 1)}${powerDeal("B", "Read minds", final ? "You bark out loud" : undefined)}</div>`;
  return {
    role: seller ? "Your phone" : "Buyer’s phone",
    cue:
      kind === "favourite"
        ? "Try picking A for flight. The buyer can still switch after the catches come out."
        : kind === "catch"
          ? "Pick a catch for flight and lock it. What would make flying useless on the way to work?"
          : kind === "prediction"
            ? "There’s one buyer. Will they buy mind reading? Pick 1 for yes or 0 for no."
            : "Try switching the buyer’s vote from flight to mind reading.",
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
            ? "The buyer likes flight. Can the catch change their mind?"
            : "The buyer likes mind reading. That’s a promising start, but you haven’t made a sale yet."
          : kind === "catch"
            ? choice === 1
              ? "No flying to work. Could your rival still sell flight to someone who works in a warehouse?"
              : "Your rival could argue that the noise only lasts a second."
            : kind === "purchase"
              ? choice === 2
                ? "The buyer switched to mind reading. You get a sale and the switch bonus."
                : "The buyer stuck with flight. Your rival gets a sale but no switch bonus."
              : choice === 1
                ? "The buyer chose mind reading. You predicted one sale and earn the bonus!"
                : "The buyer chose mind reading. You predicted zero sales, so you miss the bonus.";
    },
  };
}
