process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const snapshot=require('../../data/cards/spirenet-synergy-pairs.json');
const names=new Map(require('../../data/cards/cards-zh-TW.json').cards.map(c=>[c.id,c.name]));
const englishNames=new Map(require('../../data/cards/cards-source.json').map(c=>[c.id,c.name]));
const roles=['ironclad','silent','regent','necrobinder','defect','fool'];
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const width of [1440,768,390,844]){
  const page=await browser.newPage({viewport:{width,height:width===844?390:1000},isMobile:width!==1440,hasTouch:width!==1440}),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href);
  await page.locator('.site-nav>a[aria-label=Cards]').click();
  const root=page.frameLocator('iframe[data-page=cards]');await root.locator('#card-BASH [data-card-preview-open]').click();
  const panel=root.locator('#card-image-synergy-top20');await panel.waitFor();
  assert.equal(await root.locator('#card-scroll .synergy-top20').count(),0);
  const groups=await panel.locator('.synergy-role-group').evaluateAll(groups=>groups.map(g=>({role:g.dataset.synergyRole,visible:!g.hidden&&getComputedStyle(g).display!=='none',rows:[...g.querySelectorAll('li')].map(li=>({ids:li.dataset.synergyCards,text:[...li.querySelectorAll('.synergy-pair-zh [data-synergy-card]')].map(b=>b.textContent).join(' + '),english:[...li.querySelectorAll('.synergy-pair-en [data-synergy-card]')].map(b=>b.textContent).join(' + '),englishVisible:getComputedStyle(li.querySelector('.synergy-pair-en')).display!=='none'})),overflow:g.scrollWidth>g.clientWidth+1})));
  assert.deepEqual(groups.map(g=>g.role),roles);
  for(const group of groups){assert(group.visible&&!group.overflow);assert.equal(group.rows.length,20);group.rows.forEach((row,i)=>{
   const pair=snapshot.roles[group.role].pairs[i];assert.equal(row.ids,pair.cardIds.join('|'));assert.equal(row.text,pair.cardIds.map(id=>names.get(id)).join(' + '));
   assert.equal(row.english,pair.cardIds.map(id=>englishNames.get(id)).join(' + '));
   assert.equal(row.englishVisible,width===1440);
  });}
  const fool=panel.locator('.synergy-role-group[data-synergy-role=fool]');
  await fool.scrollIntoViewIfNeeded();await fool.locator('img').evaluate(img=>img.decode());
  const target=fool.locator('.synergy-pair-zh [data-synergy-card]').first(),id=await target.getAttribute('data-synergy-card');
  assert.match(await target.getAttribute('href'),/^https:\/\//);assert.equal(await target.getAttribute('target'),'_blank');assert.equal(await root.locator('#card-image-dialog').getAttribute('data-card-id'),'card-BASH');
  assert.equal(await panel.locator('.synergy-role-group:visible').count(),6);
  fs.mkdirSync('assets/cards/previews',{recursive:true});await panel.scrollIntoViewIfNeeded();
  await page.screenshot({path:'assets/cards/previews/six-role-synergies-'+width+'.png'});
  await page.keyboard.press('Escape');
  await root.locator('#card-filter-character button[value=Silent]').click();await root.locator('#search').fill('NEUTRALIZE');
  await root.locator('#card-NEUTRALIZE [data-card-preview-open]').click();
  const reviews=await root.locator('#card-image-ratings').innerText();assert.match(reviews,/涅奧/);assert.doesNotMatch(reviews,/從 New/);
  assert.equal(await panel.locator('.synergy-role-group:visible').count(),6);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS '+width+': six ordered roles, 120 Chinese pairs, cross-role previews and Neutralize Neow translation.');
 }}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
