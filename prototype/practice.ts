// One short-lived practice match per open guide. No room, live timers, storage or live draws.
type PracticeBallot = "favourite" | "catch" | "prediction" | "purchase";
type PracticeRide = { choice: Route | null; armed: boolean; locked: boolean };
type PracticeCase = {
  alternate: boolean;
  lawyer: boolean;
  air: boolean;
  bet: boolean;
  published: boolean | null;
  riskChosen: boolean;
  vote: number | null;
  sealed: boolean;
};
type PracticeDuel = Record<
  PracticeBallot,
  { pick: number | null; locked: boolean }
>;
type Practice = {
  joke: LinePractice;
  tryFirst: number | null;
  tryBought: number | null;
  pitch: number | null;
  defence: number | null;
  clueRound: number;
  sprint: Sprint;
  mystery: Mystery;
  rides: PracticeRide[];
  classic: Route[];
  counted: boolean;
  news: PracticeCase;
  duel: PracticeDuel;
  cards: ForeheadMatch;
  furthest: number;
  filled: number;
  originalMarks: boolean[];
  feedback: string;
};
function practiceCards(mode: ForeheadMode): ForeheadMatch {
  const game = newMatch(mode, 4);
  game.current = byWordId.get(mode === "loud" ? "toaster" : "elephant")!;
  game.endAt = mode === "loud" ? 45000 : 0;
  return game;
}
function practiceRide(): PracticeRide {
  return { choice: null, armed: false, locked: false };
}
function newPractice(id: number): Practice {
  const ballot = () => ({ pick: null, locked: false });
  return {
    joke: newLinePractice(),
    tryFirst: null,
    tryBought: null,
    pitch: null,
    defence: null,
    clueRound: 0,
    sprint: newSprint(),
    mystery: newMystery(),
    rides: Array.from({ length: 5 }, practiceRide),
    classic: [3, 3, 3, 1],
    counted: false,
    news: {
      alternate: false,
      lawyer: false,
      air: false,
      bet: false,
      published: null,
      riskChosen: false,
      vote: null,
      sealed: false,
    },
    duel: {
      favourite: ballot(),
      catch: ballot(),
      prediction: ballot(),
      purchase: ballot(),
    },
    cards: practiceCards(id === 7 ? "loud" : "bin"),
    furthest: 0,
    filled: 0,
    originalMarks: [],
    feedback: "",
  };
}

const practiceTask: Agenda = { job: 0, target: 1 };
const practiceNames = ["The driver", "Your partner", "You", "The bike rider"];
function practiceEscape(rides: PracticeRide[]): Outcome[] {
  const history: Outcome[] = [];
  // With no input, demonstrate a kept promise, a betrayal, a patrol, a theft and a getaway.
  const defaults: Move[] = [3, 3, 2, 6, 3];
  for (const [i, ride] of rides.entries()) {
    const plan = escapePlan(0, i + 1, 4);
    const prev = history.at(-1);
    const available = canCross(plan, prev?.spent[2] ?? false);
    const fallback =
      i === 4 && prev?.holder === 2
        ? 4
        : i === 3 && !available
          ? 2
          : defaults[i];
    const move = ride.choice
      ? lockedMove(ride.choice, available && ride.armed)
      : fallback;
    // In round four the holder can see who has spent their only betrayal.
    const crew: Move[][] = [
      [3, 3, move, 1],
      [7, 3, move, 4],
      [2, 4, move, 1],
      [4, prev?.spent[2] ? 6 : 2, move, 1],
      // The partner targets a known diamond holder before seeing their secret ride.
      [3, prev?.holder === 2 && !prev.spent[1] ? 7 : 3, move, 4],
    ];
    const raid = patrol(plan, [0, 0, 1, 2, 0][i], i === 3 ? 1 : 0);
    history.push(resolveEscape(plan, crew[i], prev, raid, i === 3 ? 1 : 0, 2));
  }
  return history;
}
function practiceDuel(duel: PracticeDuel) {
  const favourite = duel.favourite.pick ?? 1;
  const purchase = duel.purchase.pick ?? 2;
  const forecast = duel.prediction.pick ?? 1;
  const catchId = duel.catch.pick ?? 1;
  const clause = catchId === 1 ? "Only indoors" : "A very loud takeoff";
  const [rival, you] = settle(
    rosterFor(["flight", "mind", "buyer"], 1),
    { flight: 1, mind: catchId, buyer: favourite },
    { flight: 1, mind: forecast, buyer: purchase },
  );
  return { favourite, purchase, forecast, clause, rival, you };
}
function practiceVerdict(story: PracticeCase) {
  const played = story.published !== false;
  const vote = story.vote ?? 2;
  // The card holder votes for the defence. The speaker can only vote for a published card.
  const defence = pressScore(2, false);
  const evidence = Number(played && vote === 2);
  const risk =
    played &&
    (story.published === null && !story.riskChosen ? true : story.bet);
  return { defence, evidence, risk, points: pressScore(evidence, risk) };
}
const practiceWords = ["toaster", "umbrella", "elephant", "banana", "guitar"];
function markPracticeCard(state: Practice, hit: boolean): void {
  const game = state.cards;
  const finished = finishCard(game, hit, 0, () =>
    byWordId.get(practiceWords[game.cards.length])!,
  );
  if (finished) state.originalMarks = game.cards.map((c) => c.correct);
}
function practiceAnswer(i: number): boolean {
  return [true, false, true, false, false, true, false, true][i];
}
// Supply only unanswered exchanges on the first visit. Back must never undo a correction.
function advancePractice(state: Practice, id: number, page: number): void {
  const g = state.cards;
  if (!g.current) return;
  if (id === 7 && page >= 3) {
    while (g.current) {
      markPracticeCard(state, g.cards.length !== 1);
      state.filled++;
    }
    state.feedback = "";
  }
  if (id !== 8 || page > 5 || (page <= state.furthest && page !== 5)) return;
  state.furthest = page;
  const target = [0, 0, 3, 4, 8, 8][page];
  while (g.answers.length < target) {
    g.answers.push(practiceAnswer(g.answers.length));
    state.feedback = "";
  }
  if (page === 5) {
    markPracticeCard(state, true);
    state.filled = 1;
  }
}
