// Controls are isolated from the live room. Rebuild the view from the same practice match after each tap.
type GuideScreen = {
  resetLabel?: string;
  replay?: boolean;
  pendingAction?: string;
  role: string;
  cue: string;
  draw(): string;
  tap(action: string): void;
  reset(): void;
};
let rehearsal: Practice;
function rideLesson(round: number): GuideScreen {
  const i = round - 1;
  const plan = escapePlan(0, round, 4);
  const ride = rehearsal.rides[i];
  const history = practiceEscape(rehearsal.rides).slice(0, round);
  const result = history[i],
    prev = history[i - 1];
  const allowed = canCross(plan, prev?.spent[2] ?? false);
  const holder = prev?.holder ?? -1;

  const finalDeal =
    holder === 2
      ? "You have the diamond. Your partner wants you in the van. The bike rider says they’ll walk. Who can you trust?"
      : (holder === -1
          ? "The diamond is gone."
          : practiceNames[holder] + " has the diamond.") +
        " Your partner is in the van. The bike rider plans to walk. What will you do?";
  const prompts = [
    "Try tapping Van, then Lock Van. Or break the deal. The clock is paused.",
    "Your partner is in. Do you trust the driver or risk your Double Cross?",
    "The driver offers you a sidecar seat. Only the bike rider knows where the police are. Do you believe them?",
    allowed
      ? "Your partner has the diamond. They offer you the sidecar. Will you take it?"
      : "Your partner has the diamond. They know you already spent your Double Cross. Do you trust their offer of a sidecar seat?",
    finalDeal,
  ];
  let cue = prompts[i];
  if (ride.locked) {
    cue = scoreReason({ plan, history, me: 2, names: practiceNames }, 2);
    if (ride.armed && !allowed)
      cue +=
        " You spent Double Cross in an earlier round, so this ride counts as an honest pick.";
    if (round === 3)
      cue += " The tip was a lie. The police watched the sidecar.";
    if (round >= 4) cue += " " + diamondReport(result);
  } else if (ride.armed && !allowed) {
    cue = "You spent Double Cross earlier. You can only lock an honest ride.";
  } else if (ride.choice) {
    cue = ride.armed
      ? "Lock to spend your Double Cross. Tap it again to undo."
      : "Tap Lock " +
        plan.offers[ride.choice - 1].name +
        " to see your score, or change your ride.";
  }
  return {
    replay: ride.locked,
    pendingAction: ride.choice && !ride.locked ? "commit" : undefined,
    role: "Your phone",
    cue,
    draw() {
      if (ride.locked) return escapeComic(plan, result);
      return (
        crewTalk(round, history) +
        `<section class="heist"><div class="pulse"><b>Round ${round} / 5</b><strong>Paused</strong></div>${rideControls(plan, prev?.hot[2] ?? false, allowed, ride.choice, allowed && ride.armed, true)}</section>` +
        (round > 1 && allowed ? "<p>You still have your Double Cross.</p>" : "")
      );
    },
    tap(action) {
      if (action.startsWith("ride-")) {
        const next = Number(action.slice(5)) as Route;
        if (ride.choice !== next) ride.armed = false;
        ride.choice = next;
      } else if (action === "betray" && allowed) ride.armed = !ride.armed;
      else if (action === "commit" && ride.choice) ride.locked = true;
    },
    reset() {
      rehearsal.rides[i] = practiceRide();
    },
  };
}
function diamondReport(result: Outcome): string {
  if (result.before < 0) return "The diamond was already lost.";
  if (result.holder < 0) return "Nobody scored, so the diamond is lost.";
  if (!result.exact[result.before])
    return (
      "The holder missed their ride. " +
      (result.holder === 2
        ? "You got"
        : practiceNames[result.holder] + " got") +
      " the diamond at random."
    );
  if (result.holder === 2)
    return result.before === 2
      ? "You kept the diamond!"
      : "You stole the diamond!";
  return practiceNames[result.holder] + " has the diamond.";
}

function handLesson(): GuideScreen {
  const picks = rehearsal.classic;
  const points = rehearsal.counted ? score(1, picks) : null;
  return {
    role: "Shared phone",
    cue: points
      ? "You earn " + points[2] + ". Check the seats before you move on."
      : "You’re player 3. Try changing your number, then tap Score round.",
    draw() {
      return (
        '<div class="fingerKey">' +
        offers(1)
          .map((r, i) => `<span>${icon(i + 1)}<b>${i + 1}</b> ${r.name}</span>`)
          .join("") +
        "</div>" +
        (points
          ? scene(
              "Round 1",
              points.map((n, i) => `P${i + 1} +${n}`).join(" · "),
            )
          : handControls(4, picks))
      );
    },
    tap(action) {
      if (action === "count") rehearsal.counted = true;
      else {
        const [, i, n] = action.split("-");
        picks[+i] = +n as Route;
      }
    },
    reset() {
      rehearsal.classic = [3, 3, 3, 1];
      rehearsal.counted = false;
    },
  };
}

