// Run the actual inline game code with minimal DOM and storage substitutes.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const source = html.split('<script>')[1].split('</script>')[0];
function game(savedProfile) {
  const element = () => ({style:{}, classList:{add(){},remove(){}}, appendChild:element, querySelector:element, querySelectorAll:()=>[]});
  const context = vm.createContext({
    Date:class extends Date {constructor(){super("2026-12-24T10:00:00Z")}},
    document:{getElementById:element,createElement:element,body:{style:{},appendChild:element}},
    window:{addEventListener(){}},
    localStorage:{"jelly-progress-2":JSON.stringify(savedProfile),getItem(k){return this[k]},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}}
  });
  const run = code => vm.runInContext(code, context);
  run(source);
  run('draw=()=>{};say=()=>{};burst=n=>g[n]=0;show=()=>{};notify=()=>{};start()');
  return run;
}
test('offline single file with embedded favicon',()=>{
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href="https:|<img[^>]+src="https:/i);
  assert.match(html, /<link rel="icon" href="data:image\/svg\+xml,/);
});
test('rejected drop clears dragging state and touch-aimed blast does not double-fire click',()=>{
  const r=game();
  let cleared=false;
  globalThis._tmp=null;
  r("cells.forEach((e,i)=>e.getBoundingClientRect=()=>({left:i*40,x:0,y:0,width:40,height:40}));tray.getBoundingClientRect=()=>({top:340,height:80});board.dataset={}");
  const clearedCheck=r(`
    let removed=false;
    tray.querySelectorAll=()=>[{classList:{remove(c){if(c==='dragging')removed=true}}}];
    pick=0;drag={id:1,moved:true};
    tray.onpointerup({pointerId:1,clientX:0,clientY:0,pointerType:'mouse'});
    removed && g[0]===1
  `);
  assert.equal(clearedCheck,true);
  const blastCheck=r(`
    let now=1000;Date.now=()=>now;
    stars=4;bomb=true;
    board.onpointerdown({pointerType:'touch',pointerId:7,clientX:20,clientY:20});
    board.onpointerup({pointerType:'touch',pointerId:7,clientX:20,clientY:20});
    const immediateGuard=stars===0 && skipClick===1350;
    // Simulate a touch-slide where browser emitted NO synthetic click; 400ms later, a mouse click must NOT be swallowed (places 3-cell piece = 15 pts)!
    now=1400;pick=0;
    board.onclick({clientX:100,clientY:20});
    immediateGuard && score===15
  `);
  assert.equal(blastCheck,true);
});
test('toasts migrate into open modal top-layer and back on close',()=>{
  const r=game();
  const ok=r(`
    const toast={moved:0};
    let inBody=[toast],inModal=[];
    document.querySelectorAll=sel=>sel==='body>aside'?inBody:inModal;
    modal.appendChild=el=>{inBody=[];inModal=[el];el.moved++};
    document.body.appendChild=el=>{inModal=[];inBody=[el];el.moved++};
    modal.open=true;syncToasts();
    const step1=inModal.length===1&&toast.moved===1;
    modal.open=false;syncToasts();
    step1&&inBody.length===1&&toast.moved===2
  `);
  assert.equal(ok,true);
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
test('game over preserves single undo rescue, while victory locks undo',()=>{
  const r=game();
  assert.equal(r('g.fill(1);for(let j=0;j<7;j++)g[8*j]=0;g[1]=0;hand=[make("0",1),make("012",2),null];pick=0;move(1);over'),true);
  assert.equal(r('undo();over'),false);
  assert.equal(r("mode='1';start();pick=0;move(2);score=300;finish(true);over&&last===null"),true);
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
test('touch drag lifts above finger, centers even 2x2 pieces symmetrically, and cancels inside tray',()=>{
  const r=game();
  r("cells.forEach((e,i)=>e.getBoundingClientRect=()=>({left:i*40,x:0,y:0,width:40,height:40}));tray.getBoundingClientRect=()=>({top:340,height:80});drag={moved:true};pick=0");
  assert.equal(r("locate({clientX:100,clientY:260,pointerType:'mouse'})"),43);
  assert.equal(r("locate({clientX:100,clientY:314,pointerType:'touch'})"),43);
  // Dragging back into the tray must cancel (-1), never drop onto row 6!
  assert.equal(r("locate({clientX:100,clientY:345,pointerType:'touch'})"),-1);
  // Even 2x2 square ('0178' = hand[1]) centered at col 2.5 (clientX = 20 + 2.5*40 = 120) lands on col 2..3 without half-cell jump
  r("pick=1");
  assert.equal(r("locate({clientX:119,clientY:120,pointerType:'mouse'})"),16);
  assert.equal(r("locate({clientX:121,clientY:120,pointerType:'mouse'})"),16);
});
test('tap anchor snaps 178 corner piece when top-left cell is occupied',()=>{
  const r=game();
  r("g.fill(0);g[38]=2;hand=[make('178',3),null,null];pick=0;drag=null");
  assert.equal(r("snapAnchor(39)"),38);
  assert.equal(r("fit(hand[0],snapAnchor(39))"),true);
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
function playDaily(r){
 r(`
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
`);
}
test('daily final scores are reproducible, lock post-finish undo, and format summary cleanly',()=>{
 const r=game();
 playDaily(r);
 const result=r(`
 steps===20&&over&&last===null&&verify(day,trace)===score&&profile.daily.score===score&&dailySummary().includes(String(score))
 `);
 assert.ok(result);
 assert.equal(r('verify(day,[196,...trace])'),-1);
 assert.equal(r('verify(day,trace.slice(1))'),-1);
});
test('level completion unlocks next level immediately while allowing remaining steps',()=>{
 const r=game();
 assert.equal(r("mode='1';start();score=300;finish();profile.wins"),1);
 assert.equal(r("over"),false);
 assert.equal(r("finish(true);over"),true);
});
test('install manifest references real assets',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../manifest.webmanifest')));
 for(const icon of manifest.icons)assert.equal(fs.readFileSync(path.join(__dirname,'..',icon.src)).readUInt32BE(16),parseInt(icon.sizes));
});
test('PWA precache serves stale-while-revalidate and skips external API requests',async()=>{
 const handlers={},requests=[],store=new Map();
 const context={URL,Request,Response:{error:()=>({ok:false,status:503})},
 fetch:async()=>({ok:false,status:503}),
 self:{registration:{scope:'https://example.org/jelly-island/'},addEventListener:(n,f)=>handlers[n]=f,skipWaiting:async()=>{}},
 caches:{open:async()=>({addAll:async list=>requests.push(...list),match:async u=>store.get(u),put:async(u,v)=>store.set(u,v)})}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'),context);
 await handlers.install({waitUntil:p=>p});
 assert.equal(requests.length,5);
 for(const r of requests)assert.ok(fs.existsSync(path.join(__dirname,'..',new URL(r.url).pathname.slice('/jelly-island/'.length))));
 store.set('https://example.org/jelly-island/index.html',{ok:true,cached:true});
 let served;
 handlers.fetch({request:new Request('https://example.org/jelly-island/index.html'),waitUntil(){},respondWith:p=>{served=p}});
 assert.equal((await served).cached,true);
 handlers.fetch({request:new Request('https://api.github.com/'),respondWith:()=>assert.fail('remote API should not be cached')});
});
test('bad profile fields and invalid undo metadata do not break future moves',()=>{
 const r=game({records:null,awards:null,wins:2,skin:'length',sound:false});
 assert.equal(r('pick=0;move(2);profile.records.classic'),65);
 assert.equal(r('profile.wins===2&&!profile.sound&&profile.skin===0'),true);
 assert.equal(r("mode='1';start();pick=0;move(g.findIndex((_,n)=>fit(hand[0],n)));last.trace={};save();restore();last"),null);
});
test('touch drag reaches all seven rows without entering the tray',()=>{
 const r=game();
 r("cells.forEach((e,i)=>e.getBoundingClientRect=()=>({left:i*60,x:0,y:0,width:56,height:56}));tray.getBoundingClientRect=()=>({top:434,height:80});drag={moved:true};pick=0");
 for(let i=0;i<7;i++)assert.equal(r("locate({clientX:90,clientY:"+(70+i*60)+",pointerType:'touch'})"),i*7);
 assert.equal(r("locate({clientX:90,clientY:435,pointerType:'touch'})"),-1);
});
test('copy fallback targets the active dialog and reports a rejected command',async()=>{
 const r=game();
 await r(`
 let message='',attached=false,removed=false;
 profile.daily={day,score:20,trace:[]};notify=m=>message=m;
 globalThis.navigator={};modal.open=true;modal.appendChild=()=>attached=true;
 document.createElement=()=>({select(){},remove(){removed=true}});
 document.execCommand=()=>false;copyReport()
 `);
 assert.ok(r("attached&&removed&&message.includes('失败')"));
});
test('snapshot publishes only a legal replay, including blasts',()=>{
 const r=game();
 playDaily(r);
 const trace=r('JSON.stringify(trace)');
 assert.ok(JSON.parse(trace).some(a=>a>=147));
 const cwd=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'snapshot-'));
 try{
  fs.mkdirSync(path.join(cwd,'_site'));
  const script=`
   global.Date=class extends Date{constructor(){super('2026-12-24T10:00:00Z')}};
   const row={user:{login:'player'},title:'Jelly Daily v2 2026-12-24',created_at:'2026-12-24T09:00:00Z'};
   global.fetch=async()=>Response.json([Array(20).fill(0),${trace}].map(actions=>({...row,body:JSON.stringify(actions)})));
   await import('${require('node:url').pathToFileURL(path.join(__dirname,'../scripts/snapshot.mjs'))}');
  `;
  require('node:child_process').execFileSync(process.execPath,['--input-type=module','-e',script],{cwd});
  const snapshot=JSON.parse(fs.readFileSync(path.join(cwd,'_site/scores.json')));
  assert.deepEqual(snapshot.records.map(i=>i.body),[trace]);
 }finally{fs.rmSync(cwd,{recursive:true,force:true})}
});
test('a second touch cannot steal or cancel the first board gesture',()=>{
 const r=game();
 assert.ok(r(`
 cells.forEach((e,i)=>e.getBoundingClientRect=()=>({left:i*40,x:0,y:0,width:40,height:40}));
 pick=0;
 const finger={pointerType:'touch',pointerId:1,clientX:100,clientY:20};
 board.onpointerdown(finger);
 board.onpointerdown({...finger,pointerId:2});
 board.onpointercancel({pointerId:2});
 board.onclick(finger);
 const pending=boardTouch===1&&steps===0;
 board.onpointerup(finger);
 pending&&score===65&&steps===1
 `));
});
