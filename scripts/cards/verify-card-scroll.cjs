process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{for(const width of [1440,1920,768,390]){
 const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage();page.setDefaultTimeout(10000);await page.goto(pathToFileURL(path.resolve('index.html')).href);await page.locator('.site-nav>a[aria-label=Cards]').click();const root=page.frameLocator('iframe[data-page=cards]');await root.locator('#card-BASH .card-choice-stats').waitFor({state:'attached'});
 for(const role of ['Ironclad','Silent','Regent','Necrobinder','Defect','Fool']){
 await root.locator('#card-filter-character button[value='+role+']').click();
 const bounds=await root.locator('#card-scroll').evaluate(async list=>{const doc=document.scrollingElement;list.scrollTop=list.scrollHeight;doc.scrollTop=doc.scrollHeight;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));const rows=[...list.querySelectorAll('tbody tr:not([hidden])')].filter(r=>r.getClientRects().length),last=rows.at(-1).getBoundingClientRect(),box=list.getBoundingClientRect(),internal=/auto|scroll/.test(getComputedStyle(list).overflowY);return{rootHeight:doc.scrollHeight,viewport:innerHeight,internal,listHeight:list.clientHeight,listScroll:list.scrollHeight,rootScroll:doc.scrollTop,lastBottom:last.bottom,edge:internal?box.bottom:innerHeight};});
 if(bounds.internal){assert(bounds.rootHeight<=bounds.viewport+1,role+' document has blank overflow: '+JSON.stringify(bounds));assert.equal(bounds.rootScroll,0);assert(bounds.listScroll>bounds.listHeight);}
 assert(bounds.edge-bounds.lastBottom>=-2&&bounds.edge-bounds.lastBottom<240,role+' excessive trailing space: '+JSON.stringify(bounds));
 }
 await root.locator('#search').fill('"Bash"');await root.locator('#card-ANGER').waitFor({state:'hidden'});await root.locator('#card-BASH').waitFor({state:'visible'});if(width>=1440)assert(await root.locator('html').evaluate(e=>e.scrollHeight<=innerHeight+1));console.log('PASS '+width+': all six roles scroll to actual content end; no blank outer scrolling; search works.');await context.close();
}}finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1});
