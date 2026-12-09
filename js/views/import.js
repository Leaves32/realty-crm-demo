/* =====================================================================
   views/import.js — CSV import: upload → map columns → preview → dedupe
   ---------------------------------------------------------------------
   Importing is where messy data gets into a CRM, so real systems make it
   a careful, step-by-step screen:
     1. read the file (handles quotes, commas inside quotes, line breaks
        inside quotes, Excel's BOM, Windows line endings)
     2. MAP each column to a CRM field (guessed from English or Chinese
        headers — our own export re-imports cleanly)
     3. PREVIEW every row with problems flagged before anything is saved
     4. DUPLICATES: same phone or same email as an existing contact (or an
        earlier row) → you choose Merge / Skip / Create anyway
   Merge never overwrites what is already there: it fills empty fields,
   adds new tags and areas, and appends the notes.
   ===================================================================== */
addStrings({
  'imp.title': ['Import contacts', '导入客户'],
  'imp.sub': ['From a CSV file (Excel: File → Save As → CSV UTF-8).', '从 CSV 文件导入（Excel：文件 → 另存为 → CSV UTF-8）。'],
  'imp.step1': ['1. Choose a file', '1. 选择文件'],
  'imp.step2': ['2. Match the columns', '2. 对应列'],
  'imp.step3': ['3. Check the rows', '3. 检查每一行'],
  'imp.choose': ['Choose CSV file', '选择 CSV 文件'],
  'imp.sample': ['Try the sample file', '用示例文件试试'],
  'imp.downloadSample': ['Download sample CSV', '下载示例 CSV'],
  'imp.or': ['or paste CSV text:', '或者直接粘贴 CSV 内容：'],
  'imp.read': ['Read pasted text', '读取粘贴的内容'],
  'imp.file': ['File: {name} · {n} rows', '文件：{name} · 共 {n} 行'],
  'imp.startOver': ['Start over', '重新开始'],
  'imp.colInFile': ['Column in your file', '文件里的列'], 'imp.example': ['Example', '示例'], 'imp.field': ['CRM field', 'CRM 字段'],
  'imp.ignore': ['— Ignore this column —', '— 不导入这一列 —'],
  'imp.needName': ['Match one column to "Name" — it is required.', '请把某一列对应到“姓名”，这是必填的。'],
  'imp.row': ['Row', '行'], 'imp.status': ['Result', '结果'], 'imp.contact': ['Contact', '客户'], 'imp.issues': ['Notes', '说明'],
  'imp.st.new': ['New', '新建'], 'imp.st.dup': ['Duplicate', '重复'], 'imp.st.error': ['Cannot import', '无法导入'],
  'imp.err.name': ['No name', '没有姓名'],
  'imp.warn.email': ['Email looks wrong: "{v}" — it will be left empty', '邮箱格式不对：“{v}”，导入时会留空'],
  'imp.warn.value': ['Unknown {field} "{v}" — using {used}', '无法识别的{field}“{v}”，改用 {used}'],
  'imp.dupOf': ['Same {by} as {name}', '和 {name} 的{by}相同'],
  'imp.dupRow': ['Same {by} as row {row} of this file', '和本文件第 {row} 行的{by}相同'],
  'imp.by.phone': ['phone', '电话'], 'imp.by.email': ['email', '邮箱'],
  'imp.act.merge': ['Merge into existing', '合并到已有客户'], 'imp.act.skip': ['Skip', '跳过'], 'imp.act.create': ['Create anyway', '仍然新建'],
  'imp.mergeHint': ['Merge keeps what is already saved: it only fills empty fields, adds new tags and areas, and appends notes.',
                    '合并不会覆盖已有信息：只填空白字段、加上新标签和区域、把备注接在后面。'],
  'imp.summary': ['{create} new · {merge} merged · {skip} skipped · {error} cannot import', '新建 {create} · 合并 {merge} · 跳过 {skip} · 无法导入 {error}'],
  'imp.go': ['Import now', '开始导入'],
  'imp.done': ['Import finished: {create} new, {merge} merged, {skip} skipped.', '导入完成：新建 {create} 位，合并 {merge} 位，跳过 {skip} 位。'],
  'imp.empty': ['That file has no rows.', '文件里没有数据。'],
  'imp.importedNote': ['[Imported {date}] {text}', '[{date} 导入] {text}'],
  'imp.consentNote': ['Imported contacts start with no marketing consent unless the file has a consent column.', '导入的客户默认没有营销同意，除非文件里有“同意”这一列。']
});

