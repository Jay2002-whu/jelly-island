// Run the actual inline game code with minimal DOM and storage substitutes.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const source = html.split('<script>')[1].split('</script>')[0];
function game() {
  const element = () => ({style:{}, appendChild:element});
  const context = vm.createContext({
    Date:class extends Date {constructor(){super("2026-12-24T10:00:00Z")}},document:{getElementById:element,createElement:element},window:{},
    localStorage:{getItem(k){return this[k]},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}}
  });
  const run = code => vm.runInContext(code, context);
  run(source);
  run('draw=()=>{};say=()=>{};burst=n=>g[n]=0;show=()=>{};start()');
  return run;
}
test('offline single file',()=>{
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href="https:|<img[^>]+src="https:/i);
});
test('no overlap or wrapping',()=>{
  const r=game();
  assert.equal(r('g.length'),49);
  assert.equal(r('fit(hand[0],0)'),false);
  assert.equal(r('fit(hand[0],26)'),false);
  assert.equal(r('fit(hand[2],42)'),false);
});
test('combo, reload, single undo and restart',()=>{
  const r=game();
  assert.equal(r('pick=0;move(2);score'),65);
  assert.equal(r('pick=1;move(38);score'),485);
  assert.equal(r('stars'),4);
  assert.equal(r('score=0;restore();score'),485);
  assert.equal(r('undo();undo();score'),65);
  assert.equal(r('stars'),2);
  assert.equal(r('start();restore();score'),0);
  assert.equal(r('best'),485);
});
test('blast is clipped to board edges',()=>{
  const r=game();
  assert.equal(r('area(0).length'),4);
  assert.equal(r('area(24).length'),9);
  assert.equal(r('stars=4;bomb=true;move(0);stars'),0);
  assert.equal(r('g[0]+g[1]+g[7]'),0);
});
test('new pieces after using all three',()=>{
  const r=game();
  assert.equal(r('pick=0;move(2);pick=1;move(38);pick=2;move(2);hand.every(Boolean)'),true);
});
test('game over and undo recovery',()=>{
  const r=game();
  assert.equal(r('g.fill(1);for(let j=0;j<7;j++)g[8*j]=0;g[1]=0;hand=[make("0",1),make("012",2),null];pick=0;move(1);over'),true);
  assert.equal(r('undo();over'),false);
});
test('reject a deal with no three-piece solution even if one piece fits',()=>{
  const r=game();
  r("g='1200015111021501100101122204400055444105035520003'.split('').map(Number);hand=[make('012e7',4),make('0178ef',5),make('07e',5)]");
  assert.equal(r('hand.some(can)'),true);
  assert.equal(r('playable(g,hand)'),false);
  assert.equal(r("playable(g,deal())"),true);
});
test('search allows line clearing between moves and preserves board',()=>{
  const r=game();
  r("g.fill(1);for(let j=0;j<7;j++)g[8*j]=0;const before=g.join('')");
  assert.equal(r("playable(g,[make('012',1),make('0',2),make('07e',3)])"),true);
  assert.equal(r("before===g.join('')"),true);
});
test('touch drag reaches last row and rejects drops outside board',()=>{
  const r=game();
  r("cells.forEach((e,i)=>e.getBoundingClientRect=()=>({left:i*40,x:0,y:0,width:40,height:40}));drag={moved:true};pick=0");
  assert.equal(r("locate({clientX:100,clientY:260,pointerType:'touch'})"),43);
  assert.equal(r("locate({clientX:100,clientY:309,pointerType:'touch'})"),-1);
});
test('restore rejects broken saves and retains valid legacy pieces',()=>{
  const r=game();
  assert.equal(r("shapes.every(s=>validTurn({g,hand:[make(s,1),make('0',2),null],stars,score,combo}))"),true);
  assert.equal(r('hand=[null,null,null];save();restore();hand.some(can)'),true);
  assert.equal(r("stars=-1;save();restore();stars"),1);
});
test('all opening boards have a solution',()=>{
 const r=game();
 for(let d=10;d<17;d++)assert.equal(r("playable(opening('daily','2026-12-"+d+"'),firstHand())"),true);
});
test('mode saves are independent; undo restores RNG and trace',()=>{
 const r=game();
 r("pick=0;move(2);mode='daily';start();g=opening('classic',day);pick=0;move(2);pick=1;move(38);pick=2;move(2);const expected=JSON.stringify(hand);undo();restore()");
 assert.equal(r('trace.length'),2);
 assert.equal(r('pick=2;move(2);JSON.stringify(hand)===expected'),true);
 assert.equal(r("mode='classic';restore();score"),65);
});
test('daily final scores are reproducible and bad actions rejected',()=>{
 const r=game();
 const result=r(`
 mode='daily';start();
 let attempt=0;
 while(steps<20&&!over&&attempt++<28){
   if(stars===4 && g.some(Boolean)){bomb=true;move(g.findIndex(Boolean));continue}
   let selected;
   for(let k=0;k<3&&!selected;k++)if(hand[k])for(let n=0;n<49;n++)if(fit(hand[k],n)){
     const state=g.slice();for(const v of hand[k].a)state[n+v]=1;
     for(const line of completed(state))for(const j of line)state[j]=0;
     const remaining=hand.filter((p,i)=>p&&i!==k);
     if(!remaining.length||playable(state,remaining)){selected=[k,n];break}
   }
   pick=selected[0];move(selected[1]);
 }
 steps===20&&over&&verify(day,trace)===score&&profile.daily.score===score
 `);
 assert.ok(result);
 assert.equal(r('verify(day,[196,...trace])'),-1);
 assert.equal(r('verify(day,trace.slice(1))'),-1);
});
test('level completion unlocks next level',()=>{
 const r=game();
 assert.equal(r("mode='1';start();score=300;finish();profile.wins"),1);
});
test('install manifest references real assets',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../manifest.webmanifest')));
 for(const icon of manifest.icons)assert.equal(fs.readFileSync(path.join(__dirname,'..',icon.src)).readUInt32BE(16),parseInt(icon.sizes));
});
test('PWA precache includes the full offline UI, not external requests',async()=>{
 const handlers={},requests=[];
 const context={URL,Request,self:{registration:{scope:'https://example.org/jelly-island/'},addEventListener:(n,f)=>handlers[n]=f,skipWaiting:async()=>{}},
 caches:{open:async()=>({addAll:async list=>requests.push(...list)})}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'),context);
 await handlers.install({waitUntil:p=>p});
 assert.equal(requests.length,5);
 for(const r of requests)assert.ok(fs.existsSync(path.join(__dirname,'..',new URL(r.url).pathname.slice('/jelly-island/'.length))));
 handlers.fetch({request:new Request('https://api.github.com/'),respondWith:()=>assert.fail('remote API should not be cached')});
});
