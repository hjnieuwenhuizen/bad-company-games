# Riot Club · One-phone playtest

**Direction A selected.** Riot Club uses comic covers, large tap targets and short practice turns. The two other visual studies have been retired. The [art notes](ART.md) include the original prompts. Fonts and licenses live in assets.

Run `npm ci` and then `node prototype/preview.mjs` with Node 24, then open [the local shelf](http://127.0.0.1:4377/). The server listens on this computer only. For a single portable file, run `node prototype/preview.mjs --files-only` and copy `prototype/dist/Riot-Club.html` to a device that opens local HTML in a JavaScript-enabled browser. File preview apps may only display a static page. Playing requires no app install, camera, microphone or motion permission required.

## Tonight’s three games

Each playable title opens with **How to play** and a practice turn. Tap a choice for immediate feedback. Getaway also teaches the game in the lobby, including when you enter by QR. Practice never scores or consumes a card. Returning groups can go straight to play. Surprise me chooses only from playable games matching the filters.

### Loud & Wrong · 4–10 players · two teams

Split into the Rats and the Pigeons. Your guesser holds the phone against their forehead with the screen facing teammates. A teammate taps Start, then Got it for a point or Pass for zero. Each team gets five fresh cards or 45 seconds per round, whichever comes first. The other team stays quiet. Check the recap and tap any mistakes to correct the score before passing the phone.

1. Describe the card without using any part of its name. “It gives the garden a haircut” works for lawn mower.
2. Switch guessers. Act it out. Sound effects are legal. Words cost you the card.
3. Switch again. Give one clue word, wait for a guess, then offer another clue. The answer itself is always off limits.

After both teams play all three rounds, highest total wins. Share ties. Rematches alternate the original three rules with one-star reviews, silent disasters and questions only. Both teams see the same rule and example each round.

### Am I a Bin? · 2–10 players · one group

Pick the player count. Hold the screen facing out and have a friend reveal the card. Ask up to eight yes/no questions out loud. A friend taps the answer. Undo a mistaken tap. A wrong guess uses a question. After question four a friend can mime one free clue. After eight questions, make one final guess. Score one for a correct answer, otherwise zero. Pass clockwise until everyone has tried once. Aim for a perfect group score.

Both forehead games share 160 cards mixed from animals, objects, characters and food. Every block of four includes one from each category. Passed cards stay out. After 160 draws the pack reshuffles. Switching games and rematching preserve the deck. Reloading starts a new session.

### Getaway · 4–8 players · multiplayer or hand signals

On the [live site](https://bad-company-games.web.app/), choose Host a room. Each guest joins on a separate phone by scanning the QR code or entering the code. Use **Practise all 5 rounds · Solo** to learn the [full heist](../games/getaway.md) at your own pace against three scripted players. QR rooms introduce agendas, Double Cross, police tips, diamond theft and a double-payout finale. Each player locks privately within 60 seconds. Anyone can check **How to play** without leaving the round. The timer continues. See [room behaviour](../multiplayer/README.md).

#### Offline simulation only

1. Filter to 5 players, Bluffing, ≤10 minutes. Open Getaway. Host as Cleo or try guest join as Ari with **HEIST5**. The QR encodes only those characters. The scan button simulates guest entry. The public lobby labels the four scripted seats.
2. Start. Read the payouts aloud and make deals. The 45-second cue is skippable for review. Make a private choice as Cleo. Lock the bike. Switch to Ari before revealing and lock the van. An untouched seat follows its script.
3. Reveal together. Ari and Bo are short one, Cleo and Eli are one over. Dev gets 1. Retry with Cleo in the van and Ari still there. The van earns 4 each, Eli earns 5 and Dev gets 1. Changing perspective never shows the previous seat’s lock.
4. Continue through the five twists, including the empty-bike bonus, then rematch. Or choose **Play with hand signals** on the Getaway page to score an actual table of 4–8 using the published rules. Follow the same clockwise order throughout. The simulation shuffles the three middle twists. Classic hand-signal rematches rotate in [new twists](../games/getaway.md#classic-rematches). The opener and the ferry stay in place.

The offline demo has fixed seats. The hand-signals path supports real groups. Returning to the shelf discards game scores. The other six titles open pitches. The earlier [architecture proposal](ARCHITECTURE.md) records alternatives.

## Which game earns a second round?

| Candidate | What happens face to face | Failure mode and cheap experiment |
| --- | --- | --- |
| **Getaway** | Make a promise to somebody you can see. Reveal the lie at the same instant. Everyone acts every round. | A stable split can become routine. Test whether people actually break deals for personal gain. |
| **Damage Control** | The spokesperson explains a horse in the lift. Another player asks why the other six were invoiced as staff. | A confident speaker can monopolize the table. Give everyone a headline or receipt, limit the apology to two sentences and let the next person inherit the final sentence. Count how many different people talk. |
| **Cut the Wrong Wire** | One person describes a panel and the others negotiate contradictory instructions. | The expert can take over, repeated puzzles become memorized and the panel pulls eyes down. Try one 60-second puzzle with each clue owner allowed one correction. See if the panel holder looks up. |

**Release candidate — Getaway, conditional on a rematch test.** It has the lowest content burden and no acting requirement or single busy operator. If deals are mechanical, test Damage Control alongside a revised version of Getaway. Cut the Wrong Wire is the strongest small-group follow-up once there is a reliable way to test puzzle solvability.

The other ideas have narrower jobs. **The Fine Print** repeats the performance problem. Have a sceptical buyer choose a power *before* the seller hears the catch, then allow one renegotiation. **Mouth Trap** fits a long dinner but creates disputes over exact wording. Use a witness and retire a phrase after its first contested claim. **Last Biscuit** risks quiet arithmetic and slow turns. Everyone should point to a tin at once before a single swap is allowed. **Pocket Poltergeist** has the highest setup cost. Keep the seated, single-device experiment in the technical note separate from launch.

### Two alternatives worth a paper test

- **Joint Statement** · 4–8. Give a pair 15 seconds to explain why the town clock is full of prawns. Everyone else agrees on a follow-up question. The pair must answer simultaneously in one word. A match wins the pair a point, a mismatch wins the questioners one. Rotate the pair. This gives a shy player one word to deliver and the group a reason to listen. Ban yes/no questions. Watch for pairs prearranging a universal answer.
- **The Wrong Funeral** · 4–7. Everyone gets the same deceased household object except one mourner who gets a similar one. Give a six-word eulogy each without naming it. Then vote simultaneously for the misplaced mourner. If caught, they can save themselves by naming the majority object. Try “printer” versus “toaster” and “He took three sheets at once.” The hardest part is finding pairs with multiple natural overlaps.

## Getaway under pressure

There is no universally winning route. In a base round, an empty bike pays 5 and a contested bike pays 0. Walking guarantees 1, yet loses to a successful pairing. With three others already fighting over the bike at four players, walking is the only profitable response. **The scripted betrayal is a bad bet if Eli is credible.** Assuming Ari and Bo keep their word, Cleo needs the bike empty more than 80% of the time to beat a certain 4 on expected points. The real hook is getting Eli to blink. Winning the standings can also justify taking fewer points.

| At four | At eight |
| --- | --- |
| Van plus bike pays 4/4/4/5. A repeated trio protects the same solo winner. In round two the entire table can take the sidecar for 5 each. The bike also pays 5, so defecting can wipe three rivals without costing the defector a point. | The base vehicles fit six. At least two players must walk if all are to score. The same six can shut two people out of meaningful deals. Round two fits all eight. Round four fits five, which pushes three outsiders toward walking or spite. |

Nobody is eliminated, but repeated zeroes and forced walking can feel like missed turns. In round five, a deficit greater than 6 is insurmountable. A trailing player can join a leading pair in the sidecar and erase both scores. Any bike pick, even a collision, cancels the walker bonus. Say “empty bike” explicitly. Keep number-of-fingers, required seats and points in separate columns when teaching the twists.

**Change just round two for the next test.** Keep the normal two-seat sidecar. Pay 5 each only if its two riders took different routes in round one, otherwise pay the normal 3 each. This removes the four-person all-table tie and gives players a reason to approach someone new. It adds one fact to remember. Show the previous public routes during negotiation. The preview deliberately keeps the original rules for a baseline.

**One evening, two tables.** Start with four and eight. At each size play two five-round games using fingers. Reverse which version goes first at the second table. Rotate the starting scorekeeper. Use a tally sheet without names. Count broken promises that helped the liar, repeated exact groups, involuntary walkers, zero streaks, rules questions and people speaking in each round. After a short break offer a free choice between another heist, a two-minute horse apology and stopping. Record which game they actually start.

Recruit a second playtest group if both sizes voluntarily choose another heist, every player initiates at least one deal and nobody needs the ferry rule retaught. If only eight fails, retest at six before advertising 4–8. If people only betray to wreck a rival, revisit incentives before building rooms. Two tables are directional evidence only.

## Does the tutorial work?

Give a new group the phone with no spoken explanation. Watch whether they can start in under a minute, keep the word hidden during the handoff, score a guess and pass to the right person. Count prompts that nobody understands and turns spent reading. After each game let the group decide whether to replay, switch or stop. Log anonymous totals locally. If a rule needs explaining twice, simplify the interaction before adding more cards.
