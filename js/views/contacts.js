/* =====================================================================
   views/contacts.js — contact list, filters, sorting, CSV export,
   and the add / edit contact form ("CRUD": Create, Read, Update, Delete)
   ===================================================================== */
addStrings({
  'contacts.title': ['Contacts', '客户'],
  'mine.all': ['All contacts', '全部客户'],
  'mine.agentHint': ['Clients owned by {name}, or with a deal assigned to {name}.', '{name} 负责的客户，或者交易指派给 {name} 的客户。'],
  'mine.assistantHint': ['Clients with open tasks assigned to {name}.', '有未完成任务指派给 {name} 的客户。'],
  'f.owner': ['Assigned agent', '负责经纪人'],
  'contacts.new': ['+ New contact', '+ 新增客户'],
  'contacts.export': ['⬇ Export CSV', '⬇ 导出表格（CSV）'],
  'contacts.filterPh': ['Filter this list…', '在列表里搜索…'],
  'contacts.count': ['Showing {n} of {total} contacts', '共 {total} 位客户，当前显示 {n} 位'],
  'contacts.none': ['No contacts match these filters.', '没有找到符合条件的客户。'],
  'sort.label': ['Sort', '排序'],
  'sort.name': ['Name A–Z', '按姓名'], 'sort.recent': ['Recently contacted', '最近联系过的在前'],
  'sort.stale': ['Longest without contact', '最久没联系的在前'], 'sort.newest': ['Newest first', '最新录入的在前'],
  'sort.budget': ['Budget (high → low)', '预算从高到低'], 'sort.followUp': ['Next follow-up', '下次联系日期'],
  'th.name': ['Name', '姓名'], 'th.type': ['Type', '类型'], 'th.stage': ['Stage', '进度'], 'th.areas': ['Areas', '区域'],
  'th.budget': ['Budget', '预算'], 'th.source': ['Source', '来源'], 'th.lastContact': ['Last contact', '上次联系'],
  'th.followUp': ['Next follow-up', '下次联系'],
  'form.newContact': ['New contact', '新增客户'], 'form.editContact': ['Edit contact', '编辑客户资料'],
  'form.tagsHint': ['Separate tags with commas. Click a suggestion to add it:', '多个标签用逗号隔开。点下面的建议可以直接添加：'],
  'form.createDeal': ['Also create a deal in the pipeline at stage:', '同时在交易进度里新建一笔交易，阶段：'],
  'ph.name': ['e.g. Kevin Wang 王凯文', '例如：王凯文 Kevin Wang'],
  'ph.notes': ['Needs, timeline, family, school district…', '例如：想买两房公寓，孩子明年上学，周末方便看房……'],
  'toast.needName': ['Please enter a name', '请填写客户姓名'],
  'toast.badEmail': ['That email address looks wrong', '邮箱格式不对，请检查一下'],
  'toast.contactAdded': ['Contact added', '已添加新客户'], 'toast.contactSaved': ['Changes saved', '修改已保存'],
  'toast.contactDeleted': ['Contact deleted', '已删除该客户'],
  'toast.exported': ['Exported {n} contact(s)', '已导出 {n} 位客户'],
  'confirm.deleteContact': ['Delete {name}?\nTheir deals and activity history will be deleted too. This cannot be undone.',
                            '确定要删除 {name} 吗？\n他的交易和所有沟通记录也会一起删除，而且无法恢复。'],
  'csv.headers': [
    ['Name', 'Phone', 'Email', 'Type', 'Stage', 'Budget (CAD)', 'Preferred Areas', 'Language', 'Lead Source', 'Tags', 'Next Follow-up', 'Last Contacted', 'Deals', 'Notes', 'Created'],
    ['姓名', '电话', '邮箱', '客户类型', '目前进度', '预算（加元）', '关注区域', '沟通语言', '客户来源', '标签', '下次联系日期', '上次联系日期', '交易数', '备注', '录入日期']
  ]
});

