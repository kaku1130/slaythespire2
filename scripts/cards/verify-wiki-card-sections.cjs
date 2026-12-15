process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const {urls}=require('../../data/cards/wiki-links.json');
const {content}=require('./card-wiki-sections.cjs');
const images=require('../../data/cards/downloaded-card-images.json').cards;
const cards=require('../../data/cards/english-details.json').cards;
const home=pathToFileURL(path.resolve('index.html')).href;
let filled=0;
for (const card of cards) {
  const html=content(card,new URL(urls[card.id]),images[card.id].variants||[]);
  assert(!/\{\{|\}\}|\[\[|\]\]|&#39;&#39;|Infobox|&lt;tabber&gt;|SortedQuery/.test(html),card.id);
  assert(html.includes('<h4>')!==html.includes('wiki-empty'),card.id);
  if (card.id==='SENTRY_MODE') assert(!html.includes('Sweeping Gaze+'));
  if (card.id==='SWEEPING_GAZE') {
    assert.equal(html.match(/<h4>Notes<\/h4>/g)?.length,1);
    assert(html.includes('Sweeping Gaze+'));
  }
  if(html.includes('<h4>'))filled++;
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
  const summary=frame.locator('#card-BASH .card-wiki>summary');
  await summary.waitFor();
  console.log(width+'px: homepage cards ready in '+(Date.now()-started)+'ms');
  const entries=await frame.locator('#card-scroll .card-detail-row').evaluateAll(nodes=>nodes.map(row=>{
    const panel=row.querySelector('.card-detail>.card-wiki');
    return {id:row.dataset.id,closed:!panel.open,heading:panel.querySelector('summary').textContent,
      url:panel.querySelector('.wiki-credit a').href,empty:!!panel.querySelector('[data-wiki-card]:empty')};
  }));
  assert.equal(entries.length,Object.keys(urls).length);
  for (const {id,closed,heading,url,empty} of entries) {
    assert(closed&&heading==='Synergy Cards'&&url===urls[id]&&empty,id);
  }
  const click=locator=>phone?locator.tap():locator.click();
  const search=frame.locator('#search');
  for(const [id,name,expected] of [
    ['BASH','Bash',['Notes','Synergies']],
    ['ANGER','Anger',['Order','Synergies','Neutral','Anti-Synergies']],
    ['EXPECT_A_FIGHT','Expect a Fight',['Notes','Synergies','Neutral','Anti-Synergies']],
    ['SHRUG_IT_OFF','Shrug It Off',[]]
  ]){
    const card=frame.locator('#card-'+id+' .card-detail');
    const header=card.locator('.card-wiki>summary');
    const body=card.locator('.card-wiki-body');
    if(id!=='BASH')await search.fill('"'+name+'"');
    await header.waitFor();
    assert(!await body.isVisible());
    await click(header);
    await body.locator('[data-wiki-card]>:visible').first().waitFor();
    assert.deepEqual(await body.locator('h4:visible').allTextContents(),expected);
    assert.equal(await page.context().pages().length,1);
    assert.equal(page.url(),home);
    if(id==='BASH'){
      assert(await body.locator('ul ul li').count()>1);
      assert.equal(await body.locator('h5').first().innerText(),'Relics');
      const adjacent = await card.evaluate(el=>{
        const row=el.closest('tr'),box=el.getBoundingClientRect();
        return [...row.parentElement.querySelectorAll('tr:not([hidden]) .card-detail')]
          .filter(other=>other!==el&&Math.abs(other.getBoundingClientRect().top-box.top)<2)
          .map(other=>other.getBoundingClientRect().height/box.height);
      });
      if(width>=768)assert(adjacent.length>0&&adjacent.every(n=>n<.8),JSON.stringify(adjacent));
      await header.evaluate(el=>el.scrollIntoView({block:'start'}));
      await page.screenshot({path:'assets/cards/previews/wiki-'+width+'.png'});
    }
    if(id==='EXPECT_A_FIGHT')assert.match(await body.innerText(),/Thunderclap/);
    if(!expected.length)assert(await body.locator('.wiki-empty').isVisible());
    const layout=await card.locator('.card-wiki').evaluate(panel=>{
      const summary=panel.querySelector('summary'),body=panel.querySelector('.card-wiki-body');
      return {overflow:panel.scrollWidth-panel.clientWidth,below:body.getBoundingClientRect().top>=summary.getBoundingClientRect().bottom-1,
        color:getComputedStyle(summary).borderLeftColor,summaryHeight:summary.clientHeight};
    });
    assert(layout.overflow<=1&&layout.below&&layout.summaryHeight<=60,JSON.stringify(layout));
    if(phone)await click(header);else await header.press('Enter');
    await body.waitFor({state:'hidden'});
  }
  if (width===1440||width===390) {
    await click(frame.locator('#card-filter-character button[value="Other"]'));
    await search.fill('"Mad Science"');
    const mad=frame.locator('#card-MAD_SCIENCE');
    await click(mad.locator('[data-card-variant-step="1"]'));
    await click(mad.locator('.card-wiki>summary'));
    const active=mad.locator('.card-wiki [data-effect-variant]:visible');
    await active.waitFor();
    assert.equal(await active.getAttribute('data-effect-variant'),'mad-science-violence');
    const text=await active.innerText();
    await click(mad.locator('[data-card-variant-step="1"]'));
    assert.equal(await active.getAttribute('data-effect-variant'),'mad-science-choking');
    assert.notEqual(await active.innerText(),text);
  }
  assert.deepEqual(errors,[]);
  console.log(width+'px: '+entries.length+' card panels, '+filled+' with content, headings, links, nested lists and disclosure OK');
  await page.close();
}
(async()=>{
  fs.mkdirSync('assets/cards/previews',{recursive:true});
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {for(const width of [1440,390,768,320])await verify(browser,width);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
