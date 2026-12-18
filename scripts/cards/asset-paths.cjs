// Full card images follow the card's original pool, including tokens and events.
module.exports = function cardImagePath(pool, name, upgraded = false) {
  const folder = String(pool || '').toLowerCase();
  if (!/^[a-z0-9_-]+$/.test(folder) || !/^[a-z0-9_-]+$/i.test(name)) {
    throw new Error('Invalid card image: ' + pool + '/' + name);
  }
  return 'assets/cards/images/' + folder + '/' + name + (upgraded ? '-upgraded' : '') + '.png';
};

module.exports.buffIconPath = function buffIconPath(name) {
  const slug=name.toLowerCase().replace(/['!]/g,'').replace(/ +/g,'-');
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw Error('Invalid buff name: '+name);
  return 'assets/cards/icons/buffs/'+slug+'.png';
};

module.exports.noteIconPath = function noteIconPath(file) {
  file=decodeURIComponent(file);
  if(!/^[\w!-]+\.png$/i.test(file))throw Error('Invalid Wiki icon: '+file);
  return 'assets/cards/icons/wiki/'+file;
};

module.exports.noteGalleryPath = function noteGalleryPath(file) {
  if(!/^[\w-]+\.(?:png|webp)$/i.test(file))throw Error('Invalid Wiki gallery file: '+file);
  return 'assets/cards/images/gallery/'+file;
};
