// Resource links seed the destination search and reveal the referenced item.
(() => {
  const search = document.getElementById('search');
  const showSearch = () => {
    const reset = () => requestAnimationFrame(() => window.scrollSitePageToTop?.());
    if (document.readyState === 'complete') reset();
    else window.addEventListener('load', reset, {once:true});
  };
  function searchFor(target) {
    const name = target.querySelector('.card-detail[data-card-name-en]')?.dataset.cardNameEn
      || target.querySelector('.detail-name-en,.relic-name-en,.catalog-name-en')?.textContent.trim();
    if (!search || !name) return;
    search.value = '"' + name + '"';
    for (const button of document.querySelectorAll('[data-catalog-filter]')) button.setAttribute('aria-pressed', 'false');
    if (window.searchAllCards) window.searchAllCards();
    else window.filter?.();
  }
  function reveal() {
    const special = document.querySelector('.related-card-details');
    if (special) {
      special.hidden = true;
      delete document.body.dataset.resourceDetail;
      for (const panel of special.querySelectorAll('.related-card-detail')) panel.hidden = true;
    }
    if (!location.hash) return;
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (target?.matches('.related-card-detail')) {
      searchFor(target);
      special.hidden = false;
      target.hidden = false;
      document.body.dataset.resourceDetail = 'true';
      showSearch();
      return;
    }
    if (!target?.matches('.entry,.card-detail-row')) return;
    searchFor(target);
    showSearch();
  }
  window.addEventListener('hashchange', reveal);
  search?.addEventListener('input', () => {
    if (!document.body.dataset.resourceDetail) return;
    delete document.body.dataset.resourceDetail;
    document.querySelector('.related-card-details').hidden = true;
  });
  reveal();
})();
