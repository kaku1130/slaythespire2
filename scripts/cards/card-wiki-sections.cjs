const {pages,rights} = require('../../data/cards/source/wiki-card-sections.json');
const {resource,prose} = require('./wiki-resource-links.cjs');
const {cards} = require('../../data/cards/english-details.json');
const {items:relics} = require('../../data/relics/catalog.json');
const {items:potions} = require('../../data/potions/catalog.json');
const {extra:extraPotions} = require('../potions/referenced-potions.cjs');
const {items:enchantments} = require('../../data/enchantments/catalog.json');
const {names:enchantmentNamesZh} = require('../../data/enchantments/names-zh-tw.json');
const cardNamesZh = require('./card-display-names.cjs');
const colors = require('./pool-colors.cjs');
const icons = require('./resource-icons.cjs');
const wikiLink = require('./wiki-card-link.cjs');
const escape = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const energy = {IE:'Ironclad',SE:'Silent',RE:'Regent',DE:'Defect',NE:'Necrobinder',FE:'Fool',CE:'Colorless'};
const cardRarities = new Map(cards.map(card=>[card.id,card.rarity]));
const relicsById = new Map(relics.map(relic=>[relic.id,relic]));
const potionInfo = new Map(require('../../data/cards/source/untapped-search-zh-Hant.json')
  .filter(item=>item.kind==='potion').map(item=>[item.id,item]));
