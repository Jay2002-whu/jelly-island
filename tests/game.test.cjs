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
    document:{getElementById:element,createElement:element},window:{},
    localStorage:{getItem(k){return this[k]},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}}
  });
  const run = code => vm.runInContext(code, context);
  run(source.replace('window.onresize=draw;restore()', ''));
  run('draw=()=>{};say=()=>{};burst=n=>g[n]=0;show=()=>{};start()');
  return run;
}
test('offline single file',()=>{
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href=|https?:\/\/|fetch\(/i);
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
