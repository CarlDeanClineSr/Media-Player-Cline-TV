// Check the exact client bundle that GitHub Pages serves, without contacting the Archive.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const context = vm.createContext({document:{body:{dataset:{}},querySelector:()=>null}});
vm.runInContext(read('catalog.js'),context);
vm.runInContext(read('picture.js'),context);
const catalog = vm.runInContext('programs',context);
const find = vm.runInContext('searchPrograms',context);
const ids = query => Array.from(find(query), item=>item.id);
const titles = query => Array.from(find(query), item=>item.title);
const first = query => find(query)[0]?.title;
assert.equal(find('').length,catalog.length);
for (const item of catalog) {
  const query = item.title + ' ' + item.year;
  assert.equal(find(query)[0]?.id,item.id,query);
  if (item.episode) {
    const name=item.name||item.title.split(/\d+x\d+ /)[1];
    assert.equal(find(name)[0]?.id,item.id,name);
  }
}
assert.deepEqual(titles('E.T.'), ['E.T. the Extra-Terrestrial']);
for (const spelling of ['et','E T','e.t. 1982']) assert.deepEqual(ids(spelling), ids('E.T.'));
assert.equal(first('The Thing'),'The Thing');
assert.deepEqual(titles('The Thing'),['The Thing','The Thing from Another World']);
assert.deepEqual(titles('1982'),['E.T. the Extra-Terrestrial','The Thing','TRON']);
assert.equal(first('monkey'),'Robinson Crusoe on Mars');
for (const [a,b] of [
  ['spiderman','Spider-Man'],['Star Treck','Star Trek'],['Godzila','Godzilla'],
  ['Jurasic Park','Jurassic Park'],['Frankenstien','Frankenstein'],['Le Tatoue','Le Tatoué'],
  ['sci fi','science fiction'],['sci-fi','scifi'],['western','westerns'],['war','war movies'],
  ['Star Trek 1x1','Star Trek S01E01'],['1x01','season 1 episode 1']
]) {
  assert(ids(b).length,b);
  assert.deepEqual(ids(a),ids(b),a);
}
for (const q of ['science fiction movies','space films','monster movies','western','war movies']) {
  assert(find(q).length>0,q);
  assert(find(q).every(p=>!p.episode&&!p.clip),q);
}
assert(titles('space movies').includes('Robinson Crusoe on Mars'));
assert(titles('monsters').includes('King Kong'));
assert(titles('war movies').includes('All Quiet on the Western Front'));
assert(titles('western').includes('Rio Lobo'));
assert(!titles('western').includes('All Quiet on the Western Front'));
assert(!titles('war movies').some(name=>name.startsWith('Star Wars')));
assert.equal(find('Star Trek').length,catalog.filter(item=>item.title.startsWith('Star Trek')).length);
assert(find('Star Trek 1x1').every(item=>item.title.includes('1x01')));
const kolchak=catalog.filter(item=>item.series==='Kolchak');
assert.equal(kolchak.length,22);
assert(kolchak.every(item=>item.channel===6));
for (const q of ['Kolchac','Kolchak','Night Stalker','Kolchak: The Night Stalker']) {
  assert.deepEqual(ids(q),Array.from(kolchak,item=>item.id),q);
}
assert.equal(find('Kolchak movies').length,2);
assert.equal(find('Kolchak episodes').length,20);
assert.equal(find('Kolchak 1x12')[0].name,'Mr. R.I.N.G.');
assert.equal(find('mr ring')[0].name,'Mr. R.I.N.G.');
assert.equal(find('kolchak s00e02')[0].name,'The Night Strangler');
assert.equal(find('Duel')[0].page,'movies/duel-1971/');
assert(!find('movies').some(item=>item.clip));
assert.equal(find('Home Alone')[0].year,'1990');
assert.equal(find('Home Alone 2')[0].year,'1992');
assert.equal(find('Galaxy Quest').length,1);
assert.equal(find('Fantastic Voyage')[0].year,'1966');
assert.equal(first('star wars iv'),'Star Wars Episode 4 — A New Hope');
assert.equal(find('qzxzqzx').length,0);
assert.deepEqual(ids(''),Array.from(catalog,x=>x.id));
assert(read('index.html').includes('Close Encounters <br>of the Third Kind'));
assert(read('classic.html').includes('href="./" aria-label="Back to Picture Show"'));
console.log('Verified ranked titles, alternate spellings, episodes and topics for',catalog.length,'programs.');
