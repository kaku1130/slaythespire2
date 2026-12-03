process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const {normalize,references}=require('./content-links.cjs');
const sample='<p>Add <span style="color:gold">Shivs</span> and Souls. Soulbound.</p><script>const name="Shiv";</script>';
assert.equal(normalize(normalize(sample)),normalize(sample),'Normalization is stable');
assert.match(normalize(sample),/cards.html#card-SHIV/);
assert.match(normalize(sample),/cards.html#card-SOULBOUND/);
assert.ok(!normalize('<p>Gain 1 Buffer. Soulful.</p>').includes('<a'));
assert.equal(references('Strike','Ironclad')[0].entry.id,'STRIKE_IRONCLAD');
assert.deepEqual(references('Strikes and Defends'),[]);
assert.equal(normalize('<p><span>Strikes</span> and Defends.</p>'),'<p><span>Strikes</span> and Defends.</p>');
assert.equal(normalize('<p><a href="cards.html#card-DEFEND_IRONCLAD"><span>Defends</span></a></p>'),'<p><span>Defends</span></p>');
const source='<a class="catalog-untapped-link" href="https://sts2.untapped.gg/en/relics/colorless/akabeko">untapped.gg</a>';
assert.equal(normalize(source),source);
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},offline:true});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(10000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  const current=()=>page.frames().find(frame=>frame.parentFrame());
  async function select(label){
   await page.locator('.site-nav>a[aria-label="'+label+'"]').click();
   await page.waitForFunction(()=>document.querySelector('#main-content').getAttribute('aria-busy')==='false');
   return current();
  }
  let count=0;
  for(const label of ['Characters','Cards','Relics','Potions','Enchantments','Monster']){
   const frame=await select(label);
   await page.mouse.move(0,0);
   const underlined=await frame.locator('main a[href]').evaluateAll(nodes=>nodes.filter(node=>getComputedStyle(node).textDecorationLine.includes('underline')).map(node=>node.getAttribute('href')));
   assert.deepEqual(underlined,[],label+' links have no underline at rest');
   const links=await frame.locator('main a[href]').evaluateAll(nodes=>nodes.flatMap(node=>{
    const href=node.getAttribute('href');
    return /^(?:cards|relics|potions|enchantments)\.html#/.test(href)?[{href,target:node.target,rel:node.rel}]:[];
   }));
   for(const link of links){
    assert.equal(link.target,'_blank',label+': '+link.href);
    assert.ok(link.rel.includes('noopener'));
    const [file,hash]=link.href.split('#');
    assert.ok(fs.readFileSync(file,'utf8').includes('id="'+decodeURIComponent(hash)+'"'),'Valid target '+link.href);
   }
   assert.equal(await frame.locator('a a').count(),0,label+' has no nested links');
   assert.deepEqual(await frame.locator('main a').evaluateAll(nodes=>nodes.filter(node=>/^(Strikes|Defends)$/i.test(node.textContent.trim())).map(node=>node.textContent)),[],label+' keeps plural basic-card mentions unlinked');
   const externalReferences=await frame.locator('main a[href]').evaluateAll(nodes=>nodes.filter(node=>/^https?:.*\/(?:cards|relics|potions|enchantments)\//.test(node.href)&&!node.matches('.downloaded-card-source,.catalog-untapped-link,.catalog-spirebird-link')&&!/^Untapped\.gg|^untapped\.gg|^spirebird\.com/.test(node.textContent.trim())).map(node=>node.getAttribute('href')));
   assert.deepEqual(externalReferences,[],label+' references use local targets');
   count+=links.length;
   console.log('PASS '+label+': '+links.length+' valid internal resource links in homepage iframe');
  }
  // Real popup destinations must reveal even non-default pools and token cards.
  for(const [label,selector,id,query] of [
   ['Characters','#character-ironclad a[href="cards.html#card-ANGER"]','card-ANGER'],
   ['Enchantments','a[href="relics.html#KIFUDA"]','KIFUDA'],
   ['Relics','a[href="enchantments.html#enchantment-SHARP"]','enchantment-SHARP','Gnarled Hammer'],
   ['Relics','a[href="potions.html#POTION_SHAPED_ROCK"]','POTION_SHAPED_ROCK'],
   ['Potions','a[href="cards.html#card-SHIV"]','card-SHIV','Cunning Potion'],
   ['Cards','#card-BLADE_DANCE .card-related-resources a[href="cards.html#card-SHIV"]','card-SHIV','Blade Dance']
  ]){
   const frame=await select(label);
   if(label==='Characters')await frame.locator('.character-tile[data-character=ironclad] .character-tile-link').click();
   if(query)await frame.locator('#search').fill(query);
   if(label==='Relics'){
    const name=await frame.locator(selector).first().evaluate(link=>link.closest('.entry').querySelector('.relic-name-en').textContent);
    await frame.locator('#search').fill(name);
   }
   const link=frame.locator(selector).first();
   await link.waitFor({state:'visible'});
   await link.hover();
   assert.equal(await link.evaluate(node=>getComputedStyle(node).textDecorationLine),'underline','Hovered content link is underlined');
   const original=page.url();
   const popupPromise=page.waitForEvent('popup');
   await link.click();
   const popup=await popupPromise;
   popup.setDefaultTimeout(10000);
   await popup.waitForLoadState('load');
   assert.equal(decodeURIComponent(new URL(popup.url()).hash),'#'+id);
   await popup.locator('[id="'+id+'"]').waitFor({state:'visible'});
   const expectedName=await popup.locator('[id="'+id+'"]').evaluate(target=>target.querySelector('.card-detail[data-card-name-en]')?.dataset.cardNameEn||target.querySelector('.detail-name-en,.relic-name-en,.catalog-name-en')?.textContent.trim());
   assert.equal(await popup.locator('#search').inputValue(),expectedName,'Linked item name is in destination search');
   assert.equal(await popup.locator('#search').isVisible(),true,'Destination search remains visible');
   await popup.waitForFunction(()=>{const box=document.getElementById('search').getBoundingClientRect();return box.top>=0&&box.bottom<innerHeight;});
   assert.equal(page.url(),original);
   assert.ok(page.frames().includes(frame),'Original iframe stays open');
   if(id==='card-SHIV'){
    fs.mkdirSync('assets/cards/previews',{recursive:true});
    await popup.screenshot({path:'assets/cards/previews/internal-reference-shiv.png'});
    await popup.locator('#search').fill('Anger');
    await popup.locator('#card-ANGER').waitFor({state:'visible'});
    assert.equal(await popup.locator('.related-card-details').isVisible(),false,'Editing token search returns to catalog results');
   }
   await popup.close();
  }
  for(const width of [1366,390]){
   await page.setViewportSize({width,height:1000});
   const frame=await select('Cards');
   await frame.locator('#search').fill('Blade Dance');
   await frame.locator('#card-BLADE_DANCE .card-related-resources').waitFor({state:'visible'});
   await frame.locator('#card-BLADE_DANCE .card-related-resources').scrollIntoViewIfNeeded();
   fs.mkdirSync('assets/cards/previews',{recursive:true});
   await page.screenshot({path:'assets/cards/previews/internal-references-'+width+'.png'});
   await frame.evaluate(()=>{location.hash='card-SHIV';});
   await frame.waitForFunction(()=>document.getElementById('search').value==='Shiv'&&!document.querySelector('.related-card-details').hidden);
   await frame.waitForFunction(()=>{const box=document.getElementById('search').getBoundingClientRect();return box.top>=0&&box.bottom<innerHeight;});
   assert.equal(await frame.locator('#search').isVisible(),true,'Token search is visible in homepage iframe at '+width);
   await page.screenshot({path:'assets/cards/previews/internal-reference-search-'+width+'.png'});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS '+count+' internal links, six real popup destinations, source preservation and responsive related links.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
