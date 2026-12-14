process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const [width,height,touch] of [[1440,1000,false],[768,1024,true],[390,844,true],[844,390,true]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch}),page=await context.newPage(),errors=[];
  await context.route('https://sts2.untapped.gg/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<title>Card source</title>'}));
  page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href);
  await page.locator('.site-nav>a[aria-label=Cards]').click();const f=page.frameLocator('iframe[data-page=cards]');
  const card=f.locator('#card-BASH [data-catalog-layout]');await card.waitFor();
  const source=card.locator('a.detail-name-zh'),icon=card.locator('[data-card-preview-open]');
  assert.match(await source.getAttribute('href'),/^https:\/\/sts2\.untapped\.gg\/en\/cards\//);
  assert.equal(await source.getAttribute('target'),'_blank');
  assert(await icon.evaluate(b=>{const r=b.getBoundingClientRect(),n=b.parentElement.querySelector('.detail-name-zh').getBoundingClientRect();return r.width===36&&r.height===36&&r.left>=n.right;}));
  async function sourceClick(link){const href=await link.getAttribute('href');const opened=context.waitForEvent('page');await link.click();const popup=await opened;await popup.waitForLoadState('domcontentloaded');assert.equal(popup.url(),href);await popup.close();}
  await sourceClick(source);assert.equal(await f.locator('#card-image-dialog').getAttribute('open'),null);
  await card.locator('.downloaded-card-image:not([hidden])').click();assert.equal(await card.getAttribute('data-effect-version'),'upgraded');
  assert.equal(await f.locator('#card-image-dialog').getAttribute('open'),null);
  await icon.press('Enter');const dialog=f.locator('#card-image-dialog[open]');await dialog.waitFor();
  assert.equal(await dialog.getAttribute('data-card-id'),'card-BASH');
  await sourceClick(dialog.locator('.preview-title-name'));assert.equal(await dialog.getAttribute('data-card-id'),'card-BASH');
  const synergy=dialog.locator('.synergy-pair-zh a[data-synergy-card]').first();
  await sourceClick(synergy);assert.equal(await dialog.getAttribute('data-card-id'),'card-BASH');
  const review=dialog.locator('.preview-card-reference').first();await sourceClick(review);assert.equal(await dialog.getAttribute('data-card-id'),'card-BASH');
  await page.keyboard.press('Escape');await icon.scrollIntoViewIfNeeded();
  fs.mkdirSync('assets/cards/previews',{recursive:true});await page.screenshot({path:'assets/cards/previews/list-preview-magnifier-'+width+'.png'});
  assert.deepEqual(errors,[]);await context.close();console.log('PASS '+width+': right magnifier previews; title, synergy and review names open source websites; card artwork toggles upgrades.');
 }}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