function binQuestion(game: ForeheadMatch): string {
  const i = game.answers.length,
    word = game.current!.word;
  if (i === 8)
    return `Your friend’s last guess is “${word}!” How do you score it?`;
  if (game.rescued)
    return `Read the first hint. Your friend guesses “${word}!” Tap Got it! for 1 point.`;
  return [
    `Say “${game.current!.topic}”. Your friend asks, “Do I have four legs?” Say yes and tap Yes.`,
    "“Do I have stripes?” Say no and tap No.",
    "“Do I eat plants?” Say yes and tap Yes.",
    `Three questions down. Your friend guesses “${game.swapped ? "Elephant" : "Giraffe"}”. Say no and tap No.`,
    "“Am I a pet?” You can answer, or show the hints if they want help.",
    "“Could I reach leaves high up in a tree?”",
    "“Do I have paws?”",
    "“Am I taller than an adult?”",
  ][i];
}
function cardLesson(): GuideScreen {
  const game = rehearsal.cards;
  const loud = game.mode === "loud";
  const hits = game.cards.filter((c) => c.correct).length;
  const clues = [
    "“Bread pops up.” They shout “Toaster!”",
    "“It keeps you dry.” They look blank. Pass or try another clue.",
    "You say “It has a trunk.” They guess “Elephant!”",
    "“Peel it.” They shout “Banana!”",
    "“Six strings.” They shout “Guitar!”",
  ];
  const fallback = game.current
    ? loud
      ? clues[game.cards.length]
      : binQuestion(game)
    : "Tap a card to correct it before you pass the phone.";
  return {
    resetLabel: loud && guidePage === 3 ? "Reset marks" : "Reset turn",
    role: loud ? "Giving clues" : "What you see",
    cue: rehearsal.feedback || fallback,
    draw() {
      if (game.current) return card(game, 45);
      const cost = game.risk
        ? hits >= 4
          ? `${hits} correct + 2 for the dare = ${resultPoints(game)} points.`
          : hits === 0
            ? "No correct answers. The dare can’t take you below zero."
            : `${hits} correct − 1 for missing the dare = ${resultPoints(game)}.`
        : "";
      return `<div class="standings">${loud && game.risk ? '<span class="dareMark">Dare</span>' : ""}<b>${loud ? "The Rats" : "Your group"}</b><b>+${resultPoints(game)} this turn</b></div>${cost}<div class="review">${reviewCards(game)}</div>`;
    },
    tap(action) {
      rehearsal.feedback = "";
      if (action.startsWith("correct-")) {
        const before = resultPoints(game);
        adjustCard(game, Number(action.split("-")[1]));
        rehearsal.feedback = `Your turn went from ${before} to ${resultPoints(game)} points. Tap the same card to undo.`;
      } else if (action === "rescue") takeRescue(game);
      else if (action === "undo") undoAnswer(game);
      else if (action === "swap") {
        game.current = byWordId.get("giraffe")!;
        game.swapped = true;
      } else if (action.startsWith("answer-")) {
        const i = game.answers.length,
          yes = action === "answer-yes";
        game.answers.push(yes);
        if (yes !== practiceAnswer(i)) {
          rehearsal.feedback =
            i === 3
              ? "That was a wrong guess. Tap Undo, then No. Use Got it! when they guess correctly."
              : "That would mislead your friend. Tap Undo and try again.";
        }
      } else if (action === "got" || action === "miss") {
        const word = game.current!.word;
        const wrong = !loud && game.answers.length === 3 && action === "got";
        markPracticeCard(rehearsal, action === "got");
        if (wrong)
          rehearsal.feedback = `They guessed ${game.swapped ? "Elephant" : "Giraffe"}, but the answer was ${word}. Tap ${word} below to take back the points. Next time, tap No so they can keep guessing.`;
        else if (
          !loud &&
          action === "miss" &&
          (game.answers.length === 8 || game.rescued)
        )
          rehearsal.feedback = `They guessed ${word} correctly. Tap the card below to give them credit.`;
        else if (
          !loud &&
          action === "got" &&
          !game.rescued &&
          game.answers.length < 8
        )
          rehearsal.feedback = `Only score when your friend says “${word}”. If they just asked a question, tap the card below to correct the score. Reset to try again.`;
        else if (loud && game.current)
          rehearsal.feedback =
            (action === "got" ? "One point. " : "That pass earns zero. ") +
            clues[game.cards.length];
      }
    },
    reset() {
      if (loud && guidePage === 3) {
        game.cards.forEach((card, i) => {
          if (card.correct !== rehearsal.originalMarks[i]) adjustCard(game, i);
        });
        rehearsal.feedback =
          "The original marks are back. You can try another correction.";
        return;
      }
      const fresh = practiceCards(game.mode);
      fresh.risk = game.risk;
      rehearsal.cards = fresh;
      rehearsal.feedback = "";
      rehearsal.filled = 0;
      rehearsal.furthest = 0;
      advancePractice(
        rehearsal,
        loud ? 7 : 8,
        loud ? 2 : Math.min(guidePage, 4),
      );
    },
  };
}
function dareLesson(): GuideScreen {
  const game = rehearsal.cards;
  const played = game.cards.length > 0;
  return {
    role: "The Rats",
    cue: played
      ? "Your turn has started. Reset here to deal the five cards again."
      : game.risk
        ? "Four right earns 6. Three right earns just 2. Undo before starting to play it safe."
        : "Play it safe or take the dare. Then tap Next for your five cards.",
    draw() {
      if (played)
        return scene(
          game.risk ? "You took the dare" : "You played it safe",
          game.cards.length + " of 5 cards played.",
        );
      return (
        dareOption(game) +
        `<div class="standings"><span>3 right <b>+${turnPoints(3, game.risk)}</b></span><span>4 right <b>+${turnPoints(4, game.risk)}</b></span></div>`
      );
    },
    tap() {
      toggleRisk(game);
    },
    reset() {
      rehearsal.cards = practiceCards("loud");
      rehearsal.furthest = 1;
      rehearsal.filled = 0;
      rehearsal.feedback = "";
    },
  };
}
const sampleHeadline = "You sold tickets to your own funeral.";
const sampleEvidence = "A seating plan with a VIP section";
function caseHeadline(story: PracticeCase): string {
  return story.alternate
    ? "You charged your guests to leave your birthday party."
    : sampleHeadline;
}
function reporterLesson(phase: "prep" | "drop" | "vote"): GuideScreen {
  const s = rehearsal.news;
  const played = s.published !== false;
  const option = (action: string, title: string, on: boolean) =>
    dcBtn(action, title, "dcOption", false, on, true);
  const submit = (action: string, title: string, disabled = false) =>
    dcBtn(action, title, "primary", disabled, undefined, true);
  const prep = s.air
    ? "Read it aloud. You have five seconds before the first interruption."
    : s.lawyer
      ? "It costs nothing. Your lawyer helps you speak and can still play evidence."
      : "Choose a story, then go live. The practice clock is paused.";
  const drop =
    s.published === false
      ? "The reporter kept quiet. A private card earns nothing and the bet is still available."
      : s.published
        ? "Read the evidence aloud. Give the speaker time to reply."
        : s.bet
          ? "A star earns 2 extra points. No stars means losing 1 point. The bet counts once the evidence goes public."
          : "Try the reporter’s choice. Risk the front page, play it safe or keep quiet.";
  const vote = s.sealed
    ? s.vote === 0
      ? "You sat this one out."
      : "The reporter gets the star. That vote is final."
    : played
      ? "Did the VIP question make you laugh? You can vote for it or sit out."
      : "Nobody played evidence. You can’t vote for yourself. How do you finish the vote?";
  return {
    pendingAction:
      phase === "vote" && s.vote !== null && !s.sealed ? "dc-seal" : undefined,
    role: phase === "drop" ? "Reporter’s phone" : "Your phone",
    cue: phase === "prep" ? prep : phase === "drop" ? drop : vote,
    draw() {
      if (phase === "prep") {
        if (s.air)
          return bulletin(
            s.lawyer ? "You defend · Your lawyer is here" : "You defend",
            caseHeadline(s),
          );
        return (
          bulletin("Your scandal · Read aloud when live", caseHeadline(s)) +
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
            (s.lawyer ? "Lawyer on" : "Bring a lawyer") + " · Next player",
            s.lawyer,
          ) +
          submit("air", "Go live · " + liveDuration(3) / 1000 + "s")
        );
      }
      if (phase === "drop") {
        if (s.published === false)
          return scene("No interruption", "The evidence stays private.");
        if (s.published)
          return bulletin(
            s.bet ? "Read aloud · Front page" : "Read aloud · Let them answer",
            sampleEvidence,
            "dcPrivate",
          );
        return (
          bulletin("Private · Wait for a gap", sampleEvidence, "dcPrivate") +
          submit("drop", dropLabel(0, s.bet)) +
          option(
            "bet",
            s.bet ? "Front page on · Undo" : "Risk front page",
            s.bet,
          ) +
          dcBtn("wait", "Let time run out", "link", false, undefined, true)
        );
      }
      if (s.sealed) return "<b>Vote sealed.</b>";
      return (
        (played
          ? option(
              "pick2",
              "<b>VIP reporter</b><span>" + sampleEvidence + "</span>",
              s.vote === 2,
            )
          : "") +
        option("pick0", "Sit out this vote", s.vote === 0) +
        submit(
          "seal",
          s.vote === 0
            ? "Confirm no vote"
            : s.vote === 2
              ? "Lock star · VIP reporter"
              : "Lock your star",
          s.vote === null,
        )
      );
    },
    tap(action) {
      switch (action) {
        case "dc-swap":
          s.alternate = !s.alternate;
          rehearsal.defence = null;
          break;
        case "dc-lawyer":
          s.lawyer = !s.lawyer;
          break;
        case "dc-air":
          s.air = true;
          break;
        case "dc-bet":
          s.bet = !s.bet;
          s.riskChosen = true;
          break;
        case "dc-drop":
          s.published = true;
          break;
        case "dc-wait":
          s.published = false;
          s.vote = null;
          s.sealed = false;
          break;
        case "dc-seal":
          s.sealed = true;
          break;
        case "dc-pick0":
          s.vote = 0;
          break;
        case "dc-pick2":
          s.vote = 2;
          break;
      }
    },
    reset() {
      if (phase === "prep") {
        s.alternate = false;
        rehearsal.defence = null;
        s.lawyer = false;
        s.air = false;
      }
      if (phase === "drop") {
        rehearsal.defence = null;
        s.bet = false;
        s.riskChosen = false;
        s.published = null;
      }
      if (phase !== "prep") {
        s.vote = null;
        s.sealed = false;
      }
    },
  };
}
function offerLesson(kind: PracticeBallot): GuideScreen {
  const d = rehearsal.duel,
    ballot = d[kind];
  const { favourite, clause, purchase, forecast } = practiceDuel(d);
  const final = kind === "prediction" || kind === "purchase";
  const labels =
    kind === "catch"
      ? ["Only indoors", "A very loud takeoff"]
      : kind === "prediction"
        ? ["0", "1"]
        : ["A", "B"];
  const prompts = {
    favourite:
      "Which pitch did the buyer like? Try A for flight or B for mind reading.",
    catch:
      "Pick a catch for flight. What would make flying useless on the way to work?",
    prediction:
      "There’s one buyer. How many sales do you expect for mind reading?",
    purchase:
      "Would the buyer still take their favourite? Choose the deal they actually want.",
  };
  const result = {
    favourite:
      "The buyer likes " +
      (favourite === 1 ? "flight" : "mind reading") +
      ". No one has bought anything yet.",
    catch:
      clause === "Only indoors"
        ? "Could your rival sell indoor flight to someone who works in a warehouse?"
        : "Your rival could argue that the noise only lasts a second.",
    prediction:
      "You predicted " +
      (forecast === 1 ? "one sale." : "zero sales.") +
      " The buyer’s decision is still secret.",
    purchase:
      "The buyer " +
      (favourite === purchase ? "stuck with " : "switched to ") +
      (purchase === 2 ? "mind reading." : "flight.") +
      (favourite === purchase
        ? " No switch bonus."
        : " The winning seller earns a switch bonus."),
  };
  return {
    pendingAction: ballot.pick !== null && !ballot.locked ? "sign" : undefined,
    role:
      kind === "catch" || kind === "prediction"
        ? "Your phone"
        : "Buyer’s phone",
    cue: ballot.locked
      ? result[kind]
      : ballot.pick === null
        ? prompts[kind]
        : "Tap Lock " + kind + " to confirm. You can still change your mind.",
    draw() {
      if (ballot.locked)
        return (
          "<b>Sealed! · " +
          labels[ballot.pick! - (kind === "prediction" ? 0 : 1)] +
          "</b>"
        );
      const pair = `<div class="fpPair">${powerDeal("A", "Fly", final ? clause : undefined, Number(favourite === 1))}${powerDeal("B", "Read minds", final ? "You bark out loud" : undefined, Number(favourite === 2))}</div>`;
      const picks = labels
        .map((label, i) =>
          dealButton(
            kind === "prediction" ? i : i + 1,
            label,
            ballot.pick,
            false,
          ),
        )
        .join("");
      return `<section class="fp dc">${pair}${kind === "catch" ? "<p>Choose a catch for flight.</p>" + picks : '<div class="fpCounts">' + picks + "</div>"}${button("sign", icon("lock") + "Lock " + kind, "primary", ballot.pick === null ? "disabled" : "")}</section>`;
    },
    tap(action) {
      if (action === "sign") ballot.locked = true;
      else ballot.pick = Number(action.split("-")[1]);
    },
    reset() {
      ballot.pick = null;
      ballot.locked = false;
    },
  };
}
