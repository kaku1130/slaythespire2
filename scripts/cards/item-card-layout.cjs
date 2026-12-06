const main='html body main#main-content#main-content#main-content#main-content#main-content';
const card=':is(.catalog-relic-card,.entry.potion)';

module.exports=`
/* One card format for relics, potions and enchantments. Category colors stay local. */
${main} :is(.relic-section,.potion-section)>.catalog {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:stretch}
${main} ${card} {display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto;grid-auto-rows:auto;gap:12px;box-sizing:border-box;width:100%;min-width:0;padding:18px;border-width:1px;border-style:solid;border-radius:10px;background:var(--paper,#0d131a);align-self:stretch;align-content:start;justify-items:center;text-align:center}
${main} :is(.catalog-relic-card,.entry.potion:not(.enchantment)):not(:has(>.catalog-source-links)) {grid-template-rows:auto auto minmax(0,1fr)}
${main} .catalog-relic-card>.relic-card-text {display:contents}
${main} ${card} :is(.relic-icon-row,.potion-icon-row) {grid-area:1 / 1 / 2 / 2;display:grid;grid-template-columns:minmax(0,1fr) 72px minmax(0,1fr);gap:8px;align-items:start;justify-items:center;width:100%;min-width:0;margin:0;padding:0}
${main} ${card} :is(.relic-icon-row,.potion-icon-row)>:is(img,.enchantment-image-link) {grid-column:2;grid-row:1;display:block;justify-self:center;box-sizing:border-box;width:72px;height:72px;max-width:100%;margin:0;padding:0;object-fit:contain}
${main} .enchantment-image-link>img {display:block;width:72px;height:72px;margin:0;object-fit:contain}
${main} :is(.relic-card-text>h2,.entry.potion>.potion-title-row) {grid-area:2 / 1 / 3 / 2;width:100%;min-width:0;margin:0;padding:0}
${main} :is(.relic-card-text>h2,.entry.potion>.potion-title-row>h2) {display:flex;flex-direction:row;flex-wrap:wrap;align-items:baseline;justify-content:center;gap:4px 8px;width:100%;min-width:0;margin:0;font:700 28px/1.3 Arial,"Microsoft JhengHei",sans-serif!important;text-align:center}
${main} :is(.relic-card-text>h2,.entry.potion>.potion-title-row>h2)>:is(.relic-name-zh,.relic-name-en,.potion-name-zh,.catalog-name-en) {display:block;flex:0 1 auto;width:auto;min-width:0;max-width:100%;font:inherit;white-space:normal;overflow-wrap:anywhere;text-align:center}
${main} :is(.relic-card-text>p,.entry.potion>p) {grid-area:3 / 1 / 4 / 2;align-self:start;justify-self:center;width:100%;min-width:0;max-width:100%;margin:0;padding:0;color:#fff6e2;font:400 22px/1.6 Arial,"Microsoft JhengHei",sans-serif;white-space:pre-line;overflow-wrap:anywhere;text-align:center}
${main} ${card}>:is(.catalog-source-links,.enchantment-found-in) {grid-area:4 / 1 / 5 / 2;align-self:end;box-sizing:border-box;width:100%;min-width:0;max-width:100%;margin:0;padding:0;border:0}
${main} ${card}>.catalog-source-links {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;align-items:center}
${main} ${card}>.catalog-source-links>a,
${main} .enchantment-source {font:700 18px/1.4 Arial,"Microsoft JhengHei",sans-serif;min-width:0;max-width:100%;overflow-wrap:anywhere}
${main} .enchantment-source-type {font:700 12px/1.4 Arial,"Microsoft JhengHei",sans-serif}
${main} ${card} :is(.relic-pool-corner,.potion-pool-corner)>img {width:28px!important;height:28px!important;object-fit:contain}
@media screen and (max-width:639px) {
 ${main} :is(.relic-section,.potion-section)>.catalog {grid-template-columns:minmax(0,1fr)}
}
@media screen and (max-width:600px), screen and (orientation:landscape) and (max-height:500px) and (max-width:1000px) and (hover:none) and (pointer:coarse) {
 ${main} :is(.relic-card-text>h2,.entry.potion>.potion-title-row>h2) {flex-direction:column;align-items:center}
 ${main} :is(.relic-card-text>h2,.entry.potion>.potion-title-row>h2)>:is(.relic-name-zh,.relic-name-en,.potion-name-zh,.catalog-name-en) {width:100%}
}
`;
