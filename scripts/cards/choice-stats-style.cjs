module.exports=card=>`
${card}>.card-choice-stats {display:block;flex:none;box-sizing:border-box;width:78%;max-width:78%;margin:0 0 6px;padding:0;border:0;background:transparent;color:#cbd5df;container-type:inline-size;font:16px/1.55 Arial,sans-serif}
${card} .choice-stats-row {display:grid;grid-template-columns:minmax(clamp(62px,44cqw,76px),1.35fr) repeat(3,minmax(0,1fr));gap:2px;align-items:center;text-align:center;font-size:clamp(14px,10cqw,18px)}
${card} .choice-stats-row>[role=rowheader] {text-align:center}
${card} .choice-stats-row>* {min-width:0;white-space:nowrap}
${card} .choice-stats-header {color:#aab6c4;font-size:clamp(13px,9cqw,16px)}

/* Segmented, dark-metal statistics inspired by the source game's badges. */
${card}>.card-choice-stats {margin:4px 0 8px;padding:4px 0;border-radius:7px;background:linear-gradient(180deg,#172731,#0c1821);box-shadow:inset 0 0 0 1px #405460,inset 0 1px 0 #d9ebee24,0 3px 8px #0004}
${card} .choice-stats-row {padding-block:4px;font-variant-numeric:tabular-nums}
${card} .choice-stats-row:not(.choice-stats-header) {border-top:1px solid #41535d66}
${card} .choice-stats-header {color:#a8bac5;letter-spacing:.02em}
${card} .choice-stats-header>[role=columnheader] {color:#b9cbd5;font-weight:600;white-space:nowrap;line-height:1.25}
${card} .choice-stats-header>[role=columnheader]:first-child {text-align:center;padding:0}
${card} .choice-stats-row[data-stat=picked] {--choice-accent:#88bcec}
${card} .choice-stats-row[data-stat=bought] {--choice-accent:#efc851}
${card} .choice-stats-row[data-stat=upgraded] {--choice-accent:lab(78.503% -64.9265 39.7492)}
${card} .choice-stats-row>:is([role=rowheader],[role=cell]) {padding:2px 0;color:var(--choice-accent);font-weight:500;font-size:.95em;background:transparent;box-shadow:none;text-shadow:none}
${card} .choice-stats-row>[role=rowheader] {padding-inline:0}
${card} .choice-stats-row strong {border-radius:0}
${card} .choice-stats-row strong[data-missing=true] {color:#7e929f;background:transparent;text-shadow:none}
`;
