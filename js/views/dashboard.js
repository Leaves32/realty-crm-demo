/* =====================================================================
   views/dashboard.js — "who do I need to contact today?"
   ---------------------------------------------------------------------
   The dashboard only READS data and groups it:
     overdue / today / next 7 days   (by each contact's next follow-up date)
   Rows link to the contact's page, where the follow-up can be changed.
   ===================================================================== */
addStrings({
  'dash.greeting': ['Good day 👋', '你好 👋'],
  'dash.overdue': ['Overdue', '已逾期'],
  'dash.today': ['Due today', '今天要做'],
  'dash.upcoming': ['Next 7 days', '未来 7 天'],
  'dash.snapshot': ['Pipeline by stage', '各阶段交易数'],
  'dash.recent': ['Recent activity', '最近的沟通记录'],
  'dash.followUp': ['Follow up', '跟进'],
  'stat.contacts': ['Contacts', '客户总数'],
  'stat.openDeals': ['Open deals', '进行中的交易'],
  'stat.pipeline': ['Pipeline value', '进行中交易总额'],
  'stat.today': ['Due today', '今天要做'],
  'stat.overdue': ['Overdue', '已逾期'],
  'empty.overdue': ['Nothing overdue — nice work! 🎉', '没有逾期的事项，做得好！🎉'],
  'empty.today': ['Nothing due today.', '今天没有要做的事。'],
  'empty.upcoming': ['Nothing scheduled this week.', '这周没有安排。'],
  'empty.recent': ['No activity yet.', '还没有沟通记录。'],
  'dash.stale': ['Not contacted in {n}+ days', '超过 {n} 天没联系的客户'],
  'dash.lastContact': ['Last contact: {date}', '上次联系：{date}'],
  'dash.daysSilent': ['{n} days', '{n} 天'],
  'empty.stale': ['Everyone has been contacted recently.', '所有客户最近都联系过。']
});

/* An "agenda item" is anything with a due date that needs doing.
   Each source returns a list of items; tasks.js adds the task source. */
const AGENDA_SOURCES = [
  () => state.contacts.filter(c => c.nextFollowUp).map(c => ({
    kind: 'followUp', due: c.nextFollowUp, contact: c,
    title: t('dash.followUp'), href: '#/contacts/' + c.id
  }))
];
function agendaItems() { return AGENDA_SOURCES.flatMap(source => source()); }

/* Contacts nobody has talked to for more than STALE_DAYS days — the
   people a busy team forgets. Based on the newest activity logged. */
const STALE_DAYS = 14;
function staleContacts() {
  const today = todayStr();
  return state.contacts.map(c => {
    const last = lastContactDate(c) || isoToDateStr(c.createdAt);
    return { c, last, days: last ? daysBetween(last, today) : 999 };
  }).filter(x => x.days > STALE_DAYS).sort((a, b) => b.days - a.days);
}

