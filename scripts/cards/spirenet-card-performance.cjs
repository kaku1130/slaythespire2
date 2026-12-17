const pct=(rate,digits=1)=>rate==null?'—':(rate*100).toFixed(digits)+'%';

const driftIcon='<svg class="spire-sort-icon" aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+
 '<path d="M5 3v14m-3-3 3 3 3-3M10 4h8m-8 5h6m-6 5h3"/></svg>';

function badge(value,drift=false){
 if(value==null)return '<span class="spire-change">'+(drift?'Insufficient data':'—')+'</span>';
 const tone=!drift?'':value>=0.04?' positive':value<=-0.04?' negative':'';
 const sign=value>0||(drift&&value===0)?'+':'';
 const amount=sign+(value*100).toFixed(1)+'pp';
 const label='<span class="spire-change'+tone+'">'+(drift?'<span>Late − Early</span> <span>'+amount+'</span>':amount)+'</span>';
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
  '<dd>'+pct(rate)+'</dd><dd><span class="spire-detail">'+detail+'</span></dd></div>';
}

function pairedDetail(first,second){
 return first+'<span> · </span><span>'+second+'</span>';
}

function render(stats,role){
 const p=stats.performance;
 const purchases=stats.shopBought+'/'+stats.shopOffered;
 const deck=pairedDetail(p.deckRuns+(p.deckRuns===1?' run':' runs'),pct(p.upgradeRate,0)+' upg.');
 const shop=p.shopAvgPrice==null?purchases:pairedDetail(purchases,'Avg '+Math.round(p.shopAvgPrice)+'G');
 const smith=stats.smithOffered==null?'No data':stats.smithCount+'/'+stats.smithOffered;
 const plays=p.playsPerRun==null?'—':p.playsPerRun.toFixed(1)+' plays/run';
 const metrics=[
  metric('pick','Pick Rate',p.pickRate,p.picked+'/'+p.offered,'Times picked / times offered as a card reward.'),
  metric('win','Win Rate on Pick / Lift',p.pickWinRate,badge(p.lift),'Win rate when picked. Lift is the difference in percentage points (pp) between win rates when picked and when skipped.'),
  metric('deck','Final Deck / Upgrade',p.deckHoldRate,deck,'Share and number of runs ending with this card in the deck, and the percentage of copies upgraded.'),
  metric('shop','Shop Buy Rate',stats.shopAffordBuyRate,shop,
   'Purchase rate across '+stats.shopAffordable+' affordable offers. Counts show purchases / all listings, followed by the average price.'),
  metric('smith','Campfire Smith Rate',stats.smithPriorityRate,smith,'Times upgraded at a campfire / times eligible for an upgrade.'),
  metric('play','Turn Play Rate',p.turnPlayRate,plays,'Turns played / turns in hand, with the average number of plays per run.')
 ];
 const acts=stats.actPickRate.map((rate,i)=>{
  const width=rate==null?0:Math.max(0,Math.min(100,rate*100));
  return '<div>'+heading('picked-'+(i+1),'Act '+(i+1),rate)+
   '<dd><span class="spire-track" aria-hidden="true" style="--fill:'+width.toFixed(1)+'%"></span>'+
   '<span>'+pct(rate)+'</span></dd><dd>'+p.actPicked[i]+'/'+p.actOffered[i]+'</dd></div>';
 });
 // SpireNet supplies the late-vs-early drift separately from the three act rates.
 return '<div class="spire-performance" data-stats-source="'+role.source+'">'+
  '<div lang="en"><div class="spire-heading spire-metrics-heading" role="heading" aria-level="3"><span>Pick, Deck &amp; Combat Stats</span></div>'+
  '<dl class="spire-metrics">'+metrics.join('')+'</dl></div>'+
  '<div><div class="spire-heading" role="heading" aria-level="3"><span><span>Pick Rate Drift</span> <span>(A1 → A2 → A3)</span></span>'+badge(p.actDrift,true)+'</div>'+
  '<dl class="spire-acts">'+acts.join('')+'</dl></div></div>';
}

