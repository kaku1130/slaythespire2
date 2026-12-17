process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const br=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});try{

const {items}=require('./site-navigation.cjs');
const owners=require('../../data/ancient/order.json');
const root=pathToFileURL(path.resolve('index.html')).href;
for(const width of [1440,390]){
 const page=await br.newPage({offline:true,viewport:{width,height:970},isMobile:width<600,hasTouch:width<600});page.setDefaultTimeout(9500);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>{if(r.url().startsWith('file:')&&r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url().slice(-85))});
 await page.goto(root);
 for(const [key,label] of items){
  const tab=page.locator('.site-nav>a[aria-label="'+label+'"]');
  if(await tab.isVisible())await tab.click();
  else{await page.locator('.game-info-dropdown>summary').click();await page.locator('.game-info-menu a[aria-label="'+label+'"]').click()}
  const fr=page.frameLocator('iframe[data-page="'+key+'"]:visible');
  await fr.locator('main').first().waitFor();
  await page.locator('#main-content[aria-busy=false]').waitFor();
  const preview=async selector=>fr.locator(selector).first().evaluate(async img=>{img.loading='eager';await img.decode();return img.getAttribute('src')});
  assert.equal(page.url(), root);
  assert.equal(await fr.locator('body>.site-header').isVisible(),false);
  const icon=await preview('.game-info-menu a[aria-label="Patch Notes"] img');
  assert.equal(icon,'assets/ancient/images/neow/massive_scroll.webp');
  if(key==='cards'){
   const pictures=fr.locator('#card-BASH .synergy-images img');assert.equal(await pictures.count(),2);
   const art=await pictures.evaluateAll(nodes=>Promise.all(nodes.map(async n=>{n.loading='eager';await n.decode();return n.getAttribute('src')})));assert(art.every(f=>f.startsWith('assets/cards/images/ironclad/')));
   const colors=()=>fr.locator('#tools button:is([value=Power],[value=Rare])').evaluateAll(bs=>bs.map(b=>[getComputedStyle(b).color,getComputedStyle(b).boxShadow,getComputedStyle(b,'::after').color]));
   const [a,b]=await colors();assert.equal(a[0],'rgb(239, 200, 81)');assert.deepEqual(a,b);
   await fr.locator('#card-filter-type button[value=Power]').click();await fr.locator('#card-filter-rarity button[value=Rare]').click();await page.mouse.move(1,1);await page.waitForTimeout(330);const [c,d]=await colors();assert.deepEqual(c,d);
  }else if(key==='ancient'){
   for(const [owner,ids] of Object.entries(owners)){
    const btn=fr.locator('button[data-catalog-filter=ancient][value="'+owner+'"]');if(await btn.getAttribute('aria-pressed')!=='true')await btn.click();
    const seen=await fr.locator('.catalog-relic-card:visible').evaluateAll(rows=>rows.map(row=>row.dataset.relicId));assert.deepEqual(seen.sort(),ids.slice().sort());
    await preview('.catalog-relic-card:visible img[src^="assets/ancient/images/'+owner+'/"]');
   }
  }else if(key==='monster'){
   for(const region of ['Overgrowth','Underdocks','Hive','Glory']){
    const btn=fr.locator('.monster-filters button[value="'+region+'"]');if(await btn.getAttribute('aria-pressed')!=='true')await btn.click();
    await preview('.monster-region:visible img[src^="assets/monsters/images/'+region.toLowerCase()+'/"]');
   }
  }else if(key==='potion'||key==='relic'||key==='enchantments')await preview('main img[src^="assets/'+(key==='enchantments'?key:key+'s')+'/images/"]:visible');
  console.log(width,key,'ok');
 }
 assert.deepEqual(errors,[]);console.log(width,'all page icons, filters, scripts, images OK');await page.close();
}
}finally{await br.close()}})().catch(e=>{console.error(e);process.exitCode=1})