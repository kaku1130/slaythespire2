const catalogCard='main#main-content#main-content#main-content #card-scroll .card-detail[data-catalog-layout][data-card-presentation="download"]';
const card='html body '+catalogCard;
const factTypes={Attack:'#ff6568',Skill:'#05df72',Power:'#efc851',Curse:'#cf8098',Status:'#aab6c4',Quest:'#c8ab79'};
const factRarities={...require('./rarity-text-colors.cjs'),Basic:'#b9c2cc',Common:factTypes.Skill,Curse:'#cf8098',Quest:'#c8ab79',Status:'#aab6c4',Token:'#84cfd7'};
module.exports=`
${card}>:is(.card-facts,.card-upgrade-info) {box-sizing:border-box;width:90%;margin:0;text-align:center;overflow-wrap:anywhere;font:16px/1.4 Arial,sans-serif;color:#e3e8ee}
${card} {container:catalog-card / inline-size;--card-name-size:22px;--card-gap:4px}
${card}>.card-facts {display:grid;grid-template-columns:minmax(0,1fr) clamp(44px,24%,64px) minmax(0,1fr);gap:4px;margin-top:-4cqi}
${card} .card-facts>div {display:grid;place-items:center;min-width:0;padding:1px 3px}
${card} .card-facts dt {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
${card} .card-facts dd {display:flex;align-items:center;justify-content:center;gap:5px;min-height:32px;margin:0;font-weight:700}
${card} .card-facts img {display:block;object-fit:contain}
${card} .card-facts dd:is([data-fact-rarity],[data-fact-type]) {line-height:32px;white-space:nowrap}
${card} .card-facts dd[data-fact-type] {justify-self:start}
${card} .card-facts dd[data-fact-rarity] {justify-self:end}
${card} .card-facts:has([data-fact-rarity="Uncommon"]) dd {font-size:min(1em,4.6cqi);letter-spacing:-.025em}
${Object.entries(factTypes).map(([key,color])=>card+' .card-facts [data-fact-type="'+key+'"] {color:'+color+'}').join('\n')}
${Object.entries(factRarities).map(([key,color])=>card+' .card-facts [data-fact-rarity="'+key+'"] {color:'+color+'}').join('\n')}
${card} .card-upgrade-info {padding:0 8px 10px;color:#cbd5df;font-weight:700;text-align:center}
${card} .card-upgrade-info h3 {margin:0;font:700 var(--card-name-size)/1.2 Arial,sans-serif;text-align:center}
${card} .card-upgrade-info button[data-effect-search] {--site-button-height:auto;display:inline;width:auto;margin:0;padding:0;border:0;background:none;box-shadow:none;white-space:normal;color:#efc851;font:inherit;cursor:pointer;vertical-align:baseline}
${card} .card-upgrade-info button[data-effect-search]:is(:hover,:focus-visible) {text-decoration:underline;text-underline-offset:3px}
${card} .card-upgrade-info h3 {display:flex;align-items:center;gap:12px;margin-top:10px;color:#7fff00;font:inherit}
${card} .card-upgrade-info h3::before,${card} .card-upgrade-info h3::after {content:"";flex:1;height:1px;background:currentColor;opacity:.42}
${card} .card-upgrade-info h3>span {padding:4px 8px;background:#17320d}
${card} .card-upgrade-info em {color:#7fff00}
${card} .card-upgrade-info p {display:block;margin:8px 0 0;white-space:pre-line;text-align:center}
${card} .effect-cost {display:inline;white-space:nowrap;color:#fff6e2;font:inherit}
${card} .effect-cost.reduced {color:#7fff00}
${card} .effect-cost img.energy-resource-icon {display:inline-block;width:1em!important;height:1em!important;margin:0 0 0 3px!important;vertical-align:-.125em;object-fit:contain}
${card} .card-upgrade-info p[hidden] {display:none}
${card}>.card-reviews {width:90%;margin:4px 0 0;font:16px/1.5 Arial,"Microsoft JhengHei",sans-serif;color:#dce4ed}
${card} .review-heading {--site-button-height:42px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));overflow:hidden;background:#ffffff0a;border:1px solid #354454;border-radius:10px}
${card} .review-heading button {display:flex;align-items:center;justify-content:center;gap:clamp(3px,2cqi,8px);width:100%;min-width:0;margin:0;padding:5px 2px;border:0;border-radius:0;background:transparent;box-shadow:none;color:#e3e8ee;font:inherit;font-size:min(1em,5.4cqi);font-weight:700;cursor:pointer}
${card} .review-heading button+button {border-left:1px solid #354454}
${card} .review-heading button:only-child {grid-column:1/-1}
${card} .review-heading button:hover {color:#fff;background:#ffffff0a}
${card} .review-heading button[aria-expanded=true] {color:#bde2ff;background:#233f56;box-shadow:inset 0 -2px #88bcec}
${card} .review-heading button:focus-visible {outline:2px solid #88bcec;outline-offset:-3px}
${card} .review-tier {display:inline-grid;place-items:center;width:1.5em;height:1.5em;border-radius:5px;background:#b595dd;color:#0d131a;font-weight:700;text-decoration:none}
${Object.entries(require('../../data/cards/tier-palette.json')).map(([tier,style])=>card+' .review-tier[data-tier="'+tier+'"] {background:'+style.background+'}').join('\n')}
${card} .review-body {--site-button-height:auto;text-align:left;overflow-wrap:anywhere;margin-top:4px;padding:10px;border:1px solid #354454;border-radius:9px;background:#101923}
${card} .review-body[hidden] {display:none}
${card} .review-body p {margin:0;white-space:pre-line}
${card} .review-body .preview-review-translation {margin-top:10px;color:#f1f4f7}
${card} .review-body .preview-card-reference {font-weight:700;font-style:italic;color:#efc851;text-decoration:none}
${card} .review-body .review-term {color:#88bcec;font-weight:700}
.card-beta-status {--beta-color:#008fbb;box-sizing:border-box;min-width:0;max-width:100%;margin:12px 0;color:#cbd5df;text-align:left;font:18px/1.6 Arial,sans-serif;overflow-wrap:anywhere}
.card-beta-status.beta-added {--beta-color:#388d00}
.card-beta-status .card-beta-label {display:table;padding:2px 12px;border-radius:9px 9px 0 0;background:var(--beta-color);color:#fff;font-weight:700;text-decoration:none;line-height:1.5}
.card-beta-status .card-beta-content {padding:12px 14px;border:1px solid var(--beta-color);border-radius:0 12px 12px 12px;background:color-mix(in srgb,var(--beta-color) 15%,transparent)}
.card-beta-status .card-beta-upgraded {display:table;margin-top:12px;padding:0 7px;background:#003e38;color:#7fff00;font:700 14px/1.6 Georgia,serif;letter-spacing:2px}
${card}>.card-beta-status {width:90%;max-width:90%;flex:none}
#card-image-beta {box-sizing:border-box;width:100%;min-width:0}
html body.cards-desktop #card-scroll .card-beta-status {text-align:left}
html body #card-scroll .card-beta-status .card-beta-content {text-align:left}
html body.cards-desktop #card-scroll .card-beta-status .card-beta-label {border-radius:9px 9px 0 0;font-size:16px;padding:2px 12px}
html body #card-image-dialog .card-beta-content img.energy-resource-icon {display:inline-block;margin:0 .03em;max-height:none;cursor:inherit;vertical-align:-.15em}
${card}>.card-metadata-filters {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;box-sizing:border-box;width:90%;max-width:90%;margin:0 0 4px;color:#cbd5df;font:600 clamp(13px,5.5cqw,18px)/1.4 Arial,sans-serif}
${card} .card-metadata-filter {--site-button-height:2em;display:inline-flex;align-items:center;justify-content:center;gap:3px;width:max-content;min-width:0;max-width:100%;justify-self:center;margin:0;padding:2px 3px;border:1px solid transparent;border-radius:4px;background:transparent;color:inherit;font:inherit;white-space:nowrap;cursor:pointer}
${card} .card-metadata-filter[data-card-filter-kind=energy] {justify-self:start;justify-content:flex-start!important}
${card} .card-metadata-filter[data-card-filter-kind=rarity] {justify-self:end;justify-content:flex-end!important;color:var(--rarity-color,#cbd5df)}
${card} .card-metadata-filter:is(:hover,[aria-pressed=true]) {border-color:currentColor;background:color-mix(in srgb,currentColor 15%,#0d131a)}
${card} .card-metadata-filter:focus-visible {outline:2px solid #88bcec;outline-offset:2px}

${card} .card-metadata-filter[data-card-filter-kind=type][data-card-filter-value=Attack] {color:#ff6568}
${card} .card-metadata-filter[data-card-filter-kind=type][data-card-filter-value=Skill] {color:#74b3e6}
${card} .card-metadata-filter[data-card-filter-kind=type][data-card-filter-value=Power] {color:#05df72}
${card} .card-metadata-filter[data-card-filter-kind=type][data-card-filter-value=Curse] {color:#cf8098}
${card} .card-metadata-filter[data-card-filter-kind=type][data-card-filter-value=Status] {color:#aab6c4}
${card} .card-metadata-filter[data-card-filter-kind=type][data-card-filter-value=Quest] {color:#6ac1b4}


/* Downloaded full-card images keep the original game frame, name and effect. */
${card} .downloaded-card-title>.card-upgrades-toggle {--site-button-height:1em;grid-column:3;grid-row:1;position:static;align-self:center;justify-self:end;transform:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:1em!important;height:1em!important;min-width:0!important;min-height:0!important;padding:0;margin:0;border:1px solid #7fff00;border-radius:3px;background:#0d131a;color:#7fff00;font:inherit;line-height:1;cursor:pointer}
${card} .downloaded-card-title>.card-upgrades-toggle[aria-pressed=true] {background:#7fff00!important;border-color:#7fff00!important;color:#000!important;box-shadow:none!important}
${card} .downloaded-card-title>.card-upgrades-toggle:focus-visible {outline:2px solid #7fff00;outline-offset:3px}
${require('./choice-stats-style.cjs')(card)}
${card}>:is(.card-upgrade-info,.card-choice-stats) {box-sizing:border-box;width:90%;margin:4px 0 0;border:1px solid #354454;border-radius:9px;background:#101923;box-shadow:none}
${card}>:is(.card-facts,.card-upgrade-info,.card-choice-stats,.card-reviews) {font-size:clamp(12px,6cqi,16px)}
@container catalog-card (min-width:262px) {
 ${card}>:is(.card-facts,.card-upgrade-info,.card-choice-stats,.card-reviews) {font-size:14px}
}
@container catalog-card (min-width:310px) {
 ${card}>:is(.card-facts,.card-upgrade-info,.card-choice-stats,.card-reviews) {font-size:16px}
}
${card} .card-choice-stats:not(.colorless-choice-stats) .choice-stats-row,
${card} .card-choice-stats .choice-stats-values>[role=cell][data-stat=upgraded] {font-size:inherit}
html body[data-view=grid] main#main-content#main-content#main-content #card-scroll .card-detail-row:has([data-card-presentation="download"]) {grid-row:auto;grid-column:auto;align-self:stretch}
${card} {display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:var(--card-gap);box-sizing:border-box;width:100%;height:100%;margin:0;padding:12px 0;text-align:center}
${card}>.card-related-resources {box-sizing:border-box;width:90%;max-width:90%;margin:4px 0;font:15px/1.5 Arial,"Microsoft JhengHei",sans-serif;overflow-wrap:anywhere;color:#cbd5df}
${card} .downloaded-card-heading>.downloaded-card-title {position:static;display:flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;width:100%;min-height:0;margin:0;color:#e3e8ee;font:700 var(--card-name-size)/1.2 Arial,"Microsoft JhengHei",sans-serif;text-align:center;overflow-wrap:anywhere}
${card} .downloaded-card-title>.detail-creator-rating {grid-row:1;margin:0;font:inherit}
${card} .downloaded-card-title>.detail-creator-rating .creator-tier-badge {font:inherit;font-size:inherit!important;min-width:1.2em;min-height:1.2em;padding:0}
${card} .downloaded-card-title>[data-author="Baalorlord"] {grid-column:1;justify-self:start}
${card} .downloaded-card-title>[data-author="Jorbs"] {grid-column:3;justify-self:end}
${card} .downloaded-card-title>.downloaded-card-source {display:block;min-width:0;width:auto;margin:0;padding:0;font:inherit;font-size:var(--title-fit,inherit);color:inherit;text-align:center;text-decoration:none;overflow-wrap:anywhere}
${card} .downloaded-card-title>[lang=en] {color:#fff6e2}
${card} .detail-name-zh>:is(.downloaded-card-primary-name,.downloaded-card-alias) {display:inline;overflow-wrap:anywhere}
@media screen and (max-width:600px), screen and (orientation:landscape) and (max-height:500px) and (max-width:1000px) and (hover:none) and (pointer:coarse) {
 ${card} .detail-name-zh>.downloaded-card-alias {display:none}
}
${card}>.downloaded-card-heading {position:relative;display:block;box-sizing:border-box;width:90%;margin:0;padding:0;text-align:center}
${card}>.downloaded-card-links {display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;box-sizing:border-box;width:90%;max-width:90%;margin:4px 0 0;padding:0;border:0;background:transparent;box-shadow:none}
${card}>.downloaded-card-art {position:relative;display:block;flex:none;box-sizing:border-box;width:100%;margin:0;padding:0;border:0;background:transparent;aspect-ratio:512/654}
${card} .downloaded-card-unavailable {display:grid;place-items:center;box-sizing:border-box;width:100%;height:100%;padding:16px;border:1px solid #303d4e;border-radius:9px;color:#aab6c4;font:16px/1.6 Arial,"Microsoft JhengHei",sans-serif}
${card} .downloaded-card-image {display:block;width:100%;height:auto;aspect-ratio:512/654;object-fit:contain;margin:0;border:0;border-radius:0}
${card} [data-card-image-version][hidden] {display:none!important}
${card} .downloaded-card-title>.downloaded-card-tier {grid-column:1;grid-row:1;position:static;display:flex;align-items:center;justify-content:center;width:32px;min-height:32px;margin:0;transform:none}
${card} .downloaded-card-tier>.detail-tier-label {display:inline-flex;align-items:center;justify-content:center;flex:0 0 32px;box-sizing:border-box;width:32px;height:32px;min-width:32px;min-height:32px;margin:0;padding:0;border:0;border-radius:4px;background:var(--creator-tier-color,#788491);color:#000;font:700 18px/1.4 Arial,sans-serif;cursor:default;pointer-events:none}
${card}>.downloaded-card-upgrade {position:static;display:flex;align-items:center;justify-content:center;align-self:center;width:100%;margin:0 0 8px;transform:none}
${card} .downloaded-card-upgrade>button {--site-button-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;width:auto;min-width:0;height:44px;min-height:44px;margin:0;padding:4px 8px;border:1px solid transparent;border-radius:4px;background:transparent;color:#f6ce48;font:700 24px/1.3 Arial,sans-serif;white-space:nowrap;cursor:pointer;transition:background-color .15s,transform .08s,filter .15s}
${card} .downloaded-card-upgrade-symbol {display:inline-flex;align-items:center;justify-content:center;font:700 28px/1 Arial,"Microsoft JhengHei",sans-serif;color:inherit}
${card} .downloaded-card-upgrade>button:not(:disabled):active {transform:scale(.88);filter:brightness(1.35)}
${card} .downloaded-card-upgrade>button[aria-pressed=true] {color:#f6ce48;box-shadow:none;animation:card-upgrade-activate .24s ease-out}
@keyframes card-upgrade-activate {from{transform:scale(.88);filter:brightness(1.5)}to{transform:scale(1);filter:brightness(1)}}
@media(prefers-reduced-motion:reduce){${card} .downloaded-card-upgrade>button {animation:none;transition:none}}
${card} .downloaded-card-upgrade>button:disabled {border-color:#788491;background:#151b22;color:#788491;opacity:.6;cursor:default}
${card} .downloaded-card-upgrade>button:focus-visible {outline:2px solid #f6ce48;outline-offset:3px}
${card} .downloaded-card-arrow {position:absolute;top:50%;z-index:1;display:grid;place-items:center;width:28px;height:40px;min-height:0;margin:0;padding:0;border:1px solid #536176;border-radius:6px;background:#080e18d9;color:#e3e8ee;transform:translateY(-50%);cursor:pointer}
${card} .downloaded-card-arrow[data-card-variant-step="-1"] {left:2px}
${card} .downloaded-card-arrow[data-card-variant-step="1"] {right:2px}
${card} .downloaded-card-arrow:hover {background:#25364a;color:#fff}
${card} .downloaded-card-arrow:focus-visible {outline:2px solid #4ade80;outline-offset:2px}
${card} .downloaded-card-links>.downloaded-card-source {display:block;flex:none;white-space:nowrap;width:max-content;max-width:100%;margin:0;padding:0;color:#cbd5df;font:700 18px/1.2 Arial,sans-serif;text-align:center;text-decoration:none;overflow-wrap:anywhere}
${card} .downloaded-card-links>.detail-spirebird-link {text-align:left}
${card} .downloaded-card-links>.detail-untapped-link {margin-left:auto;text-align:right}
${card} .downloaded-card-links>.downloaded-card-source:hover {color:#8bcaf0;text-decoration:underline}
html body.cards-desktop ${catalogCard} :is(.downloaded-card-title>.downloaded-card-tier,.downloaded-card-links) {display:none}
`;
