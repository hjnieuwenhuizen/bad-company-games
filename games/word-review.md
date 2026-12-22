# Shared deck review · v0.11.0

Reviewed each answer in [words.txt](../prototype/words.txt) with its spoken topic and both hints. This was an editorial review by the coding assistant. No independent human panel rated familiarity or difficulty.

The comparison uses the answer as the key against v0.10.1. All answers stayed in their existing packs. A card counts once in **Changed** even if both its topic and a hint changed.

| Pack | Reviewed | Changed | New topic | Revised hints |
| --- | ---: | ---: | ---: | ---: |
| Celebrities | 300 | 66 | 32 | 41 |
| Objects | 400 | 37 | 3 | 36 |
| Animals & nature | 320 | 42 | 20 | 31 |
| Food & drink | 320 | 46 | 22 | 35 |
| People & roles | 320 | 50 | 35 | 26 |
| Out & about | 340 | 35 | 16 | 22 |
| **Total** | **2,000** | **276** | **128** | **191** |

## Editorial decisions

- A person who knows the answer by a stage name should still get to guess. Dwayne Johnson gets a wrestling clue and a film role. The old nickname gave the answer away.
- Read the hint literally. Nail clippers trim the hard edges filed during a manicure. The old line suggested cutting fingertips.
- Give the second hint a different job. Woodpecker starts with how the bird clings to a trunk, then describes drumming on bark.
- Use the everyday category. Fish pie has a mashed potato topping and moved out of pastries. Sunflower seeds remain with pumpkin seeds and pine nuts under **Nuts and seeds**.
- Give historical figures and jobs a useful context. Vikings and gladiators moved to historical roles. Movie director moved out of performers.
- Avoid topics that identify the only eligible card in a pack. Swimming lane now shares sports facilities with tennis court, football pitch and other locations.

## Evidence and limits

[The targeted spec](../prototype/tutorial.spec.mjs) checks the deck structure, answer leakage, example aliases, topic membership, repeat handling and the sunflower seed turn through hint scoring and the final guess. Those assertions cannot judge whether a clue sounds natural to a group.

The walkthroughs were exercised from the shelf in a browser. The scripted checks covered both QR lobby roles, lobby redraws and the offline variant. Live multi-device rooms and uncoached groups were outside this pass. In the [next human test](playtest.md), ask the reader to flag surprising categories, an unfamiliar reference or a second hint that did not help. Keep the actual wording with each report.
