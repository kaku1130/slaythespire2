process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {parse}=require('./sync-untapped-patch.cjs');
const catalog=require('../../data/relics/catalog.json'),snapshot=require('../../data/relics/source/untapped-v0.115.0.json'),audit=require('../../data/relics/patch-audit.json');
const node=(tag,props,key=null)=>['$',tag,key,props];
const fixture=node('$Lrelic',{className:'hashed_relic hashed_statsRelic',href:'/en/relics/colorless/test?patch=v0.115.0',children:[
 node('$Limage',{src:'https://example.test/test.png'}),node('h3',{children:'Test'}),node('div',{className:'hashed_details',children:[node('span',{children:'Colorless'}),node('span',{children:'Common'})]}),
 node('p',{className:'hashed_description',children:[node('span',{children:'Gain '}),node('$Limage',{src:{src:'/energy.png'},alt:'Colorless Energy'}),node('$Limage',{src:'/star.png',alt:'Star'}),node('span',{children:' '}),node('$Ltooltip',{children:[node('span',{className:'hashed_keyword',children:'Vigor'}),node('span',{dangerouslySetInnerHTML:{__html:'Tooltip must not enter the effect.'}})]}),node('span',{children:'.'})]})
]},'TEST');
const flight='0:'+JSON.stringify({page:1,totalPages:1,scope:node('p',{children:'1 Total Relics'}),children:fixture})+'\n';
const parsed=parse('<script>self.__next_f.push('+JSON.stringify([1,flight])+')</script>');
assert.equal(parsed.items[0].description,'Gain <e/><s/> Vigor.');assert.deepEqual(parsed.items[0].parts.filter(p=>p.resource).map(p=>p.resource),['energy','star']);
assert.equal(catalog.version,'v0.115.0');assert.equal(catalog.items.length,314);assert.equal(audit.added.length,8);assert.deepEqual(audit.removed,[]);
const references=new Map(snapshot.pages.filter(p=>p.locale==='en').flatMap(p=>p.items.map(i=>[i.id,i]))),assets=require('../index/data-assets.cjs').load();
for(const item of catalog.items){assert.equal(item.descEn,references.get(item.id).description);assert.equal(new URL(item.sourceEn).searchParams.get('patch'),catalog.version);assert(fs.existsSync(assets[item.imagePath]),item.id+' image');}
assert.equal(catalog.items.find(i=>i.id==='DIVINE_RIGHT').descEnParts.filter(p=>p.resource==='star').length,3);
assert.equal(catalog.items.find(i=>i.id==='FAKE_ANCHOR').descEn,'Start each combat with 4 Block.');
const embedded={window:{}};vm.runInNewContext(fs.readFileSync('assets/index/index-pages.js','utf8'),embedded);
for(const [key,file] of [['relic','relics.html'],['ancient','ancient.html']])assert.equal(embedded.window.sitePages[key].html,fs.readFileSync(file,'utf8'));
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:1000},isMobile:width===390,hasTouch:width===390}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href);await page.locator('.site-nav>a[aria-label=Relics]').click();
  const relics=page.frameLocator('iframe[data-page=relic]');await relics.locator('#search').waitFor();assert.equal(await relics.locator('.catalog-relic-card').count(),212);
  await relics.locator('#relic-filter-category button[value=Event]').click();
  for(const added of audit.added){const card=relics.locator('[data-relic-id='+added.id+']');assert(await card.isVisible(),added.id);assert.equal(await card.locator('.relic-ancient-rates').count(),0);await card.locator('.relic-icon-row img').evaluateAll(images=>{for(const img of images)img.loading="eager";return Promise.all(images.map(img=>img.decode()));});assert((await card.locator('p[lang=en]').innerText()).trim().length>0);}
  await relics.locator('#search').fill('Obsidian Vice');await relics.locator('[data-relic-id=BATH_ROBES]').waitFor({state:'hidden'});assert.equal(await relics.locator('.catalog-relic-card:visible').count(),1);
  await relics.locator('#search').fill('Bath');await relics.locator('[data-relic-id=BATH_ROBES]:visible').waitFor();assert.equal(await relics.locator('.catalog-relic-card:visible').count(),2);await page.screenshot({path:'assets/relics/previews/patch-v0.115.0-'+width+'.png'});
  assert(await relics.locator('body').evaluate(e=>e.scrollWidth<=innerWidth+1));
  assert.equal(await relics.locator('[data-relic-id=DIVINE_RIGHT] .star-resource-icon').count(),3);
  await page.locator('.site-nav>a[aria-label=Ancient]').click();const ancient=page.frameLocator('iframe[data-page=ancient]');await ancient.locator('#search').waitFor();assert.equal(await ancient.locator('.catalog-relic-card').count(),102);
  assert.equal(await ancient.locator('[data-relic-id=DIVINE_RIGHT]').count(),0);
  assert(await ancient.locator('body').evaluate(e=>e.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await page.close();
  console.log('PASS '+width+': homepage shows 212 relics + 102 ancient relics; eight new event relics, art, search, resource icons and responsive layout.');
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
