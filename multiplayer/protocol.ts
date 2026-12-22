// Each command is an atomic multi-location update. Rules check all linked paths.
import type { Move } from "./heist.ts";
export type Route = Move;
export type Draws = Record<number, number>;
export const dealTurns = Array.from({ length: 50 }, (_, i) => i + 1).filter(
  (t) => t % 5 === 0 || t % 5 >= 3,
);
export type Seats = Record<string, string>;
export type Votes = Record<string, Route>;
export type Table = {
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
export function admission(
  code: string,
  uid: string,
  name: string,
  seat: number,
): Command {
  const path = "rooms/" + code + "/table/";
  const numbers = crypto.getRandomValues(new Uint32Array(dealTurns.length));
  return {
    ["rooms/" + code + "/deals/" + uid]: Object.fromEntries(
      dealTurns.map((t, i) => [t, numbers[i]]),
    ),
    ["admissions/" + uid]: { at: now, code },
    ...(seat === 1 ? { [path + "created"]: now, [path + "edition"]: 5 } : {}),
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
