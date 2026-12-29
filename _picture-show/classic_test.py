"""Player smoke test, offline. Run python3 _picture-show/classic_test.py . with Node 18+ installed."""
from pathlib import Path
import subprocess, sys

js=r"""
const fs = require('node:fs'), path = require('node:path'), vm=require('node:vm');
const assert = require('node:assert/strict');
const dir = path.resolve(process.argv[1]);
const html = fs.readFileSync(path.join(dir,'classic.html'),'utf8');
const script = html.match(/<script>([\s\S]+?)<\/script>/)[1];
const files=[];
const classic = html.match(/<title>([^<]+)<\/title>/)[1];
assert(!/Christmas/i.test(classic));
assert(!/<audio\b|audio-stage|audio-player|audio-scope|radio-mode|audioPlayer|audioMode|radioStars|drawAudioScope|isAudio\(|frame-art|data-station=/i.test(html),'Remove radio and Christmas UI');
assert(/<video\s+[^>]*id="player"[^>]*controls/.test(html));
class El extends EventTarget {
  constructor(id=''){
    super();
    Object.assign(this,{id,style:{},attrs:{},dataset:{},children:[],value:'',textContent:'',hidden:false});
    const cls=new Set();
    this.classList={add:a=>cls.add(a),remove:a=>cls.delete(a),contains:a=>cls.has(a),
                    toggle:(a,b)=>b?cls.add(a):cls.delete(a)};
  }
  getAttribute(k){return this.attrs[k]}
  setAttribute(k,v){this.attrs[k]=String(v)}
  removeAttribute(k){delete this.attrs[k]; if(k==='src')this.src=''}
  appendChild(e){this.children.push(...(e.id==='fragment'?e.children:[e]));return e}
  append(...nodes){nodes.forEach(node=>this.appendChild(node))}
  replaceChildren(...nodes){this.children=nodes}
  click(){this.dispatchEvent(new Event('click'));this.onclick?.()}
  showModal(){this.open=true}
  close(){this.open=false}
  focus(){}
}
class Video extends El {
  set src(x){this.source=x;this.currentTime=0;this.ended=false}
  get src(){return this.source}
  load(){}
  play(){
    Object.assign(this,{videoWidth:640,videoHeight:480,readyState:4,duration:4800,paused:false});
    for(const k of ['loadedmetadata','loadeddata','play','playing'])this.dispatchEvent(new Event(k));
    return Promise.resolve()
  }
  pause(){this.paused=true}
}
const els={},document=new El(),window=new EventTarget(),disk=new Map();
for(const [tag,id] of html.matchAll(/<[^>]*?\bid="([\w-]+)"[^>]*>/g)){
 const e=els[id]=new (/^<video/.test(tag)?Video:El)(id);
 if(tag.includes(' hidden'))e.hidden=true;
}
els['guide-channel'].value='all';
document.createElement=()=>new El();
document.createDocumentFragment=()=>new El('fragment');
document.getElementById=id=>els[id];
window.matchMedia=()=>({matches:false});
const ctx=vm.createContext({document,window,els,console,assert,Event,AbortController,URL,URLSearchParams,
 performance,clearTimeout,setTimeout:(fn,ms)=>setTimeout(fn,ms===350?1:ms).unref(),
 wait:()=>new Promise(r=>setTimeout(r,15)),
 localStorage:{getItem:k=>disk.get(k)||null,setItem:(k,v)=>disk.set(k,v)},
 location:{href:'https://offline.test/',hash:''},
 fetch:async requested=>{
   const f=new URL(requested,'https://offline.test/');
   assert.equal(f.hostname,'offline.test');
   const fname=path.resolve(dir,'.'+f.pathname);
   assert(fname.startsWith(dir+'/'));
   const body=fs.readFileSync(fname,'utf8');
   files.push([f.pathname,body]);
   return {ok:true,status:200,text:async()=>body};
 },files
});
vm.runInContext(script,ctx);
for(const [tag] of html.matchAll(/<button[^>]+>/g)){
 const id=tag.match(/id="([\w-]+)"/)?.[1],cb=tag.match(/onclick="([^"]+)"/)?.[1];
 if(id&&cb)els[id].onclick=()=>vm.runInContext(cb,ctx);
}
const smoke=async()=>{
 await window.onload();
 assert.equal(files.length,12);
 assert.equal(categories.length,12);
 assert.equal(els['s-ring'].children.length,12);
 assert.equal(currentCategoryIndex,0);
 assert.equal(currentItem().u,player.src);
 const opts=els['guide-channel'].children;
 assert.equal(opts.length,12);
 assert(opts.every((e,i)=>e.value===String(i+1)&&e.textContent==='CH '+(i+1)));
 const items=categories.flatMap(c=>c.content);
 const urls=items.map(i=>i.u);
 const source=files.flatMap(([f,body])=>[...body.matchAll(/^\s*-\s+(.+?)\s+—\s+(https?:\/\/.*)$/gm)].map(m=>m[2].trim()));
 assert.equal(source.length,urls.length,'Unexpected rows dropped from channel files');
 assert.equal(new Set(urls.map(u=>decodeURIComponent(u))).size,urls.length,'Duplicate URLs');
 const order=new Intl.Collator('en',{numeric:true,sensitivity:'base',ignorePunctuation:true});
 const sorted=list=>{for(let i=1;i<list.length;i++)assert(order.compare(list[i-1].n,list[i].n)<=0,'Out of order: '+list[i-1].n+' then '+list[i].n)};
 for (const [i,c] of categories.entries()) {
   assert.equal(c.name,String(i+1));assert(c.content.length);sorted(c.content);
   for(const [j,item] of c.content.entries()){
     const p=parseSelection('#ch='+c.name+'&program='+programIds[i][j]+'&t=95');
     assert(p&&p.ci===i&&p.vi===j&&p.time===95,'Share ID mismatch '+item.n);
     const url=new URL(item.u);
     assert(/(^|\.)archive\.org$/.test(url.hostname)&&url.protocol==='https:');
     assert(/\.(?:mp4|m4v|webm|ogv|mov)$/i.test(url.pathname),'Invalid video URL '+item.u);
     assert(!/^(?:Nova\b|Gunsmoke\b|Dragnet\b|Scooby.Doo\b|Hitchcock\b|The Whistler\b|Johnny Dollar\b|Captain Nice\b)/i.test(item.n),'Unexpected show '+item.n);
     if(!/^(star trek|kolchak — S01E)/i.test(item.n))assert(!/\bS\d{1,2}E\d{1,3}\b|\b\d{1,2}x\d{1,2}\b/i.test(item.n),'Unexpected episode '+item.n);
   }
 }
 sorted(categories.slice(1).flatMap(c=>c.content));
 console.log('CH 1–12',categories.map(c=>c.content.length).join(' '),'First program',currentItem().n);
 console.log('All',urls.length,'video URLs distinct. All program IDs and time links passed.');
 const query=(value='',filter='all')=>{
   els['guide-channel'].value=filter;els['guide-search'].value=value;renderGuide();
   const results=guideMatches.map(({ci,vi})=>categories[ci].content[vi]);sorted(results);
   return results;
 };
 els['guide-open'].click();assert(els.guide.open);
 const visible=()=>els['guide-results'].children;
 const all=query();
 assert.equal(all.length,urls.length);
 while(!els['guide-more'].hidden){const n=visible().length;els['guide-more'].click();assert(visible().length>n)}
 assert.equal(visible().length,urls.length);
 assert(visible().every((e,i)=>e.title===all[i].n));
 for(const c of categories)assert.equal(query('',c.name).length,c.content.length);
 assert.equal(query('NOVA').filter(i=>/^NOVA\b/i.test(i.n)).length,0);
 const block=query('kolchak');
 assert.equal(block.length,22);
 assert.equal(query('kolchak','6').length,22);
 assert(block[0].n.includes('The Night Stalker') && block[1].n.includes('The Night Strangler'));
 const six=categories[5].content;
 const at=six.indexOf(block[0]);
 for(let j=0;j<block.length;j++){
   assert.equal(six[at+j],block[j]);
   if(j>=2)assert(block[j].n.includes('S01E'+String(j-1).padStart(2,'0')));
 }
 const trek=query('star trek');
 const continues=query('star trek continues');
 assert(continues.length>0&&trek.length>continues.length);
 console.log('Trek matches',trek.length,'including Continues',continues.length);
 const first=continues[0];
 visible()[0].click();
 assert.equal(els.guide.open,false);
 assert.equal(currentItem().u,first.u);assert.equal(player.src,first.u);
 player.currentTime=53;shareSelection();
 const link=new URL(els['share-url'].value);
 console.log('First Continues link',link.hash);
 assert.equal(link.search,'');assert.equal(parseSelection(link.hash).time,53);
 const ci=currentCategoryIndex;
 els['favorite'].click();assert.equal(query('','favorites').length,categories[ci].content.length);
 for(let i=1;i<=12;i++){
   els['s-knob'].click();
   assert.equal(+els['channel-readout'].textContent,(ci+i)%12+1);
 }
 await wait();
 assert.equal(player.src,first.u);assert.equal(player.currentTime,53);
 const idx=currentVideoIndex;
 els['t-knob'].click();assert.equal(currentVideoIndex,(idx+1)%categories[ci].content.length);
 tune(-1);await wait();assert.equal(player.src,first.u);
 changeVolume(.4);assert.equal(player.volume,.4);
 choose(11,categories[11].content.length-1,{delay:false});
 player.ended=true;player.dispatchEvent(new Event('ended'));await wait();
 assert.equal(currentItem().u,items[0].u);
 location.hash=link.hash;window.dispatchEvent(new Event('hashchange'));
 assert.equal(player.src,first.u);assert.equal(player.currentTime,53);
 console.log('PASS. Mocked DOM and video. Guide A–Z, filtering, paging, playback selection, favorites, dial wraparound, volume and resume.');
};
vm.runInContext('('+smoke.toString()+')()',ctx).catch(e=>{console.error(e);process.exitCode=1});
"""
if __name__=="__main__":
    root=Path(sys.argv[1] if len(sys.argv)>1 else '.').resolve()
    sys.exit(subprocess.run(['node','-e',js,str(root)]).returncode)
