process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const {urls}=require('../../data/cards/wiki-links.json');
const {content}=require('./card-wiki-sections.cjs');
const images=require('../../data/cards/downloaded-card-images.json').cards;
const cards=require('../../data/cards/english-details.json').cards;
const home=pathToFileURL(path.resolve('index.html')).href;
// Validate every local link, including references inside multiplayer-only templates.
const catalogs=new Map();
for(const [tag,file,anchor] of fs.readFileSync('cards.html','utf8').matchAll(/<a class="card-synergy-link"[^>]*href="([a-z-]+\.html)(?:#([^"]+))?"[^>]*>/g)){
  assert(tag.includes('target="_blank"')&&tag.includes('rel="noopener noreferrer"'),tag);
  if(!catalogs.has(file)){
    const html=fs.readFileSync(file,'utf8');
    const ids=new Set(Array.from(html.matchAll(/\sid="([^"]+)"/g),m=>m[1]));
    for(const [,name] of html.matchAll(/data-catalog-filter="ancient" value="([^"]+)"/g))ids.add('ancient-'+name);
    catalogs.set(file,ids);
  }
  if(!anchor)continue;
  assert(catalogs.get(file).has(anchor),file+'#'+anchor);
}
assert(catalogs.has('cards.html')&&catalogs.has('relics.html')&&catalogs.has('potions.html'));
let filled=0;
for (const card of cards) {
  const html=content(card,new URL(urls[card.id]),images[card.id].variants||[]);
  assert(!/\{\{|\}\}|\[\[|\]\]|&#39;&#39;|Infobox|&lt;tabber&gt;|SortedQuery/.test(html),card.id);
  assert(html.includes('<h3>')!==html.includes('wiki-empty'),card.id);
  assert.doesNotMatch(html,/<\/b>(?:&#39;|’)s\b/,card.id);
  // Check the text across the inline icon and first-word wrapper.
  const text=html.replace(/<[^>]*>/g,'');
  assert.doesNotMatch(text,/[\u4e00-\u9fff]/,card.id);
  if(card.id==='STONE_ARMOR')assert(text.includes('Stone Armor&#39;s'));
  if (card.id==='SENTRY_MODE') assert(text.includes('Creating Sweeping Gaze')&&text.includes('Sweeping Gaze+'));
  assert.doesNotMatch(text,/Names? in Other Languages|Update History|<gallery|#var:/i,card.id);
  if(card.id==='MYTHIC_FORM')assert.equal(html.match(/<figure>/g)?.length,22);
  if(card.id==='BASH')assert(text.includes('Obtaining Bash'));
  if(card.id==='LUMINESCE')assert(text.includes('Spawn Restrictions'));
  if(card.id==='MAD_SCIENCE')assert.equal(text.match(/Obtaining Mad Science/g)?.length,images[card.id].variants.length);
  if (card.id==='SWEEPING_GAZE') {
    assert.equal(html.match(/<h3>Notes<\/h3>/g)?.length,1);
    assert(text.includes('Sweeping Gaze+'));
  }
  if(html.includes('<h3>'))filled++;
}
async function verify(browser,width,height=950) {
  const phone=width<600;
  const stacked=width<=768||width===1133;
  const page=await browser.newPage({offline:true,viewport:{width,height},isMobile:stacked,hasTouch:stacked});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(15000);
  const started=Date.now();
  await page.goto(home);
  const frame=page.frameLocator('iframe[data-page=cards]');
  const list=frame.locator('#synergy-list');
  const search=frame.locator('#search');
  const click=locator=>phone?locator.tap():locator.click();
  const bash=list.locator('#card-BASH');
  await bash.locator('.synergy-notes').waitFor();
  console.log(width+'px: homepage cards ready in '+(Date.now()-started)+'ms');
  assert.equal(await frame.locator('#synergy-toggle,#card-scroll,.card-wiki,.card-detail-row').count(),0);
  const other=frame.locator('#card-filter-character button[value=Other]');
  const borderColor=button=>button.evaluate(el=>getComputedStyle(el).borderTopColor);
  assert.equal(await borderColor(other),'rgb(255, 143, 190)');
  assert.equal(await list.locator('.card-facts,[data-fact-type],[data-fact-rarity]').count(),0);
  assert.equal(await list.locator('.spire-performance:not(.synergy-notes > .synergy-meta:first-child > .spire-performance)').count(),0);
  const entries=await list.locator('.synergy-entry').evaluateAll(nodes=>nodes.map(row=>({
    id:row.dataset.synergyId,headingLinked:!!row.querySelector('h2 a'),
    sections:Array.from(row.querySelectorAll('.synergy-notes'),notes=>
      Array.from(notes.querySelectorAll('.card-note > section > h3'),h=>h.textContent)),
    link:row.querySelector('.synergy-notes .synergy-wiki-link')?.href,
    count:row.querySelectorAll('.synergy-wiki-link').length,
    untapped:Array.from(row.querySelectorAll('.synergy-images a'),a=>a.href)
  })));
  assert.equal(entries.length,cards.filter(card=>!require('./multiplayer-card.cjs')(card)).length);
  const order=['Notes','Order','Interactions','Cards','Relics','Synergies','Neutral','Anti-Synergies'];
  const rank=heading=>order.includes(heading)?order.indexOf(heading):order.length;
  for(const {id,headingLinked,link,count,untapped,sections} of entries){
    for(const titles of sections)assert.deepEqual(titles,[...titles].sort((a,b)=>rank(a)-rank(b)),id);
    assert.equal(headingLinked,false,id);
    assert.equal(link,urls[id],id);
    assert.equal(count,1,id);
    const art=images[id];
    const sources=(art.variants||[art]).map(v=>v.source);
    assert(untapped.length&&untapped.every(url=>sources.includes(url)),id);
  }
  // Exercise the native target=_blank link without contacting the external site.
  await page.context().route('https://sts2.untapped.gg/**',route=>route.fulfill({contentType:'text/html',body:'OK'}));
  const art=bash.locator('.synergy-images a'),base=art.first(),upgrade=art.last();
  assert.equal(await art.count(),2);
  assert(await base.isVisible());
  assert.equal(await upgrade.isVisible(),!stacked);
  if(stacked){
    for(const [from,to] of [[base,upgrade],[upgrade,base]]){
      // Check during the click itself, before a delayed switch could run.
      const probe=await to.evaluateHandle(link=>{
        const state={};
        document.addEventListener('click',()=>{
          state.visible=getComputedStyle(link).visibility==='visible';
        },{once:true});
        return state;
      });
      await from.tap();
      assert(await probe.evaluate(state=>state.visible));
      await probe.dispose();
      assert(await from.isHidden());
      await page.waitForTimeout(400); // Separate this gesture from the next one.
    }
  }else{
    await base.click();
  }
  assert.equal(page.context().pages().length,1);
  async function doubleActivate(interval){
    if(!stacked)return upgrade.dblclick();
    // Resolve the target once so locator stability checks don't delay the second tap.
    const box=await base.boundingBox();
    const tap=()=>page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    await tap();
    await page.waitForTimeout(interval);
    await tap();
  }
  if(stacked){
    await doubleActivate(250);
    await page.waitForTimeout(250);
    assert(await base.isVisible());
    assert.equal(page.context().pages().length,1,'Two separate switches must not open a link');
  }
  const [source]=await Promise.all([page.waitForEvent('popup'),doubleActivate(100)]);
  await source.waitForLoadState();
  assert.equal(source.url(),images.BASH.source);
  await source.close();
  assert(await base.isVisible());
  assert.equal(await upgrade.isVisible(),!stacked);
  console.log(width+'px: card versions and double activation OK');
  assert.equal(await bash.locator('.detail-toggle').getAttribute('aria-expanded'),String(!stacked));
  if(stacked)await click(bash.locator('.detail-toggle'));
  if(await bash.locator('.combat-toggle').isVisible())await click(bash.locator('.combat-toggle'));
  await bash.evaluate(async el=>{
    await document.fonts.ready;
    el.scrollIntoView({block:'start'});
    await Promise.all(Array.from(el.querySelectorAll('.synergy-images img'),img=>img.decode()));
  });
  const geometry=await bash.evaluate((el,stacked)=>{
    const rect=selector=>el.querySelector(selector).getBoundingClientRect();
    const first=rect('.synergy-images a:first-child img'),last=rect('.synergy-images a:last-child img');
    const table=rect('.spire-performance');
    const stats=[...el.querySelectorAll('.spire-performance>div')].map(node=>node.getBoundingClientRect());
    const sections=[...el.querySelectorAll('.card-note>section')].map(node=>node.getBoundingClientRect());
    const inOrder=boxes=>boxes.every((box,i)=>!i||(stacked ? box.top>=boxes[i-1].bottom :
      i%2 ? Math.abs(box.top-boxes[i-1].top)<1&&box.left>=boxes[i-1].right :
      box.top>=Math.max(boxes[i-2].bottom,boxes[i-1].bottom)));
    const size=selector=>parseFloat(getComputedStyle(el.querySelector('.synergy-notes '+selector)).fontSize);
    const subheading=getComputedStyle(document.querySelector('#synergy-list .synergy-notes h4'));
    const subheadingSize=parseFloat(subheading.fontSize);
    const title=rect('h2'),zh=rect('h2 [lang=zh-Hant]'),en=rect('h2 [lang=en]');
    const card=el.getBoundingClientRect(),menu=document.querySelector('#tools').getBoundingClientRect();
    const font=getComputedStyle(document.querySelector('#card-filter-type button')).fontFamily;
    return {tableAbove:table.top>=Math.max(first.bottom,last.bottom)&&table.bottom<sections[0].top,
      readingOrder:(stacked?first.top===last.top:inOrder([first,last]))&&inOrder(stats)&&inOrder(sections),
      columnsAligned:[first,last].every((img,i)=>Math.abs(img.left+img.right-stats[i].left-stats[i].right)<1&&
        Math.abs(stats[i].left+stats[i].right-sections[i].left-sections[i].right)<2),
      nameCentered:title.bottom<=first.top&&Math.abs(first.left+last.right-en.left-zh.right)<1&&en.right<zh.left&&
        Math.abs(zh.top+zh.bottom-en.top-en.bottom)<1,
      sameFont:subheading.fontFamily===font&&['h2 span[lang=en]','h3','.synergy-notes p'].every(s=>getComputedStyle(el.querySelector(s)).fontFamily===font),
      enlarged:size('h3')>subheadingSize&&subheadingSize>=20&&size('p')===subheadingSize&&size('li')===subheadingSize,
      aligned:Math.abs(card.left-menu.left)<1&&Math.abs(card.right-menu.right)<1,
      fullWidth:[first,last].every(img=>Math.abs(img.left-card.left-el.clientLeft)<1&&Math.abs(img.width-el.clientWidth)<1),
      overflow:document.documentElement.scrollWidth-innerWidth};
  },stacked);
  assert(geometry.tableAbove,JSON.stringify(geometry));
  assert(geometry.nameCentered&&geometry.sameFont&&geometry.enlarged,JSON.stringify(geometry));
  assert(geometry.readingOrder&&geometry.columnsAligned&&geometry.overflow<=1,JSON.stringify(geometry));
  if(phone)assert(geometry.aligned&&geometry.fullWidth,JSON.stringify(geometry));
  await page.screenshot({path:'assets/cards/previews/wiki-cards-'+width+'.png'});
  if(phone){
    await bash.locator('.spire-performance').evaluate(el=>el.scrollIntoView({block:'center'}));
    await page.screenshot({path:'assets/cards/previews/wiki-stats-'+width+'.png'});
  }
  const sort=list.locator('.synergy-entry:visible [data-choice-sort="picked-1"]').first();
  const sortIcons=()=>sort.evaluate(button=>Array.from(button.closest('.spire-performance').querySelectorAll('[data-choice-sort]'))
    .filter(b=>getComputedStyle(b,'::after').content!=='none').map(b=>b.dataset.choiceSort));
  await click(sort);
  assert.equal(await sort.getAttribute('aria-pressed'),'true');
  assert.deepEqual(await sortIcons(),['picked-1']);
  const rates=await list.locator('.synergy-entry:visible [data-choice-sort="picked-1"]').evaluateAll(cells=>cells.map(c=>Number(c.dataset.rate??-1)));
  assert(rates.length>1&&rates.every((v,i)=>!i||v<=rates[i-1]),'Act 1 order');
  await click(sort);
  assert.equal(await sort.getAttribute('aria-pressed'),'false');
  assert.deepEqual(await sortIcons(),[]);
  assert.equal(await list.locator('.synergy-entry:visible').first().getAttribute('id'),'card-BASH');
  for(const [id,query,expected] of [
    ['PERFECTED_STRIKE','"Perfected Strike"',null],
    ['BASH','"Bash"',['Notes','Relics','Synergies','Obtaining Bash']],
    ['DEFEND_IRONCLAD','"Defend"',['Cards','Relics','Synergies','Obtaining Defend']],
    ['ANGER','"Anger"',['Order','Synergies','Neutral','Anti-Synergies']],
    ['EXPECT_A_FIGHT','"Expect a Fight"',['Notes','Synergies','Neutral','Anti-Synergies']],
    ['SHRUG_IT_OFF','"Shrug It Off"',[]]
  ]){
    await search.fill(query);
    const entry=list.locator('#card-'+id);
    const phrase=query.slice(1,-1).toLowerCase();
    await page.waitForFunction(term=>{
      const doc=document.querySelector('iframe[data-page=cards]').contentDocument;
      return [...doc.querySelectorAll('.synergy-entry')].every(node=>
        !node.hidden===(node.dataset.characterPool==='Ironclad'&&node.dataset.search.includes(term)));
    },phrase);
    await entry.waitFor();
    assert.equal(await search.inputValue(),query);
    assert.equal(await page.context().pages().length,1);
    assert.equal(page.url(),home);
    if(expected&&await entry.locator('.detail-toggle').getAttribute('aria-expanded')==='false')await click(entry.locator('.detail-toggle'));
    if(expected)assert.deepEqual(await entry.locator('.synergy-notes h3:visible').allTextContents(),expected);
    if(id==='BASH'){
      assert(await entry.locator('ul ul li').count()>1);
      assert.equal(await entry.locator('.card-note > section > h3').last().innerText(),'Obtaining Bash');
    }
    if(id==='EXPECT_A_FIGHT')assert.match(await entry.innerText(),/Thunderclap/);
    if(expected&&expected.length===0)assert(await entry.locator('.wiki-empty').isVisible());
  }
  await search.fill('nonexistentcardname');
  await list.locator('#empty').waitFor();
  await click(frame.locator('#tools .search-clear'));
  await bash.waitFor();
  await click(frame.locator('#card-filter-type button[value=Skill]'));
  await bash.waitFor({state:'hidden'});
  await click(frame.locator('#card-filter-type button[value=Skill]'));
  await bash.waitFor();
  await click(frame.locator('#card-filter-character button[value=Ironclad]'));
  assert.equal(await list.locator('.synergy-entry:visible').count(),entries.length);
  const invalidCards=await list.evaluate(el=>{
    const borders=new Map(Array.from(document.querySelectorAll('#card-filter-character button'),button=>
      [button.value,getComputedStyle(button).borderTopColor]));
    return Array.from(el.querySelectorAll('.synergy-entry')).filter(card=>{
      const heading=card.querySelector('h2');
      const color=getComputedStyle(card).getPropertyValue('--card-name-color');
      return getComputedStyle(card).borderTopColor!==borders.get(card.dataset.characterPool)||
        !color||heading.querySelector('img')||heading.scrollWidth>heading.clientWidth+1||
        Array.from(heading.querySelectorAll('span')).some(span=>getComputedStyle(span).fontStyle!=='normal'||getComputedStyle(span).color!==getComputedStyle(heading).color);
    }).map(card=>card.id);
  });
  assert.deepEqual(invalidCards,[]);
  await click(other);
  assert.equal(await borderColor(other),'rgb(255, 143, 190)');
  await search.fill('"Mad Science"');
  const active=list.locator('#card-MAD_SCIENCE [data-effect-variant]:visible');
  await bash.waitFor({state:'hidden'});
  assert.deepEqual(await active.evaluateAll(nodes=>nodes.map(n=>n.dataset.effectVariant)),images.MAD_SCIENCE.variants.map(v=>v.slug));
  if(width===1440||width===390){
    await click(other);
    await click(frame.locator('#tools .search-clear'));
    await bash.waitFor();
    for(const [from,file,id] of [
      ['BASH','cards','card-BREAK'],
      ['BASH','relics','PAPER_PHROG'],
      ['BASH','ancient','ARCHAIC_TOOTH'],
      ['BLOOD_WALL','potions','LUCKY_TONIC']
    ]){
      const toggle=frame.locator('#card-'+from+' .detail-toggle');
      if(await toggle.getAttribute('aria-expanded')==='false')await click(toggle);
      const link=frame.locator('#card-'+from+' .synergy-notes a[href="'+file+'.html#'+id+'"]').first();
      await link.evaluate(el=>el.scrollIntoView({block:'center'}));
      const initialTop=await link.evaluate(el=>el.getBoundingClientRect().top);
      const icon=link.locator('.note-item-icon');
      if(phone)await icon.tap();else await icon.hover();
      await frame.locator('#synergy-card-tooltip').waitFor();
      if(phone)await icon.tap();else await page.mouse.move(5,100);
      await frame.locator('#synergy-card-tooltip').waitFor({state:'hidden'});
      assert.equal(page.context().pages().length,1);
      assert.equal(page.url(),home);
      assert(Math.abs(await link.evaluate(el=>el.getBoundingClientRect().top)-initialTop)<2);
    }
  }
  assert.deepEqual(errors,[]);
  console.log(width+'px: '+entries.length+' cards, layout, links, sorting, search and filters OK');
  await page.close();
}
(async()=>{
  fs.mkdirSync('assets/cards/previews',{recursive:true});
  console.log(filled+' cards with Wiki notes in the source data');
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {for(const [width,height] of [[1440],[390],[768,1024],[1133,744],[320]])await verify(browser,width,height);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
