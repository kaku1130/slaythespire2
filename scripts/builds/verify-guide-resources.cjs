process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const cards=new Map(require('../../data/cards/english-details.json').cards.map(card=>[card.id,card]));
const {parse}=require('../relic/sync-untapped-descriptions.cjs');
assert.deepEqual(parse('<div class="page-module-test__description">Gain <img alt="Regent Star Energy" src="star.png"> and <img alt="Energy" src="energy.png">.</div>').filter(part=>part.resource).map(part=>part.resource),['star','energy']);
assert.equal(cards.get('RADIATE').effectParts.base.find(part=>part.resource).resource,'star');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  let checked=0,resources=0;
  for(const character of ['ironclad','silent','regent','necrobinder','defect']){
   await page.locator('.site-nav>a[aria-label="Characters"]').click();
   const root=page.frameLocator('iframe[data-page=builds]');
   await root.locator('.character-tile[data-character="'+character+'"] .character-tile-link').click();
   await root.locator('#character-'+character).waitFor({state:'visible'});
   const figures=await root.locator('#character-'+character+' .guide-card[data-card-id]').evaluateAll(figures=>figures.map(figure=>({
    id:figure.dataset.cardId,icons:[...figure.querySelectorAll('figcaption p .energy-resource-icon,figcaption p .star-resource-icon')].map(icon=>{
     const style=getComputedStyle(icon),bounds=icon.getBoundingClientRect();
     return{type:icon.classList.contains('star-resource-icon')?'star':'energy',background:style.backgroundImage,src:icon.getAttribute('src'),width:bounds.width,height:bounds.height};
    })
   })));
   for(const figure of figures){
    const expected=(cards.get(figure.id).effectParts?.base||[]).filter(part=>part.resource).map(part=>part.resource);
    assert.deepEqual(figure.icons.map(icon=>icon.type),expected,figure.id+' resource identities/count');
    for(const icon of figure.icons){assert(icon.background.startsWith('url("data:image/webp;base64,')||/^assets\/cards\/source\/card-template\/energy_inline_[a-z]+\.webp$/.test(icon.src||''),figure.id+' local website icon');assert(icon.width>0&&icon.height>0,figure.id+' visible icon');resources++;}
    checked++;
   }
  }
  await page.locator('.site-nav>a[aria-label="Characters"]').click();
  const root=page.frameLocator('iframe[data-page=builds]');
  await root.locator('.character-tile[data-character=regent] .character-tile-link').click();
  await root.locator('#character-regent').waitFor({state:'visible'});
  fs.mkdirSync('assets/characters/previews',{recursive:true});
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:1100});
   const radiate=root.locator('.guide-card[data-card-id=RADIATE]');
   await radiate.scrollIntoViewIfNeeded();
   assert.equal(await radiate.locator('.star-resource-icon').count(),1);
   assert(await radiate.locator('.star-resource-icon').isVisible());
   await page.screenshot({path:'assets/characters/previews/radiate-resource-'+width+'.png'});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS homepage: '+checked+' guide-card previews checked, '+resources+' resource icons visible; Radiate blue star on desktop/phone');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
