(() => {
  const desktop = matchMedia('(min-width: 1441px), (width > 1024px) and (hover: hover) and (pointer: fine), (min-width:1025px) and (min-height:600px) and (orientation:landscape)');
  function setUpgradeButtonState(button, upgraded) {
    const stateAttribute = button.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed';
    button.setAttribute(stateAttribute, String(upgraded));
    const icon = button.querySelector('.card-upgrade-state');
    if (icon) icon.textContent = upgraded ? '✅' : '🔳';
  }
  function update() {
    document.body.classList.toggle('cards-desktop', desktop.matches);
    for(const card of document.querySelectorAll('#card-scroll [data-catalog-layout]'))updateCardImages(card);
  }

  desktop.addEventListener('change', update);
  update();

  function updateCardImages(card) {
    for (const image of card.querySelectorAll('[data-card-image-version]')) {
      image.hidden = image.dataset.cardImageVersion !== card.dataset.effectVersion
        || Boolean(image.dataset.cardVariant && image.dataset.cardVariant !== card.dataset.cardVariant);
    }
  }
  document.addEventListener('click', event => {
    const arrow = event.target.closest('[data-card-variant-step]');
    if (!arrow) return;
    const card = arrow.closest('[data-catalog-layout]');
    const art = card?.querySelector('[data-card-variants]');
    if (!art) return;
    const variants = JSON.parse(art.dataset.cardVariants);
    const current = variants.findIndex(variant => variant.slug === card.dataset.cardVariant);
    const index = (current + Number(arrow.dataset.cardVariantStep) + variants.length) % variants.length;
    const variant = variants[index];
    card.dataset.cardVariant = variant.slug;
    for (const text of card.querySelectorAll('[data-effect-variant]')) {
      text.hidden = text.dataset.effectVariant !== variant.slug;
    }
    updateCardImages(card);
    for (const source of card.querySelectorAll('.card-name-link, .detail-untapped-link, .downloaded-card-source')) {
      if(source.matches('button'))source.dataset.sourceUrl=variant.source;
      else source.href = source.matches('.detail-name-zh') ? variant.source.replace('/en/','/zh/') : variant.source;
      source.title = card.dataset.cardNameEn + ' (' + variant.label + ') · ' + (source.matches('.detail-name-zh') ? '開啟卡牌網站' : 'Untapped.gg');
    }
    const status = card.querySelector('[data-card-variant-status]');
    if (status) status.textContent = (index + 1) + ' / ' + variants.length + ' · ' + variant.label;
  });

  function setCardUpgraded(card, upgraded) {
    const version = upgraded ? 'upgraded' : 'base';
    for (const button of card.querySelectorAll('[data-card-version]')) {
      setUpgradeButtonState(button, upgraded);
    }
    card.dataset.effectVersion = version;
    const name=card.querySelector('.downloaded-card-primary-name');
    if(name){
      name.dataset.baseName ??= name.textContent;
      name.textContent=name.dataset.baseName;
    }
    updateCardImages(card);
    for (const panel of card.querySelectorAll('.detail-effect-panel')) {
      panel.hidden = panel.getAttribute('aria-label').toLowerCase() !== version;
    }
    for (const cost of card.querySelectorAll('[data-cost-version]')) {
      cost.hidden = cost.dataset.costVersion !== version;
    }
  }
  const upgradeableCards = [...document.querySelectorAll('[data-catalog-layout]')]
    .filter(card=>card.querySelector('[data-card-image-version="upgraded"]'));
  let allCardsUpgraded = false;
  function setAllCardsUpgraded(upgraded) {
    allCardsUpgraded=upgraded;
    for(const button of document.querySelectorAll('[data-all-card-upgrades]'))button.setAttribute('aria-pressed',String(upgraded));
    for(const card of upgradeableCards)setCardUpgraded(card,upgraded);
  }
  document.addEventListener('click', event => {
    const link=event.target.closest('[data-all-card-upgrades]');
    if(!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
    event.preventDefault();
    if(event.detail>1)return;
    setAllCardsUpgraded(!allCardsUpgraded);
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-effect-search]');
    const search = document.getElementById('search');
    if (!button || !search) return;
    search.value = button.dataset.effectSearch;
    search.dispatchEvent(new Event('input', {bubbles:true}));
    search.focus({preventScroll:true});
    search.scrollIntoView({block:'center',behavior:'instant'});
  });

  const dialog = document.getElementById('card-effect-dialog');
  const tooltipData = document.getElementById('card-effect-tooltips-data');
  if (dialog && tooltipData) {
    const entries = JSON.parse(tooltipData.textContent);
    let trigger, pendingOpen;
    function openExplanation(button, entry) {
      if (!button.isConnected || !button.getClientRects().length) return;
      trigger = button;
      const title = document.getElementById('card-effect-dialog-title');
      title.replaceChildren();
      if (entry.icon) {
        const icon = document.createElement('img');
        icon.src = entry.icon; icon.alt = ''; icon.width = 24; icon.height = 24;
        title.append(icon);
      }
      title.append(document.createTextNode(entry.title));
      document.getElementById('card-effect-dialog-content').innerHTML = entry.html;
      if (!dialog.open) dialog.showModal();
    }
    document.addEventListener('click', event => {
      const button = event.target.closest('[data-effect-tooltip]');
      const entry = button && entries[button.dataset.effectTooltip];
      if (!entry) return;
      clearTimeout(pendingOpen);
      if (event.detail === 0) openExplanation(button, entry);
      else if (event.detail === 1) pendingOpen = setTimeout(() => openExplanation(button, entry), 400);
    });
    document.addEventListener('dblclick', event => {
      const button = event.target.closest('.detail-effect-panel [data-effect-tooltip]');
      const search = document.getElementById('search');
      if (!button || !search) return;
      clearTimeout(pendingOpen);
      if (dialog.open) dialog.close();
      search.value = button.textContent.replace(/\s+/g, ' ').trim();
      search.dispatchEvent(new Event('input', {bubbles:true}));
      search.focus({preventScroll:true});
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') clearTimeout(pendingOpen);
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (trigger?.isConnected) trigger.focus({preventScroll:true});
    });
  }
})();
