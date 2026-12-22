const teamNames = ["The Rats", "The Pigeons"];
type ClueRound = { title: string; rule: string; example: string };
// Keep one spoken, one physical and one constrained round in every match.
const clueRounds: ClueRound[] = [
  {
    title: "Talk your way out",
    rule: "Describe it without saying any part of the answer.",
    example: "Kettle · “It screams when the water boils.”",
  },
  {
    title: "Make a scene",
    rule: "Act it out. Sound effects allowed. No words.",
    example: "Kettle · Stick out a spout and whistle.",
  },
  {
    title: "One word at a time",
    rule: "One clue word per guess for the whole team. Take turns. Never say the answer.",
    example: "Kettle · Say “boil”. Wait for a guess, then try “tea”.",
  },
  {
    title: "One-star review",
    rule: "Complain about it. Leave out the answer.",
    example: "Kettle · “Wakes up the house for one cup of tea.”",
  },
  {
    title: "Silent disaster",
    rule: "Mime something going wrong. No sounds.",
    example: "Kettle · Pour imaginary boiling water on your shoe.",
  },
  {
    title: "Questions only",
    rule: "Ask a question as your clue. Leave out the answer.",
    example: "Kettle · “What whistles when it boils?”",
  },
  {
    title: "Who am I?",
    rule: "Speak as the answer. Don’t name yourself.",
    example: "Kettle · “Fill me up and I’ll let off steam.”",
  },
  {
    title: "Human statue",
    rule: "Strike a silent pose. Change poses after each guess.",
    example: "Kettle · One arm as a handle. Freeze mid-pour.",
  },
  {
    title: "Three little words",
    rule: "Exactly three words per clue. No part of the answer.",
    example: "Kettle · “Tea needs this.”",
  },
  {
    title: "Sell it",
    rule: "Pitch it like an advert without saying its name.",
    example: "Kettle · “Cold tea? Never again!”",
  },
  {
    title: "Soundtrack",
    rule: "Make noises and gestures. No words or spelling.",
    example: "Kettle · Bubble, whistle, then pour.",
  },
  {
    title: "Wrong place",
    rule: "Describe where you’d find it. Never name it.",
    example: "Kettle · “In a hotel room, next to two tiny mugs.”",
  },
];
type ForeheadMode = "loud" | "bin";
type CardResult = {
  word: string;
  correct: boolean;
  miss: "Passed" | "Time up" | "Unsolved";
};
type ForeheadMatch = {
  mode: ForeheadMode;
  theme: string;
  clueOffset: number;
  turns: number;
  turn: number;
  current: WordCard | null;
  answers: boolean[];
  rescued: boolean;
  swapped: boolean;
  risk: boolean;
  usedRisk: boolean[];
  cards: CardResult[];
  scores: number[];
  endAt: number;
};
function newMatch(
  mode: ForeheadMode,
  count: number,
  theme = defaultPack,
  clueOffset = 0,
): ForeheadMatch {
  return {
    mode,
    theme,
    clueOffset,
    turns: mode === "loud" ? 6 : count,
    turn: 0,
    current: null,
    answers: [],
    rescued: false,
    swapped: false,
    risk: false,
    usedRisk: [false, false],
    cards: [],
    scores: [0, 0],
    endAt: 0,
  };
}
function clueFor(game: ForeheadMatch): ClueRound {
  return clueRounds[game.clueOffset + Math.floor(game.turn / 2)];
}
function turnTeam(game: ForeheadMatch): number {
  return game.mode === "loud" ? game.turn % 2 : 0;
}
function toggleRisk(game: ForeheadMatch): void {
  if (game.mode === "loud" && !game.usedRisk[turnTeam(game)])
    game.risk = !game.risk;
}
function beginTurn(game: ForeheadMatch, now: number): void {
  game.cards = [];
  game.answers = [];
  game.rescued = false;
  game.swapped = false;
  game.current = drawWord(game.theme);
  game.endAt = game.mode === "loud" ? now + 45000 : 0;
  if (game.risk) game.usedRisk[turnTeam(game)] = true;
}
function replaceUnknown(game: ForeheadMatch): void {
  if (
    game.mode !== "bin" ||
    !game.current ||
    game.swapped ||
    game.answers.length
  )
    return;
  game.swapped = true;
  game.current = drawWord(game.theme);
}
function takeRescue(game: ForeheadMatch): void {
  if (game.mode === "bin" && game.current && game.answers.length >= 4)
    game.rescued = true;
}
function undoAnswer(game: ForeheadMatch): void {
  // Hints already spoken aloud cannot be taken back.
  if (!game.rescued || game.answers.length > 4) game.answers.pop();
}
function turnPoints(hits: number, risk: boolean): number {
  return risk ? Math.max(0, hits + (hits >= 4 ? 2 : -1)) : hits;
}
function resultPoints(game: ForeheadMatch): number {
  const hits = game.cards.filter((c) => c.correct).length;
  return game.mode === "loud"
    ? turnPoints(hits, game.risk)
    : hits * (game.rescued ? 1 : 2);
}
function finishCard(
  game: ForeheadMatch,
  correct: boolean,
  now: number,
  draw: (theme: string) => WordCard = drawWord,
): boolean {
  if (!game.current) return false;
  const expired = game.mode === "loud" && now >= game.endAt;
  game.cards.push({
    word: game.current.word,
    correct: correct && !expired,
    miss: expired ? "Time up" : game.mode === "loud" ? "Passed" : "Unsolved",
  });
  const done = game.mode === "bin" || game.cards.length === 5 || expired;
  if (done) game.scores[turnTeam(game)] += resultPoints(game);
  game.current = done ? null : draw(game.theme);
  return done;
}
function adjustCard(game: ForeheadMatch, index: number): void {
  const card = game.cards[index];
  if (!card) return;
  const before = resultPoints(game);
  card.correct = !card.correct;
  game.scores[turnTeam(game)] += resultPoints(game) - before;
}
function passPhone(game: ForeheadMatch): void {
  game.turn++;
  game.risk = false;
  game.endAt = 0;
}
