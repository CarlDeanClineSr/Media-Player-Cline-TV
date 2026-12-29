const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const entries=require('./source.cjs');
process.chdir(path.resolve(__dirname,'..'));
const read=p=>fs.readFileSync(p,'utf8');
const files=['index.html','guide.html','my-list.html',...['movies','episodes','clips'].filter(d=>fs.existsSync(d)).flatMap(d=>fs.readdirSync(d).map(folder=>d+'/'+folder+'/index.html'))];
const origin='https://'+read('CNAME').trim();
assert(fs.existsSync('classic.html'));
assert(read('robots.txt').includes(origin+'/sitemap.xml'));
const poster=new Set(),ids=new Set(),summaries=new Set(),titles=new Set(),map=read('sitemap.xml'),guide=read('guide.html');
assert.equal(files.length,entries.length+3);
let links=0;
for(const p of files){
 const html=read(p);
 assert(!html.includes('<audio'));
 assert(html.includes(p==='my-list.html'?'name="robots" content="noindex, nofollow"':'name="robots" content="index, follow, max-image-preview:large"'));
 assert(!html.includes('chatgpt.site')&&!html.includes('Private preview'));
 assert(!html.includes('undefined'));
 const title=html.match(/<title>(.*?)<\/title>/)[1];
 assert(!titles.has(title),title);titles.add(title);
 const canonical=html.match(/<link rel="canonical" href="([^"]+)"/)[1];
 if(p!=='my-list.html')assert(map.includes('<loc>'+canonical+'</loc>'),p);
 for(const [,href] of html.matchAll(/\s(?:href|src|action)="([^"]*)"/g)){
  if(href.startsWith('https://')||href.startsWith('#'))continue;
  const target=href.split(/[?#]/)[0];
  const file=path.join(path.dirname(p),target,target.endsWith('/')?'index.html':'');
  assert(fs.existsSync(file),file);links++
 }
 if(!p.includes('/'))continue;
 const data=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
 const id=html.match(/data-item="([^"]+)"/)[1];
 assert(!ids.has(id));ids.add(id);
 const entry=entries.find(o=>o.id===id);
 assert(entry);
 assert(html.includes(origin+'/classic.html#ch='+entry.channel+'&amp;program='+id+'&amp;t=0'));
 assert(html.includes('data-stream="'+entry.stream.replaceAll('&','&amp;')+'"'));
 assert(html.includes('preload="none"'));
 assert(guide.includes('href="'+p.slice(0,-10)+'"'));
 assert.equal(data.url,canonical);assert.equal(canonical,origin+'/'+p.slice(0,-10));
 assert(fs.existsSync('.'+new URL(data.image).pathname));
 const og=html.match(/<meta property="og:image" content="([^"]+)"/)[1];
 assert.equal(data.image,og);
 assert.equal(data['@type'],entry.clip?'Clip':entry.episode?'TVEpisode':'Movie');
 if(entry.clip) assert(html.includes('Play clip') && html.includes('Railroad crossing clip'));
 if(entry.series==='Kolchak') assert(html.includes('guide.html?q=Kolchak') && html.includes('See all 22'));
 if(!entry.episode||entry.series==='Kolchak'){
  assert.equal(data.description,entry.summary);
  assert(entry.summary.split(/\s+/).length>=22);
  assert(!poster.has(data.image));
  assert(!summaries.has(data.description));poster.add(data.image);summaries.add(data.description);
 }
}
assert.equal(ids.size,entries.length);assert.equal(poster.size,entries.filter(e=>!e.episode||e.series==='Kolchak').length);
console.log(JSON.stringify({pages:files.length,posters:poster.size,uniqueDescriptions:summaries.size,programs:ids.size,links},null,2))
