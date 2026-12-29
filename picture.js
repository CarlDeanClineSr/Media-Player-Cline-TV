// One local index for Spotlight, Guide A–Z, My list and the cabinet's guide.
// Return catalog objects in relevance order. Ties keep the original A–Z order.
function createProgramSearch(catalog, topics) {
  'use strict';
  const clean = text => String(text).normalize('NFKD').replace(/[\u0300-\u036f’']/g,'')
    .toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim()
    .replace(/\br i n g\b/g,'ring').replace(/\be t\b/g,'et').replace(/\bb c\b/g,'bc').replace(/\bu f o\b/g,'ufo')
    .replace(/\bversus\b/g,'vs').replace(/\bcolourized\b/g,'colorized');
  const compact = text => text.replaceAll(' ','');
  const aliases = new Map(Object.entries({
    syfy:'scifi', sf:'scifi', sci:'scifi', scyfi:'scifi', sciencefiction:'scifi',
    westerns:'western', cowboys:'cowboy', wildwest:'western',
    monsters:'monster', creatures:'monster', creature:'monster', kaijus:'kaiju',
    extraterrestrial:'alien', extraterrestrials:'alien', outerspace:'space',
    comedies:'comedy', funny:'comedy', scary:'horror', thrillers:'thriller',
    cartoon:'animation', cartoons:'animation', animated:'animation', kids:'family',
    children:'family', romantic:'romance', historical:'history', superheroes:'superhero',
    xmas:'christmas', spies:'spy', sports:'sport', wwone:'ww1', colourised:'colorized',
    colorised:'colorized', startrek:'star trek', startreck:'star trek', startrack:'star trek',
    starwars:'star wars', spiderman:'spider man', ironman:'iron man', kingkong:'king kong',
    kolchac:'kolchak', kolchack:'kolchak', kolshak:'kolchak', treck:'trek', gojira:'godzilla', wolfman:'wolf man', jurrasic:'jurassic',
    '3rd':'third', '1st':'first'
  }));
  const index = catalog.map(item => {
    const title = clean(item.title);
    const short = item.name ? clean(item.name) : item.episode ? title.replace(/^star trek (continues )?\d+x\d+ /,'') : title;
    const words = title.split(' ');
    const subjects = topics[item.id] || (title.startsWith('star trek ') ? 'scifi space adventure' : '');
    const code=item.episode ? title.match(/\b(\d+)x(\d+)\b/) : null;
    return {item, title, short, words, joined:compact(title), brief:compact(short),
      season:item.season!=null?Number(item.season):code && Number(code[1]),
      episode:item.num!=null?Number(item.num):code && Number(code[2]),
      text:new Set(clean(item.summary+' '+item.edition).split(' ')),
      topics:new Set(subjects.split(' '))};
  });
  const subjects = new Set(index.flatMap(row=>[...row.topics]));
  const vocabulary = new Set(index.flatMap(row=>row.words).concat([...subjects]));
  const spellings = [...vocabulary].filter(word=>word.length>=4);
  const known = new Set([...vocabulary,...index.flatMap(row=>[...row.text])]);

  // A single missed, added, changed or transposed letter in a longer word.
  function near(a,b) {
    if (Math.abs(a.length-b.length)>1) return false;
    if (a.length>b.length) [a,b]=[b,a];
    let i=0;
    while (i<a.length && a[i]===b[i]) i++;
    if (a.length!==b.length) return a.slice(i)===b.slice(i+1);
    return a.slice(i+1)===b.slice(i+1) ||
      (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
  }
  function wordForm(word) {
    if (aliases.has(word)) return aliases.get(word);
    if (word.endsWith('s') && subjects.has(word.slice(0,-1)) && !vocabulary.has(word))
      return word.slice(0,-1);
    if (word.length<5 || word.length>28 || known.has(word) ||
        spellings.some(w=>w.startsWith(word))) return word;
    const choices=spellings.filter(w=>near(word,w));
    return choices.length===1 ? choices[0] : word;
  }
  function queryText(text) {
    return text.replace(/\b((?:science|sci|sciense) (?:fi|fiction|ficion)|sy fy)\b/g,'scifi')
      .replace(/\bouter space\b/g,'space').replace(/\bwild west\b/g,'western')
      .replace(/\bspace ships?\b/g,'spaceship').replace(/\bgiant monsters?\b/g,'kaiju')
      .replace(/\b(cold war|civil war|time travel|martial arts|super hero(?:es)?)\b/g,compact)
      .replace(/\b(world war (?:i|one|1)|ww ?1|ww i)\b/g,'ww1')
      .replace(/\bstar (track|teck)\b/g,'star trek')
      .replace(/\bstar ?wars (?:episode )?(i|ii|iii|iv|v|vi|vii|viii|ix)\b/g,
        (_,n)=>'star wars episode '+['','i','ii','iii','iv','v','vi','vii','viii','ix'].indexOf(n));
  }
  return function searchPrograms(input) {
    const cleaned=clean(input), full=compact(cleaned);
    if (!cleaned) return catalog;
    const movies=/\b(movies?|films?)\b/.test(cleaned);
    const year=cleaned.match(/\b(?:19|20)\d\d\b/)?.[0];
    const tv=!movies && /\b(tv|shows?|episodes|series)\b/.test(cleaned);
    const code=cleaned.match(/\b(?:s(?:eason)? *)?(\d{1,2}) *(?:x|e(?:pisode)?) *(\d{1,2})\b/);
    const season=code || cleaned.match(/\b(?:s|season) *(\d{1,2})\b/);
    const raw=(season ? cleaned.replace(season[0],'') : cleaned).split(' ')
      .filter(w=>w && w!==year && !/^(movies?|films?|tv|shows?|episodes|series)$/.test(w)).join(' ');
    // The series title also names the first TV movie. Keep that film first.
    const phraseInput=raw.replace(/^(?:kolcha[ck] )?(?:the )?night ?stalker\b/,'kolchak');
    const words=queryText(phraseInput).split(' ').map(wordForm).join(' ').split(' ').filter(Boolean);
    const phrase=words.join(' '), joined=compact(phrase), literal=compact(raw);
    const topicOnly=words.length && words.every(w=>subjects.has(w));
    const results=[];
    for (const row of index) {
      const {item,title,short}=row;
      if ((movies && (item.episode||item.clip)) || (year && item.year!==year)) continue;
      if ((tv && !item.episode) || (season && row.season!==Number(season[1])) ||
          (code && row.episode!==Number(code[2]))) continue;
      let score;
      if (!phrase || row.joined===full || (year && row.joined+year===full)) score=0;
      else if (row.joined===literal || row.brief===literal || row.joined===joined || row.brief===joined) score=0;
      else if (topicOnly) {
        if (!words.every(w=>row.topics.has(w))) continue;
        score=1;
      } else if (title.startsWith(phrase+' ') || short.startsWith(phrase+' ')) score=1;
      else if ((' '+title+' ').includes(' '+phrase+' ')) score=2;
      else if (joined.length>=4 && (row.joined.startsWith(joined) || row.brief.startsWith(joined))) score=3;
      else if (words.every(w=>row.words.some(v=>v===w || (w.length>=3 && v.startsWith(w))))) score=4;
      else if (words.every(w=>row.words.includes(w) || row.topics.has(w) || (w.length>=3 && row.text.has(w)))) score=5;
      else continue;
      results.push({item,score});
    }
    // A complete title like "The Thing" should not pull in a passing phrase from a synopsis.
    const titleFound=words.length>1 && results.some(r=>r.score===0);
    return results.filter(r=>!titleFound || r.score<5)
      .sort((a,b)=>a.score-b.score).map(r=>r.item);
  };
}

const searchPrograms = typeof programs==="undefined" ? null : createProgramSearch(programs,{"1hpa66s-v5f370-1":"scifi drama mystery space alien ufo","ebeoih-4cetup-1":"scifi thriller computer ai nuclear coldwar","rn8k9b-1dhl47b-1":"horror monster vampire gothic","her00h-lpnu0l-1":"scifi adventure thriller dinosaur monster","7l73ly-8z1nnw-1":"adventure fantasy horror monster ape dinosaur","1xaz23q-1vjudfg-1":"western adventure civilwar cowboy","18iir4i-1ccr5dq-1":"scifi adventure space survival astronaut mars alien","4sdm84-brt9wk-1":"scifi drama space alien ufo robot","1o3jbwf-1ptgn7r-1":"western adventure war civilwar cowboy","10nvp16-olyj16-1":"comedy drama romance","1fimaom-zic03y-1":"scifi space adventure action alien spaceship arcade","19vqnza-ogdb9e-1":"scifi horror mystery monster alien survival","1r6l3tk-1vzsb34-1":"scifi action thriller space mars spy","15ioiyd-wtx509-1":"comedy horror monster parody","19krss2-1wr8wkm-1":"drama biography racing car nascar sport","1h4cy4z-mb2o8z-1":"action adventure crime thriller","x9pgb-rtk48b-1":"christmas fantasy drama family ghost dickens","75s727-1uohft3-1":"christmas comedy family","1c4lnj6-1nmgf52-1":"drama","1h2nlyf-14lgawv-1":"comedy musical music beatles","8pw12q-1t6c7zq-1":"war drama history military ww1","16f3ke5-1yewj6t-1":"animation family adventure fantasy monster","1780zof-ix5fhb-1":"animation family adventure scifi fantasy submarine","1m1yeuq-kow6d2-1":"scifi comedy horror monster spider","3udnsl-1epbar1-1":"christmas drama fantasy ghost coldwar dickens","ta6u24-q7dt3u-1":"christmas romance comedy","1jrbnml-1kapgex-1":"scifi space alien ufo invasion","dvmc8x-n9j631-1":"scifi comedy horror monster spider","1kia1wa-19ufhls-1":"scifi adventure family space alien ufo","11tkwbt-w1abs5-1":"musical drama history romance","1q6yx84-173dyng-1":"scifi adventure space spaceship astronaut venus alien","9kfe83-18oaaaz-1":"horror scifi monster gothic","15qdby1-p8etjd-1":"scifi action monster kaiju dragon alien","woint5-1v6axf1-1":"scifi action monster kaiju disaster nuclear coldwar","14nm593-1t8vfp3-1":"scifi action monster kaiju disaster","or7uav-pt45an-1":"scifi action monster kaiju disaster","f3phny-y1y0w-1":"scifi action monster kaiju disaster","10ozz1z-1hd217b-1":"scifi horror monster kaiju disaster nuclear","3t7q4z-iux7az-1":"scifi action monster kaiju alien invasion","14lhdla-1dybhmm-1":"scifi action monster kaiju","axtjtp-ain79h-1":"scifi action monster kaiju ape robot","s2bi73-1yf9e0n-1":"scifi action monster kaiju robot alien","mvzgko-hx68y4-1":"scifi action monster kaiju robot","up2dex-1z0m90d-1":"scifi action monster kaiju space alien astronaut invasion","1okwul7-7hr40b-1":"scifi adventure monster kaiju","a413id-iaojl-1":"scifi action adventure monster kaiju ape","1pg0mbb-1kcgwnb-1":"scifi action space alien military survival","19p6ein-powlr-1":"musical music comedy adventure beatles","3ygapl-1mz7wjx-1":"comedy family fantasy racing car sport nascar","onadur-3r2ddn-1":"comedy family fantasy adventure racing car","wnw764-r7ayma-1":"comedy family fantasy adventure racing car sport","187hvsl-95haf1-1":"comedy family fantasy car","1opnpz-1o56tn3-1":"horror scifi mystery monster alien train","14qt7m7-nto6dz-1":"horror mystery thriller haunted","1hq6cq4-81t9mu-1":"drama history","1ujy78e-14at5ry-1":"disaster action thriller tornado weather survival","1dldm7-nj8u27-1":"scifi horror alien invasion zombie","gafh5q-1nkq84m-1":"superhero action scifi marvel","1e8bdbp-xrhhgt-1":"superhero action scifi marvel","1wrt155-48k0tx-1":"superhero action scifi marvel","1sxb7zg-1fzbwgo-1":"scifi horror space monster alien spaceship mars","fvopkl-37io3x-1":"scifi action adventure dinosaur monster","1p5fb37-1tazbor-1":"scifi action adventure dinosaur monster","1mt17ij-uiod9n-1":"scifi action adventure dinosaur monster","hwibv9-115j9dl-1":"scifi action adventure dinosaur monster","g0ux9x-o4rfd-1":"scifi action adventure dinosaur monster","dt4w8o-li063s-1":"scifi action monster kaiju ape","1sfq9xf-o6edu3-1":"scifi monster alien robot invasion","147sw4f-1v4e3xj-1":"comedy french","6g0pnz-14qj1av-1":"comedy horror musical monster alien","13781zf-l0og5n-1":"adventure action pirate","15l7g3w-z4e0ni-1":"animation family scifi adventure space alien mars","8vlcnm-f2413i-1":"scifi action monster kaiju","1j061as-3964ty-1":"mystery thriller crime","rgu2at-12u5fp-1":"christmas comedy","1q3wt3z-1hirmvz-1":"adventure fantasy dinosaur monster prehistoric","1ywdohz-ejztg7-1":"animation family fantasy adventure pirate musical","i29rgo-1mt3kk0-1":"scifi action adventure game virtual","1cpr6n3-1htnqjb-1":"animation family comedy scifi robot","lksj9x-1kvry2d-1":"action comedy crime detective police martialarts","1weehvc-vrfx5a-1":"action comedy crime detective police martialarts","1v0buwf-1fg3hwn-1":"action comedy crime detective police martialarts","16zvmtc-1stm8qq-1":"christmas drama fantasy family ghost dickens","atdol7-puq5gr-1":"christmas musical drama fantasy family ghost dickens","1k5rqh4-kdavc0-1":"scifi thriller drama mystery psychological","e70k0e-149xxgu-1":"scifi adventure monster kaiju","tlja8n-10d9abj-1":"superhero action scifi adventure marvel","libg80-hp4htg-1":"superhero action scifi adventure marvel","dlkhbo-1lq5fou-1":"superhero action scifi adventure marvel","y9vouz-1a8q42z-1":"superhero action scifi adventure marvel","1wi7cgy-gcd720-1":"superhero action scifi adventure marvel","117jqgl-bantxx-1":"superhero action scifi adventure fantasy marvel","1mqcs5m-wsp0hi-1":"scifi space adventure action fantasy spaceship jedi robot","1w6qzvv-j3ykz-1":"scifi space adventure action fantasy spaceship jedi robot","1duf8d6-1sl6rdw-1":"scifi space adventure action fantasy spaceship jedi robot","fcx09n-1fhqmtv-1":"scifi space adventure action fantasy spaceship jedi robot","ogurvt-82f2rl-1":"scifi space adventure action fantasy spaceship jedi robot","17bjyad-z2urct-1":"scifi space adventure action fantasy spaceship jedi robot","lgc51x-1ns1htp-1":"scifi space adventure action fantasy spaceship jedi robot","rumm23-vg5sur-1":"scifi space adventure action fantasy spaceship jedi robot","1iggikw-vsm1km-1":"scifi space adventure action fantasy spaceship jedi robot","1jor04c-kpz718-1":"adventure romance drama knight medieval","1o5weih-lgwjod-1":"scifi action monster kaiju robot alien dinosaur","j82bnw-1tp9jz4-1":"horror adventure monster yeti","16nfo5w-e726i6-1":"superhero action scifi adventure marvel","196b2y4-1hskb8e-1":"superhero action scifi adventure marvel","zmrqk3-9z0pob-1":"scifi disaster action thriller survival weather","151lhcw-fs6fvi-1":"christmas family drama","zmru5q-1sssrae-1":"scifi horror thriller","18wrzs8-18wzaks-1":"scifi action adventure dinosaur monster","1bsqn5f-5s222b-1":"comedy family fantasy racing car sport","v4msz1-1li8tc5-1":"comedy family fantasy racing car sport","girqzk-1u2o7ly-1":"fantasy adventure knight dragon magic","prugr4-1nxfu3g-1":"scifi horror monster","tlquoj-1ozcbor-1":"christmas musical comedy fantasy family ghost dickens","1uflcca-1m0ya18-1":"animation musical fantasy family christmas halloween","ebfmzn-l42tor-1":"animation adventure family fantasy christmas train","14yl7ec-rvb44q-1":"animation family fantasy musical romance magic","lm3dlv-1phwzob-1":"scifi drama mystery survival apocalypse","1uyk806-1ivjaeg-1":"animation adventure comedy family musical","btja57-1liqb5f-1":"action crime thriller adventure","ugxdt1-se7l6t-1":"scifi horror monster alien ufo","j148s-1vqtmu8-1":"scifi adventure timetravel","r8z3gl-70xhrd-1":"musical fantasy family adventure magic","ydqkst-12x7t7t-1":"horror monster werewolf gothic","qoeelu-1yuefzm-1":"drama romance disaster history ship","19puin9-ehu78x-1":"scifi adventure action computer arcade game virtual","19pu7no-1jnzc56-1":"scifi adventure action computer ai virtual","1dj8u1c-1qimb82-1":"scifi adventure action computer arcade game virtual","16sz7os-pjn7ie-1":"disaster action adventure thriller tornado weather","w93d2o-7zclq8-1":"superhero action scifi alien marvel","14jtxpk-1snofu0-1":"superhero action scifi alien marvel","10g4ld0-1l2fy70-1":"superhero action scifi alien marvel","h20yap-1v0ewt5-1":"drama japanese","1fnnbhc-jxvyd6-1":"horror action scifi zombie disaster survival apocalypse","67yz7s-98207a-1":"mystery horror vampire monster crime thriller reporter supernatural","1vd5fft-19ztrud-1":"mystery horror crime thriller underground alchemy reporter supernatural","13p16o4-8xii7o-1":"mystery horror crime thriller reporter supernatural","ua6a3b-16sdciv-1":"mystery horror zombie monster crime reporter supernatural","1l8d2aa-qbwkxq-1":"mystery horror scifi alien ufo spaceship space reporter supernatural","wpoqdh-1emymgl-1":"mystery horror vampire monster crime reporter supernatural","u1oitr-1pxb7rr-1":"mystery horror werewolf monster ship reporter supernatural","1ua3k24-1e4dp5c-1":"mystery horror ghost music reporter supernatural","47tcyp-zzwnlx-1":"mystery horror crime thriller supernatural reporter supernatural","1qbdti7-37b887-1":"mystery horror crime supernatural reporter supernatural","snrjhu-xbmhn2-1":"mystery horror monster supernatural reporter supernatural","dghmau-mhgeda-1":"mystery horror monster supernatural reporter supernatural","4zpypg-m7fzdy-1":"mystery horror monster demon supernatural reporter supernatural","12uuz0a-4mwj8s-1":"mystery horror scifi robot ai military reporter supernatural","1cuueqk-10mk4c6-1":"mystery horror scifi monster prehistoric ape reporter supernatural","y4q1at-5hl6sp-1":"mystery horror witch magic supernatural reporter supernatural","120ic66-1inisxk-1":"mystery horror ghost motorcycle crime reporter supernatural","140s8q3-1kn6xez-1":"mystery horror demon supernatural reporter supernatural","u24xr3-1hicsxb-1":"mystery horror mummy supernatural reporter supernatural","1pdnkn9-7cbfi5-1":"mystery horror ghost knight medieval reporter supernatural","16b8imq-qruoqu-1":"mystery horror supernatural mythology reporter supernatural","18pq1s6-1gjssq6-1":"mystery horror monster prehistoric reporter supernatural","1s4l3iw-1l3ttw6-1":"family christmas comedy adventure holiday","hb7pyb-3zmlzn-1":"family christmas comedy adventure holiday","1d7op90-1q8vg2s-1":"scifi adventure submarine medical science thriller","12hvzcx-gniv5l-1":"scifi comedy space adventure alien spaceship parody","t3792j-ifpq4z-1":"road thriller suspense truck car chase steven spielberg dennis weaver richard matheson","1cs1iex-1gdvm89-1":"film noir road thriller crime suspense ida lupino hitchhiker","1kdxrf4-1qsuycg-1":"science fiction horror vampire vincent price richard matheson i am legend","sf6nex-18jjq4h-1":"james bond 007 sean connery spy action adventure","43rnt1-ugaozd-1":"car chase road action dodge challenger kowalski barry newman","afye9o-1u9zay6-1":"comedy car race burt reynolds roger moore jackie chan","vqzziv-uyxp1r-1":"suspense supernatural mystery ray milland abc broadcast","zapxxg-1m5odf4-1":"drama pageant eleanor parker abc broadcast","67idn-agnba3-1":"documentary behind the scenes christopher reeve special effects abc broadcast","sh7s2a-sy04wk-1":"epic drama biblical moses charlton heston abc broadcast","l8hgia-1nonj52-1":"adventure richard dean anderson archaeology abc broadcast","1yykff3-zx1riv-1":"western john wayne robert mitchum abc broadcast","lc7ivm-i9fk4-1":"horror ghost john carpenter jamie lee curtis abc broadcast","rc48e0-joynxq-1":"star wars science fiction fantasy space endor abc broadcast","12fnjc2-4nlkps-1":"western clint eastwood abc broadcast","19jn7uv-1wfw13r-1":"superhero richard pryor christopher reeve comedy abc broadcast","tbka1k-19n3cyo-1":"space science fiction andy griffith moon rocket abc broadcast","12aqvul-zefwgp-1":"comedy mystery whoopi goldberg abc broadcast","mtrukv-1qfppz3-1":"superhero dean cain teri hatcher pilot s01e01 abc broadcast"});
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