const styles=`
.spire-performance {
 display:grid;grid-template-columns:var(--synergy-columns);gap:var(--synergy-gap);
 color:#a6b8ce;text-align:left;font-size:var(--wiki-h4-size);line-height:1.35;
 --row-padding:8px;font-variant-numeric:tabular-nums;
 /* Two Act lines, the 2px gap, vertical padding and border. */
 --act-row-height:calc(2.7em + 2 * var(--row-padding) + 4px);
}
.spire-performance>div {container-type:inline-size;min-width:0;padding:clamp(8px,1.5cqi,12px);border:1px solid #94a3b824;border-radius:12px;background:rgba(15,20,32,.72)}
.spire-heading {display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;margin-bottom:10px}
.spire-heading>span:first-child {font-size:calc(var(--wiki-h4-size) + 2px);font-weight:700;color:#e8c273;text-wrap:balance}
.spire-heading>span:first-child>span {white-space:nowrap}
.spire-performance dl {display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin:0;padding:0}
.spire-performance dl>div {
 position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:2px 10px;
 box-sizing:border-box;min-width:0;min-height:44px;padding:var(--row-padding) 10px;border:1px solid #94a3b81a;
 border-radius:8px;background:#090c128e;cursor:pointer;touch-action:manipulation;
}
.spire-performance dt {grid-column:1/-1;min-width:0}
.spire-performance dd {margin:0;white-space:nowrap;color:var(--metric-color,#f1f5f9)}
.spire-performance dt+dd {font-weight:700}
.spire-performance .spire-metrics {grid-template-columns:var(--synergy-columns)}
.spire-performance .spire-metrics>div {
 grid-template-columns:minmax(0,1fr);align-items:start;gap:4px;
 /* Keep percentages aligned when the label in either column wraps. */
 grid-row:span 3;grid-template-rows:subgrid;
}
.spire-metrics dt,.spire-metrics dd:last-child {container-type:inline-size}
.spire-metrics .spire-detail {display:block;font-size:clamp(13px,10.35cqi,var(--wiki-h4-size))}
.spire-metrics .spire-change {font-weight:600}
.spire-acts dt+dd {display:flex;align-items:center;column-gap:inherit;min-width:0}
#synergy-list .spire-performance dt button[data-choice-sort] {
 --site-button-height:auto;display:block;position:static;box-sizing:border-box;width:100%;height:100%;min-height:24px;
 margin:0;padding:0;border:0;border-radius:3px;background:none;box-shadow:none;color:#bacbe0;
 font:inherit;line-height:1.35;white-space:normal;text-align:inherit;cursor:pointer;touch-action:manipulation;
}
#synergy-list .spire-metrics dt button[data-choice-sort] {font-size:clamp(13px,14cqi,var(--wiki-h4-size))}
.spire-metrics :is(.spire-win,.spire-smith) button {text-wrap:balance}
@media (hover:hover) {
 .spire-performance dl>div:hover {box-shadow:inset 0 0 0 1px #e8c27399}
 #synergy-list .spire-performance dl>div:hover button[data-choice-sort] {color:#ffe29a}
}
.spire-performance dl>div:has(button:focus-visible) {outline:2px solid #ffe29a;outline-offset:2px}
.spire-performance dl>div:has(button[aria-pressed=true]) {
 background:#322817;box-shadow:inset 0 0 0 1.5px #f6c656,0 0 8px #f6c65626;
}
#synergy-list .spire-performance dt button[aria-pressed=true] {color:#ffda75;font-weight:700}
.spire-pick {--metric-color:#ff7b6b}
.spire-shop {--metric-color:#fde68a}
.spire-smith {--metric-color:#7fff00}
.spire-play {--metric-color:#60a5fa}
.spire-heading .spire-change>span {white-space:nowrap}
.spire-heading .positive {color:#4ade80}
.spire-heading .negative {color:#f87171}
.spire-performance .spire-acts>div,.spire-heading>.spire-change {min-height:var(--act-row-height)}
.spire-heading>.spire-change,
#synergy-list .spire-performance .spire-drift {
 --site-button-height:var(--act-row-height);position:relative;display:flex;align-items:center;justify-content:center;
 gap:5px;width:100%;box-sizing:border-box;margin:0;padding:0 8px;
 border:1px solid #94a3b81a;border-radius:8px;background:#090c128e;box-shadow:none;
 font:inherit;font-weight:600;color:#f1f5f9;white-space:normal;
}
#synergy-list .spire-performance .spire-drift {cursor:pointer;touch-action:manipulation}
#synergy-list .spire-drift:is(:hover,:focus-visible) {outline:1px solid #e8c27399;outline-offset:1px}
#synergy-list .spire-drift[aria-pressed=true] {box-shadow:inset 0 0 0 1.5px #f6c656,0 0 8px #f6c65626;background:#322817}
#synergy-list .spire-drift[aria-pressed=true]::after {right:0}
.spire-drift .spire-sort-icon {display:none;flex:none;color:#ffda75;pointer-events:none}
.spire-drift[data-direction] .spire-sort-icon {display:block}
.spire-drift[data-direction="ascending"] .spire-sort-icon {transform:scaleY(-1)}
.spire-track {flex:1;min-width:0;height:7px;border-radius:99px;background:#94a3b829}
.spire-track::before {content:"";display:block;width:var(--fill);height:100%;border-radius:inherit;background:#e05252}
@container (max-width:330px) {
 .spire-performance {--row-padding:7px;gap:10px}
 .spire-performance>div {padding:8px}
 .spire-performance dl>div {padding-inline:8px;column-gap:6px}
 .spire-performance dl {gap:6px}
 .spire-performance .spire-metrics>div {padding-inline:4px}
}
/* Keep each count together when the second detail needs its own line. */
@container (max-width:123px) {
 :is(.spire-deck,.spire-shop) .spire-detail>span:first-child {display:none}
 :is(.spire-deck,.spire-shop) .spire-detail>span:last-child {display:block}
}
`;

module.exports={render,styles};
