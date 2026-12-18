const {keywordTip}=require('./keyword-tooltips.cjs');
const {hoverTips}=require('../../data/cards/source/catalog-zh-TW.json');
const {cards}=require('../../data/cards/english-details.json');
const {icons:wikiIcons}=require('../../data/cards/source/wiki-note-icons.json');
const assets=require('../index/data-assets.cjs').load();
const wikiIcon=(type,name)=>assets[wikiIcons[type+'|'+name]];
const rarityIcons={Basic:'common',Starter:'common',Common:'common',Rare:'rare',Uncommon:'uncommon'};
function cardIcon(card,variant){
  const suffix=variant||(/^(Strike|Defend)$/.test(card.name)?card.character:'');
  const name=card.name+(suffix?' ('+suffix+')':'');
  return wikiIcon('C2',name)||'assets/cards/icons/rarity-'+(rarityIcons[card.rarity]||'other')+'.webp';
}
const namedCards=new Map(cards.map(card=>[card.name,card]));
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');

const choices=Object.fromEntries([
  ['Be Nice','溫柔以待','Waterfall of Obvious Secrets'],['Shatter','打碎','Reflections snoitcelfeR'],
  ['Take the Egg','拿走蛋','Byrdonis Nest'],['Payment Plan','分期付款','Crystal Sphere'],
  ['Grab Something Off the Belt','從輸送帶上拿取物品','Endless Conveyor'],['Keep the Key','保留鑰匙','The Lantern Key'],
  ['Bird','鳥','Wood Carvings'],['Torus','圓環','Wood Carvings'],['Nab the Map','拿走地圖','The Legends Were True'],
  ['Rip the Leech Off','扯下水蛭','Brain Leech']
].map(([title,nameZh,event])=>[title,{title,nameZh,description:'Event choice in '+event+'.',event}]));
const additionalTips={
  '???':['未知地點','A location marked with a question mark on the map.'],
  'All Star':['全明星','Begin the run with five Colorless cards.'],
  'Cursed Run':['詛咒之旅','A random Curse enters your deck at the start of each Act.'],
  Dampen:['削弱','All your cards are downgraded while the Magi Knight is alive.'],
  'Painful Stabs':['痛苦刺擊','Unblocked attack damage shuffles Wounds into your Discard Pile.']
};
function definition(name){
  if(choices[name])return choices[name];
  const extra=additionalTips[name];
  return extra?{title:name,nameZh:extra[0],description:extra[1]}:keywordTip(forms[name]||name);
}
const categories={
  Relic:{src:'assets/relics/icons/nav-relics.webp',nameZh:'遺物',url:'relics.html'},
  Potion:{src:'assets/potions/icons/nav-potions.webp',nameZh:'藥水',url:'potions.html'}
};

