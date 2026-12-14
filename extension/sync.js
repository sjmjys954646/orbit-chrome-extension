// One Chrome Sync item per group or conversation. The local replica keeps
// revisions for offline writes, removals and out-of-order sync notifications.
const Workspace = (() => {
  const local = chrome.storage.local;
  const remote = chrome.storage.sync;
  const groupKey = id => 'g:' + id;
  const bubbleKey = id => 'b:' + id;
  const isRecord = key => /^[gb]:[\w-]{1,160}$/.test(key);
  const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
  const validId = id => typeof id === 'string' && /^[\w-]{1,160}$/.test(id) && !(id in Object.prototype);
  const validText = (text,limit) => typeof text === 'string' && text.length <= limit;
  const invalid = () => { throw Error('지도 데이터 형식을 확인하세요.'); };

  function checkItem(key,value) {
    const id = key.slice(2);
    if (!validId(id)) invalid();
    if (value === null && key !== 'g:inbox') return;
    if (key.startsWith('b:') && value === false) return;
    if (key.startsWith('b:') && value?.owner !== undefined) {
      const c = Orbit.conversation(value.url);
      if (!c || c.id!==id || c.url!==value.url || value.id!==id ||
          !validId(value.owner) || value.owner===id || !validText(value.name,300) ||
          !Number.isSafeInteger(value.archivedAt) || value.archivedAt<=0 ||
          value.archivedAt>8640000000000000 || value.group!==undefined) invalid();
      return;
    }
    if (!value || value.id !== id || !validText(value.name,300) ||
        !Number.isFinite(value.x) || !Number.isFinite(value.y) ||
        Math.abs(value.x)>1e10 || Math.abs(value.y)>1e10) invalid();
    if (key.startsWith('g:')) {
      if (!/^#[0-9a-f]{6}$/i.test(value.color)) invalid();
    } else {
      if (value.activeTitle !== undefined && !validText(value.activeTitle,300)) invalid();
      if (value.changedAt !== undefined && (!Number.isSafeInteger(value.changedAt) ||
          value.changedAt<=0 || value.changedAt>8640000000000000)) invalid();
      const c = Orbit.conversation(value.url);
      if (!c || c.id !== id || c.url !== value.url || !validId(value.group) ||
          !validText(value.description,2000) || typeof value.named !== 'boolean') invalid();
    }
  }

  function validateMap(map) {
    if (!map?.groups?.inbox || !map.bubbles || !map.hidden ||
        !Number.isSafeInteger(map.nextGroup) || map.nextGroup < 1) invalid();
    const clean = Orbit.initial();
    clean.nextGroup = map.nextGroup;
    for (const [id,g] of Object.entries(map.groups)) {
      if (!g) invalid();
      checkItem(groupKey(id),g);
      clean.groups[id] = {id,name:g.name,color:g.color,x:g.x,y:g.y};
    }
    for (const [id,b] of Object.entries(map.bubbles)) {
      if (!b || b.owner!==undefined) invalid();
      checkItem(bubbleKey(id),b);
      if (!Object.hasOwn(clean.groups,b.group)) invalid();
      clean.bubbles[id] = {id,url:b.url,x:b.x,y:b.y,group:b.group,name:b.name,
        description:b.description,named:b.named};
      if (b.activeTitle) clean.bubbles[id].activeTitle=b.activeTitle;
      if (b.changedAt) clean.bubbles[id].changedAt=b.changedAt;
    }
    for (const [id,item] of Object.entries(map.history || {})) {
      if (!item?.owner || clean.bubbles[id] || !Object.hasOwn(clean.bubbles,item.owner)) invalid();
      checkItem(bubbleKey(id),item);
      clean.history[id]={id,url:item.url,name:item.name,owner:item.owner,archivedAt:item.archivedAt};
    }
    for (const id of Object.keys(map.hidden)) {
      if (!validId(id) || clean.bubbles[id] || clean.history[id]) invalid();
      clean.hidden[id] = true;
    }
    return clean;
  }

  // An unclassified auto-discovery must never override a curated workspace.
  function priority(item) {
    if (item === null) return 4;
    if (item.owner) return item.archivedAt;
    if (item.changedAt) return item.changedAt;
    if (item.id === 'inbox' && item.color && equal(item,Orbit.initial().groups.inbox)) return 0;
    if (item.color) return 1;
    return (item.group !== 'inbox' ? 2 : 0) + (item.named || item.description ? 1 : 0);
  }
  function entries(map) {
    const result = {};
    for (const [id,g] of Object.entries(map.groups)) result[groupKey(id)] = g;
    for (const [id,b] of Object.entries(map.bubbles)) result[bubbleKey(id)] = b;
    for (const [id,item] of Object.entries(map.history || {})) result[bubbleKey(id)] = item;
    for (const id of Object.keys(map.hidden)) result[bubbleKey(id)] = null;
    return result;
  }

  function recordChanges(replica,before,after,automatic=false) {
    const old = entries(before);
    const next = entries(after);
    const stamp = Math.max(Date.now(),replica.clock+1);
    for (const key of new Set([...Object.keys(old),...Object.keys(next)])) {
      if (equal(old[key],next[key])) continue;
      const value = Object.hasOwn(next,key) ? next[key] : key.startsWith('b:') ? false : null;
      const previous = replica.items[key];
      if (automatic && previous && previous[1] !== false) {
        // Replace a placeholder once a freshly opened chat receives a title.
        if (previous[1]?.name === '제목 없는 대화' && value?.name && !value.named) {
          replica.items[key] = [previous[0],{...previous[1],name:value.name}];
        }
        continue;
      }
      const revision = automatic && !previous ? 0 : stamp;
      replica.items[key] = [revision,value];
      replica.clock = Math.max(replica.clock,revision);
    }
  }

  function seed(map) {
    const replica = {items:{},clock:4};
    for (const [key,item] of Object.entries(entries(map))) {
      const revision = priority(item);
      replica.items[key] = [revision,item];
      replica.clock = Math.max(replica.clock,revision);
    }
    return replica;
  }

  function renderMap(replica,oldMap) {
    const map = Orbit.initial();
    map.nextGroup = oldMap.nextGroup;
    for (const [key,[,value]] of Object.entries(replica.items)) {
      if (key.startsWith('g:') && value) map.groups[value.id] = {...value};
    }
    for (const [key,[,value]] of Object.entries(replica.items).sort()) {
      if (!key.startsWith('b:') || value === false) continue;
      if (value === null) {
        map.hidden[key.slice(2)] = true;
        continue;
      }
      if (value.owner) {
        map.history[value.id] = {...value};
        continue;
      }
      const b = {...value};
      // A membership record can arrive before its group. Keep the original
      // reference in the replica until all parts have arrived.
      if (!map.groups[b.group]) Orbit.assign(map,b,Orbit.inbox);
      map.bubbles[b.id] = b;
    }
    // Older devices can receive a replacement before its destination.
    // The complete record stays in the replica until the owner arrives.
    for (const item of Object.values(map.history)) {
      const seen = new Set([item.id]);
      while (map.history[item.owner] && !seen.has(item.owner)) {
        seen.add(item.owner);
        item.owner = map.history[item.owner].owner;
      }
      if (!map.bubbles[item.owner]) {
        delete map.history[item.id];
        map.hidden[item.id] = true;
      }
    }
    map.nextGroup = Math.max(map.nextGroup,Object.keys(map.groups).length);
    return map;
  }

  // A second installation may already have conversations or groups in slots
  // used by the first one. Only shift incoming local records missing in Sync.
  function placeNewItems(replica,data) {
    const occupied = new Set();
    function position(key,item) {
      const scope = key.startsWith('g:') ? 'groups' : 'members:' + item.group;
      return scope + ':' + item.x + ':' + item.y;
    }
    for (const [key,record] of Object.entries(data)) {
      if (!isRecord(key) || !record[1] || record[1].owner) continue;
      const effective = replica.items[key][1];
      if (effective && !effective.owner) occupied.add(position(key,effective));
    }
    for (const [key,record] of Object.entries(replica.items)) {
      const item = record[1];
      if (data[key] || !item || item.owner) continue;
      while (occupied.has(position(key,item))) {
        item.y += key.startsWith('g:') ? 420 : 85;
      }
      occupied.add(position(key,item));
    }
  }

  function choose(a,b) {
    if (!a) return b;
    if (!b) return a;
    // Before either device has a revision history, prefer an established
    // classification and fill empty labels/notes from the other device.
    if (a[0] <= 4 && b[0] <= 4 && a[1]?.group && b[1]?.group) {
      const localTitle = a[1].name !== '제목 없는 대화' && b[1].name === '제목 없는 대화';
      const [winner,other] = a[0] > b[0] || (a[0] === b[0] && localTitle) ? [a,b] : [b,a];
      const item = {...winner[1]};
      if (!item.named && other[1].named) Object.assign(item,{name:other[1].name,named:true});
      if (!item.description) item.description = other[1].description;
      return [priority(item),item];
    }
    if (a[0] === b[0] && a[1]?.name === '제목 없는 대화' && b[1]?.name && !a[1].named) return b;
    if (a[0] !== b[0]) return a[0] > b[0] ? a : b;
    return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
  }

  async function reconcile() {
    const {linked,replica,map=Orbit.initial(),syncIssue} =
      await local.get(['linked','replica','map','syncIssue']);
    if (!linked || !replica) return;
    try {
      const data = await remote.get(null);
      for (const [key,record] of Object.entries(data)) {
        if (!isRecord(key)) continue;
        if (!Array.isArray(record) || record.length !== 2 ||
            !Number.isSafeInteger(record[0]) || record[0] < 0) invalid();
        checkItem(key,record[1]);
        replica.items[key] = choose(replica.items[key],record);
        replica.clock = Math.max(replica.clock,record[0]);
      }
      placeNewItems(replica,data);
      const merged = renderMap(replica,map);
      const patch = {};
      const upload = {};
      for (const [key,record] of Object.entries(replica.items)) {
        if (!equal(data[key],record)) upload[key] = record;
      }
      if (!equal(merged,map)) patch.map = merged;
      const saved = await local.get('replica');
      if (!equal(saved.replica,replica)) patch.replica = replica;
      if (Object.keys(patch).length) await local.set(patch);
      if (Object.keys(upload).length) await remote.set(upload);
      if (syncIssue) await local.set({syncIssue:''});
    } catch (error) {
      const message = /quota|max.items|bytes/i.test(error.message)
        ? 'Chrome 동기화 한도 초과. 로컬에 저장했습니다. 메모나 항목 수를 줄인 뒤 다시 시도하세요.'
        : '동기화 대기 중입니다. 로컬 사본을 확인하고 다시 시도하세요. ' + error.message;
      if (message !== syncIssue) await local.set({syncIssue:message});
    }
  }

  async function save(patch,automatic=false) {
    if (!patch.map) return local.set(patch);
    const {linked,map=Orbit.initial(),replica} = await local.get(['linked','map','replica']);
    if (linked) {
      patch.replica = replica || seed(map);
      recordChanges(patch.replica,map,patch.map,automatic);
    }
    await local.set(patch);
    if (linked) await reconcile();
  }

  // Keep pre-existing personal edits in the destination. Fill in missing
  // classifications, labels and notes from the imported workspace.
  function mergeBackup(map,incoming) {
    for (const [id,g] of Object.entries(incoming.groups)) {
      if (!map.groups[id] || (id==='inbox' && priority(map.groups[id])===0)) map.groups[id] = g;
    }
    for (const [id,b] of Object.entries(incoming.bubbles)) {
      if (map.hidden[id] || map.history?.[id]) continue;
      const current = map.bubbles[id];
      if (!current) { map.bubbles[id] = b; continue; }
      if (b.changedAt && !current.changedAt && !current.named && current.group==='inbox' && !current.description) {
        map.bubbles[id]=b;
        continue;
      }
      if (current.group === 'inbox') Object.assign(current,{group:b.group,x:b.x,y:b.y});
      if (!current.named && b.named) Object.assign(current,{name:b.name,named:true});
      if (!current.description) current.description = b.description;
    }
    map.history ||= {};
    for (const [id,item] of Object.entries(incoming.history || {})) {
      if (map.history[id] || map.hidden[id] || !map.bubbles[item.owner]) continue;
      if (map.bubbles[id] && priority(map.bubbles[id])>0) continue;
      delete map.bubbles[id];
      map.history[id]=item;
    }
    for (const id of Object.keys(incoming.hidden)) {
      if (map.history[id]) continue;
      if (map.bubbles[id] && priority(map.bubbles[id])>0) continue;
      delete map.bubbles[id];
      map.hidden[id] = true;
    }
    map.nextGroup = Math.max(map.nextGroup,incoming.nextGroup,Object.keys(map.groups).length);
    return map;
  }

  async function settings(message) {
    const {map=Orbit.initial(),replica,linked,backup} =
      await local.get(['map','replica','linked','backup']);
    switch (message.type) {
      case 'enable': {
        if (!linked) {
          const next = replica || seed(map);
          if (replica) recordChanges(next,renderMap(next,map),map);
          await local.set({linked:true,replica:next,backup:map});
        }
        return reconcile();
      }
      case 'pause': return local.set({linked:false,syncIssue:''});
      case 'retry': return reconcile();
      case 'import': {
        if (message.file?.format !== 'Orbit-1') invalid();
        const incoming = validateMap(message.file.map);
        return save({backup:structuredClone(map),map:mergeBackup(map,incoming)});
      }
      case 'rollback':
        if (!backup || linked) throw Error('동기화를 끈 다음 복원하세요.');
        return local.set({map:backup,backup:map});
      case 'discardBackup': return local.remove('backup');
      default: throw Error('알 수 없는 설정');
    }
  }
  return {save,reconcile,settings,isRecord};
})();
