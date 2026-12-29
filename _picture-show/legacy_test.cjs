const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const programs = require('./source.cjs');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
const code = html.match(/<script>([\s\S]+?)<\/script>/)[1];
let redirected, onChange;
const location = {hash:'',search:'',replace:route=>{redirected=route}};
const window = {addEventListener:(type,fn)=>{if(type==='hashchange')onChange=fn}};
vm.runInNewContext(code,{URLSearchParams,window,location});
assert.equal(redirected,undefined);
for(const hash of ['#main','#about','#programming','#chapter=3']){
 location.hash=hash;onChange();assert.equal(redirected,undefined);
}
for(const item of programs){
 redirected=undefined;
 location.search='?from=bookmark';
 location.hash='#ch='+item.channel+'&program='+item.id+'&t=638';
 onChange();
 assert.equal(redirected,'classic.html'+location.search+location.hash);
}
redirected=undefined;
vm.runInNewContext(code,{URLSearchParams,window,location});
assert.equal(redirected,'classic.html'+location.search+location.hash);
console.log('Verified all '+programs.length+' legacy links including start times, plain visits and the skip link.');
