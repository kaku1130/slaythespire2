module.exports=card=>`
${card}>.colorless-choice-stats {
 display:grid;grid-template-columns:minmax(0,1fr);gap:6px;box-sizing:border-box;width:100%;
 padding:8px;margin:0;border:1px solid #94a3b824;border-radius:12px;background:#0f1420b8;
 font-size:var(--wiki-h4-size);line-height:1.35;font-variant-numeric:tabular-nums;
}
${card} .choice-stats-row {
 position:relative;display:flex;align-items:center;gap:8px;min-width:0;min-height:44px;padding-right:14px;
 color:var(--choice-accent);background:#090c128e;border-radius:8px;cursor:pointer;touch-action:manipulation;
}
${card} .choice-stats-row [role=rowheader] {min-width:0;flex:1}
${card} .choice-stats-sort {
 --site-button-height:auto;display:flex;align-items:center;justify-content:flex-start!important;gap:10px;
 box-sizing:border-box;width:100%;min-height:44px;margin:0;padding:6px 0 6px 10px;
 border:0;border-radius:6px;background:none;box-shadow:none;color:inherit;font:inherit;font-weight:600;cursor:pointer;
}
${card} .choice-stats-sort img {display:block;flex:none;width:28px;height:28px;object-fit:contain}
${card} .choice-stats-row [role=cell] {font-weight:700;color:var(--choice-accent);white-space:nowrap}
${card} .choice-stats-row [data-missing] {color:#7e929f}
${card} .choice-stats-row:hover {box-shadow:inset 0 0 0 1px currentColor}
${card} .choice-stats-row:has([aria-pressed=true]) {
 background:color-mix(in srgb,currentColor 20%,#0d131a);box-shadow:inset 0 0 0 2px currentColor,0 0 8px color-mix(in srgb,currentColor 35%,transparent);
}
${card} .choice-stats-row:has([aria-pressed=true])::after {content:'✓';position:absolute;right:0;top:-4px;display:grid;place-items:center;width:15px;height:15px;border-radius:50%;background:var(--choice-accent);color:#101923;font:700 12px/1 Arial,sans-serif;pointer-events:none}
${card} .choice-stats-row:has(:focus-visible) {outline:2px solid currentColor;outline-offset:2px}
@container (max-width:275px) {
 ${card} .choice-stats-sort span {display:none}
}
`;
