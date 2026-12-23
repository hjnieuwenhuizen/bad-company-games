# Online rooms

Firebase Hosting serves the game. The online module loads for Getaway, Damage Control, The Fine Print and Uncalled For rooms on the two production origins. The local preview links to [the hosted game](https://bad-company-games.web.app/) with `#host`, `#press`, `#fine`, `#uncalled` and `#join` for setup. The downloadable HTML runs a shared-phone version of Getaway offline and links to the three other multiplayer games online.

## Version compatibility

Refresh phones before starting a new room with v0.14.0. Edition 7 selects The Fine Print. Edition 6 selects Damage Control. Edition 5 remains Getaway. Edition 8 selects Uncalled For. All four require readiness. Existing seats can finish older heists. Current clients check the lobby edition when joining by code. The illustrated examples do not submit moves.

## Uncalled For

[Uncalled For](../games/uncalled-for.md) uses 4–8 seats. Edition 8 freezes four distinct card IDs per writer and round, readable only by that writer. A submission locks the seat and records the choice and anonymous entry together. The judge can read the deduplicated entries after submissions close. Only the judge can award a submitted line during judging. An empty pile or expired verdict allows a zero award. Author identities open to the room only after the award. Rounds advance after five seconds.

Rules enforce pack membership and the stored hand. A modified client can bias its initial hand within a pack. The host controls the public starting index. Rules also reject earlier submissions within the match. Shuffle quality and the mix of tailored and wildcard options rely on trusted clients. Keep card IDs and setup order stable for active rooms.

Run `multiplayer/uncalled.spec.ts` and `prototype/uncalled-room.spec.mjs` separately under the Realtime Database emulator. The first checks permissions, a full eight-seat game and start of a rematch. The second uses the packaged UI with four simulated phones, a reconnect and a unanimous pass.

## The Fine Print

[The Fine Print](../games/fine-print.md) uses 3–8 seats and two ballots per duel. Odd turns seal a private catch or a buyer’s first preference. Even turns seal a sales prediction or purchase. Rules validate seat rotation, eligible card slots, ranges, readiness, locks, deadlines and the end of each match. Only revealed picks can be read by other seats. The public stock index determines powers and twists. The host can influence that index and a modified client can influence its own initial hand within its lane. Deal diversity is a client guarantee. This game is for friends without stakes.

Run the individual `multiplayer/fine.spec.ts` with the database emulator. For an authorised live check, `CHECK_NEW_FIREBASE_ROOM=yes node prototype/news.live.spec.mjs --fine` uses the packaged client, creates three temporary identities and an isolated room, plays a full match and closes the completed room.

## Damage Control

The shared seat, nickname, anonymous admission, ready gate and two-hour expiry apply to [Damage Control](../games/damage-control.md). This edition accepts 3–8 players. The first seat opens, then the role moves in seat order. The host can delete the lobby or a completed match. Ten matches maximum.

- A public issue number determines the two scandal options and matching twist. A modified app could see possible twists early. The private immutable deal at key 3 seeds a shuffle of 70 evidence cards per seat. Unlike a Getaway deal it remains owner-only even after a reveal.
- The speaker commits the broadcast time, choice and lawyer flag. After 35 seconds any seat may help start it. The server accepts one immutable evidence drop per reporter from that seat’s lane. The public card, timestamp, microphone time and optional once-per-match wager update together. The opening gets five seconds, then the microphone has a four-second cooldown.
- After 35 seconds plus five per seat, a 25-second vote opens. Zero skips. Other values must identify another seat that spoke or published. Individual ballots stay sealed until all seats lock or the window ends. Members can inspect ballots after reveal. The interface shows totals. The client reconstructs scores from the immutable events.
- A modified client could choose a different card within its lane, infer a future card or coordinate votes. This free-tier design assumes friends playing for fun. No free-text evidence or recording is transmitted.
- Run the targeted emulator spec with `firebase emulators:exec --only database --project demo-bad-company-games "node multiplayer/press.spec.ts"`. The optional `CHECK_NEW_FIREBASE_ROOM=yes node prototype/news.live.spec.mjs` test uses three disposable anonymous accounts and one fresh production room. It runs the packaged interface with in-memory identities, waits through three real clocks and consumes quota. Append `--lobby-only` to check two-seat admission and deletion acknowledgements without playing a match.

## Getaway private deals

Each joining client commits 30 random 32-bit values in the same atomic update as its seat. This covers turns 3, 4 and 5 of each of ten matches. Rules enforce exact keys, range, owner and immutability. A player can read their own deal. Other members can only read a specific turn's value after the corresponding reveal. The fifth value combines with the first server start time to assign the agenda. It remains private until the finale. The designated informant's turn value and current start time determine the raid. Reconnects fetch the player's deal and the necessary revealed records.

The action codes 6 and 7 mean sidecar and van betrayals. The database checks the event, the prior ballots in this match, and the free use in round four. Actions stay sealed until reveal. Apps compute scores and diamond transfers from the same history. The free-tier design assumes a friendly table. A modified client can influence its random inputs, and timing can influence draws. There is no independent dealer or protection against collusion. No stakes or prizes.

## Getaway privacy and trust

- [Anonymous Auth](https://firebase.google.com/docs/auth/web/anonymous-auth) provides a browser identity. Clearing browser data, switching browsers or using the other domain can lose the seat. Two tabs in one browser are the same player.
- A locally generated QR code contains an HTTPS link with an eight-character, 40-bit random room code in the fragment. There is no credential in the invite. Anyone with the code can take an open seat before the game begins. Use a nickname. Peers see nicknames, seat numbers, UIDs, readiness and lock status. The host can close an unwanted lobby.
- The client gets the web app configuration from [Firebase Hosting](https://firebase.google.com/docs/hosting/reserved-urls). Web app configuration is public. The database checks every operation using [Realtime Database rules](https://firebase.google.com/docs/database/security). No admin credentials or privileged API run in the browser.
- A room has a member-readable `table` and separately protected `picks/{turn}/{uid}`. No parent read or list permission. Nonmembers who already know a code can check the lobby size and their own admission. Creating or joining pairs the seat, nickname and increasing size atomically. Admissions are limited to one per identity per three seconds. The roster freezes at 4–8 people.
- Each admission atomically sets the new member’s ready flag to false. Members can change only their own boolean while the lobby is open. The first start requires all occupied seats ready. The host starts, or any member after 90 seconds with the same requirement. A missing player must rejoin on the same browser or the group can create another room. The lobby check applies only to the first launch. Rematches use the existing crew. Members submit a route and matching lock atomically. There is no overwrite or unlock. Rules permit a reveal timestamp once everyone has locked or after 60 seconds of server time. Only then may members read that turn. A connected phone requests the transition, so when all phones sleep the next returning phone completes it. Animation timing depends on the network.
- No shared score field can be forged. Phones calculate totals from the immutable history. A missing ballot scores zero and occupies no seat. A member can advance after five seconds. Rematches continue the turn counter, capped at 50 turns per room, so the first turn of a rematch cannot accept an old pick.
- Access expires after two hours. Hosts can erase the room in the lobby or after a match. A connected client tries to delete the expired room. Abandoned rooms may remain stored but inaccessible. The last admission marker per UID and anonymous accounts persist separately. There is no scheduled cleanup service.

## Operations

Stay on Spark with billing disabled. The [free Realtime Database limits](https://firebase.google.com/pricing) include 100 simultaneous connections, 1 GB stored and 10 GB downloaded per month. Each online browser opens a WebSocket. Closed or backgrounded connections can interrupt play. Rejoin using the same browser. A blocked WebSocket or exhausted quota can prevent online play. Shared-phone play remains available. Identity limits do not prevent a determined visitor creating multiple identities or exhausting quotas. Monitor usage and prune expired data before scaling.

The default RTDB is in europe-west1. Firestore and Storage are unused with deny-all rules in source. `multiplayer/rules.ts` generates `database.rules.json`. Edit predicates there and regenerate with `node multiplayer/rules.ts --write`. Verify changes against the database emulator with a supported Java runtime and Firebase CLI.

```sh
firebase emulators:exec --only database --project demo-bad-company-games "node multiplayer/room.spec.ts"
```

The separate opt-in live spec creates four temporary anonymous test users on the actual free project, plays one isolated match, and closes the test room. It consumes quota. Never supply a real room code. It checks independent client sessions, not physical camera scanning.
