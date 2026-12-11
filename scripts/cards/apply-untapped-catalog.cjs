process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),write=(p,d)=>fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n');
const source=read('data/cards/source/untapped-catalog-latest.json');
const index=read('data/cards/source/untapped-search-en.json').filter(c=>c.kind==='card');
assert.equal(source.cards.length,index.length,'Fetch must complete before applying');
const old=read('data/cards/cards-source.json'),oldMap=new Map(old.map(c=>[c.id,c]));
const english=read('data/cards/english-details.json'),detailMap=new Map(english.cards.map(c=>[c.id,c]));
const chinese=read('data/cards/cards-zh-TW.json'),zhMap=new Map(chinese.cards.map(c=>[c.id,c]));
const localized=new Map(read('data/cards/source/untapped-search-zh-Hant.json').filter(c=>c.kind==='card').map(c=>[c.id,c]));
const localizedDetails=fs.existsSync('data/cards/source/untapped-details-zh-Hant.json')?new Map(read('data/cards/source/untapped-details-zh-Hant.json').cards.map(c=>[c.id,c])):new Map();
const capitalize=s=>s.charAt(0).toUpperCase()+s.slice(1);
const effects=s=>(s||'').replace(/<\/?g>/g,'').replace(/\s/g,'');
const changed=[],added=[],beta={},stats={},cards=[],details=[],zh=[];
for(const raw of source.cards){
 if(raw.id.startsWith('MAD_SCIENCE-'))continue;
 const previous=oldMap.get(raw.id),prior=detailMap.get(raw.id),local=localized.get(raw.id),priorZh=zhMap.get(raw.id);
 assert(local,raw.id+' Chinese name');
 const pool=capitalize(raw.card.color),type=raw.tags[1],rarity=raw.tags[0],cost=raw.metadata.Cost;
 const energy=cost==='X'?-1:/^\d+$/.test(cost)?Number(cost):undefined;
 const effect=raw.effect,slug=raw.href.split('/').pop();
 const nameZh=priorZh?.name||local.name;
 const localizedEffect=localizedDetails.get(raw.id)?.effect;
 const baseZh=localizedEffect?.base||local.text.join('\n').replace(/\[E\]/g,'<e/>').replace(/\[S\]/g,'<s/>');
 const upgradedZh=localizedEffect?.upgraded??priorZh?.descUpgraded??baseZh;
 const card={...previous,id:raw.id,name:raw.name,pool,type,rarity,slug,energy,descBase:effect.base,descUpgraded:effect.upgraded||effect.base,upgrade:effect.upgraded?previous?.upgrade||{}:undefined,sourceEn:raw.url};
 cards.push(card);zh.push({...priorZh,id:raw.id,name:nameZh,slug,descBase:baseZh,descUpgraded:upgradedZh});
 details.push({...prior,id:raw.id,name:raw.name,nameZh,character:pool,type,rarity,source:raw.url,sourceEn:raw.url,effect,effectParts:raw.effectParts,
  stats:[{label:'Energy cost',value:energy===undefined?'No cost (unplayable)':(energy===-1?'X':energy)+'<e/>'},{label:'Type',value:type},{label:'Rarity',value:rarity},{label:'Character',value:pool}],
  image:prior?.image||'assets/cards/images/downloaded/'+raw.id.toLowerCase()+'.png',characterIcon:'assets/cards/icons/'+(['Fool','Ironclad','Silent','Regent','Necrobinder','Defect','Colorless'].includes(pool)?pool.toLowerCase():'other')+'.webp',builds:prior?.builds||[],keywords:prior?.keywords||[],aliases:priorZh?.aliases||[]});
 if(!previous)added.push(raw.id);
 else if(effects(prior?.effect.base)!==effects(effect.base)||effects(prior?.effect.upgraded)!==effects(effect.upgraded)||previous.energy!==energy||raw.beta)changed.push(raw.id);
 if(raw.beta)beta[raw.id]={...raw.beta,source:raw.url,character:pool};
 stats[raw.id]={url:raw.url,...raw.stats};
}
// Keep the existing nine-variant Mad Science control in one catalog entry.
const mad=oldMap.get('MAD_SCIENCE');if(mad){cards.push(mad);details.push(detailMap.get(mad.id));zh.push(zhMap.get(mad.id));}
write('data/cards/cards-source.json',cards);english.cards=details;english.checkedAt=source.checkedAt;english.descriptionSource=source.source;write('data/cards/english-details.json',english);
chinese.cards=zh;chinese.retrievedDate=source.checkedAt.slice(0,10);write('data/cards/cards-zh-TW.json',chinese);
write('data/cards/beta-changes.json',{source:source.source,checkedAt:source.checkedAt,cards:beta});
write('data/cards/choice-stats.json',{source:source.source,checkedAt:source.checkedAt,mode:'Singleplayer',acts:[1,2,3],cards:stats});
const special=read('data/cards/special-cards.json');special.cards=special.cards.filter(c=>!cards.some(card=>card.id===c.card.id));write('data/cards/special-cards.json',special);
const auditPath='data/cards/untapped-update-audit.json';
const previousAudit=fs.existsSync(auditPath)?read(auditPath):null;
if(!previousAudit||previousAudit.checkedAt!==source.checkedAt)write(auditPath,{checkedAt:source.checkedAt,source:source.source,sourceCount:source.cards.length,catalogCount:cards.length,added,changed,betaLabels:Object.keys(beta).length,fool:cards.filter(c=>c.pool==='Fool').length,refreshImages:[...added,...changed]});
console.log(JSON.stringify({cards:cards.length,added:added.length,changed:changed.length,beta:Object.keys(beta).length,fool:cards.filter(c=>c.pool==='Fool').length}));

const characters=read('data/builds/characters.json');
const fool=characters.characters.find(c=>c.id==='fool');
fool.cards=source.cards.filter(c=>c.card.color==='fool').map(c=>({id:c.id,name:c.name,rarity:c.tags[0].toLowerCase(),type:c.tags[1].toLowerCase(),cost:c.metadata.Cost||'',description:c.effect.base.replace(/<e\/>/g,'[E]').replace(/<s\/>/g,'[S]'),image:'assets/cards/images/downloaded/'+c.id.toLowerCase()+'.png'}));
write('data/builds/characters.json',characters);
