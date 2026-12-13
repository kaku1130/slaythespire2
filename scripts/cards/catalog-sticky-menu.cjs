function setupStickyCatalogMenu() {
  const main = document.getElementById('main-content');
  const menus = [...main.querySelectorAll(':scope > .filters, :scope > .mobile-search-row, :scope > .monster-tools, :scope > .event-tools')];
  const header = document.querySelector('body > .site-header');
  for (const menu of menus) menu.classList.add('catalog-sticky-menu');
  // Wait until filtering and layout finish before resetting the active page.
  function resetCatalogScroll() {
    requestAnimationFrame(() => window.scrollSitePageToTop());
  }
  for (const menu of menus) {
    menu.addEventListener('click', event => {
      if (event.target.closest('button:not(:disabled)')) resetCatalogScroll();
    });
    menu.addEventListener('change', event => {
      if (event.target.matches('select')) resetCatalogScroll();
    });
  }
  // Match result filtering's delay and wait for Chinese IME composition to finish.
  const search = main.querySelector('#search');
  if (search) window.bindSearchInput(search, resetCatalogScroll);
  function updateOffsets() {
    let top = main.closest('.site-page-scroll') ? 0 : (header?.getBoundingClientRect().height || 0);
    for (const menu of menus) {
      menu.style.setProperty('--catalog-menu-top', top + 'px');
      top += menu.getBoundingClientRect().height;
    }
  }
  const observer = new ResizeObserver(updateOffsets);
  for (const element of [header, ...menus]) if (element) observer.observe(element);
  window.addEventListener('resize', updateOffsets);
  updateOffsets();
}
module.exports = {
  styles: `
/* Search and filters remain available while the catalog scrolls. */
@media screen {
  html body main#main-content#main-content#main-content#main-content#main-content > .catalog-sticky-menu {
    position:sticky!important;
    top:var(--catalog-menu-top,0px)!important;
    z-index:30;
    background:var(--bg,#040609);
    max-height:calc(100dvh - var(--catalog-menu-top,0px) - 96px)!important;
    overflow-x:hidden!important;
    overflow-y:auto!important;
    scrollbar-gutter:auto;
  }
}
`,
  script: '(' + setupStickyCatalogMenu.toString() + ')();'
};
