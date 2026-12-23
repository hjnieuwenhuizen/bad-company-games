// Each command is an atomic multi-location update. Rules check all linked paths.
import type { Move } from "./heist.ts";
export type Route = Move;
export type Draws = Record<number, number>;
export const dealTurns = Array.from({ length: 50 }, (_, i) => i + 1).filter(
  (t) => t % 5 === 0 || t % 5 >= 3,
);
export type Seats = Record<string, string>;
export type Votes = Record<string, Route>;
export type Broadcast = { at: number; alternate: boolean; lawyer: boolean };
export type Scoop = { at: number; card: number; bet: boolean };
export type Conference = {
  mic?: number;
  air?: Broadcast;
  leaks?: Record<string, Scoop>;
};
export type Catalogue = { stock: number; uncalled?: boolean };
export type Award = { card: number; at: number };
export type Table = {
  awards?: Record<number, Award>;
  stock?: number;
  issue?: number;
  press?: Record<number, Conference>;
  bets?: Record<string, number>;
  created: number;
  edition?: number;
  size: number;
  players: Seats;
  seats: Seats;
  ready?: Record<string, boolean>;
  turn?: number;
  starts?: Record<number, number>;
  ends?: Record<number, number>;
  locks?: Record<string, number>;
};
export type Command = Record<string, unknown>;
const now = { ".sv": "timestamp" };
// Deal each seat a distinct lane. Store the hand with the seat so reloads
// cannot reroll it. Four options per match cover one A and one B pitch.
export function clauseHand(seat: number): Draws {
  const ids = Array.from({ length: 60 }, (_, i) => 8 * i + seat);
  const entropy = crypto.getRandomValues(new Uint32Array(ids.length));
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor((entropy[i] * (i + 1)) / 4294967296);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return Object.fromEntries(ids.slice(0, 40).map((id, i) => [i + 1, id]));
}
export function admission(
  code: string,
  uid: string,
  name: string,
  seat: number,
  issue?: number | Catalogue,
): Command {
  const path = "rooms/" + code + "/table/";
  const numbers = crypto.getRandomValues(new Uint32Array(dealTurns.length));
  return {
    ["rooms/" + code + "/deals/" + uid]:
      typeof issue === "object" && !issue.uncalled
        ? clauseHand(seat)
        : issue !== undefined
          ? { 3: numbers[0] }
          : Object.fromEntries(dealTurns.map((t, i) => [t, numbers[i]])),
    ["admissions/" + uid]: { at: now, code },
    ...(seat === 1
      ? {
          [path + "created"]: now,
          [path + "edition"]:
            typeof issue === "object"
              ? issue.uncalled
                ? 8
                : 7
              : issue === undefined
                ? 5
                : 6,
          ...(typeof issue === "object"
            ? { [path + "stock"]: issue.stock }
            : issue === undefined
              ? {}
              : { [path + "issue"]: issue }),
        }
      : {}),
    [path + "ready/" + uid]: false,
    [path + "size"]: seat,
    [path + "seats/" + seat]: uid,
    [path + "players/" + uid]: name,
  };
}
export function begin(turn: number): Command {
  return { "table/turn": turn, ["table/starts/" + turn]: now };
}
export function ballot(turn: number, uid: string, route: Route): Command {
  return { ["picks/" + turn + "/" + uid]: route, ["table/locks/" + uid]: turn };
}
export function broadcast(
  turn: number,
  alternate: boolean,
  lawyer: boolean,
): Command {
  return { ["table/press/" + turn + "/air"]: { at: now, alternate, lawyer } };
}
export function publish(
  turn: number,
  uid: string,
  card: number,
  bet: boolean,
): Command {
  return {
    ["table/press/" + turn + "/mic"]: now,
    ["table/press/" + turn + "/leaks/" + uid]: { at: now, card, bet },
    ...(bet ? { ["table/bets/" + uid]: turn } : {}),
  };
}
export function verdict(turn: number, uid: string, seat: number): Command {
  return { ["picks/" + turn + "/" + uid]: seat, ["table/locks/" + uid]: turn };
}
export function submitLine(turn: number, uid: string, card: number): Command {
  return {
    ...verdict(turn, uid, card),
    ...(card ? { ["entries/" + turn + "/" + card]: true } : {}),
  };
}
export function awardLine(turn: number, card: number): Command {
  return { ["table/awards/" + turn]: { at: now, card } };
}
export function reveal(turn: number): Command {
  return { ["table/ends/" + turn]: now };
}
export const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function randomCode(): string {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (n) => alphabet[n % 32],
  ).join("");
}
export function seats(table: Table): string[] {
  return Array.from({ length: table.size }, (_, i) => table.seats[i + 1]);
}