/* ---------- 1. Parsing CSV ---------- */
function parseCsv(text) {
  text = text.replace(/^﻿/, '');                     // Excel's BOM
  const firstLine = text.split(/\r?\n/, 1)[0];
  const sep = (firstLine.match(/\t/g) || []).length > (firstLine.match(/,/g) || []).length ? '\t' : ',';
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }      // "" inside quotes = one "
      else if (ch === '"') quoted = false;
      else cell += ch;                                                 // commas and line breaks are kept
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const clean = rows.filter(r => r.some(c => c.trim() !== ''));
  return { headers: (clean[0] || []).map(h => h.trim()), rows: clean.slice(1) };
}

/* ---------- 2. Column mapping ---------- */
const IMPORT_FIELDS = ['name', 'phone', 'email', 'type', 'budget', 'areas', 'language', 'source', 'tags', 'notes', 'nextFollowUp', 'consentStatus'];
const FIELD_LABEL_KEYS = { name: 'f.name', phone: 'f.phone', email: 'f.email', type: 'f.type', budget: 'f.budget', areas: 'f.areas',
  language: 'f.language', source: 'f.source', tags: 'f.tags', notes: 'f.notes', nextFollowUp: 'f.followUp', consentStatus: 'cf.title' };
// Words that suggest a field, in English and Chinese (checked in this order)
const FIELD_HINTS = [
  ['email', ['email', 'e-mail', '邮箱', '邮件', '电邮']],
  ['phone', ['phone', 'mobile', 'cell', 'tel', '电话', '手机']],
  ['name', ['name', '姓名', '名字', '客户名']],
  ['type', ['type', '类型']],
  ['budget', ['budget', 'price', '预算', '价格']],
  ['areas', ['area', 'region', 'city', '区域', '地区']],
  ['language', ['language', 'lang', '语言']],
  ['source', ['source', '来源']],
  ['tags', ['tag', '标签']],
  ['notes', ['note', 'comment', 'remark', '备注', '说明']],
  ['nextFollowUp', ['follow', '跟进', '下次联系']],
  ['consentStatus', ['consent', '同意']]
];
function guessField(header, taken) {
  const h = header.toLowerCase();
  if (/wechat|微信/.test(h) && !/source|来源/.test(h)) return '';        // a WeChat ID is not a CRM field here
  // English hints must start a WORD ("Stage" must not match "tag"); Chinese hints can sit anywhere
  const tokens = h.split(/[^a-z\u4e00-\u9fff-]+/).filter(Boolean);
  const hit = w => /^[\x00-\x7f]+$/.test(w) ? tokens.some(x => x.startsWith(w)) : h.includes(w);
  for (const [field, words] of FIELD_HINTS) if (!taken.has(field) && words.some(hit)) return field;
  return '';
}

/* ---------- 3. Turning a raw row into a contact ---------- */
// Accept "Buyer", "buyer" or the Chinese label "买家"; otherwise fall back
function normalizeChoice(raw, allowed, fallback) {
  const v = String(raw || '').trim();
  if (!v) return { value: fallback };
  const hit = allowed.find(a => a.toLowerCase() === v.toLowerCase() || LABELS_ZH[a] === v);
  return hit ? { value: hit } : { value: fallback, unknown: v };
}
function parseMoney(raw) {
  const s = String(raw || '').replace(/[$,\s]|CAD/gi, '');
  const m = s.match(/^([\d.]+)([kKmM万]?)$/);
  if (!m) return 0;
  const mult = { k: 1e3, K: 1e3, m: 1e6, M: 1e6, '万': 1e4 }[m[2]] || 1;
  return Math.round(parseFloat(m[1]) * mult);
}
function splitList(raw) { return String(raw || '').split(/[;,，、|]/).map(s => s.trim()).filter(Boolean); }
function phoneKey(p) { const d = digits(p); return d.length >= 10 ? d.slice(-10) : ''; }
function formatPhone(p) { const d = phoneKey(p); return d ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : String(p || '').trim(); }

