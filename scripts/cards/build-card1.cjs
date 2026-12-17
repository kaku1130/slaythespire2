process.chdir(require('node:path').resolve(__dirname, '../..'));
const fs = require('node:fs');
const assert = require('node:assert/strict');
const source = JSON.parse(fs.readFileSync('data/cards/english-details.json', 'utf8'));
const namesZh=require('./card-display-names.cjs');
const details = new Map(source.cards.map(card => {
  const nameZh=namesZh.get(card.id);
  assert.ok(nameZh,'Missing Untapped Chinese name: '+card.id);
  const aliases=[...new Set([card.nameZh,...(card.aliases||[])])].filter(name=>name!==nameZh);
  return [card.id,{...card,nameZh,aliases}];
}));
function buildCardDetails({output = 'card1',groups} = {}) {
assert.ok(['cards', 'card1'].includes(output));
let html = fs.readFileSync('cards.html', 'utf8');
if(groups){
  const entries=groups.flatMap(group=>group.cards);
  assert.ok(entries.every(card=>details.has(card.id)), 'Missing English card details');
  assert.ok(html.includes('<!--card-catalog-->'), 'Missing card catalog container');
  // Wiki templates already distinguish local resources from external source links.
  html=require('./content-links.cjs').normalize(html);
  html=html.replace('<!--card-catalog-->',()=>require('./card-synergies.cjs').renderGroups(groups,details));
}
const count=(html.replace(/<template\b[^>]*>[\s\S]*?<\/template>/g,'').match(/<article class="synergy-entry"/g)||[]).length;
assert.equal(count,[...details.values()].filter(card=>!require('./multiplayer-card.cjs')(card)).length);
if(groups){
  html=html.replace('<!--card-references-->',()=>require('./card-synergies.cjs').renderReferences(groups,details));
  html=html.replace('</main>',()=>'</main>'+require('./card-wiki-sections.cjs').renderItemTooltips());
}
html = html.replace(/<footer class="card-results-footer">([\s\S]*?)<\/footer>/g, '$1');
html = html.replace(/<footer class="site-attribution"[^>]*>[\s\S]*?<\/footer>/g, '')
  .replace(/<p class="card-source">[\s\S]*?<\/p>/g, '')
  .replace(/<script>\(\(\)=>\{const main=document\.getElementById\('main-content'\);const footer=document\.querySelector\('\.site-attribution'\);[\s\S]*?<\/script>/g, '');
const resultCount = html.match(/<p\b[^>]*id="card-filter-result"[^>]*>[\s\S]*?<\/p>/);
assert.ok(resultCount, 'Missing card filter count');
const sourceCredit = '<p class="card-source">'+require('./source-credit.cjs')+'</p>';
html = html.replace(resultCount[0], '').replace(/(<\/div>\s*<\/main>)/, '<footer class="card-results-footer">' + sourceCredit + resultCount[0] + '</footer>$1');
html = html.replace(/href="assets\/cards\/cards\.css(?:\?[^" ]*)?"/, 'href="assets/cards/' + output + '.css"');
html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + (output === 'cards' ? 'Slay the Spire 2' : 'Card 1') + '｜' + count + ' 張卡牌詳細資料</title>');
html = html.replace(/href="(?:cards|card1)\.html#card-/g, 'href="' + (output === 'cards' ? 'cards' : output) + '.html#card-');
const baseCss = fs.readFileSync('assets/cards/cards.css', 'utf8').split('/* Each card occupies one full row with seven detail sections. */')[0].replaceAll('#tools > .card-filter-rows','#tools .card-filter-rows').trimEnd();
fs.writeFileSync('assets/cards/' + output + '.css', baseCss + '\n' + fs.readFileSync('assets/cards/card1-detail.css', 'utf8') + require('../index/navigation-icons.cjs').styles + require('./desktop-content-width.cjs') + require('./filter-frames.cjs') + require('./page-scroll.cjs').replaceAll('.card-scroll','#synergy-list') + require('./tier-colors.cjs') + require('./tier-labels.cjs') + require('./card-content-width.cjs'));
fs.writeFileSync((output === 'cards' ? 'cards' : output) + '.html', require('../index/page-load-progress.cjs')(html));
fs.appendFileSync('assets/cards/' + output + '.css', require('./rarity-labels.cjs') + fs.readFileSync('assets/cards/search-control.css','utf8'));
fs.appendFileSync('assets/cards/'+output+'.css','\n/* Shared filters inside the scrolling preview. */\n'+require('./preview-menu-styles.cjs')(fs.readFileSync('assets/cards/'+output+'.css','utf8')));
require('./version-stylesheet.cjs')((output === 'cards' ? 'cards' : output) + '.html','assets/cards/' + output + '.css');
console.log('Created ' + (output === 'cards' ? 'cards' : output) + '.html: ' + count + ' cards with Wiki sections.');
}
module.exports = buildCardDetails;
if (require.main === module) buildCardDetails({output:process.argv.includes('--promote') ? 'cards' : 'card1'});
