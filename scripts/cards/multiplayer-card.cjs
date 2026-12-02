// Player/ally references identify cards that depend on multiplayer combat.
module.exports=card=>/\b(?:players?|allies|ally)\b/i.test([card.effect?.base,card.effect?.upgraded,card.descBase,card.descUpgraded].filter(Boolean).join(' ').replace(/<[^>]*>/g,' '));
