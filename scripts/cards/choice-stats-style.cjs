module.exports=card=>`
${card}>.card-choice-stats {display:block;flex:none;box-sizing:border-box;width:78%;max-width:78%;margin:4px 0 8px;padding:4px 0;border:0;border-radius:7px;background:linear-gradient(180deg,#172731,#0c1821);box-shadow:inset 0 0 0 1px #405460,inset 0 1px 0 #d9ebee24,0 3px 8px #0004;color:#cbd5df;container-type:inline-size;font:16px/1.55 Arial,sans-serif}
${card} .choice-stats-row {display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;align-items:center;padding-block:4px;text-align:center;font-size:clamp(11px,5.5cqw,18px);font-variant-numeric:tabular-nums}
${card} .choice-stats-row>* {min-width:0;white-space:nowrap}
${card} .choice-stats-values {border-top:1px solid #41535d66}
${card} [data-stat=picked] {--choice-accent:#88bcec}
${card} [data-stat=bought] {--choice-accent:#efc851}
${card} [data-stat=upgraded] {--choice-accent:lab(78.503% -64.9265 39.7492)}
${card} .choice-stats-header>[role=columnheader] {display:flex;align-items:center;justify-content:center;gap:3px;color:var(--choice-accent);font-weight:600;line-height:1.25}
${card} .choice-stats-heading-icon {display:inline-flex;align-items:center;justify-content:center;font-size:1.1em;line-height:1}
${card} .choice-stats-values>[role=cell] {padding:2px 0;color:var(--choice-accent);font-weight:500;font-size:.95em;border-radius:0;background:transparent;box-shadow:none;text-shadow:none}
${card} .choice-stats-values>[role=cell][data-stat=bought] {font-size:min(.95em,4.8cqw)}
${card} .choice-stats-values>[role=cell][data-missing=true] {color:#7e929f;background:transparent;text-shadow:none}
/* Compare only the three Act pick rates; purchases and upgrades are overall values. */
${card} .choice-stats-values>[role=cell][data-row-max=true] {font-weight:800;border-radius:5px;background:linear-gradient(180deg,color-mix(in srgb,var(--choice-accent) 22%,transparent),color-mix(in srgb,var(--choice-accent) 8%,transparent));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--choice-accent) 45%,transparent),0 0 9px color-mix(in srgb,var(--choice-accent) 15%,transparent);text-shadow:0 0 7px color-mix(in srgb,var(--choice-accent) 65%,transparent)}
`;
