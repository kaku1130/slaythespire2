const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const source = 'https://sts2.untapped.gg/en/patch-notes';
const directory = path.resolve(__dirname, '../../data/patch-notes');
const releaseDate = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Taipei'});

async function get(url) {
  const response = await fetch(url, {signal: AbortSignal.timeout(30000)});
  assert(response.ok, url + ' HTTP ' + response.status);
  return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
}

function decode(text) {
  return text.replace(/&(#x[\da-f]+|#\d+|amp|gt|lt|quot|apos|nbsp);/gi, (_, code) => {
    if (code.startsWith('#')) return String.fromCodePoint(code[1] === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1)));
    return {amp:'&', gt:'>', lt:'<', quot:'"', apos:"'", nbsp:' '}[code];
  });
}
const plain = html => decode(html.replace(/<[^>]+>/g, '')).trim();

function releases(html) {
  const result = [];
  for (const [, route, body] of html.matchAll(/<a\b[^>]*href="(\/en\/patch-notes\/v[\d.]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const heading = body.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)?.[1];
    const match = plain(heading || '').match(/^(Beta Patch Notes|Major Update(?: #\d+)?)\s*[-–]\s*(v[\d.]+)$/i);
    if (!match) continue;
    const [, title, version] = match;
    const timestamp = body.match(/<time\b[^>]*datetime="([^"]+)"/i)?.[1];
    assert(timestamp && route.endsWith('/' + version), 'Invalid release ' + version);
    const date = releaseDate.format(new Date(timestamp));
    result.push({version, title, date, source:new URL(route + '?tab=notes', source).href});
  }
  assert(result.length && new Set(result.map(item => item.version)).size === result.length, 'Missing or duplicate releases');
  return result;
}

// Extract note data only. Source HTML, decorative images and scripts never enter the page.
function groupsOf(html) {
  const groups = [];
  const parents = [];
  const spans = [];
  let group, row, link;
  function addGroup(heading) {
    group = {heading, entries:[]};
    groups.push(group);
  }
  for (const [token] of html.matchAll(/<h3\b[^>]*>[\s\S]*?<\/h3>|<[^>]+>|[^<]+/gi)) {
    if (token.startsWith('<h3')) {
      addGroup(plain(token));
    } else if (/^<(li|p)\b/.test(token)) {
      if (!group) addGroup('');
      const entry = {parts:[]};
      if (token.startsWith('<p')) entry.paragraph = true;
      (row ? (row.children ??= []) : group.entries).push(entry);
      parents.push(row);
      row = entry;
    } else if (token === '</li>' || token === '</p>') {
      row = parents.pop();
    } else if (token.startsWith('<span')) {
      spans.push(token.match(/\bclass="sts-text-([bi])"/)?.[1]);
    } else if (token === '</span>') {
      spans.pop();
    } else if (token.startsWith('<a ')) {
      link = token.match(/\bhref="(\/en\/(?:cards|relics|potions)\/[a-z0-9-]+)"/i)?.[1];
    } else if (token === '</a>') {
      link = undefined;
    } else if (row && token.startsWith('<img') && token.includes('sts-icon-energy')) {
      row.parts.push({energy:true});
    } else if (row && token[0] !== '<') {
      const text = decode(token);
      const style = spans.findLast(Boolean);
      row.parts.push(link || style ? {text, link, style} : text);
    }
  }
  assert(!parents.length && !spans.length && !link, 'Unbalanced markup in notes');
  for (const group of groups) group.entries = group.entries.filter(entry => entry.parts.length || entry.children?.length);
  const entryText = entry => entry.parts.map(part => typeof part === 'string' ? part : part.text || '').join('') +
    (entry.children || []).map(entryText).join('');
  const captured = groups.map(group => group.heading + group.entries.map(entryText).join('')).join('');
  const compact = text => text.replace(/\s+/g, '');
  assert(compact(captured) === compact(plain(html)), 'Missing or reordered text in patch section');
  for (const group of groups) group.heading = group.heading.replace(/:$/, '');
  return groups.filter(group => group.heading || group.entries.length);
}

function sectionsOf(html, version) {
  const headings = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)];
  const sections = [];
  for (const [index, match] of headings.entries()) {
    const title = plain(match[1]).toUpperCase().replace(/\s*:\s*$/, '').replace(' AND ', ' & ');
    if (!['CONTENT & BALANCE', 'CONTENT', 'BALANCE'].includes(title)) continue;
    const content = html.slice(match.index + match[0].length, headings[index + 1]?.index);
    const groups = groupsOf(content);
    // Some early releases put a section-wide heading immediately before the first class.
    const subtitle = groups[0]?.entries.length === 0 ? groups.shift().heading : undefined;
    const count = rows => rows.reduce((n, entry) => n + Number(!entry.paragraph) + count(entry.children || []), 0);
    assert.equal(groups.reduce((n, group) => n + count(group.entries), 0), (content.match(/<li\b/g) || []).length, version + ' incomplete notes');
    assert(groups.length, version + ' empty section ' + title);
    sections.push({title, subtitle, groups});
  }
  assert(sections.length, version + ' has no content or balance section');
  return sections;
}

async function sync() {
  const patches = releases(await get(source));
  for (let i = 0; i < patches.length; i += 3) {
    await Promise.all(patches.slice(i, i + 3).map(async patch => {
      patch.sections = sectionsOf(await get(patch.source), patch.version);
    }));
  }
  fs.mkdirSync(directory, {recursive:true});
  fs.writeFileSync(path.join(directory, 'catalog.json'), JSON.stringify({source, patches}, null, 2) + '\n');
  console.log('Synced ' + patches.length + ' releases from ' + patches[0].version + ' to ' + patches.at(-1).version);
}

if (require.main === module) sync().catch(error => {console.error(error); process.exitCode = 1;});
module.exports = {releases, sectionsOf};
