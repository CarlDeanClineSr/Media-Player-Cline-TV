const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const C=require('./source.cjs');
const root=path.resolve(__dirname,'..');
const origin='https://'+fs.readFileSync(path.join(root,'CNAME'),'utf8').trim();
const live=origin+'/classic.html';
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const out=(key,body)=>{const file=path.join(root,key);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,body)};
const compare=new Intl.Collator('en',{numeric:true,sensitivity:'base',ignorePunctuation:true});
const safe=str=>String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const json=data=>JSON.stringify(data).replaceAll('<','\\u003c');
const slug=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const pad=x=>String(x).padStart(2,'0');
const art=o=>`art/${o.art}.webp`;
const title=o=>o.title+(o.year?' ('+o.year+')':'');
const url=p=>origin+'/'+p.replace(/index\.html$/,'');
const classic=o=>`${live}#ch=${o.channel}&program=${o.id}&t=0`;
const short=o=>o.series==='Kolchak'?`Kolchak · ${o.edition||o.season+'x'+o.num} · ${o.year}`:o.episode?`${o.series} · ${o.season}x${o.num}`:`${o.year}${o.edition?' · '+o.edition:''}`;
const order=[...C].sort((a,b)=>compare.compare(a.sortTitle||title(a),b.sortTitle||title(b)));
const pics=new Set(),pages=new Set();
const guideFilms=order.filter(o=>!o.episode&&!o.clip);
const clips=order.filter(o=>o.clip);
const totalText=clips.length===0 ? `${guideFilms.length} movies and ${C.length-guideFilms.length} TV episodes` : `${guideFilms.length} movies, ${C.length-guideFilms.length-clips.length} TV episodes and ${clips.length} ${clips.length===1?'clip':'clips'}`;
for(const o of C){
 o.page=(o.clip?'clips/':o.episode?'episodes/':'movies/')+slug(o.title+(o.year?' '+o.year:''))+'/';
 assert(!pages.has(o.page));pages.add(o.page);
 if(!o.episode||o.series==='Kolchak'){assert(!pics.has(art(o)));pics.add(art(o))}
 assert(/^https:\/\/(?:[a-z0-9.-]+\.)?archive\.org\//.test(o.stream));
}
assert.equal(pages.size,C.length);
const icons={watch:'<path d="M6 3.7q0-1.8 1.5-1L21 11q1.5 1 0 2L7.5 21.4Q6 22.2 6 20.5Z"/>',bookmark:'<path d="M5 4q0-2 2-2h10q2 0 2 2v18l-7-5-7 5Z"/>',search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',tv:'<rect x="2" y="6" width="20" height="15" rx="3"/><path d="m8 2 4 4 4-4m0 4v15m3-10v.3m0 4v.3"/>',share:'<path d="M9 15l6-6m-5-3 2-2a5.65 5.65 0 0 1 8 8l-3 3m-3 3-2 2a5.65 5.65 0 0 1-8-8l3-3"/>',grid:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',rows:'<path d="M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11"/>'};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24">${icons[k]}</svg>`;
const brand=read('brand.svg').trim();
function layout(page,label,summary,body,cover,ogtype='website',schema=null){
 const a=page.split('/').length===3?'../../':'';
 const full=url(page),canonical=page==='my-list.html'?origin+'/my-list.html':full;
 const current=page==='index.html'?'home':page==='guide.html'?'guide':page==='my-list.html'?'saved':'details';
 const active=n=>current===n?' aria-current="page"':'';
 const image=origin+'/'+cover;
 const t=safe(label),d=safe(summary);
 out(page,`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="same-origin">
${current==='home'?`<script>
function routeClassicLink(){
  const p=new URLSearchParams(location.hash.slice(1));
  if(p.has('ch')||p.has('program'))location.replace('classic.html'+location.search+location.hash);
}
window.addEventListener('hashchange',routeClassicLink);
routeClassicLink();
</script>`:''}
<title>${t}</title><meta name="description" content="${d}">
<meta name="robots" content="${current!=='saved'?'index, follow, max-image-preview:large':'noindex, nofollow'}">
<link rel="canonical" href="${safe(canonical)}">
<meta property="og:type" content="${ogtype}"><meta property="og:site_name" content="Picture Show"><meta property="og:url" content="${safe(full)}">
<meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:image" content="${image}"><meta property="og:image:alt" content="Original illustration for ${t}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${t}"><meta name="twitter:description" content="${d}"><meta name="twitter:image" content="${image}">
${schema?`<script type="application/ld+json">${json(schema)}</script>`:''}
<link rel="icon" href="${a}reel.svg" type="image/svg+xml"><link rel="stylesheet" href="${a}style.css">
<script src="${a}catalog.js" defer></script><script src="${a}picture.js" defer></script>
</head><body data-root="${a}" data-mode="${current}">
<a class="skip" href="#main">Skip to content</a>
<header><a class="brand" href="${a}./" aria-label="Picture Show home">${brand}Picture Show</a>
<nav aria-label="Guide views"><a class="navlink" href="${a}./"${active('home')}>Spotlight</a><a class="navlink" href="${a}guide.html"${active('guide')}>Guide A–Z</a><a class="navlink" href="${a}my-list.html"${active('saved')}>${icon('bookmark')}My list</a></nav>
<form role="search" class="lookup" action="${a}${current==='saved'?'my-list':'guide'}.html"><button type="submit" aria-label="Search">${icon('search')}</button><input type="search" autocomplete="off" name="q" aria-label="Search titles, years and descriptions" placeholder="Search" id="search"><div id="hints" hidden></div></form></header>
<main id="main">${body}</main>
<footer><span>Picture Show &nbsp;·&nbsp; ${totalText}</span><a href="${live}" rel="noopener noreferrer" target="_blank">Open classic TV</a></footer>
<div id="toast" role="status" hidden></div></body></html>`);
}
function save(o,mini=false){return `<button class="${mini?'mark':'action'}" type="button" data-save="${o.id}" aria-pressed="false" aria-label="Save ${safe(title(o))}">${icon('bookmark')}${mini?'':'<span>My list</span>'}</button>`}
function photo(o,a='',lazy=true){return `<img class="cover" width="240" height="305" ${lazy?'loading="lazy"':''} src="${a}${art(o)}" alt="">`}
function card(o,a='',ch=false){return `<a class="card" href="${a}${o.page}">${photo(o,a)}<span class="name">${safe(o.name||o.title)}</span><span class="sub">${safe(short(o))}${ch?' · CH '+pad(o.channel):''}</span></a>`}
const first=C.find(o=>o.art===1);
const scene=C.filter(o=>o.channel===1&&[2,3,4,5,6,7,8,9,11,12,13,14].includes(o.art));
const home=`<section id="home"><div class="hero"><div class="intro"><div class="meta"><a href="guide.html?ch=1">CHANNEL 01</a><span class="dot"></span>1977</div>
<h1>Close Encounters <br>of the Third Kind</h1>
<p>A power outage, lights in the sky and a mountain that an Indiana lineman can’t get out of his head.</p>
<div class="buttons"><a class="action primary" href="${first.page}">View movie</a>${save(first)}</div>
<div id="browse" hidden><button aria-label="Previous movie">←</button><span></span><button aria-label="Next movie">→</button></div></div></div>
<div class="wrap"><div class="titlebar"><h2>Channel 1 highlights</h2><a class="textbtn" href="guide.html?ch=1">See all ${C.filter(o=>o.channel===1).length}</a></div>
<div class="grid">${scene.map(o=>card(o)).join('')}</div>
<a class="bottom" href="guide.html">Browse all 12 channels</a></div></section>`;
layout('index.html','Picture Show | Free Old Movies & Classic TV Shows','Watch old movies and classic TV shows for free. Explore 12 channels of science fiction, westerns and more. Search by title, year or story and save your favorites.',home,'art/wyoming.webp');
const guideStructured={'@context':'https://schema.org','@type':'ItemList',name:'Picture Show movie guide',numberOfItems:guideFilms.length,itemListElement:guideFilms.map((o,k)=>({'@type':'ListItem',position:k+1,url:url(o.page)}))};
function listing(o){return `<article class="entry" data-key="${o.id}"><a class="rowlink" href="${o.page}">${photo(o)}<span class="rowname"><strong>${safe(o.name||o.title)}</strong><span class="sub">${safe(short(o))}</span></span><span class="channel">CH ${pad(o.channel)}</span></a>${save(o,true)}</article>`}
function directory(list){
 const title=list?'My list':'Guide A–Z';
 const input=list?'Saved in this browser.':C.length+' programs';
 const main=`<section id="guide" class="wrap"><div class="countline"><div><h1 id="guideTitle">${title}</h1><div class="sub" id="total" role="status">${input}</div></div>
 <div class="switch"><button data-view="rows" aria-pressed="true" aria-label="List view" title="List view">${icon('rows')}</button><button data-view="grid" aria-pressed="false" aria-label="Poster view" title="Poster view">${icon('grid')}</button></div></div>
 ${list?'':`<div class="filters" id="filters" aria-label="Filter by channel">${Array.from({length:13},(_,k)=>`<button class="filter" aria-label="${k?'Channel '+k:'All channels'}" aria-pressed="${k===0}" data-number="${k}">${k||'All'}</button>`).join('')}</div>`}
 <div id="rows" class="entries" ${list?'hidden':''}>${order.map(o=>listing(o)).join('\n')}</div>
 <div id="empty" hidden><h2>No matches</h2><p>Try another search.</p><a class="action" href="guide.html">Browse the guide</a></div>
 <noscript>${list?'Enable JavaScript to use your watchlist.':'The full alphabetical guide is available below. Enable JavaScript for filters and search.'}</noscript></section>`;
 layout(list?'my-list.html':'guide.html',title+' | Picture Show',list?'See the movies and episodes saved in this browser.':`An alphabetical list of ${totalText} on 12 numbered channels. Search names, years or details from the story.`,main,'art/wyoming.webp','website',list?null:guideStructured)
}
directory(false);directory(true);
const special={15:'The guide uses the 1972 premiere year. The Archive record lists 1974.',37:'The source file omits the year. This listing assumes the 2019 film.',53:'The guide uses the 1972 release year. The Archive record lists 1976.',56:'The source file omits the year. This listing assumes the 2014 tornado film.',111:'Listed here under 1968, the year of the early screenings. The general release was in 1969.',122:'This recording also includes part of another film after the feature.'};
const broadcasts=require("./broadcasts.json");
const mature=new Set([168,169,176,178,181,10,12,13,74,85,126,134]);
function details(o){
 const a='../../',img=art(o);
 const ch=C.filter(x=>x.channel===o.channel);
 const index=ch.indexOf(o);
 const extra=broadcasts[o.art];
 if(extra)assert(extra.url.startsWith('https://archive.org/download/the-abc-sunday-night-at-the-movies/')&&extra.url.endsWith('.mp4'));
 const collection=o.series==='Kolchak';
 const other=ch.filter(x=>collection ? x.series===o.series : x.episode===o.episode && !x.clip);
 const shelf=collection?other:ch;
 const shelfLink=collection?'guide.html?q=Kolchak':'guide.html?ch='+o.channel;
 const ix=other.indexOf(o);
 const related=(ix<0?other:[...other.slice(ix+1),...other.slice(0,ix)]).slice(0,6);
 const neighbor=(k,label)=>{let n=ch[(index+k+ch.length)%ch.length];return `<a href="${a}${n.page}"><small>${label}</small><span>${safe(n.name||n.title)}</span></a>`};
 const display=o.name||o.title;
 const annotation=mature.has(o.art)?'Content note · This film may include nudity or mature material.':special[o.art];
 const info=short(o);
 const description=o.episode&&!collection?`${o.series}, season ${Number(o.season)}, episode ${Number(o.num)}. Find ${o.name} on Channel ${o.channel} or browse the full episode guide.`:o.summary;
 const body=`<section class="cinema" id="cinema" hidden>
 <div class="cinemabar"><strong>${safe(display)}</strong><button id="return" class="textbtn">Back to details</button></div>
 <video controls playsinline preload="none" data-stream="${safe(o.stream)}" aria-label="${safe(title(o))}" id="movie"></video>
 <div id="loading" role="status" hidden></div>
 <div class="cinemabar utility"><button id="retry" hidden>Retry</button><button id="restart">Start over</button><a href="${a}guide.html?ch=${o.channel}">Channel ${o.channel} guide</a><a data-source href="${safe(o.source)}" target="_blank" rel="noopener noreferrer">Archive source</a><a data-classic href="${safe(classic(o))}" target="_blank" rel="noopener noreferrer">Classic TV</a></div></section>
 <section class="feature" data-item="${o.id}" id="details" style="--scene:url('${a}${img}')">
 <div class="wrap"><div class="crumb"><a href="${a}guide.html" id="backguide">Guide A–Z</a><span aria-hidden="true">/</span><a href="${a}guide.html?ch=${o.channel}">Channel ${o.channel}</a></div>
 <div class="featurebox"><img class="featurepic" src="${a}${img}" width="310" height="395" alt="${safe('Illustration for '+title(o))}">
 <div class="copy"><div class="meta"><a href="${a}guide.html?ch=${o.channel}">CH ${pad(o.channel)}</a><span class="dot"></span><span>${safe(info)}</span></div><h1>${safe(display)}</h1>
 ${o.episode&&!collection?'':`<p>${safe(description)}</p>`}${annotation?`<div class="annotation">${safe(annotation)}</div>`:''}
 ${extra?`<label class="version">Version <select id="version"><option value="">${safe(o.edition||'Main version')}</option><option value="${safe(extra.url)}">ABC · ${safe(extra.date)}</option></select></label>`:''}
 <div class="buttons"><button class="action primary" id="start">${icon('watch')}<span>Play ${o.clip?'clip':o.episode?'episode':'movie'}</span></button>${save(o)}<button class="action share" id="share" aria-label="Copy page link" title="Copy page link">${icon('share')}</button></div>
 <div id="manual" hidden><label>Page address <input readonly /></label></div>
 <div class="tvlinks"><a data-classic href="${safe(classic(o))}" target="_blank" rel="noopener noreferrer">${icon('tv')}Classic TV</a><span>·</span><a rel="noopener noreferrer" target="_blank" data-source href="${safe(o.source)}">Internet Archive source</a></div>
 <noscript>Use Classic TV to watch. The in-page player requires JavaScript.</noscript>
 </div></div></div></section>
 <div class="wrap"><nav class="neighbors" aria-label="Programs on Channel ${o.channel}">${neighbor(-1,'Previous on CH '+pad(o.channel))}${neighbor(1,'Next on CH '+pad(o.channel))}</nav>
 <div class="titlebar"><h2>${collection?"More Kolchak":"More on Channel "+o.channel}</h2><a class="textbtn" href="${a}${shelfLink}">See all ${shelf.length}</a></div><div class="grid">${related.map(n=>card(n,a)).join('')}</div></div>`;
 const data={'@context':'https://schema.org','@type':o.clip?'Clip':o.episode?'TVEpisode':'Movie',name:display,description,image:origin+'/'+img,url:url(o.page),...(o.episode?{episodeNumber:+o.num,partOfSeries:{'@type':'TVSeries',name:collection?'Kolchak: The Night Stalker':o.series},...(o.year?{datePublished:o.year}:{})}:o.clip?{isPartOf:{'@type':'Movie',name:display,datePublished:o.year}}:{datePublished:o.year})};
 layout(o.page+'index.html',title(o)+' | Picture Show',description,body,img,o.clip?'video.other':o.episode?'video.episode':'video.movie',data);
}
for(const o of C)details(o);
out('style.css',read('base.css')+read('extra.css'));
const topics=require('./topics.json');
for (const item of C) {
 if (!item.episode||item.series==='Kolchak') assert(topics[item.id]?.trim(), 'Add search terms to topics.json for '+item.title+' ('+item.id+')');
}
// Bundle search with the existing client so cached catalog files still work.
out('picture.js', read('search.js')+
 '\nconst searchPrograms = typeof programs==="undefined" ? null : createProgramSearch(programs,'+json(topics)+');\n'+read('interact.js'));
out('catalog.js','const programs='+json(order.map(({id,art,title,summary,year,edition,channel,page,episode,clip,series,season,num,name})=>({id,art,title,summary,year,edition,channel,page,episode,clip,...(series==='Kolchak'?{series,season,num,name}:{})})))+';');
out('reel.svg',brand.replace('<svg ',`<svg xmlns="http://www.w3.org/2000/svg" fill="#ffc35a" `));
out('robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
out('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+['index.html','guide.html',...pages].map(p=>`<url><loc>${safe(url(p))}</loc></url>`).join('\n')+'\n</urlset>');
console.log('Built',pages.size,'programs and 3 directory pages. Unique individual pictures:',pics.size);
