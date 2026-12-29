(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const {root,mode}=document.body.dataset,search=$('#search'),form=$('.lookup'),hints=$('#hints');
// Classic TV shares the search engine but has its own controls.
if(!mode||!search)return;
search.setAttribute('aria-label','Search titles, years, genres and descriptions');
search.title='Try a movie, year or subject like science fiction, westerns or space';
const key='picture-show.saved.1',posKey='picture-show.position.2.',viewKey='picture-show.view.2';
let memory={},list=new Set(),timer;
function read(k,def){try{return JSON.parse(localStorage.getItem(k))??memory[k]??def}catch{return memory[k]??def}}
function put(k,v){memory[k]=v;try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
function say(s){const el=$('#toast');clearTimeout(timer);el.hidden=false;el.textContent=s;timer=setTimeout(()=>el.hidden=true,2300)}
const name=o=>o.title+(o.year?' ('+o.year+')':'')+(o.clip?' · Clip':'');
const byId=new Map(programs.map(o=>[o.id,o]));
let channel=0,view='rows';
const isGuide=mode==='guide',isList=mode==='saved',rows=$('#rows');
const entries=new Map($$('.entry').map(el=>[el.dataset.key,el])),marks=$$('[data-save]');
function loadList(){
 const raw=read(key,[]);list=new Set(Array.isArray(raw)?raw:[]);
 marks.forEach(update);
}
function update(b){
 const id=b.dataset.save,o=byId.get(id),yes=list.has(id);
 b.classList.toggle('saved',yes);b.setAttribute('aria-pressed',String(yes));
 b.title=(yes?'Remove from my list • ':'Add to my list • ')+name(o);
 b.setAttribute('aria-label',b.title);const s=b.querySelector('span');if(s)s.textContent=yes?'In my list':'My list'
}
for(const b of marks)b.addEventListener('click',()=>{
 const id=b.dataset.save;loadList();
 if(list.has(id))list.delete(id);else list.add(id);
 const ok=put(key,[...list]);update(b);
 if(isList){showRows();($('.entry:not([hidden]) button')||search).focus({preventScroll:true})}
 say(!ok?'Storage is unavailable in this browser.':list.has(id)?'Saved to My list':'Removed from My list')
});
function showRows(){
 if(!rows)return;
 const q=search.value.trim();
 const matches=searchPrograms(q).filter(o=>(!isList||list.has(o.id))&&(!channel||o.channel===channel));
 const count=matches.length;
 const visible=new Set(matches.map(o=>o.id));
 for(const [id,el] of entries)el.hidden=!visible.has(id);
 // Move existing cards only if needed. Keyboard order follows the displayed results.
 let next=rows.firstElementChild;
 for(const item of matches){
  const el=entries.get(item.id);
  if(el!==next)rows.insertBefore(el,next);
  else next=next.nextElementSibling;
 }
 rows.classList.toggle('grid',view==='grid');rows.hidden=!count;
 $$('#guide [data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 $$('.filter').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.number===channel)));
 $('#guideTitle').textContent=isList?'My list':channel?'Channel '+channel:'Guide A–Z';
 $('#total').textContent=count+(count===1?' program':' programs')+(isList?' saved':!channel&&!q?' across 12 channels':'');
 $('#empty').hidden=count>0;
 const emptyList=isList&&!list.size;
 $('#empty h2').textContent=emptyList?'Your list is empty':'No matching titles';
 $('#empty p').textContent=emptyList?'Use the bookmark next to any movie or episode to keep it here.':channel?'Choose All to search every channel, or try another word or year.':'Try a title, year or subject such as science fiction.';
}
function persist(){
 const u=new URL(location.href);u.search='';if(channel)u.searchParams.set('ch',channel);
 if(search.value)u.searchParams.set('q',search.value);
 u.searchParams.set('view',view);
 try{history.replaceState(null,'',u.href)}catch{}
}
function restore(){
 loadList();
 if(rows){const p=new URLSearchParams(location.search),i=Number(p.get('ch'));
 channel=isGuide&&Number.isInteger(i)&&i>=1&&i<=12?i:0;
 view=(p.get('view')||read(viewKey,'rows'))==='grid'?'grid':'rows';
 search.value=p.get('q')||'';showRows()}
}
restore();window.addEventListener('pageshow',restore);
const browse=$('#browse');
if(browse){
 const hero=$('.hero'),heading=$('.hero h1'),desc=$('.hero p'),meta=$('.hero .meta'),save=$('.hero [data-save]');
 const original=heading.innerHTML,opening=desc.textContent;
 const priority=[1,140,165,166,142,141];
 const films=programs.filter(o=>!o.episode&&!o.clip);
 const deck=[...priority.map(n=>films.find(o=>o.art===n)).filter(Boolean),...films.filter(o=>!priority.includes(o.art))];
 const key='picture-show.spotlight',label=browse.querySelector('span');
 let index=Math.max(0,deck.findIndex(o=>o.id===read(key,'')));
 heading.setAttribute('aria-live','polite');
 function display(step){
  index=(index+step+deck.length)%deck.length;
  const film=deck[index],first=film.art===1;
  if(step)put(key,film.id);
  if(first)heading.innerHTML=original;else heading.textContent=film.name||film.title;
  hero.classList.toggle('alternate',!first);
  if(first)hero.style.removeProperty('--hero');
  else hero.style.setProperty('--hero','url("art/'+film.art+'.webp")');
  desc.textContent=first?opening:film.summary;
  const link=meta.querySelector('a');
  link.href='guide.html?ch='+film.channel;
  link.textContent='CHANNEL '+String(film.channel).padStart(2,'0');
  meta.lastChild.textContent=film.year;
  $('.hero .primary').href=film.page;
  save.dataset.save=film.id;update(save);
  label.textContent=(index+1)+' / '+deck.length;
 }
 browse.firstElementChild.onclick=()=>display(-1);
 browse.lastElementChild.onclick=()=>display(1);
 display(0);browse.hidden=false;
}
window.addEventListener('storage',()=>{loadList();showRows()});
$$('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;put(viewKey,view);showRows();persist()});
$$('[data-number]').forEach(b=>b.onclick=()=>{channel=+b.dataset.number;showRows();persist()});
function hide(){hints.hidden=true}
function matchHints(){
 if(rows){showRows();persist();return}
 const q=search.value.trim();if(!q){hide();return}
 const matches=searchPrograms(q);
 hints.replaceChildren();hints.hidden=false;
 for(const o of matches.slice(0,5)){
  const a=document.createElement('a'),img=document.createElement('img');
  a.href=root+o.page;img.src=root+'art/'+o.art+'.webp';img.alt='';
  a.append(img,name(o));hints.append(a)
 }
 if(matches.length){
  const a=document.createElement('a');a.href=root+'guide.html?q='+encodeURIComponent(search.value);a.className='resultall';
  a.textContent='See '+matches.length+(matches.length===1?' result':' results')+' in the guide';hints.append(a)
 }else{const p=document.createElement('p');p.textContent='No match. Try a different word or year.';hints.append(p)}
}
search.addEventListener('input',matchHints);
search.addEventListener('focus',()=>{if(!rows)matchHints()});
form.addEventListener('submit',e=>{if(rows){e.preventDefault();showRows();persist()}});
document.addEventListener('pointerdown',e=>{if(!form.contains(e.target))hide()});
form.addEventListener('focusout',e=>{if(!form.contains(e.relatedTarget))hide()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
if(mode!=='details')return;
const detail=$('#details'),id=detail.dataset.item,o=byId.get(id),cinema=$('#cinema'),movie=$('#movie'),go=$('#start'),msg=$('#loading'),retry=$('#retry');
const version=$('#version'),primaryStream=movie.dataset.stream,source=$('[data-source]')?.href;
let timekey=posKey+id;
function selectVersion(){
 const url=version?.value;
 movie.dataset.stream=url||primaryStream;
 timekey=posKey+id+(url?'.abc':'');
 for(const a of $$('[data-source]'))a.href=url?'https://archive.org/details/the-abc-sunday-night-at-the-movies':source;
 for(const a of $$('[data-classic]')){
  a.hidden=!!url;
  if(a.previousElementSibling?.tagName==='SPAN')a.previousElementSibling.hidden=!!url;
 }
 setButton()
}
const back=$('#backguide');
try{
 const r=new URL(document.referrer);
 if(r.origin===location.origin&&/(guide|my-list)(\.html)?$/.test(r.pathname)){back.href=r.href;back.textContent=r.pathname.includes('my-list')?'My list':'Guide A–Z'}
}catch{}
$('#share').onclick=async()=>{
 const u=new URL(location.href);u.search='';u.hash='';u.pathname=u.pathname.replace(/index\.html$/,'');
 try{await navigator.clipboard.writeText(u.href);say('Page link copied')}
 catch{const box=$('#manual');box.hidden=false;const input=box.querySelector('input');input.value=u.href;input.select()}
};
let resume=0,playing=false,tick=0,slow,desired=0;
const format=sec=>{const s=Math.floor(sec);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].slice(s<3600?1:0).map((x,i)=>i?String(x).padStart(2,'0'):x).join(':')};
function setButton(){
 // Read an existing cabinet position for this movie until Picture Show saves its own.
 const old=read('cline-tv-movies-12-v1',{})?.channels?.[o.channel];
 const t=Number(read(timekey,!version?.value&&old?.id===id?old.time:0));resume=Number.isFinite(t)&&t>=8?t:0;
 go.querySelector('span').textContent=resume?'Resume '+format(resume):'Play '+(o.clip?'clip':o.episode?'episode':'movie');
 updateLinks(resume)
}
function updateLinks(t){$$('[data-classic]').forEach(a=>{a.href=a.href.replace(/&t=\d+$/,'&t='+Math.floor(t))})}
function save(){
 if(!playing||!movie.readyState||!Number.isFinite(movie.currentTime)||movie.seeking)return;
 const at=movie.ended||movie.duration-movie.currentTime<5?0:movie.currentTime;
 put(timekey,Math.floor(at));updateLinks(at)
}
function state(text,err=false){msg.textContent=text;msg.hidden=!text;retry.hidden=!err}
function fail(){clearTimeout(slow);if(playing)state('The Archive stream could not start here. Retry or open the Archive source.',true)}
function start(t=0){
 playing=true;desired=t;detail.hidden=true;cinema.hidden=false;clearTimeout(slow);
 state('Connecting to Internet Archive…');
 movie.src=movie.dataset.stream;movie.load();
 slow=setTimeout(()=>{if(playing&&movie.readyState<2)state('Still waiting for the Archive stream. You can retry or open the source below.',true)},18000);
 cinema.scrollIntoView({block:'start'});movie.focus({preventScroll:true});
 movie.play().catch(err=>{if(!playing||err.name==='AbortError')return;
 if(err.name==='NotAllowedError')state('Press play on the video to begin.');else fail()});
}
movie.addEventListener('loadedmetadata',()=>{
 if(!playing)return;
 if(desired>0&&desired<movie.duration-3){try{movie.currentTime=desired}catch{state('The saved position was unavailable. Starting from the beginning.')}}
 desired=0
});
movie.addEventListener('playing',()=>{clearTimeout(slow);state('')});
movie.addEventListener('error',fail);
movie.addEventListener('timeupdate',()=>{if(Date.now()-tick>3500){save();tick=Date.now()}});
movie.addEventListener('pause',save);movie.addEventListener('ended',()=>{put(timekey,0);state('Finished. Choose another program below or start over.')});
window.addEventListener('pagehide',()=>{save();movie.pause()});
if(version)version.onchange=selectVersion;
window.addEventListener('pageshow',selectVersion);selectVersion();
for(const a of $$('[data-classic]'))a.addEventListener('click',()=>{
 if(playing){movie.pause();save()}
});
go.onclick=()=>start(resume);
retry.onclick=()=>{save();setButton();start(resume)};
$('#restart').onclick=()=>{put(timekey,0);desired=0;
 if(!movie.readyState||movie.error){start(0);return}
 movie.currentTime=0;movie.play().catch(fail)
};
$('#return').onclick=()=>{
 save();playing=false;clearTimeout(slow);movie.pause();movie.removeAttribute('src');movie.load();
 cinema.hidden=true;detail.hidden=false;setButton();window.scrollTo(0,0);go.focus({preventScroll:true})
};
})();
