// Use each menu's existing palette for the shared circular selection mark.
const button='html body main#main-content#main-content#main-content#main-content :is(.card-filter-buttons button,.catalog-filter-buttons button,.monster-filters button,button[data-catalog-filter],.potion-rarities button,.relic-filter-group button)';
module.exports=`
${button} {position:relative;--check-color:var(--rarity-text-color,var(--selection-color,var(--button-accent)))}
${button}[aria-pressed=true] {background:color-mix(in srgb,currentColor 35%,#0d131a)!important;border-color:currentColor!important;box-shadow:inset 0 0 0 2px currentColor,0 0 8px color-mix(in srgb,currentColor 35%,transparent)!important;font-weight:700}
.event-role-menu button,.relic-rate-sort,.potion-rate-sort {position:relative;--check-color:var(--role-color)}
${button}[aria-pressed=true]::after,
:is(.event-role-menu button,.relic-rate-sort,.potion-rate-sort,.spire-performance button)[aria-pressed=true]::after {
 content:"✓";position:absolute;right:-3px;top:-5px;display:grid;place-items:center;
 width:15px;height:15px;border-radius:50%;background:var(--check-color,#ffda75);color:#302005;
 font:700 12px/1 Arial,sans-serif;box-shadow:0 0 0 1px #171c28;pointer-events:none;
}
`;
