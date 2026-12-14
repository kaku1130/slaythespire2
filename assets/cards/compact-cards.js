(() => {
  const desktop = matchMedia('(min-width: 1441px), (width > 1024px) and (hover: hover) and (pointer: fine), (min-width:1025px) and (min-height:600px) and (orientation:landscape)');
  const mobileCardTap=matchMedia('(max-width:600px), (orientation:landscape) and (max-height:500px) and (max-width:1000px) and (hover:none) and (pointer:coarse)');
  const imageDialog = document.getElementById('card-image-dialog');
  const splitPreview=matchMedia('(min-width:1025px) and (hover:hover) and (pointer:fine), (min-width:1025px) and (min-height:600px) and (orientation:landscape)');
  splitPreview.addEventListener('change',()=>{if(imageDialog?.open)imageDialog.close();});
  const preview = imageDialog?.querySelector('img');
  const previewTitle = imageDialog?.querySelector('.card-image-title');
  const pageSearch = document.getElementById('search');
  const pageTools=document.getElementById('tools');let previewToolsHome=null;
  function mountPreviewMenu(){
    if(!pageTools||previewToolsHome)return;
    const style=getComputedStyle(pageTools),bounds=pageTools.getBoundingClientRect();
    previewToolsHome=document.createElement('div');previewToolsHome.className='card-preview-tools-home';
    previewToolsHome.style.height=(bounds.height+(parseFloat(style.marginTop)||0)+(parseFloat(style.marginBottom)||0))+'px';
    pageTools.before(previewToolsHome);pageTools.classList.add('card-preview-menu');imageDialog.prepend(pageTools);
  }
  function restorePreviewMenu(){
    if(!previewToolsHome)return;
    previewToolsHome.replaceWith(pageTools);pageTools.classList.remove('card-preview-menu');previewToolsHome=null;
  }
  for(const button of imageDialog?.querySelectorAll('[data-card-preview-return]')||[]){
    button.addEventListener('click',()=>imageDialog.close());
  }
  const clearLabel = '清除搜尋關鍵字與 Pool 以外的篩選';
  const listClear = pageSearch?.closest('.search-control').querySelector('.search-clear');
  if(listClear){listClear.title=clearLabel;listClear.setAttribute('aria-label',clearLabel);}
  // Align controls with visible card frames for any viewport and one or two cards.
  if (preview) {
    const frameObserver = new ResizeObserver(() => {
      const frames = [...imageDialog.querySelectorAll('.card-image-versions figure:not([hidden]) img')]
        .map(image => image.getBoundingClientRect()).filter(rect => rect.width > 0 && rect.height > 0);
      if (!frames.length) return;
      const left = Math.min(...frames.map(rect => rect.left + rect.width * .11));
      const right = Math.max(...frames.map(rect => rect.right - rect.width * .11));
      const scale = imageDialog.getBoundingClientRect().width / imageDialog.offsetWidth;
      const stage=imageDialog.querySelector('.card-image-stage');
      const stageBounds=stage.getBoundingClientRect();
      stage.style.setProperty('--preview-arrow-left',Math.max(0,(left-stageBounds.left)/scale-48)+'px');
      stage.style.setProperty('--preview-arrow-right',Math.max(0,(stageBounds.right-right)/scale-48)+'px');
      stage.style.setProperty('--preview-arrow-top',((frames[0].top-stage.getBoundingClientRect().top+frames[0].height/2)/scale)+'px');
      imageDialog.style.setProperty('--preview-visible-width', (right - left) / scale + 'px');
      imageDialog.style.setProperty('--preview-frame-offset', '0px');
      imageDialog.style.setProperty('--preview-frame-height', frames[0].height + 'px');
    });
    imageDialog.querySelectorAll('.card-image-versions,.card-image-versions img').forEach(node => frameObserver.observe(node));
  }
  const upgradedPreview = imageDialog?.querySelector('#card-image-preview-upgraded');
  const upgradedPanel = imageDialog?.querySelector('#card-image-upgraded-panel');
  function updatePreviewImageVersion(){
    if(!preview||!upgradedPreview)return;
    const hasUpgrade=upgradedPreview.hasAttribute('src');
    preview.closest('figure').hidden=false;
    upgradedPanel.hidden=!hasUpgrade;
    for(const image of [preview,upgradedPreview]){
      image.tabIndex=0;image.setAttribute('role','button');
      image.removeAttribute('aria-pressed');image.setAttribute('aria-label','返回卡片列表');
    }
  }

  const previewRatings = imageDialog?.querySelector('#card-image-ratings');
  const previewChoiceStats=imageDialog?.querySelector('#card-image-choice-stats');
  function renderPreviewChoiceStats(id,name) {
    if(!previewChoiceStats)return;
    const row=document.getElementById('card-'+id);
    previewChoiceStats.hidden=row?.dataset.searchOnly==='true'&&row.dataset.type!=='Quest';
    if(previewChoiceStats.hidden){previewChoiceStats.replaceChildren();return;}
    const source=row?.querySelector('.card-choice-stats');
    const template=source||document.querySelector('#card-scroll .card-choice-stats');
    previewChoiceStats.replaceChildren();
    if(!template)return;
    const table=template.cloneNode(true);
    table.setAttribute('aria-label',name+' · Spirenet · '+(table.dataset.statsRole||''));
    if(!source)for(const cell of table.querySelectorAll('[role=cell]')){
      cell.textContent='';
      cell.removeAttribute('data-rate');
      cell.removeAttribute('data-row-max');
      cell.removeAttribute('aria-label');
      cell.dataset.missing='true';
      cell.title='尚無資料';
    }
    previewChoiceStats.append(table);
  }
  const ratingsData = JSON.parse(document.getElementById('card-preview-ratings-data')?.textContent || '{}');

  const reviewText=text=>text.replace(/[「」]/g,'');
  function reviewTermLink(part){
    const button=document.createElement('button');button.type='button';
    button.className='preview-term-search';button.dataset.reviewSearch=part.searchTerm;
    const emphasis=document.createElement('em');emphasis.textContent=reviewText(part.text);button.append(emphasis);
    button.title='搜尋：'+part.searchTerm;return button;
  }
  function reviewCardLink(part,text){
    const link=document.createElement('a');
    link.className='preview-card-reference';
    link.href=part.cardUrl||document.getElementById('card-'+part.cardId)?.querySelector('.downloaded-card-source')?.href||'https://sts2.untapped.gg/en/cards';
    link.target='_blank';link.rel='noopener noreferrer';
    link.textContent=reviewText(text);
    link.title='開啟卡牌網站';
    return link;
  }
  document.addEventListener('click',event=>{
    const term=event.target.closest('[data-review-search]');
    if(term&&previewRatings?.contains(term)){event.preventDefault();event.stopPropagation();pageSearch.value=term.dataset.reviewSearch;previewReturnScroll=null;imageDialog.close();window.searchAllCards?.();pageSearch.focus({preventScroll:true});return;}
  },true);
  previewTitle?.setAttribute('tabindex','-1');
  function renderPreviewRatings(id) {
    if (!previewRatings) return;
    previewRatings.replaceChildren();
    const ratings=ratingsData[id]||['Jorbs','Baalorlord'].map(author=>({author}));
    for (const rating of [...ratings].sort((a,b)=>['Jorbs','Baalorlord'].indexOf(a.author)-['Jorbs','Baalorlord'].indexOf(b.author))) {
      if ((!rating.tier || rating.tier==='—') && !rating.comment) continue;
      const article=document.createElement('article');
      article.className='card-image-rating';
      article.dataset.author=rating.author;
      article.id='preview-rating-'+rating.author.toLowerCase();
      article.setAttribute('role','region');
      article.setAttribute('aria-labelledby','preview-heading-'+rating.author.toLowerCase());
      const stackedHeading=document.createElement('h3');
      stackedHeading.className='preview-stacked-heading';
      stackedHeading.id='preview-heading-'+rating.author.toLowerCase();
      if(rating.source){
        const authorLink=document.createElement('a');
        authorLink.textContent=rating.author;
        authorLink.href=rating.source;
        authorLink.target='_blank';
        authorLink.rel='noopener noreferrer';
        authorLink.title=rating.sourceName||rating.author+' Tier List';
        stackedHeading.append(authorLink);
      }else stackedHeading.textContent=rating.author;
      if(rating.tier && rating.tier!=='—'){
        const badge=document.createElement(rating.source?'a':'span');
        badge.className='preview-tier creator-tier-badge';
        badge.dataset.tier=rating.tier;
        badge.textContent=rating.tier;
        badge.setAttribute('aria-label',rating.author+' Tier '+rating.tier);
        if(rating.source){badge.href=rating.source;badge.target='_blank';badge.rel='noopener noreferrer';}
        stackedHeading.append(badge);
      }
      article.append(stackedHeading);
      const comment=document.createElement('p');
      comment.className='preview-review-original';
      comment.lang=rating.comment?'en':'zh-Hant';
      for(const part of rating.originalParts?.length?rating.originalParts:[{text:rating.comment||'此卡尚未提供說明。'}]){comment.append(part.cardId?reviewCardLink(part,part.text):part.searchTerm?reviewTermLink(part):document.createTextNode(reviewText(part.text)));}
      article.append(comment);
      if (rating.comment && rating.translation) {
        const translation=document.createElement('p');
        translation.className='preview-review-translation';
        translation.lang='zh-Hant';

        for(const part of rating.translationParts||[{text:rating.translation}]){
          if(part.searchTerm&&!part.cardId){translation.append(reviewTermLink(part));}
          else if(part.strong){
            const strong=document.createElement('strong');
            const text=reviewText(part.text);
            if(part.cardId)strong.append(reviewCardLink(part,text));else strong.textContent=text;
            translation.append(strong);
          }else translation.append(part.cardId?reviewCardLink(part,part.text):document.createTextNode(part.text));
        }
        translation.id='preview-translation-'+rating.author.toLowerCase();
        article.append(translation);
      }
      previewRatings.append(article);
    }


  }
  let previewCard, previewImage, previewReturnScroll;
  document.addEventListener('cardlistreset',()=>{if(imageDialog?.open)previewReturnScroll=rememberListScroll();});
  function rememberListScroll(){
    const area=document.getElementById('card-scroll');
    return {area,top:area.scrollTop,left:area.scrollLeft,x:window.scrollX,y:window.scrollY};
  }
  const previewArrows = [...(imageDialog?.querySelectorAll('[data-card-image-step]') || [])];
  function placePreviewArrows(){
    if(previewTitle){
      for(const arrow of previewArrows){
        if(Number(arrow.dataset.cardImageStep)<0)previewTitle.prepend(arrow);
        else previewTitle.append(arrow);
      }
    }
  }
  placePreviewArrows();
  function galleryImages(includeCurrent=true) {
    const owner=image=>image.closest('[data-catalog-layout],.related-card-detail')||image;
    const seen=new Set();
    const images = [...document.querySelectorAll('.downloaded-card-image:not([hidden]), .related-card-details .detail-art > img')]
      .filter(image => image.getClientRects().length && getComputedStyle(image).display !== 'none')
      .filter(image=>{const card=owner(image);if(seen.has(card))return false;seen.add(card);return true;});
    if(includeCurrent&&previewImage&&!seen.has(owner(previewImage)))images.unshift(previewImage);
    return images;
  }
  function navigatePreview(step) {
    const images = galleryImages();
    if (images.length < 2) return;
    const index = images.findIndex(image => previewCard ? image.closest('[data-catalog-layout]') === previewCard : image === previewImage);
    previewImage = images[(index + step + images.length) % images.length];
    previewCard = previewImage.closest('[data-catalog-layout]');
    syncImagePreview();
  }
  function setUpgradeButtonState(button, upgraded) {
    const stateAttribute = button.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed';
    button.setAttribute(stateAttribute, String(upgraded));
    const icon = button.querySelector('.card-upgrade-state');
    if (icon) icon.textContent = upgraded ? '✅' : '🔳';
  }
  function syncImagePreview() {
    window.updateCardPreviewBounds?.();
    if (!previewImage) return;
    const versionImages = [...(previewCard?.querySelectorAll('[data-card-image-version]') || [])]
      .filter(image => !image.dataset.cardVariant || image.dataset.cardVariant === previewCard.dataset.cardVariant);
    const image = versionImages.find(image=>image.dataset.cardImageVersion==='base') || previewImage;
    const upgraded = versionImages.find(image=>image.dataset.cardImageVersion==='upgraded');
    upgradedPanel.hidden = !upgraded;
    if (upgraded) { upgradedPreview.src=upgraded.currentSrc||upgraded.src; upgradedPreview.alt=upgraded.alt; }
    else upgradedPreview.removeAttribute('src');
    imageDialog.dataset.cardId = previewImage.closest('tr')?.id || '';
    renderPreviewRatings((imageDialog.dataset.cardId || previewImage.closest('.related-card-detail')?.id || '').replace(/^card-/,''));
    window.updatePreviewCardSynergies?.((imageDialog.dataset.cardId||previewImage.closest('.related-card-detail')?.id||'').replace(/^card-/,''));
    const {width, height} = image.getBoundingClientRect();
    preview.style.setProperty('--preview-aspect', image.naturalWidth / image.naturalHeight || width / height || Number(image.getAttribute('width'))/Number(image.getAttribute('height')) || 512/654);
    preview.alt = image.alt;
    preview.src = image.currentSrc || image.src;
    updatePreviewImageVersion();
    const nameSource = previewCard || image.closest('.card-detail,.related-card-detail');
    const accent=nameSource?getComputedStyle(nameSource).getPropertyValue('--accent').trim():'';
    imageDialog.style.setProperty('--card-preview-color',accent||'#aab6c4');
    imageDialog.dataset.character=nameSource?.dataset.character||previewImage.closest('tr')?.dataset.characterPool||'';
    const titleText = nameSource?.dataset.previewName || (nameSource?.querySelector('.downloaded-card-primary-name')?.textContent.trim() || nameSource?.querySelector('.detail-name-zh')?.textContent.trim() || image.alt.split(' — ')[0]).replace(/[\p{P}\p{S}]/gu,'').trim();
    const sourceLink=nameSource?.querySelector('.downloaded-card-source,.detail-name-zh');
    const sourceUrl=sourceLink?.dataset.sourceUrl || sourceLink?.href;
    const titleName = document.createElement(sourceUrl?'a':'span');
    if(sourceUrl){titleName.href=sourceUrl;titleName.target='_blank';titleName.rel='noopener noreferrer';titleName.title='開啟卡牌網站';}
    titleName.className = 'preview-title-name';
    titleName.textContent = titleText;
    previewTitle.replaceChildren(titleName);
    placePreviewArrows();
    previewTitle.setAttribute('aria-label', titleText);
    renderPreviewChoiceStats((imageDialog.dataset.cardId || previewImage.closest('.related-card-detail')?.id || '').replace(/^card-/,''),titleText);

    const betaHost=document.getElementById('card-image-beta');
    const betaLabel=nameSource?.querySelector('.card-beta-status');
    if(betaHost){betaHost.replaceChildren();betaHost.hidden=!betaLabel;if(betaLabel)betaHost.append(betaLabel.cloneNode(true));}
    const hasNavigation = galleryImages().length > 1;
    imageDialog.classList.toggle('has-navigation', hasNavigation);
    for (const arrow of previewArrows) arrow.hidden = !hasNavigation;
  }
  document.addEventListener('cardfilterschange',()=>{
    if(!imageDialog?.open)return;
    previewReturnScroll=rememberListScroll();
    const images=galleryImages(false);
    if(!images.length){imageDialog.close();return;}
    if(!images.some(image=>previewCard?image.closest('[data-catalog-layout]')===previewCard:image===previewImage)){previewImage=images[0];previewCard=previewImage.closest('[data-catalog-layout]');}
    syncImagePreview();
  });
  const cardImages = imageDialog ? document.querySelectorAll('.downloaded-card-image, .related-card-details .detail-art > img') : [];
  function updateImageAction(image){
    image.tabIndex=0;image.setAttribute('role','button');
    image.setAttribute('aria-haspopup','dialog');image.removeAttribute('aria-pressed');
  }

  function update() {
    document.body.classList.toggle('cards-desktop', desktop.matches);
    for (const image of cardImages) {
      updateImageAction(image);
    }
    for(const card of document.querySelectorAll('#card-scroll [data-catalog-layout]'))updateCardImages(card);
  }

  desktop.addEventListener('change', update);
  mobileCardTap.addEventListener('change',()=>{update();if(imageDialog?.open)updatePreviewImageVersion();});
  update();

  function openImagePreview(image){
    if(!image||!imageDialog)return;
    if(!imageDialog.open){previewReturnScroll=rememberListScroll();mountPreviewMenu();}
    previewImage = image;
    previewCard = image.closest('[data-catalog-layout]');
    syncImagePreview();
    if(!imageDialog.open){if(splitPreview.matches)imageDialog.show();else imageDialog.showModal();}
    imageDialog.scrollTop=0;
  }
  const imageTrigger = '.downloaded-card-image[role="button"],.related-card-details .detail-art>img[aria-haspopup="dialog"]';
  document.addEventListener('click', event => {
    const synergy=event.target.closest('button[data-synergy-card]');
    if(synergy){
      event.preventDefault();
      const target=document.getElementById('card-'+synergy.dataset.synergyCard);
      openImagePreview(target?.querySelector('.downloaded-card-image:not([hidden])'));
      return;
    }
    const upgradeControl=event.target.closest('[data-card-upgrade-toggle]');
    if(upgradeControl){
      const card=upgradeControl.closest('[data-catalog-layout]');
      setCardUpgraded(card,card.dataset.effectVersion!=='upgraded');return;
    }
    const image=event.target.closest(imageTrigger);
    if (!image) return;
    const {width, height} = image.getBoundingClientRect();
    if (!height) return;
    openImagePreview(image);
  });

  function openLinkedPreview() {
    if (new URLSearchParams(location.search).get('preview') !== '1') return;
    requestAnimationFrame(() => {
      let id;
      try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
      if (!id.startsWith('card-')) return;
      const image = document.getElementById(id)?.querySelector('.downloaded-card-image:not([hidden]),img[aria-haspopup="dialog"]:not([hidden])');
      if(image)openImagePreview(image);
    });
  }
  window.addEventListener('hashchange', openLinkedPreview);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', openLinkedPreview, {once:true});
  else openLinkedPreview();

  function scrollPreviewToTop(control) {
    if (control.closest('.preview-navigation-bottom')) {
      imageDialog.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  for (const arrow of previewArrows) arrow.addEventListener('click', () => {
    navigatePreview(Number(arrow.dataset.cardImageStep));
    scrollPreviewToTop(arrow);
  });
  imageDialog?.addEventListener('close', () => {
    restorePreviewMenu();
    delete imageDialog.dataset.cardId;
    previewCard = null;
    window.filter?.({resetScroll:false});
    previewImage = null;
    const position=previewReturnScroll;previewReturnScroll=null;
    if(position){position.area.scrollTo({top:position.top,left:position.left,behavior:'instant'});window.scrollTo({top:position.y,left:position.x,behavior:'instant'});}
  });
  document.addEventListener('keydown', event => {
    if(imageDialog?.open&&splitPreview.matches&&event.key==='Escape'){event.preventDefault();imageDialog.close();return;}
    if (imageDialog?.open && !event.target.matches('input,textarea') && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      navigatePreview(event.key === 'ArrowLeft' ? -1 : 1);
      return;
    }
    if (!event.target.matches(imageTrigger) || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) event.target.click();
  });
  for(const image of [preview,upgradedPreview]){
    image?.addEventListener('click',()=>imageDialog.close());
    image?.addEventListener('keydown',event=>{
      if(!['Enter',' '].includes(event.key))return;
      event.preventDefault();if(!event.repeat)image.click();
    });
  }
  imageDialog?.addEventListener('click', event => {
    // Only empty surfaces close the preview; content and controls retain their actions.
    if (event.target === imageDialog || event.target.matches('.card-image-stage,.card-image-versions')) imageDialog.close();
  });

  const titleWidths = new WeakMap();
  function fitEnglishTitle(title) {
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
  const titles = [...document.querySelectorAll('[data-catalog-layout] .detail-title')];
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
      image.hidden = (!mobileCardTap.matches&&image.dataset.cardImageVersion !== card.dataset.effectVersion)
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
    updateCardImages(card);
    for (const source of card.querySelectorAll('.card-name-link, .detail-untapped-link, .downloaded-card-source')) {
      if(source.matches('button'))source.dataset.sourceUrl=variant.source;
      else source.href = variant.source;
      source.title = card.dataset.cardNameEn + ' (' + variant.label + ') · ' + (source.matches('.detail-name-zh') ? '開啟卡牌網站' : 'Untapped.gg');
    }
    const status = card.querySelector('[data-card-variant-status]');
    if (status) status.textContent = (index + 1) + ' / ' + variants.length + ' · ' + variant.label;
  });

  function setCardUpgraded(card, upgraded) {
    const version = upgraded ? 'upgraded' : 'base';
    for (const button of card.querySelectorAll('[data-card-version],[data-card-upgrade-toggle]')) {
      setUpgradeButtonState(button, upgraded);
    }
    card.dataset.effectVersion = version;
    const name=card.querySelector('.downloaded-card-primary-name');
    if(name){
      name.dataset.baseName ??= name.textContent;
      name.textContent=name.dataset.baseName;
    }
    updateCardImages(card);
    for(const image of card.querySelectorAll('.downloaded-card-image'))updateImageAction(image);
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
