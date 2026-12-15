const {createHash}=require('node:crypto');
const translations=require('../../data/cards/preview-creator-translations-zh-TW.json').comments;
const {lists}=require('../../data/cards/preview-creator-ratings.json');
const cards=[...require('../../data/cards/english-details.json').cards,...require('../../data/cards/special-cards.json').cards.map(item=>item.detail)];
module.exports=Object.fromEntries(cards.map(card=>[card.id,['Jorbs','Baalorlord'].map(author=>{
 const list=lists.find(list=>list.character===card.character&&list.author===author);
 const rating=list?.ratings[card.id];
 const translation=translations[author+':'+card.character+':'+card.id];
 if(rating?.comment&&(!translation||translation.sourceHash!==createHash('sha256').update(rating.comment).digest('hex')))throw Error('Missing current translation: '+author+' '+card.id);
 return {...require('./review-card-links.cjs')(rating?.comment||'',translation?.text||'',card.character),author,tier:rating?.tier||null,comment:rating?.comment||'',source:list?.url||'',sourceName:list?.name||''};
})]));
