process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const {roles}=require('../../data/cards/spirenet-choice-stats.json');
const columns={
 pick:c=>c.performance.pickRate,win:c=>c.performance.pickWinRate,deck:c=>c.performance.deckHoldRate,
 shop:c=>c.shopAffordBuyRate,smith:c=>c.smithPriorityRate,play:c=>c.performance.turnPlayRate,
 'picked-1':c=>c.actPickRate[0],'picked-2':c=>c.actPickRate[1],'picked-3':c=>c.actPickRate[2]
};
async function verify(browser,width){
 const phone=width===390;
 const context=await browser.newContext({viewport:{width,height:1050},hasTouch:phone,isMobile:phone});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 await page.locator('.site-nav>a[aria-label=Cards]').click();
 const root=page.frameLocator('iframe[data-page=cards]');
 const click=(node,options)=>phone?node.tap(options):node.click(options);
 const group=role=>root.locator('[data-synergy-role="'+role+'"]');
 const pool=name=>root.locator('#card-filter-character button[value="'+name+'"]');
 const heading=(key,role='ironclad')=>group(role).locator('button[data-choice-sort="'+key+'"]').first();
 const order=()=>group('ironclad').locator('.synergy-entry').evaluateAll(rows=>rows.map(r=>r.dataset.synergyId));
 await root.locator('#card-BASH .spire-performance').waitFor();
 const original=await order();
 const selected=async(key,role='ironclad')=>{
  const button=heading(key,role);
  await button.waitFor();
  const visible=await button.evaluate(b=>{
   const panel=b.closest('.spire-performance'),tile=b.closest('dl>div');
   return {
    checked:[...panel.querySelectorAll('button[aria-pressed=true]')].map(n=>n.dataset.choiceSort),
    checkmark:getComputedStyle(b,'::after').content.includes('✓'),frame:getComputedStyle(tile).boxShadow!=='none',
    overflow:[...panel.querySelectorAll('button')].some(n=>n.scrollWidth>n.clientWidth+1)
   };
  });
  assert.deepEqual(visible,{checked:[key],checkmark:true,frame:true,overflow:false},role+' '+key);
 };
 async function verifyOrder(key){
  const groups=await root.locator('.synergy-role-group:has(.spire-performance)').evaluateAll(groups=>groups.map(g=>({
   role:g.dataset.synergyRole,ids:[...g.querySelectorAll('.synergy-entry')].map(el=>el.dataset.synergyId),
   checked:[...g.querySelectorAll('.spire-performance button[aria-pressed=true]')].map(n=>n.dataset.choiceSort)
  })));
  assert.equal(groups.length,6);
  for(const {role,ids,checked} of groups){
   const cards=roles[role].cards;
   assert.deepEqual(checked,ids.filter(id=>cards[id]?.performance).map(()=>key));
   let previous=Infinity;
   for(const id of ids){
    const value=cards[id]?.performance?columns[key](cards[id]):null;
    const rate=value??-Infinity;
    assert(rate<=previous,role+' '+key+' out of order at '+id);
    previous=rate;
   }
  }
 }
 for(const key of Object.keys(columns)){
  const tile=group('ironclad').locator('.spire-performance dl>div:has(button[data-choice-sort="'+key+'"])').first();
  if(key==='pick')await click(tile,{position:{x:3,y:20}});
  else if(key==='win')await click(tile.locator('.spire-change'));
  else if(key==='deck'||key==='play')await click(tile.locator('dd:last-child'));
  else if(key.startsWith('picked-'))await click(tile.locator('.spire-track'));
  else await click(tile.locator('dt+dd'));
  await selected(key);
  await verifyOrder(key);
  if(key==='shop'||key==='picked-3'){
   const panel=root.locator('#card-BATTLE_TRANCE .spire-performance');
   await panel.evaluate(el=>el.scrollIntoView({block:'center'}));
   await panel.screenshot({path:'assets/cards/previews/sort-'+key+'-'+width+'.png'});
  }
 }
 console.log('PASS '+width+' nine descending columns for all roles, missing values last, selected labels highlighted');
 await click(heading('picked-3'));
 assert.deepEqual(await order(),original);
 assert.equal(await root.locator('.spire-performance button[aria-pressed=true]').count(),0);
 const pick=heading('pick');
 await pick.press('Enter');
 await selected('pick');
 const sorted=await order();
 await click(group('ironclad').locator('.spire-heading').first());
 assert.deepEqual(await order(),sorted);
 await click(pool('Silent'));
 await click(pool('Ironclad'));
 await selected('pick','silent');
 await click(pool('Colorless'));
 await click(group('colorless').locator('button[data-choice-sort="colorless-regent"]').first());
 await selected('pick','silent');
 await page.reload();
 await selected('pick','silent');
 await verifyOrder('pick');
 assert.equal(await group('colorless').locator('button[data-choice-sort="colorless-regent"]').first().getAttribute('aria-pressed'),'true');
 await click(pool('Ironclad'));
 await selected('pick');
 assert.deepEqual(await order(),sorted);
 await click(heading('pick'));
 await page.reload();
 await root.locator('#card-BASH .spire-performance').waitFor();
 assert.deepEqual(await order(),original);
 assert.equal(await root.locator('.spire-performance button[aria-pressed=true]').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS '+width+' keyboard, full tiles, character switching, independent colorless sort, persistence and reset');
 await context.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const width of [1440,390])await verify(browser,width);}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
