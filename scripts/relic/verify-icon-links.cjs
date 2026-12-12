process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 for(const width of [1440,390]){
 const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage();page.setDefaultTimeout(10000);
 // Observe the real popup URL without relying on the external site's availability.
 await context.route('https://sts2.untapped.gg/**',route=>route.fulfill({contentType:'text/html',body:'<title>Relic destination</title>'}));
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 for(const [label,key]of [['Ancient','ancient'],['Relics','relic']]){
 await page.locator('.site-nav>a[aria-label='+label+']').click();const root=page.frameLocator('iframe[data-page='+key+']');await root.locator('#main-content[data-relic-sort]').waitFor();
 const state=()=>root.locator('#main-content').getAttribute('data-relic-sort-role');
 assert.equal(await root.locator('.relic-image-link').count(),await root.locator('.catalog-relic-card').count());
 const before=await state(),link=root.locator('.catalog-relic-card:visible .relic-image-link').first(),href=await link.getAttribute('href');
 const opened=page.waitForEvent('popup');await link.locator('img').click();const popup=await opened;await popup.waitForLoadState();assert.equal(popup.url(),href);assert.equal(await state(),before);await popup.close();
 await root.locator('.catalog-relic-card:visible .relic-name-en').first().click();assert.equal(await state(),before,'Card text must not toggle sorting');
 const button=root.locator('.relic-rate-sort:visible').first(),role=await button.getAttribute('data-relic-sort-role');await button.click();assert.equal(await state(),before===role?'':role);await button.click();assert.equal(await state(),before===role?role:'');
 console.log('PASS '+width+' '+label+': image opens correct popup; other card clicks preserve sorting; role buttons toggle.');
 }
 await context.close();
 }
 }finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1});
