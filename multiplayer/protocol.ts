// Each command is an atomic multi-location update. Rules check all linked paths.
export type Route = 1 | 2 | 3 | 4;
export type Seats = Record<string, string>;
export type Votes = Record<string, Route>;
export type Table = {
  created: number;
  size: number;
  players: Seats;
  seats: Seats;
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
  return {
    ["admissions/" + uid]: { at: now, code },
    ...(seat === 1 ? { [path + "created"]: now } : {}),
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
