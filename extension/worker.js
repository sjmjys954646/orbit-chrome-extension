importScripts('model.js');
const {initial,conversation,discover,own,assign,inbox,clamp}=Orbit;
const chatTabs=()=>chrome.tabs.query({url:'https://chatgpt.com/*'});
const recentlyCreated=new Map();
let queue=Promise.resolve();
function serial(fn) {
  const result=queue.then(fn);
  queue=result.catch(e=>console.warn('Orbit',e.message));
  return result;
}
function cleanTitle(title='') {
  return title.replace(/^(ChatGPT\s*[-–—|]\s*)|(\s*[-–—|]\s*ChatGPT)$/gi,'').replace(/^ChatGPT$/i,'').trim();
}
async function refresh() {
  const tabs=await chatTabs();
  const items=tabs.map(t=>({url:t.url,name:cleanTitle(t.title)}));
  const {map=initial(),opened=[]}=await chrome.storage.local.get(['map','opened']);
  const ids=[...new Set(items.map(t=>conversation(t.url)?.id).filter(Boolean))].sort();
  const patch={};
  if (discover(map,items)) patch.map=map;
  if (JSON.stringify(ids)!==JSON.stringify(opened)) patch.opened=ids;
  if (Object.keys(patch).length) await chrome.storage.local.set(patch);
}
for (const event of [chrome.tabs.onRemoved,chrome.tabs.onReplaced,chrome.runtime.onStartup,chrome.runtime.onInstalled])
  event.addListener(()=>{serial(refresh)});
chrome.tabs.onUpdated.addListener((id,change)=>{
  if (change.url || change.title || change.status==='complete') serial(refresh);
});
const validPoint=p=>Number.isFinite(p.x)&&Number.isFinite(p.y);
async function handle(m,sender) {
  if (!sender.tab || sender.origin!=='https://chatgpt.com') throw Error('지원하지 않는 페이지');
  if (m.type==='start') {
    await refresh();
    return chrome.storage.local.get(null);
  }
  if (m.type==='view' || m.type==='frame') {
    const key=m.type;
    const prev=(await chrome.storage.local.get(key))[key]||Orbit[key];
    const next={...prev};
    for (const [k,v] of Object.entries(m.patch)) {
      if (k==='fold' && key==='frame') next.fold=!!v;
      else if (own(prev,k) && Number.isFinite(v)) next[k]= k==='z'?clamp(v,.18,2.8):v;
    }
    await chrome.storage.local.set({[key]:next});
    return;
  }
  const {map=initial()}=await chrome.storage.local.get('map');
  const b=map.bubbles[m.id], g=map.groups[m.id];
  switch (m.type) {
    case 'scan': if (!discover(map,m.items)) return; break;
    case 'open': {
      if (!b) throw Error('삭제된 버블입니다.');
      const targets=(await chatTabs()).filter(t=>conversation(t.pendingUrl||t.url)?.id===b.id);
      let t=targets.find(t=>t.id===sender.tab.id)||targets.find(t=>t.windowId===sender.tab.windowId)||targets[0];
      // A newly created tab may still expose only pendingUrl during a second click.
      if (!t && recentlyCreated.has(b.id)) {
        const pending=await chrome.tabs.get(recentlyCreated.get(b.id)).catch(()=>null);
        if (pending && conversation(pending.pendingUrl||pending.url)?.id===b.id) t=pending;
        else recentlyCreated.delete(b.id);
      }
      if (t) {
        await chrome.tabs.update(t.id,{active:true});
        await chrome.windows.update(t.windowId,{focused:true});
      } else {
        const created=await chrome.tabs.create({windowId:sender.tab.windowId,url:b.url,active:true});
        recentlyCreated.set(b.id,created.id);
      }
      return;
    }
    case 'newGroup': {
      const id=crypto.randomUUID();
      const n=map.nextGroup++;
      map.groups[id]={id,name:m.name,color:m.color,x:((n-1)%3+1)*590,y:Math.floor((n-1)/3)*420};
      await chrome.storage.local.set({map,view:{x:map.groups[id].x,y:map.groups[id].y+45,z:.95}});
      return;
    }
    case 'editGroup': if (!g) return; Object.assign(g,m.patch); break;
    case 'deleteGroup':
      if (!g || m.id===inbox) return;
      for (const item of Object.values(map.bubbles)) if (item.group===g.id) assign(map,item,inbox);
      delete map.groups[g.id]; break;
    case 'editBubble':
      if (!b) return;
      if (m.patch.name) Object.assign(b,{name:m.patch.name,named:true});
      if ('description' in m.patch) b.description=m.patch.description;
      if (m.patch.group) assign(map,b,m.patch.group);
      break;
    case 'move': {
      const obj=m.kind==='group'?g:b;
      if (!obj || !validPoint(m)) return;
      // Apply deltas to the latest coordinates so simultaneous drags compose.
      obj.x+=m.x; obj.y+=m.y; break;
    }
    case 'remove': if (!b) return; delete map.bubbles[b.id]; map.hidden[b.id]=true; break;
    case 'restore': map.hidden={}; break;
    default: throw Error('알 수 없는 작업');
  }
  await chrome.storage.local.set({map});
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  serial(()=>handle(m,sender)).then(data=>reply({ok:true,data}),e=>reply({ok:false,error:e.message}));
  return true;
});
