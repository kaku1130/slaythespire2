const images=require('../../data/cards/downloaded-card-images.json').cards;
module.exports=card=>{
 const effects=[card.effect.base,card.effect.upgraded,...(images[card.id]?.variants||[]).flatMap(variant=>[variant.effect?.base,variant.effect?.upgraded])]
  .filter(Boolean).join(' ').replace(/<[^>]*>/g,' ');
 return ['Draw','Weak','Vulnerable','Exhaust','Retain','Ethereal'].filter(keyword=>new RegExp('\\b'+keyword+'\\b','i').test(effects));
};
