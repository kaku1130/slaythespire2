// Keep Wiki template types separate. A power or keyword may share a card's name.
const cards=require('../../data/cards/english-details.json').cards;
const relicCategory=require('../relics/relic-category.cjs');
const key=name=>name.trim().replaceAll('’',"'").replaceAll('_',' ').toLowerCase();
const cardPages=new Map(),relicPages=new Map(),potionPages=new Map(),enchantments=new Map();
const monsters=new Map(),events=new Map();
const proseNames=new Set();
for(const card of cards){
  const name=/^(Strike|Defend)$/.test(card.name)?card.name+' ('+card.character+')':card.name;
  cardPages.set(key(name),'cards.html#card-'+card.id);
  proseNames.add(name);
}
for(const variant of require('../../data/cards/downloaded-card-images.json').cards.MAD_SCIENCE.variants)
  cardPages.set(key('Mad Science ('+variant.label+')'),'cards.html#card-MAD_SCIENCE--'+variant.slug);
for(const item of require('../../data/relics/catalog.json').items){
  const page=relicCategory(item)==='Ancient'?'ancient':'relics';
  relicPages.set(key(item.nameEn),page+'.html#'+item.id);
  proseNames.add(item.nameEn);
}
for(const item of [...require('../../data/potions/catalog.json').items,...require('../potions/referenced-potions.cjs').extra]){
  const name=item.nameEn||item.name;
  potionPages.set(key(name),'potions.html#'+item.id);
  proseNames.add(name);
}
for(const item of require('../../data/enchantments/catalog.json').items)
  enchantments.set(key(item.name),'enchantments.html#enchantment-'+item.id);
for(const [role,data] of Object.entries(require('../../data/events/catalog.json').roles)){
  for(const event of data.events){
    const name=key(event.en);
    if(!events.has(name))events.set(name,new Map());
    events.get(name).set(role,'events.html#event-'+role+'-'+event.id);
  }
}
const encounters=require('../../data/monsters/catalog.json').items.filter(item=>['Boss','Elite','Hard','Easy'].includes(item.type));
// Prefer encounters named after the monster, then the smallest matching lineup.
for(const item of encounters.sort((a,b)=>b.members.length-a.members.length))
  for(const member of item.members)monsters.set(key(member.name),'monsters.html#monster-'+item.id);
for(const item of encounters)monsters.set(key(item.name),'monsters.html#monster-'+item.id);
for(const [member,encounter] of Object.entries({
  'Eye With Teeth':'Fogmog',Noisebot:'Fabricator','Tough Egg':'Ovicopter',Rocket:'Kaiser Crab',
  'Fat Gremlin':'Gremlin Merc','Sneaky Gremlin':'Gremlin Merc','Test Subject (Phase 3)':'Test Subject'
}))monsters.set(key(member),monsters.get(key(encounter)));

function eventPage(name,card){
  const paths=events.get(key(name));
  return paths?.get(key(card.character))||paths?.values().next().value;
}
const catalogs=new Map([
  ['cards list','cards.html#search'],['cards','cards.html#search'],
  ['relics list','relics.html'],['relics','relics.html'],['relic','relics.html'],
  ['potions list','potions.html'],['potions','potions.html'],['potion','potions.html'],
  ['enchantments','enchantments.html'],['enchantment','enchantments.html'],
  ['enemies','monsters.html']
]);
const genericPowers=new Set(['strength','buffer','abundance']);
function resource(type,name,card){
  if(!name)return;
  const id=key(name);
  switch(type){
    case 'C': case 'C2': return cardPages.get(id)||cardPages.get(key(name+' ('+card.character+')'));
    case 'R': case 'R2': return relicPages.get(id);
    case 'P': case 'P2': return potionPages.get(id);
    case 'BD': case 'BD2': return genericPowers.has(id)?undefined:cardPages.get(id);
    case 'KW': case 'KW2':
      if(['neow','orobas','pael','tezcatara','nonupeipe','tanx','vakuu','darv'].includes(id))return 'ancient.html#ancient-'+id;
      return enchantments.get(id);
    case 'E2': return eventPage(name,card);
    case 'M2': case 'Int2':
      // Wrigglers occur in an event, outside the combat encounter list.
      return id==='wriggler'?eventPage('Dense Vegetation',card):monsters.get(id);
    case '2': return catalogs.get(id)||monsters.get(id)||eventPage(name,card)||cardPages.get(id)||relicPages.get(id)||potionPages.get(id)||enchantments.get(id);
  }
}

// A few references are written as ordinary text or Wiki bold instead of templates.
const prosePattern=new RegExp('(?<![A-Za-z0-9])('+[...proseNames].sort((a,b)=>b.length-a.length)
  .map(name=>name.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&')).join('|')+')(?:s|\\+)?(?![A-Za-z0-9])','g');
function prose(text,escape,link,card){
  let start=0,html='';
  for(const match of text.matchAll(prosePattern)){
    const id=key(match[1]);
    if(genericPowers.has(id)&&id!==key(card.name))continue;
    const url=cardPages.get(id)||relicPages.get(id)||potionPages.get(id);
    html+=escape(text.slice(start,match.index))+link(url,match[0]);
    start=match.index+match[0].length;
  }
  return html+escape(text.slice(start));
}
module.exports={resource,prose};
