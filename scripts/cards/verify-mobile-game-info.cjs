process.chdir(require('node:path').resolve(__dirname,'../..'));
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 for(const [width,height,mobile] of [[390,1000,true],[844,390,true],[1440,1000,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  assert.equal(await page.locator('.site-nav>a:visible').count(),mobile?4:6);
  const menu=page.locator('.game-info-dropdown');assert(await menu.isVisible());await menu.locator('summary').click();
  for(const label of ['Monster','Events'])assert.equal(await menu.locator('a[aria-label='+label+']').isVisible(),mobile);
  if(mobile){
   for(const [label,key,selector] of [['Monster','monster','.monster-card'],['Events','event','.event-card']]){
    if(!await menu.evaluate(element=>element.open))await menu.locator('summary').click();
    await menu.locator('a[aria-label='+label+']').click();
    await page.frameLocator('iframe[data-page='+key+']').locator(selector).first().waitFor();
    assert.equal(await menu.locator('a[aria-label='+label+']').getAttribute('aria-current'),'page');
    assert.equal(await menu.evaluate(element=>element.open),false);
   }
   await menu.locator('summary').click();
  }
  assert(await page.locator('.site-nav').evaluate(element=>element.scrollWidth<=element.clientWidth));
  const bounds=await menu.locator('.game-info-menu').boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=width);
  fs.mkdirSync('assets/index/previews',{recursive:true});await page.screenshot({path:'assets/index/previews/mobile-game-info-'+width+'.png'});
  assert.deepEqual(errors,[]);await page.close();console.log('PASS '+width+'x'+height+': navigation layout, Game Info items and embedded page switching.');
 }
}finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
