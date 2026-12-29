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
