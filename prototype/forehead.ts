// A shared deck across both games. Draw only when a card actually becomes visible.
const packs: string[][] = [
  [
    "Pigeon",
    "Octopus",
    "Sloth",
    "Tyrannosaurus",
    "Flamingo",
    "Giraffe",
    "Skunk",
    "Chameleon",
    "Penguin",
    "Bat",
    "Goat",
    "Kangaroo",
    "Parrot",
    "Shark",
    "Ostrich",
    "Panda",
    "Crocodile",
    "Dolphin",
    "Jellyfish",
    "Peacock",
    "Poodle",
    "Mosquito",
    "Raccoon",
    "Hedgehog",
    "Lobster",
    "Donkey",
    "Gorilla",
    "Squirrel",
    "Snail",
    "Seagull",
    "Walrus",
    "Beaver",
    "Meerkat",
    "Cobra",
    "Rhino",
    "Goldfish",
    "Chicken",
    "Porcupine",
    "Hamster",
    "Llama",
  ],
  [
    "Toilet brush",
    "Disco ball",
    "Chainsaw",
    "Rubber duck",
    "Hairdryer",
    "Selfie stick",
    "Umbrella",
    "Toaster",
    "Traffic cone",
    "Trampoline",
    "Banana peel",
    "Doorbell",
    "Shopping trolley",
    "Water pistol",
    "Alarm clock",
    "Air fryer",
    "Diving board",
    "Washing machine",
    "Bagpipes",
    "Stapler",
    "Wheelbarrow",
    "Sleeping bag",
    "Fire alarm",
    "Sword",
    "Magic wand",
    "Golf club",
    "Toilet paper",
    "Roller skates",
    "Saxophone",
    "Smoke machine",
    "Yo-yo",
    "Hammock",
    "Wig",
    "Pogo stick",
    "Vacuum cleaner",
    "Lipstick",
    "Drum kit",
    "Bouncy castle",
    "Flippers",
    "Hula hoop",
  ],
  [
    "Lifeguard",
    "Bouncer",
    "Pirate",
    "Astronaut",
    "Vampire",
    "Bride",
    "Pickpocket",
    "Magician",
    "Detective",
    "Opera singer",
    "Taxi driver",
    "Mermaid",
    "Bodybuilder",
    "Mime",
    "Cowboy",
    "Zombie",
    "Ballet dancer",
    "Spy",
    "Hairdresser",
    "Referee",
    "DJ",
    "Cheerleader",
    "Dentist",
    "Wizard",
    "Surfer",
    "Clown",
    "Knight",
    "Beekeeper",
    "Werewolf",
    "Supermodel",
    "Chef",
    "Ghost",
    "Firefighter",
    "Robot",
    "Rock star",
    "Mummy",
    "Sumo wrestler",
    "Alien",
    "Superhero",
    "Drummer",
  ],
  [
    "Hot dog",
    "Spaghetti",
    "Pancake",
    "Birthday cake",
    "Pickle",
    "Popcorn",
    "Cotton candy",
    "Pineapple",
    "Coconut",
    "Onion",
    "Burrito",
    "Chilli pepper",
    "Meatball",
    "Milkshake",
    "Jelly bean",
    "Doughnut",
    "Watermelon",
    "Chopsticks",
    "Croissant",
    "Fortune cookie",
    "Sushi",
    "Fried egg",
    "Garlic",
    "Mustard",
    "Bubble gum",
    "Avocado",
    "Baked beans",
    "Marshmallow",
    "Chicken nugget",
    "Sausage",
    "Ice cream",
    "Sweetcorn",
    "Whipped cream",
    "Chocolate fountain",
    "Cheeseburger",
    "Fish fingers",
    "Pretzel",
    "Mushroom",
    "Peanut butter",
    "Waffle",
  ],
];

function shuffled<T>(source: readonly T[]): T[] {
  const result = [...source];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function dealPack(): string[] {
  const groups = packs.map(shuffled);
  const deck: string[] = [];
  while (groups.some((group) => group.length)) {
    for (const group of shuffled(groups)) {
      const word = group.pop();
      if (word) deck.push(word);
    }
  }
  return deck;
}

let deck = dealPack();
let lastWord = "";
function dealWord(): string {
  if (!deck.length) {
    deck = dealPack();
    if (deck.at(-1) === lastWord) deck.unshift(deck.pop()!);
  }
  lastWord = deck.pop()!;
  return lastWord;
}

const teamNames = ["The Rats", "The Pigeons"];
type ClueRound = { title: string; rule: string; example: string };
const clueRounds: ClueRound[] = [
  {
    title: "Talk your way out",
    rule: "Describe it. Don’t say any part of the answer.",
    example: "For a kettle, try “It screams when the water boils.”",
  },
  {
    title: "Make a scene",
    rule: "Act it out. Sound effects allowed. No words.",
    example: "For a kettle, stick out a spout and whistle.",
  },
  {
    title: "One word at a time",
    rule: "Say one clue word, then wait for a guess. No part of the answer.",
    example: "For a kettle, try “boil”. Wait for a guess, then try “tea”.",
  },
  {
    title: "One-star review",
    rule: "Complain about it. Don’t say any part of the answer.",
    example: "For a kettle, try “Wakes up the whole house for one cup of tea.”",
  },
  {
    title: "Silent disaster",
    rule: "Mime something going wrong with it. No sounds.",
    example: "For a kettle, pour imaginary tea all over your trousers.",
  },
  {
    title: "Questions only",
    rule: "Give clues as questions. No part of the answer.",
    example: "For a kettle, try “What whistles when it boils?”",
  },
];
// Each team plays the same three rules. Alternate each pair of related modes on replay.
function clueFor(game: ForeheadMatch): ClueRound {
  return clueRounds[game.clueOffset + Math.floor(game.turn / 2)];
}
type ForeheadMode = "loud" | "bin";
type CardResult = { word: string; correct: boolean };
type ForeheadMatch = {
  mode: ForeheadMode;
  clueOffset: number;
  turns: number;
  turn: number;
  word: string;
  answers: boolean[];
  cards: CardResult[];
  scores: number[];
  endAt: number;
};
function newMatch(
  mode: ForeheadMode,
  count: number,
  remix = false,
): ForeheadMatch {
  return {
    mode,
    clueOffset: remix ? 3 : 0,
    turns: mode === "loud" ? 6 : count,
    turn: 0,
    word: "",
    answers: [],
    cards: [],
    scores: [0, 0],
    endAt: 0,
  };
}
function beginTurn(match: ForeheadMatch, now: number): void {
  match.cards = [];
  match.answers = [];
  match.word = dealWord();
  match.endAt = match.mode === "loud" ? now + 45000 : 0;
}
function finishCard(
  match: ForeheadMatch,
  correct: boolean,
  now: number,
): boolean {
  const team = match.mode === "loud" ? match.turn % 2 : 0;
  if (match.endAt && now >= match.endAt) correct = false;
  match.cards.push({ word: match.word, correct });
  if (correct) match.scores[team]++;
  const done =
    match.mode === "bin" || match.cards.length === 5 || now >= match.endAt;
  match.word = done ? "" : dealWord();
  return done;
}
