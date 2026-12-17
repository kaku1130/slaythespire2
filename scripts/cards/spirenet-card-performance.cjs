const pct=(rate,digits=1)=>rate==null?'—':(rate*100).toFixed(digits)+'%';

const driftIcon='<svg class="spire-sort-icon" aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+
 '<path d="M5 3v14m-3-3 3 3 3-3M10 4h8m-8 5h6m-6 5h3"/></svg>';

function badge(value,drift=false){
 if(value==null)return '<span class="spire-change">'+(drift?'Insufficient data':'—')+'</span>';
 const threshold=drift?0.04:0.015;
 const tone=value>=threshold?' positive':value<=-threshold?' negative':'';
 const sign=value>0||(drift&&value===0)?'+':'';
 const label='<span class="spire-change'+tone+'">'+(drift?'Late − Early ':'')+sign+(value*100).toFixed(1)+'pp</span>';
 if(!drift)return label;
 return '<button type="button" class="spire-drift" data-choice-sort="drift" data-rate="'+value+
  '" aria-pressed="false" title="Not sorted">'+driftIcon+label+'</button>';
}

function heading(key,label,rate){
 // Keep the original precision for sorting. Zero is a valid rate.
 const value=Number.isFinite(rate)?' data-rate="'+rate+'"':'';
 return '<dt><button type="button" data-choice-sort="'+key+'"'+value+' aria-pressed="false">'+label+'</button></dt>';
}

function metric(key,label,rate,detail,description){
 return '<div class="spire-'+key+'" title="'+description+'">'+heading(key,label,rate)+
  '<dd>'+pct(rate)+'</dd><dd>'+detail+'</dd></div>';
}

function render(stats,role){
 const p=stats.performance;
 const average=p.shopAvgPrice==null?'':' · <span>Avg </span>'+Math.round(p.shopAvgPrice)+'G';
 const smith=stats.smithOffered==null?'No smith data':stats.smithCount+'/'+stats.smithOffered+'<span> eligible</span>';
 const plays=p.playsPerRun==null?'—':p.playsPerRun.toFixed(1)+' plays/run';
 const metrics=[
  metric('pick','Pick Rate',p.pickRate,p.picked+'/'+p.offered,'Picked / offered as a card reward'),
  metric('win','Win Rate on Pick / Lift',p.pickWinRate,badge(p.lift),'Win rate when picked and its difference from the win rate when skipped'),
  metric('deck','Final Deck / Upgrade',p.deckHoldRate,p.deckRuns+(p.deckRuns===1?' run':' runs')+' · '+pct(p.upgradeRate,0)+'<span> upg.</span>','Runs ending with this card and the share of copies upgraded'),
  metric('shop','Shop Buy Rate',stats.shopAffordBuyRate,stats.shopBought+'/'+stats.shopOffered+average,
   'Rate among '+stats.shopAffordable+' affordable offers. Below, purchases / all listings and average price.'),
  metric('smith','Campfire Smith Rate',stats.smithPriorityRate,smith,'Times upgraded / times eligible for smithing at a rest site'),
  metric('play','Turn Play Rate',p.turnPlayRate,plays,'Turns played / turns in hand')
 ];
 const acts=stats.actPickRate.map((rate,i)=>{
  const width=rate==null?0:Math.max(0,Math.min(100,rate*100));
  return '<div>'+heading('picked-'+(i+1),'Act '+(i+1),rate)+'<dd>'+pct(rate)+'</dd>'+
   '<dd><span class="spire-track" aria-hidden="true" style="--fill:'+width.toFixed(1)+'%"></span>'+
   p.actPicked[i]+'/'+p.actOffered[i]+'</dd></div>';
 });
 // SpireNet supplies the late-vs-early drift separately from the three act rates.
 return '<div class="spire-performance" data-stats-source="'+role.source+'">'+
  '<div><div class="spire-heading" role="heading" aria-level="3"><span>Pick, Deck &amp; Combat Stats</span></div>'+
  '<dl class="spire-metrics">'+metrics.join('')+'</dl></div>'+
  '<div><div class="spire-heading" role="heading" aria-level="3"><span>Pick Rate Drift (A1 → A2 → A3)</span>'+badge(p.actDrift,true)+'</div>'+
  '<dl class="spire-acts">'+acts.join('')+'</dl></div></div>';
}

