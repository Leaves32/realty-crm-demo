/* =====================================================================
   views/tasks.js — the Tasks module + browser reminders
   ---------------------------------------------------------------------
   A task = { id, title, contactId, dealId, due 'YYYY-MM-DD', priority,
              assigneeId, done, doneAt, notes, createdAt }
   Tasks are separate records (their own IndexedDB store, added in schema
   version 2) so they can be listed, filtered and assigned on their own,
   but each can point at a contact.

   This file also:
     · feeds tasks into the Dashboard's today / overdue / next-7-days lists
     · adds a "Tasks" panel to the contact page
     · shows browser notifications for due tasks (Notification API)
   ===================================================================== */
addStrings({
  'tasks.title': ['Tasks', '任务'],
  'tasks.new': ['+ New task', '+ 新建任务'],
  'tasks.newTitle': ['New task', '新建任务'], 'tasks.editTitle': ['Edit task', '编辑任务'],
  'tasks.open': ['Open', '未完成'], 'tasks.done': ['Completed', '已完成'], 'tasks.all': ['All', '全部'],
  'tasks.everyone': ['Everyone', '所有人'], 'tasks.mine': ['Assigned to me', '分配给我的'],
  'tasks.allPriorities': ['All priorities', '全部优先级'],
  'tasks.group.overdue': ['Overdue', '已逾期'], 'tasks.group.today': ['Today', '今天'],
  'tasks.group.week': ['Next 7 days', '未来 7 天'], 'tasks.group.later': ['Later', '以后'],
  'tasks.group.nodate': ['No due date', '没有截止日期'], 'tasks.group.done': ['Completed', '已完成'],
  'tasks.none': ['No tasks here.', '这里没有任务。'],
  'tasks.f.title': ['Task', '任务内容'], 'tasks.f.contact': ['Related client', '相关客户'],
  'tasks.f.due': ['Due date', '截止日期'], 'tasks.f.priority': ['Priority', '优先级'],
  'tasks.f.assignee': ['Assigned to', '负责人'], 'tasks.f.notes': ['Notes', '备注'],
  'tasks.f.titlePh': ['e.g. Send strata documents', '例如：发送 strata 文件'],
  'tasks.noContact': ['— No client —', '— 不关联客户 —'],
  'tasks.panel': ['Tasks', '任务'], 'tasks.addForContact': ['+ Add task', '+ 新建任务'],
  'tasks.doneCount': ['{n} completed', '已完成 {n} 个'],
  'tasks.markDone': ['Mark as done', '标记为完成'],
  'tasks.completedNote': ['Task completed: {title}', '完成任务：{title}'],
  'toast.taskSaved': ['Task saved', '任务已保存'], 'toast.taskDone': ['Task completed ✓', '任务已完成 ✓'],
  'toast.taskReopened': ['Task reopened', '任务已重新打开'], 'toast.taskDeleted': ['Task deleted', '任务已删除'],
  'toast.needTitle': ['Please describe the task', '请填写任务内容'],
  'confirm.deleteTask': ['Delete this task?', '确定要删除这个任务吗？'],
  'dash.task': ['Task', '任务'],
  // reminders
  'rem.title': ['Browser reminders', '浏览器提醒'],
  'rem.on': ['On — you will get a notification when your tasks are due (while this page is open).',
             '已开启：任务到期时会弹出通知（需要这个页面开着）。'],
  'rem.default': ['Off. Turn them on to get a pop-up when your tasks are due. Due tasks always show on this page anyway.',
                  '未开启。开启后，任务到期时浏览器会弹出提醒。不开启也没关系，到期任务照样会显示在页面上。'],
  'rem.denied': ['Blocked in your browser settings, so no pop-ups. Due tasks still show on this page.',
                 '浏览器设置里已禁止通知，所以不会弹窗。到期任务照样会显示在页面上。'],
  'rem.unsupported': ['This browser does not support notifications. Due tasks still show on this page.',
                      '这个浏览器不支持通知。到期任务照样会显示在页面上。'],
  'rem.enable': ['Turn on reminders', '开启提醒'],
  'rem.test': ['Send a test reminder', '发一条测试提醒'],
  'rem.one': ['Task due: {title}', '任务到期：{title}'],
  'rem.many': ['{n} tasks are due', '有 {n} 个任务到期'],
  'rem.manyBody': ['Open the CRM to see them.', '打开 CRM 查看。'],
  'rem.testBody': ['Reminders are working.', '提醒功能正常。']
});
addLabels({ 'High': '高', 'Medium': '中', 'Low': '低' });

