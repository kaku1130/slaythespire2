const main='html body main#main-content#main-content#main-content#main-content#main-content#main-content';
module.exports=`
/* Cards share the catalog page width and keep their controls above the list. */
@media screen {
 ${main} #card-scroll .downloaded-card-title>.card-upgrade-toggle {grid-column:3;grid-row:1;display:grid;place-items:center;justify-self:end;box-sizing:border-box;width:36px;height:36px!important;min-height:36px!important;max-height:36px!important;padding:0;margin:0;border:1px solid #7fff00;border-radius:3px;background:#0d131a;color:#7fff00;font:700 28px/1 Arial,sans-serif;cursor:pointer}
 ${main} #card-scroll .card-upgrade-toggle:is(:hover,:focus-visible) {border-color:#7fff00;background:#17320d}
 ${main} #card-scroll .card-upgrade-toggle>svg {display:block;width:24px;height:24px}
 ${main} #card-scroll .card-upgrade-toggle[aria-pressed=true] {background:#7fff00;color:#000;border-color:#7fff00}
 ${main} #card-scroll .downloaded-card-image {cursor:zoom-in}
 ${main} #card-scroll .downloaded-card-image[role=button],
 html body #card-image-dialog#card-image-dialog .card-image-versions img[role=button] {height:auto!important;min-height:0!important;max-height:none!important}
 html:has(#card-filter-character) {height:auto!important;min-height:100%!important;overflow-x:clip!important;overflow-y:auto!important}
 html body:has(#card-filter-character) {position:static!important;inset:auto!important;display:block!important;width:100%;height:auto!important;min-height:100dvh!important;overflow:visible!important}
 ${main}:has(>#card-scroll) {display:block!important;box-sizing:border-box;width:100%!important;max-width:none!important;margin-inline:auto!important;padding:8px 16px 24px!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}
 ${main}>#tools {position:static!important;top:auto!important;z-index:auto;display:flex!important;flex-direction:column;align-items:stretch;gap:8px!important;box-sizing:border-box;width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;margin:0 0 8px!important;padding:0 0 8px!important;overflow:visible!important;background:#040609;container:card-controls / inline-size}
 html body .site-page-scroll main#main-content#main-content#main-content#main-content#main-content#main-content>#tools {top:auto!important}
 ${main}>#card-scroll {position:static!important;box-sizing:border-box;width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;overflow:visible!important}
 ${main}>#tools .card-toolbar-row>.card-search {display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:8px!important;flex:none;min-width:0;width:100%!important;max-width:none!important;margin:0!important;padding:0!important}
 ${main}>#tools .card-toolbar-row>.card-search>.search-control {grid-area:1 / 1;min-width:0;width:100%}
 ${main}>#tools>.card-toolbar-row {display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0;width:100%}
 ${main}>#tools .card-toolbar-row>.card-filter-rows {min-width:0;width:100%;margin:0}
 ${main}>#tools .card-filter-row:has(#card-filter-type,#card-filter-rarity) {display:grid;grid-template-columns:minmax(0,1fr);gap:6px;min-width:0}
 ${main}>#tools .card-filter-row:has(#card-filter-type,#card-filter-rarity)>span {display:block;font:700 16px/1.4 Arial,sans-serif;color:#e3e8ee}
 ${main}>#tools :is(#card-filter-type,#card-filter-rarity) {display:flex;flex-wrap:wrap;gap:8px;min-width:0;max-width:100%}
 ${main}>#tools #card-filter-character {display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:8px!important;width:100%;min-width:0}
 ${main}>#tools #card-filter-character>button {grid-area:auto!important;box-sizing:border-box;flex:none!important;width:100%!important;min-width:0!important;max-width:none!important;padding-inline:0!important}
 @container card-controls (min-width:456px) {
  ${main}>#tools #card-filter-character {grid-template-columns:repeat(8,minmax(0,1fr))!important}
 }
 html body #card-image-dialog#card-image-dialog:has(#card-image-ratings) {position:fixed;inset:auto!important;top:0!important;left:0!important;width:100dvw!important;max-width:100dvw!important;height:100dvh!important;max-height:100dvh!important;margin:0!important;background:#080d14!important;--card-preview-gutter:12px;padding-left:calc(var(--card-overlay-left,0px) + var(--card-preview-gutter))!important;padding-right:calc(100dvw - var(--card-overlay-left,0px) - var(--card-overlay-width,100dvw) + var(--card-preview-gutter))!important;overflow-y:auto!important;overflow-x:hidden!important;box-sizing:border-box}
 html body #card-image-dialog#card-image-dialog>#tools.card-preview-menu {position:static!important;top:auto!important;flex:none!important;box-sizing:border-box;width:100%!important;max-width:100%;height:auto!important;max-height:none!important;margin:0 0 8px!important;align-self:stretch;overflow:visible!important}
 html body #card-image-dialog::backdrop {background:transparent}
 html:has(#card-image-dialog#card-image-dialog[open]) {overflow-y:hidden!important}
 html body:has(#card-image-dialog#card-image-dialog[open])>.site-page-scroll {overflow-y:hidden!important}
}
@media screen and (min-width:1025px) and (hover:hover) and (pointer:fine), screen and (min-width:1441px) {
 ${main}:has(>#card-scroll) {width:60%!important}
 html body #card-image-dialog#card-image-dialog:has(#card-image-ratings) {--card-preview-gutter:0px}
}
`;

