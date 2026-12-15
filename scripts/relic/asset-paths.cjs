const path = require('node:path');

module.exports = source => {
  const name = path.posix.basename(new URL(source).pathname);
  if (!/^[a-z0-9_-]+\.(png|webp)$/i.test(name)) throw new Error('Invalid relic asset: ' + source);
  return 'assets/relics/images/' + name;
};