const PRIORITIES = ['High', 'Medium', 'Low'];
const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };
const tasksView = { status: 'open', assignee: '', priority: '' };

function getTask(id) { return state.tasks.find(x => x.id === id); }
function openTasks() { return state.tasks.filter(x => !x.done); }
function tasksOf(contactId) { return state.tasks.filter(x => x.contactId === contactId); }
function priorityBadge(p) {
  const colors = { High: 'background:var(--red-soft);color:var(--red);border-color:#f3c2c2', Medium: 'background:var(--amber-soft);color:var(--amber);border-color:#f2dca5', Low: '' };
  return `<span class="badge" style="${colors[p] || ''}">${esc(label(p))}</span>`;
}
function byDueThenPriority(a, b) {
  return (a.due || '9999').localeCompare(b.due || '9999') || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
}

/* Which bucket a task falls in, based on its due date */
function taskGroup(x) {
  if (x.done) return 'done';
  if (!x.due) return 'nodate';
  const status = dueStatus(x.due);
  if (status === 'overdue') return 'overdue';
  if (status === 'today') return 'today';
  return daysBetween(todayStr(), x.due) <= 7 ? 'week' : 'later';
}

function renderTasksPage() {
  const v = tasksView;
  const me = currentUserId();
  const list = state.tasks.filter(x =>
    (v.status === 'all' || (v.status === 'done') === x.done) &&
    (!v.assignee || x.assigneeId === (v.assignee === 'me' ? me : v.assignee)) &&
    (!v.priority || x.priority === v.priority)
  ).sort(byDueThenPriority);
  const groups = ['overdue', 'today', 'week', 'later', 'nodate', 'done'];
  const seg = (key, value, text) => `<button class="${v[key] === value ? 'on' : ''}" data-action="tasks-filter" data-key="${key}" data-value="${value}">${text}</button>`;
  return `
    <div class="page-head">
      <div><h1>${t('tasks.title')}</h1></div>
      <div class="page-actions"><button class="btn primary" data-action="new-task">${t('tasks.new')}</button></div>
    </div>
    ${reminderCard()}
    <div class="card filters">
      <div class="segmented">${seg('status', 'open', t('tasks.open'))}${seg('status', 'done', t('tasks.done'))}${seg('status', 'all', t('tasks.all'))}</div>
      <select data-change="tasks-select" data-key="assignee">
        <option value="">${t('tasks.everyone')}</option>
        <option value="me" ${v.assignee === 'me' ? 'selected' : ''}>${t('tasks.mine')}</option>
        ${USERS.map(u => `<option value="${u.id}" ${v.assignee === u.id ? 'selected' : ''}>${esc(u.name)} (${esc(label(u.role))})</option>`).join('')}
      </select>
      <select data-change="tasks-select" data-key="priority">${optionsHtml(PRIORITIES, v.priority, { all: t('tasks.allPriorities') })}</select>
    </div>
    ${groups.map(g => {
      const items = list.filter(x => taskGroup(x) === g);
      if (!items.length) return '';
      return `<div class="card">
        <div class="card-head"><h2>${t('tasks.group.' + g)} <span class="pill ${g === 'overdue' ? 'red' : ''}">${items.length}</span></h2></div>
        <div class="list">${items.map(taskRow).join('')}</div></div>`;
    }).join('') || `<div class="card empty">${t('tasks.none')}</div>`}`;
}

