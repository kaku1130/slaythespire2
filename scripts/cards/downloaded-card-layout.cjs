const catalogCard='main#main-content#main-content#main-content #card-scroll .card-detail[data-catalog-layout][data-card-presentation="download"]';
const card='html body '+catalogCard;
module.exports=`
/* Downloaded full-card images keep the original game frame, name and effect. */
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
${card} .choice-stats-row[data-stat=picked] {--choice-accent:#a6d7c6}
${card} .choice-stats-row[data-stat=bought] {--choice-accent:#e4c58a}
${card} .choice-stats-row[data-stat=upgraded] {--choice-accent:#9ccbed}
${card} .choice-stats-row>:is([role=rowheader],[role=cell]) {padding:2px 0;color:var(--choice-accent);font-weight:500;font-size:.95em;background:transparent;box-shadow:none;text-shadow:none}
${card} .choice-stats-row>[role=rowheader] {padding-inline:0}
${card} .choice-stats-row strong {border-radius:0}
${card} .choice-stats-row strong[data-missing=true] {color:#7e929f;background:transparent;text-shadow:none}
html body[data-view=grid] main#main-content#main-content#main-content #card-scroll .card-detail-row:has([data-card-presentation="download"]) {grid-row:auto;grid-column:auto;align-self:stretch}
${card} {display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:4px;box-sizing:border-box;width:100%;height:100%;margin:0;padding:12px 0;text-align:center}
${card}>.card-related-resources {box-sizing:border-box;width:90%;max-width:90%;margin:4px 0;font:15px/1.5 Arial,"Microsoft JhengHei",sans-serif;overflow-wrap:anywhere;color:#cbd5df}
${card} .downloaded-card-heading>.downloaded-card-title {position:static;display:grid;grid-template-columns:minmax(0,1fr);gap:8px;place-items:center;flex:none;box-sizing:border-box;width:100%;max-width:100%;min-height:56px;margin:0 auto;color:#e3e8ee;font:700 clamp(20px,8cqi,28px)/1.3 Arial,"Microsoft JhengHei",sans-serif;text-align:center;overflow-wrap:anywhere}
${card} .downloaded-card-title>.detail-creator-rating {grid-row:1;margin:0;font:inherit}
${card} .downloaded-card-title>.detail-creator-rating .creator-tier-badge {font:inherit;font-size:inherit!important;min-width:1.2em;min-height:1.2em;padding:0}
${card} .downloaded-card-title>[data-author="Baalorlord"] {grid-column:1;justify-self:start}
${card} .downloaded-card-title>[data-author="Jorbs"] {grid-column:3;justify-self:end}
${card} .downloaded-card-title>.detail-name-zh {grid-column:1;grid-row:1;display:block;width:100%;min-width:0;text-align:center;font:inherit;color:inherit;text-decoration:none}
${card} .detail-name-zh>:is(.downloaded-card-primary-name,.downloaded-card-alias) {display:inline-block;max-width:100%;vertical-align:top;overflow-wrap:anywhere}
@media screen and (max-width:600px), screen and (orientation:landscape) and (max-height:500px) and (max-width:1000px) and (hover:none) and (pointer:coarse) {
 ${card} .detail-name-zh>.downloaded-card-alias {display:none}
}
${card}>.downloaded-card-heading {position:relative;display:block;box-sizing:border-box;width:78%;max-width:78%;margin:0;padding:0}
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
