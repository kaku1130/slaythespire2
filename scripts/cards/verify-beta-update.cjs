process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href);
 const f=page.frameLocator('#main-content>iframe');
 await f.locator('#card-scroll').waitFor();
 assert.equal(await f.locator('.card-beta-status').count(),144);
 for(const width of [1440,390]){
 await page.setViewportSize({width,height:1000});
 await f.locator('#card-filter-character button[value=Fool]').click();
 await f.locator('#search').fill('');
 assert.equal(await f.locator('section[data-pool=Fool] tr[data-id]').count(),91);
 assert.equal(await f.locator('section[data-pool=Fool] tr[data-id]:visible').count(),85);
 const card=f.locator('section[data-pool=Fool] tr[data-id]:visible').first();
 await card.locator('.detail-name-zh').click();
 await f.locator('#card-image-dialog[open]').waitFor();
 assert.match(await f.locator('#card-image-beta').innerText(),/New in beta/);
 assert(await f.locator('#card-image-preview').evaluate(i=>i.complete&&i.naturalWidth>0));
 await page.keyboard.press('Escape');
 await f.locator('#card-filter-character button[value=Necrobinder]').click();
 await f.locator('#search').fill('Neurosurge');
 await f.locator('#card-NEUROSURGE .detail-name-zh').click();
 assert.match(await f.locator('#card-image-beta').innerText(),/UPGRADED.*Gain[\s\S]*Draw 2 cards/);
 assert.equal(await f.locator('#card-image-beta .energy-resource-icon').count(),4);
 const bounds=await f.locator('#card-image-beta').boundingBox();assert(bounds.width<=width);
 await f.locator('#card-image-beta').scrollIntoViewIfNeeded();
 await page.screenshot({path:'assets/cards/previews/beta-details-'+width+'.png'});
 await page.keyboard.press('Escape');
 await f.locator('#search').fill('');
 }
 await page.locator('.site-nav>a[aria-label=Characters]').click();
 await f.locator('.character-tile').last().click();
 assert.equal(await f.locator('.fool-card').count(),91);
 assert.equal(await f.locator('.fool-card').evaluateAll(cards=>cards.filter(c=>!c.querySelector('p:last-child').textContent.trim()).length),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: index iframe desktop/mobile, 144 beta labels, Neurosurge resources, Fool 91 cards and character page.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
