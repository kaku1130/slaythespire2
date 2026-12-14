process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const [width,height,touch] of [[1440,1000,false],[390,844,true],[844,390,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href);
  await page.locator('.site-nav>a[aria-label=Cards]').click();
  const f=page.frameLocator('iframe[data-page=cards]');
  await f.locator('#card-scroll .downloaded-card-image').first().waitFor();
  const ids=await f.locator('#card-scroll tr:not([hidden])').evaluateAll(rows=>rows.filter(row=>row.querySelector('.downloaded-card-image')&&row.getClientRects().length).map(row=>row.id));
  const first=f.locator('#'+ids[0]);
  await first.locator('.downloaded-card-image:not([hidden])').last().click();
  const dialog=f.locator('#card-image-dialog[open]');await dialog.waitFor();
  const next=dialog.locator('[data-card-image-step="1"]'),previous=dialog.locator('[data-card-image-step="-1"]');
  for(let i=1;i<=3;i++){await next.click();assert.equal(await dialog.getAttribute('data-card-id'),ids[i]);}
  for(let i=2;i>=0;i--){await previous.click();assert.equal(await dialog.getAttribute('data-card-id'),ids[i]);}
  await previous.click();assert.equal(await dialog.getAttribute('data-card-id'),ids.at(-1));
  await next.click();assert.equal(await dialog.getAttribute('data-card-id'),ids[0]);
  await dialog.locator('.card-image-versions figure:visible img').first().click();
  await page.locator('.site-nav>a[aria-label=Potions]').click();
  const potions=page.frameLocator('iframe[data-page=potion]'),search=potions.locator('#search');await search.waitFor();
  assert.equal(await search.getAttribute('autocomplete'),'off');assert.equal(await search.getAttribute('list'),null);
  await search.fill('zzzznomatch');await potions.locator('#empty:visible').waitFor();
  await potions.locator('.search-clear').click();assert.equal(await search.inputValue(),'');
  await potions.locator('.entry.potion:visible').first().waitFor();assert.deepEqual(errors,[]);
  console.log('PASS '+width+': arrows advance per card, reverse and wrap from either image; potion autocomplete disabled and search works through homepage.');
  await page.close();
 }}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
