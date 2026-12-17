const path = require('node:path');

module.exports = (source, pool) => {
  const name = path.posix.basename(new URL(source, 'https://sts2.untapped.gg/').pathname);
  if (!/^[a-z0-9_-]+\.(png|webp)$/i.test(name)) throw new Error('Invalid potion asset: ' + source);
  if (!/^[a-z0-9_-]+$/i.test(pool || '')) throw new Error('Invalid potion pool: ' + pool);
  return 'assets/potions/images/' + pool.toLowerCase() + '/' + name;
};
