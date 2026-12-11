const changes=require('../../data/cards/beta-changes.json').cards;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
module.exports=card=>{
 const beta=changes[card.id];if(!beta)return '';
 const label='<a class="card-beta-label beta-'+beta.kind+'" href="'+esc(beta.source)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(beta.label+' · '+card.name+' · 開啟卡片網站')+'">'+esc(beta.label)+'</a>';
 return '<div class="card-beta-status">'+label+'</div>';
};
