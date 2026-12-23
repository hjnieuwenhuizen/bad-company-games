function packHint(theme: string): string {
  return theme === defaultPack
    ? "All topics except celebrities."
    : theme === allPacks
      ? "All six packs, including celebrities."
      : theme === celebrityPack
        ? "Famous names. Nicknames count."
        : theme === "Objects"
          ? "School, home, gadgets, toys and more."
          : "Fresh cards across both games.";
}
// Views for the two shared-phone games. Only the friend facing the screen taps.
function categoryPicker(theme: string): string {
  const options = themes
    .map((name) => {
      const size = deck.filter((c) => inTheme(c, name)).length;
      return `<option ${theme === name ? "selected" : ""} value="${name}">${name} · ${size.toLocaleString("en-US")}</option>`;
    })
    .join("");
  return `<div class="packPicker"><label>Category<select id="theme">${options}</select></label><span id="packHint">${packHint(theme)}</span></div>`;
}
function ready(): string {
  const loud = match.mode === "loud";
  const team = turnTeam(match);
  const clue = loud ? clueFor(match) : null;
  const count =
    match.turn === 0 && !loud
      ? `<label class="people">Players <select id="guessers">${Array.from({ length: 9 }, (_, i) => `<option ${guessers === i + 2 ? "selected" : ""}>${i + 2}</option>`).join("")}</select></label>`
      : "";
  const risk = dareOption(match);
  const lesson = clue
    ? `<strong>${clue.title}</strong>${clue.rule}<p>${clue.example}</p>You have 45 seconds for five cards. Tap Got it! for 1 point or Pass for zero.`
    : `<strong>Can you guess the word?</strong>Your friend will tell you the topic. Ask up to eight yes or no questions to work out the word. A wrong guess uses a question. After the eighth answer you get one last guess.<p>Guess correctly for 2 points. After four questions you can ask your friend for hints. If they show the hints, you can still earn 1 point.</p>`;
  return `<section class="setup g${featured}">
 <small>${games[featured].name} · ${loud ? "Round " + (1 + Math.floor(match.turn / 2)) + " of 3" : "One turn each"}</small>
 <h1>${loud ? teamNames[team] : "Player " + (match.turn + 1)}, you’re up!</h1>
 ${match.turn === 0 ? categoryPicker(match.theme) : `<b class="packName">${match.theme}</b>`}${count}
 <div class="lesson">${lesson}</div>${risk}
 <div class="handoff">${coverArt(featured)}<div><b>${loud ? (match.turn < 2 ? "Pick your team’s guesser." : "Switch guessers.") : "Keep the word hidden."}</b> Hold the phone against your forehead with the screen facing your friends. Ask one of them to tap the button below.</div></div>
 ${button("begin", loud ? "Start 45 seconds" : "Show the secret card")}
 <p class="hint">${loud ? "One teammate taps. All teammates except the guesser can give clues. Rivals check the rule. Most points after three rounds wins." : "Pass clockwise. Aim for " + match.turns + " points together."}</p>
 </section>`;
}

function secondsLeft(): number {
  return Math.max(0, Math.ceil((match.endAt - Date.now()) / 1000));
}
function wordSize(word: string): string {
  const length = Math.max(...word.split(" ").map((w) => w.length));
  return length > 12
    ? "extraLong"
    : length > 9
      ? "long"
      : length > 7
        ? "medium"
        : "";
}
function wordFace(word: string): string {
  return `<div class="word"><h1 class="${wordSize(word)}${word.length > 14 ? " phrase" : ""}">${word}</h1></div>`;
}
function hintList(
  card: WordCard,
  instruction = "Read one aloud. Still stuck? Try the other.",
): string {
  return `<div class="spokenHints"><b>${instruction}</b><ol>${card.hints.map((hint) => `<li>${hint}</li>`).join("")}</ol></div>`;
}
function binClues(
  current: WordCard,
  used: number,
  game: ForeheadMatch,
): string {
  const last = used === 8;
  const undo =
    used && (!game.rescued || used > 4) ? button("undo", "Undo", "undo") : "";
  const trail = game.answers.map((y) => (y ? "Yes" : "No")).join(" · ");
  const reminder = last
    ? "One final guess."
    : used
      ? "Wrong guess? Tap No. Right? Tap Got it!"
      : "Read only the topic aloud. Say and tap Yes or No.";
  const help = game.rescued
    ? hintList(current)
    : used >= 4
      ? button("rescue", "Show hints · Solve for 1 instead of 2", "aid")
      : !used && !game.swapped
        ? button("swap", "Unknown card? Swap once", "aid")
        : "";
  return `<div class="instructions binHints">${used ? `<span>${trail}</span>` : ""}${reminder}${undo}${help}</div>`;
}
function card(game: ForeheadMatch = match, seconds = secondsLeft()): string {
  const loud = game.mode === "loud";
  const used = game.answers.length;
  const current = game.current!;
  const last = used === 8;
  const count = loud
    ? `<span>${teamNames[turnTeam(game)]} · ${game.cards.length + 1}/5 ${game.risk ? "· Dare" : ""}</span><strong id="clock">${seconds}s</strong>`
    : `<span>Say “${current.topic}”</span><strong>${last ? "Final guess" : used === 7 ? "1 question left" : 8 - used + " questions left"}</strong>`;
  const rule = loud
    ? `<div class="instructions">${clueFor(game).rule}${current.pack === celebrityPack ? `<span class="betMeter">Free clue · Say “${current.topic}”. Nicknames count.</span>` : ""}${game.risk ? `<span class="betMeter">Dare · ${game.cards.filter((c) => c.correct).length} right · 4 earns +2</span>` : ""}</div>`
    : binClues(current, used, game);
  const controls =
    loud || last
      ? ""
      : `<div class="choices">${button("answer-yes", "Yes", "tile")}${button("answer-no", "No", "tile")}</div>`;
  return `<div class="face ${loud ? "pink" : "aqua"}">
 <div class="status">${count}</div>
 ${wordFace(current.word)}
 ${rule}
 <div>${controls}<div class="choices">${button("miss", loud ? "Pass" : last ? "Missed it" : "Give up", "tile")}${button("got", "Got it! +" + (loud || game.rescued ? 1 : 2), "tile hit")}</div></div>
 </div>`;
}

