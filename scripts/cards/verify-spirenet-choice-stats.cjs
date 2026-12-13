process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const snapshot=require('../../data/cards/spirenet-choice-stats.json');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:1100},hasTouch:width===390,isMobile:width===390});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(pathToFileURL(path.resolve('index.html')).href);
   await page.locator('.site-nav>a[aria-label=Cards]').click();
   const root=page.frameLocator('iframe[data-page=cards]');
   await root.locator('#card-BASH').waitFor();
   assert.equal(await root.locator('.card-choice-stats [data-stat=bought]').count(),0);
   assert.equal(await root.locator('#card-STONE_ARMOR [role=cell][data-stat=upgraded]').textContent(),'526(74.0%)');
   assert.deepEqual(await root.locator('#card-choice-sort button').evaluateAll(buttons=>buttons.map(b=>b.value)),[]);
   
   for(const role of ['ironclad','silent','regent','necrobinder','defect','fool']){
    await root.locator('#card-filter-character button[value="'+role[0].toUpperCase()+role.slice(1)+'"]').click();
    const tables=await root.locator('#card-scroll .card-choice-stats:not(.colorless-choice-stats)').evaluateAll(tables=>tables.map(table=>({
     id:table.dataset.cardId,pool:table.dataset.cardPool,role:table.dataset.statsRole,
     picked:[...table.querySelectorAll('[role=cell][data-stat=picked]')].map(c=>c.textContent),
     maxima:[...table.querySelectorAll('[data-row-max]')].map(c=>Number(c.dataset.act)),

     upgraded:table.querySelector('[role=cell][data-stat=upgraded]').textContent,
     counts:[...table.querySelectorAll('[role=row]')].map(row=>row.children.length)
    })));
    for(const table of tables){
     const own=table.pool.toLowerCase();const expectedRole=Object.hasOwn(snapshot.roles,own)?own:role;
     const data=snapshot.roles[expectedRole]?.cards[table.id];
     const picked=[0,1,2].map(i=>Number.isFinite(data?.actPickRate?.[i])?(data.actPickRate[i]*100).toFixed(1):'');
     const upgraded=Number.isFinite(data?.smithCount)&&Number.isFinite(data?.smithPriorityRate)?data.smithCount+'('+(data.smithPriorityRate*100).toFixed(1)+'%)':'';
     assert.equal(table.role,expectedRole);assert.deepEqual(table.picked,picked,role+' '+table.id);
     assert.equal(table.upgraded,upgraded);assert.deepEqual(table.counts,[4,4]);
     const max=Math.max(...picked.filter(v=>v!=='').map(Number));
     assert.deepEqual(table.maxima,[]);
    }
    console.log('PASS homepage '+width+' '+role+': '+tables.length+' tables match source, class card stats');
   }
   await root.locator('#card-filter-character button[value=Ironclad]').click();
   assert.deepEqual(await root.locator('#card-BATTLE_TRANCE .card-choice-stats [role=cell]').allTextContents(),['93.5','83.1','62.4',snapshot.roles.ironclad.cards.BATTLE_TRANCE.smithCount+'('+(snapshot.roles.ironclad.cards.BATTLE_TRANCE.smithPriorityRate*100).toFixed(1)+'%)']);
   for(const key of ['picked-1','picked-2','picked-3','upgraded']){
    if(key==='early'||key==='late')await root.locator('#card-choice-sort button[value="'+key+'"]').click();else await root.locator('#card-scroll tr:not([hidden]) button[data-choice-sort="'+key+'"]').first().click();
    const [metric,act]=key.split('-');
    const sorted=await root.locator('section[data-pool=Ironclad] tbody').evaluate((tbody,{metric,act})=>[...tbody.rows].filter(row=>!row.hidden).map(row=>{
     if(metric==='early'||metric==='late'){
      const first=row.querySelector('[data-stat="picked"][data-act="1"]')?.getAttribute('data-rate');
      const last=row.querySelector('[data-stat="picked"][data-act="3"]')?.getAttribute('data-rate');
      if(first===null||last===null)return null;
      return Number(((metric==='early'?1:-1)*(Number(first)-Number(last))).toFixed(1));
     }
     const raw=row.querySelector('[role=cell][data-stat="'+metric+'"]'+(act?'[data-act="'+act+'"]':''))?.getAttribute('data-rate');return raw===null?null:Number(raw);
    }),{metric,act});
    for(let i=1;i<sorted.length;i++)if(sorted[i]!==null){assert(sorted[i-1]!==null&&sorted[i-1]>=sorted[i],key+' descending sort');}
   }
   await root.locator('#card-BATTLE_TRANCE .downloaded-card-image:not([hidden])').click();
   await root.locator('#card-image-dialog[open]').waitFor();
   assert.deepEqual(await root.locator('#card-image-choice-stats [role=cell]').allTextContents(),['93.5','83.1','62.4',snapshot.roles.ironclad.cards.BATTLE_TRANCE.smithCount+'('+(snapshot.roles.ironclad.cards.BATTLE_TRANCE.smithPriorityRate*100).toFixed(1)+'%)']);
   const geometry=await root.locator('#card-image-choice-stats .card-choice-stats').evaluate(table=>{
    const heads=[...table.querySelectorAll('[role=columnheader]')],cells=[...table.querySelectorAll('[role=cell]')];
    return {headings:heads.map(h=>h.textContent),aligned:cells.every((cell,i)=>{const a=cell.getBoundingClientRect(),b=heads[i].getBoundingClientRect();return Math.abs(a.left-b.left)<1&&Math.abs(a.width-b.width)<1;}),overflow:cells.some(cell=>cell.scrollWidth>cell.clientWidth+1)};
   });
   assert.deepEqual(geometry.headings,['A1','A2','A3','⚒️']);
   assert(geometry.aligned&&!geometry.overflow,'Four columns align and smith values fit');
   const widths=await root.locator('#card-image-choice-stats [role=cell]').evaluateAll(cells=>cells.map(cell=>cell.getBoundingClientRect().width));
   assert(Math.abs(widths[3]-widths[0]*2)<2,'Smith occupies the former shop and upgrade columns');
   const fs=require('node:fs');fs.mkdirSync('assets/cards/previews',{recursive:true});
   await page.screenshot({path:'assets/cards/previews/spirenet-stats-'+width+'.png'});
   await root.locator('#card-image-preview').click();
   assert.deepEqual(errors,[]);await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
