const {pages,rights} = require('../../data/cards/source/wiki-card-sections.json');
const {urls} = require('../../data/cards/wiki-links.json');
const {cards} = require('../../data/cards/english-details.json');
const colors = require('./pool-colors.cjs');
const icons = require('./resource-icons.cjs');
const wikiLink = require('./wiki-card-link.cjs');
const escape = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cardLinks = new Map(cards.map(card => [
  /^(Strike|Defend)$/.test(card.name) ? card.name+' ('+card.character+')' : card.name, urls[card.id]
]));
const energy = {IE:'Ironclad',SE:'Silent',RE:'Regent',DE:'Defect',NE:'Necrobinder',FE:'Fool',CE:'Colorless'};
const link = (url,label) => '<a class="card-synergy-link" target="_blank" rel="noopener noreferrer" href="'+escape(url)+'">'+escape(label)+'</a>';
function article(title,label) {
  const name = title.replace(/^(?:StS2|Slay[ _]the[ _]Spire[ _]2):/i,'');
  const path = name.split('#').map(part=>encodeURIComponent(part.replaceAll(' ','_'))).join('#');
  return link('https://slaythespire.wiki.gg/wiki/Slay_the_Spire_2:'+path,label||name.replaceAll('_',' '));
}

// Read only the inline constructs used in card explanations. All Wiki prose is escaped.
function template(value,card) {
  const [type,name,alias,last] = value.split('|').map(v=>v.trim());
  const label = alias && !alias.includes('=') ? alias : name;
  switch (type) {
    case 'Icon2': return name==='ST' ? icons.star : icons.energyFor(energy[name]||card.character);
    case 'C': case 'C2': {
      const url = cardLinks.get(name)||cardLinks.get(name+' ('+card.character+')');
      return url ? link(url,label) : article(name,label);
    }
    case '2': return article(name,alias);
    case 'Main Article': return 'See '+article(name)+'.';
    case 'Beta Only': return ' (Beta)';
    case 'QueryLink2': return escape(last||name);
    case 'FilteredQuery': return escape(value.match(/Display=([^|]+)/)?.[1]||name);
    case 'Asc2': return escape(alias||'Ascension '+name);
    case 'Clear': case 'Ancient Relic Sources': return '';
    default: return '<b>'+escape(label||type)+'</b>';
  }
}
function inline(text,card) {
  const source = text.replace(/\{\{Hatnote\|(.+)\}\}\s*$/,'$1').replace(/<br\s*\/?>/gi,' ')
    .replace(/<math>\\frac\{([^{}]+)\}\{(\d+)\}([^<]*)<\/math>/g,'$1 / $2$3');
  return source.split(/(\{\{[^{}]+\}\}|\[\[[^\]]+\]\])/g).map(part=>{
    if (part.startsWith('{{')) return template(part.slice(2,-2),card);
    if (part.startsWith('[[')) {
      const [title,label] = part.slice(2,-2).split('|');
      return title.startsWith('#') ? link(wikiLink(card).split('#')[0]+title,label||title.slice(1)) : article(title,label);
    }
    return escape(part);
  }).join('').replace(/(?:&#39;){3}(.+?)(?:&#39;){3}/g,'<strong>$1</strong>')
    .replace(/(?:&#39;){2}(.+?)(?:&#39;){2}/g,'<i>$1</i>');
}

function body(text,card) {
  // Retain the actual prose and nested lists, excluding dynamic Wiki queries and layout helpers.
  text = text.replace(/\{\{SortedQuery(?:\/all)?[^\n]*\n[\s\S]*?\}\}/g,()=>{
    if (card.id!=='PERFECTED_STRIKE') return '';
    return '** '+cards.filter(c=>c.name.includes('Strike') && c.rarity!=='Basic' &&
      ['Silent','Regent','Necrobinder','Defect','Fool'].includes(c.character)).map(c=>'{{C2|'+c.name+'}}').join(', ');
  })
    .replace(/<\/?ul>|\{\{(?:Clear|Ancient Relic Sources)\}\}/gi,'').trim();
  const rows = [];
  let depth = 0;
  for (const line of text.split('\n')) {
    const value = line.trim();
    if (!value) continue;
    const stars = value.match(/^\*+/)?.[0].length||0;
    const level = Math.min(stars,depth+1);
    while (depth>level) { rows.push('</li></ul>'); depth--; }
    if (level) {
      rows.push(level>depth ? '<ul><li>' : '</li><li>',inline(value.slice(stars).trim(),card));
      depth=level;
    } else if (value.startsWith('{|')) rows.push('<div class="wiki-values">');
    else if (value==='|}') rows.push('</div>');
    else if (value==='|-') continue;
    else if (/^[!|]/.test(value)) {
      rows.push('<div>'+value.slice(1).split(/!!|\|\|/).map(cell=>'<span>'+inline(cell,card)+'</span>').join('')+'</div>');
    } else rows.push('<p>'+inline(value,card)+'</p>');
  }
  return rows.join('')+'</li></ul>'.repeat(depth);
}

function sectionsFor(card,url) {
  const title = decodeURIComponent(url.pathname.slice('/wiki/'.length)).replaceAll('_',' ');
  const sections = pages[title]?.sections;
  if (!sections) throw Error('Missing Wiki data for '+title);
  // Generated cards live in a separate section of the card that creates them.
  const token = sections.findIndex(s=>s.text.startsWith('{{Card Infobox'));
  if (!url.hash) {
    if (token<0) return sections;
    const after = sections.findIndex((s,i)=>i>token && s.level<=sections[token].level);
    return sections.slice(0,token).concat(after<0 ? [] : sections.slice(after));
  }
  const name = decodeURIComponent(url.hash.slice(1)).replaceAll('_',' ');
  const index = sections.findIndex(s=>s.heading===name);
  if (index<0) throw Error('Missing Wiki section for '+card.id);
  const intro = sections[index].text.replace(/^\{\{Card Infobox[\s\S]*?^\}\}/m,'')
    .replace(/\{\{(?:Keyword|Power) Infobox[^{}]*\}\}/g,'').trim();
  const output = [{heading:'Notes',level:2,text:intro}];
  for (const section of sections.slice(index+1)) {
    if (section.level<=sections[index].level) break;
    if (section.heading==='Notes') output[0].text+='\n\n'+section.text;
    else output.push(section);
  }
  return output;
}
function renderSections(sections,card) {
  const groups = [];
  let group;
  for (const section of sections) {
    const heading = section.heading.replace(/^Anti[ -]?Synerg(?:y|ies)$/i,'Anti-Synergies')
      .replace(/^Synergy$/i,'Synergies').replace(/^Note$/,'Notes').replace(/^c\) /,'');
    if (/^(Unlocking |Tarot Cards$)/.test(heading)) continue;
    const content = body(section.text,card);
    if (section.level>=4 && group) {
      if (content) group.html+='<h5>'+escape(heading)+'</h5>'+content;
    } else {
      group={heading,html:content};
      groups.push(group);
    }
  }
  const priority = ['Notes','Interactions','Order','Synergies','Neutral','Anti-Synergies'];
  const order = group=>priority.includes(group.heading) ? priority.indexOf(group.heading) : priority.length;
  return groups.filter(g=>g.html).sort((a,b)=>order(a)-order(b)).map(g=>
    '<section><h4>'+escape(g.heading)+'</h4>'+g.html+'</section>').join('') ||
    '<p lang="zh-Hant" class="wiki-empty">Wiki 目前沒有這張卡的筆記或搭配說明。</p>';
}
function content(card,url,variants) {
  const sections=sectionsFor(card,url);
  if (!variants.length) return renderSections(sections,card);
  // Mad Science uses a Wiki tab for each variant. Reuse the existing card arrows.
  const tabs = new Map();
  let current=variants[0].label;
  for (const section of sections) {
    const [text,next] = section.text.split(/\|-\|([^\n=]+)=/);
    if (!tabs.has(current)) tabs.set(current,[]);
    tabs.get(current).push({...section,text:text.replace('</tabber>','')});
    if (next) current=next;
  }
  return variants.map(({label,slug},i)=>{
    if (!tabs.has(label)) throw Error('Missing Wiki tab '+label);
    return '<div data-effect-variant="'+escape(slug)+'"'+(i?' hidden':'')+'>'+renderSections(tabs.get(label),card)+'</div>';
  }).join('');
}
function renderPanel(card) {
  const url = new URL(wikiLink(card));
  const color = colors[card.character]||colors.Shared;
  return '<details class="card-wiki" style="--synergy-role-color:'+color+'" data-no-autolink>'+
    '<summary aria-label="Synergy Cards · '+escape(card.name)+'"><h3><img src="'+escape(card.characterIcon)+'" width="24" height="24" alt="" loading="lazy">Synergy Cards</h3></summary>'+
    '<div class="card-wiki-body"><div data-wiki-card="'+escape(card.id)+'"></div>'+
    '<p class="wiki-credit" lang="zh-Hant">節錄自 '+link(url.href,'Slay the Spire Wiki ↗')+'<br>'+
    link(rights.url,'CC BY-SA 4.0')+' · 已調整排版</p></div></details>';
}

// Keep the closed catalogue small. Only materialize markup for cards that are opened.
function installWikiPanels(panels) {
  function expand(panel) {
    if (!panel.matches('details.card-wiki[open]')) return;
    const body = panel.querySelector('[data-wiki-card]');
    if (body.hasChildNodes()) return;
    body.innerHTML = panels[body.dataset.wikiCard];
    const variant = panel.closest('[data-card-variant]')?.dataset.cardVariant;
    if (variant) {
      for (const entry of body.querySelectorAll('[data-effect-variant]')) entry.hidden=entry.dataset.effectVariant!==variant;
    }
  }
  document.addEventListener('toggle',event=>expand(event.target),true);
  document.querySelectorAll('details.card-wiki[open]').forEach(expand);
}

function writeScript() {
  const images = require('../../data/cards/downloaded-card-images.json').cards;
  const panels = Object.fromEntries(cards.map(card=>[card.id,
    content(card,new URL(wikiLink(card)),images[card.id].variants||[])]));
  const script = '('+installWikiPanels.toString()+')('+JSON.stringify(panels,null,1)+');\n';
  const file = 'assets/cards/wiki-sections.js';
  require('node:fs').writeFileSync(file,script);
  const version = require('node:crypto').createHash('sha256').update(script).digest('hex').slice(0,12);
  return '<script defer src="'+file+'?v='+version+'"></script>';
}
module.exports={renderPanel,writeScript,content};