function recap(): string {
  const loud = match.mode === "loud";
  const [a, b] = match.scores;
  const final = match.turn === match.turns - 1;
  const hits = match.cards.filter((c) => c.correct).length;
  const earned = resultPoints(match);
  const headline = final
    ? loud
      ? a === b
        ? "A glorious tie!"
        : teamNames[a > b ? 0 : 1] + " win!"
      : a >= match.turns
        ? "Target smashed!"
        : "So close!"
    : loud
      ? hits === 5
        ? "Five for five!"
        : hits + " out of 5"
      : hits
        ? "Mystery solved!"
        : "Identity crisis.";
  const review = reviewCards(match);
  const dare = !match.risk
    ? ""
    : hits >= 4
      ? " · Dare won +2"
      : hits
        ? " · Dare missed −1"
        : " · Dare missed · minimum 0";
  const outcome = loud
    ? `${teamNames[turnTeam(match)]} · ${hits} right${dare}`
    : `Player ${match.turn + 1} · ${match.rescued ? "Used hints" : "No hints"} · ${match.answers.length}/8 questions`;
  const scores = loud
    ? `<span>The Rats <b>${a}</b></span><span>The Pigeons <b>${b}</b></span>`
    : `<span>Group <b>${a} ${a === 1 ? "pt" : "pts"}</b></span><span>Target <b>${match.turns}</b></span>`;
  return `<small>${games[featured].name} · ${final ? "Final score" : "Turn " + (match.turn + 1) + " of " + match.turns}</small>
 <h1>${headline}</h1><div class="standings">${scores}</div>
 <p class="recapLine">${outcome} <b>+${earned} this turn</b></p>
 <div class="review">${review}</div><p class="hint">Tap a card to correct its score.</p>
 ${final ? button("ready", loud ? "Rematch · New clue rules" : "Rematch · Fresh cards") + button("shelf", "Back to shelf", "link") : button("handoff", "Pass to " + (loud ? teamNames[1 - turnTeam(match)] : "Player " + (match.turn + 2)) + " " + icon("right"))}`;
}

function dareOption(game: ForeheadMatch): string {
  return game.mode === "loud"
    ? game.usedRisk[turnTeam(game)]
      ? '<p class="hint">Dare already used this game.</p>'
      : `<div class="darePick">${button("risk", game.risk ? "Dare on · Undo" : "Take the dare", "tile", `aria-pressed="${game.risk}"`)}<span>Optional · Once per team. Get 4 or 5 right for +2 bonus. Fewer? Lose 1 from this turn, minimum 0.</span></div>`
    : "";
}

function reviewCards(game: ForeheadMatch): string {
  const loud = game.mode === "loud";
  const earned = resultPoints(game);
  return game.cards
    .map(({ word, correct, miss }, i) =>
      button(
        "correct-" + i,
        `<span>${word}</span><b>${correct ? "✓ +" + (loud ? 1 : earned) : miss + " · 0"}</b>`,
        "adjust",
        `aria-label="Change score for ${word}" aria-pressed="${correct}"`,
      ),
    )
    .join("");
}
