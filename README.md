# Bad Company Games

**Good friends. Terrible decisions. One phone each.**

We were sitting around a fire with time to kill and no board games.
Everyone had a phone. What if that was enough?

Bad Company Games is a collection of party games designed for people sitting together.
The idea is simple. One person picks a game, everyone joins with a QR code or room code,
and the phones deal the secrets. The arguments happen in person.

[**Play Riot Club**](https://bad-company-games.web.app/) · [Riot Club instructions](prototype/NOTES.md) · [Play Getaway without the app](games/getaway.md)

## How to start

Choose a game and tap **Start game**. For Getaway, Damage Control or The Fine Print, enter a nickname and tap **Create room & show QR**. Each friend scans with their phone or enters the code under **Join room**. Everyone taps **I’m ready** in the lobby. The host then starts the match.

Each game has a visual **How to play** guide below the start button. Getaway covers all five rounds in eight illustrated steps. Jump straight to agendas, flagged bikes, Double Cross, police, stealing the diamond or the final score. QR guests see the same guide. The game teaches Double Cross, police and the diamond as they appear.

Read the [Getaway balance results](games/getaway-balance.md). Use the [group playtest](games/playtest.md) for every new game. Watch what people choose to replay.

## Play together

| Game | Players | Phones | How to play |
| --- | --- | --- | --- |
| **Getaway · Multiplayer** | 4–8 | One per player | Host a room, scan the QR code or enter the eight-character code. Make deals, betray partners and steal the diamond. |
| **[Damage Control](games/damage-control.md) · Multiplayer** | 3–8 | One per player | Defend a scandal while friends interrupt with private evidence. Explain a twist, then vote for the funniest moment. |
| **[The Fine Print](games/fine-print.md) · Multiplayer** | 3–8 | One per player | Pitch a power. Write your rival’s catch. Buyers can switch after the reveal. Each vote lasts up to 40 seconds. |
| **Getaway · Offline download** | 4–8 | One shared | Reveal your escape route with fingers. One phone keeps score. |
| **Loud & Wrong** | 4–10 | One shared | Two teams take turns helping a teammate guess the card on their forehead. |
| **Am I a Bin?** | 2–10 | One shared | Ask up to eight yes/no questions to identify the card on your forehead. |

For either forehead game, choose **Objects** for 400 everyday items suitable for teens, **Party mix** for 1,700 cards without celebrity trivia, or **Everything** for all 2,000. Both games share [six themed packs and a local draw history](prototype/NOTES.md#shared-phone-categories). One person holds the phone facing out while a friend taps.

For multiplayer, use a different phone for each person. Open the invitation in your normal browser and keep using that browser to resume. Enter a nickname only. A room code is an invitation. Share it privately. The roster freezes at the start. Getaway gives you 60 seconds to pick a ride. Damage Control gives you 25 seconds to vote. Any player can advance after the reveal. Use a new room to change the crew.

## The first game

### Getaway &nbsp; / &nbsp; 4–8 players &nbsp; / &nbsp; 10 minutes

You've just robbed a casino. Three of you have agreed to take the van.
You'd trust these people with your life. Unfortunately, there's also a motorbike
worth five points and it only fits one.

Negotiate out loud. Pick an escape route in secret. Reveal together.
If the wrong number of people show up for a vehicle, everyone on it gets caught.

> “You said you were in the van.”
>
> “I said the van was a good idea.”

[Full rules, five rounds and an example reveal →](games/getaway.md)

## On the drawing board

| Game | Players | What happens around the table |
| --- | --- | --- |
| **Mouth Trap** | 4–10 | Secretly get another player to say a particular phrase in normal conversation. Play in the background all evening. Accuse someone too early and you give them a point. |
| **Cut the Wrong Wire** | 2–5 | One player sees a bizarre control panel. Everyone else holds different parts of the manual. Explain how to disarm it without showing anyone your screen. |
| **Last Biscuit** | 3–6 | Take another biscuit or bank your haul. The tin rattles before disaster strikes. Spend a limited trick card to swap tins, peek or palm a biscuit before a rival opens the lid. |
| **Pocket Poltergeist** | 2–6 | One player hides a virtual ghost near a real object. The hunters get contradictory clues and three camera scans to find it. This is the optional augmented reality game. |

## What the app should feel like

- Open a link and play as a guest. Installing the PWA is optional.
- Filter the shelf by group size, time and mood. Explain a game in under a minute.
- Put the phones down between decisions. No TV, printed cards or permanent referee.
- Keep choices private until the reveal. Make it easy to rejoin after a dropped connection.
- Offer a one-phone fallback for a patchy signal. Keep the camera optional.

## Development and release

Use Node 24, npm and the Firebase CLI. The [multiplayer notes](multiplayer/README.md) explain access, expiry, limitations and the room tests. The local preview opens the live site for room setup. The [standalone HTML download](https://github.com/hjnieuwenhuizen/bad-company-games/releases/latest/download/Riot-Club.html) has a shared-phone edition of Getaway. Only the deployed origins connect to real rooms.

```sh
npm ci
npm run preview
```

Before release, package the playtest and verify the allowlisted static files. When changing rules, publish them before the interface. Never deploy the repository root or the local study folder.

```sh
npm run package:playtest
node --test prototype/tutorial.spec.mjs
npm run check:release
firebase deploy --only database --project bad-company-games
firebase deploy --only hosting --project bad-company-games
```