/* The list's filter + sort settings live in memory, so they survive a
   redraw (e.g. after switching language) but reset on page reload. */
const contactsView = { scope: 'all', q: '', type: '', stage: '', area: '', source: '', tag: '', sort: 'name' };

function allTags() {
  const set = new Set(SUGGESTED_TAGS);
  state.contacts.forEach(c => (c.tags || []).forEach(tg => set.add(tg)));
  return [...set];
}

/* Filtering = keep only contacts that pass every active condition.
   (Used by the list, the CSV export, and later the "My clients" view.) */
function filterContacts(list, f) {
  const q = (f.q || '').trim().toLowerCase();
  const qDigits = digits(q);
  return list.filter(c => {
    if (f.scope === 'mine' && !isMyContact(c)) return false;          // "My clients" view
    if (f.type && c.type !== f.type) return false;
    if (f.stage && !dealsOf(c.id).some(d => d.stage === f.stage)) return false;   // any of their deals
    if (f.area && !(c.areas || []).includes(f.area)) return false;
    if (f.source && c.source !== f.source) return false;
    if (f.tag && !(c.tags || []).includes(f.tag)) return false;
    if (q) {
      const text = [c.name, c.email, c.notes, ...(c.tags || []).map(label)].join(' ').toLowerCase();
      const phoneHit = qDigits.length >= 3 && digits(c.phone).includes(qDigits);
      if (!text.includes(q) && !phoneHit) return false;
    }
    return true;
  });
}

const SORTERS = {
  name: (a, b) => a.name.localeCompare(b.name),
  recent: (a, b) => (lastContactDate(b) || '').localeCompare(lastContactDate(a) || ''),
  stale: (a, b) => (lastContactDate(a) || '0').localeCompare(lastContactDate(b) || '0'),
  newest: (a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''),
  budget: (a, b) => (b.budget || 0) - (a.budget || 0),
  followUp: (a, b) => (a.nextFollowUp || '9999').localeCompare(b.nextFollowUp || '9999')
};

function visibleContacts() {
  return filterContacts(state.contacts, contactsView).sort(SORTERS[contactsView.sort] || SORTERS.name);
}

function renderContactsPage() {
  const f = contactsView;
  return `
    <div class="page-head">
      <div>
        <h1>${f.scope === 'mine' ? t('nav.mine') : t('contacts.title')}</h1>
        ${f.scope === 'mine' ? `<div class="sub">${t(currentRole() === 'Agent' ? 'mine.agentHint' : 'mine.assistantHint', { name: currentUser.name })}</div>` : ''}
      </div>
      <div class="page-actions">
        <div class="segmented"><button class="${f.scope === 'all' ? 'on' : ''}" data-action="go" data-href="#/contacts">${t('mine.all')}</button><button class="${f.scope === 'mine' ? 'on' : ''}" data-action="go" data-href="#/mine">${t('nav.mine')}</button></div>
        <a class="btn" href="#/import">⬆ ${t('nav.import')}</a>
        <button class="btn" data-action="export-csv">${t('contacts.export')}</button>
        <button class="btn primary" data-action="new-contact">${t('contacts.new')}</button>
      </div>
    </div>
    <div class="card filters">
      <input type="search" data-input="contacts-filter" data-key="q" value="${esc(f.q)}" placeholder="${esc(t('contacts.filterPh'))}">
      <select data-change="contacts-filter" data-key="type">${optionsHtml(TYPES, f.type, { all: t('all.types') })}</select>
      <select data-change="contacts-filter" data-key="stage">${optionsHtml(STAGES, f.stage, { all: t('all.stages') })}</select>
      <select data-change="contacts-filter" data-key="area">${optionsHtml(AREAS, f.area, { all: t('all.areas') })}</select>
      <select data-change="contacts-filter" data-key="source">${optionsHtml(SOURCES, f.source, { all: t('all.sources') })}</select>
      <select data-change="contacts-filter" data-key="tag">${optionsHtml(allTags(), f.tag, { all: t('all.tags') })}</select>
      <select data-change="contacts-filter" data-key="sort" aria-label="${t('sort.label')}">
        ${Object.keys(SORTERS).map(k => `<option value="${k}" ${k === f.sort ? 'selected' : ''}>${t('sort.label')}: ${t('sort.' + k)}</option>`).join('')}
      </select>
      <button class="btn ghost" data-action="contacts-clear">${t('btn.clear')}</button>
    </div>
    <div id="contactList">${renderContactList()}</div>`;
}

