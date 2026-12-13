const changes=require('../../data/cards/beta-changes.json').cards;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
module.exports=card=>{
 const beta=changes[card.id];if(!beta)return '';
 const title=beta.kind==='added'?'New in Beta':'Beta changes';
 const label='<a class="card-beta-label" href="'+esc(beta.source)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(title+' · '+card.name+' · 開啟卡片網站')+'">'+title+'</a>';
 const icons=require('./resource-icons.cjs');
 const content=(beta.parts||[]).map(part=>{
  if(part.resource)return part.resource==='energy'?icons.energyFor(beta.character||card.character):icons.star;
  const text=esc(part.text).replace(/\n/g,'<br>');
  if(part.version)return '<span class="card-beta-upgraded">'+text+'</span>';
  return part.color?'<span style="color:'+esc(part.color)+'">'+text+'</span>':text;
 }).join('').replace(/(?:<br>)+$/,'');
 return '<div class="card-beta-status beta-'+beta.kind+'" lang="en">'+label+'<div class="card-beta-content">'+content+'</div></div>';
};
