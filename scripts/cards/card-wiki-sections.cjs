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
const cardsById = new Map(cards.map(card=>[card.id,card]));
const images = require('../../data/cards/downloaded-card-images.json').cards;
const assets = require('../index/data-assets.cjs').load();
const renderEffect = require('./untapped-effect.cjs');
const noteCardEffect = require('./note-card-effect.cjs');
const noteKeywords = require('./note-keywords.cjs');
const {expand,renderGallery}=require('./wiki-note-contents.cjs');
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
const enchantmentsById = new Map(enchantments.map(item=>[item.id,
  {...item,nameEn:item.name,name:enchantmentNamesZh[item.slug]}]));
const linkedItems = new Map();
// Plain links sometimes use an encounter name instead of a monster template.
const encounterIcons=new Map();
for(const key of Object.keys(require('../../data/cards/source/wiki-note-icons.json').icons)){
  if(!key.startsWith('M2|'))continue;
  const name=key.slice(3),url=resource('M2',name,{character:'Shared'});
  if(url?.startsWith('monsters.html#'))encounterIcons.set(url,noteKeywords.wikiIcon('M2',name));
}
const keywords=require('./keyword-tooltips.cjs').createKeywordTips();
function keyword(name,label,sourceIcon){
  // Use the Wiki target even when the prose uses an inflected label.
  let tip=noteKeywords.definition(name);
  if(sourceIcon&&tip&&sourceIcon!==noteKeywords.details(name)?.src){
    tip={...tip,sourceIcon};
  }
  const icon=noteKeywords.icon(name,sourceIcon);
  const text=icon?'<span class="note-item-start">'+icon+escape(label)+'</span>':escape(label);
  return '<b'+keywords.attributes(name,tip)+'>'+text+'</b>';
}
// Match category words only after the Wiki parser has resolved item names
// such as "Block Potion" to their own previews.
function categoryText(text){
  return escape(text).replace(/\b(Relic|Potion)s?\b/gi,(label,kind)=>
    keyword(kind.toLowerCase()==='relic'?'Relic':'Potion',label));
}
function titleText(name,nameZh){
  return '<span lang="en">'+escape(name)+'</span>'+(nameZh?' <span lang="zh-Hant">'+escape(nameZh)+'</span>':'');
}
function keywordTitle(tip){
  const {src:defaultSrc,nameZh}=noteKeywords.details(tip.title)||{};
  const src=tip.sourceIcon||defaultSrc;
  const icon=src?noteKeywords.previewIcon('<img src="'+escape(src)+'" width="28" height="28" alt="">',tip.title):'';
  return icon+'<span>'+titleText(tip.title,nameZh)+'</span>';
}
function cardPreview(key,card){
  const slug=key.split('--')[1];
  const art=images[card.id];
  const variant=slug&&art.variants?.find(v=>v.slug===slug);
  if(slug&&!variant)throw Error('Missing card variant: '+key);
  const src=(variant||art.variants?.[0]||art).base;
  const {cost,effect}=noteCardEffect(card,variant);
  const info=[cost,escape(variant?.label||card.type)].filter(Boolean).join(' · ');
  return {src,name:card.name,nameZh:cardNamesZh.get(card.id),info,effect};
}
function itemIcon(key,item){
  if(key.startsWith('card-')){
    const slug=key.split('--')[1];
    const variant=slug&&images[item.id].variants?.find(v=>v.slug===slug);
    return noteKeywords.cardIcon(item,variant?.label);
  }
  const type=key.startsWith('relic-')?'R2':key.startsWith('potion-')?'P2':'KW2';
  return noteKeywords.wikiIcon(type,item.nameEn)||assets[item.imagePath]||item.image;
}
function itemPreview(key,item){
  if(key.startsWith('card-'))return cardPreview(key,item);
  const effect=item.descEnParts?renderEffect(item):escape(item.text.description)
    .replace(/\[gold\](.*?)\[\/gold\]/g,'<span style="color:#efc851">$1</span>')
    .replace(/\[blue\](.*?)\[\/blue\]/g,'<span style="color:#87ceeb">$1</span>');
  return {src:itemIcon(key,item),name:item.nameEn,nameZh:item.name,effect};
}
// Repeated references share one inert template, including multiplayer cards.
function renderItemTooltips(){
  return Array.from(linkedItems,([key,{item,url}])=>{
    const {src,name,nameZh,info,effect}=itemPreview(key,item);
    if(!src)throw Error('Missing Wiki tooltip image: '+key);
    const img='<img src="'+escape(src)+'" width="56" height="56" alt="">';
    const art=noteKeywords.imageLink(img,url,name,!!info);
    const title='<div class="wiki-item-name">'+titleText(name,nameZh)+'</div>';
    return '<template id="wiki-'+escape(key)+'"><div class="wiki-item-preview" lang="en">'+
      art+(info?'<div>'+title+'<div class="wiki-card-info">'+info+'</div></div>':title)+
      '<div class="wiki-item-effect">'+effect+'</div></div></template>';
  }).join('\n')+keywords.render(assets,keywordTitle);
}
function link(url,label,buffName,sourceIcon,originalItem=false) {
  if(url==='relics.html'||url==='potions.html')return categoryText(label);
  const cardId = url.match(/^cards\.html#card-([^#]+?)(?:--[^#]+)?$/)?.[1];
  const relicId = url.match(/^(?:relics|ancient)\.html#([^#]+)$/)?.[1];
  const potionId = url.match(/^potions\.html#([^#]+)$/)?.[1];
  const enchantmentId = url.match(/^enchantments\.html#enchantment-([^#]+)$/)?.[1];
  const card = cardsById.get(cardId);
  const relic = relicsById.get(relicId);
  const potion = potionsById.get(potionId);
  const enchantment = enchantmentsById.get(enchantmentId);
  // Named enchantments are Wiki keywords with their own art and description.
  const keywordId=enchantment&&'enchantment-'+enchantmentId;
  const item=card||relic||potion||enchantment;
  // A buff can link to the card that grants it, e.g. Echo Form.
  const buffSrc=card&&buffName&&noteKeywords.wikiIcon('BD2',buffName);
  let text=escape(label),src=sourceIcon||encounterIcons.get(url);
  if(item){
    const key=card?url.split('#')[1]:relic?'relic-'+relicId:potion?'potion-'+potionId:'keyword-'+keywordId;
    linkedItems.set(key,{item,url});
    src=sourceIcon||buffSrc||itemIcon(key,item);
  }
  if(src){
    const icon='<img class="note-item-icon" src="'+escape(src)+'" alt="" width="24" height="24" loading="lazy">';
    // Keep the icon with the first word when the rest of the link wraps.
    text=text.replace(/^\S+/,word=>'<span class="note-item-start">'+icon+word+'</span>');
  }
  return '<a class="card-synergy-link" target="_blank" rel="noopener noreferrer" href="'+escape(url)+'"'+
    (originalItem?' data-original-item':'')+
    (card?' data-card-rarity="'+escape(card.rarity)+'"':'')+
    (buffSrc?' data-note-buff="'+escape(buffName)+'"':'')+
    (relic?' data-wiki-relic-rarity="'+escape(relic.rarity)+'"':'')+
    (potion?' data-wiki-potion-rarity="'+escape(potion.rarity)+'"':'')+
    (enchantment?' data-wiki-enchantment data-wiki-keyword="'+escape(keywordId)+'"':'')+'>'+text+'</a>';
}
function article(title,label,card,sourceIcon) {
  if(/^wikipedia:/i.test(title)){
    const page=title.replace(/^wikipedia:/i,'').replaceAll(' ','_');
    return link('https://en.wikipedia.org/wiki/'+page,label||page.replaceAll('_',' '));
  }
  if(title.startsWith('Downfall:'))return link('https://slaythespire.wiki.gg/wiki/'+title.replaceAll(' ','_'),label||title);
  const name = title.replace(/^(?:StS2|Slay[ _]the[ _]Spire[ _]2):/i,'');
  const term=name.split('#')[0].replaceAll('_',' ');
  sourceIcon=sourceIcon||noteKeywords.wikiIcon('KW2',term)||noteKeywords.wikiIcon('BD2',term);
  const local=resource('2',name,card);
  if(local)return link(local,label||name.replaceAll('_',' '),undefined,sourceIcon);
  const path = name.split('#').map(part=>encodeURIComponent(part.replaceAll(' ','_'))).join('#');
  return link('https://slaythespire.wiki.gg/wiki/Slay_the_Spire_2:'+path,label||name.replaceAll('_',' '),undefined,sourceIcon);
}

// Read only the inline constructs used in card explanations. All Wiki prose is escaped.
function template(value,card,originalGame) {
  const [type,name,alias,last] = value.split('|').map(v=>v.trim());
  const label = alias && !alias.includes('=') ? alias : name;
  const key=type.startsWith('Int')?name+'|'+alias:name;
  const tag=last==='2'&&!type.endsWith('2')?type+'2':type;
  const src=noteKeywords.wikiIcon(tag,key);
  // Trivia often compares a sequel card with an identically named original.
  if(originalGame&&last!=='2'&&/^(C|R|M|E|Int|BD)$/.test(type)){
    return link('https://slaythespire.wiki.gg/wiki/'+encodeURIComponent(name.replaceAll(' ','_')),label,undefined,src,/^[CRP]$/.test(type));
  }
  // The Dualcast+ mention in the source has a mismatched Zap template target.
  if(name==='Zap'&&label==='Dualcast+')return template('C2|Dualcast|Dualcast+',card);
  const local=resource(type,name,card);
  if(local)return link(local,label,type==='BD'||type==='BD2'?name:undefined,src);
  switch (type) {
    case 'Icon': case 'Icon2': return src?standaloneIcon(src,name==='ST'?'Star':'Energy'):name==='ST' ? icons.star : icons.energyFor(energy[name]||card.character);
    case 'C': case 'C2': case 'M2': case 'E2': case 'Int2': case 'StS2': case '2': return article(name,label,card,src);
    case 'Main Article': return 'See '+article(name,undefined,card)+'.';
    case 'Beta Only': return ' (Beta)';
    case 'QueryLink': case 'QueryLink2': return categoryText(last||name);
    case 'FilteredQuery': return escape(value.match(/Display=([^|]+)/)?.[1]||name);
    case 'Asc2': return article('Ascension',alias||'Ascension '+name,card,src);
    case 'FoolNoun': return name==='p'?'their':'them';
    case 'Regent2Nav': return article('The Sealed Throne#References','Regent references',card);
    case 'Clear': case 'Ancient Relic Sources': return '';
    case 'Frame': return keyword(name,label);
    case 'KW': case 'KW2': case 'BD': case 'BD2': return keyword(name,label,src);
    default: return '<b>'+escape(label||type)+'</b>';
  }
}
function standaloneIcon(src,label){
  return '<img class="note-keyword-icon" src="'+escape(src)+'" alt="'+escape(label)+'" width="20" height="20" loading="lazy">';
}
function inline(text,card,originalGame=false) {
  const source = text.replace(/\{\{Hatnote\|(.+)\}\}\s*$/,'$1').replace(/<br\s*\/?>/gi,' ')
    .replace(/<math>\\frac\{([^{}]+)\}\{(\d+)\}([^<]*)<\/math>/g,'$1 / $2$3');
  return source.split(/(\{\{[^{}]+\}\}|\[\[[^\]]+\]\]|\[https?:\/\/[^\]]+\])/g).map(part=>{
    if (part.startsWith('{{')) return template(part.slice(2,-2),card,originalGame);
    if (/^\[https?:\/\//.test(part)){
      const [,url,label]=part.match(/^\[(\S+?)(?:\s+(.+))?\]$/);
      return link(url,label||'↗');
    }
    if (part.startsWith('[[')) {
      const [title,label] = part.slice(2,-2).split('|');
      if(title.startsWith('Category:'))return '';
      if(title.startsWith('File:StS2 Map-')){
        const event=title.includes('Event');
        const src=event?noteKeywords.wikiIcon('E2','Brain Leech'):noteKeywords.wikiIcon('M2','Wriggler');
        return src?standaloneIcon(src,event?'Event':'Monster'):'';
      }
      if(originalGame&&!title.includes(':')&&!title.startsWith('#')){
        const icon=noteKeywords.wikiIcon('KW2',title)||noteKeywords.wikiIcon('M',title);
        return link('https://slaythespire.wiki.gg/wiki/'+title.replaceAll(' ','_'),label||title,undefined,icon);
      }
      if(title==='#Relics'||title==='#Potions')return categoryText(label||title.slice(1));
      return title.startsWith('#') ? link(wikiLink(card).split('#')[0]+title,label||title.slice(1)) : article(title,label,card);
    }
    return prose(part,categoryText,link,card);
  }).join('').replace(/(?:&#39;){3}(.+?)(?:&#39;){3}/g,'<strong>$1</strong>')
    .replace(/(?:&#39;){2}(.+?)(?:&#39;){2}/g,'<i>$1</i>')
    // Wiki possessives can follow a link or its closing emphasis. Keep them with the English name.
    .replace(/(<\/a>(?:<\/(?:strong|i)>)*)((?:&#39;|’)(?:s\b|(?=\s)))/g,'$2$1')
    .replace(/<\/b>((?:&#39;|’)s\b)/g,'$1</b>')
    // Wrap adjacent punctuation with the name without making it clickable.
    .replace(/\(?<a [^>]*><span class="note-item-start">.*?<\/a>[.,;:!?)\]]*/g,'<span class="note-item-group">$&</span>');
}

function body(text,card,heading) {
  const format=value=>inline(value,card,heading==='Trivia');
  if(text.includes('<gallery')){
    return text.split(/<gallery[^>]*>([\s\S]*?)<\/gallery>/g).map((part,i)=>
      i%2?renderGallery(part,card,format):body(part,card,heading)).join('');
  }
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
      rows.push(level>depth ? '<ul><li>' : '</li><li>',format(value.slice(stars).trim()));
      depth=level;
    } else if (value.startsWith('{|')) rows.push('<div class="wiki-values">');
    else if (value==='|}') rows.push('</div>');
    else if (value==='|-') continue;
    else if (/^[!|]/.test(value)) {
      rows.push('<div>'+value.slice(1).split(/!!|\|\|/).map(format).map(cell=>'<span>'+cell+'</span>').join('')+'</div>');
    } else rows.push('<p>'+format(value)+'</p>');
  }
  return rows.join('')+'</li></ul>'.repeat(depth);
}

function sectionsFor(card,url) {
  const title = decodeURIComponent(url.pathname.slice('/wiki/'.length)).replaceAll('_',' ');
  const sections = pages[title]?.sections;
  if (!sections) throw Error('Missing Wiki data for '+title);
  // Keep the nested token's Contents on its parent as well as its own page.
  // Skip the stat box, which is already shown by the interactive card preview.
  const stripBox=text=>text.replace(/^\{\{Card Infobox[\s\S]*?^\}\}/m,'')
    .replace(/\{\{(?:Keyword|Power) Infobox[^{}]*\}\}/g,'').trim();
  if (!url.hash) {
    const token=sections.findIndex(s=>s.text.startsWith('{{Card Infobox'));
    if (token<0) return sections;
    const result=sections.slice();
    result[token]={...sections[token],text:stripBox(sections[token].text),token:true};
    for(let i=token+1;i<sections.length&&sections[i].level>sections[token].level;i++){
      result[i]={...sections[i],level:4};
    }
    return result;
  }
  const name = decodeURIComponent(url.hash.slice(1)).replaceAll('_',' ');
  const index = sections.findIndex(s=>s.heading===name);
  if (index<0) throw Error('Missing Wiki section for '+card.id);
  const intro=stripBox(sections[index].text);
  const output = [{heading:'Notes',level:2,text:intro}];
  let end=index+1;
  for(;end<sections.length&&sections[end].level>sections[index].level;end++){
    const section=sections[end];
    if (section.heading==='Notes') output[0].text+='\n\n'+section.text;
    else output.push(section);
  }
  // Luminesce is hosted on a relic page. There is no parent card in this list
  // to display the shared interactions, acquisition rules or trivia.
  if(card.id==='LUMINESCE')output.push(...sections.slice(0,index),...sections.slice(end));
  return output;
}
function renderSections(sections,card) {
  const groups = [];
  let group;
  for (const section of sections.flatMap(s=>expand(s,card))) {
    const heading = section.heading.replace(/^Anti[ -]?Synerg(?:y|ies)$/i,'Anti-Synergies')
      .replace(/^Synergy$/i,'Synergies').replace(/^Note$/,'Notes').replace(/^c\) /,'');
    const html = body(section.text,card,heading);
    if (section.level>=4 && group) {
      if (html) group.children.push({heading,html});
    } else {
      group={heading,html,token:section.token,children:[]};
      groups.push(group);
    }
  }
  const priority = ['Notes','Order','Interactions','Cards','Relics','Synergies','Neutral','Anti-Synergies'];
  const order = group=>priority.includes(group.heading) ? priority.indexOf(group.heading) : priority.length;
  const headingText=heading=>{
    const match=/^(Obtaining|Unlocking|Creating) (.+)$/.exec(heading);
    return match?match[1]+' '+inline('{{C2|'+match[2]+'}}',card):categoryText(heading);
  };
  const render = ({heading,html,token})=>'<section><h3>'+(token?template('C2|'+heading,card):headingText(heading))+'</h3>'+html+'</section>';
  // Sort after promoting Cards and Relics, which can be nested in a Wiki section.
  const sectionsToShow=groups.flatMap(({heading,html,children,token})=>{
    if(!html)return children;
    const siblings=[];
    for(const child of children){
      if(child.heading==='Cards'||child.heading==='Relics')siblings.push(child);
      else html+='<h4>'+headingText(child.heading)+'</h4>'+child.html;
    }
    return [{heading,html,token},...siblings];
  });
  return sectionsToShow.sort((a,b)=>order(a)-order(b)).map(render).join('') ||
    '<p class="wiki-empty">No notes or synergies are available on the Wiki for this card.</p>';
}
function content(card,url,variants,renderVariant) {
  const sections=sectionsFor(card,url);
  if (!variants.length) return renderSections(sections,card);
  // Each Mad Science variant has its own Wiki tab.
  const tabs = new Map();
  const shared=[];
  let current=variants[0].label;
  for (const section of sections) {
    if(section.text.includes('<tabber>')){
      shared.push({...section,text:section.text.split('<tabber>')[0].trim()});
      continue;
    }
    const [text,next] = section.text.split(/\|-\|([^\n=]+)=/);
    if (!tabs.has(current)) tabs.set(current,[]);
    tabs.get(current).push({...section,text:text.replace('</tabber>','')});
    if (next) current=next;
  }
  return variants.map((variant,i)=>{
    const {label,slug}=variant;
    if (!tabs.has(label)) throw Error('Missing Wiki tab '+label);
    const notes=renderSections([...shared,...tabs.get(label)],card);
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
  const panels = Object.fromEntries(cards.map(card=>[card.id,
    content(card,new URL(wikiLink(card)),images[card.id].variants||[])]));
  const script = 'window.cardWikiContent = (panels => id => panels[id])('+JSON.stringify(panels,null,1)+');\n';
  const file = 'assets/cards/wiki-sections.js';
  require('node:fs').writeFileSync(file,script);
  const version = require('node:crypto').createHash('sha256').update(script).digest('hex').slice(0,12);
  return '<script defer src="'+file+'?v='+version+'"></script>';
}
module.exports={renderPanel,renderCredit,renderItemTooltips,writeScript,content};
