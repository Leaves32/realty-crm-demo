/* =====================================================================
   views/roles.js — simulated team work: demo role switcher,
   permissions in the UI, deal assignment, and the Audit Log
   ---------------------------------------------------------------------
   ⚠ "Demo role switcher – not real authentication":
   anyone can pick any user here. Real CRMs sign you in with a password /
   SSO on a SERVER, and the server decides what data you may see.
   ===================================================================== */
addStrings({
  'role.switcherTitle': ['Demo role switcher – not real authentication', '演示用角色切换 — 不是真正的登录'],
  'role.switcherText': ['Pick who you are pretending to be. A real CRM would ask for a password (or company single sign-on), and its server would enforce these permissions.',
                        '选择你要扮演的人。真实的 CRM 需要输入密码（或公司统一登录），并且由服务器来执行这些权限。'],
  'role.demo': ['Demo role', '演示角色'],
  'role.current': ['Current', '当前'],
  'role.switchTo': ['Switch to {name}', '切换为 {name}'],
  'role.switched': ['You are now {name} ({role})', '你现在是 {name}（{role}）'],
  'role.matrix': ['What each role can do', '各角色的权限'],
  'perm.contact.edit': ['Add & edit contacts', '新增和编辑客户'],
  'perm.activity': ['Log activities', '记录沟通'],
  'perm.tasks': ['Manage tasks', '管理任务'],
  'perm.contact.delete': ['Delete contacts', '删除客户'],
  'perm.deal.delete': ['Delete deals', '删除交易'],
  'perm.deal.commission': ['See commission', '查看佣金'],
  'perm.audit.view': ['View audit log', '查看操作日志'],
  'f.agent': ['Assigned agent', '负责经纪人'],
  'f.commission': ['Commission (CAD)', '佣金（加元）'],
  'f.commissionHint': ['Estimate: {amount} (3.22% of the first $100K + 1.15% of the rest)', '估算：{amount}（前 10 万的 3.22% + 其余部分的 1.15%）'],
  'pipeline.allDeals': ['All deals', '全部交易'], 'pipeline.myDeals': ['My deals', '我的交易'],
  'stat.commission': ['Est. commission (open deals)', '进行中交易的预计佣金'],
  // audit log
  'audit.title': ['Audit log', '操作日志'],
  'audit.text': ['Who changed what, and when. Entries are only ever added — never edited or deleted — so the history can be trusted.',
                 '记录谁在什么时间改了什么。日志只会新增，不能修改或删除，所以历史记录是可信的。'],
  'audit.when': ['When', '时间'], 'audit.who': ['Who', '操作人'], 'audit.what': ['What', '操作'], 'audit.details': ['Details', '详情'],
  'audit.allUsers': ['All people', '所有人'], 'audit.allActions': ['All actions', '全部操作'],
  'audit.empty': ['Nothing recorded yet. Make a change anywhere and it will appear here.', '还没有记录。在任何地方改点东西，这里就会出现记录。'],
  'audit.showing': ['Latest {n} of {total}', '显示最新 {n} 条，共 {total} 条'],
  'audit.create': ['Created', '新增'], 'audit.update': ['Updated', '修改'], 'audit.delete': ['Deleted', '删除'],
  'audit.role': ['Switched role', '切换角色'], 'audit.reset': ['Reset sample data', '恢复示例数据'],
  'audit.import': ['Imported', '导入'], 'audit.campaign': ['Simulated email', '模拟群发'],
  'entity.contacts': ['contact', '客户'], 'entity.deals': ['deal', '交易'], 'entity.activities': ['activity', '沟通记录'],
  'entity.tasks': ['task', '任务'], 'entity.listings': ['listing', '房源'], 'entity.templates': ['email template', '邮件模板'],
  'entity.system': ['', '']
});
addLabels({ 'Agent': '经纪人', 'Assistant': '文员' });

/* ---------- Who is signed in (remembered in this browser) ---------- */
const USER_KEY = 'realtyCrmDemo.userId';
try {
  const saved = USERS.find(u => u.id === localStorage.getItem(USER_KEY));
  if (saved) currentUser = saved;
} catch (e) { /* storage blocked: stay as the default user */ }