function buildRecord(cells, mapping) {
  const raw = {};
  mapping.forEach((field, i) => { if (field) raw[field] = (raw[field] ? raw[field] + ' ' : '') + (cells[i] || '').trim(); });
  const issues = [];
  const pick = (field, list, fallback) => {
    const r = normalizeChoice(raw[field], list, fallback);
    if (r.unknown) issues.push({ warn: true, text: t('imp.warn.value', { field: t(FIELD_LABEL_KEYS[field]), v: r.unknown, used: label(fallback) }) });
    return r.value;
  };
  let email = (raw.email || '').trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { issues.push({ warn: true, text: t('imp.warn.email', { v: email }) }); email = ''; }
  const areas = splitList(raw.areas).map(a => normalizeChoice(a, AREAS, '').value).filter(Boolean);
  const rec = {
    name: (raw.name || '').trim(), phone: formatPhone(raw.phone), email: email.toLowerCase(),
    type: pick('type', TYPES, 'Buyer'), budget: parseMoney(raw.budget), areas: [...new Set(areas)],
    language: pick('language', LANGUAGES, '中文'), source: pick('source', SOURCES, 'Website'),
    tags: splitList(raw.tags).map(tg => normalizeChoice(tg, SUGGESTED_TAGS, tg).value),
    notes: (raw.notes || '').trim(), nextFollowUp: /^\d{4}-\d{2}-\d{2}$/.test(raw.nextFollowUp || '') ? raw.nextFollowUp : '',
    consentStatus: raw.consentStatus ? normalizeChoice(raw.consentStatus, CONSENT_STATUSES, 'None').value : 'None'
  };
  if (!rec.name) issues.unshift({ error: true, text: t('imp.err.name') });
  return { rec, issues };
}

/* ---------- 4. Duplicate detection ---------- */
function findDuplicate(rec, earlierRows) {
  const pk = phoneKey(rec.phone), em = rec.email;
  for (const c of state.contacts) {
    if (pk && phoneKey(c.phone) === pk) return { contact: c, by: 'phone' };
    if (em && (c.email || '').toLowerCase() === em) return { contact: c, by: 'email' };
  }
  for (const r of earlierRows) {
    if (!r.rec.name) continue;
    if (pk && phoneKey(r.rec.phone) === pk) return { row: r.n, by: 'phone' };
    if (em && r.rec.email === em) return { row: r.n, by: 'email' };
  }
  return null;
}

/* ---------- Page state ---------- */
const importView = { fileName: '', headers: [], rows: [], mapping: [], actions: {} };
const SAMPLE_CSV = `Name,Phone,Email,Type,Budget,Preferred areas,Language,Source,Tags,Notes,WeChat ID
Nora Fang 方诺,604-555-0116,nora.fang@example.com,买家,"$1,050,000",Burnaby; Coquitlam,中文,微信,"First-time buyer, Needs Chinese","Met at a seminar. 想买两房公寓，最好靠近 SkyTrain。",nora_demo
Tom Becker,(604) 555-0117,tom.becker@example.com,Investor,1.6M,Surrey,English,Website,Investor,"Looking for a rental townhouse with a suite.",
Wendy Luo 罗雯,604-555-0118,wendy.luo@example,Seller,2200000,Richmond,中文,Referral,,"Email looks wrong — please check. 想卖列治文独立屋。",wendy_demo
Kevin Wang 王凯文,6045550101,,Buyer,,Burnaby,中文,WeChat,VIP,"Second phone call from the open house: prefers south-facing units.",
,604-555-0119,no.name@example.com,Buyer,800000,Surrey,English,Website,,"This row has no name, so it cannot be imported.",
Linda C.,604-555-0199,LINDA.CHEN@example.com,买家,,Richmond,中文,网站,School district,"Also asked about Richmond school catchments.",
Peter Chan 陈柏,604-555-0120,peter.chan@example.com,Buyer,900000,North Vancouver,English,Open House,,"Signed in at the open house.",
Peter Chan,604 555 0120,,Buyer,,,English,Open House,,"Same person entered twice by mistake.",`;

function analyse() {
  const out = [];
  importView.rows.forEach((cells, i) => {
    const n = i + 2;                                   // row 1 is the header line
    const { rec, issues } = buildRecord(cells, importView.mapping);
    const dup = rec.name ? findDuplicate(rec, out) : null;
    const status = !rec.name ? 'error' : dup ? 'dup' : 'new';
    const action = status === 'error' ? 'error' : status === 'new' ? 'create'
      : importView.actions[n] || (dup.contact ? 'merge' : 'skip');
    out.push({ n, rec, issues, dup, status, action });
  });
  return out;
}

