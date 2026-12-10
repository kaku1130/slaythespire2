const {prepare}=require('./comment-card-names.cjs');
const aliases=require('./comment-term-aliases.cjs');
module.exports=(text,source)=>{
 const names=new Set(prepare(source).names.map(item=>item.name));
 // Do not touch a complete card title while correcting shorter terms inside prose.
 const chinese=require('../../data/cards/cards-zh-TW.json').cards;
 const cards=[...new Set(chinese.map(card=>card.name))].filter(name=>names.has(name));
 const escaped=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const saved=[];
 if(names.has('手牌'))text=text.replace(/手上|手中|手頭/g,'手牌中');
 if(names.has('格擋'))text=text.replace(/(\d+\s*)格(?!擋)/g,'$1格擋');
 if(cards.length)text=text.replace(new RegExp(cards.sort((a,b)=>b.length-a.length).map(escaped).join('|'),'g'),name=>{saved.push(name);return '\uE000'+(saved.length-1)+'\uE001';});
 const replacements=new Map();
 for(const name of names)for(const alias of aliases[name]||[]){
  // Vulnerable and Frail must be disambiguated manually if both appear in a review.
  if(names.has(alias))continue;
  replacements.set(alias,name);
 }
 // Shield canonical terminology too, so 技能牌 never becomes 技能牌牌 on another run.
 const canonical=[...names].filter(name=>aliases[name]).sort((a,b)=>b.length-a.length);
 if(canonical.length)text=text.replace(new RegExp(canonical.map(escaped).join('|'),'g'),name=>{saved.push(name);return '\uE000'+(saved.length-1)+'\uE001';});
 if(replacements.size)text=text.replace(new RegExp([...replacements.keys()].sort((a,b)=>b.length-a.length).map(escaped).join('|'),'g'),word=>replacements.get(word));
 const english=prepare(text);
 text=english.restore(english.text);
 return text.replace(/\uE000(\d+)\uE001/g,(_,index)=>saved[Number(index)]);
};
