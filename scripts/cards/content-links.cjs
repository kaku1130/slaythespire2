const fs=require('node:fs'),path=require('node:path');
const read=file=>JSON.parse(fs.readFileSync(path.resolve(__dirname,'../..',file),'utf8'));
const cards=[...read('data/cards/english-details.json').cards,...read('data/cards/special-cards.json').cards.map(item=>item.detail)];
const sourceUrls=read('data/cards/source/untapped-effects.json').urls;
const slug=value=>value.toLowerCase().replace(/[’'.!]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const decode=value=>value.replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&(amp|quot|apos|lt|gt);/g,(_,name)=>({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'}[name]));
const clean=value=>decode(value).replace(/[’‘]/g,"'").trim();
const byUrl=new Map(),byName=new Map(),byId=new Map();
function remember(item,url,category){
 const entry={url,category,id:item.id,name:item.nameEn||item.name,character:item.character};
 byId.set(item.id,entry);
 for(const name of [item.nameEn,item.name,item.nameZh])if(name&&(!byName.has(clean(name))||item.character==='Ironclad'))byName.set(clean(name),entry);
 for(const source of [item.sourceEn,item.source,item.sourceZh,item.url])if(source&&source!== 'https://sts2.untapped.gg/en/cards')byUrl.set(decode(source),url);
}
function cardUrl(card){
 const candidates=[card.id.toLowerCase().replaceAll('_','-'),slug(card.name)];
 return sourceUrls.find(url=>candidates.some(name=>url.endsWith('/'+name))&&url.includes('/'+card.character.toLowerCase()+'/'))
  ||sourceUrls.find(url=>candidates.some(name=>url.endsWith('/'+name)))
  ||(card.sourceEn?.startsWith('https://sts2.untapped.gg/en/')?card.sourceEn:'https://sts2.untapped.gg/en/cards/'+card.character.toLowerCase()+'/'+slug(card.name));
}
for(const card of cards)remember(card,'cards.html#card-'+card.id,'cards');
for(const category of ['relic','potion'])for(const item of read('data/'+category+'s/catalog.json').items)remember(item,(category==='relic'&&require('../relics/relic-category.cjs')(item)==='Ancient'?'ancient':category+'s')+'.html#'+item.id,category+'s');
const enchantmentNames=read('data/enchantments/names-zh-tw.json').names;
for(const item of read('data/enchantments/catalog.json').items)remember({...item,nameZh:enchantmentNames[item.slug]},'enchantments.html#enchantment-'+item.id,'enchantments');
const names=[...byName.keys()].sort((a,b)=>b.length-a.length);
const escape=value=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// These names also denote powers; an explicit card link still resolves normally.
const powerNames=new Set(cards.filter(card=>['BUFFER','ABUNDANCE','STRENGTH'].includes(card.id)).flatMap(card=>[card.name,card.nameZh]));
const pattern=new RegExp('(?<![A-Za-z0-9])(?:'+names.filter(name=>name.length>1&&!powerNames.has(name)).map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?:s)?(?![A-Za-z0-9])','g');
const unlinkedMention=text=>/^(?:Strikes|Defends)$/i.test(text);
function references(text,character){
 return [...clean(text.replace(/<[^>]*>/g,'')).matchAll(pattern)].filter(match=>!unlinkedMention(match[0])).map(match=>{
  const name=byName.has(match[0])?match[0]:match[0].slice(0,-1);
  const card=character&&cards.find(card=>card.character===character&&[card.name,card.nameZh].includes(name));
  return {text:match[0],entry:card?{...byName.get(name),url:'cards.html#card-'+card.id,id:card.id}:byName.get(name)};
 }).filter(match=>match.entry);
}
function linkText(text){
 // Work on escaped names, leaving all surrounding entities and typography intact.
 const decoded=decode(text);
 let end=0,result='';
 for(const match of decoded.matchAll(pattern)){
  if(unlinkedMention(match[0]))continue;
  const entry=byName.get(match[0])||byName.get(match[0].slice(0,-1));
  if(!entry)continue;
  result+=escape(decoded.slice(end,match.index))+'<a class="content-resource-link" href="'+entry.url+'" target="_blank" rel="noopener noreferrer">'+escape(match[0])+'</a>';
  end=match.index+match[0].length;
 }
 return end?result+escape(decoded.slice(end)):text;
}
function linkProse(html){
 const stack=[];
 return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]+>|[^<]+/gi,token=>{
  if(token.startsWith('<')){
   if(/^<\//.test(token)){const tag=token.match(/^<\/([\w-]+)/)?.[1].toLowerCase();const i=stack.findLastIndex(item=>item.tag===tag);if(i>=0)stack.length=i;}
   else if(!/^<(?:script|style)\b|^<!/i.test(token)){
    const tag=token.match(/^<([\w-]+)/)?.[1].toLowerCase();
    if(tag&&!/^(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/.test(tag)&&!token.endsWith('/>'))stack.push({tag,skip:/^(?:a|button|select|textarea|code|pre|h[1-6]|footer|nav)$/.test(tag)||/class="[^"]*(?:source|attribution)/.test(token)||/\sdata-no-autolink\b/.test(token)});
   }
   return token;
  }
  return stack.some(item=>/^(?:p|li|dd|figcaption)$/.test(item.tag))&&!stack.some(item=>item.skip)?linkText(token):token;
 });
}
function normalize(html){
 // Script bodies include serialized documents and must be handled by their own generators.
 const normalized=html.split(/(<script\b[^>]*>[\s\S]*?<\/script>)/gi).map(part=>/^<script/i.test(part)?part:part.replace(/<a\b([^>]*?)href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g,(original,before,href,after,body)=>{
  if(/data-same-tab|site-brand|site-nav|catalog-untapped-link|catalog-spirebird-link|downloaded-card-source|card-synergy-link|card-beta-label/.test(before+after)||/^(?:untapped\.gg|spirebird\.com|Untapped\.gg)/.test(clean(body.replace(/<[^>]+>/g,''))))return original;
  const plain=decode(href),text=clean(body.replace(/<[^>]+>/g,''));
  if(unlinkedMention(text))return body;
  let url=byUrl.get(plain);
  const localCard=plain.match(/(?:^|\/)cards\.html#card-([^#?]+)/);
  if(localCard)url=byId.get(localCard[1])?.url;
  const localResource=plain.match(/(?:^|\/)(?:ancient|relics|potions|enchantments)\.html#([^#?]+)/);
  if(localResource)url=byId.get(localResource[1])?.url;
  const isResource=/(?:\/cards\/|\/card\/|\/relics?\/|\/potions?\/|\/enchantments\/|wiki\.gg\/wiki\/Slay_the_Spire_2:|(?:^|\/)(?:ancient|relics|potions|enchantments)\.html)/.test(plain);
  if(!url&&isResource){
   const id=(before+after).match(/data-card-id="([^"]+)"/)?.[1];
   const title=(before+after).match(/title="([^"]+)"/)?.[1];
   const name=byName.has(text)?text:names.find(name=>text===name||text.startsWith(name+'(')||text.startsWith(name+'+('));
   url=byId.get(id)?.url||byName.get(clean(title||''))?.url||byName.get(name)?.url;
   if(!url){
    const tail=plain.split('/').pop()?.split('#')[0];
    const source=sourceUrls.find(candidate=>candidate.endsWith('/'+tail));
    url=byUrl.get(source);
   }
   if(!url&&/^(?:ancient|relics|potions|enchantments)\.html#/.test(plain))url=plain;
  }
  if(!url)return original;
  const attrs=(before.trimEnd()+' href="'+url+'"'+after).replace(/\s+(?:target|rel|data-same-tab)="[^"]*"/g,'');
  return '<a '+attrs.trim()+' target="_blank" rel="noopener noreferrer">'+body+'</a>';
 })).join('');
 return linkProse(normalized);
}
module.exports={normalize,cardUrl,references};
