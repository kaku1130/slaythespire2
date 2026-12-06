process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const tracked=require('node:child_process').execFileSync('git',['ls-files'],{encoding:'utf8'}).split(/\r?\n/);
for(const file of ['cards.html','characters.html','potions.html','relics.html']){
 assert.ok(tracked.includes(file),'Git must track exact lowercase filename for case-sensitive hosting: '+file);
}
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const context=await browser.newContext({offline:true,viewport:{width:1440,height:1000}});
  const page=await context.newPage();
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  for(const [character,id] of [['ironclad','HEADBUTT'],['silent','LEADING_STRIKE'],['regent','ASTRAL_PULSE'],['necrobinder','POKE'],['defect','COLD_SNAP']]){
   await page.locator('.site-nav>a[aria-label="Characters"]').click();
   const frame=page.frameLocator('iframe[data-page="builds"]');
   await frame.locator('.character-tile[data-character="'+character+'"] .character-tile-link').click();
   const popupPromise=page.waitForEvent('popup');
   await frame.locator('#character-'+character+' a[href="cards.html#card-'+id+'"]').first().click();
   const popup=await popupPromise;
   await popup.waitForLoadState('load');
   assert.equal(new URL(popup.url()).hash,'#card-'+id);
   await popup.locator('#card-'+id).waitFor({state:'visible'});
   assert.equal(await frame.locator('#character-'+character).isVisible(),true,'Source character remains open');
   console.log('PASS homepage → '+character+' → '+id);
   await popup.close();
  }
  fs.mkdirSync('assets/characters/previews',{recursive:true});
  await page.screenshot({path:'assets/characters/previews/character-card-links.png'});
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