// Only this part is redrawn while typing, so the search box keeps focus
function renderContactList() {
  const list = visibleContacts();
  const rows = list.map(c => {
    const last = lastContactDate(c);
    return `
      <tr class="clickable" data-action="go" data-href="#/contacts/${c.id}">
        <td class="first">
          <div class="cell-main">${esc(c.name)}</div>
          <div class="cell-sub">${esc(c.phone)} · ${esc(c.email)}</div>
          ${(c.tags || []).length ? `<div class="tags" style="margin-top:4px">${tagChips(c.tags)}</div>` : ''}
        </td>
        <td data-label="${t('th.type')}">${typeBadge(c.type)}</td>
        <td data-label="${t('th.stage')}">${stageBadge(contactStage(c))}</td>
        <td data-label="${t('th.areas')}">${esc(areaText(c.areas))}</td>
        <td data-label="${t('th.budget')}" class="num">${money(c.budget)}</td>
        <td data-label="${t('th.source')}">${esc(label(c.source))}</td>
        <td data-label="${t('th.lastContact')}"><span class="${last && daysBetween(last, todayStr()) > 14 ? 'due overdue' : 'small'}">${esc(agoText(last))}</span></td>
        <td data-label="${t('th.followUp')}">${dueChip(c.nextFollowUp)}</td>
      </tr>`;
  }).join('');
  return `
    <div class="result-count">${t('contacts.count', { n: list.length, total: contactsView.scope === 'mine' ? state.contacts.filter(isMyContact).length : state.contacts.length })}</div>
    <div class="card table-card">
      <table>
        <thead><tr>
          <th>${t('th.name')}</th><th>${t('th.type')}</th><th>${t('th.stage')}</th><th>${t('th.areas')}</th>
          <th class="num">${t('th.budget')}</th><th>${t('th.source')}</th><th>${t('th.lastContact')}</th><th>${t('th.followUp')}</th>
        </tr></thead>
        <tbody>${rows || `<tr><td colspan="8" class="empty no-label">${t('contacts.none')}</td></tr>`}</tbody>
      </table>
    </div>`;
}

const updateContactFilter = el => {
  contactsView[el.dataset.key] = el.value;
  $('#contactList').innerHTML = renderContactList();
};
on('input', 'contacts-filter', updateContactFilter);
on('change', 'contacts-filter', updateContactFilter);
on('click', 'contacts-clear', () => {
  Object.assign(contactsView, { q: '', type: '', stage: '', area: '', source: '', tag: '', sort: 'name' });   // keeps the scope
  render();
});

