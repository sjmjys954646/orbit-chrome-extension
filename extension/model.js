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
      bubbles:{},hidden:{}, nextGroup:1};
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
      if (!c || own(map.hidden,c.id)) continue;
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
  return {inbox,own,conversation,initial,view,frame,clamp,level,zoom,freeSlot,assign,discover};
})();
