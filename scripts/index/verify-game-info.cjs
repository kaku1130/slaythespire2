process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const {items} = require('./site-navigation.cjs');
const {patches} = require('../../data/patch-notes/catalog.json');
const home = pathToFileURL(path.resolve('index.html')).href;

async function checkVersions(frame, width) {
  const releases = frame.locator('.release:visible');
  assert.equal(await frame.locator('.versions,#version-select,#patch-top').count(), 0);
  assert.equal(await frame.locator('.patch-title,#patch-count,.patch-toolbar h1').count(), 0);
  const field = await frame.locator('#search').boundingBox();
  const first = await releases.first().boundingBox();
  assert.equal(field.x, first.x);
  assert.equal(field.width, first.width);
  assert.equal(await releases.count(), patches.length);
  assert.equal(await frame.locator('.changes a:not([data-card-preview])').count(), 0);
  assert(await frame.locator('.changes a[data-card-preview]').count() > 0);
  const labels = frame.locator('.change :is(a[data-card-preview],button[data-patch-item])');
  assert(await labels.evaluateAll(nodes => nodes.every(node => {
    const zh = node.querySelector(':scope > [lang="zh-Hant"]');
    const en = node.firstChild.textContent.trim();
    return zh && en && zh.textContent.trim() && node.textContent === en + ' ' + zh.textContent.trim();
  })), 'Every item name includes English, a single space and Traditional Chinese');
  const geometry = await releases.evaluateAll(articles => articles.map(article => {
    const rect = article.getBoundingClientRect();
    return {width:rect.width, top:rect.top, bottom:rect.bottom, overflow:article.scrollWidth - article.clientWidth};
  }));
  for (const [i, patch] of patches.entries()) {
    const article = releases.nth(i);
    assert.match(patch.title, /^(Beta Patch Notes|Major Update #\d+)$/);
    assert.equal(await article.getAttribute('id'), 'patch-' + patch.version);
    assert.equal(await article.locator('.source').getAttribute('href'), patch.source);
    assert.deepEqual(await article.locator('h3').allTextContents(), patch.sections.map(s => s.title));
    assert.deepEqual(await article.locator('.section-subtitle').allTextContents(), patch.sections.map(s => s.subtitle).filter(Boolean));
    const groups = patch.sections.flatMap(section => section.groups.filter(g => g.heading !== 'Enemies'));
    assert.deepEqual(await article.locator('h4').allTextContents(), groups.map(g => g.heading).filter(Boolean));
    const entries = rows => rows.reduce((n, row) => n + 1 + entries(row.children || []), 0);
    assert.equal(await article.locator('.change:visible').count(), groups.reduce((n, g) => n + entries(g.entries), 0));
    assert.equal(geometry[i].width, Math.min(width - 32, 888));
    assert(geometry[i].overflow <= 1);
    if (i) assert(geometry[i].top > geometry[i - 1].bottom);
  }
  await releases.last().scrollIntoViewIfNeeded();
  const scroll = await frame.locator('.patch-toolbar').evaluate(toolbar => {
    const top = toolbar.getBoundingClientRect().bottom, y = window.scrollY;
    window.scrollTo(0, 0);
    return {top, y};
  });
  assert(scroll.top < 0 && scroll.y > 0, 'the whole document scrolls');
  const search = frame.locator('#search');
  await search.fill('Fossil Stalker');
  await releases.nth(1).waitFor({state:'hidden'});
  assert.equal(await releases.first().getAttribute('id'), 'patch-v0.107.1');
  await search.fill('v0.103.0');
  await frame.locator('article[id="patch-v0.103.0"]:visible').waitFor();
  await search.fill('Reworks and Reverts');
  await frame.locator('article[id="patch-v0.101.0"] .section-subtitle:visible').waitFor();
  await search.fill('not-a-real-entry-999');
  await frame.locator('#no-patches').waitFor();
  await frame.locator('.search-clear').click();
  assert.equal(await releases.count(), patches.length);
}

async function checkItemFilters(frame, mobile) {
  const search = frame.locator('#search');
  const releases = frame.locator('.release:visible');
  const item = key => frame.locator('[data-patch-item="' + key + '"]:visible').first();
  const click = locator => mobile ? locator.tap() : locator.click();
  const count = await frame.locator('.change:visible').count();
  const page = search.page();
  const card = frame.locator('.change a[href="cards.html#card-DEATH_MARCH"]').first();
  const tip = frame.locator('#synergy-card-tooltip');
  assert.equal(await card.textContent(), 'Death March 死亡行軍');
  assert.equal(await item('relics/regalite').textContent(), 'Regalite 君王礦石');
  assert.equal(await item('potions/ambergris').textContent(), 'Ambergris 龍涎香');
  await click(card);
  await tip.locator('img').waitFor();
  assert.equal(await tip.locator('img').getAttribute('src'), await card.getAttribute('data-card-preview'));
  assert.equal(await search.inputValue(), '');
  assert.equal(await frame.locator('.change:visible').count(), count);
  await page.keyboard.press('Escape');
  await tip.waitFor({state:'hidden'});
  const [popup] = await Promise.all([page.waitForEvent('popup'),
    mobile ? card.tap().then(() => card.tap()) : card.dblclick()]);
  await popup.locator('#card-DEATH_MARCH').waitFor();
  assert(popup.url().endsWith('cards.html#card-DEATH_MARCH'));
  await popup.close();
  await page.bringToFront();
  const term = frame.locator('.change [data-wiki-keyword="vulnerable"]').first();
  await click(term);
  await tip.locator('.wiki-item-effect').waitFor();
  await click(term);
  assert.equal(await search.inputValue(), '', 'Patch keywords never enter the search field');
  await page.keyboard.press('Escape');
  await click(item('relics/regalite'));
  assert.equal(await releases.count(), 5);
  assert.equal(await search.inputValue(), 'Regalite');
  await click(item('relics/regalite'));
  assert.equal(await releases.count(), patches.length);
  await search.fill('死亡行軍');
  await releases.nth(3).waitFor({state:'hidden'});
  assert.equal(await releases.count(), 3);
  await search.fill('Death March');
  assert.equal(await releases.count(), 3);
  await click(card);
  await tip.waitFor();
  assert.equal(await search.inputValue(), 'Death March');
  await page.keyboard.press('Escape');
  await search.fill('v0.111.1');
  await releases.nth(1).waitFor({state:'hidden'});
  assert.equal(await releases.getAttribute('id'), 'patch-v0.111.1');
  await click(item('potions/ambergris'));
  assert.equal(await releases.count(), 2);
  assert.equal(await search.inputValue(), 'Ambergris');
  await click(item('potions/ambergris'));
  assert.equal(await search.inputValue(), 'v0.111.1');
  assert.equal(await releases.count(), 1);
  await frame.locator('.search-clear').click();
  await search.fill('Expect a Fight');
  await releases.nth(6).waitFor({state:'hidden'});
  assert.equal(await releases.count(), 6);
  await search.page().screenshot({path:'assets/patch-notes/previews/item-filter-' + (mobile ? 'mobile' : 'desktop') + '.png'});
  await frame.locator('.search-clear').click();
  assert.equal(await releases.count(), patches.length);
  assert.equal(await frame.locator('.patch-item[aria-pressed=true]').count(), 0);
  for (const role of ['Fool','Ironclad','Silent','Regent','Necrobinder','Defect','Colorless']) {
    const selector = '[data-patch-role="' + role + '"]';
    const heading = frame.locator('h4 ' + selector).first();
    const expected = await frame.locator('.release:has(' + selector + ')').count();
    await click(heading.locator('img'));
    assert.equal(await search.inputValue(), role);
    assert.equal(await releases.count(), expected);
    assert.equal(await frame.locator('.patch-role:visible[aria-pressed=false]').count(), 0);
    assert.equal(await frame.locator(selector + '[aria-pressed=false]').count(), 0);
    if (role === 'Fool') {
      assert.equal(expected, 3);
      await search.page().screenshot({path:'assets/patch-notes/previews/role-' + (mobile ? 'mobile' : 'desktop') + '.png'});
    }
    await click(heading);
    assert.equal(await releases.count(), patches.length);
    assert.equal(await frame.locator('.change:visible').count(), count);
    assert.equal(await search.inputValue(), '');
  }
}

async function verify(browser, width) {
  const mobile = width < 600;
  const page = await browser.newPage({offline:true,viewport:{width,height:960},isMobile:mobile,hasTouch:mobile});
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(home);
  const menu = page.locator('.game-info-dropdown');
  const summary = menu.locator('summary');
  const removed = '[aria-label="Badges"],[aria-label="Cross-Role Benchmark"],[href="https://spirenet.dev/data/#cross"]';
  assert.equal(await menu.locator(removed).count(), 0);
  assert.equal(await page.locator('.site-nav>a:visible').count(), mobile ? 3 : 6);
  assert.equal(await page.locator('.site-nav>a[aria-label=Enchantments]').count(), 0);
  const navIcon = await page.locator('.site-nav>a .site-nav-icon').first().boundingBox();
  await summary.press('Enter');
  const links = menu.locator('.game-info-menu>a:visible');
  assert.deepEqual(await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label'))),
    mobile ? ['Potions','Monster','Events','Enchantments','Patch Notes'] : ['Enchantments','Patch Notes']);
  const icons = await links.evaluateAll(async nodes => Promise.all(nodes.map(async node => {
    const icon = node.querySelector('img');
    await icon.decode();
    const link = node.getBoundingClientRect(), rect = icon.getBoundingClientRect();
    return {text:node.textContent.trim(),x:rect.x,y:rect.y,width:rect.width,height:rect.height,
      centered:Math.abs(rect.left + rect.width/2 - link.left - link.width/2) < 1};
  })));
  assert(icons.every((icon, i) => icon.text === '' && icon.centered && icon.x === icons[0].x &&
    icon.width === navIcon.width && icon.height === navIcon.height &&
    (!i || icon.y >= icons[i-1].y + icons[i-1].height)), JSON.stringify({navIcon,icons}));
  assert.equal(await links.last().getAttribute('title'), 'Patch Notes');
  await menu.locator('.game-info-menu').screenshot({path:'assets/patch-notes/previews/menu-' + width + '.png'});
  const bounds = await menu.locator('.game-info-menu').boundingBox();
  assert(bounds.x >= 0 && bounds.x + bounds.width <= width + 1 && bounds.y + bounds.height <= page.viewportSize().height);
  await summary.press('Escape');
  assert.equal(await menu.getAttribute('open'), null);
  let cardTextSize;
  for (const [key,label,file] of items) {
    const primary = page.locator('.site-nav>a[aria-label="' + label + '"]');
    const dropdown = !(await primary.isVisible());
    if (dropdown) await summary.click();
    const link = dropdown ? menu.locator('a[aria-label="' + label + '"]') : primary;
    assert.equal(await link.getAttribute('href'), file);
    await link.click();
    const frame = page.frameLocator('iframe[data-page="' + key + '"]');
    await frame.locator('main#main-content').waitFor();
    assert.equal(await link.getAttribute('aria-current'), 'page');
    assert.equal(await menu.getAttribute('open'), null);
    assert.equal(await frame.locator('.game-info-menu a[aria-label="Patch Notes"]').getAttribute('href'), 'patch-notes.html');
    assert.equal(await frame.locator('.game-info-menu').locator(removed).count(), 0);
    assert.equal(await frame.locator('.game-info-menu a[aria-label="Patch Notes"] img').count(), 1);
    assert.equal(page.url(), home);
    if (key === 'cards') {
      const bash = frame.locator('#card-BASH');
      cardTextSize = await bash.locator('.synergy-notes li').first().evaluate(el => getComputedStyle(el).fontSize);
      assert.equal(await bash.locator('h2 [lang=en]').textContent(), 'Bash');
      assert.equal(await bash.locator('.synergy-images img').count(), 2);
      await bash.screenshot({path:'assets/cards/previews/heading-art-' + width + '.png'});
    }
    if (key === 'patch-notes') {
      await page.screenshot({path:'assets/patch-notes/previews/patch-notes-' + width + '.png'});
      const fontSizes = await frame.locator('.change,.change .patch-item').evaluateAll(nodes =>
        [...new Set(nodes.map(node => getComputedStyle(node).fontSize))]);
      assert.deepEqual(fontSizes, [cardTextSize]);
      await checkVersions(frame, width);
      await checkItemFilters(frame, mobile);
      assert.equal(page.context().pages().length, 1);
    }
    console.log(width, key, 'OK');
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  for (const category of ['cards','patch-notes']) fs.mkdirSync('assets/' + category + '/previews', {recursive:true});
  const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {
    for (const width of [1440,390]) await verify(browser, width);
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode = 1;});
