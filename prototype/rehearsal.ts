// The hidden card is drawn from a separate, small set with hand-checked answers.
// All eight questions can be answered for every animal without any network calls.
const mysteryAnimals = [
  "zebra",
  "tiger",
  "panda",
  "lion",
  "giraffe",
  "elephant",
  "hippo",
  "kangaroo",
];
const mysteryQuestions: [string, string[]][] = [
  ["Am I a big cat?", ["tiger", "lion"]],
  ["Do I have stripes?", ["tiger", "zebra"]],
  ["Do I have a trunk?", ["elephant"]],
  ["Do I have a very long neck?", ["giraffe"]],
  ["Do I carry my baby in a pouch?", ["kangaroo"]],
  ["Do I eat mostly bamboo?", ["panda"]],
  ["Am I known for living in rivers?", ["hippo"]],
  ["Am I black and white?", ["zebra", "panda"]],
];
type Mystery = {
  game: ForeheadMatch;
  asked: number[];
  misses: string[];
  message: string;
  choosing: boolean;
};
function newMystery(previous?: string): Mystery {
  const choices = mysteryAnimals.filter((id) => id !== previous);
  const id = choices[Math.floor(Math.random() * choices.length)];
  const game = newMatch("bin", 2);
  game.current = byWordId.get(id)!;
  return { game, asked: [], misses: [], message: "", choosing: false };
}
function possibleAnimals(m: Mystery): string[] {
  const answer = m.game.current!.id;
  return mysteryAnimals.filter(
    (id) =>
      !m.misses.includes(id) &&
      m.asked.every((i) => {
        const animals = mysteryQuestions[i][1];
        return animals.includes(id) === animals.includes(answer);
      }),
  );
}
function askMystery(m: Mystery, action: string): void {
  const g = m.game;
  if (!g.current) return;
  const used = g.answers.length;
  const [key, value] = action.split("-");
  if (key === "guessMenu") {
    m.choosing = !m.choosing;
    return;
  }
  if (key === "help") {
    takeRescue(g);
    return;
  }
  if (key === "ask" && used < 8) {
    const index = Number(value);
    if (m.asked.includes(index)) return;
    const [question, animals] = mysteryQuestions[index];
    const yes = animals.includes(g.current.id);
    m.asked.push(index);
    g.answers.push(yes);
    m.message = question + " " + (yes ? "Yes." : "No.");
  }
  if (
    key === "guess" &&
    mysteryAnimals.includes(value) &&
    !m.misses.includes(value)
  ) {
    const correct = g.current.id === value;
    if (correct || used === 8) {
      finishCard(g, correct, 0);
      m.message = correct ? "You got it!" : "That was your last guess.";
    } else {
      m.misses.push(value);
      g.answers.push(false);
      m.message =
        "No. " +
        byWordId.get(value)!.word +
        " was a wrong guess. That used one question.";
      m.choosing = false;
    }
  }
}
function mysteryLesson(): GuideScreen {
  const m = rehearsal.mystery,
    g = m.game;
  const left = 8 - g.answers.length;
  const answer = g.current;
  const choices = answer ? possibleAnimals(m) : [];
  return {
    role: "Your turn to guess",
    resetLabel: "New animal",
    cue: answer
      ? left
        ? "Choose a question or make a guess."
        : "One final guess. Make it count."
      : "Now swap roles with a friend and try the real game.",
    draw() {
      if (!answer)
        return (
          speech(
            g.cards[0].correct ? "yes" : "no",
            "Your friend",
            m.message + " The answer was " + g.cards[0].word + ".",
          ) +
          scene(
            "You earned " +
              resultPoints(g) +
              (resultPoints(g) === 1 ? " point" : " points"),
            g.rescued
              ? "You asked for help, so a correct answer earns 1."
              : "Without hints a correct answer earns 2.",
          )
        );
      const guessing = m.choosing || !left;
      const clue = m.message
        ? speech(g.answers.at(-1) ? "yes" : "no", "Your friend", m.message)
        : speech(
            "guess",
            "What you know",
            "Your friend can see the answer. All you know is the topic. It’s a wild mammal.",
          );
      const options = guessing
        ? mysteryAnimals
            .map((id) =>
              button(
                "guess-" + id,
                byWordId.get(id)!.word,
                "comicPick",
                m.misses.includes(id) ? "disabled" : "",
              ),
            )
            .join("")
        : mysteryQuestions
            .map(([question], i) =>
              m.asked.includes(i)
                ? ""
                : button("ask-" + i, question, "comicPick"),
            )
            .join("");
      return `${clue}<div class="questionMeter">${left ? left + " question" + (left === 1 ? "" : "s") + " left" : "Last guess"} · ${choices.length} still possible</div>
  <div class="possibles">${choices.map((id) => byWordId.get(id)!.word).join(" · ")}</div>
  ${g.rescued ? hintList(answer, "Here are your friend’s hints.") : left <= 4 ? button("help", "Hints · Play for 1 instead of 2", "aid") : ""}
  ${left ? button("guessMenu", guessing ? "Ask another question" : "Make a guess", "primary") : ""}
  <div class="questionList">${options}</div>`;
    },
    tap(action) {
      askMystery(m, action);
    },
    reset() {
      rehearsal.mystery = newMystery(
        answer?.id ?? g.cards[0]?.word.toLowerCase(),
      );
    },
  };
}

