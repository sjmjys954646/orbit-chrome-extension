// World coordinates are group origins plus stable member offsets.
const Orbit = (() => {
  const inbox = 'inbox';
  const own = (obj, key) => Object.hasOwn(obj, key);
  function conversation(raw) {
    try {
      const u = new URL(raw);
      if (u.origin !== 'https://chatgpt.com') return null;
      const m = u.pathname.match(/^\/(?:g\/[\w-]+\/)?c\/([\w-]{1,160})\/?$/);
      if (!m || m[1] in Object.prototype) return null;
      return {id:m[1], url:u.origin + u.pathname.replace(/\/$/, '')};
    } catch { return null; }
  }
  function initial() {
    return {groups:{inbox:{id:inbox,name:'미분류',color:'#92c6ff',x:0,y:0}},
      bubbles:{},history:{},hidden:{}, nextGroup:1};
  }
  const view = {x:0,y:66,z:0.94};
  const frame = {right:18,bottom:22,w:400,h:315,fold:false};
  const clamp = (n,a,b) => Math.min(b,Math.max(a,n));
  const level=z=>z<.66?'group':z<1.32?'bubble':'detail';
  function zoom(view,factor,px,py){
    const z=clamp(view.z*factor,.18,2.8);
    return {x:view.x+px*(1/view.z-1/z),y:view.y+py*(1/view.z-1/z),z};
  }
  function freeSlot(map,group) {
    const points = Object.values(map.bubbles).filter(b=>b.group===group);
    for (let i=0;;i++) {
      const x = [0,-160,160][i%3], y = 72+Math.floor(i/3)*85;
      if (points.every(p=>Math.abs(p.x-x)>=150 || Math.abs(p.y-y)>=80)) return {x,y};
    }
  }
  function assign(map,b,group) {
    if (!own(map.groups,group) || b.group===group) return;
    Object.assign(b,freeSlot(map,group),{group});
  }
  function discover(map,items) {
    let changed=false;
    for (const item of items) {
      const c=conversation(item.url);
      if (!c || own(map.hidden,c.id) || map.history?.[c.id]) continue;
      const title=String(item.name||'').trim().slice(0,300);
      let b=map.bubbles[c.id];
      if (!b) {
        b=map.bubbles[c.id]={...c, ...freeSlot(map,inbox),group:inbox,name:title||'제목 없는 대화',description:'',named:false};
        changed=true;
      } else if (!b.named && title && b.name!==title) {
        b.name=title; changed=true;
      }
    }
    return changed;
  }
  function past(map,id) {
    return Object.values(map.history || {}).filter(item=>item.owner===id)
      .sort((a,b)=>b.archivedAt-a.archivedAt || a.id.localeCompare(b.id));
  }

  // Every conversation has one storage key. On replacement the old active
  // record becomes a history record and the destination inherits the workspace.
  function replace(map,sourceId,destinationId,fromHistory=false) {
    const source = map.bubbles[sourceId];
    const target = fromHistory ? map.history?.[destinationId] : map.bubbles[destinationId];
    if (!source || !target || sourceId===destinationId ||
        (fromHistory && target.owner!==sourceId)) {
      throw Error('대화 목록이 변경되었습니다. 다시 선택하세요.');
    }
    const history = map.history ||= {};
    const incoming = past(map,destinationId);
    const previous = past(map,sourceId);
    const now = Math.max(Date.now(),(previous[0]?.archivedAt || 0)+1,
      (incoming[0]?.archivedAt || 0)+1);
    for (const item of previous) item.owner = destinationId;
    delete history[destinationId];
    history[sourceId] = {id:sourceId,url:source.url,name:source.activeTitle || source.name,
      owner:destinationId,archivedAt:now};
    delete map.bubbles[sourceId];
    map.bubbles[destinationId] = {...source,id:destinationId,url:target.url,
      activeTitle:target.activeTitle || target.name,named:true,changedAt:now};
  }

  return {inbox,own,conversation,initial,view,frame,clamp,level,zoom,freeSlot,assign,discover,past,replace};
})();
