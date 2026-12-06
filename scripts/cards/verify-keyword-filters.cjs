process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const cards=require('../../data/cards/english-details.json').cards.filter(card=>!require('./multiplayer-card.cjs')(card));
const keywords=require('./card-keywords.cjs');
assert.deepEqual(keywords({id:'test',effect:{base:'Draw 2 cards. Apply 1 Weak.',upgraded:'Apply 2 Vulnerable. Exhaust.'}}),['Draw','Weak','Vulnerable','Exhaust']);
assert.deepEqual(keywords({id:'test',effect:{base:'Drawer, Weakness, Exhausted.',upgraded:''}}),[]);
assert.deepEqual(keywords({id:'test',effect:{base:'Retain. Ethereal.',upgraded:''}}),['Retain','Ethereal']);
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.locator('.site-nav>a[aria-label="Cards"]').click();
  const frame=page.frameLocator('iframe[data-page=cards]');
  const button=(group,value)=>frame.locator('#card-filter-'+group+' button[value="'+value+'"]');
  const verify=async(expected,label)=>{
   assert.deepEqual(await frame.locator('.card-detail-row:visible').evaluateAll(rows=>rows.map(row=>row.dataset.id).sort()),expected.map(card=>card.id).sort(),label);
   assert.match(await frame.locator('#card-filter-result').textContent(),new RegExp('：'+expected.length+' /'));
  };
  assert.deepEqual(await frame.locator('#card-filter-keyword button').allTextContents(),['Draw','Weak','Vulnerable','Exhaust','Retain','Ethereal']);
  assert.equal(await frame.locator('#card-filter-keyword').evaluate(node=>node.closest('.card-filter-row').previousElementSibling.contains(document.getElementById('card-filter-rarity'))),true,'Keywords directly follow rarity');
  for(const keyword of ['Draw','Weak','Vulnerable','Exhaust','Retain','Ethereal']){
   await button('keyword',keyword).click();
   assert.equal(await frame.locator('#search').inputValue(),keyword,'Keyword is copied to search');
   assert.deepEqual(await frame.locator('#card-filter-keyword [aria-pressed=true]').allTextContents(),[keyword],'Only one keyword is selected');
   await verify(cards.filter(card=>card.character==='Ironclad'&&keywords(card).includes(keyword)),keyword);
  }
  await button('keyword','Weak').click();
  await button('keyword','Vulnerable').click();
  await button('rarity','Common').click();
  await verify(cards.filter(card=>card.character==='Ironclad'&&card.rarity==='Common'&&keywords(card).includes('Vulnerable')),'Replacement keyword with rarity intersection');
  await button('keyword','Vulnerable').click();
  assert.deepEqual(await frame.locator('#card-filter-keyword [aria-pressed=true]').allTextContents(),['Vulnerable'],'Repeated click keeps single selection');
  await button('character','Silent').click();
  assert.equal(await frame.locator('#card-filter-keyword [aria-pressed=true]').count(),0,'Switching character clears keywords');
  await button('keyword','Draw').click();
  await frame.locator('#search').fill('Bash');
  await button('keyword','Draw').and(frame.locator('[aria-pressed=false]')).waitFor();
  assert.equal(await frame.locator('#card-filter-keyword [aria-pressed=true]').count(),0,'Search clears keywords');
  await frame.locator('.search-clear').click();
  await frame.locator('#card-ANGER').waitFor({state:'visible'});
  await frame.locator('#search').fill('Bash');
  await button('keyword','Retain').click();
  // Wait beyond the trailing search delay to catch an uncancelled input timer.
  await page.waitForTimeout(600);
  assert.equal(await frame.locator('#search').inputValue(),'Retain');
  assert.deepEqual(await frame.locator('#card-filter-keyword [aria-pressed=true]').allTextContents(),['Retain'],'Keyword click cancels pending typed search');
  await button('keyword','Exhaust').click();
  await verify(cards.filter(card=>card.character==='Ironclad'&&keywords(card).includes('Exhaust')),'Clear search then filter');
  await frame.locator('#card-filter-keyword').scrollIntoViewIfNeeded();
  fs.mkdirSync('assets/cards/previews',{recursive:true});
  await page.screenshot({path:'assets/cards/previews/keyword-filters-1440.png'});
  await page.setViewportSize({width:390,height:1000});
  await frame.locator('#card-filter-keyword').scrollIntoViewIfNeeded();
  assert.equal(await frame.locator('#card-filter-keyword').evaluate(node=>node.scrollWidth<=node.clientWidth),true,'Phone keywords fit');
  await verify(cards.filter(card=>card.character==='Ironclad'&&keywords(card).includes('Exhaust')),'Phone filter results');
  await page.screenshot({path:'assets/cards/previews/keyword-filters-390.png'});
  assert.deepEqual(errors,[]);
  console.log('PASS homepage iframe: six keywords, single selection, input sync, pending-search cancellation, effect matching, rarity combination, resets, counts and desktop/phone layouts');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
