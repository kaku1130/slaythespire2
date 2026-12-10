// Keep filter selection marks consistent while inheriting each button's text color.
const button='html body main#main-content#main-content#main-content#main-content :is(.card-filter-buttons button,.catalog-filter-buttons button,.monster-filters button,button[data-catalog-filter],.potion-rarities button,.relic-filter-group button)';
module.exports=`
${button} {position:relative}
${button}[aria-pressed=true] {background:color-mix(in srgb,currentColor 35%,#0d131a)!important;border-color:currentColor!important;box-shadow:inset 0 0 0 2px currentColor,0 0 8px color-mix(in srgb,currentColor 35%,transparent)!important;font-weight:700}
${button}[aria-pressed=true]::after {content:'✓';position:absolute;right:4px;top:1px;width:auto;height:auto;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;color:inherit;font:700 12px/1 Arial,sans-serif;pointer-events:none}
`;