/* ---------- Contact form (modal) ---------- */
function openContactForm(id) {
  const c = id ? getContact(id) : null;
  const v = c || { type: 'Buyer', language: '中文', source: 'Website', areas: [], tags: [], nextFollowUp: addDays(1) };
  openModal(`
    <form data-submit="save-contact" novalidate>
      ${modalHead(c ? t('form.editContact') : t('form.newContact'))}
      <div class="modal-body">
        <!-- Holds the id when editing. Never name a field "id": form.id would then
             return this input instead of the form's id ("DOM clobbering"). -->
        <input type="hidden" name="contactId" value="${esc(c ? c.id : '')}">
        <div class="form-grid">
          <label class="field full"><span>${t('f.name')} <span class="req">*</span></span>
            <input name="name" value="${esc(v.name || '')}" placeholder="${esc(t('ph.name'))}" autofocus></label>
          <label class="field">${t('f.phone')}<input name="phone" type="tel" value="${esc(v.phone || '')}" placeholder="604-555-0100"></label>
          <label class="field">${t('f.email')}<input name="email" type="email" value="${esc(v.email || '')}" placeholder="name@example.com"></label>
          <label class="field">${t('f.type')}<select name="type">${optionsHtml(TYPES, v.type)}</select></label>
          <label class="field">${t('f.budget')}<input name="budget" type="number" min="0" step="10000" value="${esc(v.budget || '')}" placeholder="1200000"></label>
          <label class="field">${t('f.language')}<select name="language">${optionsHtml(LANGUAGES, v.language)}</select></label>
          <label class="field">${t('f.source')}<select name="source">${optionsHtml(SOURCES, v.source)}</select></label>
          <div class="field full">${t('f.areas')}
            <div class="check-chips">${AREAS.map(a => `
              <label class="check-chip"><input type="checkbox" name="areas" value="${esc(a)}" ${(v.areas || []).includes(a) ? 'checked' : ''}>${esc(label(a))}</label>`).join('')}
            </div>
          </div>
          <div class="field full">${t('f.tags')}
            <input name="tags" id="tagsInput" value="${esc((v.tags || []).join(', '))}" placeholder="VIP, First-time buyer">
            <span class="small" style="font-weight:400">${t('form.tagsHint')}</span>
            <div class="tags">${SUGGESTED_TAGS.map(tg => `<button type="button" class="tag" style="cursor:pointer" data-action="add-tag" data-tag="${esc(tg)}">+ ${esc(label(tg))}</button>`).join('')}</div>
          </div>
          <label class="field">${t('f.followUp')}<input name="nextFollowUp" type="date" value="${esc(v.nextFollowUp || '')}"></label>
          <label class="field">${t('f.owner')}<select name="ownerId">${AGENTS.map(u => `<option value="${u.id}" ${u.id === (v.ownerId || (currentRole() === 'Agent' ? currentUserId() : AGENTS[0].id)) ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></label>
          <label class="field full">${t('f.notes')}<textarea name="notes" placeholder="${esc(t('ph.notes'))}">${esc(v.notes || '')}</textarea></label>
          ${consentFormFields(v)}   <!-- marketing consent (CASL), see marketing.js -->
          ${c ? '' : `
          <div class="field full">
            <label class="inline-check"><input type="checkbox" name="createDeal" checked> ${t('form.createDeal')}</label>
            <select name="dealStage">${optionsHtml(STAGES, 'New Lead')}</select>
          </div>`}
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-action="close-modal">${t('btn.cancel')}</button>
        <button type="submit" class="btn primary">${t('btn.save')}</button>
      </div>
    </form>`);
}

on('click', 'new-contact', () => openContactForm());
on('click', 'edit-contact', el => openContactForm(el.dataset.id));
on('click', 'add-tag', el => {
  const input = $('#tagsInput');
  const tags = parseTags(input.value);
  if (!tags.includes(el.dataset.tag)) tags.push(el.dataset.tag);
  input.value = tags.join(', ');
});

function parseTags(text) { return [...new Set(String(text).split(/[,，]/).map(s => s.trim()).filter(Boolean))]; }

on('submit', 'save-contact', async form => {
  const fd = new FormData(form);
  const data = {
    name: (fd.get('name') || '').trim(), phone: (fd.get('phone') || '').trim(), email: (fd.get('email') || '').trim(),
    type: fd.get('type'), budget: Number(fd.get('budget')) || 0, language: fd.get('language'), source: fd.get('source'),
    areas: fd.getAll('areas'), tags: parseTags(fd.get('tags') || ''), nextFollowUp: fd.get('nextFollowUp') || '', ownerId: fd.get('ownerId'),
    notes: (fd.get('notes') || '').trim(),
    ...readConsentFields(fd)
  };
  if (!data.name) { showToast(t('toast.needName')); form.elements.name.focus(); return; }
  if (data.email && !form.elements.email.checkValidity()) { showToast(t('toast.badEmail')); return; }

  const id = fd.get('contactId');
  if (id) {
    // UPDATE: copy the new values onto the existing record (keeps id, createdAt …)
    const c = getContact(id);
    const before = { ...c };
    Object.assign(c, data);
    await saveRecord('contacts', c, { before });
    showToast(t('toast.contactSaved'));
  } else {
    // CREATE
    const c = { id: uid('c'), ...data, createdAt: new Date().toISOString() };
    await saveRecord('contacts', c);
    if (fd.get('createDeal')) {
      await saveRecord('deals', {
        id: uid('d'), contactId: c.id, title: '', side: c.type === 'Seller' ? 'Sell' : 'Buy',
        stage: fd.get('dealStage') || 'New Lead', value: c.budget, commission: estimateCommission(c.budget),
        area: c.areas[0] || '', agentId: c.ownerId,
        expectedClose: '', createdAt: new Date().toISOString(), closedAt: ''
      });
    }
    showToast(t('toast.contactAdded'));
    closeModal();
    go('#/contacts/' + c.id);
    return;
  }
  closeModal();
  render();
});

/* Delete a contact AND everything linked to it (a "cascade delete") —
   otherwise deals and activities would point at a person who no longer exists. */
async function deleteContactCascade(id) {
  const c = getContact(id);
  if (!can('contact.delete')) { showToast(t('toast.denied', { role: label(currentRole()) })); return false; }   // check again, not just hide the button
  if (!c || !confirm(t('confirm.deleteContact', { name: c.name }))) return false;
  for (const d of dealsOf(id)) await deleteRecord('deals', d.id, { quiet: true });
  for (const x of state.tasks.filter(x => x.contactId === id)) await deleteRecord('tasks', x.id, { quiet: true });
  for (const a of state.activities.filter(a => a.contactId === id)) await deleteRecord('activities', a.id, { quiet: true });
  await deleteRecord('contacts', id, { summary: c.name });
  showToast(t('toast.contactDeleted'));
  return true;
}
on('click', 'delete-contact', async el => {
  if (await deleteContactCascade(el.dataset.id)) go('#/contacts');
});

/* ---------- CSV export ----------
   Two details matter for Excel:
   1. Cells containing , " or a line break are wrapped in quotes, inner quotes doubled.
   2. A BOM (﻿) at the start tells Excel the file is UTF-8, so Chinese is not garbled. */
function csvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@]/.test(s)) s = "'" + s;        // stop Excel treating a cell as a formula
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function downloadCsv(filename, rows) {
  const csv = rows.map(r => r.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
on('click', 'export-csv', () => {
  const list = visibleContacts();       // exports what you see: filters apply
  const rows = list.map(c => [
    c.name, c.phone, c.email, label(c.type), label(contactStage(c)) || '', c.budget || '', (c.areas || []).map(label).join('; '),
    c.language, label(c.source), (c.tags || []).map(label).join('; '), c.nextFollowUp || '', lastContactDate(c),
    dealsOf(c.id).length, c.notes, isoToDateStr(c.createdAt)
  ]);
  downloadCsv(`contacts-${todayStr()}.csv`, [t('csv.headers'), ...rows]);
  showToast(t('toast.exported', { n: list.length }));
});

// '#/contacts' shows the list; '#/contacts/<id>' shows one contact (contact-detail.js)
addRoute('contacts', { render: id => { if (id) return renderContactDetail(id); contactsView.scope = 'all'; return renderContactsPage(); } });
addRoute('mine', { render: () => { contactsView.scope = 'mine'; return renderContactsPage(); } });
