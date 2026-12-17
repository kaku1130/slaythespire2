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
  assert.doesNotMatch(html,/<span lang="zh-Hant">[^<]+<\/span><\/a>(?:<\/(?:strong|i)>)*(?:&#39;|’)s\b/,card.id);
  assert.doesNotMatch(html,/<\/b>(?:&#39;|’)s\b/,card.id);
  if(card.id==='STONE_ARMOR')assert(html.includes('Stone Armor&#39;s <span lang="zh-Hant">岩石鎧甲</span>'));
  if (card.id==='SENTRY_MODE') assert(!html.includes('Sweeping Gaze+'));
  if (card.id==='SWEEPING_GAZE') {
    assert.equal(html.match(/<h3>Notes<\/h3>/g)?.length,1);
    assert(html.includes('Sweeping Gaze+'));
  }
  if(html.includes('<h3>'))filled++;
}
async function verify(browser,width) {
  const phone=width<600;
  const page=await browser.newPage({offline:true,viewport:{width,height:950},isMobile:phone,hasTouch:phone});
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
    link:row.querySelector('.synergy-notes .synergy-wiki-link')?.href,
    count:row.querySelectorAll('.synergy-wiki-link').length,
    untapped:Array.from(row.querySelectorAll('.synergy-images a'),a=>a.href)
  })));
  assert.equal(entries.length,cards.filter(card=>!require('./multiplayer-card.cjs')(card)).length);
  for(const {id,headingLinked,link,count,untapped} of entries){
    assert.equal(headingLinked,false,id);
    assert.equal(link,urls[id],id);
    assert.equal(count,1,id);
    const art=images[id];
    const sources=(art.variants||[art]).map(v=>v.source);
    assert(untapped.length&&untapped.every(url=>sources.includes(url)),id);
  }
  await bash.evaluate(async el=>{
    await document.fonts.ready;
    el.scrollIntoView({block:'start'});
    await Promise.all(Array.from(el.querySelectorAll('.synergy-images img'),img=>img.decode()));
  });
  const geometry=await bash.evaluate(el=>{
    const rect=selector=>el.querySelector(selector).getBoundingClientRect();
    const first=rect('.synergy-images a:first-child img'),last=rect('.synergy-images a:last-child img');
    const table=rect('.spire-performance'),notes=rect('.synergy-notes'),left=rect('.synergy-presentation');
    const heading=rect('.synergy-notes h3'),paragraph=rect('.synergy-notes p');
    const size=selector=>parseFloat(getComputedStyle(el.querySelector('.synergy-notes '+selector)).fontSize);
    const subheading=getComputedStyle(document.querySelector('#synergy-list .synergy-notes h4'));
    const subheadingSize=parseFloat(subheading.fontSize);
    const title=rect('h2'),zh=rect('h2 [lang=zh-Hant]'),en=rect('h2 [lang=en]');
    const card=el.getBoundingClientRect(),menu=document.querySelector('#tools').getBoundingClientRect();
    const font=getComputedStyle(document.querySelector('#card-filter-type button')).fontFamily;
    return {tableAbove:table.top>=notes.top&&table.bottom<heading.top&&
        Math.abs(table.left-heading.left)<1&&Math.abs(table.right-paragraph.right)<1,
      nameCentered:title.bottom<=first.top&&Math.abs(first.left+first.right-en.left-zh.right)<1&&en.right<zh.left&&
        Math.abs(zh.top+zh.bottom-en.top-en.bottom)<1,
      sameFont:subheading.fontFamily===font&&['h2 span[lang=en]','h3','.synergy-notes p'].every(s=>getComputedStyle(el.querySelector(s)).fontFamily===font),
      enlarged:size('h3')>subheadingSize&&subheadingSize>=20&&size('p')===subheadingSize&&size('li')===subheadingSize,
      aligned:Math.abs(card.left-menu.left)<1&&Math.abs(card.right-menu.right)<1,
      fullWidth:[first,last].every(img=>Math.abs(img.left-card.left-el.clientLeft)<1&&Math.abs(img.width-el.clientWidth)<1),
      stacked:last.top>=first.bottom&&Math.abs(first.left-last.left)<1,
      notesBelow:notes.top>=last.bottom,
      adjacent:notes.left>left.right&&Math.abs(title.top-notes.top)<1&&
        [first,last].every(img=>Math.abs(img.width-notes.width*.8)<1&&Math.abs(img.left-rect('.synergy-layout').left-notes.width*.1)<1),
      overflow:document.documentElement.scrollWidth-innerWidth};
  });
  assert(geometry.tableAbove,JSON.stringify(geometry));
  assert(geometry.nameCentered&&geometry.sameFont&&geometry.enlarged,JSON.stringify(geometry));
  assert(geometry.stacked&&(phone?geometry.aligned&&geometry.notesBelow&&geometry.fullWidth:geometry.adjacent)&&geometry.overflow<=1,JSON.stringify(geometry));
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
    ['BASH','"Bash"',['Notes','Synergies','Relics']],
    ['DEFEND_IRONCLAD','"Defend"',['Synergies','Cards','Relics']],
    ['ANGER','"Anger"',['Order','Synergies','Neutral','Anti-Synergies']],
    ['EXPECT_A_FIGHT','"Expect a Fight"',['Notes','Synergies','Neutral','Anti-Synergies']],
    ['SHRUG_IT_OFF','"Shrug It Off"',[]]
  ]){
    await search.fill(query);
    const entry=list.locator('#card-'+id);
    await entry.waitFor();
    await list.locator('.synergy-entry:visible').nth(1).waitFor({state:'hidden'});
    assert.equal(await search.inputValue(),query);
    assert.equal(await page.context().pages().length,1);
    assert.equal(page.url(),home);
    if(expected)assert.deepEqual(await entry.locator('.synergy-notes h3:visible').allTextContents(),expected);
    if(id==='BASH'){
      assert(await entry.locator('ul ul li').count()>1);
      assert.equal(await entry.locator('.synergy-notes > section > h3').last().innerText(),'Relics');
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
        Array.from(heading.querySelectorAll('span')).some(span=>getComputedStyle(span).color!==getComputedStyle(heading).color);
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
      const link=frame.locator('#card-'+from+' .synergy-notes a[href="'+file+'.html#'+id+'"]').first();
      await link.evaluate(el=>el.scrollIntoView({block:'center'}));
      const initialTop=await link.evaluate(el=>el.getBoundingClientRect().top);
      const [popup]=await Promise.all([page.waitForEvent('popup'),file==='cards'?link.dblclick():click(link)]);
      await popup.waitForLoadState('load');
      assert.equal(popup.url(),pathToFileURL(path.resolve(file+'.html')).href+'#'+id);
      const target=popup.locator('#'+id);
      await target.waitFor();
      await target.evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      assert(await target.evaluate(el=>{
        const box=el.getBoundingClientRect();
        return location.hash==='#'+el.id&&box.top>=-1&&box.top<innerHeight;
      }),file+'#'+id+' was not revealed');
      assert.equal(page.context().pages().length,2);
      assert.equal(page.url(),home);
      await popup.close();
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
  try {for(const width of [1440,390,768,320])await verify(browser,width);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
