const path = require('node:path');

module.exports = source => {
  const name = path.posix.basename(new URL(source).pathname);
  if (!/^[a-z0-9_-]+\.(png|webp)$/i.test(name)) throw new Error('Invalid potion asset: ' + source);
  return 'assets/potions/images/' + name;
};
