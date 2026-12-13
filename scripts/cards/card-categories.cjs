const categories = ['Ironclad', 'Silent', 'Regent', 'Necrobinder', 'Defect', 'Fool', 'Colorless', 'Ancient', 'Curse'];
function category(card) {
  if (card.rarity === 'Ancient' && card.pool === 'Event') return 'Ancient';
  if (card.rarity === 'Event' || card.pool === 'Event') return 'Curse';
  if (['Curse', 'Quest', 'Status', 'Token'].includes(card.pool) || ['Curse', 'Quest', 'Status', 'Token'].includes(card.rarity)) return 'Curse';
  return card.pool;
}
const groups = [...categories.slice(0,-2), 'Event', 'Curse', 'Status', 'Token', 'Quest', 'Ancient'];
function group(card) {
  const parent = category(card);
  if (parent !== 'Curse') return parent;
  if (card.rarity === 'Event' || card.pool === 'Event') return 'Event';
  if (['Status','Token'].includes(card.pool)) return card.pool;
  if (card.type === 'Quest') return 'Quest';
  return 'Curse';
}
function filterCategory(group) {
  return ['Event', 'Curse', 'Quest', 'Status', 'Token'].includes(group) ? 'Curse' : group;
}
module.exports = {categories, category, groups, group, filterCategory};
