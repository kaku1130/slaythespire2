const images=require('../../data/cards/downloaded-card-images.json').cards;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
module.exports=(card,{prefix='detail-'+card.id.toLowerCase(),showTierRating=true}={})=>{
 const cleanName=name=>name.replace(/[\p{P}\p{S}]/gu,'').trim();
 const displayName=cleanName(card.nameZh);
 const aliases=[...new Set((card.aliases||[]).map(cleanName))].filter(name=>name&&name!==displayName);
 const previewName=displayName+(aliases.length?'('+aliases.join('、')+')':'');
 const displayNameHtml='<span class="downloaded-card-primary-name">'+esc(previewName)+'</span>';
 const image=images[card.id];
 if(!image?.base&&!image?.unavailable)throw Error('Missing downloaded card image: '+card.id);
 const variants=image.variants||[];
 const hasVariants=variants.length>0;
 const hasUpgrade=card.effect.upgraded!==null&&!!image.upgraded;
 const baseId=prefix+'-image-base',upgradedId=prefix+'-image-upgraded';
 const picture=(src,version,id,variant=null,index=0)=>{
  const name=card.name+(variant?' ('+variant.label+')':'')+(version==='upgraded'?'+':'');
  const effect=(variant?.effect||card.effect)[version]||card.effect.base;
  return '<img class="downloaded-card-image" data-card-image-version="'+version+'"'+(variant?' data-card-variant="'+esc(variant.slug)+'"':'')+' id="'+id+'" src="'+esc(src+(image[version+'Revision']?'?v='+image[version+'Revision'].slice(0,12):''))+'" alt="'+esc(name+' — '+effect.replace(/<[^>]*>/g,''))+'" width="512" height="654" loading="lazy" decoding="async"'+(version==='upgraded'||index>0?' hidden':'')+'>';
 };
 const art=hasVariants?variants.map((variant,index)=>picture(variant.base,'base',baseId+'-'+index,variant,index)+picture(variant.upgraded,'upgraded',upgradedId+'-'+index,variant,index)).join(''):
  (image.unavailable?'<span class="downloaded-card-unavailable" lang="zh-Hant">來源網站尚無此卡的完整卡圖</span>':picture(image.base,'base',baseId))+(hasUpgrade?picture(image.upgraded,'upgraded',upgradedId):'');
 const variantData=hasVariants?' data-card-variants="'+esc(JSON.stringify(variants.map(v=>({slug:v.slug,label:v.label,source:v.source}))))+'"':'';
 const chevron=direction=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(direction<0?'M15 5l-7 7 7 7':'M9 5l7 7-7 7')+'"/></svg>';
 const variantArrows=hasVariants?[-1,1].map(direction=>'<button type="button" class="downloaded-card-arrow" data-card-variant-step="'+direction+'" aria-label="'+(direction<0?'上一個':'下一個')+' Mad Science 版本" aria-controls="'+prefix+'-images">'+chevron(direction)+'</button>').join('')+'<span class="sr-only" data-card-variant-status aria-live="polite" aria-atomic="true">1 / '+variants.length+' · '+esc(variants[0].label)+'</span>':'';
 const source=variants[0]?.source||require('./card-source-link.cjs')(card);
 const rawCost=(card.stats.find(stat=>stat.label==='Energy cost')?.value||'').split('→')[0].replace(/<[^>]*>/g,'').trim();
 const cost=/^(?:\d+|X)$/.test(rawCost)?rawCost:'none';
 const metadataButton=(kind,value,label,html)=>'<button type="button" class="card-metadata-filter" data-card-filter-kind="'+kind+'" data-card-filter-value="'+esc(value)+'" aria-pressed="false" aria-label="篩選'+label+'" title="篩選'+label+'">'+html+'</button>';
 const metadata='<div class="card-metadata-filters" aria-label="卡牌篩選">'+metadataButton('energy',cost,'能量 '+(cost==='none'?'無費用':cost),esc(cost==='none'?'—':cost)+(cost==='none'?'':require('./resource-icons.cjs').energyFor(card.character)))+metadataButton('type',card.type,'Type '+card.type,esc(card.type))+metadataButton('rarity',card.rarity,'Rarity '+card.rarity,esc(card.rarity==='Basic'?'Starter':card.rarity))+'</div>';
 return '<article class="card-detail" data-card-layout="compact" data-catalog-layout="true" data-card-presentation="download" data-effect-version="base"'+(hasVariants?' data-card-variant="'+esc(variants[0].slug)+'"':'')+' data-preview-name="'+esc(previewName)+'" data-character="'+esc(card.character)+'" data-card-name-en="'+esc(card.name)+'" aria-labelledby="'+prefix+'-title" lang="en">'+
 '<header class="downloaded-card-heading">'+
 '<h2 class="downloaded-card-title" id="'+prefix+'-title"><button type="button" class="detail-name-zh downloaded-card-source" lang="zh-Hant" data-source-url="'+esc(source)+'" aria-haspopup="dialog" title="'+esc(card.name+' · 放大卡片')+'">'+displayNameHtml+'</button>'+(hasUpgrade||hasVariants?'<button type="button" class="card-upgrades-toggle" data-all-card-upgrades aria-label="切換全部卡牌升級" aria-pressed="false" title="切換全部卡牌升級">+</button>':'')+'</h2>'+
 '</header>'+
 '<figure class="downloaded-card-art" id="'+prefix+'-images"'+variantData+'>'+art+variantArrows+'</figure>'+
 metadata+require('./render-choice-stats.cjs')(card)+require('./render-beta-changes.cjs')(card)+
 '</article>';
};
