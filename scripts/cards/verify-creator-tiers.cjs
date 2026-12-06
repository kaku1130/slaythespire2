process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const source=require('../../data/cards/source/creator-tier-lists.json').lists.filter(list=>list.author==='Jorbs');
const cards=require('../../data/cards/english-details.json').cards;
const {characters}=require('../../data/cards/creator-tiers.json');
const expected=new Map();
assert.equal(source.length,6,'Five professions and Colorless');
for(const list of source){
 assert(list.url.endsWith('/beta'),'Use requested beta source');
 for(const card of cards.filter(card=>card.character===list.character)){
  const tier=list.tiers.find(tier=>tier.cards.includes(card.id))?.name;
  if(tier)expected.set(card.id,tier);
  assert.equal(characters[list.character].Jorbs.ratings[card.id],tier,card.id+' stored rating');
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.locator('.site-nav>a[aria-label="Cards"]').click();
  const root=page.frameLocator('iframe[data-page=cards]');
  await root.locator('#card-BASH').waitFor({state:'visible'});
  const rows=await root.locator('.card-detail-row').evaluateAll(nodes=>nodes.map(node=>({
   id:node.dataset.id,badges:[...node.querySelectorAll('.downloaded-card-tier .creator-tier-badge')].map(badge=>({tier:badge.dataset.tier,text:badge.textContent,color:getComputedStyle(badge).color}))
  })));
  assert.equal(rows.length,cards.length);
  for(const row of rows){
   assert.equal(row.badges.length,0,row.id+' omits Tier badge');
  }
  for(const list of source){
   await root.locator('#card-filter-character button[value="'+list.character+'"]').click();
   const sample=cards.find(card=>card.character===list.character&&expected.has(card.id)&&!require('./multiplayer-card.cjs')(card));
   await root.locator('#card-'+sample.id).waitFor({state:'visible'});
   const link=root.locator('section[data-pool="'+list.character+'"] [data-tier-author="Jorbs"]');
   assert.equal(await link.getAttribute('href'),list.url,'Pool Tier List link remains available');
  }
  fs.mkdirSync('assets/cards/previews',{recursive:true});
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:1100});
   await root.locator('#card-DARK_SHACKLES').scrollIntoViewIfNeeded();
   assert.equal(await root.locator('.creator-tier-badge,.downloaded-card-tier').count(),0,'No Tier badges in card content');
   assert.equal(await root.locator('#main-content').evaluate(node=>node.scrollWidth<=node.clientWidth),true,'No overflow at '+width);
   await page.screenshot({path:'assets/cards/previews/creator-tiers-'+width+'.png'});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS homepage iframe: all cards omit Tier badges, six Pool Tier List links preserved, desktop/phone layouts fit; '+expected.size+' stored source ratings unchanged');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
