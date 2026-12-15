const {createHash}=require('node:crypto');
const chinese=require('./card-display-names.cjs');
const glossary=new Map(require('../../data/cards/cards-source.json').filter(card=>card.id!=='STRENGTH').map(card=>[card.name,chinese.get(card.id)]).filter(([,name])=>name));
glossary.set('Bungle of Joy',chinese.get('BUNDLE_OF_JOY'));
// Capitalized character names and plural starter-card references in reviews.
glossary.set('Defect','故障機器人');
glossary.set('Defends',chinese.get('DEFEND_DEFECT'));
const escape=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// Match full, capitalized card titles, longest first; ordinary lowercase words remain prose.
const pattern=new RegExp('(?<![A-Za-z])(?:'+[...glossary.keys()].sort((a,b)=>b.length-a.length).map(escape).join('|')+')(?![A-Za-z])','g');
const version=createHash('sha256').update(JSON.stringify([...glossary])).digest('hex');
const terms=require('./comment-game-terms.cjs');
const termMap=new Map(terms.flatMap(([english,chinese,forms=[]])=>[english,...forms].map(form=>[form.toLowerCase(),chinese])));
const termPattern=new RegExp('(?<![A-Za-z])(?:'+[...termMap.keys()].sort((a,b)=>b.length-a.length).map(escape).join('|')+')(?![A-Za-z])','gi');
const terminologyVersion=createHash('sha256').update(version+JSON.stringify(terms)).digest('hex');
function prepare(text){
 const names=[];
 const protect=name=>{const token='ZXQCARD'+String(names.length).padStart(3,'0')+'QXZ';names.push({token,name});return token;};
 // Card titles take priority: e.g. Feel No Pain, Dark Embrace and Exhaust Pile.
 const protectedText=text.replace(pattern,name=>protect(glossary.get(name))).replace(termPattern,(term,index,source)=>{
  const lower=term.toLowerCase(),before=source.slice(Math.max(0,index-20),index),after=source.slice(index+term.length);
  if(lower==='weak'&&(term==='weak'||/^\s+cards?\b/i.test(after)))return term;
  if(term==='power')return term;
  if(lower.startsWith('replay')&&term!=='Replay')return term;
  if(lower==='skill'&&/\buser\s+$/i.test(before))return term;
  if(/^(?:block|blocks)$/.test(lower)&&/^\s+you\s+(?:from|out)/i.test(after))return term;
  if(lower==='block'&&/^\s+direct\s+HP/i.test(after))return term;
  if(lower==='focus'&&/^\s+on\b/i.test(after))return term;
  if(lower==='strength'&&(/^\s+of\b/i.test(after)||/\b(?:its|their|card's)\s+$/i.test(before)))return term;
  if(lower==='hand'&&/on the (?:other|one)\s+$/i.test(before))return term;
  if(lower==='hand'&&/helping\s+$/i.test(before))return term;
  if(lower==='hand'&&(/^-in-hand\b/i.test(after)||/hand-in-$/i.test(before)))return term;
  if(lower==='power'&&/^\s+Potion\b/.test(after))return term;
  return protect(termMap.get(lower));
 });
 return {text:protectedText,names,restore(translated){
  for(const {token,name} of names){
   if(!translated.includes(token))throw Error('Translation lost card-name token: '+token);
   translated=translated.replaceAll(token,name);
  }
  if(/ZXQCARD\d+QXZ/.test(translated))throw Error('Unresolved card-name token');
  return translated;
 }};
}
const emphasizedNames=new Set([...terms.map(([,name])=>name),...chinese.values()]);
function translationParts(text,source,cardNames=[]){
 const names=[...new Set([...prepare(source).names.map(item=>item.name),...cardNames])].sort((a,b)=>b.length-a.length);
 if(!names.length)return [{text,strong:false}];
 const match=new RegExp('(?:'+names.map(escape).join('|')+')(?:[+＋])?','g');
 const parts=[];let end=0;
 for(const item of text.matchAll(match)){
  if(item.index>end)parts.push({text:text.slice(end,item.index),strong:false});
  const term=item[0].replace(/[+＋]$/,'');
  const before=text.slice(0,item.index),after=text.slice(item.index+item[0].length);
  const alreadyQuoted=(before.lastIndexOf('「')>before.lastIndexOf('」')&&after.includes('」'))
    ||(before.lastIndexOf('『')>before.lastIndexOf('』')&&after.includes('』'));
  parts.push({text:item[0],strong:true,...(emphasizedNames.has(term)&&!alreadyQuoted?{quoted:true}:{})});end=item.index+item[0].length;
 }
 if(end<text.length)parts.push({text:text.slice(end),strong:false});
 return parts;
}
module.exports={prepare,version,terminologyVersion,translationParts};