module.exports+=require('./card-synergies.cjs').styles;

module.exports+=`
/* Let artwork fill the preview and align all reading panels to its visible frame. */
@media screen {
 html body #card-image-dialog#card-image-dialog>.card-preview-frame {display:flex;flex-direction:column;align-items:center;gap:16px;flex:none;box-sizing:border-box;width:100%;min-width:0;max-width:100%;padding:12px 0 16px;border:1px solid var(--card-preview-color,#aab6c4);border-radius:16px;background:#0d131a}
 html body #card-image-dialog#card-image-dialog .card-preview-frame>.card-image-heading {position:relative;inset:auto;transform:none;display:grid;grid-template-columns:minmax(0,1fr);align-items:center;gap:0;box-sizing:border-box;width:100%;padding-inline:12px}
 html body #card-image-dialog#card-image-dialog .card-preview-frame>.card-image-heading>.card-image-title {grid-column:1;grid-row:1;align-self:center;margin:0}
 html body #card-image-dialog#card-image-dialog #card-image-ratings {border:1px solid #354454;border-radius:8px;background:#0d131a;overflow:hidden;gap:0}
 html body #card-image-dialog#card-image-dialog #card-image-ratings>.card-image-rating {box-sizing:border-box;border:0;border-radius:0;background:transparent}
 html body #card-image-dialog#card-image-dialog #card-image-ratings>.card-image-rating+.card-image-rating {border-top:1px solid #354454}
 html body #card-image-dialog#card-image-dialog .card-image-title {display:grid;grid-template-columns:44px minmax(0,max-content) 44px;justify-content:center;gap:4px;width:100%;min-width:0}
 html body #card-image-dialog#card-image-dialog .card-image-title .preview-title-name {grid-column:2;grid-row:1;min-width:0}
 html body #card-image-dialog#card-image-dialog .card-image-title .card-image-arrow {position:static;inset:auto;transform:none;display:flex;align-items:center;justify-content:center;width:44px;height:52px;min-height:52px;margin:0;padding:0;grid-row:1}
 html body #card-image-dialog#card-image-dialog .card-image-title .card-image-arrow[data-card-image-step="-1"] {grid-column:1}
 html body #card-image-dialog#card-image-dialog .card-image-title .card-image-arrow[data-card-image-step="1"] {grid-column:3}
 html body #card-image-dialog#card-image-dialog .card-image-title .card-image-arrow svg {width:32px;height:32px}
 html body #card-image-dialog#card-image-dialog .card-image-stage {padding-inline:0}
 html body #card-image-dialog#card-image-dialog .card-image-versions,
 html body #card-image-dialog#card-image-dialog .card-image-versions:has(#card-image-upgraded-panel[hidden]) {width:100%;max-width:none}
 html body #card-image-dialog#card-image-dialog .card-image-versions figure {max-width:none}
 html body #card-image-dialog#card-image-dialog .card-image-versions img {width:100%;height:auto;max-height:none}
 html body #card-image-dialog#card-image-dialog :is(#card-image-choice-stats,#card-image-ratings,#card-image-synergy-top20,.preview-search) {box-sizing:border-box;flex:none;align-self:center;width:var(--preview-visible-width,100%);max-width:100%;min-width:0;margin-inline:0}
}
`;

