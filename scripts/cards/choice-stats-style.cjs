module.exports=card=>`
${card}>.card-choice-stats {display:block;flex:none;box-sizing:border-box;width:90%;max-width:90%;margin:4px 0 8px;padding:4px 0;border:0;border-radius:7px;background:linear-gradient(180deg,#172731,#0c1821);box-shadow:inset 0 0 0 1px #405460,inset 0 1px 0 #d9ebee24,0 3px 8px #0004;color:#cbd5df;container-type:inline-size;font:16px/1.55 Arial,sans-serif}
${card} .choice-stats-row {display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) minmax(0,2fr);gap:2px;align-items:center;padding-block:4px;text-align:center;font-size:clamp(13px,6.2cqw,20px);font-variant-numeric:tabular-nums}
${card} .choice-stats-row>* {min-width:0;white-space:nowrap}
${card} .colorless-choice-stats .choice-stats-row {grid-template-columns:repeat(6,minmax(0,1fr));font-size:clamp(12px,5cqw,18px)}
${card} .colorless-choice-stats .choice-stats-header img {display:block;width:28px;height:28px;max-height:28px;margin:0;padding:0;object-fit:contain;cursor:inherit}
${card} .colorless-choice-stats .choice-stats-header button.choice-stats-sort {--site-button-height:36px;padding:2px}
${card} .choice-stats-values {border-top:1px solid #41535d66}
${card} [data-stat=picked] {--choice-accent:#88bcec}
${card} [data-stat=upgraded] {--choice-accent:#7fff00}
${card} .choice-stats-header>[role=columnheader] {display:flex;align-items:center;justify-content:center;gap:3px;color:var(--choice-accent);font-weight:600;line-height:1.25}
${card} .choice-stats-heading-icon {display:inline-flex;align-items:center;justify-content:center;font-size:1.1em;line-height:1}
${card} .choice-stats-values>[role=cell] {padding:2px 0;color:var(--choice-accent);font-weight:700;font-size:1em;border-radius:0;background:transparent;box-shadow:none;text-shadow:none}
${card} .choice-stats-values>[role=cell][data-stat=upgraded] {font-size:min(1em,5.6cqw)}
${card} .choice-stats-values>[role=cell][data-missing=true] {color:#7e929f;background:transparent;text-shadow:none}
${card} .choice-stats-header button.choice-stats-sort {--site-button-height:1.6em;display:inline-flex;align-items:center;justify-content:center;gap:3px;box-sizing:border-box;width:100%;margin:0;padding:1px 2px;border:0;border-radius:4px;background:transparent;color:inherit;font:inherit;line-height:inherit;cursor:pointer}
${card} .choice-stats-sort:is(:hover,[aria-pressed=true]) {background:color-mix(in srgb,var(--choice-accent) 22%,transparent);box-shadow:inset 0 0 0 1px var(--choice-accent)}
${card} [aria-sort="descending"]>.choice-stats-sort::after {content:"";flex:0 0 .7em;height:.85em;background:currentColor;clip-path:polygon(39% 0,61% 0,61% 61%,84% 42%,100% 56%,50% 100%,0 56%,16% 42%,39% 61%)}
${card} .colorless-choice-stats [aria-sort="descending"]>.choice-stats-sort {gap:1px}
${card} .colorless-choice-stats [aria-sort="descending"] img {min-width:0;flex-shrink:1}
${card} .choice-stats-sort:focus-visible {outline:2px solid var(--choice-accent);outline-offset:1px}
/* Compare only the three Act pick rates; the double-width smith cell shows count and priority rate. */
`;