// Optional short practice only. Time never advances in the real match.
type Sprint = {
  game: ForeheadMatch;
  remaining: number;
  started: boolean;
  words: string[];
};
function newSprint(): Sprint {
  const pool = [
    "pizza",
    "toothbrush",
    "bicycle",
    "popcorn",
    "sunglasses",
    "hammer",
    "pencil",
    "umbrella",
    "tent",
    "pillow",
    "shark",
    "banana",
    "skateboard",
    "fridge",
    "carrot",
  ];
  const words = Array.from(
    { length: 5 },
    () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
  );
  return { game: newMatch("loud", 4), remaining: 20000, started: false, words };
}
function sprintTap(s: Sprint, action: string, now: number): void {
  const g = s.game;
  if (action === "start" && !g.current && !s.started) {
    s.started = true;
    g.current = byWordId.get(s.words[0])!;
    g.endAt = now + s.remaining;
    return;
  }
  if (action.startsWith("correct-") && !g.current) {
    adjustCard(g, Number(action.split("-")[1]));
    return;
  }
  if (!g.current) return;
  if (!g.endAt) {
    if (action === "resume") g.endAt = now + s.remaining;
    return;
  }
  const expired = now >= g.endAt;
  if (action === "pause" && !expired) {
    s.remaining = g.endAt - now;
    g.endAt = 0;
    return;
  }
  if (expired || action === "miss" || action === "got") {
    const done = finishCard(g, action === "got", now, () =>
      byWordId.get(s.words[g.cards.length])!,
    );
    if (done) {
      s.remaining = 0;
      g.endAt = 0;
    }
  }
}
function sprintLesson(): GuideScreen {
  const s = rehearsal.sprint,
    g = s.game;
  return {
    role: "Optional · 20 seconds",
    resetLabel: "Restart",
    cue: !s.started
      ? "Choose a guesser. Have them hold the phone facing you before you start."
      : !g.current
        ? "Tap a card to fix a mistake. Your practice points stay here."
        : g.endAt
          ? "Describe it. Don’t say any part of the word."
          : "Paused. Keep the screen facing away from the guesser.",
    draw() {
      if (!s.started)
        return passScene() + button("start", "Start 20 seconds", "primary");
      if (!g.current)
        return (
          scene(
            "You earned " + resultPoints(g) + " of 5",
            g.cards.at(-1)?.miss === "Time up"
              ? "Time’s up. Check the last card if you beat the buzzer."
              : "You reached the last card.",
          ) + `<div class="review">${reviewCards(g)}</div>`
        );
      if (!g.endAt) return button("resume", "Resume practice", "primary");
      const left = Math.max(0, Math.ceil((g.endAt - Date.now()) / 1000));
      return (
        card(g, left).replace('id="clock"', "data-sprint") +
        button("pause", "Pause", "comicPick")
      );
    },
    tap(action) {
      sprintTap(s, action, Date.now());
    },
    reset() {
      rehearsal.sprint = newSprint();
    },
  };
}
function updateSprint(): void {
  if (!tour || !rehearsal.sprint.game.endAt) return;
  const clock = tour.querySelector<HTMLElement>("[data-sprint]");
  if (!clock) return;
  const remaining = Math.ceil(
    (rehearsal.sprint.game.endAt - Date.now()) / 1000,
  );
  if (remaining <= 0 || document.hidden) {
    sprintTap(rehearsal.sprint, "pause", Date.now());
    refreshPractice();
    if (remaining <= 0) comicTone("miss");
  } else if (clock.textContent !== remaining + "s")
    clock.textContent = remaining + "s";
}

let soundEnabled = false;
let comicAudio: AudioContext | undefined;
function comicTone(action: string): void {
  if (!soundEnabled || !window.AudioContext) return;
  try {
    const ctx = (comicAudio ??= new AudioContext());
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    const notes =
      action === "miss"
        ? [294, 196]
        : action === "commit" || action === "got" || action === "dc-drop"
          ? [523, 659, 784]
          : action.startsWith("buy-")
            ? [330, 494, 659]
            : [570];
    notes.forEach((note, i) => {
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      const at = ctx.currentTime + i * 0.065;
      tone.type = "triangle";
      tone.frequency.value = note;
      gain.gain.setValueAtTime(0.001, at);
      gain.gain.exponentialRampToValueAtTime(0.065, at + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.17);
      tone.connect(gain);
      gain.connect(ctx.destination);
      tone.start(at);
      tone.stop(at + 0.18);
    });
  } catch {
    soundEnabled = false;
  }
}
function soundButton(): string {
  return window.AudioContext
    ? button(
        "guide-sound",
        soundEnabled ? "Sound on" : "Sound off",
        "comicAudio",
        `aria-pressed="${soundEnabled}"`,
      )
    : "";
}

// Keep the text visible even if the device has no offline English voice.
let activePitch: SpeechSynthesisUtterance | undefined;
function localVoice(): SpeechSynthesisVoice | undefined {
  if (!window.SpeechSynthesisUtterance) return undefined;
  return window.speechSynthesis
    ?.getVoices()
    .find((v) => v.localService && /^en(-|$)/i.test(v.lang));
}
function stopPitch(): void {
  if (!activePitch) return;
  activePitch = undefined;
  window.speechSynthesis.cancel();
}
function readPitch(line: string): void {
  const voice = localVoice();
  if (!voice || !window.SpeechSynthesisUtterance) return;
  stopPitch();
  const utterance = new SpeechSynthesisUtterance(line);
  activePitch = utterance;
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.onend = utterance.onerror = () => {
    if (activePitch === utterance) activePitch = undefined;
  };
  window.speechSynthesis.speak(utterance);
}
