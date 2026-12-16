const images=require('../../data/cards/downloaded-card-images.json').cards;
const {renderPanel}=require('./card-wiki-sections.cjs');
const icons=require('./resource-icons.cjs');
const renderParts=require('../event/untapped-effect.cjs');
function upgradeSentenceBreaks(html){
 const tokens=html.match(/<[^>]*>|[^<]+/g)||[];
 return tokens.map((token,index)=>token.startsWith('<')?token:token.replace(/([.。])[\t \r\n]*/g,(match,period,offset)=>{
   if(period==='.'&&/\d/.test(token[offset-1]||'')&&/\d/.test(token[offset+1]||''))return match;
   const following=token.slice(offset+match.length)+tokens.slice(index+1).filter(part=>!part.startsWith('<')).join('');
   return period+(following.trim()?'<br>':'');
 })).join('');
}
function englishNameLink(name,source){
 return '<a class="downloaded-card-source" lang="en" href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+'</a>';
}
function cardSummary(card,variants,source){
 const cost=card.stats.find(stat=>stat.label==='Energy cost')?.value.replace('<e/>','');
 const energy=icons.energyFor(card.character);
 const character='<img src="'+esc(card.characterIcon)+'" alt="'+esc(card.character)+'" title="'+esc(card.character)+'" width="32" height="32" loading="lazy">';
 const costChange=card.effect.upgraded?.match(/^Cost changes from (\d+) to (\d+)\.?\s*/i);
 const price=value=>value&&value!=='No cost (unplayable)'?'<strong class="effect-cost'+(Number(value)<Number(cost)?' reduced':'')+'">'+esc(value)+energy+'</strong>':'';
 const facts='<dl class="card-facts">'+
   '<div><dt>Type</dt><dd data-fact-type="'+esc(card.type)+'">'+esc(card.type)+'</dd></div>'+
   '<div><dt>Character</dt><dd>'+character+'</dd></div>'+
   '<div><dt>Rarity</dt><dd data-fact-rarity="'+esc(card.rarity)+'">'+esc(card.rarity)+'</dd></div></dl>';
 const plain=text=>esc(text).replaceAll('&lt;e/&gt;',energy).replaceAll('&lt;s/&gt;',icons.star).replaceAll('&lt;g&gt;','<em>').replaceAll('&lt;/g&gt;','</em>');
 function upgradedDescription(){
   const change=costChange;
   const costLabel=price(change?change[2]:cost);
   const line=(html,attrs='')=>'<p'+attrs+'><span class="effect-text">'+(costLabel?costLabel+'<br>':'')+upgradeSentenceBreaks(html)+'</span></p>';
   if(variants.length)return variants.map((v,i)=>line(plain(v.effect.upgraded),' data-effect-variant="'+esc(v.slug)+'"'+(i?' hidden':''))).join('');
   let parts=card.effectParts?.upgraded;
   let text=card.effect.upgraded;
   if(change){
     // A cost-only upgrade reuses the base effect. Other upgrades retain their own formatting.
     let skip=change[0].length;
     text=text.slice(skip);
     if(!text){
       text=card.effect.base;
       parts=card.effectParts?.base;
     }else{
       parts=parts?.flatMap(part=>{
         if(!skip)return [part];
         const value=part.text||'';
         const rest=value.slice(skip);
         skip=Math.max(0,skip-value.length);
         return rest?[{...part,text:rest}]:[];
       });
     }
   }
   if(!parts?.length)return line(plain(text));
   return line(parts.map(part=>{
     if(part.color==='#efc851'&&part.text?.trim()){
       const term=esc(part.text.trim());
       return '<button type="button" data-effect-search="'+term+'" aria-label="搜尋 '+term+'">'+esc(part.text)+'</button>';
     }
     return renderParts({descEnParts:[part]}).replaceAll(icons.energy,energy);
   }).join(''));
 }
 const upgrade=card.effect.upgraded||variants.length?'<div class="card-upgrade-info"><h3>'+englishNameLink(card.name+'+',source)+'</h3>'+upgradedDescription()+'</div>':'';
 const stats=require('./render-choice-stats.cjs')(card);
 return upgrade+'<template class="synergy-meta">'+facts+stats+'</template>';
}
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
module.exports=(card,{prefix='detail-'+card.id.toLowerCase(),showTierRating=true}={})=>{
 const previewName=card.nameZh;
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
 return '<article class="card-detail" data-card-layout="compact" data-catalog-layout="true" data-card-presentation="download" data-effect-version="base"'+(hasVariants?' data-card-variant="'+esc(variants[0].slug)+'"':'')+' data-preview-name="'+esc(previewName)+'" data-character="'+esc(card.character)+'" data-card-name-en="'+esc(card.name)+'" aria-labelledby="'+prefix+'-title" lang="en">'+
 '<header class="downloaded-card-heading">'+
 '<h2 class="downloaded-card-title" id="'+prefix+'-title">'+
 '<a class="detail-name-zh downloaded-card-source" lang="zh-Hant" href="'+esc(source.replace('/en/','/zh/'))+'" target="_blank" rel="noopener noreferrer">'+displayNameHtml+'</a></h2>'+
 '</header>'+
 '<figure class="downloaded-card-art" id="'+prefix+'-images"'+variantData+'>'+art+variantArrows+'</figure>'+
 cardSummary(card,variants,source)+
 require('./render-beta-changes.cjs')(card)+
 renderPanel(card)+
 '</article>';
};
