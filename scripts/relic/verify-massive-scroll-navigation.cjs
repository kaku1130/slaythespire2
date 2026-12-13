process.chdir(require('node:path').resolve(__dirname,'../..'));
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(pathToFileURL(path.resolve('index.html')).href);
   assert.equal(await page.locator('.site-nav>a').count(),6);
   assert.equal(await page.locator('.site-nav>a[aria-label=Enchantments]').count(),0);
   await page.locator('.site-nav>a[aria-label=Ancient]').click();
   const root=page.frameLocator('iframe[data-page=ancient]');
   const scroll=root.locator('#MASSIVE_SCROLL');
   await scroll.waitFor({state:'visible'});
   assert.equal(await scroll.locator('.relic-role-rate img').count(),6);
   assert.equal(await scroll.locator('dd[data-missing=true]').count(),6);
   await scroll.locator('.relic-role-rate img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
   await scroll.scrollIntoViewIfNeeded();
   const bounds=await scroll.locator('.relic-role-rate img').evaluateAll(imgs=>imgs.map(img=>{const r=img.getBoundingClientRect();return {w:r.width,h:r.height,y:r.y};}));
   assert(bounds.every(r=>r.w>0&&r.h>0));
   assert.equal(new Set(bounds.map(r=>Math.round(r.y))).size,1);
   assert(await root.locator('main').evaluate(el=>el.scrollWidth<=el.clientWidth));
   await page.screenshot({path:'assets/ancient/previews/massive-scroll-'+width+'.png'});
   if(width===1440){
    await page.locator('.game-info-dropdown>summary').click();
    await page.locator('.game-info-menu a[aria-label=Enchantments]').click();
    await page.frameLocator('iframe[data-page=enchantments]').locator('.enchantment-section').first().waitFor();
    assert.equal(await page.locator('.game-info-menu a[aria-label=Enchantments]').getAttribute('aria-current'),'page');
    assert.equal(await page.locator('.game-info-dropdown').getAttribute('open'),null);
    await page.locator('.site-nav>a[aria-label=Ancient]').click();
    assert.equal(await page.locator('.game-info-menu a[aria-label=Enchantments]').getAttribute('aria-current'),null);
   }else assert.equal(await page.locator('.game-info-dropdown').isVisible(),false);
   assert.deepEqual(errors,[]);
   await page.close();
  }
  for(const file of ['ancient','cards','relics','potions','enchantments','monsters','events']){
   const html=fs.readFileSync(file+'.html','utf8');
   const nav=html.match(/<nav class="site-nav"[\s\S]*?<\/nav>/)[0];
   assert.equal((nav.split('<details')[0].match(/<a /g)||[]).length,6,file);
   assert(nav.includes('aria-label="Enchantments" href="enchantments.html"'),file);
  }
  console.log('PASS: homepage desktop/mobile Massive Scroll icons, six category links, Game Info Enchantments iframe navigation, current state, and all generated headers.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
