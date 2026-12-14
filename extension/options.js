const byId = id => document.getElementById(id);
let linked = false;
let busy = false;

async function render() {
  const data = await chrome.storage.local.get(['map','linked','syncIssue','backup']);
  linked = Boolean(data.linked);
  const count = Object.keys(data.map?.bubbles || {}).length;
  const groups = Object.keys(data.map?.groups || {inbox:true}).length;
  byId('counts').textContent = '이 기기 · 그룹 ' + groups + '개 · 대화 ' + count + '개';
  byId('state').textContent = linked ? '사용 중' : '꺼짐';
  byId('toggle').textContent = linked ? '이 기기에서 끄기' : '동의하고 동기화 켜기';
  byId('toggle').disabled = busy;
  byId('retry').hidden = !linked;
  byId('previous').hidden = !data.backup;
  byId('rollback').disabled = linked || busy;
  byId('warning').textContent = data.syncIssue || '';
  byId('usage').textContent = '';
  if (linked) {
    const bytes = await chrome.storage.sync.getBytesInUse(null);
    byId('usage').textContent = 'Chrome 동기화 저장소 ' + (bytes/1024).toFixed(1) +
      ' / 100 KiB · 다른 기기에 반영되기까지 시간이 걸릴 수 있습니다.';
  }
}

async function run(type,extra={}) {
  if (busy) return;
  busy = true;
  byId('toggle').disabled = true;
  byId('notice').textContent = '처리 중…';
  try {
    const response = await chrome.runtime.sendMessage({type,...extra});
    if (!response?.ok) throw Error(response?.error || '다시 시도해 주세요.');
    const {syncIssue} = await chrome.storage.local.get('syncIssue');
    byId('notice').textContent = syncIssue || '이 기기에 적용했습니다.';
  } catch(error) {
    byId('notice').textContent = error.message;
  } finally {
    busy = false;
    await render();
  }
}

async function download(key) {
  const data = await chrome.storage.local.get(key);
  if (!data[key]) {
    byId('notice').textContent = '내보낼 지도가 없습니다.';
    return;
  }
  const blob = new Blob([JSON.stringify({format:'Orbit-1',map:data[key]},null,2)],{type:'application/json'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'Orbit-' + key + '-' + new Date().toISOString().replace(/[:.]/g,'-') + '.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}

byId('toggle').onclick = () => run(linked ? 'pause' : 'enable');
byId('retry').onclick = () => run('retry');
byId('export').onclick = () => download('map');
byId('oldFile').onclick = () => download('backup');
byId('rollback').onclick = () => {
  if (confirm('현재 지도와 이전 사본을 맞바꿀까요?')) run('rollback');
};
byId('discardBackup').onclick = () => {
  if (confirm('이 기기에 보관한 이전 사본을 삭제할까요?')) run('discardBackup');
};
byId('pick').onclick = () => byId('file').click();
byId('file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 12*1024*1024) throw Error('파일 크기를 확인하세요.');
    const data = JSON.parse(await file.text());
    if (confirm('이 파일을 현재 지도와 병합할까요? 연결 중이면 다른 기기에도 반영됩니다.')) {
      await run('import',{file:data});
    }
  } catch(error) {
    byId('notice').textContent = '파일을 읽을 수 없습니다. ' + error.message;
  }
};
chrome.storage.onChanged.addListener(render);
render();
