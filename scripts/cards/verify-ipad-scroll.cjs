process.chdir(require('node:path').resolve(__dirname, '../..'));
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

// Exercise real touch input in the homepage iframe, without an initial resize
// or scripted scroll that could hide a first-load scrolling regression.
(async () => {
  const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true});
  try {
    for (const [width, height] of [[1024,1366], [1366,1024], [834,1194], [1194,834], [390,844], [1440,1000]]) {
      const context = await browser.newContext({viewport:{width,height}, hasTouch:true, isMobile:true});
      await context.route('http://scroll.test/**', async route => {
        const file = path.resolve('.' + decodeURIComponent(new URL(route.request().url()).pathname));
        assert.ok(file.startsWith(process.cwd() + path.sep));
        const contentType = {'.html':'text/html', '.js':'application/javascript', '.css':'text/css', '.webp':'image/webp', '.png':'image/png', '.svg':'image/svg+xml'}[path.extname(file)] || 'application/octet-stream';
        await route.fulfill({contentType, body:fs.readFileSync(file)});
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const cdp = await context.newCDPSession(page);
      await page.addInitScript(() => {
        if (window === window.top) localStorage.setItem('sts2:last-page:http://scroll.test/', new URL(location.href).searchParams.get('initial'));
      });
      const frame = () => page.frames().find(frame => frame.parentFrame());
      async function swipe() {
        const box = await page.locator('#main-content>iframe').boundingBox();
        const x = box.x + box.width / 2, start = box.y + box.height * .8, end = box.y + box.height * .3;
        await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x,y:start}]});
        for (let step=1; step<=12; step++) {
          await cdp.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x,y:start+(end-start)*step/12}]});
          await page.waitForTimeout(16);
        }
        await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
      }
      async function checkScroll(label, required=true) {
<<<<<<< HEAD
        const main = frame().locator('main#main-content');
        const metrics = await main.evaluate(el => {
          const root = document.scrollingElement;
          return {height:root.clientHeight, total:root.scrollHeight, top:root.scrollTop, overflow:getComputedStyle(el).overflowY, width:root.clientWidth, totalWidth:root.scrollWidth};
        });
        assert.equal(metrics.overflow, 'visible', label + ' content flows into the document');
        assert.ok(metrics.height > 0 && metrics.height < height, label + ' document is bounded by the iframe');
=======
        const documentScroll = await frame().locator('body').evaluate(el=>el.matches('.characters-page,.enchantments-page'));
        const main = frame().locator(documentScroll ? 'html' : 'main#main-content');
        const metrics = await main.evaluate(el => ({height:el.clientHeight, total:el.scrollHeight, top:el.scrollTop, overflow:getComputedStyle(el).overflowY, width:el.clientWidth, totalWidth:el.scrollWidth}));
        assert.equal(metrics.overflow, 'auto', label + ' owns scrolling');
        assert.ok(metrics.height > 0 && metrics.height <= height, label + ' is bounded by the iframe');
        if(documentScroll)assert.equal(await frame().locator('main').evaluate(el=>getComputedStyle(el).overflowY),'visible',label+' main has no nested scrolling');
>>>>>>> 7bccd53aa7254001a1fc6a399fc2d7746a1588b2
        assert.ok(metrics.totalWidth <= metrics.width, label + ' fits horizontally');
        if (!required && metrics.total <= metrics.height) return;
        assert.ok(metrics.total > metrics.height, label + ' has content below viewport');
        assert.equal(metrics.top, 0, label + ' starts at top');
        await swipe();
<<<<<<< HEAD
        await page.waitForFunction(() => document.querySelector('iframe')?.contentDocument?.scrollingElement.scrollTop > 0, null, {timeout:5000}).catch(error => {
=======
        await page.waitForFunction(documentScroll => {
          const doc=document.querySelector('iframe')?.contentDocument;
          return (documentScroll?doc?.scrollingElement:doc?.getElementById('main-content'))?.scrollTop>0;
        }, documentScroll, {timeout:5000}).catch(error => {
>>>>>>> 7bccd53aa7254001a1fc6a399fc2d7746a1588b2
          console.error(label, metrics);
          throw error;
        });
      }
      for (const [key, label] of [['builds','Characters'], ['enchantments','Enchantments']]) {
        await page.goto('http://scroll.test/index.html?initial='+key);
        await page.locator('iframe[data-page="'+key+'"]').waitFor({state:'visible'});
        await page.waitForFunction(() => document.querySelector('#main-content').getAttribute('aria-busy') === 'false');
        await checkScroll(label + ' first load', key !== 'builds');
        if (key === 'builds') {
          await frame().locator('.character-tile[data-character=ironclad] .character-tile-link').click();
          await frame().locator('#character-ironclad').waitFor({state:'visible'});
          await checkScroll('Character guide');
          await frame().evaluate(() => window.scrollTo(0,0));
          await frame().locator('.character-back').click();
          await frame().locator('#character-index').waitFor({state:'visible'});
<<<<<<< HEAD
          assert.equal(await frame().evaluate(() => window.scrollY), 0);
=======
          assert.equal(await frame().evaluate(() => document.scrollingElement.scrollTop), 0);
>>>>>>> 7bccd53aa7254001a1fc6a399fc2d7746a1588b2
        } else {
          await frame().locator('#search').fill('Adroit');
          await frame().waitForFunction(() => [...document.querySelectorAll('.enchantment')].filter(el => !el.hidden).length === 1);
          assert.equal(await frame().locator('.enchantment:visible').count(), 1);
          await frame().locator('#search').fill('');
          await frame().waitForFunction(() => [...document.querySelectorAll('.enchantment')].filter(el => !el.hidden).length === 22);
          assert.equal(await frame().locator('.enchantment:visible').count(), 22);
        }
        const preview = 'assets/'+(key === 'builds' ? 'characters' : key)+'/previews';
        fs.mkdirSync(preview, {recursive:true});
        await page.screenshot({path:preview+'/index-scroll-'+width+'x'+height+'.png'});
        // Switching away and back creates a fresh iframe too.
        await page.locator('.site-nav>a[aria-label="'+(key === 'builds' ? 'Enchantments' : 'Characters')+'"]').click();
        await page.locator('.site-nav>a[aria-label="'+label+'"]').click();
        await page.waitForFunction(key => document.querySelector('iframe')?.dataset.page === key && document.querySelector('#main-content').getAttribute('aria-busy') === 'false', key);
        await checkScroll(label + ' navigation load', key !== 'builds');
      }
      assert.deepEqual(errors, []);
      console.log('PASS homepage iframe touch scrolling, character routes and enchantment search: '+width+'x'+height);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode=1;});
