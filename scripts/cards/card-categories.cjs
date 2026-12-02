const categories = ['Ironclad', 'Silent', 'Regent', 'Necrobinder', 'Defect', 'Colorless', 'Ancient', 'Curse'];
function category(card) {
  if (card.rarity === 'Ancient' && card.pool === 'Event') return 'Ancient';
  if (card.rarity === 'Event' || card.pool === 'Event') return 'Curse';
  if (['Curse', 'Quest'].includes(card.pool) || ['Curse', 'Quest'].includes(card.rarity)) return 'Curse';
  return card.pool;
}
const groups = [...categories.slice(0,-1), 'Event', 'Curse', 'Quest'];
function group(card) {
  const parent = category(card);
  if (parent !== 'Curse') return parent;
  if (card.rarity === 'Event' || card.pool === 'Event') return 'Event';
  if (card.type === 'Quest') return 'Quest';
  return 'Curse';
}
function filterCategory(group) {
  return ['Event', 'Curse', 'Quest'].includes(group) ? 'Curse' : group;
}
module.exports = {categories, category, groups, group, filterCategory};
