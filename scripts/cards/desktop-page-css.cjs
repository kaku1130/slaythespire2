const fs = require('node:fs');
const path = require('node:path');

// Bundle each desktop index's styles in cascade order.
function writeDesktopPage(page, html, {searchControls = true, attribution = true} = {}) {
  if (html.includes('id="search"') && !html.includes('src="assets/cards/search-input.js"')) html = html.replace(/(<html\b[^>]*>)/i, '$1<script src="assets/cards/search-input.js"></script>');
  html=require('./content-links.cjs').normalize(html);
  const basename = path.basename(page, '.html');
  const referenceVersion=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'../../assets/cards/resource-target.js'))).digest('hex').slice(0,12);
  if(!html.includes('src="assets/cards/resource-target.js'))html=html.replace('</body>','<script src="assets/cards/resource-target.js?v='+referenceVersion+'"></script></body>');
  html=require('../index/page-load-progress.cjs')(html);
  const scrollVersion=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'../../assets/cards/page-scroll.js'))).digest('hex').slice(0,12);
  if (!/src="assets\/cards\/page-scroll\.js(?:\?[^" ]*)?"/.test(html)) html = html.replace('</body>', '<script src="assets/cards/page-scroll.js?v='+scrollVersion+'"></script></body>');
  if (searchControls && !html.includes('src="assets/cards/search-controls.js"')) html = html.replace('</body>', '<script src="assets/cards/search-controls.js"></script></body>');
  const name = basename;
  const stickyMenu = ['ancient','relics','potions','enchantments','monsters','events'].includes(basename) ? require('./catalog-sticky-menu.cjs') : null;
  if (stickyMenu) html = html.replace('</body>', '<script>' + stickyMenu.script + '</script></body>');
  const stackedCards=basename==='cards'?require('./card-stacked-layout.cjs'):'';
  const stylesheet = path.posix.join('assets', name, name + '.css');
  fs.mkdirSync(path.dirname(stylesheet), {recursive: true});
  const styleTags = /<style>([\s\S]*?)<\/style>|<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="([^"]+)"[^>]*>/g;
  const styles = [];
  // Embedded detail templates contain style tags inside JavaScript strings.
  const scripts = [];
  const protectedHtml = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, script => '<!--page-script-' + (scripts.push(script) - 1) + '-->');
  const content = basename==='cards' ? protectedHtml : require('./page-previews.cjs')(protectedHtml,basename);
  const updated = content.replace(styleTags, (_, inlineCss, linkedPath) => {
    const source = linkedPath || page;
    const css = linkedPath ? fs.readFileSync(linkedPath, 'utf8') : inlineCss;
    const rebased = css.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))\s*\)/gi, (match, doubleQuoted, singleQuoted, unquoted) => {
      const url = doubleQuoted ?? singleQuoted ?? unquoted;
      if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(url)) return match;
      const asset = path.posix.join(path.posix.dirname(source), url);
      return 'url(' + JSON.stringify(path.posix.relative(path.posix.dirname(stylesheet), asset)) + ')';
    });
    styles.push(rebased.trim());
    return styles.length === 1 ? '<link rel="stylesheet" href="' + stylesheet + '">' : '';
  }).replace(/<!--page-script-(\d+)-->/g, (_, index) => scripts[Number(index)]);
  if (!styles.length) throw new Error('Missing stylesheet for ' + page);
  if (['cards','ancient','relics','potions'].includes(basename)) styles.push(require('./rarity-labels.cjs'));
  styles.push(require('./filter-selection-style.cjs'));
  if (basename==='cards'||content.includes('data-card-preview=')||content.includes('data-wiki-keyword=')) styles.push(require('./wiki-card-tooltip.cjs').styles);
  const itemCards=['ancient','relics','potions','enchantments'].includes(basename)?require('./item-card-layout.cjs'):'';
  const mobileSources=['cards','ancient','relics','potions'].includes(basename)?'\n@media screen and (max-width:600px), screen and (orientation:landscape) and (max-height:500px) and (max-width:1000px) and (hover:none) and (pointer:coarse) {html body main#main-content #card-scroll .card-detail[data-catalog-layout] :is(.detail-card-sources,.downloaded-card-links),html body main#main-content .entry>.catalog-source-links {display:none!important}}\n':'';
  fs.writeFileSync(stylesheet, styles.join('\n\n') + '\n' + require('./page-frame.cjs') + '\n' + require('../index/navigation-icons.cjs').styles + require('./page-scroll.cjs') + itemCards + mobileSources + (stickyMenu?.styles || '') + stackedCards);
  if (!attribution) {
    fs.writeFileSync(page, updated);
    require('./version-stylesheet.cjs')(page,stylesheet);
    return;
  }
  fs.writeFileSync(page, updated.replace('</body>', "<footer class=\"site-attribution\" style=\"flex:0 0 auto;margin:32px 0 0;padding:6px 16px;line-height:1.4;text-align:center;font-size:12px;color:var(--muted,#aab6c4)\">" + (typeof attribution === 'string' ? attribution : require('./source-credit.cjs')) + "</footer><script>(()=>{const main=document.getElementById('main-content');const footer=document.querySelector('.site-attribution');const content=main.querySelector(':scope > .split-body, :scope > .card-scroll, :scope > .catalog-scroll, :scope > .build-layout .build-content')||main;content.append(footer);})();</script>" + '</body>'));
  require('./version-stylesheet.cjs')(page,stylesheet);
}

module.exports = {writeDesktopPage};
