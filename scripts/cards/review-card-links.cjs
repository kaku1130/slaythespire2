const cards=require('../../data/cards/cards-source.json');
const chinese=new Map(require('../../data/cards/cards-zh-TW.json').cards.map(c=>[c.id,c.name]));
const terminology=require('./comment-game-terms.cjs');
const terms=new Set(terminology.map(([name])=>name));
const chineseTerms=new Set(terminology.map(([,name])=>name));
const termMap=new Map(terminology.flatMap(([en,zh,forms=[]])=>[en,...forms].map(name=>[name.toLowerCase(),zh])));
const {prepare,translationParts}=require('./comment-card-names.cjs');
const displayNames=require('./card-display-names.cjs');
const byName=new Map();
for(const card of cards){
 if(card.pool==='Token'&&terms.has(card.name))continue;
 if(!byName.has(card.name))byName.set(card.name,[]);
 byName.get(card.name).push(card);
}
// The original review spells Bundle of Joy as "Bungle of Joy".
byName.set('Bungle of Joy',byName.get('Bundle of Joy'));
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const pattern=new RegExp('(?<![A-Za-z])('+[...byName.keys()].sort((a,b)=>b.length-a.length).map(escape).join('|')+')(?:s)?(?:[+＋])?(?![A-Za-z])','g');
const termPattern=new RegExp('(?<![A-Za-z])(?:'+[...termMap.keys()].sort((a,b)=>b.length-a.length).map(escape).join('|')+')(?![A-Za-z])','gi');
function termParts(part){
 if(part.cardId)return [part];
 const allowed=new Set(prepare(part.text).names.map(n=>n.name));
 const result=[];let end=0;
 for(const m of part.text.matchAll(termPattern)){if(!allowed.has(termMap.get(m[0].toLowerCase())))continue;
 if(m.index>end)result.push({text:part.text.slice(end,m.index)});
 result.push({text:m[0],searchTerm:m[0]});end=m.index+m[0].length;
 }
 if(end<part.text.length)result.push({text:part.text.slice(end)});return result;
}
module.exports=(source,translation,character)=>{
 const originalParts=[],referenced=new Map();let end=0;
 for(const match of source.matchAll(pattern)){
  const candidates=byName.get(match[1]);
  const card=candidates.find(c=>c.pool===character)||candidates[0];
  if(match.index>end)originalParts.push({text:source.slice(end,match.index)});
  const cardUrl=require('./card-source-link.cjs')({...card,character:card.pool});
  originalParts.push({text:match[0],cardId:card.id,cardUrl});
  // Older translations use the previous glossary. Match both spellings only
  // for cards mentioned in the original, then display the current title.
  const name=displayNames.get(card.id);
  const reference={id:card.id,cardUrl,name};
  referenced.set(chinese.get(card.id),reference);
  referenced.set(name,reference);
  end=match.index+match[0].length;
 }
 if(end<source.length)originalParts.push({text:source.slice(end)});
 const parts=translationParts(translation,source,referenced.keys()).map(part=>{
  const reference=referenced.get(part.text.replace(/[+＋]$/,''));
  if(!reference)return chineseTerms.has(part.text)?{...part,searchTerm:part.text}:part;
  const suffix=part.text.match(/[+＋]$/)?.[0]||'';
  return {...part,text:reference.name+suffix,cardId:reference.id,cardUrl:reference.cardUrl};
 });
 return {originalParts:originalParts.flatMap(termParts),translationParts:parts,translation:parts.map(part=>part.text).join('')};
};
