// Player/ally/everyone/anyone references identify cards that depend on multiplayer combat.
const overrides=require('../../data/cards/game-mode-overrides.json');
module.exports=card=>overrides[card.id]?.multiplayerOnly??(card.multiplayerOnly===true||/\b(?:players?|allies|ally|everyone|anyone)\b/i.test([card.effect?.base,card.effect?.upgraded,card.descBase,card.descUpgraded].filter(Boolean).join(' ').replace(/<[^>]*>/g,' ')));