const styles=`
.spire-performance {
 --spire-mono:"Cascadia Mono",Consolas,ui-monospace,monospace;
 display:grid;gap:14px;color:#9caec5;text-align:left;
 font:400 clamp(11px,2.4cqi,13px)/1.45 "Segoe UI",Arial,sans-serif;
}
.spire-performance>div {min-width:0;padding:12px 14px;border:1px solid #94a3b824;border-radius:12px;background:rgba(15,20,32,.72)}
.spire-heading {display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;margin-bottom:10px;font-size:1.15em}
.spire-heading>span:first-child {font-size:clamp(14px,6cqi,1.15em);font-weight:700;color:#e8c273}
.spire-heading .spire-change {font-size:clamp(14px,3.2cqi,16px)}
.spire-performance dl {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0;padding:0}
.spire-performance dl>div {position:relative;min-width:0;padding:8px 10px;border-radius:8px;background:rgba(9,12,18,.5);cursor:pointer;touch-action:manipulation}
.spire-performance .spire-metrics>div {display:grid;grid-row:span 3;grid-template-rows:subgrid;row-gap:2px;align-items:center;border:1px solid #94a3b81a;background:#090c128e}
.spire-performance dt {align-self:stretch}
#synergy-list .spire-performance dt button[data-choice-sort] {
 --site-button-height:auto;display:block;position:static;box-sizing:border-box;width:100%;height:100%;min-height:24px;
 margin:0;padding:0;border:0;border-radius:3px;background:none;box-shadow:none;color:#bacbe0;
 font:inherit;line-height:1.35;white-space:normal;text-align:inherit;cursor:pointer;touch-action:manipulation;
}
.spire-win button,.spire-deck button,.spire-smith button {text-wrap:balance}
@media (hover:hover) {
 .spire-performance dl>div:hover {box-shadow:inset 0 0 0 1px #e8c27399}
 #synergy-list .spire-performance dl>div:hover button[data-choice-sort] {color:#ffe29a}
}
.spire-performance dl>div:has(button:focus-visible) {outline:2px solid #ffe29a;outline-offset:2px}
.spire-performance dl>div:has(button[aria-pressed=true]) {
 background:#322817;box-shadow:inset 0 0 0 1.5px #f6c656,0 0 8px #f6c65626;
}
#synergy-list .spire-performance dt button[aria-pressed=true] {color:#ffda75;font-weight:700}
.spire-performance dd {margin:0;font:400 .94em/1.45 var(--spire-mono);font-variant-numeric:tabular-nums}
.spire-performance dt+dd {font-size:1.32em;font-weight:700;color:#f1f5f9}
.spire-pick dt+dd {color:#ff7b6b}
.spire-shop dt+dd {color:#fde68a}
.spire-smith dt+dd {color:#fbbf24}
.spire-play dt+dd {color:#60a5fa}
.spire-change {display:inline-block;padding:2px 6px;border-radius:5px;background:#94a3b81f;font:600 clamp(11px,2.45cqi,13px)/1.35 var(--spire-mono);white-space:nowrap}
.spire-change.positive {color:#4ade80;background:#4ade8021}
.spire-change.negative {color:#f87171;background:#f8717124}
#synergy-list .spire-performance .spire-drift {
 --site-button-height:auto;position:relative;display:inline-flex;align-items:center;gap:5px;
 min-height:26px;margin:0;padding:0;border:0;border-radius:5px;background:none;box-shadow:none;
 font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;
}
#synergy-list .spire-drift:is(:hover,:focus-visible) {outline:1px solid #e8c27399;outline-offset:1px}
#synergy-list .spire-drift[aria-pressed=true] {box-shadow:0 0 0 1.5px #f6c656,0 0 8px #f6c65626;background:#322817}
#synergy-list .spire-drift[aria-pressed=true] .spire-change {padding-right:14px}
.spire-drift .spire-sort-icon {display:none;flex:none;margin-left:6px;color:#ffda75;pointer-events:none}
.spire-drift[data-direction] .spire-sort-icon {display:block}
.spire-drift[data-direction="ascending"] .spire-sort-icon {transform:scaleY(-1)}
.spire-performance .spire-acts {gap:10px;text-align:center}
.spire-acts dt+dd {font-size:1.4em}
.spire-track {display:block;height:7px;margin:6px 0 4px;border-radius:99px;background:#94a3b829}
.spire-track::before {content:"";display:block;width:var(--fill);height:100%;border-radius:inherit;background:#e05252}
@container (max-width:445px) {
 .spire-performance .spire-metrics {grid-template-columns:repeat(2,minmax(0,1fr))}
 .spire-performance>div {padding:10px}
 .spire-performance dl>div {padding:7px 8px}
 .spire-heading {font-size:12px}
 .spire-heading .spire-change {padding-inline:4px}
}
@media (min-width:768px) {
 @container (min-width:292px) and (max-width:445px) {
  .spire-performance {font-size:clamp(10.5px,3.15cqi,11px)}
  .spire-performance>div {padding:10px 8px}
  .spire-performance .spire-metrics {grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  .spire-performance .spire-metrics>div {padding:7px clamp(4px,1.65cqi,7px)}
  .spire-metrics dd:last-child {letter-spacing:-.2px}
  .spire-metrics dd>span:not(.spire-change) {display:none}
 }
}
@container (max-width:330px) {
 .spire-heading .spire-change {font-size:13px}
 .spire-performance {gap:10px}
 .spire-performance>div {padding:8px}
 .spire-performance dl,.spire-performance .spire-acts {gap:6px}
 .spire-performance dl>div {padding:6px}
}
@media (min-width:768px) {
 @container (max-width:285px) {
  .spire-metrics dd>span:not(.spire-change) {display:none}
 }
}
@media (max-width:767px), (max-width:1000px) and (max-height:500px) and (pointer:coarse) {
 .spire-performance {font-size:clamp(12px,4cqi,14px)}
 .spire-performance .spire-heading {font-size:1.1em}
 .spire-performance .spire-metrics,.spire-performance .spire-acts {grid-template-columns:minmax(0,1fr);gap:8px;text-align:left}
 .spire-performance .spire-metrics>div,.spire-performance .spire-acts>div {
  display:grid;grid-row:auto;grid-template-rows:auto auto;grid-template-columns:minmax(0,1fr) auto;
  align-items:center;gap:0 8px;padding:7px 10px;min-height:44px;box-sizing:border-box;
 }
 .spire-performance .spire-metrics dt+dd {grid-column:2;grid-row:1/3}
 .spire-performance .spire-metrics dd:last-child {grid-column:1;grid-row:2}
 .spire-performance .spire-acts dd:last-child {grid-column:1/-1;display:flex;align-items:center;gap:10px}
 .spire-performance .spire-track {flex:1;margin:0}
}
`;

module.exports={render,styles};
