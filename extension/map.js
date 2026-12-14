(() => {
  const host=document.createElement('div');
  host.id='orbit-conversation-map';
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>${orbitCSS}</style>
  <section class="panel" aria-label="대화 미니맵">
    <header><span class="orbitIcon">◎</span><strong>Orbit</strong><small>대화 지도</small><span class="spacer"></span>
    <button class="settings" title="동기화 및 백업" aria-label="동기화 및 백업">⚙</button>
    <button class="plus" title="그룹 만들기" aria-label="그룹 만들기">＋</button>
    <button class="edit" title="편집 모드" aria-label="편집 모드" aria-pressed="false">✎</button>
    <button class="fold" title="접기" aria-label="접기">−</button></header>
    <div class="sky" tabindex="0" aria-label="대화 지도 탐색"><div class="world"></div></div>
    <footer><span class="level"></span><span class="spacer"></span><button class="minus" title="축소">−</button><span class="percent"></span><button class="zoom" title="확대">＋</button><button class="home" title="미분류로 이동">⌂</button></footer>
    <div class="tip" role="status" hidden></div><div class="grip nw" title="왼쪽 위로 크기 조절"></div><div class="grip se" title="크기 조절"></div>
    <form class="sheet" hidden></form>
    <section class="welcome" role="dialog" aria-labelledby="syncTitle" aria-describedby="syncInfo" hidden>
      <strong>◎ Orbit</strong>
      <h2 id="syncTitle">다른 기기에서도 이 지도를 쓸까요?</h2>
      <div id="syncInfo">
        <p>동의하면 현재·이전 대화 ID·주소·제목, 교체 시각, 메모, 그룹·좌표, 숨김 ID와 변경 정보를 Google의 Chrome 동기화 저장소에 전송합니다.</p>
        <p>같은 Google 계정으로 두 기기에서 Chrome 확장 프로그램 동기화와 Orbit 동기화를 켜세요. 열린 탭과 화면 설정은 기기별로 유지됩니다.</p>
      </div>
      <div class="choices">
        <button class="localOnly">이 기기에서만 사용</button>
        <button class="enableSync">동의하고 동기화 켜기</button>
      </div>
      <small role="status">나중에 ⚙ 설정에서 변경할 수 있습니다.</small>
    </section>
  </section><button class="launcher" hidden title="대화 지도 펼치기"><span class="orbitIcon">◎</span> Orbit</button>`;
  document.documentElement.append(host);
  const $=s=>root.querySelector(s);
  const sky=$('.sky'),world=$('.world'),sheet=$('.sheet');
  const {clamp}=Orbit;
  let map=Orbit.initial(),view={...Orbit.view},frame={...Orbit.frame},opened=new Set();
  let editing=false,drag=null,dirty=false,timer,animation,tipTimer,current='';
  function tip(msg) {
    clearTimeout(tipTimer); $('.tip').textContent=msg; $('.tip').hidden=false;
    tipTimer=setTimeout(()=>$('.tip').hidden=true,3400);
  }
  async function send(type,params={}) {
    try {
      const r=await chrome.runtime.sendMessage({type,...params});
      if (!r?.ok) throw Error(r?.error||'다시 시도해 주세요.');
      return r.data;
    } catch(e){tip('Orbit · '+e.message);throw e}
  }
  const welcome = $('.welcome');
  let initialized = false;
  let choiceMade = false;
  function updateWelcome() {
    const show = initialized && !choiceMade && !frame.fold && !document.hidden && document.hasFocus();
    welcome.hidden = !show;
    for (const child of $('.panel').children) {
      if (child !== welcome) child.inert = show;
    }
  }
  async function decide(event,enable) {
    if (!event.isTrusted || welcome.hidden || choiceMade) return;
    const buttons = welcome.querySelectorAll('button');
    for (const button of buttons) button.disabled = true;
    try {
      const result = await send('firstSyncChoice',{enable});
      accept(result);
      tip(result.syncIssue || (result.linked ? '자동 동기화를 켰습니다.' : '이 기기에만 저장합니다.'));
    } catch {
      welcome.querySelector('small').textContent = '저장에 실패했습니다. 다시 선택해 주세요.';
    } finally {
      for (const button of buttons) button.disabled = false;
    }
  }
  $('.localOnly').onclick = event => decide(event,false);
  $('.enableSync').onclick = event => decide(event,true);
  window.addEventListener('focus',updateWelcome);
  window.addEventListener('blur',updateWelcome);
  window.addEventListener('pageshow',updateWelcome);
  document.addEventListener('visibilitychange',updateWelcome);

  function layout() {
    const w=frame.fold?96:clamp(frame.w,Math.min(260,innerWidth),innerWidth);
    const h=frame.fold?40:clamp(frame.h,Math.min(190,innerHeight),innerHeight);
    Object.assign(host.style,{width:w+'px',height:h+'px',right:clamp(frame.right,0,innerWidth-w)+'px',bottom:clamp(frame.bottom,0,innerHeight-h)+'px'});
    $('.launcher').hidden=!frame.fold; $('.panel').hidden=frame.fold;
    updateWelcome();
  }
  function updateFrame(patch) {
    Object.assign(frame,patch);layout();return send('frame',{patch});
  }
  function node(kind,obj,x,y,color,detail,count) {
    const el=document.createElement('button');
    const status=obj.id===current?'current':opened.has(obj.id)?'open':'closed';
    el.className='node '+(kind==='group'?'group':status);
    el.dataset.kind=kind;el.dataset.id=obj.id;
    el.style.left=x+'px';el.style.top=y+'px';el.style.setProperty('--c',color);
    if (kind==='group' && view.z<.66) el.style.transform='translate(-50%,-50%) scale('+1/view.z+')';
    const label=document.createElement('span');label.className='copy';
    const name=document.createElement('span');name.className='name';name.textContent=obj.name;label.append(name);
    if (kind==='group') {
      const num=document.createElement('span');num.textContent=count;el.append(num);
    } else {
      const star=document.createElement('i');star.className='star';el.append(star);
      if(detail && obj.description){const desc=document.createElement('span');desc.className='desc';desc.textContent=obj.description;label.append(desc)}
    }
    el.append(label);
    if(obj.activeTitle){
      const mark=document.createElement('span');
      mark.className='historyMark';
      mark.textContent='↶';
      el.append(mark);
    }
    el.title=kind==='group'?obj.name+' · '+count+'개':obj.name+' · '+({current:'현재 탭',open:'열린 탭',closed:'닫힌 탭'})[status]+(obj.description?'\n'+obj.description:'');
    if(obj.activeTitle)el.title+='\n대표 대화 · '+obj.activeTitle+'\n우클릭으로 이전 대화 기록 보기';
    return el;
  }
  let raf=0;
  function render() {
    raf=0;
    current=Orbit.conversation(location.href)?.id||'';
    const {x,y,z}=view,overview=Orbit.level(z)==='group',detail=Orbit.level(z)==='detail';
    world.style.transform='scale('+z+') translate('+(-x)+'px,'+(-y)+'px)';
    const maxX=sky.clientWidth/(2*z)+200/z,maxY=sky.clientHeight/(2*z)+75/z;
    const visible=(a,b)=>Math.abs(a-x)<=maxX && Math.abs(b-y)<=maxY;
    const frag=document.createDocumentFragment();
    const members=new Map();
    for(const b of Object.values(map.bubbles)){
      if(!members.has(b.group)) members.set(b.group,[]);
      members.get(b.group).push(b);
    }
    for(const g of Object.values(map.groups)){
      const list=members.get(g.id)||[];
      let gx=g.x,gy=g.y;
      if(editing && drag?.moving && drag.kind==='group' && drag.id===g.id){gx+=drag.dx;gy+=drag.dy}
      let left=-78,right=78,top=-26,bottom=28;
      if(!overview){
        for(const b of list){
          let bx=b.x,by=b.y;
          if(editing && drag?.moving && drag.kind==='bubble' && drag.id===b.id){bx+=drag.dx;by+=drag.dy}
          left=Math.min(left,bx-78);right=Math.max(right,bx+78);
          top=Math.min(top,by-34);bottom=Math.max(bottom,by+34);
          if(visible(gx+bx,gy+by)) frag.append(node('bubble',b,gx+bx,gy+by,g.color,detail));
        }
        const halo=document.createElement('div');halo.className='halo';
        Object.assign(halo.style,{left:gx+left+'px',top:gy+top+'px',width:right-left+'px',height:bottom-top+'px'});
        halo.style.setProperty('--c',g.color);frag.prepend(halo);
      }
      if(visible(gx,gy)) frag.append(node('group',g,gx,gy,g.color,false,list.length));
    }
    world.replaceChildren(frag);
    $('.percent').textContent=Math.round(z*100)+'%';
    $('.level').textContent=editing?'편집 · 클릭하여 수정 / 끌어서 이동':overview?'그룹 보기':detail?'상세 보기':'대화 보기';
  }
  function draw(){if(!raf) raf=requestAnimationFrame(render)}
  function flush(){
    clearTimeout(timer);
    if(dirty){dirty=false;return send('view',{patch:{...view}})}
    return Promise.resolve();
  }
  function changed(){dirty=true;draw();clearTimeout(timer);timer=setTimeout(flush,110)}
  function zoomAt(factor,px=0,py=0){
    cancelAnimationFrame(animation);
    view=Orbit.zoom(view,factor,px,py);changed();
  }
  function focus(g){
    cancelAnimationFrame(animation);
    const from={...view},start=performance.now(),z=clamp(view.z*1.25,1,2.8);
    const tick=now=>{
      const t=clamp((now-start)/210,0,1),k=1-(1-t)**3;
      view={x:from.x+(g.x-from.x)*k,y:from.y+(g.y+36-from.y)*k,z:from.z+(z-from.z)*k};
      changed();if(t<1) animation=requestAnimationFrame(tick);
    };
    animation=requestAnimationFrame(tick);
  }
  sky.addEventListener('wheel',e=>{
    e.preventDefault();e.stopPropagation();if(drag)return;
    const r=sky.getBoundingClientRect();
    zoomAt(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?r.height:1),-500,500)*.0025),
      e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  },{passive:false});
  for(const bar of [$('header'),$('footer')]){
    bar.addEventListener('wheel',e=>{
      e.preventDefault();e.stopPropagation();
      if(!drag)zoomAt(Math.exp(-clamp(e.deltaY,-500,500)*.0025));
    },{passive:false});
  }
  async function activate(kind,id){
    if(editing) return editor(kind,id);
    if(kind==='group'){if(map.groups[id])focus(map.groups[id]);return}
    await flush();await send('open',{id});
  }
  sky.oncontextmenu=e=>{const n=e.target.closest('.node');if(n){e.preventDefault();editor(n.dataset.kind,n.dataset.id)}};
  sky.onclick=e=>{const n=e.target.closest('.node');if(e.detail===0 && n)activate(n.dataset.kind,n.dataset.id)};
  function pointerStart(e,target,type){
    if(e.button!==0 || drag)return;
    cancelAnimationFrame(animation);
    const n=type==='sky'?e.target.closest('.node'):null;
    const r=host.getBoundingClientRect();
    drag={type,id:n?.dataset.id,kind:n?.dataset.kind,sx:e.clientX,sy:e.clientY,dx:0,dy:0,
      vx:view.x,vy:view.y,z:view.z,left:r.left,top:r.top,w:r.width,h:r.height,pointer:e.pointerId};
    target.setPointerCapture(e.pointerId);e.preventDefault();
  }
  sky.onpointerdown=e=>pointerStart(e,sky,'sky');
  $('header').onpointerdown=e=>{if(!e.target.closest('button'))pointerStart(e,$('header'),'window')};
  for (const corner of ['nw','se']) {
    const grip=$('.'+corner);
    grip.onpointerdown=e=>pointerStart(e,grip,corner==='nw'?'resizeNW':'resize');
  }
  root.addEventListener('pointermove',e=>{
    const d=drag;if(!d||e.pointerId!==d.pointer)return;
    const dx=e.clientX-d.sx,dy=e.clientY-d.sy;
    if(!d.moving && Math.hypot(dx,dy)<4)return;
    d.moving=true;d.dx=dx/d.z;d.dy=dy/d.z;
    if(d.type==='sky'){
      if(!d.id){view.x=d.vx-d.dx;view.y=d.vy-d.dy;dirty=true}
      draw();
    }else{
      if(d.type==='window'){
        frame.right=clamp(innerWidth-d.left-d.w-dx,0,innerWidth-d.w);
        frame.bottom=clamp(innerHeight-d.top-d.h-dy,0,innerHeight-d.h);
      }else if(d.type==='resizeNW'){
        frame.w=clamp(d.w-dx,Math.min(260,d.left+d.w),d.left+d.w);
        frame.h=clamp(d.h-dy,Math.min(190,d.top+d.h),d.top+d.h);
        frame.right=innerWidth-d.left-d.w;frame.bottom=innerHeight-d.top-d.h;
      }else{
        frame.w=clamp(d.w+dx,Math.min(260,innerWidth-d.left),innerWidth-d.left);
        frame.h=clamp(d.h+dy,Math.min(190,innerHeight-d.top),innerHeight-d.top);
        frame.right=innerWidth-d.left-frame.w;frame.bottom=innerHeight-d.top-frame.h;
      }
      layout();draw();
    }
  });
  async function pointerEnd(e){
    const d=drag;if(!d || e.pointerId!==d.pointer)return;
    drag=null;draw();
    if(d.type!=='sky'){
      if(d.moving)await updateFrame({w:frame.w,h:frame.h,right:frame.right,bottom:frame.bottom});
    }else if(d.moving){
      if(d.id && editing && e.type!=='pointercancel')await send('move',{kind:d.kind,id:d.id,x:d.dx,y:d.dy});
      else if(!d.id)await flush();
    }else if(d.id && e.type!=='pointercancel')await activate(d.kind,d.id);
  }
  root.addEventListener('pointerup',pointerEnd);root.addEventListener('pointercancel',pointerEnd);
  $('.settings').onclick=()=>send('options');
  $('.plus').onclick=()=>editor('new');
  $('.edit').onclick=()=>{editing=!editing;$('.edit').setAttribute('aria-pressed',editing);draw();if(editing)tip('버블이나 그룹을 클릭해 편집하세요.')};
  $('.zoom').onclick=()=>zoomAt(1.25);$('.minus').onclick=()=>zoomAt(.8);
  $('.home').onclick=()=>focus(map.groups.inbox);
  $('.fold').onclick=()=>updateFrame({fold:true});$('.launcher').onclick=()=>updateFrame({fold:false});
  function control(parent,text,fn,style=''){
    const button=document.createElement('button');
    button.type='button';
    button.className=style;
    button.textContent=text;
    button.onclick=fn;
    parent.append(button);
    return button;
  }
  function line(parent,text,style=''){
    const item=document.createElement('div');
    item.className=style;
    item.textContent=text;
    parent.append(item);
    return item;
  }
  function screen(title,back){
    sheet.replaceChildren();
    sheet.onsubmit=e=>e.preventDefault();
    sheet.hidden=false;
    sheet.scrollTop=0;
    const bar=line(sheet,'','flowBar');
    control(bar,'‹ 뒤로',back);
    line(bar,title,'flowTitle');
    control(bar,'닫기',()=>sheet.hidden=true);
  }
  function targetLabel(item){
    const here=Orbit.conversation(location.href)?.id===item.id;
    const state=here?'현재 탭':opened.has(item.id)?'열린 탭':'닫힘';
    return state+' · '+(map.groups[item.group]?.name || '')+' · '+item.id.slice(-6);
  }
  function chooseConversation(source){
    screen('대화 교체',()=>editor('bubble',source.id));
    line(sheet,'“'+source.name+'”에서 이어갈 대화를 선택하세요.','flowText');
    const search=document.createElement('input');
    search.type='search';
    search.placeholder='대화 이름 또는 주소 검색';
    search.setAttribute('aria-label',search.placeholder);
    sheet.append(search);
    const results=line(sheet,'','targets');
    const here=Orbit.conversation(location.href)?.id;
    const rank=b=>b.id===here?0:opened.has(b.id)?1:2;
    const candidates=Object.values(map.bubbles).filter(b=>b.id!==source.id)
      .sort((a,b)=>rank(a)-rank(b) || a.name.localeCompare(b.name,'ko'));
    function list(){
      results.replaceChildren();
      const query=search.value.trim().toLowerCase();
      for(const item of candidates){
        if(![item.name,item.activeTitle,item.url].some(s=>s?.toLowerCase().includes(query)))continue;
        const button=control(results,item.name,()=>confirmSwitch(source,item,false),'target');
        line(button,targetLabel(item),'muted');
      }
      if(!results.childElementCount){
        line(results,query?'검색 결과가 없습니다.':'새 채팅에서 첫 메시지를 보내 대화 주소가 생긴 뒤 다시 열어 주세요.','muted');
      }
    }
    search.oninput=list;
    list();
    search.focus();
  }
  function pastConversations(source){
    screen('이전 대화 기록',()=>editor('bubble',source.id));
    line(sheet,'대표 대화 · '+(source.activeTitle || source.name),'flowText');
    const history=Orbit.past(map,source.id);
    for(const item of history){
      const row=line(sheet,'','historyRow');
      const info=line(row,'','historyInfo');
      line(info,item.name);
      const date=new Date(item.archivedAt).toLocaleString('ko-KR',{dateStyle:'medium',timeStyle:'short'});
      line(info,'교체일 '+date+' · '+item.id.slice(-6),'muted');
      control(row,'열기',async()=>{
        await flush();
        await send('open',{id:source.id,historyId:item.id});
        sheet.hidden=true;
      });
      control(row,'대표로',()=>confirmSwitch(source,item,true));
    }
  }
  function confirmSwitch(source,item,fromHistory){
    const back=()=>fromHistory?pastConversations(source):chooseConversation(source);
    screen(fromHistory?'대표 대화 변경':'교체 확인',back);
    line(sheet,source.activeTitle || source.name,'muted');
    line(sheet,'→ '+(item.activeTitle || item.name),'flowTitle');
    line(sheet,'기존 별의 이름·메모·그룹·위치를 유지합니다. 지금 대표 대화는 이전 기록에 남습니다.','flowText');
    if(fromHistory){
      line(sheet,'변경 전 지도를 로컬 사본으로 저장하며 기존 자동 사본은 교체됩니다.','muted');
    }else{
      const count=Orbit.past(map,item.id).length;
      line(sheet,'선택한 별은 지도에서 합쳐집니다. '+(count?'이전 기록 '+count+'개도 함께 옮깁니다. ':'')+
        '교체 전 지도를 로컬 사본으로 저장하며 기존 자동 사본은 교체됩니다.','muted');
      if(item.description)line(sheet,'선택한 별의 메모는 사본에만 남습니다. “'+item.description+'”','notice');
    }
    const error=line(sheet,'','notice');
    const confirm=control(sheet,fromHistory?'이 대화를 대표로 지정':'교체하기',async()=>{
      confirm.disabled=true;
      try {
        await send('replace',{id:source.id,destination:item.id,fromHistory,
          expected:JSON.stringify([source,item])});
        sheet.hidden=true;
        tip('대표 대화를 변경했습니다. 별을 클릭하면 열립니다.');
      } catch(e){
        error.textContent=e.message;
        confirm.disabled=false;
      }
    },'save apply');
  }
  function editor(kind,id){
    const isBubble=kind==='bubble',isNew=kind==='new';
    const obj=isNew?{name:'',color:'#bbaaff'}:(isBubble?map.bubbles[id]:map.groups[id]);
    if(!obj)return;
    sheet.replaceChildren();sheet.hidden=false;sheet.scrollTop=0;
    const heading=document.createElement('h3');heading.textContent=isNew?'그룹 만들기':isBubble?'대화 편집':'그룹 편집';sheet.append(heading);
    function field(tag,label,value){
      const wrap=document.createElement('label'),input=document.createElement(tag);
      wrap.textContent=label;input.value=value;wrap.append(input);sheet.append(wrap);return input;
    }
    let tools;
    if(isBubble){
      tools=line(sheet,'','actions');
      control(tools,'대화 교체',()=>chooseConversation(obj));
      const count=Orbit.past(map,id).length;
      if(count){
        control(tools,'이전 대화 기록 ('+count+')',()=>pastConversations(obj));
        line(sheet,'대표 대화 · '+(obj.activeTitle || obj.name),'muted');
      }
    }
    const name=field('input','이름',obj.name);name.required=true;name.maxLength=300;
    let desc,group,color;
    if(isBubble){
      desc=field('textarea','작업 메모',obj.description);desc.maxLength=2000;
      group=field('select','그룹','');
      for(const g of Object.values(map.groups))group.add(new Option(g.name,g.id));
      group.value=obj.group;
      const checkDraft=()=>{
        const dirty=name.value!==obj.name || desc.value!==obj.description || group.value!==obj.group;
        for(const button of tools.children){
          button.disabled=dirty;
          button.title=dirty?'편집 내용을 먼저 저장하세요.':'';
        }
      };
      for(const field of [name,desc,group])field.oninput=checkDraft;
    }else{color=field('input','그룹 색상',obj.color);color.type='color';color.value=obj.color}
    const row=document.createElement('div');row.className='actions';sheet.append(row);
    function action(text,cls,fn){
      const el=document.createElement('button');el.type='button';el.textContent=text;el.className=cls;el.onclick=fn;row.append(el);return el;
    }
    const save=action('저장','save',null);save.type='submit';
    action('취소','',()=>sheet.hidden=true);
    if(!isNew && (isBubble||id!=='inbox')){
      const remove=action(isBubble?'지도에서 제거':'그룹 삭제','danger',async()=>{
        if(!remove.dataset.confirm){remove.dataset.confirm='1';remove.textContent=isBubble?(Orbit.past(map,id).length?'기록 포함 제거':'제거 확인'):'미분류로 옮기고 삭제';return}
        await send(isBubble?'remove':'deleteGroup',{id});sheet.hidden=true;
      });
    }
    if(!isBubble && id==='inbox' && Object.keys(map.hidden).length){
      action('숨긴 대화 복구','',async()=>{await send('restore');await send('start');document.dispatchEvent(new Event('orbit-rescan'));sheet.hidden=true});
    }
    sheet.onsubmit=async e=>{
      e.preventDefault();const title=name.value.trim();if(!title){name.focus();return}
      save.disabled=true;
      try {
        if(isNew){await flush();await send('newGroup',{name:title,color:color.value})}
        else {
          const patch={};if(title!==obj.name)patch.name=title;
          if(isBubble){
            if(desc.value!==obj.description)patch.description=desc.value;
            if(group.value!==obj.group)patch.group=group.value;
          }else if(color.value!==obj.color)patch.color=color.value;
          await send(isBubble?'editBubble':'editGroup',{id,patch});
        }
        sheet.hidden=true;
      }finally{save.disabled=false}
    };
    name.focus();name.select();
  }
  root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')sheet.hidden=true});
  root.addEventListener('keyup',e=>e.stopPropagation());
  function accept(data){
    if(typeof data.linked === 'boolean') choiceMade = true;
    if('syncIssue' in data){
      $('.settings').textContent=data.syncIssue?'⚠':'⚙';
      $('.settings').title=data.syncIssue||'동기화 및 백업';
    }
    if(data.map)map=data.map;
    if(data.opened)opened=new Set(data.opened);
    if(data.view && !dirty && drag?.type!=='sky')view={...data.view};
    if(data.frame && !['window','resize','resizeNW'].includes(drag?.type))frame={...data.frame};
    layout();draw();
  }
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=='local')return;
    const relevant=Object.entries(changes).filter(([key])=>['map','opened','frame','view','syncIssue','linked'].includes(key));
    if(relevant.length)accept(Object.fromEntries(relevant.map(([k,v])=>[k,v.newValue])));
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else draw()});
  window.addEventListener('resize',()=>{layout();draw()});
  window.addEventListener('popstate',draw);
  document.addEventListener('orbit-location',draw);
  layout();
  send('start').then(data=>{
    initialized = true;
    accept(data);
  });
})();
