importScripts('model.js');
importScripts('sync.js');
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
  if (Object.keys(patch).length) await Workspace.save(patch,true);
}
for (const event of [chrome.tabs.onRemoved,chrome.tabs.onReplaced,chrome.runtime.onStartup,chrome.runtime.onInstalled])
  event.addListener(()=>{serial(refresh)});
chrome.tabs.onUpdated.addListener((id,change)=>{
  if (change.url || change.title || change.status==='complete') serial(refresh);
});
const validPoint=p=>Number.isFinite(p.x)&&Number.isFinite(p.y);
async function handle(m,sender) {
  if (sender.url === chrome.runtime.getURL('options.html')) return Workspace.settings(m);
  if (!sender.tab || sender.origin!=='https://chatgpt.com') throw Error('지원하지 않는 페이지');
  if (m.type==='firstSyncChoice') {
    if (typeof m.enable !== 'boolean' || sender.frameId !== 0) throw Error('잘못된 선택입니다.');
    // The worker queue serializes competing choices from multiple windows.
    // Presence of either boolean also covers decisions made in v1.1.0.
    const {linked} = await chrome.storage.local.get('linked');
    if (typeof linked !== 'boolean') {
      await Workspace.settings({type:m.enable ? 'enable' : 'pause'});
    }
    return chrome.storage.local.get(['linked','syncIssue']);
  }
  if (m.type==='options') return chrome.runtime.openOptionsPage();
  if (m.type==='start') {
    await refresh();
    await Workspace.reconcile();
    return chrome.storage.local.get(['map','opened','frame','view','linked','syncIssue']);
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
    case 'replace': {
      const destination=m.fromHistory ? map.history?.[m.destination] : map.bubbles[m.destination];
      if (m.expected && m.expected!==JSON.stringify([b,destination])) {
        throw Error('다른 창에서 별이 변경되었습니다. 편집 창을 다시 열어 주세요.');
      }
      const backup = structuredClone(map);
      Orbit.replace(map,m.id,m.destination,m.fromHistory===true);
      await Workspace.save({map,backup});
      return;
    }
    case 'open': {
      const entry = m.historyId ? map.history?.[m.historyId] : b;
      if (!entry || (m.historyId && entry.owner!==m.id) || !b) throw Error('삭제된 버블입니다.');
      const targets=(await chatTabs()).filter(t=>conversation(t.pendingUrl||t.url)?.id===entry.id);
      let t=targets.find(t=>t.id===sender.tab.id)||targets.find(t=>t.windowId===sender.tab.windowId)||targets[0];
      // A newly created tab may still expose only pendingUrl during a second click.
      if (!t && recentlyCreated.has(entry.id)) {
        const pending=await chrome.tabs.get(recentlyCreated.get(entry.id)).catch(()=>null);
        if (pending && conversation(pending.pendingUrl||pending.url)?.id===entry.id) t=pending;
        else recentlyCreated.delete(entry.id);
      }
      if (t) {
        await chrome.tabs.update(t.id,{active:true});
        await chrome.windows.update(t.windowId,{focused:true});
      } else {
        const created=await chrome.tabs.create({windowId:sender.tab.windowId,url:entry.url,active:true});
        recentlyCreated.set(entry.id,created.id);
      }
      return;
    }
    case 'newGroup': {
      const id=crypto.randomUUID();
      const n=map.nextGroup++;
      map.groups[id]={id,name:m.name,color:m.color,x:((n-1)%3+1)*590,y:Math.floor((n-1)/3)*420};
      await Workspace.save({map,view:{x:map.groups[id].x,y:map.groups[id].y+45,z:.95}});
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
    case 'remove':
      if (!b) return;
      for (const item of Orbit.past(map,b.id)) {
        delete map.history[item.id];
        map.hidden[item.id]=true;
      }
      delete map.bubbles[b.id];
      map.hidden[b.id]=true;
      break;
    case 'restore': map.hidden={}; break;
    default: throw Error('알 수 없는 작업');
  }
  await Workspace.save({map},m.type==='scan');
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  serial(()=>handle(m,sender)).then(data=>reply({ok:true,data}),e=>reply({ok:false,error:e.message}));
  return true;
});

chrome.storage.onChanged.addListener((changes,area)=>{
  if (area==='sync' && Object.keys(changes).some(Workspace.isRecord)) serial(Workspace.reconcile);
});
chrome.runtime.onStartup.addListener(()=>{serial(Workspace.reconcile)});
