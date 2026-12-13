// These groups remain searchable but do not belong to a character's reward pool.
const {group}=require('./card-categories.cjs');
const groups=new Set(['Ancient','Event','Curse','Status','Token','Quest']);
module.exports=new Set(require('../../data/cards/cards-source.json').filter(card=>groups.has(group(card))).map(card=>card.id));
