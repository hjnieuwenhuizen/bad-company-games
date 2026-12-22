// Tutorials are local. A sample answer never touches the deck, the clock or a room.
type LessonAnswer =
  | ""
  | "van"
  | "bike"
  | "mower"
  | "blender"
  | "open"
  | "alive"
  | "sock"
  | "dragon";
let example: LessonAnswer = "";

function instructions(game: number): string {
  const live = stage === "room";
  const steps =
    game === 0
      ? [
          "Rob a casino together. Agree on a ride out loud. You can lie.",
          live
            ? "Lock a secret ride within 60 seconds. Everyone reveals together. Miss the timer and score zero."
            : "Choose secretly, then reveal together. Fill a ride exactly or everyone on it gets zero.",
          live
            ? "Fill a ride exactly or score zero. Walking always pays. Most points after five rounds wins."
            : "Walking always pays. Most points after five rounds wins.",
        ]
      : game === 7
        ? [
            "Make two teams. Hold the phone to your forehead so only your team sees the card.",
            "Teammates give clues. A friend taps Got it for +1 or Pass for zero. Five cards, 45 seconds.",
            "Swap teams, then switch clue rules. Most points after three rounds wins.",
          ]
        : [
            "Phone to forehead, screen facing friends. They tap to reveal your secret card.",
            "Ask up to eight yes/no questions. Friends answer and tap. A wrong guess uses a question.",
            "One final guess, then pass clockwise. Each correct guess earns the group a point.",
          ];
  return `<ol class="steps">${steps.map((text) => `<li>${text}</li>`).join("")}</ol>`;
}

function sampleTurn(game: number): string {
  const pick = (answer: LessonAnswer, label: string): string =>
    button("demo-" + answer, label, "tile");
  const choices = (a: string, b: string): string =>
    `<div class="choices">${a}${b}</div>`;
  const feedback = (title: string, text: string): string =>
    `<strong>${title}</strong>${text}${button("again", "Try again", "undo")}`;
  if (game === 0) {
    // The same capacity and payout calculation as a real escape.
    if (example === "van" || example === "bike") {
      const van = example === "van";
      const [points] = score(1, [van ? 3 : 1, 3, 3, 1]);
      return feedback(
        van
          ? "Perfect fit! +" + points + " each"
          : "Four arrests. " + points + " points.",
        van
          ? "Three in a three-seat van. You all score. Eli gets 5 on the bike."
          : "Eli meant it. Two people on a one-seat bike and two in a three-seat van. Everyone gets zero.",
      );
    }
    return `Ari and Bo saved you the last seat in a van for three. Eli claims the only bike. Do you trust him?${choices(pick("van", icon(3) + " Van +4"), pick("bike", icon(1) + " Bike +5"))}`;
  }
  if (game === 7) {
    if (example === "mower" || example === "blender")
      return feedback(
        example === "mower" ? "Got it! +1" : "That’s one violent smoothie.",
        "It’s a lawn mower. Your teammate described it without saying either word. Next round, the clue rule changes.",
      );
    return `Your teammate says “It gives the garden a haircut.” Guess the card.${choices(pick("mower", "Lawn mower"), pick("blender", "Blender"))}`;
  }
  if (example === "sock" || example === "dragon")
    return feedback(
      example === "sock" ? "Got it! +1" : "A dragon on your foot?",
      "You’re a sock. Your friends tap Got it if you guess correctly, then pass the phone.",
    );
  if (example === "alive")
    return `“Am I alive?” No. “Do I go on a foot?” Yes. What are you?${choices(pick("sock", "Sock"), pick("dragon", "Dragon"))}`;
  return `${example === "open" ? "They can only say yes or no. Try a narrower question." : "You can’t see your card. What do you ask first?"}${choices(pick("alive", "Am I alive?"), pick("open", "What colour?"))}`;
}

function tutorial(game: number): string {
  return `<section class="guide g${game}" aria-label="How to play">
    <h2>How to play</h2>${instructions(game)}
    ${game === 0 && stage !== "lobby" ? '<p class="teaser">Full heist · Secret jobs, betrayals and a stolen diamond. Learn one round at a time.</p>' : ""}
    <div class="sample"><small>Practice · No points</small><div class="answer" aria-live="polite">${sampleTurn(game)}</div></div>
  </section>`;
}

function rulesHelp(): string {
  const full = stage === "drill" || (stage === "room" && table?.edition === 4);
  return `<details class="help"><summary>How to play</summary>${instructions(0)}
    <p>Check the seats each round. “Exactly 2” means both riders score the listed points. One or three riders get zero.</p>
    ${
      full
        ? `<ul class="gloss">
      <li><b>Secret agenda</b> · Finish your private task for +5 at the end. Never show your phone.</li>
      <li><b>Motorbike</b> · Escape on it once and the cops flag your plates. Future bike rides pay 1, or 2 in the finale.</li>
      <li><b>Double Cross</b> · From round 2, pick the van or sidecar and arm it before locking. Spend it once, even on a miss. One traitor takes the ride payout plus 3. Their partners score zero. If two or more betray, only honest passengers score.</li>
      <li><b>Police</b> · From round 3, one person sees the raided ride. They can lie. A raid cuts payouts by 2, never below zero.</li>
      <li><b>Diamond</b> · From round 4, betray its holder on the same ride to steal it. A wrong headcount or timeout passes it to a random scorer. If nobody scores it’s lost. Keep it for +5 at the finish.</li>
      <li><b>Finale</b> · Vehicles pay double. Bonuses stay fixed. Ties share the win.</li>
    </ul>`
        : ""
    }
    <p>${stage === "drill" ? "Practice has no timer. Try a choice and see what happens." : stage === "room" ? "You can change your mind until you lock. After that, your choice is final. The timer keeps running while you read." : "Show the route number with your fingers at the same time. One player records the picks clockwise."}</p>
  </details>`;
}
