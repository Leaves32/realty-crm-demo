/* =====================================================================
   views/settings.js — language, where the data lives, reset
   (Stage 3 adds the Audit Log here.)
   ===================================================================== */
addStrings({
  'settings.title': ['Settings', '设置'],
  'settings.language': ['Language', '界面语言'],
  'settings.storage': ['Data storage', '数据存储'],
  'settings.storageText': ['Everything is stored in this browser with IndexedDB (database "{db}", version {v}). Nothing is sent to a server, and other people cannot see your changes.',
                           '所有数据都用 IndexedDB 保存在这个浏览器里（数据库 "{db}"，版本 {v}）。不会上传到服务器，别人也看不到你的改动。'],
  'settings.store': ['Store', '数据表'], 'settings.records': ['Records', '记录数'],
  'settings.migrated': ['Imported from the old version on {date}: {contacts} contacts, {deals} deals, {activities} activities.',
                        '已在 {date} 从旧版本导入数据：{contacts} 位客户、{deals} 笔交易、{activities} 条记录。'],
  'settings.reset': ['Reset sample data', '恢复初始示例'],
  'settings.resetText': ['Deletes everything in this browser and loads the original fictional sample data.', '清空这个浏览器里的所有数据，恢复成最初的虚构示例。'],
  'confirm.reset': ['Delete ALL current data and restore the sample data?', '确定要清空现在的所有数据，恢复成最初的示例吗？'],
  'toast.restored': ['Sample data restored', '已恢复成最初的示例数据']
});

// Extra cards that later stages add to this page
const SETTINGS_SECTIONS = [];

function renderSettings() {
  return `
    <div class="page-head"><div><h1>${t('settings.title')}</h1></div></div>
    <div class="grid-2">
      <div class="card">
        <div class="card-head"><h2>${t('settings.language')}</h2></div>
        <div class="segmented">
          <button class="${lang === 'en' ? 'on' : ''}" data-action="set-lang" data-lang="en">English</button>
          <button class="${lang === 'zh' ? 'on' : ''}" data-action="set-lang" data-lang="zh">中文</button>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>${t('settings.reset')}</h2></div>
        <p class="hint">${t('settings.resetText')}</p>
        <button class="btn danger" data-action="reset-data">${t('settings.reset')}</button>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h2>${t('settings.storage')}</h2></div>
      <p class="hint">${t('settings.storageText', { db: DB_NAME, v: DB_VERSION })}</p>
      <div id="storageInfo" class="small muted">…</div>
    </div>
    ${SETTINGS_SECTIONS.map(fn => fn()).join('')}`;
}

// Counting records is async (IndexedDB), so it fills in after the page is drawn
async function fillStorageInfo() {
  const box = $('#storageInfo');
  if (!box) return;
  const rows = [];
  for (const name of Object.keys(STORE_DEFS)) rows.push(`<tr><td>${name}</td><td class="num">${await DB.count(name)}</td></tr>`);
  const migrated = await DB.getMeta('migratedFromLocalStorage');
  if (!$('#storageInfo')) return;
  box.innerHTML = `
    <div class="table-card" style="max-width:360px;border:1px solid var(--line);border-radius:8px">
      <table><thead><tr><th>${t('settings.store')}</th><th class="num">${t('settings.records')}</th></tr></thead><tbody>${rows.join('')}</tbody></table>
    </div>
    ${migrated ? `<p>${t('settings.migrated', { ...migrated, date: formatDateTime(migrated.at) })}</p>` : ''}`;
}

on('click', 'set-lang', el => setLanguage(el.dataset.lang));
on('click', 'reset-data', async () => {
  if (!confirm(t('confirm.reset'))) return;
  await resetAllData();
  showToast(t('toast.restored'));
  go('#/dashboard');
});

addRoute('settings', { render: renderSettings, after: fillStorageInfo });
