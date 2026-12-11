(() => {
  const landmark='aside,nav,[role="navigation"],[data-testid="sidebar"],[data-testid="sidebar-container"],#stage-slideover-sidebar,#stage-sidebar-tiny-bar';
  let timer=0,lastURL='',seen=new Map();
  function visible(el,region) {
    if(el.checkVisibility && !el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return false;
    if(region.closest('[inert],[hidden],[aria-hidden="true"]') || getComputedStyle(el).visibility==='hidden')return false;
    const r=el.getBoundingClientRect(),s=region.getBoundingClientRect();
    return r.width>0 && r.height>0 && r.right>Math.max(s.left,0) &&
      r.left<Math.min(s.right,innerWidth) && r.bottom>Math.max(s.top,0) && r.top<Math.min(s.bottom,innerHeight);
  }
  async function scan(){
    timer=0;
    if(!chrome.runtime?.id || document.hidden)return;
    if(location.href!==lastURL){
      lastURL=location.href;document.dispatchEvent(new Event('orbit-location'));
    }
    const changed=new Map();
    for(const region of document.querySelectorAll(landmark)){
      if(region.closest('main,article,[role="main"]'))continue;
      for(const a of region.querySelectorAll('a[href*="/c/"]')){
        const c=Orbit.conversation(a.href);
        if(!c || !visible(a,region))continue;
        const name=(a.innerText||a.getAttribute('aria-label')||a.title||'').trim().slice(0,300);
        if(seen.get(c.id)!==name)changed.set(c.id,{url:c.url,name});
      }
    }
    if(changed.size){
      try {
        const result=await chrome.runtime.sendMessage({type:'scan',items:[...changed.values()]});
        if(result?.ok)for(const [id,item] of changed)seen.set(id,item.name);
      }catch{/* Old content scripts become inactive after an extension reload. */}
    }
  }
  function schedule(){if(!timer)timer=setTimeout(scan,220)}
  new MutationObserver(records=>{
    if(location.href!==lastURL || records.some(r=>!(r.target.parentElement?.closest('main,article,[role="main"]'))))schedule();
  }).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['href','aria-hidden','hidden']});
  document.addEventListener('scroll',schedule,{capture:true,passive:true});
  document.addEventListener('orbit-rescan',()=>{seen.clear();schedule()});
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('resize',schedule);window.addEventListener('popstate',schedule);
  schedule();
})();