function taskRow(x) {
  const c = x.contactId ? getContact(x.contactId) : null;
  const group = taskGroup(x);
  const rowClass = x.done ? '' : group === 'overdue' ? 'overdue' : group === 'today' ? 'today' : 'upcoming';
  return `
    <div class="row-item ${rowClass}" style="${x.done ? 'opacity:.65' : ''}" data-action="edit-task" data-id="${x.id}">
      <div style="display:flex;gap:10px;align-items:flex-start">
        <input type="checkbox" ${x.done ? 'checked' : ''} data-change="toggle-task" data-id="${x.id}" data-action="noop" aria-label="${t('tasks.markDone')}" style="margin-top:3px;width:18px;height:18px">
        <div>
          <div class="row-title" style="${x.done ? 'text-decoration:line-through' : ''}">${esc(x.title)} ${priorityBadge(x.priority)}</div>
          <div class="row-meta">
            ${c ? `<a href="#/contacts/${c.id}" data-action="noop">${esc(c.name)}</a> · ` : ''}${esc(userName(x.assigneeId))}
          </div>
        </div>
      </div>
      <div class="row-side">${x.done ? `<span class="small muted">✓ ${formatDate(isoToDateStr(x.doneAt))}</span>` : dueChip(x.due)}</div>
    </div>`;
}

const setTasksFilter = el => { tasksView[el.dataset.key] = el.dataset.value ?? el.value; render(); };
on('click', 'tasks-filter', setTasksFilter);
on('change', 'tasks-select', setTasksFilter);

