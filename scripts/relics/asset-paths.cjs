const path = require('node:path');

const {owners} = require('../ancient/ancient-relics.cjs');

module.exports = (source, {id, pool}) => {
  const name = path.posix.basename(new URL(source).pathname);
  if (!/^[a-z0-9_-]+\.(png|webp)$/i.test(name)) throw new Error('Invalid relic asset: ' + source);
  if (pool === 'Ancient') {
    const owner = owners.get(id);
    if (!owner) throw new Error('Unknown ancient for relic: ' + id);
    return 'assets/ancient/images/' + owner + '/' + name;
  }
  if (!/^[a-z0-9_-]+$/i.test(pool || '')) throw new Error('Invalid relic pool: ' + pool);
  return 'assets/relics/images/' + pool.toLowerCase() + '/' + name;
};
