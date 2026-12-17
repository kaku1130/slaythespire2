process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),assert=require('node:assert/strict');
const {parseStats}=require('./sync-card-choice-stats.cjs');
const {palette}=require('../relics/sync-untapped-descriptions.cjs');
const decode=s=>s.replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&(amp|lt|gt|quot|apos|nbsp);/g,(_,n)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}[n]));
function parts(html){
 const result=[],stack=[];
 for(const token of html.match(/<[^>]+>|[^<]+/g)||[]){
  if(/^<\//.test(token)){const tag=token.match(/^<\/([^ >]+)/)[1];if(['p','div','dd','dt'].includes(tag))result.push({text:'\n'});stack.pop();continue;}
  if(/^<br\b/.test(token)){result.push({text:'\n'});continue;}
  if(/^<img\b/.test(token)){const alt=decode(token.match(/alt="([^"]*)"/)?.[1]||'');if(/energy|star/i.test(alt))result.push({resource:/star/i.test(alt)?'star':'energy'});else if(alt)result.push({text:alt});continue;}
  if(token.startsWith('<')){
   const cls=token.match(/class="([^"]*)"/)?.[1]||'',kind=cls.match(/_(aqua|cream|gold|red|green|blue|darkblue|orange|pink|purple|keyword|tokenLink|enchantmentLink)(?:\s|$)/)?.[1];
   stack.push({color:palette[kind]||(['keyword','tokenLink'].includes(kind)?palette.gold:kind==='enchantmentLink'?palette.purple:stack.at(-1)?.color),version:/_upgradedTag/.test(cls)});continue;
  }
  result.push({text:decode(token),...(stack.at(-1)||{})});
 }
 return result.filter(p=>p.resource||p.text);
}
function section(html,suffix){return html.match(new RegExp('<div\\b[^>]*class="[^" ]*_'+suffix+'"[^>]*>([\\s\\S]*?)<\\/div>'))?.[1];}
const plain=items=>items.map(p=>p.resource?'<'+(p.resource==='energy'?'e':'s')+'/>':p.text).join('').trim();
function parse(html,entry){
 const base=section(html,'description');assert(base,entry.id+' missing description');
 const upgraded=section(html,'upgradeDetails');
 const metadata=Object.fromEntries([...html.matchAll(/<dt>([^<]+)<\/dt><dd>([\s\S]*?)<\/dd>/g)].slice(0,8).map(m=>[decode(m[1]),decode(m[2].replace(/<[^>]+>/g,''))]));
 const aside=html.match(/<aside\b[^>]*class="[^" ]*_section [^"]*_(added|modified)"[^>]*>([\s\S]*?)<\/aside>/);
 const beta=aside?{kind:aside[1],label:aside[1]==='added'?'New in beta':'Beta changes',parts:parts(aside[2].replace(/^<span\b[^>]*>[\s\S]*?<\/span>/,''))}:null;
 return {...entry,url:'https://sts2.untapped.gg'+entry.href,effectParts:{base:parts(base),upgraded:upgraded?parts(upgraded):null},effect:{base:plain(parts(base)),upgraded:upgraded?plain(parts(upgraded)):null},metadata,beta,stats:parseStats(html)};
}
async function main(){
 const localized=process.argv.includes('--zh');
 const entries=require('../../data/cards/source/untapped-search-en.json').filter(x=>x.kind==='card').map(c=>localized?{...c,href:c.href.replace('/en/','/zh/')}:c);
 const file=localized?'data/cards/source/untapped-details-zh.json':'data/cards/source/untapped-catalog-latest.json';
 const prior=process.argv.includes('--resume')&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')).cards:[];
 const results=new Map(prior.map(c=>[c.id,c]));let cursor=0,done=0;const errors=[];
 const save=()=>fs.writeFileSync(file,JSON.stringify({source:'https://sts2.untapped.gg/en/cards',checkedAt:new Date().toISOString(),cards:entries.map(c=>results.get(c.id)).filter(Boolean)},null,2)+'\n');
 await Promise.all(Array.from({length:8},async()=>{while(cursor<entries.length){const entry=entries[cursor++];if(!results.has(entry.id))for(let attempt=0;attempt<3;attempt++)try{
  const r=await fetch('https://sts2.untapped.gg'+entry.href,{signal:AbortSignal.timeout(45000)});assert(r.ok,entry.id+' HTTP '+r.status);results.set(entry.id,parse(await r.text(),entry));break;
 }catch(error){if(attempt===2)errors.push(error.message);}
 done++;if(done%50===0){save();console.log('Fetched '+done+'/'+entries.length);}
 }}));save();assert(!errors.length,errors.join('\n'));console.log('Complete '+results.size+' cards; '+[...results.values()].filter(c=>c.beta).length+' beta labels');
}
module.exports={parse,parts};
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1});
