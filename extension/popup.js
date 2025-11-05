
const listEl = document.getElementById('list');
const refreshBtn = document.getElementById('refresh');
const flushBtn = document.getElementById('flush');
const backendInput = document.getElementById('backendUrl');
const saveBackend = document.getElementById('saveBackend');
const searchBox = document.getElementById('searchBox');
const searchBtn = document.getElementById('searchBtn');
const clearSearch = document.getElementById('clearSearch');

let lastFilter = null;

async function render(filter=null) {
  listEl.innerHTML = 'Loading...';
  chrome.runtime.sendMessage({ type: 'GET_ACC' }, (res) => {
    const acc = (res && res.acc) ? res.acc : {};
    listEl.innerHTML = '';
    let entries = Object.entries(acc).sort((a,b)=> b[1]-a[1]);
    if (filter) {
      // A2: exact website match with optional www.
      const clean = filter.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
      entries = entries.filter(([origin, seconds]) => origin === clean || origin === ('www.' + clean));
    }
    if (entries.length === 0) listEl.innerHTML = '<i>No tracked time yet.</i>';
    entries.forEach(([origin, seconds]) => {
      const div = document.createElement('div');
      div.className = 'entry';
      div.innerHTML = `<span>${origin}</span><span>${formatSecs(seconds)}</span>`;
      listEl.appendChild(div);
    });
  });
}

function formatSecs(s) {
  const h = Math.floor(s/3600); const m = Math.floor((s%3600)/60); const sec = s%60;
  return `${h}h ${m}m ${sec}s`;
}

refreshBtn.addEventListener('click', () => { lastFilter = null; searchBox.value=''; render(); });
flushBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'FLUSH_NOW' }, (res) => {
    if (res && res.ok) {
      alert('Flushed (local timer stopped). Backend URL should be configured.');
      render(lastFilter);
    }
  });
});

saveBackend.addEventListener('click', async () => {
  const url = backendInput.value.trim();
  await chrome.storage.local.set({ backendUrl: url + (url.endsWith('/') ? '' : '') + '/api/sessions/bulk' });
  alert('Saved backend URL');
});

chrome.storage.local.get('backendUrl', (v) => {
  if (v && v.backendUrl) backendInput.value = v.backendUrl.replace(/\/api\/sessions\/bulk$/, '');
});

searchBtn.addEventListener('click', () => {
  const v = searchBox.value.trim();
  if (!v) return alert('Type exact site like youtube.com');
  lastFilter = v;
  render(v);
});

clearSearch.addEventListener('click', () => {
  lastFilter = null; searchBox.value=''; render();
});

render();