function renderDashboard() {
  const today = todayStr();
  const items = agendaItems().sort((a, b) => a.due.localeCompare(b.due));
  const overdue = items.filter(i => dueStatus(i.due) === 'overdue');
  const dueToday = items.filter(i => i.due === today);
  const upcoming = items.filter(i => dueStatus(i.due) === 'upcoming' && daysBetween(today, i.due) <= 7);
  const openDeals = state.deals.filter(d => d.stage !== 'Completed');
  const recent = [...state.activities].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const stale = staleContacts();

  const longDate = new Date().toLocaleDateString(locale(), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  return `
    <div class="page-head">
      <div><h1>${t('dash.greeting')}</h1><div class="sub">${esc(longDate)}</div></div>
    </div>

    <div class="stats">
      <a class="card stat" href="#/contacts"><div class="stat-num">${state.contacts.length}</div><div class="stat-label">${t('stat.contacts')}</div></a>
      <a class="card stat" href="#/pipeline"><div class="stat-num">${openDeals.length}</div><div class="stat-label">${t('stat.openDeals')}</div></a>
      <a class="card stat" href="#/pipeline"><div class="stat-num">${shortMoney(sum(openDeals, d => d.value))}</div><div class="stat-label">${t('stat.pipeline')}</div></a>
      ${can('deal.commission') ? `<a class="card stat" href="#/pipeline"><div class="stat-num">${shortMoney(sum(openDeals, d => d.commission))}</div><div class="stat-label">${t('stat.commission')}</div></a>` : ''}
      <div class="card stat amber"><div class="stat-num">${dueToday.length}</div><div class="stat-label">${t('stat.today')}</div></div>
      <div class="card stat red"><div class="stat-num">${overdue.length}</div><div class="stat-label">${t('stat.overdue')}</div></div>
    </div>

    <div class="grid-2">
      ${agendaCard(t('dash.overdue'), overdue, t('empty.overdue'), 'red')}
      ${agendaCard(t('dash.today'), dueToday, t('empty.today'), '')}
    </div>
    <div class="grid-2">
      ${agendaCard(t('dash.upcoming'), upcoming, t('empty.upcoming'), '')}
      <div class="card">
        <div class="card-head"><h2>${t('dash.snapshot')}</h2></div>
        ${stageBars()}
      </div>
    </div>
    <div class="grid-2">
      <div class="card">
        <div class="card-head"><h2>${t('dash.stale', { n: STALE_DAYS })} <span class="pill">${stale.length}</span></h2></div>
        <div class="list">${stale.map(staleRow).join('') || `<div class="empty">${t('empty.stale')}</div>`}</div>
      </div>
      <div class="card">
      <div class="card-head"><h2>${t('dash.recent')}</h2></div>
      <div class="list">${recent.map(recentRow).join('') || `<div class="empty">${t('empty.recent')}</div>`}</div>
      </div>
    </div>`;
}

function agendaCard(title, items, emptyText, pillClass) {
  return `
    <div class="card">
      <div class="card-head"><h2>${title} <span class="pill ${items.length ? pillClass : ''}">${items.length}</span></h2></div>
      <div class="list">${items.map(agendaRow).join('') || `<div class="empty">${emptyText}</div>`}</div>
    </div>`;
}

function agendaRow(item) {
  const c = item.contact;
  const status = dueStatus(item.due);
  const tel = c ? digits(c.phone) : '';
  return `
    <div class="row-item ${status}" data-action="go" data-href="${item.href}">
      <div>
        <div class="row-title">${item.icon || ''}${esc(item.title)}${c ? ` · ${esc(c.name)}` : ''} ${item.badge || (c ? typeBadge(c.type) : '')}</div>
        ${c ? `<div class="row-meta">${esc(label(contactStage(c)) || t('stage.none'))} · ${esc(areaText(c.areas))} · ${esc(c.phone)}</div>` : ''}
        ${item.meta ? `<div class="row-meta">${item.meta}</div>` : ''}
      </div>
      <div class="row-side">
        ${dueChip(item.due, { withDate: false })}
        ${item.actions || (tel ? `<a class="btn sm" href="tel:${tel}" data-action="noop">${t('btn.call')}</a>` : '')}
      </div>
    </div>`;
}

function staleRow({ c, days, last }) {
  const tel = digits(c.phone);
  return `
    <div class="row-item stale" data-action="go" data-href="#/contacts/${c.id}">
      <div>
        <div class="row-title">${esc(c.name)} ${typeBadge(c.type)}</div>
        <div class="row-meta">${t('dash.lastContact', { date: formatDate(last) })}</div>
      </div>
      <div class="row-side">
        <span class="due overdue">${t('dash.daysSilent', { n: days })}</span>
        ${tel ? `<a class="btn sm" href="tel:${tel}" data-action="noop">${t('btn.call')}</a>` : ''}
      </div>
    </div>`;
}

function recentRow(a) {
  const c = getContact(a.contactId);
  const text = activityText(a);      // defined in contact-detail.js
  return `
    <div class="row-item" style="border-left-width:1px" data-action="go" data-href="#/contacts/${a.contactId}">
      <div>
        <div class="row-title">${ACTIVITY_ICONS[a.type] || '•'} ${esc(activityLabel(a.type))} · ${esc(c ? c.name : '')}</div>
        <div class="row-meta">${esc(truncate(text, 90))}</div>
      </div>
      <div class="row-side small muted">${esc(formatDateTime(a.date))}</div>
    </div>`;
}

// Horizontal bars: how many open deals sit in each stage
function stageBars() {
  const counts = STAGES.map(s => state.deals.filter(d => d.stage === s).length);
  const max = Math.max(1, ...counts);
  return `<div class="list">${STAGES.map((s, i) => `
    <a href="#/pipeline" style="display:grid;grid-template-columns:110px 1fr 28px;gap:8px;align-items:center;color:var(--ink)">
      <span class="small">${esc(label(s))}</span>
      <span style="background:var(--bg);border-radius:4px;height:12px;overflow:hidden">
        <span style="display:block;height:100%;width:${(counts[i] / max) * 100}%;background:${STAGE_COLORS[i]}"></span>
      </span>
      <b class="small" style="text-align:right">${counts[i]}</b>
    </a>`).join('')}</div>`;
}

addRoute('dashboard', { render: renderDashboard });