module.exports+=`
/* Desktop preview sections share the same outer edges. */
@media screen and (min-width:1025px) and (hover:hover) and (pointer:fine), screen and (min-width:1441px) {
 html body #card-image-dialog#card-image-dialog>:is(.card-preview-frame,#card-image-ratings,#card-image-synergy-top20) {width:100%;max-width:100%;align-self:stretch;box-sizing:border-box;margin-inline:0}
}
/* Mobile: three characters per row, then two equal-width shared pools. */
@media screen and (max-width:600px), screen and (orientation:landscape) and (max-height:500px) and (max-width:1000px) and (hover:none) and (pointer:coarse) {
 ${main}>#tools #card-filter-character {grid-template-columns:repeat(6,minmax(0,1fr))!important}
 ${main}>#tools #card-filter-character>button {grid-column:span 2!important}
 ${main}>#tools #card-filter-character>button:is([value="Colorless"],[value="Other"]) {grid-column:span 3!important}
 ${main} #card-scroll .downloaded-card-title>.card-upgrade-toggle {display:none!important}
 ${main} #card-scroll .downloaded-card-art {display:flex;flex-direction:column;gap:12px;aspect-ratio:auto}
 html body #card-image-dialog#card-image-dialog:has(#card-image-ratings) {top:0!important;height:100dvh!important;max-height:100dvh!important;padding-inline:16px!important;--preview-visible-width:100%!important}

 html body #card-image-dialog#card-image-dialog .card-image-heading {box-sizing:border-box;width:100%;padding-inline:0}
 html body #card-image-dialog#card-image-dialog :is(.card-image-stage,#card-image-choice-stats,#card-image-beta,#card-image-ratings,#card-image-synergy-top20,.preview-search) {width:100%;max-width:100%;margin-inline:0}
}
`;

module.exports+=`
html body #card-image-dialog#card-image-dialog>.card-preview-return-row {display:flex;justify-content:center;align-items:center;flex:none;align-self:stretch;box-sizing:border-box;width:100%;margin:0;padding:8px 0}
html body #card-image-dialog#card-image-dialog>.card-preview-return-top {order:99}
html body #card-image-dialog#card-image-dialog>.card-preview-return-bottom {order:101}
html body #card-image-dialog#card-image-dialog .card-preview-return-row>button {display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;gap:8px;min-height:48px;margin:0;padding:8px 18px;border:1px solid #f6ce48;border-radius:8px;background:#27210f;color:#ffe275;font:700 20px/1.4 Arial,"Microsoft JhengHei",sans-serif;cursor:pointer}
html body #card-image-dialog#card-image-dialog .card-preview-return-icon {display:block;flex:none;transform:scaleY(-1);color:#ffd43b;filter:drop-shadow(0 0 3px #ffd43b55)}
html body #card-image-dialog#card-image-dialog .card-preview-return-row>button:hover {background:#493c12;color:#fff2b3}
html body #card-image-dialog#card-image-dialog .card-preview-return-row>button:focus-visible {outline:2px solid #ffe275;outline-offset:3px}
`;
