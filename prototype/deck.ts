// Both games draw from a single, device-local library. Its source is embedded
// by the packager so even the downloadable file needs no network connection.
type WordCard = {
  word: string;
  hints: readonly [string, string];
  topic: string;
  pack: string;
  id: string;
  family: string[];
};
function parseWords(source: string): WordCard[] {
  let pack = "",
    topic = "";
  const cards: WordCard[] = [];
  const ids = new Set<string>();
  for (const line of source.trim().split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (line.startsWith("# ")) {
      pack = line.slice(2);
      topic = "";
      continue;
    }
    if (line.startsWith("## ")) {
      topic = line.slice(3);
      continue;
    }
    const fields = line.split("|").map((value) => value.trim());
    const [word, first, second] = fields;
    const id = word
      .toLowerCase()
      .normalize("NFD")
      .replace(/[^a-z0-9]/g, "");
    if (
      fields.length !== 3 ||
      !id ||
      ids.has(id) ||
      !pack ||
      !topic ||
      !first ||
      !second ||
      first === second ||
      /[<>]/.test(pack + topic + line)
    )
      throw Error("Invalid card: " + word);
    const family = word
      .toLowerCase()
      .split(/[ -]/)
      .filter((token) => token.length >= 4)
      .map((token) => token.replace(/s$/, ""));
    ids.add(id);
    cards.push({ word, topic, pack, id, family, hints: [first, second] });
  }
  return cards;
}
const deck = parseWords(wordSource);
const celebrityPack = "Celebrities";
const defaultPack = "Party mix";
const allPacks = "Everything";
const themes = [
  defaultPack,
  "Objects",
  celebrityPack,
  ...new Set(
    deck
      .map((c) => c.pack)
      .filter((p) => p !== "Objects" && p !== celebrityPack),
  ),
  allPacks,
];
function inTheme(card: WordCard, theme: string): boolean {
  if (theme === allPacks) return true;
  if (theme === defaultPack) return card.pack !== celebrityPack;
  return card.pack === theme;
}
const wordKey = "bcg.words.1";
const byWordId = new Map(deck.map((c) => [c.id, c]));
type DrawHistory = { seen: Set<string>; recent: string[] };
function readDraws(): DrawHistory {
  const validIds = (ids: unknown): string[] =>
    Array.isArray(ids) ? ids.filter((id) => byWordId.has(id)) : [];
  try {
    const stored = JSON.parse(localStorage.getItem(wordKey) ?? "{}");
    return {
      seen: new Set(validIds(stored.seen)),
      recent: validIds(stored.recent).slice(-30),
    };
  } catch {
    // Corrupt history or local files with storage disabled.
    return { seen: new Set(), recent: [] };
  }
}
const { seen: seenWords, recent: recentWords } = readDraws();
function chooseWord(
  pool: readonly WordCard[],
  seen: Set<string>,
  last: string[],
  random: () => number = Math.random,
): WordCard {
  if (!pool.length) throw Error("Empty category");

  const recent = new Set(
    pool.length > 1 ? last.slice(-Math.min(30, pool.length - 1)) : [],
  );
  const families = new Set(
    last.slice(-8).flatMap((id) => byWordId.get(id)?.family ?? []),
  );
  let available = pool.filter((c) => !seen.has(c.id));
  if (!available.length) {
    for (const c of pool) seen.delete(c.id);
    available = [...pool];
  }
  const fresh = available.filter((c) => !recent.has(c.id));
  const varied = fresh.filter(
    (c) => !c.family.some((key) => families.has(key)),
  );
  const candidates = varied.length ? varied : fresh.length ? fresh : available;
  const next = candidates[Math.floor(random() * candidates.length)];
  seen.add(next.id);
  last.push(next.id);
  if (last.length > 30) last.shift();
  return next;
}
function drawWord(theme: string): WordCard {
  const next = chooseWord(
    deck.filter((c) => inTheme(c, theme)),
    seenWords,
    recentWords,
  );
  try {
    localStorage.setItem(
      wordKey,
      JSON.stringify({ seen: [...seenWords], recent: recentWords }),
    );
  } catch {
    /* Keep history in memory. */
  }
  return next;
}
