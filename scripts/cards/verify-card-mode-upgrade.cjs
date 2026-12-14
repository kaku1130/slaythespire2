process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const [width,height,touch] of [[1440,1000,false],[768,1024,true],[390,844,true],[844,390,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch}),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href);await page.locator('.site-nav>a[aria-label=Cards]').click();
  const f=page.frameLocator('iframe[data-page=cards]'),card=f.locator('#card-BASH [data-catalog-layout]');await card.waitFor();
  const plus=card.locator('[data-card-upgrade-toggle]'),name=card.locator('.downloaded-card-primary-name');
  const nameColor=await name.evaluate(e=>getComputedStyle(e).color);
  assert.equal((await plus.textContent()).trim(),'+');assert.equal(await plus.evaluate(e=>getComputedStyle(e).color),'rgb(127, 255, 0)');
  assert.equal(await f.locator('[data-card-preview-open],[data-card-preview-close]').count(),0);
  await plus.click();assert.equal(await card.getAttribute('data-effect-version'),'upgraded');assert.equal(await plus.getAttribute('aria-pressed'),'true');
  assert.equal(await f.locator('#card-image-dialog').getAttribute('open'),null);assert.equal(await name.evaluate(e=>getComputedStyle(e).color),nameColor);
  await card.locator('.downloaded-card-image:not([hidden])').click();const dialog=f.locator('#card-image-dialog[open]');await dialog.waitFor();
  assert.equal(await dialog.locator('.card-image-versions figure:visible').count(),2);
  assert.equal(await dialog.locator('[data-preview-upgrade-toggle]').count(),0);
  assert.deepEqual(await dialog.locator('.card-image-versions figure:visible').evaluateAll(fs=>fs.map(f=>f.getAttribute('aria-label'))),['升級前','升級後']);
  await dialog.locator('.card-image-versions figure:visible img').first().click();await dialog.waitFor({state:'hidden'});
  assert.equal(await card.getAttribute('data-effect-version'),'upgraded');assert(await card.locator('.downloaded-card-image:not([hidden])').isVisible());
  await f.locator('#card-filter-character button[value=Other]').click();await f.locator('#search').fill('DAZED');
  const unplayable=f.locator('#card-DAZED [data-catalog-layout]');assert.equal(await unplayable.locator('[data-card-upgrade-toggle]').count(),0);
  await unplayable.locator('.downloaded-card-image:not([hidden])').click();await dialog.waitFor();assert.equal(await dialog.locator('.card-image-versions figure:visible').count(),1);
  await dialog.locator('.card-image-versions figure:visible img').click();await dialog.waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);await page.close();console.log('PASS '+width+': preview shows base and upgrade without plus; list upgrades, artwork mode switch and non-upgradeable cards preserved.');
 }}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