// Keep the existing pictograms for Wiki terms that have no image, e.g. Exhaust.
const symbols={
  Block:['shield'], 'Block Next Turn':['shield','下回合格擋'], Guarded:['shield','防護'],
  'No Block':['no-block','無法格擋'], Frail:['cracked'], 'Hardened Shell':['shell','硬殼'],
  Covered:['shield','掩護'], Buffer:['bubble','緩衝'], Stretch:['stretch','拉伸'],
  Exhaust:['flame'], 'Exhaust Pile':['flame','消耗牌堆'], Retain:['lock'], 'Retain Hand':['lock','保留手牌'],
  Ethereal:['ghost'], Innate:['sun'], Unplayable:['ban'], Replay:['repeat'], Eternal:['infinity'],
  Sly:['mask'], Fatal:['skull'], Forge:['hammer'], Upgrade:['up','升級'], Improvement:['up','改良'],
  Enchant:['spark','附魔'], Transform:['swap'], Summon:['paw'], Osty:['bone','奧斯提'],
  Minion:['paw','手下'], Channel:['orb-in'], Evoke:['orb-out'], 'Orb Slot':['orb','充能球欄位'],
  Sandpit:['hourglass'], 'Extra Turn':['hourglass','額外回合'], Gold:['coin','金幣'],
  Attack:['sword','攻擊牌'], 'Free Attack':['sword','免費攻擊'], 'Free Skill':['spark','免費技能'],
  'Free Power':['bolt','免費能力'], 'Double Damage':['swords','雙倍傷害'], 'Back Attack':['sword','背後攻擊'],
  Gigantification:['swords','巨大化'], Surrounded:['surrounded','被包圍'], 'Hard to Kill':['heart','難以擊殺'],
  'No Draw':['ban','無法抽牌'], 'Draw Cards Next Turn':['cards','下回合抽牌'], Hand:['cards','手牌'],
  'Draw Pile':['cards','抽牌堆'], 'Discard Pile':['cards','棄牌堆'], Deck:['cards','牌組'],
  'Rest Site':['flame','休息處'], Rare:['spark','稀有'], 'Unknown Room':['question','未知房間'],
  'Max HP':['heart','最大生命值'], Powers:['bolt','能力牌'], Curses:['skull','詛咒牌'],
  Stun:['spiral','擊暈'], Asleep:['sleep','沉睡'], Ringing:['bell','耳鳴'], Imbalanced:['spiral','失衡'],
  Galvanic:['bolt','通電'], Galvanized:['bolt','帶電'], Constrict:['spiral','纏繞'],
  Tangled:['chain','糾纏'], 'Chains of Binding':['chain','束縛鎖鏈'], Bound:['chain','束縛'],
  Shoot:['bow','發射'], Arrow:['arrow','箭矢'], Impaled:['arrow','扎穿'], Dislodge:['swap','鬆脫'],
  Aim:['target','瞄準'], Melody:['music','旋律'], 'Ki Melody':['music','嘰旋律'],
  'Wah Melody':['music','哇旋律'], 'Cho Melody':['music','啾旋律'], Tarot:['cards','塔羅牌'],
  Curious:['question','好奇'], Tainted:['drop','汙染'], Tender:['cracked','脆嫩'],
  Slippery:['drop','滑溜'], Hex:['eye','咒縛'], "Monarch's Gaze Strength Down":['eye','君王凝視降力量'],
  'Withering Presence':['skull','凋零氣息'], 'Personal Hive':['hive','蜂巢'], Flutter:['wing','振翅']
};
const art={
  Ironclad:['ironclad','鐵甲戰士'], Silent:['silent','靜默獵手'], Regent:['regent','儲君'],
  Necrobinder:['necrobinder','亡靈契約師'], Defect:['defect','故障機器人'], Fool:['fool','愚者'],
  Energy:['energy-inline'], 'Energy Next Turn':['energy-inline','下回合能量'],
  Star:['star-icon','輝星'], 'Star Next Turn':['star-icon','下回合輝星']
};
const forms={Exhausted:'Exhaust',Forges:'Forge',Channeled:'Channel',Channels:'Channel',
  "Osty's":'Osty',Hands:'Hand',Arrows:'Arrow',Dislodges:'Dislodge',Impale:'Impaled',Melodies:'Melody'};

function details(name){
  if(choices[name])return {src:wikiIcon('E2',choices[name].event)||'assets/cards/icons/event.webp',nameZh:choices[name].nameZh};
  const tip=definition(name);
  const title=tip?.title||name;
  if(categories[title])return categories[title];
  const [file,translation]=art[title]||symbols[title]||[];
  const wiki=tip&&(wikiIcon('KW2',title==='Stun'?'Stunned':title)||wikiIcon('BD2',title));
  const src=wiki||assets[tip?.icon]||(file&&(art[title]?'assets/cards/icons/'+file+'.webp':'assets/cards/icons/note-keywords.svg#'+file));
  if(src)return {src,nameZh:tip?.nameZh||hoverTips[tip?.key]?.title||translation};
}
function imageLink(img,url,name,cardArt=false){
  const page=url.split('.')[0];
  const term=name.trim().replace(/\s+/g,' ');
  const query=new URLSearchParams({page,q:term.includes(' ')?'"'+term+'"':term});
  return '<a class="note-action'+(cardArt?' wiki-card-art':'')+'" href="index.html#'+escape(query)+
    '" target="_blank" rel="noopener noreferrer" aria-label="另開視窗搜尋 '+escape(term)+'">'+img+'</a>';
}
function previewIcon(img,name){
  const category=categories[keywordTip(name)?.title||name];
  return imageLink(img,category?.url||'cards.html',name);
}
const image=src=>'<img class="note-keyword-icon" src="'+escape(src)+'" alt="" width="20" height="20" loading="lazy">';
function icon(name,sourceIcon){
  const src=sourceIcon||details(name)?.src;
  return src?image(src):'';
}
function effectIcon(name,allowCard=false){
  const img=icon(name);
  if(img)return previewIcon(img,name);
  // Gold effect text can refer to another card, e.g. Shiv or Shivs.
  if(allowCard){
    const card=namedCards.get(name)||namedCards.get(name.replace(/s$/,''));
    if(card)return imageLink(image(cardIcon(card)),'cards.html#card-'+card.id,card.name);
  }
  return '';
}
module.exports={details,icon,cardIcon,wikiIcon,definition,effectIcon,imageLink,previewIcon};
