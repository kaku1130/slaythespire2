// Full card images follow the card's original pool, including tokens and events.
module.exports = function cardImagePath(pool, name, upgraded = false) {
  const folder = String(pool || '').toLowerCase();
  if (!/^[a-z0-9_-]+$/.test(folder) || !/^[a-z0-9_-]+$/i.test(name)) {
    throw new Error('Invalid card image: ' + pool + '/' + name);
  }
  return 'assets/cards/images/' + folder + '/' + name + (upgraded ? '-upgraded' : '') + '.png';
};
