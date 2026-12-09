process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const {payload,jsonAt}=require('./site-card-source.cjs');
function parseStats(html){
 const records=new Map();
 for(const line of payload(html).split('\n')){
  const match=line.match(/^([0-9a-f]+):([\[{])/);
  if(match)try{records.set(match[1],jsonAt(line,match[1].length+1));}catch{}
 }
 const result={picked:[null,null,null],bought:[null,null,null],upgraded:[null,null,null]},seen=new Set();
 function walk(node,visit){if(!node||typeof node!=='object')return;visit(node);for(const value of Object.values(node))walk(value,visit);}
 for(const value of records.values()){
  if(!Array.isArray(value)||value[1]!=='section')continue;
  const rows=[];walk(value,node=>{if(!Array.isArray(node)&&/^In Act [123]$/.test(node.label)&&!node.skeleton)rows.push(node);});
  if(!rows.length||rows.every(row=>row.dataState===undefined)||rows.some(row=>/Multiplayer/i.test(row.lowDataMessage||'')))continue;
  let text=JSON.stringify(value);
  const reference=value[3]?.children?.[0]?.[3]?.children;
  if(typeof reference==='string'&&reference.startsWith('$'))text+=JSON.stringify(records.get(reference.slice(1).split(':')[0])||'');
  const key=text.includes('Picked')||text.includes('Card Reward')?'picked':text.includes('Bought')||text.includes('Shop')?'bought':text.includes('Upgraded')||text.includes('Smith')?'upgraded':null;
  if(!key||seen.has(key))continue;seen.add(key);
  for(const row of rows.slice(0,3)){
   const match=JSON.stringify(row).match(/"children":"(Picked|Bought|Upgraded)"\}\],\["\$","strong",null,\{"children":\[(\d+),"%"\]/);
   if(match){const value=Number(match[2]);assert(value>=0&&value<=100);result[key][Number(row.label.slice(-1))-1]=value;}
  }
 }
 return result;
}
async function sync(){
 const cards=require('../../data/cards/english-details.json').cards;
 const images=require('../../data/cards/downloaded-card-images.json').cards;
 const cardUrl=require('./card-source-link.cjs'),results={},errors=[];let index=0,done=0;
 async function worker(){while(index<cards.length){const card=cards[index++],url=images[card.id]?.source||cardUrl(card);let success=false;
  for(let attempt=0;attempt<3&&!success;attempt++)try{
   const response=await fetch(url,{signal:AbortSignal.timeout(45000)});
   if(response.status===404){results[card.id]={url,...{picked:[null,null,null],bought:[null,null,null],upgraded:[null,null,null]},unavailable:true};success=true;break;}
   assert(response.ok,'HTTP '+response.status);
   results[card.id]={url,...parseStats(await response.text())};success=true;
  }catch(error){if(attempt===2)errors.push(card.id+': '+error.message);}
  done++;if(done%40===0)console.log('Fetched '+done+'/'+cards.length);
 }}
 await Promise.all(Array.from({length:6},worker));
 assert(!errors.length,errors.join('\n'));
 const ordered=Object.fromEntries(Object.entries(results).sort(([a],[b])=>a.localeCompare(b)));
 const output={source:'https://sts2.untapped.gg/en/cards',checkedAt:new Date().toISOString(),mode:'Singleplayer',acts:[1,2,3],cards:ordered};
 fs.writeFileSync('data/cards/choice-stats.json',JSON.stringify(output,null,2)+'\n');
 const available=Object.values(ordered).filter(card=>['picked','bought','upgraded'].some(key=>card[key].some(value=>value!==null))).length;
 console.log(JSON.stringify({cards:cards.length,withStats:available,bigBang:ordered.BIG_BANG},null,2));
}
module.exports={parseStats};
if(require.main===module)sync().catch(error=>{console.error(error);process.exitCode=1});