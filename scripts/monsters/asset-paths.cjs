const path = require('node:path');

module.exports = (source, region) => {
  if (!/^[a-z0-9_-]+$/i.test(region || "")) throw new Error("Invalid monster region: " + region);
  const url = new URL(source);
  const name = path.posix.basename(url.pathname, path.posix.extname(url.pathname));
  if (!/^[a-z0-9_-]+$/i.test(name)) throw new Error('Invalid monster asset: ' + source);
  return 'assets/monsters/images/' + region.toLowerCase() + '/' + name.replaceAll('_', '-') + '.webp';
};
