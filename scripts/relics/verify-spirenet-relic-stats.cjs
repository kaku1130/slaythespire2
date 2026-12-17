process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');const {pathToFileURL}=require('node:url');
const snapshot=require('../../data/relics/spirenet-relic-stats.json'),relics=require('../../data/relics/catalog.json').items;
const categoryOf=require('./relic-category.cjs'),{owners}=require('../ancient/ancient-relics.cjs');
const roles=['ironclad','silent','regent','necrobinder','defect','fool'];
const own=(relic,role)=>!roles.includes(relic.pool.toLowerCase())||relic.pool.toLowerCase()===role;
const expected=(category,role,owner)=>relics.filter(relic=>(category==='Starter'||own(relic,role))&&((categoryOf(relic)===category&&(!owner||owners.get(relic.id)===owner))||(relic.rarity==='Starter'&&relic.pool.toLowerCase()===role))).map(relic=>relic.id).sort();
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
for(const width of [1440,390]){
 const context=await browser.newContext({viewport:{width,height:1100},hasTouch:width===390,isMobile:width===390});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(path.resolve('index.html')).href);await page.locator('.site-nav>a[aria-label=Relics]').click();const root=page.frameLocator('iframe[data-page=relic]');await root.locator('.relic-sorted-catalog>.catalog-relic-card:visible').first().waitFor();
 const state=()=>root.locator('#main-content').getAttribute('data-relic-sort-role');assert.equal(await state(),'ironclad');
 assert.equal(await root.locator('#relic-filter-pool').count(),0);assert.equal(await root.locator('.relic-rate-sort-status').count(),0);
 assert.deepEqual(await root.locator('#relic-filter-category button').evaluateAll(buttons=>buttons.map(b=>b.value)),['Ancient','Shop','Event','Starter']);
 const icons=await root.locator('#relic-filter-category button img').evaluateAll(images=>images.map(img=>img.getAttribute('src')));assert.deepEqual(icons,['assets/ancient/icons/neow.webp','assets/relics/icons/categories/shop.png','assets/relics/icons/categories/event.png','assets/relics/images/ironclad/burning_blood.webp']);await root.locator('#relic-filter-category img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
 const records=await root.locator('.catalog-relic-card[data-relic-id]').evaluateAll(cards=>cards.map(card=>({id:card.dataset.relicId,pool:card.dataset.pool,metrics:[...card.querySelectorAll('.relic-rate-metric')].map(metric=>({metric:metric.dataset.metric,label:metric.querySelector('h3').textContent,roles:[...metric.querySelectorAll('.relic-role-rate')].map(row=>({role:row.dataset.role,text:row.querySelector('dd').textContent,rate:row.querySelector('dd').getAttribute('data-rate'),button:!!row.querySelector('button')}))}))})));
 assert.equal(records.length,306);const totals={ancient:0,shop:0};
 for(const record of records){const relic=relics.find(r=>r.id===record.id),category=categoryOf(relic),metric=['Ancient','Event'].includes(category)?'ancient':category==='Shop'?'shop':null,key=metric==='ancient'?'ancientPickRate':'shopAffordBuyRate';const present=metric&&Object.values(snapshot.roles).some(role=>Number.isFinite(role.relics[record.id]?.[key]));assert.equal(record.metrics.length,present?1:0,'Hide unavailable metrics '+record.id);for(const group of record.metrics){assert.equal(group.metric,metric);assert.equal(group.label,metric==='shop'?'Buy':'Pick');assert.deepEqual(group.roles.map(r=>r.role),roles);for(const row of group.roles){const value=snapshot.roles[row.role]?.relics[record.id]?.[key];assert.equal(row.text,Number.isFinite(value)?(value*100).toFixed(1)+'%':'');assert.equal(row.rate,Number.isFinite(value)?String(value):null);assert(row.button);if(Number.isFinite(value))totals[metric]++;}}}
 assert.deepEqual(totals,{ancient:505,shop:585});
 const fool=root.locator('.catalog-relic-card[data-pool=Fool]');assert.equal(await fool.count(),9);assert.equal(await fool.locator('.relic-ancient-rates').count(),0);await fool.locator('.relic-icon-row img').evaluateAll(async images=>{for(const img of images)img.loading='eager';await Promise.all(images.map(img=>img.decode()));});
 async function visibleIds(){return(await root.locator('.catalog-relic-card:visible').evaluateAll(cards=>cards.map(c=>c.dataset.relicId))).sort();}
 async function chooseCategory(category){await root.locator('#relic-filter-category button[value='+category+']').click();assert.equal(await root.locator('#relic-filter-category button[aria-pressed=true]').count(),1);assert.deepEqual(await visibleIds(),expected(category,await state()));}
 for(const category of ['Ancient','Shop','Event','Starter'])await chooseCategory(category);
 await chooseCategory('Ancient');const rows=await root.locator('.relic-ancient-menu button').evaluateAll(buttons=>new Set(buttons.map(b=>Math.round(b.getBoundingClientRect().top))).size);assert.equal(rows,width===1440?1:2);
 await root.locator('[data-catalog-filter=ancient][value=neow]').click();assert.deepEqual(await visibleIds(),expected('Ancient','ironclad','neow'));
 for(const category of ['Ancient','Shop']){
  await chooseCategory(category);const metric=category==='Ancient'?'ancient':'shop';
  for(const role of roles){
   await root.locator('.catalog-relic-card:visible [data-relic-sort-metric='+metric+'][data-relic-sort-role='+role+']').first().click();assert.equal(await state(),role);assert.deepEqual(await visibleIds(),expected(category,role));
   const sorted=await root.locator('.relic-sorted-catalog>.catalog-relic-card:visible').evaluateAll((cards,{metric,role})=>cards.map(card=>card.querySelector('[data-metric="'+metric+'"] [data-role="'+role+'"] dd')?.getAttribute('data-rate')??null),{metric,role});
   let missing=false,last=Infinity;for(const raw of sorted){if(raw===null){missing=true;continue;}assert(!missing);assert(Number(raw)<=last);last=Number(raw);}
   const selected=root.locator('.catalog-relic-card:visible [data-relic-sort-metric='+metric+'][data-relic-sort-role='+role+']').first();assert.equal(await selected.getAttribute('aria-pressed'),'true');assert.equal(await selected.evaluate(el=>getComputedStyle(el,'::after').content),'"✓"');
  }
  console.log('PASS homepage '+width+' '+category+': all six roles sort, exclude other exclusive relics, and include own starters');
 }
 // Persist both the character and category through a full homepage reload.
 await root.locator('.catalog-relic-card:visible [data-relic-sort-metric=shop][data-relic-sort-role=silent]').first().click();await page.reload();await page.locator('.site-nav>a[aria-label=Relics]').click();await root.locator('#main-content[data-relic-sort="shop-silent"]').waitFor();assert.equal(await state(),'silent');assert.deepEqual(await visibleIds(),expected('Shop','silent'));
 const checked=root.locator('.catalog-relic-card:visible [data-relic-sort-role=silent][data-relic-sort-metric=shop]').first();assert.equal(await checked.getAttribute('aria-pressed'),'true');
 await root.locator('#search').fill('"Happy Flower"');await page.waitForFunction(()=>document.querySelector('iframe[data-page=relic]').contentDocument.querySelectorAll('.catalog-relic-card:not([hidden])').length===1);assert.deepEqual(await visibleIds(),['HAPPY_FLOWER']);
 await root.locator('#search').fill('');await page.waitForFunction(()=>document.querySelector('iframe[data-page=relic]').contentDocument.querySelectorAll('.catalog-relic-card:not([hidden])').length>100);
 // Links to another character's private relic automatically select that character.
 await root.locator('#main-content').evaluate(()=>{location.hash='OCARINA';});await page.waitForFunction(()=>document.querySelector('iframe[data-page=relic]').contentDocument.querySelectorAll('.catalog-relic-card:not([hidden])').length===1);assert.equal(await state(),'fool');assert.deepEqual(await visibleIds(),['OCARINA']);
 await chooseCategory('Shop');assert.deepEqual(await visibleIds(),expected('Shop','fool'));
 fs.mkdirSync('assets/relics/previews',{recursive:true});await page.screenshot({path:'assets/relics/previews/fool-relics-'+width+'.png'});
 assert.deepEqual(errors,[]);console.log('PASS homepage '+width+': 306 relics, 9 Fool relics, 1090 source rates; remembered sort, hidden missing stats, icons, submenus and deep links');await context.close();
}
}finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
