process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const [width,height,touch] of [[1440,1000,false],[768,1024,true],[390,844,true],[844,390,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch}),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href);
  await page.locator('.site-nav>a[aria-label=Cards]').click();const f=page.frameLocator('iframe[data-page=cards]');
  const type=f.locator('#card-filter-type'),rarity=f.locator('#card-filter-rarity');await type.waitFor();
  assert(await rarity.isVisible());assert.equal(await f.locator('#tools .card-filter-row>span:text-is("TYPE"),#tools .card-filter-row>span:text-is("RARITY")').count(),0);assert.equal(await f.locator('#card-scroll .card-metadata-filters').count(),0);
  assert.equal(await type.locator('button').count(),3);assert.equal(await rarity.locator('button').count(),3);
  async function visibleRows(){return f.locator('#card-scroll tbody tr:not([hidden])').evaluateAll(rows=>rows.map(r=>({type:r.dataset.type,rarity:r.dataset.rarity})));}
  await type.locator('button[value=Skill]').click();let rows=await visibleRows();assert(rows.length>0&&rows.every(r=>r.type==='Skill'));
  await rarity.locator('button[value=Common]').click();rows=await visibleRows();assert(rows.length>0&&rows.every(r=>r.type==='Skill'&&r.rarity==='Common'));
  await type.locator('button[value=Skill]').click();rows=await visibleRows();assert(rows.length>0&&rows.every(r=>r.rarity==='Common'));assert.equal(await type.locator('button[value=Skill]').getAttribute('aria-pressed'),'false');
  await rarity.locator('button[value=Common]').click();
  rows=await visibleRows();assert(rows.some(r=>r.rarity==='Basic'),'Starter cards remain without rarity selection');
  const card=f.locator('#card-scroll tbody tr:not([hidden]) [data-catalog-layout]').first();assert.equal(await card.locator('[data-card-upgrade-toggle]:visible').count(),width===390||width===844?0:1);assert.equal(await card.locator('.downloaded-card-image:not([hidden])').count(),width===390||width===844?2:1);
  await type.locator('button[value=Attack]').click();await rarity.locator('button[value=Rare]').click();rows=await visibleRows();assert(rows.length>0&&rows.every(r=>r.type==='Attack'&&r.rarity==='Rare'));
  assert(await f.locator('#tools').evaluate(e=>getComputedStyle(e).position==='static'&&e.scrollWidth<=e.clientWidth+1));
  await f.locator('#card-scroll tbody tr:not([hidden]) .downloaded-card-image:not([hidden])').first().click();
  const dialog=f.locator('#card-image-dialog[open]');await dialog.waitFor();
  assert(await dialog.locator('#tools').isVisible());assert.equal(await f.locator('#tools').count(),1);assert.equal(await dialog.locator('#tools').evaluate(e=>getComputedStyle(e).position),'static');
  await dialog.evaluate(e=>e.scrollTop=300);assert((await dialog.locator('#tools').boundingBox()).y<0,'menu scrolls with preview');await dialog.evaluate(e=>e.scrollTop=0);
  await type.locator('button[value=Attack]').click();assert(await dialog.isVisible());assert.equal(await type.locator('button[value=Attack]').getAttribute('aria-pressed'),'false');await type.locator('button[value=Attack]').click();
  const layout=await dialog.evaluate(d=>({top:d.getBoundingClientRect().top,height:d.getBoundingClientRect().height,viewport:innerHeight,overflow:d.scrollWidth>d.clientWidth+1}));
  assert(Math.abs(layout.top)<1&&Math.abs(layout.height-layout.viewport)<1&&!layout.overflow,JSON.stringify(layout));
  await dialog.locator('.card-image-versions figure:visible img').first().click();await dialog.waitFor({state:'hidden'});
  assert(await f.locator('main>#tools').isVisible());assert.equal(await f.locator('.card-preview-tools-home').count(),0);assert.equal(await type.locator('button[value=Attack]').getAttribute('aria-pressed'),'true');assert.equal(await rarity.locator('button[value=Rare]').getAttribute('aria-pressed'),'true');
  assert.deepEqual(errors,[]);await page.close();console.log('PASS '+width+': three rarity options, unrestricted Starter cards, responsive list images, working scrolling preview menu and restored list menu.');
 }}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
