const escape = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const keywordTips=new Map(Object.values(require('../../data/cards/source/catalog-en.json').hoverTips)
  .filter(tip=>/^(keyword|power|orb|static):/.test(tip.key)&&!tip.key.endsWith('_DYNAMIC'))
  .map(tip=>[tip.title,tip]));
// Changelogs use plain text. Only match combat terms, not character or item names.
const effects=[...keywordTips.keys(),'Aim','Arrow','Dislodge','Impaled','Melody','Osty','Orb Slot',
  'Orb Slots','Regen','Ritual','Shoot','Shot','Star','Stars','Stun','Stunned','Upgrade','Upgraded'];
const effectPattern=new RegExp('\\b(?:'+effects.sort((a,b)=>b.length-a.length).join('|')+')\\b','g');
for(const [title,description] of Object.entries(require('../../data/cards/keyword-tooltips.json'))){
  keywordTips.set(title,{title,description});
}
const keywordAliases=new Map([['Stunned','Stun'],['Stars','Star'],['Shot','Shoot'],['transform','Transform'],
  ['Upgraded','Upgrade'],['Retained','Retain'],['Orb Slots','Orb Slot'],['Orbs','Orb'],
  ['Elites','Elite'],['Rest Sites','Rest Site'],['Relics','Relic'],['Wax Relics','Wax Relic'],
  ['Potions','Potion'],['Debuffs','Debuff'],['?','Unknown Room']]);

const keywordTip=name=>keywordTips.get(keywordAliases.get(name)||name);
// Track definitions per output page so unused tooltips never enter the page.
function createKeywordTips(){
  const linkedKeywords=new Map();
  function attributes(name,tip=keywordTip(name)){
    if(!tip)return '';
    const id=tip.title.toLowerCase().replace(/[^a-z0-9]+/g,'-')+(tip.sourceIcon?'-alternate':'');
    linkedKeywords.set(id,tip);
    return ' role="button" tabindex="0" aria-expanded="false" data-wiki-keyword="'+id+'"';
  }
  function renderKeywordTooltips(assets,renderTitle){
    return Array.from(linkedKeywords,([id,tip])=>{
      const icon=assets[tip.icon];
      const title=renderTitle?renderTitle(tip):(icon?'<img src="'+escape(icon)+'" width="28" height="28" alt="">':'')+escape(tip.title);
      const effect=escape(tip.description)
        .replace(/&lt;g&gt;(.*?)&lt;\/g&gt;/g,'<span class="wiki-keyword-gold">$1</span>')
        .replace(/&lt;b&gt;(.*?)&lt;\/b&gt;/g,'<span class="wiki-keyword-value">$1</span>');
      return '<template id="wiki-keyword-'+id+'"><div class="wiki-item-preview wiki-keyword-preview" lang="en">'+
        '<div class="wiki-item-name">'+title+'</div>'+
        '<div class="wiki-item-effect">'+effect+'</div></div></template>';
    }).join('\n');
  }
  return {attributes,render:renderKeywordTooltips};
}
module.exports={createKeywordTips,effectPattern,keywordTip};
