/* Synthetic isolated regression: canonical write and player replay guards.
   No production data and no private story. Browser/end-to-end testing still required. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {test}=require('node:test');
const flow=fs.readFileSync(require('node:path').join(__dirname,'astra-storynew-flow.js'),'utf8');
const player=fs.readFileSync(require('node:path').join(__dirname,'astra-story-player.js'),'utf8');
function extract(source,start,end) {
  const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
  assert(a>=0&&b>a);
  return source.slice(a,b);
}
function fixture(opts={}) {
  let state={choices:{}}, persisted={choices:{}}, calls={affinity:0,confession:0,save:0};
  const ctx={st:state,ls:{},document:{getElementById:()=>({id:'ch00'})},
    sectionDone:()=>!!opts.done,savePlayerName:()=> 'fixture',
    loadReader:()=>structuredClone(persisted),
    storeReader(_ls,_owner,next){if(opts.fail)return false;persisted=structuredClone(next);return true;},
    applyChoiceAffinity(){calls.affinity++;return {ok:true};},
    queuePendingConfession(){calls.confession++;},
    saveReader(next){calls.save++;persisted=structuredClone(next);},toast(){}};
  vm.createContext(ctx);
  vm.runInContext(extract(flow,'    function selectCanonicalChoice(', '    /* ---- 選項可點化 ---- */'),ctx);
  return {ctx,state,calls,getStored:()=>persisted,seed(v){state.choices=structuredClone(v);persisted.choices=structuredClone(v)}};
}
const A={key:'A',text:'A. First'},B={key:'B',text:'B. Alternate'};
test('First choice persists once; retry/alternate cannot overwrite or requeue',()=>{
  const f=fixture();
  assert.equal(f.ctx.selectCanonicalChoice('ch00','ch00#0',A),true);
  const first=structuredClone(f.getStored());
  assert.equal(f.ctx.selectCanonicalChoice('ch00','ch00#0',B),false);
  assert.equal(f.ctx.selectCanonicalChoice('ch00','ch00#0',A),true);
  assert.deepEqual(f.getStored(),first);
  assert.deepEqual(f.calls,{affinity:1,confession:1,save:1});
});
test('Completed chapter does not write even when old choice is missing',()=>{
  const f=fixture({done:true});
  assert.equal(f.ctx.selectCanonicalChoice('ch00','ch00#0',B),false);
  assert.deepEqual(f.getStored(),{choices:{}});
  assert.deepEqual(f.calls,{affinity:0,confession:0,save:0});
});
test('Local storage failure never queues or confirms first choice',()=>{
  const f=fixture({fail:true});
  assert.equal(f.ctx.selectCanonicalChoice('ch00','ch00#0',A),false);
  assert.deepEqual(f.getStored(),{choices:{}});
  assert.deepEqual(f.state.choices,{});
  assert.deepEqual(f.calls,{affinity:0,confession:0,save:0});
});
test('Existing locally persisted first choice prevents a stale reader overwrite',()=>{
  const f=fixture();
  f.seed({'ch00#0':{key:'A',text:'A. First',at:1}});
  f.state.choices={};
  assert.equal(f.ctx.selectCanonicalChoice('ch00','ch00#0',B),false);
  assert.equal(f.getStored().choices['ch00#0'].key,'A');
  assert.deepEqual(f.calls,{affinity:0,confession:0,save:0});
});
test('Replay savePos bypasses persisted position; normal reading can save',()=>{
  const saved=[];
  const c={F:{playerKeyFor:x=>x},playerName:()=> 'fixture',cleanIdx:x=>x,
    pos:()=>({}),posKey:()=> 'position',localStorage:{setItem:(k,v)=>saved.push([k,v])}};
  vm.createContext(c);
  vm.runInContext(extract(player,'var replayState=null;', 'function titleOf('),c);
  vm.runInContext('replayState={id:"ch00",owner:"fixture",choices:{}};savePos("ch00",2)',c);
  assert.equal(saved.length,0);
  vm.runInContext('replayState=null;savePos("ch00",3)',c);
  assert.equal(saved.length,1);
});
test('Replay branch click updates only temporary map; no canonical button handler',()=>{
  let canonicalClick=0;
  const selected=[];
  const c={replaying:()=>true,replayState:{choices:{}},cur:{id:'ch00'},
    s:{gid:'ch00#0',opts:[{key:'B',text:'B. Alternate',btn:{click:()=>canonicalClick++}}]},
    b:{dataset:{i:'0'}},reader:()=>({choices:{'ch00#0':A}}),segments:()=>[{type:'choice',gid:'ch00#0'}],
    segs:[],idx:0,render(){selected.push('render')},setTimeout(fn){fn()}};
  vm.createContext(c);
  vm.runInContext('(function(){'+extract(player,'      var o=s.opts[+b.dataset.i];','};});\n  var boxEl=')+'})()',c);
  assert.equal(canonicalClick,0);
  assert.equal(c.replayState.choices['ch00#0'].key,'B');
  assert.equal(c.reader().choices['ch00#0'].key,'A');
  assert.deepEqual(selected,['render']);
});

/* The server/handler already refuses unavailable chapters; the rendered
   reward button must agree with this guard and never promise a claim. */
function doneFixture(dataset, done=false, isSide=false){
  const d={sec:{dataset},btn:{},tag:{},isSide};
  const c={mainRead:()=>done?['ch00']:[],doneBars:{ch00:d},
    st:{sideRead:done?{ch00:true}:{},sideFront:{}},
    choicesAnswered:()=>true,sideSegmentState:()=>({fullyUnlocked:true}),
    sideFrontState:()=>({isGrowth:false}),REWARDS:{chapter:100,side:50}};
  vm.createContext(c);
  vm.runInContext(extract(flow,'    function refreshDoneBars(){','    /* ---- 章節目錄同步'),c);
  c.refreshDoneBars();
  return d;
}
test('Unavailable main chapter cannot offer a reward claim',()=>{
  for(const ds of [{snGateError:'1'},{snGatePlaceholder:'1'},{snLocked:'1'}]){
    const d=doneFixture(ds);
    assert.equal(d.btn.disabled,true);
    assert(!d.btn.textContent.includes('領星墨'));
  }
});
test('Unavailable archived chapter preserves its previous read marker',()=>{
  const d=doneFixture({snGateError:'1'},true);
  assert.equal(d.btn.disabled,true);
  assert.equal(d.tag.textContent,'已讀');
});
test('Unavailable side chapter cannot offer a reward claim',()=>{
  const d=doneFixture({snGatePlaceholder:'1'},false,true);
  assert.equal(d.btn.disabled,true);
  assert(!d.btn.textContent.includes('領星墨'));
});
test('A loaded unlocked chapter continues to offer normal completion',()=>{
  const d=doneFixture({snLocked:''});
  assert.equal(d.btn.disabled,false);
  assert(d.btn.textContent.includes('領星墨'));
});
