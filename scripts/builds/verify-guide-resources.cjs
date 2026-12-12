process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const cards=new Map(require('../../data/cards/english-details.json').cards.map(card=>[card.id,card]));
const {parse}=require('../relic/sync-untapped-descriptions.cjs');
assert.deepEqual(parse('<div class="page-module-test__description">Gain <img alt="Regent Star Energy" src="star.png"> and <img alt="Energy" src="energy.png">.</div>').filter(part=>part.resource).map(part=>part.resource),['star','energy']);
assert.equal(cards.get('RADIATE').effectParts.base.find(part=>part.resource).resource,'star');
const cardImages=require('../../data/cards/downloaded-card-images.json').cards;
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  let checked=0;
  fs.mkdirSync('assets/characters/previews',{recursive:true});
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:1100});
   for(const character of ['ironclad','silent','regent','necrobinder','defect']){
    await page.locator('.site-nav>a[aria-label="Characters"]').click();
    const root=page.frameLocator('iframe[data-page=builds]');
    await root.locator('.character-tile[data-character="'+character+'"] .character-tile-link').click();
    const panel=root.locator('#character-'+character);
    await panel.waitFor({state:'visible'});
    const figures=await panel.locator('.guide-card[data-card-id]').evaluateAll(async figures=>{
     await Promise.all(figures.map(async figure=>{const img=figure.querySelector('img');img.loading='eager';await img.decode();}));
     return figures.map(figure=>{
      const img=figure.querySelector('img'),bounds=img.getBoundingClientRect();
      return{id:figure.dataset.cardId,src:img.getAttribute('src'),alt:img.alt,href:figure.querySelector('a').getAttribute('href'),caption:!!figure.querySelector('figcaption'),ratio:bounds.width/bounds.height,natural:img.naturalWidth/img.naturalHeight,fit:getComputedStyle(img).objectFit};
     });
    });
    assert(figures.length>0);
    for(const figure of figures){
     assert.equal(figure.src,cardImages[figure.id].base);
     assert.equal(figure.href,'cards.html?preview=1#card-'+figure.id);
     assert(figure.alt.includes(cards.get(figure.id).name));
     assert(!figure.caption,figure.id+' shows only full card image');
     assert.equal(figure.fit,'contain');
     assert(Math.abs(figure.ratio-figure.natural)<.01,figure.id+' preserves full image aspect ratio');
     checked++;
    }
    assert(await panel.evaluate(panel=>panel.scrollWidth<=panel.clientWidth),character+' does not overflow');
    if(character==='ironclad'){
     await panel.locator('.character-card-group').first().scrollIntoViewIfNeeded();
     await page.screenshot({path:'assets/characters/previews/character-full-cards-'+width+'.png'});
    }
    console.log('PASS homepage '+character+' '+width+': '+figures.length+' full card images');
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS '+checked+' full card images checked across desktop and phone');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
