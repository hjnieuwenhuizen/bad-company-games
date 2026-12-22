# Getaway · Full heist playtest notes

## What if everybody keeps the deal?

One player has a strong incentive to betray a trusting crew. In 5,000 paired scenarios, the first seat switched from keeping every deal to using a single Double Cross on its first eligible shared ride. Everyone else honoured the plan. The two games in each pair used the same seat assignments, timing, police draws and objectives. Ties split win credit.

| Players | Honest first seat | Same seat betrays once | Mixed games with a successful betrayal | Mixed player turns scoring zero |
| --- | ---: | ---: | ---: | ---: |
| 4 | 27.4% | 59.0% | 80% | 31% |
| 5 | 20.0% | 52.9% | 86% | 32% |
| 6 | 17.9% | 41.8% | 95% | 39% |
| 7 | 16.3% | 38.5% | 93% | 36% |
| 8 | 12.5% | 31.4% | 94% | 34% |

The first two columns measure the first seat's win share in 1,000 pairs per group size. The last two come from a separate mixed simulation. The models assume that agreements happen. They cannot tell us whether people will make them, laugh, bluff or ask to play again.

## Changes after the first simulation

- At five players, always choosing the bike when available initially won 41% of mixed games against partners who never adapted. After the balance changes this fell to 12%. Repeated bike escapes pay only 1 before the finale.
- At eight players, Bodyguard, Undercover and Lone Wolf completed in 2%, 2% and 1% of mixed assignments. After reducing the requirements to one shared escape, one shared wrong headcount and two solo escapes, those rates were 25%, 23% and 7%. Both the bike and objective changes were made together. These are before and after observations, not isolated effects.
- Lone Wolf and Manipulator still completed infrequently in bigger groups. Players in the model don't actively pursue their objectives. Check whether real players can negotiate these tasks before changing them again.

## Method and risks

Run `node multiplayer/balance.spec.ts` under Node 24. The fixed seed exercises 25,000 matches across five group sizes and five strategies, then another 10,000 matches in pairs. Each match has five rounds. The simulation checks payout bounds, missed rides and final accounting. It runs in memory with no Firebase load.

The mixed model shuffles exact groups into available vehicles, lets each player reconsider the route 10% of the time, and arms available betrayals on shared rides 28% of the time or 65% in the last round. The other cases model agreements, one walker, one bike seeker and uncoordinated picks with 5% timeouts. Agents don't react to speech, private information or past betrayals. The paired model deliberately prioritises full shared rides, giving the focal seat frequent opportunities. It models a particularly trusting table.

Random play yielded zero points on 57–62% of player turns. The opening deal matters. Six-player mixed games also had the most zeroes. The double finale and two bonuses can overturn a substantial lead.

**Next human test.** Start with five people and no explanation. Watch who offers the first deal and whether the second-round betrayal is understood. Repeat at eight. Tally consecutive zeroes, questions about the diamond, and people who stop bargaining. At the end, let the crew choose between replaying, switching games and stopping. If they feel the finale erased four rounds of work, test standard vehicle payouts with the same bonuses.
