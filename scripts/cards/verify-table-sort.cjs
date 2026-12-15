process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{for(const width of [1440,390]){
 const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[];page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve('index.html')).href);await page.locator('.site-nav>a[aria-label=Cards]').click();const root=page.frameLocator('iframe[data-page=cards]');await root.locator('#card-BASH .choice-stats-sort').first().waitFor({state:'attached'});
 assert.deepEqual(await root.locator('#card-choice-sort button').evaluateAll(bs=>bs.map(b=>b.value)),[]);
 const ids=()=>root.locator('section[data-pool=Ironclad] tbody tr:not([hidden])').evaluateAll(rows=>rows.map(r=>r.dataset.id));const original=await ids();
 for(const key of ['picked-1','picked-2','picked-3','upgraded']){
 const button=()=>root.locator('#card-scroll tr:not([hidden]) button[data-choice-sort="'+key+'"]').first();await button().click();assert.equal(await button().getAttribute('aria-pressed'),'true');assert.equal(await root.locator('body').getAttribute('data-choice-sort-stat'),key.split('-')[0]);
 const rates=await root.locator('section[data-pool=Ironclad] tbody tr:not([hidden])').evaluateAll((rows,key)=>{const [metric,act]=key.split('-');return rows.map(row=>{const raw=row.querySelector('.card-choice-stats [role=cell][data-stat="'+metric+'"]'+(act?'[data-act="'+act+'"]':''))?.getAttribute('data-rate');return raw===null||raw===undefined?null:Number(raw);});},key);
 let missing=false,previous=Infinity;for(const rate of rates){if(rate===null){missing=true;continue;}assert(!missing,key+' known values must precede blanks');assert(rate<=previous,key+' descending order');previous=rate;}
 assert.equal(await button().locator('..').getAttribute('aria-sort'),'descending');await button().click();assert.equal(await button().getAttribute('aria-pressed'),'false');assert.deepEqual(await ids(),original);
 }
 const a1=root.locator('#card-BASH button[data-choice-sort="picked-1"]');await a1.focus();await a1.press('Enter');assert.equal(await a1.getAttribute('aria-pressed'),'true');
 const upgraded=root.locator('#card-BASH [role=cell][data-stat=upgraded]');
 assert.equal(await root.locator('.choice-stats-values [data-stat=upgraded] button').count(),0);
 assert.match(await upgraded.innerText(),/^\d+\(.*%\)$/);
 const sorted=await ids();
 await upgraded.click();
 assert.deepEqual(await ids(),sorted);
 assert.equal(await a1.getAttribute('aria-pressed'),'true');
 const layout=await root.locator('#card-BASH .card-choice-stats').evaluate(table=>{const heads=[...table.querySelectorAll('[role=columnheader]')],cells=[...table.querySelectorAll('[role=cell]')];return{fit:table.scrollWidth<=table.clientWidth,align:heads.every((h,i)=>Math.abs(h.getBoundingClientRect().x-cells[i].getBoundingClientRect().x)<1)};});assert(layout.fit&&layout.align);assert.deepEqual(errors,[]);console.log('PASS '+width+': header sorting, descending values, toggle reset, keyboard, non-interactive upgrade values, removed sidebar controls and aligned table.');await context.close();
}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
