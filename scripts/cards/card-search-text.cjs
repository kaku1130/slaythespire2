// Index card content explicitly so commentary and source labels cannot add matches.
const chinese=new Map(require('../../data/cards/cards-zh-TW.json').cards.map(card=>[card.id,card]));
module.exports = card => [
  card.name, card.nameZh, ...(card.aliases || []),
  card.effect.base, card.effect.upgraded,
  chinese.get(card.id)?.descBase, chinese.get(card.id)?.descUpgraded,
  ...(require('../../data/cards/downloaded-card-images.json').cards[card.id]?.variants||[])
    .flatMap(variant=>[variant.effect?.base,variant.effect?.upgraded])
].filter(value => value !== null && value !== undefined).join(' ')
  .replace(/<[^>]*>/g, ' ')
  .replace(/\s+/g, ' ').trim().toLowerCase();