function renderImport() {
  const v = importView;
  const head = `
    <div class="page-head">
      <div><h1>${t('imp.title')}</h1><div class="sub">${t('imp.sub')}</div></div>
      ${v.headers.length ? `<div class="page-actions"><button class="btn" data-action="imp-reset">${t('imp.startOver')}</button></div>` : ''}
    </div>`;
  if (!v.headers.length) return head + `
    <div class="card">
      <div class="card-head"><h2>${t('imp.step1')}</h2></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <label class="btn primary" style="cursor:pointer">⬆ ${t('imp.choose')}<input type="file" accept=".csv,.txt,text/csv" data-change="imp-file" hidden></label>
        <button class="btn" data-action="imp-sample">🧪 ${t('imp.sample')}</button>
        <a class="btn" href="sample-import.csv" download>${t('imp.downloadSample')}</a>
      </div>
      <p class="hint" style="margin-top:14px">${t('imp.or')}</p>
      <textarea id="impPaste" rows="5" style="width:100%;font-family:ui-monospace,monospace;font-size:12px" placeholder="Name,Phone,Email&#10;Jane Doe,604-555-0100,jane@example.com"></textarea>
      <div style="margin-top:8px"><button class="btn" data-action="imp-paste">${t('imp.read')}</button></div>
    </div>`;

  const rows = analyse();
  const count = k => rows.filter(r => r.action === k).length;
  const hasName = v.mapping.includes('name');
  return head + `
    <div class="card">
      <div class="card-head"><h2>${t('imp.step2')}</h2><span class="small muted">${esc(t('imp.file', { name: v.fileName, n: v.rows.length }))}</span></div>
      <div class="table-card" style="border:1px solid var(--line);border-radius:8px">
        <table>
          <thead><tr><th>${t('imp.colInFile')}</th><th>${t('imp.example')}</th><th>${t('imp.field')}</th></tr></thead>
          <tbody>${v.headers.map((h, i) => `
            <tr>
              <td class="first"><b>${esc(h || '(' + (i + 1) + ')')}</b></td>
              <td data-label="${t('imp.example')}" class="small muted">${esc(truncate((v.rows.find(r => (r[i] || '').trim()) || [])[i] || '', 40))}</td>
              <td data-label="${t('imp.field')}"><select data-change="imp-map" data-col="${i}">
                <option value="">${t('imp.ignore')}</option>
                ${IMPORT_FIELDS.map(f => `<option value="${f}" ${v.mapping[i] === f ? 'selected' : ''}>${esc(t(FIELD_LABEL_KEYS[f]))}</option>`).join('')}
              </select></td>
            </tr>`).join('')}</tbody>
        </table>
      </div>
      ${hasName ? '' : `<p class="small" style="color:var(--red);margin:8px 0 0">⚠ ${t('imp.needName')}</p>`}
    </div>
    ${hasName ? `
    <div class="card">
      <div class="card-head"><h2>${t('imp.step3')}</h2>
        <span class="small"><b>${t('imp.summary', { create: count('create'), merge: count('merge'), skip: count('skip'), error: count('error') })}</b></span></div>
      <p class="hint">${t('imp.mergeHint')} ${t('imp.consentNote')}</p>
      <div class="table-card" style="border:1px solid var(--line);border-radius:8px">
        <table>
          <thead><tr><th>${t('imp.row')}</th><th>${t('imp.contact')}</th><th>${t('imp.status')}</th><th>${t('imp.issues')}</th></tr></thead>
          <tbody>${rows.map(importRow).join('')}</tbody>
        </table>
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:12px">
        <button class="btn primary" data-action="imp-go" ${count('create') + count('merge') ? '' : 'disabled'}>${t('imp.go')}</button>
      </div>
    </div>` : ''}`;
}

function importRow(r) {
  const badge = { new: `<span class="badge s-Buy">${t('imp.st.new')}</span>`, dup: `<span class="badge" style="background:var(--amber-soft);color:var(--amber)">${t('imp.st.dup')}</span>`,
    error: `<span class="badge" style="background:var(--red-soft);color:var(--red)">${t('imp.st.error')}</span>` }[r.status];
  const notes = [...r.issues.map(i => `<div style="color:${i.error ? 'var(--red)' : 'var(--amber)'}">${i.error ? '✕' : '⚠'} ${esc(i.text)}</div>`)];
  if (r.dup) notes.push(`<div>🔁 ${r.dup.contact
    ? t('imp.dupOf', { by: t('imp.by.' + r.dup.by), name: `<a href="#/contacts/${r.dup.contact.id}">${esc(r.dup.contact.name)}</a>` })
    : esc(t('imp.dupRow', { by: t('imp.by.' + r.dup.by), row: r.dup.row }))}</div>`);
  const choice = r.status !== 'dup' ? '' : `
    <select data-change="imp-action" data-row="${r.n}" style="margin-top:4px">
      ${(r.dup.contact ? ['merge', 'skip', 'create'] : ['skip', 'create']).map(a => `<option value="${a}" ${r.action === a ? 'selected' : ''}>${t('imp.act.' + a)}</option>`).join('')}
    </select>`;
  return `
    <tr class="${r.status === 'error' || r.action === 'skip' ? 'row-disabled' : ''}">
      <td data-label="${t('imp.row')}" class="small muted">${r.n}</td>
      <td class="first"><b>${esc(r.rec.name || '—')}</b>
        <div class="small muted">${esc([r.rec.phone, r.rec.email].filter(Boolean).join(' · '))}</div>
        <div class="small">${typeBadge(r.rec.type)} ${esc(areaText(r.rec.areas))} ${tagChips(r.rec.tags)}</div></td>
      <td data-label="${t('imp.status')}">${badge}${choice}</td>
      <td data-label="${t('imp.issues')}" class="small">${notes.join('') || '<span class="muted">✓</span>'}</td>
    </tr>`;
}

