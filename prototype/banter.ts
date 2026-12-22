// One line per seat, stable through reconnects. Never draw from a private agenda or tip.
const openers: readonly (readonly string[])[] = [
  [
    "I need two accomplices for the van. You in?",
    "promise you won’t take my bike?",
    "want the sidecar? Just us.",
    "who’s lying about the bike?",
    "would you walk if I asked nicely?",
    "who’s the last person you’d put in our van?",
    "tell me who else thinks they’re in your sidecar.",
    "name three people who deserve the van.",
    "talk me out of taking the bike.",
    "who can we trust with the car keys?",
  ],
  [
    "would you risk the van with me?",
    "promise you’ll save your betrayal for later?",
    "who’s going to sell us out first?",
    "pick someone too honest for this casino.",
    "cross your heart and swear the sidecar is safe.",
    "how do I know this isn’t a setup?",
    "who should we kick out of the van?",
    "who’s trying to get us alone?",
    "if you betray me, who gets the blame?",
    "why are you smiling at your phone?",
  ],
  [
    "which ride looks like a trap?",
    "who do you think the cops are after?",
    "would you trust that tip with your points?",
    "tell me what you heard. I won’t tell anyone.",
    "where would you hide a police car?",
    "what are the cops supposed to believe?",
    "which story did you hear first?",
    "who’s suddenly very keen on walking?",
    "talk me into the van without mentioning police.",
    "what’s our alibi if this goes wrong?",
  ],
  [
    "who gets to ride with the diamond?",
    "which ride is the diamond going in?",
    "can we trust each other around jewellery?",
    "who’s plotting a very expensive betrayal?",
    "can we get the diamond into the van?",
    "who here would sell me for five points?",
    "what would it take to make you switch rides?",
    "would you rather steal the diamond or protect it?",
    "who should guard the diamond?",
    "how many people have you promised a seat?",
  ],
  [
    "who do we need to beat?",
    "who needs a suspiciously specific ride?",
    "one last sidecar deal?",
    "how do we stop the leader?",
    "which promise are you keeping this time?",
    "tell me your final pick. I’ll go second.",
    "who’s about to pull off a comeback?",
    "who’s been saving a betrayal?",
    "have you got room for one more?",
    "who’s bluffing about their secret task?",
  ],
];

const afterWalking: readonly string[] = [
  "ditch the van. Sidecar with me?",
  "who else can we recruit for the van?",
  "I’m done walking. Who’s giving up a seat?",
  "let’s take the sidecar before anyone else does.",
  "can you get me into a van without a fight?",
  "trade me your seat for a very sincere thank you?",
  "my feet hurt. Who do I have to bribe?",
  "who can we talk into walking this time?",
  "I’m calling dibs on the sidecar. Coming?",
  "give me one reason to trust your driver.",
];

function tableTalk(v: HeistView): string {
  const { me, names, history, plan, matchIndex } = v;
  const prev = history.at(-1);
  const partner =
    names[
      (me + 1 + ((matchIndex + plan.round - 1) % (names.length - 1))) %
        names.length
    ];
  if (prev?.receipts[me].reason === "betrayed") {
    const thief = names.find(
      (_, i) => prev.stolen[i] && prev.routes[i] === prev.routes[me],
    );
    return `“${thief}, why should anyone trust you now?”`;
  }
  const walked = prev?.routes[me] === 4;
  const lines = walked ? afterWalking : openers[plan.round - 1];
  const index = me + (walked ? matchIndex * 4 + plan.round : matchIndex * 3);
  return `“${partner}, ${lines[index % lines.length]}”`;
}
