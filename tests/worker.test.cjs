const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const code=file=>fs.readFileSync(path.join(__dirname,'..','extension',file),'utf8');
const url=id=>'https://chatgpt.com/c/'+id;
function harness(db={},tabs=[]) {
  const calls=[],event=()=>({addListener(fn){this.fire=fn}});
  const local={
    async get(keys){return structuredClone(Object.fromEntries(Object.entries(db).filter(([key])=>!keys||[keys].flat().includes(key))))},
    async set(patch){Object.assign(db,structuredClone(patch))}
  };
  const chrome={storage:{local},tabs:{
    onUpdated:event(),onRemoved:event(),onReplaced:event(),
    async query(){return tabs.filter(t=>t.url?.startsWith('https://chatgpt.com/'))},
    async get(id){return tabs.find(t=>t.id===id)},
    async update(...args){calls.push(['update',...structuredClone(args)])},
    async create(opts){const t={id:100+tabs.length,windowId:opts.windowId,pendingUrl:opts.url};tabs.push(t);calls.push(['create',t.id]);return t}
  },windows:{async update(...args){calls.push(['focus',...structuredClone(args)])}},runtime:{onInstalled:event(),onStartup:event(),onMessage:event()}};
  const ctx=vm.createContext({URL,chrome,console,crypto:require('node:crypto').webcrypto});
  ctx.importScripts=f=>vm.runInContext(code(f),ctx);
  vm.runInContext(code('worker.js'),ctx);
  async function send(type,props={}){
    const r=await new Promise(done=>chrome.runtime.onMessage.fire({type,...props},{tab:{id:1,windowId:1},origin:'https://chatgpt.com'},done));
    assert.ok(r.ok,r.error);return r.data;
  }
  const scan=(...ids)=>send('scan',{items:ids.map(id=>({url:url(id),name:id}))});
  return {db,tabs,calls,send,scan};
}
test('Merge sidebar and tab URL variants and ignore external URLs',async()=>{
  const h=harness({},[{id:2,windowId:8,url:url('a')+'?q=1',title:'제목'}]);
  await h.send('start');await h.send('scan',{items:[{url:'https://chatgpt.com/g/g-abc/c/a#x',name:'제목'},{url:'https://example.org/c/b'},{url:'https://chatgpt.com/share/123'}]});
  assert.deepEqual(Object.keys(h.db.map.bubbles),['a']);assert.deepEqual(h.db.opened,['a']);
});
test('Activate and focus the existing tab in another window',async()=>{
  const h=harness({},[{id:9,windowId:3,url:url('b')}]);
  await h.send('start');await h.send('open',{id:'b'});
  assert.deepEqual(h.calls,[['update',9,{active:true}],['focus',3,{focused:true}]]);
});
test('Reuse the pending tab after repeated clicks',async()=>{
  const h=harness();await h.scan('a');
  await Promise.all([h.send('open',{id:'a'}),h.send('open',{id:'a'})]);
  assert.equal(h.tabs.length,1);assert.equal(h.tabs[0].pendingUrl,url('a'));
});
test('Preserve coordinates and custom titles across discovery and closure',async()=>{
  const h=harness({},[{id:1,url:url('a')}]);await h.send('start');
  await h.send('editBubble',{id:'a',patch:{name:'내 연구',description:'다음 작업'}});
  await h.send('move',{kind:'bubble',id:'a',x:-70,y:30});
  const before=structuredClone(h.db.map.bubbles.a);
  h.tabs.length=0;await h.scan('a','b');await h.send('start');
  assert.deepEqual(h.db.map.bubbles.a,before);assert.deepEqual(h.db.opened,[]);
});
test('Create and edit groups, move members, and delete groups',async()=>{
  const h=harness();await h.scan('a','b');await h.send('newGroup',{name:'연구',color:'#abcd00'});
  const id=Object.keys(h.db.map.groups)[1],g=h.db.map.groups[id];
  await h.send('editGroup',{id,patch:{name:'논문',color:'#ffffff'}});
  for(const b of ['a','b'])await h.send('editBubble',{id:b,patch:{group:id}});
  const members=structuredClone(h.db.map.bubbles);
  await h.send('move',{kind:'group',id,x:15,y:-7});
  assert.deepEqual(h.db.map.bubbles,members);
  assert.deepEqual(h.db.map.groups[id],{...g,name:'논문',color:'#ffffff',x:g.x+15,y:g.y-7});
  await h.send('editBubble',{id:'b',patch:{group:'inbox'}});
  await h.send('deleteGroup',{id});assert.deepEqual(Object.keys(h.db.map.groups),['inbox']);
  for(const b of Object.values(h.db.map.bubbles))assert.equal(b.group,'inbox');
});
test('Suppress removed bubbles until restored',async()=>{
  const h=harness();await h.scan('a');await h.send('remove',{id:'a'});await h.scan('a');
  assert.equal(h.db.map.bubbles.a,undefined);await h.send('restore');await h.scan('a');assert.ok(h.db.map.bubbles.a);
});
test('Serialize concurrent edits and reload view and frame state',async()=>{
  const h=harness();await h.scan('a');
  await Promise.all([h.send('editBubble',{id:'a',patch:{name:'논문'}}),h.send('editBubble',{id:'a',patch:{description:'읽기'}}),h.send('view',{patch:{x:20,y:-30,z:1.42}}),h.send('frame',{patch:{right:70,w:520,fold:true}})]);
  const restarted=harness(structuredClone(h.db));const state=await restarted.send('start');
  assert.deepEqual(state.view,{x:20,y:-30,z:1.42});assert.equal(state.frame.w,520);
  assert.equal(state.frame.fold,true);assert.equal(state.map.bubbles.a.name,'논문');assert.equal(state.map.bubbles.a.description,'읽기');
});
const geometry=vm.runInNewContext(code('model.js')+'; Orbit');
test('Keep the world coordinate under the pointer at zoom limits',()=>{
  let v={x:120,y:-90,z:1};
  for(const factor of [1.5,.7,99,.0001]){
    const next=geometry.zoom(v,factor,84,-62);
    for(const [key,offset] of [['x',84],['y',-62]])assert.ok(Math.abs((v[key]+offset/v.z)-(next[key]+offset/next.z))<1e-9);
    assert.ok(next.z>=.18 && next.z<=2.8);v=next;
  }
});
test('Switch semantic levels at the documented thresholds',()=>{
  for(const [z,label] of [[.18,'group'],[.6599,'group'],[.66,'bubble'],[1.3199,'bubble'],[1.32,'detail'],[2.8,'detail']])assert.equal(geometry.level(z),label);
});