function loadCsvText(text, fileName) {
  const { headers, rows } = parseCsv(text);
  if (!headers.length || !rows.length) { showToast(t('imp.empty')); return; }
  const taken = new Set();
  const mapping = headers.map(h => { const f = guessField(h, taken); if (f) taken.add(f); return f; });
  Object.assign(importView, { fileName, headers, rows, mapping, actions: {} });
  render();
}
on('change', 'imp-file', el => {
  const file = el.files[0];
  if (!file) return;
  const reader = new FileReader();                 // reads the file in the browser; nothing is uploaded
  reader.onload = () => loadCsvText(String(reader.result), file.name);
  reader.readAsText(file, 'utf-8');
});
on('click', 'imp-sample', () => loadCsvText(SAMPLE_CSV, 'sample-import.csv'));
on('click', 'imp-paste', () => loadCsvText($('#impPaste').value, 'pasted text'));
on('click', 'imp-reset', () => { Object.assign(importView, { fileName: '', headers: [], rows: [], mapping: [], actions: {} }); render(); });
on('change', 'imp-map', el => {
  const i = Number(el.dataset.col);
  if (el.value) importView.mapping = importView.mapping.map(f => (f === el.value ? '' : f));   // one column per field
  importView.mapping[i] = el.value;
  render();
});
on('change', 'imp-action', el => { importView.actions[el.dataset.row] = el.value; render(); });

/* ---------- 5. Doing the import ---------- */
function mergeInto(existing, rec) {
  const merged = { ...existing };
  ['phone', 'email', 'budget', 'nextFollowUp'].forEach(k => { if (!merged[k] && rec[k]) merged[k] = rec[k]; });   // fill blanks only
  merged.areas = [...new Set([...(existing.areas || []), ...rec.areas])];
  merged.tags = [...new Set([...(existing.tags || []), ...rec.tags])];
  if (rec.notes && !(existing.notes || '').includes(rec.notes)) {
    merged.notes = [existing.notes, t('imp.importedNote', { date: todayStr(), text: rec.notes })].filter(Boolean).join('\n');
  }
  return merged;
}

on('click', 'imp-go', async () => {
  const rows = analyse();
  const done = { create: [], merge: [], skip: 0 };
  for (const r of rows) {
    if (r.action === 'create') {
      const c = { id: uid('c'), ...r.rec, consentDate: r.rec.consentStatus === 'None' ? '' : todayStr(), consentMethod: '',
        ownerId: currentRole() === 'Agent' ? currentUserId() : AGENTS[0].id, createdAt: new Date().toISOString() };
      await saveRecord('contacts', c, { quiet: true });                   // one "import" entry in the audit log instead
      done.create.push(c.name);
    } else if (r.action === 'merge' && r.dup && r.dup.contact) {
      const existing = getContact(r.dup.contact.id);
      const before = { ...existing };
      Object.assign(existing, mergeInto(existing, r.rec));
      await saveRecord('contacts', existing, { before });                // logged field by field
      done.merge.push(existing.name);
    } else if (r.action === 'skip') done.skip++;
  }
  await Audit.add('import', 'contacts', '', importView.fileName, [
    { field: 'created', from: '', to: done.create.join(', ') || '—' }, { field: 'merged', from: '', to: done.merge.join(', ') || '—' }]);
  showToast(t('imp.done', { create: done.create.length, merge: done.merge.length, skip: done.skip }));
  Object.assign(importView, { fileName: '', headers: [], rows: [], mapping: [], actions: {} });
  go('#/contacts');
});

addRoute('import', { render: renderImport });