function renderRoleButton() {
  $('#roleSlot').innerHTML = `
    <button class="role-btn" data-action="open-role-switcher" title="${esc(t('role.switcherTitle'))}">
      <span class="avatar">${esc(initials(currentUser.name))}</span>
      <span class="role-text"><b>${esc(currentUser.name)}</b><span>${t('role.demo')}: ${esc(label(currentUser.role))}</span></span>
      <span class="caret">▾</span>
    </button>`;
}
AFTER_RENDER.push(renderRoleButton);

function roleMatrix() {
  const rows = [['perm.contact.edit', true, true], ['perm.activity', true, true], ['perm.tasks', true, true],
    ...Object.keys(PERMISSIONS.Agent).map(p => ['perm.' + p, PERMISSIONS.Agent[p], PERMISSIONS.Assistant[p]])];
  const mark = ok => ok ? '<span style="color:var(--green);font-weight:700">✓</span>' : '<span style="color:var(--red)">✕</span>';
  return `
    <table class="small"><thead><tr><th></th><th>${label('Agent')}</th><th>${label('Assistant')}</th></tr></thead>
      <tbody>${rows.map(([key, a, b]) => `<tr><td>${t(key)}</td><td>${mark(a)}</td><td>${mark(b)}</td></tr>`).join('')}</tbody></table>`;
}

on('click', 'open-role-switcher', () => {
  openModal(`
    ${modalHead('⚠️ ' + t('role.switcherTitle'))}
    <div class="modal-body">
      <p class="hint">${t('role.switcherText')}</p>
      <div class="list">${USERS.map(u => `
        <button class="row-item ${u.id === currentUser.id ? 'upcoming' : ''}" style="text-align:left;font:inherit;width:100%" data-action="switch-user" data-id="${u.id}">
          <div style="display:flex;gap:10px;align-items:center">
            <span class="avatar">${esc(initials(u.name))}</span>
            <div><div class="row-title">${esc(u.name)}</div><div class="row-meta">${esc(label(u.role))}</div></div>
          </div>
          <div class="row-side">${u.id === currentUser.id ? `<span class="pill">${t('role.current')}</span>` : ''}</div>
        </button>`).join('')}
      </div>
      <h3 style="margin:18px 0 8px">${t('role.matrix')}</h3>
      ${roleMatrix()}
    </div>`);
});

on('click', 'switch-user', async el => {
  const u = USERS.find(x => x.id === el.dataset.id);
  if (!u || u.id === currentUser.id) { closeModal(); return; }
  const from = currentUser;
  currentUser = u;
  try { localStorage.setItem(USER_KEY, u.id); } catch (e) { /* ignore */ }
  await Audit.add('role', 'system', '', `${from.name} → ${u.name}`, [{ field: 'role', from: from.role, to: u.role }]);
  closeModal();
  render();
  showToast(t('role.switched', { name: u.name, role: label(u.role) }));
});

/* ---------- Permissions in the deal screens ---------- */
canDeleteDeal = () => can('deal.delete');

