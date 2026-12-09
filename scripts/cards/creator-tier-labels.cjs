const {characters}=require('../../data/cards/creator-tiers.json');
const palette=require('../../data/cards/tier-palette.json');
const rarityColors=require('./rarity-text-colors.cjs');
const tierColors={A:rarityColors.Rare,B:'#4f9bd9',C:rarityColors.Common,D:rarityColors.Starter};
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
module.exports=(card,{tierSuffix=false,tierPrefix=false,padded=false,linked=true,authors=['Jorbs'],preview=false}={})=>{
 const lists=characters[card.character];if(!lists)return '';
 return authors.map(author=>{
  const rating=preview?require('./preview-ratings.cjs')[card.id]?.find(item=>item.author===author):null;
  const list=preview?{url:rating?.source,name:rating?.sourceName}:lists[author],tier=preview?rating?.tier:list?.ratings[card.id];
  if(!tier||tier==='—')return '';
  const color=tierColors[tier]||palette[tier]?.background||(tier==='F'?'#b595dd':'#788491');
  const label=tierPrefix?'Tier '+tier:tierSuffix?(tier==='—'?'Unranked':tier+'-Tier'):tier;
  const displayLabel=padded?' '+label+' ':label;
  if(!linked)return '<span class="detail-creator-rating" data-author="'+author+'"><span class="creator-tier-badge" data-tier="'+esc(tier)+'" style="--creator-tier-color:'+esc(color)+'" aria-label="'+esc(author+' '+(tier==='—'?'Unranked':'Tier '+tier))+'">'+esc(displayLabel)+'</span></span>';
  return '<a class="detail-creator-rating" data-author="'+author+'" href="'+esc(list.url)+'" target="_blank" rel="noopener noreferrer" title="'+esc(list.name+' · '+(tier==='—'?'未列入此清單':'Tier '+tier))+'"><span class="creator-tier-badge" data-tier="'+esc(tier)+'" style="--creator-tier-color:'+esc(color)+'" aria-label="'+esc(author+' '+(tier==='—'?'Unranked':'Tier '+tier))+'">'+esc(label)+'</span></a>';
 }).join('');
};
