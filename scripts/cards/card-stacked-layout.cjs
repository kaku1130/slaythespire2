const main='html body main#main-content#main-content#main-content#main-content#main-content#main-content';
module.exports=`
/* Cards share the catalog page width and keep their controls above the list. */
@media screen {
 html:has(#card-filter-character) {height:auto!important;min-height:100%!important;overflow-x:clip!important;overflow-y:auto!important}
 html body:has(#card-filter-character) {position:static!important;inset:auto!important;display:block!important;width:100%;height:auto!important;min-height:100dvh!important;overflow:visible!important}
 ${main}:has(>#tools #card-filter-character) {display:block!important;box-sizing:border-box;width:100%!important;max-width:none!important;margin-inline:auto!important;padding:8px 16px 24px!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}
 ${main}>#tools {position:sticky!important;top:var(--site-header-height,0px)!important;z-index:50;display:flex!important;flex-direction:column;align-items:stretch;gap:8px!important;box-sizing:border-box;width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;margin:0 0 8px!important;padding:0 0 8px!important;overflow:visible!important;background:#040609;container:card-controls / inline-size}
 html body .site-page-scroll main#main-content#main-content#main-content#main-content#main-content#main-content>#tools {top:0!important}
 ${main}>#card-scroll {position:static!important;box-sizing:border-box;width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;overflow:visible!important}
 ${main}>#tools .card-toolbar-row>.card-search {display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:8px!important;flex:none;min-width:0;width:100%!important;max-width:none!important;margin:0!important;padding:0!important}
 ${main}>#tools .card-toolbar-row>.card-search>.search-control {grid-area:1 / 1;min-width:0;width:100%}
 ${main}>#tools>.card-toolbar-row {display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0;width:100%}
 ${main}>#tools .card-toolbar-row>.card-filter-rows {min-width:0;width:100%;margin:0}
 ${main}>#tools #card-filter-character {display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:8px!important;width:100%;min-width:0}
 ${main}>#tools #card-filter-character>button {grid-area:auto!important;box-sizing:border-box;flex:none!important;width:100%!important;min-width:0!important;max-width:none!important;padding-inline:0!important}
 @container card-controls (min-width:456px) {
  ${main}>#tools #card-filter-character {grid-template-columns:repeat(8,minmax(0,1fr))!important}
 }
 html body #card-image-dialog#card-image-dialog:has(#card-image-ratings) {position:fixed;inset:auto!important;top:var(--card-overlay-top,0px)!important;left:0!important;width:100dvw!important;max-width:100dvw!important;height:calc(100dvh - var(--card-overlay-top,0px))!important;max-height:calc(100dvh - var(--card-overlay-top,0px))!important;margin:0!important;background:#080d14!important;--card-preview-gutter:12px;padding-left:calc(var(--card-overlay-left,0px) + var(--card-preview-gutter))!important;padding-right:calc(100dvw - var(--card-overlay-left,0px) - var(--card-overlay-width,100dvw) + var(--card-preview-gutter))!important;overflow-y:auto!important;overflow-x:hidden!important;box-sizing:border-box}
 html body #card-image-dialog::backdrop {background:transparent}
 html:has(#card-image-dialog#card-image-dialog[open]) {overflow-y:hidden!important}
 html body:has(#card-image-dialog#card-image-dialog[open])>.site-page-scroll {overflow-y:hidden!important}
}
@media screen and (min-width:1025px) and (hover:hover) and (pointer:fine), screen and (min-width:1441px) {
 ${main}:has(>#tools #card-filter-character) {width:60%!important}
 html body #card-image-dialog#card-image-dialog:has(#card-image-ratings) {--card-preview-gutter:24px}
}
`;

module.exports+=require('./card-synergies.cjs').styles;
