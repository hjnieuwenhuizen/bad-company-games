# Getaway rooms

Firebase Hosting serves the game. The online module loads only for Getaway room requests on the two production origins. The standalone file and local preview remain offline simulations. For real play, use [the hosted game](https://bad-company-games.web.app/). The other two games use one shared phone.

## Version compatibility

Refresh all phones before hosting or joining a new game after an update. The first five turns retain their original payouts. From v0.3.0 onward, rematch twists are calculated from the immutable room creation timestamp and turn number. A tab still running v0.2.0 will show the old rematch rules. Practice answers never go to Firebase.

## Privacy and trust

- [Anonymous Auth](https://firebase.google.com/docs/auth/web/anonymous-auth) provides a browser identity. Clearing browser data, switching browsers or using the other domain can lose the seat. Two tabs in one browser are the same player.
- A locally generated QR code contains an HTTPS link with an eight-character, 40-bit random room code in the fragment. There is no credential in the invite. Anyone with the code can take an open seat before the game begins. Use a nickname. Peers see nicknames, seat numbers, UIDs and lock status. The host can close an unwanted lobby.
- The client gets the web app configuration from [Firebase Hosting](https://firebase.google.com/docs/hosting/reserved-urls). Web app configuration is public. The database checks every operation using [Realtime Database rules](https://firebase.google.com/docs/database/security). No admin credentials or privileged API run in the browser.
- A room has a member-readable `table` and separately protected `picks/{turn}/{uid}`. No parent read or list permission. Nonmembers who already know a code can check the lobby size and their own admission. Creating or joining pairs the seat, nickname and increasing size atomically. Admissions are limited to one per identity per three seconds. The roster freezes at 4–8 people.
- The host starts. After 90 seconds a different member can take over starting. Members submit a route and matching lock atomically. There is no overwrite or unlock. Rules permit a reveal timestamp once everyone has locked or after 60 seconds of server time. Only then may members read that turn. A connected phone requests the transition, so when all phones sleep the next returning phone completes it. Animation timing depends on the network.
- No shared score field can be forged. Phones calculate totals from the immutable history. A missing ballot scores zero and occupies no seat. A member can advance after five seconds. Rematches continue the turn counter, capped at 50 turns per room, so the first turn of a rematch cannot accept an old pick.
- Access expires after two hours. Hosts can erase the room in the lobby or after a match. A connected client tries to delete the expired room. Abandoned rooms may remain stored but inaccessible. The last admission marker per UID and anonymous accounts persist separately. There is no scheduled cleanup service.

## Operations

Stay on Spark with billing disabled. The [free Realtime Database limits](https://firebase.google.com/pricing) include 100 simultaneous connections, 1 GB stored and 10 GB downloaded per month. Each online browser opens a WebSocket. Closed or backgrounded connections can interrupt play. Rejoin using the same browser. A blocked WebSocket or exhausted quota can prevent online play. Shared-phone play remains available. Identity limits do not prevent a determined visitor creating multiple identities or exhausting quotas. Monitor usage and prune expired data before scaling.

The default RTDB is in europe-west1. Firestore and Storage are unused with deny-all rules in source. `multiplayer/rules.ts` generates `database.rules.json`. Edit predicates there and regenerate with `node multiplayer/rules.ts --write`. Verify changes against the database emulator with a supported Java runtime and Firebase CLI.

```sh
firebase emulators:exec --only database --project demo-bad-company-games "node multiplayer/room.spec.ts"
```

The separate opt-in live spec creates four temporary anonymous test users on the actual free project, plays one isolated match, and closes the test room. It consumes quota. Never supply a real room code. It checks independent client sessions, not physical camera scanning.