// Deal form: assigned agent for everyone; commission only for roles allowed to see it
dealFormExtraFields = v => `
  <label class="field">${t('f.agent')}<select name="agentId">${AGENTS.map(u => `<option value="${u.id}" ${u.id === v.agentId ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></label>
  ${can('deal.commission') ? `<label class="field">${t('f.commission')}
    <input name="commission" type="number" min="0" step="100" value="${esc(v.commission ?? '')}">
    <span class="small" style="font-weight:400">${t('f.commissionHint', { amount: money(estimateCommission(v.value)) })}</span></label>` : ''}`;

readDealExtraFields = (fd, data) => {
  if (fd.get('agentId')) data.agentId = fd.get('agentId');
  // Only read commission if this role can see the field — otherwise leave the stored value alone
  if (can('deal.commission') && fd.get('commission') !== null && fd.get('commission') !== '') data.commission = Number(fd.get('commission')) || 0;
};

dealExtraInfo = d => ` · ${esc(userName(d.agentId))}${can('deal.commission') ? ` · ${t('f.commission')}: ${money(d.commission)}` : ''}`;
dealCardExtra = d => `<span class="avatar" title="${esc(userName(d.agentId))}" style="width:22px;height:22px;font-size:10px">${esc(initials(userName(d.agentId)))}</span>`;

pipelineExtraFilters = () => `
  <div class="segmented">
    <button class="${!pipelineView.mine ? 'on' : ''}" data-action="pipeline-mine" data-mine="">${t('pipeline.allDeals')}</button>
    <button class="${pipelineView.mine ? 'on' : ''}" data-action="pipeline-mine" data-mine="1">${t('pipeline.myDeals')}</button>
  </div>`;
on('click', 'pipeline-mine', el => { pipelineView.mine = !!el.dataset.mine; render(); });

/* ---------------------------------------------------------------------
   AUDIT LOG
   core.js calls Audit.onSave / Audit.onDelete after every write, so no
   screen can "forget" to log. Each entry stores the raw facts (who, when,
   which record, field changes); the text is built when displayed, so the
   log reads correctly in either language.
   --------------------------------------------------------------------- */
const AUDIT_IGNORE = ['updatedAt', 'createdAt', 'id'];

const Audit = {
  async add(action, entity, entityId, name, changes = []) {
    const entry = { id: uid('log'), at: new Date().toISOString(), userId: currentUserId(), role: currentRole(),
                    action, entity, entityId, name, changes };
    await DB.put('audit', entry);
    state.audit.push(entry);
  },

  // Name to show for a record, saved with the entry (the record may be deleted later)
  nameOf(store, r) {
    const c = r.contactId ? getContact(r.contactId) : null;
    if (store === 'contacts') return r.name;
    if (store === 'deals') return `${c ? c.name : ''} · ${dealName(r)}`;
    if (store === 'activities') return `${r.type} · ${c ? c.name : ''}`;
    if (store === 'tasks') return r.title;
    if (store === 'templates') return r.name_en || r.name_zh;
    return r.name || r.address || r.title || r.id;
  },

  // Field-by-field differences between the old and new version of a record
  diff(before, after) {
    if (!before) return [];
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    const changes = [];
    keys.forEach(k => {
      if (AUDIT_IGNORE.includes(k)) return;
      const a = JSON.stringify(before[k] ?? ''), b = JSON.stringify(after[k] ?? '');
      if (a !== b) changes.push({ field: k, from: before[k] ?? '', to: after[k] ?? '' });
    });
    return changes;
  },

  async onSave(store, record, isNew, opts) {
    if (store === 'activities' && (record.type === 'Stage' || record.type === 'System')) return;   // already logged via the deal / task
    const changes = isNew ? [] : this.diff(opts.before, record);
    if (!isNew && opts.before && !changes.length) return;      // nothing actually changed
    await this.add(isNew ? 'create' : 'update', store, record.id, this.nameOf(store, record), changes);
  },

  async onDelete(store, record) {
    await this.add('delete', store, record.id, this.nameOf(store, record));
  }
};

// After "Reset sample data", start the fresh log with one entry
const _resetAllDataBase = resetAllData;
resetAllData = async () => { await _resetAllDataBase(); await Audit.add('reset', 'system', '', ''); };

/* Display helpers */
function auditValue(field, v) {
  if (Array.isArray(v)) return v.map(label).join(', ') || '—';
  if (['budget', 'value', 'commission'].includes(field)) return money(v);
  if (['ownerId', 'agentId', 'assigneeId', 'userId'].includes(field)) return userName(v);
  if (typeof v === 'boolean') return v ? '✓' : '✕';
  if (v === '' || v === null || v === undefined) return '—';
  return truncate(label(String(v)), 60);
}
function auditFieldName(field) {
  const key = { name: 'f.name', phone: 'f.phone', email: 'f.email', type: 'f.type', budget: 'f.budget', areas: 'f.areas',
    language: 'f.language', source: 'f.source', tags: 'f.tags', nextFollowUp: 'f.followUp', notes: 'f.notes', ownerId: 'f.owner',
    stage: 'f.stage', value: 'deal.value', agentId: 'f.agent', commission: 'f.commission', title: 'tasks.f.title',
    due: 'tasks.f.due', priority: 'tasks.f.priority', assigneeId: 'tasks.f.assignee', done: 'tasks.done',
    consentStatus: 'cf.title', consentDate: 'cf.date', consentMethod: 'cf.method', address: 'lf.address', price: 'lf.price',
    status: 'lf.status', recipients: 'mkt.colClient', created: 'imp.st.new', merged: 'imp.act.merge', subject_en: 'tpl.subjectEn', subject_zh: 'tpl.subjectZh', body_en: 'tpl.bodyEn', body_zh: 'tpl.bodyZh' }[field];
  return key ? t(key) : field;
}

// Commission is sensitive: hide those changes from roles that can't see commission
function visibleChanges(entry) {
  return (entry.changes || []).filter(ch => can('deal.commission') || ch.field !== 'commission');
}

const auditView = { user: '', action: '' };

function auditCard() {
  if (!can('audit.view')) return '';
  const all = [...state.audit].sort((a, b) => b.at.localeCompare(a.at));
  const list = all.filter(e => (!auditView.user || e.userId === auditView.user) && (!auditView.action || e.action === auditView.action));
  const shown = list.slice(0, 200);
  const actions = ['create', 'update', 'delete', 'role', 'reset', 'import', 'campaign'];
  return `
    <div class="card" id="audit">
      <div class="card-head"><h2>🧾 ${t('audit.title')} <span class="pill">${all.length}</span></h2></div>
      <p class="hint">${t('audit.text')}</p>
      <div class="filters" style="padding:0">
        <select data-change="audit-filter" data-key="user"><option value="">${t('audit.allUsers')}</option>
          ${USERS.map(u => `<option value="${u.id}" ${auditView.user === u.id ? 'selected' : ''}>${esc(u.name)} (${esc(label(u.role))})</option>`).join('')}</select>
        <select data-change="audit-filter" data-key="action"><option value="">${t('audit.allActions')}</option>
          ${actions.map(a => `<option value="${a}" ${auditView.action === a ? 'selected' : ''}>${t('audit.' + a)}</option>`).join('')}</select>
      </div>
      ${shown.length ? `
      <div class="result-count">${t('audit.showing', { n: shown.length, total: list.length })}</div>
      <div class="table-card" style="border:1px solid var(--line);border-radius:8px">
        <table>
          <thead><tr><th>${t('audit.when')}</th><th>${t('audit.who')}</th><th>${t('audit.what')}</th><th>${t('audit.details')}</th></tr></thead>
          <tbody>${shown.map(e => {
            const changes = visibleChanges(e);
            const link = e.entity === 'contacts' && getContact(e.entityId) ? `<a href="#/contacts/${e.entityId}">${esc(e.name)}</a>` : esc(e.name || '');
            return `<tr>
              <td data-label="${t('audit.when')}" class="small">${esc(formatDateTime(e.at))}</td>
              <td data-label="${t('audit.who')}">${esc(userName(e.userId))} <span class="small muted">${esc(label(e.role))}</span></td>
              <td data-label="${t('audit.what')}"><b>${t('audit.' + e.action)}</b> ${esc(t('entity.' + e.entity))} ${link}</td>
              <td data-label="${t('audit.details')}" class="small">${changes.map(ch =>
                `<div><span class="muted">${esc(ch.field === 'role' ? '' : auditFieldName(ch.field))}</span> ${esc(auditValue(ch.field, ch.from))} → <b>${esc(auditValue(ch.field, ch.to))}</b></div>`).join('')}</td>
            </tr>`; }).join('')}</tbody>
        </table>
      </div>` : `<div class="empty">${t('audit.empty')}</div>`}
    </div>`;
}
on('change', 'audit-filter', el => { auditView[el.dataset.key] = el.value; render(); });

function roleCard() {
  return `
    <div class="card">
      <div class="card-head"><h2>👥 ${t('role.switcherTitle')}</h2>
        <button class="btn sm" data-action="open-role-switcher">${t('role.demo')}: ${esc(currentUser.name)}</button></div>
      <p class="hint">${t('role.switcherText')}</p>
      ${roleMatrix()}
    </div>`;
}
SETTINGS_SECTIONS.unshift(roleCard);
SETTINGS_SECTIONS.push(auditCard);