const potionsById = new Map([
  ...extraPotions.map(potion=>{
    const info=potionInfo.get(potion.id);
    return [potion.id,{...potion,nameEn:potion.name,name:info.name,imagePath:info.image}];
  }),
  ...potions.map(potion=>[potion.id,potion])
]);
const enchantmentNamesById = new Map(enchantments.map(item=>[item.id,enchantmentNamesZh[item.slug]]));
const linkedItems = new Map();
const keywords=require('./keyword-tooltips.cjs').createKeywordTips();
function keyword(name,label){
  // Use the Wiki target even when the prose uses an inflected label.
  return '<b'+keywords.attributes(name)+'>'+escape(label)+'</b>';
}
// Repeated references share one inert template. Icons load only when the tooltip opens.
function renderItemTooltips(){
  const assets=require('../index/data-assets.cjs').load();
  const renderEffect=require('./untapped-effect.cjs');
  return Array.from(linkedItems,([key,item])=>{
    const src=assets[item.imagePath];
    if(!src)throw Error('Missing Wiki tooltip image: '+key);
    const effect=item.descEnParts?renderEffect(item):escape(item.text.description)
      .replace(/\[gold\](.*?)\[\/gold\]/g,'<span style="color:#efc851">$1</span>')
      .replace(/\[blue\](.*?)\[\/blue\]/g,'<span style="color:#87ceeb">$1</span>');
    return '<template id="wiki-'+escape(key)+'"><div class="wiki-item-preview" lang="en">'+
      '<img src="'+escape(src)+'" width="56" height="56" alt="">'+
      '<div class="wiki-item-name">'+escape(item.nameEn)+'</div>'+
      '<div class="wiki-item-effect">'+effect+'</div></div></template>';
  }).join('\n')+keywords.render(assets);
}
function link(url,label) {
  const cardId = url.match(/^cards\.html#card-([^#]+?)(?:--[^#]+)?$/)?.[1];
  const relicId = url.match(/^(?:relics|ancient)\.html#([^#]+)$/)?.[1];
  const potionId = url.match(/^potions\.html#([^#]+)$/)?.[1];
  const enchantmentId = url.match(/^enchantments\.html#enchantment-([^#]+)$/)?.[1];
  const cardRarity = cardRarities.get(cardId);
  const relic = relicsById.get(relicId);
  const potion = potionsById.get(potionId);
  if(relic)linkedItems.set('relic-'+relicId,relic);
  if(potion)linkedItems.set('potion-'+potionId,potion);
  const enchantmentName = enchantmentNamesById.get(enchantmentId);
  const nameZh = cardNamesZh.get(cardId)||relic?.name||potion?.name||enchantmentName;
  return '<a class="card-synergy-link" target="_blank" rel="noopener noreferrer" href="'+escape(url)+'"'+
    (cardRarity?' data-card-rarity="'+escape(cardRarity)+'"':'')+
    (relic?' data-wiki-relic-rarity="'+escape(relic.rarity)+'"':'')+
    (potion?' data-wiki-potion-rarity="'+escape(potion.rarity)+'"':'')+
    (enchantmentName?' data-wiki-enchantment':'')+'>'+escape(label)+
    (nameZh?' <span lang="zh-Hant">'+escape(nameZh)+'</span>':'')+'</a>';
}
function article(title,label,card) {
  const name = title.replace(/^(?:StS2|Slay[ _]the[ _]Spire[ _]2):/i,'');
  const local=resource('2',name,card);
  if(local)return link(local,label||name.replaceAll('_',' '));
  const path = name.split('#').map(part=>encodeURIComponent(part.replaceAll(' ','_'))).join('#');
  return link('https://slaythespire.wiki.gg/wiki/Slay_the_Spire_2:'+path,label||name.replaceAll('_',' '));
}

// Read only the inline constructs used in card explanations. All Wiki prose is escaped.
function template(value,card) {
  const [type,name,alias,last] = value.split('|').map(v=>v.trim());
  const label = alias && !alias.includes('=') ? alias : name;
  // The Dualcast+ mention in the source has a mismatched Zap template target.
  const local=resource(type,name==='Zap'&&label==='Dualcast+'?'Dualcast':name,card);
  if(local)return link(local,label);
  switch (type) {
    case 'Icon2': return name==='ST' ? icons.star : icons.energyFor(energy[name]||card.character);
    case 'C': case 'C2': case '2': return article(name,label,card);
    case 'Main Article': return 'See '+article(name,undefined,card)+'.';
    case 'Beta Only': return ' (Beta)';
    case 'QueryLink2': return escape(last||name);
    case 'FilteredQuery': return escape(value.match(/Display=([^|]+)/)?.[1]||name);
    case 'Asc2': return escape(alias||'Ascension '+name);
    case 'Clear': case 'Ancient Relic Sources': return '';
    case 'KW': case 'KW2': case 'BD': case 'BD2': return keyword(name,label);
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
      return title.startsWith('#') ? link(wikiLink(card).split('#')[0]+title,label||title.slice(1)) : article(title,label,card);
    }
    return prose(part,escape,link,card);
  }).join('').replace(/(?:&#39;){3}(.+?)(?:&#39;){3}/g,'<strong>$1</strong>')
    .replace(/(?:&#39;){2}(.+?)(?:&#39;){2}/g,'<i>$1</i>')
    // Wiki possessives can follow a link or its closing emphasis. Keep them with the English name.
    .replace(/ (<span lang="zh-Hant">[^<]+<\/span><\/a>)((?:<\/(?:strong|i)>)*)((?:&#39;|’)(?:s\b|(?=\s)))/g,'$3 $1$2')
    .replace(/<\/b>((?:&#39;|’)s\b)/g,'$1</b>');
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
    const html = body(section.text,card);
    if (section.level>=4 && group) {
      if (html) group.children.push({heading,html});
    } else {
      group={heading,html,children:[]};
      groups.push(group);
    }
  }
  const priority = ['Notes','Order','Interactions','Cards','Relics','Synergies','Neutral','Anti-Synergies'];
  const order = group=>priority.includes(group.heading) ? priority.indexOf(group.heading) : priority.length;
  const render = ({heading,html})=>'<section><h3>'+escape(heading)+'</h3>'+html+'</section>';
  // Sort after promoting Cards and Relics, which can be nested in a Wiki section.
  const sectionsToShow=groups.flatMap(({heading,html,children})=>{
    if(!html)return children;
    const siblings=[];
    for(const child of children){
      if(child.heading==='Cards'||child.heading==='Relics')siblings.push(child);
      else html+='<h4>'+escape(child.heading)+'</h4>'+child.html;
    }
    return [{heading,html},...siblings];
  });
  return sectionsToShow.sort((a,b)=>order(a)-order(b)).map(render).join('') ||
    '<p lang="zh-Hant" class="wiki-empty">Wiki 目前沒有這張卡的筆記或搭配說明。</p>';
}
function content(card,url,variants,renderVariant) {
  const sections=sectionsFor(card,url);
  if (!variants.length) return renderSections(sections,card);
  // Each Mad Science variant has its own Wiki tab.
  const tabs = new Map();
  let current=variants[0].label;
  for (const section of sections) {
    const [text,next] = section.text.split(/\|-\|([^\n=]+)=/);
    if (!tabs.has(current)) tabs.set(current,[]);
    tabs.get(current).push({...section,text:text.replace('</tabber>','')});
    if (next) current=next;
  }
  return variants.map((variant,i)=>{
    const {label,slug}=variant;
    if (!tabs.has(label)) throw Error('Missing Wiki tab '+label);
    const notes=renderSections(tabs.get(label),card);
    if(renderVariant)return renderVariant(variant,notes,i);
    return '<div data-effect-variant="'+escape(slug)+'"'+(i?' hidden':'')+'>'+notes+'</div>';
  }).join('');
}
function renderPanel(card) {
  const color = colors[card.character]||colors.Shared;
  return '<button type="button" class="card-wiki" aria-controls="synergy-list" data-wiki-url="'+escape(wikiLink(card))+'" style="--synergy-role-color:'+color+'" aria-label="Synergy Cards · '+escape(card.name)+'">'+
    '<img src="'+escape(card.characterIcon)+'" width="24" height="24" alt="" loading="lazy">Synergy Cards</button>';
}
function renderCredit() {
  return '<p class="wiki-credit" lang="zh-Hant" data-no-autolink>節錄自 '+link('https://slaythespire.wiki.gg/wiki/Slay_the_Spire_2:Cards_List','Slay the Spire Wiki ↗')+'<br>'+
    link(rights.url,'CC BY-SA 4.0')+' · 已調整排版</p>';
}

function writeScript() {
  const images = require('../../data/cards/downloaded-card-images.json').cards;
  const panels = Object.fromEntries(cards.map(card=>[card.id,
    content(card,new URL(wikiLink(card)),images[card.id].variants||[])]));
  const script = 'window.cardWikiContent = (panels => id => panels[id])('+JSON.stringify(panels,null,1)+');\n';
  const file = 'assets/cards/wiki-sections.js';
  require('node:fs').writeFileSync(file,script);
  const version = require('node:crypto').createHash('sha256').update(script).digest('hex').slice(0,12);
  return '<script defer src="'+file+'?v='+version+'"></script>';
}
module.exports={renderPanel,renderCredit,renderItemTooltips,writeScript,content};