/* ---------- Task form ---------- */
function openTaskForm(id, presetContactId) {
  const x = id ? getTask(id) : null;
  const v = x || { contactId: presetContactId || '', due: todayStr(), priority: 'Medium', assigneeId: currentUserId() };
  openModal(`
    <form data-submit="save-task" novalidate>
      ${modalHead(x ? t('tasks.editTitle') : t('tasks.newTitle'))}
      <div class="modal-body"><div class="form-grid">
        <input type="hidden" name="taskId" value="${esc(x ? x.id : '')}">
        <label class="field full">${t('tasks.f.title')} <input name="title" value="${esc(v.title || '')}" placeholder="${esc(t('tasks.f.titlePh'))}" autofocus></label>
        <label class="field full">${t('tasks.f.contact')}
          <select name="contactId"><option value="">${t('tasks.noContact')}</option>
            ${[...state.contacts].sort((a, b) => a.name.localeCompare(b.name)).map(c => `<option value="${c.id}" ${c.id === v.contactId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select></label>
        <label class="field">${t('tasks.f.due')}<input type="date" name="due" value="${esc(v.due || '')}"></label>
        <label class="field">${t('tasks.f.priority')}<select name="priority">${optionsHtml(PRIORITIES, v.priority)}</select></label>
        <label class="field full">${t('tasks.f.assignee')}
          <select name="assigneeId">${USERS.map(u => `<option value="${u.id}" ${u.id === v.assigneeId ? 'selected' : ''}>${esc(u.name)} (${esc(label(u.role))})</option>`).join('')}</select></label>
        <label class="field full">${t('tasks.f.notes')}<textarea name="notes">${esc(v.notes || '')}</textarea></label>
      </div></div>
      <div class="modal-foot">
        ${x ? `<button type="button" class="btn danger" data-action="delete-task" data-id="${x.id}">${t('btn.delete')}</button>` : ''}
        <span class="spacer"></span>
        <button type="button" class="btn" data-action="close-modal">${t('btn.cancel')}</button>
        <button type="submit" class="btn primary">${t('btn.save')}</button>
      </div>
    </form>`);
}
on('click', 'new-task', el => openTaskForm(null, el.dataset.contact));
on('click', 'edit-task', el => openTaskForm(el.dataset.id));

on('submit', 'save-task', async form => {
  const fd = new FormData(form);
  const title = (fd.get('title') || '').trim();
  if (!title) { showToast(t('toast.needTitle')); return; }
  const data = { title, contactId: fd.get('contactId') || '', due: fd.get('due') || '', priority: fd.get('priority'),
                 assigneeId: fd.get('assigneeId'), notes: (fd.get('notes') || '').trim() };
  const existing = fd.get('taskId') ? getTask(fd.get('taskId')) : null;
  if (existing) {
    const before = { ...existing };
    Object.assign(existing, data);
    await saveRecord('tasks', existing, { before });
  } else {
    await saveRecord('tasks', { id: uid('t'), ...data, dealId: '', done: false, doneAt: '', createdAt: new Date().toISOString() });
  }
  closeModal();
  showToast(t('toast.taskSaved'));
  render();
});

on('click', 'delete-task', async el => {
  if (!confirm(t('confirm.deleteTask'))) return;
  const x = getTask(el.dataset.id);
  await deleteRecord('tasks', el.dataset.id, { summary: x ? x.title : '' });
  closeModal();
  showToast(t('toast.taskDeleted'));
  render();
});

/* Ticking the box completes the task; completing also writes a line on
   the client's timeline, so the history shows what was done and when. */
async function setTaskDone(id, done) {
  const x = getTask(id);
  if (!x) return;
  const before = { ...x };
  x.done = done;
  x.doneAt = done ? new Date().toISOString() : '';
  await saveRecord('tasks', x, { before, summary: (done ? '✓ ' : '↺ ') + x.title });
  if (done && x.contactId) {
    await saveRecord('activities', { id: uid('a'), contactId: x.contactId, dealId: x.dealId || '', type: 'System',
      date: x.doneAt, note: `Task completed: ${x.title}`, taskTitle: x.title, userId: currentUserId() });
  }
  showToast(done ? t('toast.taskDone') : t('toast.taskReopened'));
  render();
}
on('change', 'toggle-task', el => setTaskDone(el.dataset.id, el.checked));
on('click', 'complete-task', el => setTaskDone(el.dataset.id, true));

/* ---------- Hook into other screens ---------- */
// 1. Dashboard agenda: every open task with a due date
AGENDA_SOURCES.push(() => openTasks().filter(x => x.due).map(x => {
  const c = x.contactId ? getContact(x.contactId) : null;
  return {
    kind: 'task', due: x.due, contact: c, title: x.title, icon: '☑️ ',
    badge: priorityBadge(x.priority), href: c ? '#/contacts/' + c.id : '#/tasks',
    meta: `${t('dash.task')} · ${esc(userName(x.assigneeId))}`,
    actions: `<button class="btn sm" data-action="complete-task" data-id="${x.id}">✓ ${t('btn.done')}</button>`
  };
}));

// 2. A "Tasks" panel on the contact page (inserted after the deals panel)
function panelTasks(c) {
  const all = tasksOf(c.id);
  const open = all.filter(x => !x.done).sort(byDueThenPriority);
  return `
    <div class="card">
      <div class="card-head"><h2>${t('tasks.panel')} <span class="pill">${open.length}</span></h2>
        <button class="btn sm" data-action="new-task" data-contact="${c.id}">${t('tasks.addForContact')}</button></div>
      <div class="list">${open.map(taskRow).join('') || `<div class="empty">${t('tasks.none')}</div>`}</div>
      ${all.length > open.length ? `<p class="small muted" style="margin:8px 0 0">${t('tasks.doneCount', { n: all.length - open.length })}</p>` : ''}
    </div>`;
}
CONTACT_PANELS.splice(CONTACT_PANELS.indexOf(panelDeals) + 1, 0, panelTasks);

// Timeline text for "task completed" entries, in the current language
const _activityTextBase = activityText;
activityText = a => (a.type === 'System' && a.taskTitle ? t('tasks.completedNote', { title: a.taskTitle }) : _activityTextBase(a));

// 3. Overdue count next to "Tasks" in the navigation
NAV_BADGES.tasks = () => {
  const n = openTasks().filter(x => x.due && dueStatus(x.due) === 'overdue' && x.assigneeId === currentUserId()).length;
  return n ? `<span class="pill red count">${n}</span>` : '';
};

/* ---------------------------------------------------------------------
   BROWSER REMINDERS (Notification API)
   · The browser asks the user ONCE for permission, and only after a click.
   · If permission is not granted we simply don't pop anything up — due
     tasks are always visible on the Dashboard and Tasks pages anyway.
   · We remember which tasks were already announced today (meta store),
     so the same reminder doesn't pop up every minute.
   · Limitation: a web page can only notify while it is open. Real CRMs
     send reminders from their servers (push notifications, email, SMS).
   --------------------------------------------------------------------- */
const Reminders = {
  supported: 'Notification' in window,
  status() { return this.supported ? Notification.permission : 'unsupported'; },   // granted | denied | default

  async enable() {
    if (!this.supported) return;
    await Notification.requestPermission();
    render();
    this.check();
  },

  notify(title, body, href) {
    const n = new Notification(title, { body, tag: href || title });
    n.onclick = () => { window.focus(); if (href) location.hash = href; n.close(); };
  },

  async check() {
    if (this.status() !== 'granted') return;
    const today = todayStr();
    let seen = await DB.getMeta('notifiedTasks');
    if (!seen || seen.day !== today) seen = { day: today, ids: [] };
    const due = openTasks().filter(x => x.due && x.due <= today && x.assigneeId === currentUserId() && !seen.ids.includes(x.id));
    if (!due.length) return;
    if (due.length === 1) {
      const x = due[0];
      const c = x.contactId ? getContact(x.contactId) : null;
      this.notify(t('rem.one', { title: x.title }), c ? c.name : '', c ? '#/contacts/' + c.id : '#/tasks');
    } else {
      this.notify(t('rem.many', { n: due.length }), t('rem.manyBody'), '#/tasks');   // one summary, not a flood
    }
    seen.ids.push(...due.map(x => x.id));
    await DB.setMeta('notifiedTasks', seen);
  }
};

function reminderCard() {
  const status = Reminders.status();
  const text = { granted: t('rem.on'), default: t('rem.default'), denied: t('rem.denied'), unsupported: t('rem.unsupported') }[status];
  return `
    <div class="card" style="display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:14px">
      <div><b>🔔 ${t('rem.title')}</b><div class="small muted">${text}</div></div>
      ${status === 'default' ? `<button class="btn" data-action="enable-reminders">${t('rem.enable')}</button>` : ''}
      ${status === 'granted' ? `<button class="btn sm" data-action="test-reminder">${t('rem.test')}</button>` : ''}
    </div>`;
}
on('click', 'enable-reminders', () => Reminders.enable());
on('click', 'test-reminder', () => Reminders.notify('🔔 ' + t('rem.title'), t('rem.testBody'), '#/tasks'));

SETTINGS_SECTIONS.push(reminderCard);
AFTER_LOAD.push(() => {
  Reminders.check();
  setInterval(() => Reminders.check(), 60 * 1000);   // look again every minute
});

EXTRA_SEARCH_PROVIDERS.push(q => {
  const ql = q.toLowerCase();
  const items = state.tasks.filter(x => (x.title + ' ' + (x.notes || '')).toLowerCase().includes(ql)).slice(0, 4).map(x => {
    const c = x.contactId ? getContact(x.contactId) : null;
    return { href: c ? '#/contacts/' + c.id : '#/tasks', html: `☑️ ${highlight(x.title, q)}<div class="sr-sub">${c ? esc(c.name) + ' · ' : ''}${x.done ? '✓' : esc(dueText(x.due) || '')}</div>` };
  });
  return { title: t('tasks.title'), items };
});

addRoute('tasks', { render: renderTasksPage });
