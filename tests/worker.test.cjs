const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const code=file=>fs.readFileSync(path.join(__dirname,'..','extension',file),'utf8');
const url=id=>'https://chatgpt.com/c/'+id;
function harness(db={},tabs=[],cloud={}) {
  const calls=[],event=()=>({addListener(fn){this.fire=fn}});
  const local={
    async get(keys){return structuredClone(Object.fromEntries(Object.entries(db).filter(([key])=>!keys||[keys].flat().includes(key))))},
    async set(patch){Object.assign(db,structuredClone(patch))}
  };
  const sync={
    async get(){return structuredClone(cloud)},
    async set(patch){Object.assign(cloud,structuredClone(patch))}
  };
  local.remove=async key=>{delete db[key]};
  const chrome={storage:{local,sync,onChanged:event()},tabs:{
    onUpdated:event(),onRemoved:event(),onReplaced:event(),
    async query(){return tabs.filter(t=>t.url?.startsWith('https://chatgpt.com/'))},
    async get(id){return tabs.find(t=>t.id===id)},
    async update(...args){calls.push(['update',...structuredClone(args)])},
    async create(opts){const t={id:100+tabs.length,windowId:opts.windowId,pendingUrl:opts.url};tabs.push(t);calls.push(['create',t.id]);return t}
  },windows:{async update(...args){calls.push(['focus',...structuredClone(args)])}},runtime:{getURL:path=>'chrome-extension://orbit/'+path,onInstalled:event(),onStartup:event(),onMessage:event()}};
  const ctx=vm.createContext({URL,chrome,console,structuredClone,crypto:require('node:crypto').webcrypto});
  ctx.importScripts=f=>vm.runInContext(code(f),ctx);
  vm.runInContext(code('worker.js'),ctx);
  async function send(type,props={},sender={tab:{id:1,windowId:1},origin:'https://chatgpt.com'}){
    const r=await new Promise(done=>chrome.runtime.onMessage.fire({type,...props},sender,done));
    assert.ok(r.ok,r.error);return r.data;
  }
  const scan=(...ids)=>send('scan',{items:ids.map(id=>({url:url(id),name:id}))});
  const settings=(type,props)=>send(type,props,{url:chrome.runtime.getURL('options.html')});
  return {db,tabs,calls,send,scan,settings,sync,cloud,chrome};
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

async function classify(h,id='a',name='Research') {
  await h.send('newGroup',{name,color:'#aabbcc'});
  const group=Object.keys(h.db.map.groups).at(-1);
  await h.send('editBubble',{id,patch:{group,name:'Pilot',description:'Check order'}});
  return group;
}

test('Local mode never writes Chrome Sync and page messages cannot opt in',async()=>{
  const h=harness();
  await h.scan('a');
  await classify(h);
  await assert.rejects(h.send('enable'));
  assert.deepEqual(h.cloud,{});
  assert.equal(h.db.linked,undefined);
});

test('Lab and home share groups, names, notes and coordinates, not tab or view state',async()=>{
  const cloud={};
  const lab=harness({},[{id:1,url:url('a')}],cloud);
  const home=harness({},[{id:7,url:url('b')}],cloud);
  await lab.send('start');
  const id=await classify(lab);
  await lab.send('move',{id,kind:'group',x:18,y:-29});
  await lab.send('move',{id:'a',kind:'bubble',x:22,y:13});
  await lab.settings('enable');
  await home.send('start');
  await home.scan('a');
  await home.send('view',{patch:{x:17,y:19,z:2}});
  await home.send('frame',{patch:{fold:true}});
  const before=structuredClone(home.db);
  await home.settings('enable');
  await lab.settings('retry');
  assert.deepEqual(home.db.backup,before.map);
  assert.deepEqual(home.db.map.bubbles.a,lab.db.map.bubbles.a);
  assert.deepEqual(home.db.map.groups[id],lab.db.map.groups[id]);
  assert.equal(home.db.map.bubbles.a.group,id);
  assert.equal(lab.db.map.bubbles.b.id,'b');
  assert.deepEqual(home.db.view,before.view);
  assert.deepEqual(home.db.frame,before.frame);
  assert.deepEqual(home.db.opened,['b']);
  assert.deepEqual(lab.db.opened,['a']);
  assert.ok(Object.keys(cloud).every(k=>/^[bg]:/.test(k)));
  await home.send('editGroup',{id,patch:{color:'#00aa55'}});
  lab.chrome.storage.onChanged.fire({['g:'+id]:{}},'sync');
  await lab.send('view',{patch:{z:1.4}});
  assert.equal(lab.db.map.groups[id].color,'#00aa55');
});

test('Hidden conversations, restoration and deleted groups survive a stale replica',async()=>{
  const a=harness(),b=harness({},[],a.cloud);
  await a.scan('a','b');
  const id=await classify(a);
  await a.settings('enable');
  await b.settings('enable');
  await a.send('remove',{id:'b'});
  await a.send('deleteGroup',{id});
  await b.settings('retry');
  await b.scan('b');
  assert.equal(b.db.map.bubbles.b,undefined);
  assert.equal(b.db.map.bubbles.a.group,'inbox');
  assert.equal(b.db.map.groups[id],undefined);
  await b.send('restore');
  await a.settings('retry');
  await a.scan('b');
  await b.settings('retry');
  assert.equal(b.db.map.bubbles.b.id,'b');
});

test('Pausing preserves local edits and suppresses downloads until enabled again',async()=>{
  const a=harness(),b=harness({},[],a.cloud);
  await a.scan('a','b');
  await a.settings('enable');await b.settings('enable');
  await b.settings('pause');
  await b.send('editBubble',{id:'b',patch:{name:'Local'}});
  await a.send('editBubble',{id:'a',patch:{name:'Remote'}});
  await b.send('start');
  assert.equal(b.db.map.bubbles.a.name,'a');
  assert.equal(a.cloud['b:b'][1].name,'b');
  await b.settings('enable');await a.settings('retry');
  assert.equal(a.db.map.bubbles.b.name,'Local');
  assert.equal(b.db.map.bubbles.a.name,'Remote');
});

test('Quota failure keeps the latest local revision for retry after a worker restart',async()=>{
  const h=harness();
  await h.scan('a');
  await h.settings('enable');
  h.sync.set=async()=>{throw Error('QUOTA_BYTES')};
  await h.send('editBubble',{id:'a',patch:{description:'keep'}});
  assert.ok(h.db.syncIssue);
  assert.equal(h.db.map.bubbles.a.description,'keep');
  const restarted=harness(structuredClone(h.db),[],h.cloud);
  await restarted.send('start');
  assert.equal(restarted.cloud['b:a'][1].description,'keep');
  assert.equal(restarted.db.syncIssue,'');
});

test('JSON migration preserves local notes, rejects unsafe URLs and can be rolled back',async()=>{
  const old=harness(),dest=harness();
  await old.scan('a','b');
  const id=await classify(old);
  await dest.scan('a','c');
  await dest.send('editBubble',{id:'a',patch:{description:'Original'}});
  const before=structuredClone(dest.db.map);
  const file={format:'Orbit-1',map:structuredClone(old.db.map)};
  await dest.settings('import',{file});
  assert.equal(dest.db.map.bubbles.a.group,id);
  assert.equal(dest.db.map.bubbles.a.description,'Original');
  assert.ok(dest.db.map.bubbles.b && dest.db.map.bubbles.c);
  const merged=structuredClone(dest.db.map);
  file.map.bubbles.a.url='https://example.org/c/a';
  await assert.rejects(dest.settings('import',{file}));
  assert.deepEqual(dest.db.map,merged);
  await dest.settings('rollback');
  assert.deepEqual(dest.db.map,before);
});

test('Out-of-order records for a new group eventually restore membership',async()=>{
  const h=harness();
  await h.scan('a');
  const group=await classify(h);
  await h.settings('enable');
  const target=harness({},[],{'b:a':h.cloud['b:a']});
  await target.settings('enable');
  assert.equal(target.db.map.bubbles.a.group,'inbox');
  target.cloud['g:'+group]=h.cloud['g:'+group];
  await target.settings('retry');
  assert.equal(target.db.map.bubbles.a.group,group);
});

test('Connecting a second workspace preserves both sets of labels and resolves overlapping slots',async()=>{
  const a=harness(),b=harness({},[],a.cloud);
  await a.scan('x','a');
  await b.scan('y','a');
  const group=await classify(a);
  await a.send('editBubble',{id:'a',patch:{description:''}});
  await b.send('editBubble',{id:'a',patch:{description:'Home note'}});
  await b.send('newGroup',{name:'Home',color:'#998877'});
  const group2=Object.keys(b.db.map.groups).at(-1);
  await a.settings('enable');await b.settings('enable');await a.settings('retry');
  assert.equal(a.db.map.bubbles.a.group,group);
  assert.equal(a.db.map.bubbles.a.description,'Home note');
  assert.notEqual(a.db.map.bubbles.x.y,a.db.map.bubbles.y.y);
  assert.notEqual(a.db.map.groups[group].y,a.db.map.groups[group2].y);
  assert.deepEqual(a.db.map.bubbles,b.db.map.bubbles);
});

test('A newly discovered chat can replace a placeholder with its first real title',async()=>{
  const h=harness();
  await h.settings('enable');
  await h.send('scan',{items:[{url:url('a'),name:''}]});
  await h.scan('a');
  assert.equal(h.cloud['b:a'][1].name,'a');
});

const page = {origin:'https://chatgpt.com',frameId:0,tab:{id:1,windowId:1}};
test('An undecided installation stays local until a trusted UI choice is sent',async()=>{
  const h=harness();
  await h.scan('a');
  const first=await h.send('start');
  assert.equal(first.linked,undefined);
  assert.deepEqual(h.cloud,{});
  const saved=await h.send('firstSyncChoice',{enable:true},page);
  assert.equal(saved.linked,true);
  assert.ok(h.cloud['b:a']);
  assert.equal(h.db.backup.bubbles.a.name,'a');
  assert.equal((await harness(h.db,[],h.cloud).send('start')).linked,true);
});

test('A local-only choice survives restart and can be changed in settings',async()=>{
  const h=harness();
  await h.scan('a');
  await h.send('firstSyncChoice',{enable:false},page);
  const next=harness(h.db,[],h.cloud);
  assert.equal((await next.send('start')).linked,false);
  assert.deepEqual(h.cloud,{});
  await next.settings('enable');
  assert.equal(h.db.linked,true);
  assert.ok(h.cloud['b:a']);
});

test('Only the first choice across windows takes effect',async()=>{
  const h=harness();
  const other={...page,tab:{id:2,windowId:2}};
  const result=await Promise.all([
    h.send('firstSyncChoice',{enable:false},page),
    h.send('firstSyncChoice',{enable:true},other)
  ]);
  assert.deepEqual(result.map(x=>x.linked),[false,false]);
  assert.deepEqual(h.cloud,{});
});

test('Existing v1.1.0 decisions survive stale welcome messages',async()=>{
  for(const linked of [true,false]){
    const h=harness({linked});
    const result=await h.send('firstSyncChoice',{enable:!linked},page);
    assert.equal(result.linked,linked);
    assert.equal(h.db.backup,undefined);
  }
});

test('Invalid or embedded page choices do not enable sync',async()=>{
  const h=harness();
  await assert.rejects(h.send('firstSyncChoice',{enable:'yes'},page));
  await assert.rejects(h.send('firstSyncChoice',{enable:true},{...page,frameId:1}));
  assert.equal(h.db.linked,undefined);
  assert.deepEqual(h.cloud,{});
});

test('Replace preserves the original star, archives its URL and backs up the destination',async()=>{
  const h=harness();
  await h.scan('a','b');
  await classify(h);
  await h.send('move',{kind:'bubble',id:'a',x:23,y:-5});
  await h.send('editBubble',{id:'b',patch:{description:'Standalone note'}});
  const before=structuredClone(h.db.map);
  await h.send('replace',{id:'a',destination:'b'});
  const b=h.db.map.bubbles.b;
  for (const key of ['name','description','group','x','y']) assert.equal(b[key],before.bubbles.a[key]);
  assert.equal(b.url,url('b'));
  assert.equal(h.db.map.history.a.owner,'b');
  assert.equal(h.db.map.history.a.url,url('a'));
  assert.deepEqual(h.db.backup,before);
  await h.scan('a','b');
  assert.deepEqual(Object.keys(h.db.map.bubbles),['b']);
  assert.equal(h.db.map.bubbles.b.name,'Pilot');
  await h.settings('rollback');
  assert.deepEqual(h.db.map,before);
});

test('Viewing an older chat reuses the correct tab and keeps the current URL',async()=>{
  const h=harness({},[{id:3,url:url('a'),windowId:8},{id:4,url:url('b'),windowId:2}]);
  await h.send('start');
  await h.send('replace',{id:'a',destination:'b'});
  await h.send('open',{id:'b',historyId:'a'});
  assert.deepEqual(h.calls[0],['update',3,{active:true}]);
  await h.send('open',{id:'b'});
  assert.deepEqual(h.calls[2],['update',4,{active:true}]);
  h.tabs.length=0;
  await h.send('open',{id:'b',historyId:'a'});
  assert.equal(h.tabs[0].pendingUrl,url('a'));
  assert.equal(h.db.map.bubbles.b.url,url('b'));
});

test('Repeated replacement, merging histories and promoting a previous chat conserve unique IDs',async()=>{
  const h=harness();
  await h.scan('a','b','c','d');
  await h.send('replace',{id:'a',destination:'b'});
  await h.send('replace',{id:'c',destination:'d'});
  await h.send('replace',{id:'b',destination:'d'});
  assert.equal(h.db.map.history.b.name,'b');
  assert.equal(h.db.map.bubbles.d.name,'a');
  await h.send('replace',{id:'d',destination:'a',fromHistory:true});
  await h.scan('a','b','c','d');
  assert.deepEqual(Object.keys(h.db.map.bubbles),['a']);
  assert.deepEqual(Object.keys(h.db.map.history).sort(),['b','c','d']);
  assert.ok(Object.values(h.db.map.history).every(item=>item.owner==='a'));
  assert.equal(h.db.map.bubbles.a.url,url('a'));
});

test('History survives Chrome Sync, a restart, backup import and clearing a star',async()=>{
  const lab=harness(),home=harness({},[],lab.cloud);
  await lab.scan('a','b','c');
  await lab.settings('enable');
  await home.settings('enable');
  await lab.send('replace',{id:'a',destination:'b'});
  await lab.send('replace',{id:'b',destination:'c'});
  await home.settings('retry');
  const restart=harness(structuredClone(home.db),[],lab.cloud);
  await restart.scan('a','b','c');
  assert.deepEqual(restart.db.map.history,lab.db.map.history);
  const dest=harness();
  await dest.scan('a','b','c');
  await dest.settings('import',{file:{format:'Orbit-1',map:restart.db.map}});
  assert.deepEqual(dest.db.map.history,lab.db.map.history);
  assert.deepEqual(Object.keys(dest.db.map.bubbles),['c']);
  await home.send('remove',{id:'c'});
  await lab.settings('retry');
  await lab.scan('a','b','c');
  assert.deepEqual(lab.db.map.history,{});
  assert.deepEqual(lab.db.map.bubbles,{});
  assert.deepEqual(Object.keys(lab.db.map.hidden).sort(),['a','b','c']);
});

test('Old maps migrate without a history field and invalid history URLs are rejected',async()=>{
  const h=harness();
  await h.scan('a','b');
  delete h.db.map.history;
  await h.send('replace',{id:'a',destination:'b'});
  const file={format:'Orbit-1',map:structuredClone(h.db.map)};
  file.map.history.a.url='https://example.org/c/a';
  await assert.rejects(h.settings('import',{file}));
  assert.equal(h.db.map.history.a.url,url('a'));
});

test('A stale replacement, missing destination, self-link or unrelated history is rejected',async()=>{
  const h=harness();
  await h.scan('a','b','c');
  await assert.rejects(h.send('replace',{id:'a',destination:'a'}));
  await assert.rejects(h.send('replace',{id:'a',destination:'z'}));
  await assert.rejects(h.send('replace',{id:'a',destination:'b',expected:'stale'}));
  await h.send('replace',{id:'a',destination:'b'});
  const before=structuredClone(h.db.map);
  await assert.rejects(h.send('replace',{id:'c',destination:'a',fromHistory:true}));
  await assert.rejects(h.send('open',{id:'c',historyId:'a'}));
  assert.deepEqual(h.db.map,before);
});
