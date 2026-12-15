process.chdir(require('node:path').resolve(__dirname, '../..'));
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const nav = require('../cards/site-navigation.cjs');
const {writeDesktopPage} = require('../cards/desktop-page-css.cjs');
const {source, patches:catalog} = require('../../data/patch-notes/catalog.json');
const patches = catalog.map(patch => ({
  ...patch,
  sections:patch.sections.map(section => ({
    ...section, groups:section.groups.filter(group => group.heading !== 'Enemies')
  })).filter(section => section.groups.length)
})).filter(patch => patch.sections.length);
const colors = require('../cards/pool-colors.cjs');
const icons = require('../cards/resource-icons.cjs');
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const branch = patch => patch.title.startsWith('Major') ? 'major' : 'beta';
const roles = new Set(['Ironclad','Silent','Regent','Necrobinder','Defect','Fool','Colorless']);
const rolePattern = new RegExp('\\b(' + [...roles].join('|') + ')\\b', 'gi');
const groupRole = heading => heading === 'Colorless Cards' ? 'Colorless' : heading;

// A source item can have several names across releases. Index its aliases
// before rendering so an unlinked mention also uses the same filter.
const items = new Map();
for (const card of require('../../data/cards/english-details.json').cards) items.set(card.name, 'cards/' + card.id);
for (const category of ['relic','potion']) {
  for (const item of require('../../data/' + category + '/catalog.json').items) {
    items.set(item.nameEn || item.name, category + 's/' + item.id);
  }
}
function indexLinks(entries) {
  for (const entry of entries) {
    for (const part of entry.parts) {
      if (typeof part.link === 'string') items.set(part.text.replace(/:$/, ''), part.link.slice(4));
    }
    if (entry.children) indexLinks(entry.children);
  }
}
for (const patch of patches) for (const section of patch.sections) for (const group of section.groups) indexLinks(group.entries);
const names = [...items.keys()].sort((a,b) => b.length - a.length).map(name => name.replace(/[.*+?^$()|[\]\\]/g, '\\$&'));
const mention = new RegExp('(?<![a-zA-Z0-9])(' + names.join('|') + ')(?![a-zA-Z0-9])', 'g');

function itemButton(key, text) {
  return '<button type="button" class="patch-item" data-patch-item="' + esc(key) + '" aria-pressed="false">' + esc(text) + '</button>';
}

// Earlier updates and multiplayer changes also name characters outside their own sections.
function roleMentions(text, heading) {
  if (roles.has(groupRole(heading))) return esc(text);
  return esc(text).replace(rolePattern, name => {
    const role = name[0].toUpperCase() + name.slice(1).toLowerCase();
    return '<button type="button" class="patch-item" data-patch-role="' + role + '" aria-pressed="false">' + name + '</button>';
  });
}

function plainReferences(text, heading) {
  return text.split(mention).map((part, index) => {
    if (index % 2 === 0 || part === 'The Fool') return roleMentions(part, heading);
    const key = items.get(part);
    // These plain-text mentions refer to a power or event option.
    if (part === 'Strength' || (heading === 'Events' && part === 'Chaos')) return esc(part);
    return itemButton(key, part);
  }).join('');
}

function renderPart(part, heading) {
  if (typeof part === 'string') return plainReferences(part, heading);
  if (part.energy) return icons.energy;
  if (part.link) return itemButton(part.link.slice(4), part.text);
  const text = roleMentions(part.text, heading);
  if (part.style === 'b') return '<strong>' + text + '</strong>';
  if (part.style === 'i') return '<em>' + text + '</em>';
  return text;
}

function renderEntries(entries, heading) {
  let html = '', list = false;
  for (const entry of entries) {
    if (entry.paragraph && list) {html += '</ul>'; list = false;}
    if (!entry.paragraph && !list) {html += '<ul>'; list = true;}
    const tag = entry.paragraph ? 'p' : 'li';
    html += '<' + tag + ' class="change">' + entry.parts.map(part => renderPart(part, heading)).join('') +
      (entry.children ? renderEntries(entry.children, heading) : '') + '</' + tag + '>';
  }
  return html + (list ? '</ul>' : '');
}

function renderGroup({heading, entries}) {
  const role = groupRole(heading);
  const content = roles.has(role)
    ? '<button type="button" class="patch-role" data-patch-role="' + role + '" aria-pressed="false">' +
      '<img width="28" height="28" alt="" src="assets/cards/icons/' + role.toLowerCase() + '.webp">' + esc(heading) + '</button>'
    : esc(heading);
  const title = heading ? '<h4>' + content + '</h4>' : '';
  return '<div class="change-group" style="--group-color:' + (colors[role] || '#b9d8f5') + '">' +
    title + renderEntries(entries, heading) + '</div>';
}

function renderPatch(patch) {
  return '<article id="patch-' + patch.version + '" class="release ' + branch(patch) + '" lang="en" data-no-autolink>' +
    '<header class="release-head"><div><time datetime="' + patch.date + '">' + patch.date + '</time>' +
    '<h2>' + esc(patch.title) + ' <span>' + patch.version + '</span></h2></div>' +
    '<a class="source" href="' + esc(patch.source) + '" target="_blank" rel="noopener noreferrer">Full Patch Notes <span aria-hidden="true">↗</span></a></header>' +
    patch.sections.map(section => '<section class="changes"><h3>' + esc(section.title) + '</h3>' +
      (section.subtitle ? '<p class="section-subtitle">' + esc(section.subtitle) + '</p>' : '') +
      section.groups.map(renderGroup).join('') + '</section>').join('') + '</article>';
}

const runtime = 'assets/patch-notes/patch-notes.js';
const version = createHash('sha256').update(fs.readFileSync(runtime)).digest('hex').slice(0,12);
const styles = nav.styles + nav.layoutStyles + icons.styles + fs.readFileSync('assets/cards/search-control.css','utf8') +
  fs.readFileSync('assets/patch-notes/page.css','utf8');
const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Patch Notes｜殺戮尖塔 2</title><link rel="icon" href="assets/cards/icons/site-favicon.ico?v=4">
<style>${styles}</style></head><body>${nav.renderHeader('patch-notes')}
<main id="main-content" class="patch-page" aria-label="Patch Notes"><div class="patch-layout">
<header class="patch-toolbar">
  <div class="search-control"><input id="search" type="text" role="searchbox" inputmode="search" autocomplete="off" placeholder="搜尋版本或更新內容" aria-label="搜尋版本或更新內容"><button type="button" class="search-clear" aria-label="清除搜尋關鍵字"><span class="search-icon" aria-hidden="true">🔍︎</span></button></div>
</header>
<div class="patch-body">${patches.map(renderPatch).join('')}
<p id="no-patches" hidden>沒有符合的更新內容。</p>
<footer><a class="source" href="${esc(source)}" target="_blank" rel="noopener noreferrer">Untapped.gg · Patch Notes ↗</a></footer>
</div></div></main><script src="${runtime}?v=${version}"></script></body></html>`;
writeDesktopPage('patch-notes.html', html, {searchControls:false, attribution:false});
console.log('Built patch-notes.html with ' + patches.length + ' releases');
