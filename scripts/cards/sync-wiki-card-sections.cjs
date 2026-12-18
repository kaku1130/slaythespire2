process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {setTimeout: pause} = require('node:timers/promises');
const {urls} = require('../../data/cards/wiki-links.json');
const source = 'https://slaythespire.wiki.gg/api.php';
const output = 'data/cards/source/wiki-card-sections.json';
const pending = output+'.pending';
const titleOf = url => decodeURIComponent(new URL(url).pathname.slice('/wiki/'.length)).replaceAll('_',' ');

async function batch(titles) {
  const query = new URLSearchParams({
    action:'query', format:'json', formatversion:'2', redirects:'1', maxlag:'5',
    meta:'siteinfo', siprop:'rightsinfo', prop:'revisions', rvslots:'main', rvprop:'ids|content',
    titles:titles.join('|')
  });
  for (let attempt=0; ; attempt++) {
    try {
      const response = await fetch(source+'?'+query, {headers:{'User-Agent':'STS2-Notes-Sync/1.0 (personal offline reference; Node.js)'},signal:AbortSignal.timeout(30000)});
      if (response.status===429 && attempt<3) {
        const seconds = Number(response.headers.get('retry-after')) || 60*(attempt+1);
        console.log('Wiki rate limit, waiting '+seconds+'s.');
        await pause(seconds*1000);
        continue;
      }
      assert(response.ok, 'Wiki HTTP '+response.status);
      const result = await response.json();
      assert(!result.error, JSON.stringify(result.error));
      assert(!result.continue, 'Unexpected partial batch');
      return result.query;
    } catch (error) {
      if (attempt>=2) throw error;
      await pause(5000*(attempt+1));
    }
  }
}

function sections(text) {
  text = text.replace(/<!--[\s\S]*?-->/g,'');
  const headings = [...text.matchAll(/^(={2,6})\s*([^=\n]+?)\s*\1[ \t]*$/gm)];
  // Skip the two excluded sections together with their subheadings.
  let hidden;
  return headings.map((match,i) => ({
    level:match[1].length, heading:match[2].trim(),
    text:text.slice(match.index+match[0].length,headings[i+1]?.index).trim()
  })).filter(({heading,level})=>{
    if(hidden&&level>hidden)return false;
    hidden=/^(?:Names? in Other Languages|Update History)$/i.test(heading)?level:undefined;
    return !hidden;
  });
}

async function main() {
  const titles = [...new Set(Object.values(urls).map(titleOf))].sort();
  const cache = fs.existsSync(pending) ? pending : process.argv.includes('--missing') && fs.existsSync(output) ? output : null;
  const pages = cache ? JSON.parse(fs.readFileSync(cache,'utf8')).pages : {};
  const remaining = titles.filter(title=>!pages[title]);
  if (cache===output && !remaining.length) return;
  let rights;
  for (let i=0;i<remaining.length;i+=50) {
    const group = remaining.slice(i,i+50);
    const data = await batch(group);
    rights = data.rightsinfo;
    const aliases = new Map([...(data.normalized||[]),...(data.redirects||[])].map(e=>[e.from,e.to]));
    for (const title of group) {
      const target = aliases.get(title)||title;
      const page = data.pages.find(p=>p.title===target);
      assert(page?.revisions?.length,'Missing Wiki article '+title+' → '+target);
      const rev = page.revisions[0];
      pages[title] = {revision:rev.revid,sections:sections(rev.slots.main.content)};
    }
    fs.writeFileSync(pending,JSON.stringify({source,rights,pages},null,2)+'\n');
    console.log(Object.keys(pages).length+'/'+titles.length+' Wiki pages');
    if (i+50<remaining.length) await pause(10000);
  }
  fs.renameSync(pending,output);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
