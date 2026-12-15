(() => {
  const desktop = matchMedia('(min-width: 1441px), (width > 1024px) and (hover: hover) and (pointer: fine), (min-width:1025px) and (min-height:600px) and (orientation:landscape)');
  const ratingsData = JSON.parse(document.getElementById('card-preview-ratings-data')?.textContent || '{}');

  const reviewText=text=>text.replace(/[「」]/g,'');
  function reviewTerm(part){
    const term=document.createElement('span');
    term.className='review-term';
    term.textContent=reviewText(part.text);
    return term;
  }
  function reviewCardLink(part,text){
    const link=document.createElement('a');
    link.className='preview-card-reference';
    link.href='cards.html#card-'+encodeURIComponent(part.cardId);
    link.textContent=reviewText(text);
    link.title='前往站內卡片';
    return link;
  }
  function renderReview(panel,rating) {
      const comment=document.createElement('p');
      comment.className='preview-review-original';
      comment.lang=rating.comment?'en':'zh-Hant';
      for(const part of rating.originalParts?.length?rating.originalParts:[{text:rating.comment||'此卡尚未提供說明。'}]){comment.append(part.cardId?reviewCardLink(part,part.text):part.searchTerm?reviewTerm(part):document.createTextNode(reviewText(part.text)));}
      panel.append(comment);
      if (rating.comment && rating.translation) {
        const translation=document.createElement('p');
        translation.className='preview-review-translation';
        translation.lang='zh-Hant';

        for(const part of rating.translationParts||[{text:rating.translation}]){
          if(part.searchTerm&&!part.cardId){translation.append(reviewTerm(part));}
          else if(part.strong){
            const strong=document.createElement('strong');
            const text=reviewText(part.text);
            if(part.cardId)strong.append(reviewCardLink(part,text));else strong.textContent=text;
            translation.append(strong);
          }else translation.append(part.cardId?reviewCardLink(part,part.text):document.createTextNode(part.text));
        }
        panel.append(translation);
      }
  }
  for(const [id,ratings] of Object.entries(ratingsData)){
    const card=document.querySelector('#card-'+CSS.escape(id)+' .card-detail');
    if(!card)continue;
    const reviews=document.createElement('div');
    reviews.className='card-reviews';
    const heading=document.createElement('div');
    heading.className='review-heading';
    heading.setAttribute('role','group');
    heading.setAttribute('aria-label','切換評語作者');
    reviews.append(heading);
    for(const author of ['Jorbs','Baalorlord']){
      const rating=ratings.find(item=>item.author===author);
      if(!rating?.comment&&!rating?.tier)continue;
      const toggle=document.createElement('button');
      toggle.type='button';
      toggle.dataset.author=author;
      const name=document.createElement('span');
      name.textContent=author;
      toggle.append(name);
      toggle.setAttribute('aria-expanded','false');
      const panel=document.createElement('div');
      panel.className='review-body';
      panel.id='review-'+id+'-'+author;
      panel.hidden=true;
      toggle.setAttribute('aria-controls',panel.id);
      toggle.addEventListener('click',()=>{
        const previous=heading.querySelector('[aria-expanded=true]');
        if(previous&&previous!==toggle){
          previous.setAttribute('aria-expanded','false');
          document.getElementById(previous.getAttribute('aria-controls')).hidden=true;
        }
        if(!panel.hasChildNodes())renderReview(panel,rating);
        panel.hidden=!panel.hidden;
        toggle.setAttribute('aria-expanded',String(!panel.hidden));
      });
      heading.append(toggle);
      if(rating.tier&&rating.tier!=='—'){
        const badge=document.createElement('span');
        badge.className='review-tier';
        badge.dataset.tier=rating.tier;
        badge.textContent=rating.tier;
        toggle.setAttribute('aria-label',author+' Tier '+rating.tier);
        toggle.append(badge);
      }
      reviews.append(panel);
    }
    if(heading.childElementCount)card.append(reviews);
  }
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

  const titleWidths = new WeakMap();
  function fitEnglishTitle(title) {
    if(title.classList.contains('downloaded-card-title')){
      if(!title.clientWidth)return;
      const style=getComputedStyle(title);
      const size=parseFloat(style.fontSize);
      const available=title.clientWidth-parseFloat(style.columnGap);
      const ctx=titleMeasure.getContext('2d');
      ctx.font=style.fontWeight+' '+size+'px '+style.fontFamily;
      const width=Array.from(title.children).reduce((sum,a)=>sum+ctx.measureText(a.textContent).width,0);
      title.style.setProperty('--title-fit',Math.max(13,Math.min(size,Math.floor(size*(available-2)/width)))+'px');
      titleWidths.set(title,title.clientWidth);
      return;
    }
    const name = title.querySelector('.detail-name-en');
    if (!name || !title.clientWidth) return;
    const size = parseFloat(getComputedStyle(title).fontSize);
    name.style.fontSize = size + 'px';
    const group = name.closest('.detail-name-tier');
    const tier = group && getComputedStyle(group).flexDirection !== 'column' ? group.querySelector('.detail-tier-label') : null;
    const gap = tier ? parseFloat(getComputedStyle(group).columnGap) : 0;
    const available = Math.max(1, title.clientWidth - gap - (tier ? tier.getBoundingClientRect().width : 0) - 1);
    const naturalWidth = name.scrollWidth;
    if (naturalWidth > available) {
      const fittedSize = size * available / naturalWidth;
      name.style.fontSize = fittedSize + 'px';
    }
    titleWidths.set(title, title.clientWidth);
  }
  const titleMeasure=document.createElement('canvas');
  const titles = [...document.querySelectorAll('[data-catalog-layout] :is(.detail-title,.downloaded-card-title)')];
  const titleObserver = new ResizeObserver(entries => {
    for (const {target} of entries) {
      if (titleWidths.get(target) !== target.clientWidth) fitEnglishTitle(target);
    }
  });
  for (const title of titles) {
    fitEnglishTitle(title);
    titleObserver.observe(title);
  }
  document.fonts.ready.then(() => titles.forEach(fitEnglishTitle));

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
