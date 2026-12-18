process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs = require('node:fs');
const folders = ['cards','monsters','potions','ancient','relics','enchantments'];
function load() {
  return Object.assign({}, ...folders.map(category => JSON.parse(fs.readFileSync('data/' + category + '/assets.json', 'utf8'))));
}
function save(assets, categories = folders) {
  const groups = Object.fromEntries(folders.map(category => [category, {}]));
  for (const [source, target] of Object.entries(assets)) {
    const category = target.split('/')[1];
    if (!groups[category]) throw Error('Unknown asset category: ' + target);
    groups[category][source] = target;
  }
  for (const category of categories) {
    if (!folders.includes(category)) throw Error('Unknown asset category: ' + category);
    fs.mkdirSync('data/' + category, {recursive:true});
    fs.writeFileSync('data/' + category + '/assets.json', JSON.stringify(groups[category], null, 2)+'\n');
  }
}
module.exports = {folders, load, save};
