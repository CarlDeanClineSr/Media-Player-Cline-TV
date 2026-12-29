// The TV cabinet and the static pages use the same twelve reviewed lists.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const films = require('./films.json');
const kolchak = require('./kolchak.json');
const root = path.resolve(__dirname, '..');
const channelDir = path.join(root, 'library', 'channels');

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
function programId(url) {
  return hash(url) + '-' + hash([...url].reverse().join('')) + '-1';
}

const rows = [];
const used = new Set();
const urls = new Set();
for (let channel=1; channel<=12; channel++) {
  const filename = 'ch-' + String(channel).padStart(2, '0') + '.md';
  const markdown = fs.readFileSync(path.join(channelDir, filename), 'utf8');
  const initialSize = rows.length;
  for (const raw of markdown.split(/\r?\n/)) {
    if (!raw.trimStart().startsWith('- ')) continue;
    const match = raw.trim().match(/^-\s+(.+?)\s+—\s+(https:\/\/.*)$/);
    assert(match, 'Invalid program in ' + filename);
    const [, label, stream] = match;
    const url = new URL(stream);
    assert(/(^|\.)archive\.org$/.test(url.hostname) && !url.username && !url.password && /\.(mp4|webm|m4v|ogv)$/i.test(url.pathname), label);
    const record = url.pathname.match(/\/(?:download|items)\/([^/]+)\//);
    assert(record, 'Missing Archive record for ' + label);
    const source = 'https://archive.org/details/' + record[1];
    const id = programId(stream);
    assert(!used.has(id) && !urls.has(decodeURI(stream)), 'Duplicate program ' + label);
    used.add(id);
    urls.add(decodeURI(stream));
    const episode = label.match(/^(Star Trek(?: Continues)?) — (\d)x(\d+) (.+)$/);
    if (kolchak[id]) {
      const details=kolchak[id];
      const {season,num,name,year}=details;
      const tvMovie=season==='0';
      const code=tvMovie?'Movie '+Number(num)+' — ':'S'+season.padStart(2,'0')+'E'+num+' ';
      const title='Kolchak — '+code+name;
      assert.equal(label,title+' ('+year+')');
      rows.push({...details,id,channel,source,stream,series:'Kolchak',episode:!tvMovie,
        title,edition:tvMovie?'TV movie '+Number(num):''});
    } else if (episode) {
      const [,series,season,num,name] = episode;
      const art = series==='Star Trek' ? 136 : 137;
      const summary = series+' • Season '+season+', episode '+Number(num)+' • '+name;
      rows.push({id,channel,source,stream,episode:true,art,title:label,year:'',edition:'',summary,series,season,num,name});
    } else {
      assert(films[id], 'Add movie details in _picture-show/films.json for ' + label + ' ('+id+')');
      assert(Number.isInteger(films[id].art) && /^\d{4}$/.test(films[id].year),label);
      rows.push({...films[id],id,channel,source,stream,episode:false});
    }
  }
  assert(rows.length > initialSize, 'Empty channel ' + filename);
}
module.exports=rows;
