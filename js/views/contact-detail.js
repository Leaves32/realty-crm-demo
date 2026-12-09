/* =====================================================================
   views/contact-detail.js — one contact's page  (#/contacts/<id>)
   ---------------------------------------------------------------------
   Left column  = who they are: profile, deals, follow-up …
   Right column = what happened: the Activity Timeline, newest first.

   The left column is built from a list of "panels". Later stages add
   panels (tasks, matching listings, marketing consent) by pushing to
   CONTACT_PANELS — this file does not need to change for that.
   ===================================================================== */
addStrings({
  'detail.notFound': ['This contact no longer exists.', '找不到这个客户，可能已经被删除。'],
  'detail.deals': ['Deals', '交易'], 'detail.addDeal': ['+ Add deal', '+ 新建交易'],
  'detail.noDeals': ['No deals yet.', '还没有交易。'],
  'detail.followUp': ['Next follow-up', '下次联系'],
  'detail.timeline': ['Activity timeline', '沟通记录'],
  'detail.log': ['Log', '记下来'],
  'detail.relatedDeal': ['Related deal (optional)', '关联的交易（可不选）'],
  'detail.noDeal': ['— None —', '— 不关联 —'],
  'detail.notePh': ['What happened? e.g. Called about the Richmond townhouse; wants to view on Saturday',
                    '记下这次沟通的内容，例如：打电话问了需求，客户想周六看房'],
  'detail.all': ['All', '全部'],
  'detail.noActivity': ['No activity yet — log the first one above.', '还没有沟通记录，在上面写下第一条吧。'],
  'detail.by': ['by {name}', '记录人：{name}'],
  'detail.value': ['Value', '金额'],
  'toast.logged': ['Activity logged', '已记下这次沟通'],
  'toast.writeNote': ['Write a short note first', '请先写几句沟通内容'],
  'toast.entryDeleted': ['Entry deleted', '已删除这条记录'],
  'confirm.deleteEntry': ['Delete this activity entry?', '确定要删除这条沟通记录吗？']
});

// Which activity types the timeline shows (per page view)
const timelineView = { type: 'All' };

/* Each panel: (contact) => HTML. Order = order on screen. */
const CONTACT_PANELS = [panelProfile, panelDeals, panelFollowUp];

function renderContactDetail(id) {
  const c = getContact(id);
  if (!c) return `<a class="back-link" href="#/contacts">${t('btn.back')}</a><div class="card empty">${t('detail.notFound')}</div>`;
  if (timelineView.contactId !== id) Object.assign(timelineView, { contactId: id, type: 'All' });   // new contact: show all types
  return `
    <a class="back-link" href="#/contacts">${t('btn.back')}</a>
    <div class="detail">
      <div>${CONTACT_PANELS.map(panel => panel(c)).join('')}</div>
      <div>${panelTimeline(c)}</div>
    </div>`;
}

function panelProfile(c) {
  const tel = digits(c.phone);
  return `
    <div class="card">
      <div class="profile-head">
        <span class="avatar lg">${esc(initials(c.name))}</span>
        <div style="flex:1;min-width:0">
          <h1>${esc(c.name)}</h1>
          <div class="tags" style="margin-top:6px">${typeBadge(c.type)} ${stageBadge(contactStage(c))} ${tagChips(c.tags)}</div>
        </div>
      </div>
      <div class="quick-actions">
        ${tel ? `<a class="btn sm" href="tel:${tel}">${t('btn.call')}</a>` : ''}
        ${c.email ? `<a class="btn sm" href="mailto:${esc(c.email)}">${t('btn.email')}</a>` : ''}
        <button class="btn sm" data-action="edit-contact" data-id="${c.id}">${t('btn.edit')}</button>
        ${can('contact.delete') ? `<button class="btn sm danger" data-action="delete-contact" data-id="${c.id}">${t('btn.delete')}</button>` : ''}
      </div>
      <dl class="kv" style="margin-top:14px">
        <dt>${t('f.phone')}</dt><dd>${esc(c.phone || '—')}</dd>
        <dt>${t('f.email')}</dt><dd>${esc(c.email || '—')}</dd>
        <dt>${t('f.language')}</dt><dd>${esc(c.language)}</dd>
        <dt>${t('f.source')}</dt><dd>${esc(label(c.source))}</dd>
        <dt>${t('f.areas')}</dt><dd>${esc(areaText(c.areas))}</dd>
        <dt>${t('f.budget')}</dt><dd>${money(c.budget)}</dd>
        <dt>${t('f.owner')}</dt><dd>${esc(userName(c.ownerId))}</dd>
        <dt>${t('cf.title')}</dt><dd>${consentBadge(c)}<div class="small muted">${esc(emailEligibility(c).reason)}</div></dd>
        <dt>${t('f.lastContact')}</dt><dd>${esc(agoText(lastContactDate(c)))}</dd>
        <dt>${t('f.created')}</dt><dd>${formatDate(isoToDateStr(c.createdAt))}</dd>
      </dl>
      ${c.notes ? `<div class="notes-box">${esc(c.notes)}</div>` : ''}
    </div>`;
}

/* One contact can have several deals (e.g. sell the townhouse, then buy a
   house). Each has its own stage dropdown — this is also how you change a
   stage on a phone, where drag & drop doesn't work. */
function panelDeals(c) {
  const deals = dealsOf(c.id).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  return `
    <div class="card">
      <div class="card-head"><h2>${t('detail.deals')} <span class="pill">${deals.length}</span></h2>
        <button class="btn sm" data-action="new-deal" data-contact="${c.id}">${t('detail.addDeal')}</button></div>
      ${deals.map(d => `
        <div class="mini-deal">
          <div class="top">
            <a href="#" data-action="edit-deal" data-id="${d.id}"><b>${esc(dealName(d))}</b></a>
            ${sideBadge(d.side)}
          </div>
          <div class="small muted">${t('detail.value')}: ${money(d.value)}${dealExtraInfo(d)}</div>
          <select data-change="deal-stage" data-id="${d.id}" aria-label="${t('f.stage')}">${optionsHtml(STAGES, d.stage)}</select>
        </div>`).join('') || `<div class="empty">${t('detail.noDeals')}</div>`}
    </div>`;
}
// Later stages add info here (e.g. assigned agent, commission)
function dealExtraInfo(d) { return ''; }

function panelFollowUp(c) {
  return `
    <div class="card">
      <div class="card-head"><h2>${t('detail.followUp')}</h2>${dueChip(c.nextFollowUp, { withDate: false })}</div>
      <input type="date" class="input" style="width:100%" data-change="set-follow-up" data-id="${c.id}" value="${esc(c.nextFollowUp || '')}" aria-label="${t('detail.followUp')}">
      <div class="quick-btns">
        <button class="btn sm" data-action="follow-up-in" data-id="${c.id}" data-days="1">${t('btn.tomorrow')}</button>
        <button class="btn sm" data-action="follow-up-in" data-id="${c.id}" data-days="3">${t('btn.plus3')}</button>
        <button class="btn sm" data-action="follow-up-in" data-id="${c.id}" data-days="7">${t('btn.plus7')}</button>
        <button class="btn sm ghost" data-action="follow-up-in" data-id="${c.id}" data-days="">${t('btn.none')}</button>
      </div>
    </div>`;
}

function activityText(a) {
  return a.type === 'Stage' && a.from ? t('stageChanged', { from: label(a.from), to: label(a.to) }) : a.note;
}

function panelTimeline(c) {
  const all = activitiesOf(c.id);
  const shown = timelineView.type === 'All' ? all : all.filter(a => a.type === timelineView.type);
  const deals = dealsOf(c.id);
  const typesPresent = ['All', ...ACTIVITY_TYPES.filter(type => all.some(a => a.type === type)), ...(all.some(a => a.type === 'Stage') ? ['Stage'] : [])];
  return `
    <div class="card">
      <div class="card-head"><h2>${t('detail.timeline')} <span class="pill">${all.length}</span></h2></div>
      <form class="activity-form" data-submit="add-activity" data-contact="${c.id}">
        <select name="type" class="input" aria-label="${t('th.type')}">${ACTIVITY_TYPES.map(type => `<option value="${type}">${ACTIVITY_ICONS[type]} ${esc(activityLabel(type))}</option>`).join('')}</select>
        <input type="datetime-local" name="date" class="input" value="${toLocalInputValue()}" aria-label="Date">
        <textarea name="note" class="input" placeholder="${esc(t('detail.notePh'))}"></textarea>
        <div class="form-foot">
          <select name="dealId" class="input" aria-label="${t('detail.relatedDeal')}">
            <option value="">${t('detail.relatedDeal')}</option>
            ${deals.map(d => `<option value="${d.id}">${esc(dealName(d))}</option>`).join('')}
          </select>
          <button class="btn primary" type="submit">${t('detail.log')}</button>
        </div>
      </form>
      <div class="chip-filter">${typesPresent.map(type => `
        <button type="button" class="${timelineView.type === type ? 'on' : ''}" data-action="timeline-filter" data-type="${type}">
          ${type === 'All' ? t('detail.all') : esc(activityLabel(type))}</button>`).join('')}
      </div>
      <ul class="timeline">
        ${shown.map(a => {
          const deal = a.dealId ? getDeal(a.dealId) : null;
          return `
          <li class="${a.type === 'Stage' || a.type === 'System' ? 'system' : ''}">
            <div class="t-icon">${ACTIVITY_ICONS[a.type] || '•'}</div>
            <div class="t-main">
              <div class="t-head">
                <span><span class="t-type">${esc(activityLabel(a.type))}</span> · ${esc(formatDateTime(a.date))}${deal ? ` · ${esc(dealName(deal))}` : ''}</span>
                <span>${a.userId ? esc(t('detail.by', { name: userName(a.userId) })) : ''}
                  <button type="button" class="t-del" data-action="delete-activity" data-id="${a.id}" title="${t('btn.delete')}">✕</button></span>
              </div>
              <div class="t-note">${esc(activityText(a))}</div>
            </div>
          </li>`; }).join('') || `<li class="empty">${t('detail.noActivity')}</li>`}
      </ul>
    </div>`;
}

/* ---------- Handlers ---------- */
on('submit', 'add-activity', async form => {
  const fd = new FormData(form);
  const note = (fd.get('note') || '').trim();
  if (!note) { showToast(t('toast.writeNote')); return; }
  const when = fd.get('date') ? new Date(fd.get('date')) : new Date();   // datetime-local is read as local time
  await saveRecord('activities', {
    id: uid('a'), contactId: form.dataset.contact, dealId: fd.get('dealId') || '', type: fd.get('type'),
    date: when.toISOString(), note, userId: currentUserId()
  });
  showToast(t('toast.logged'));
  render();
});

on('click', 'delete-activity', async el => {
  if (!confirm(t('confirm.deleteEntry'))) return;
  await deleteRecord('activities', el.dataset.id);
  showToast(t('toast.entryDeleted'));
  render();
});

on('click', 'timeline-filter', el => { timelineView.type = el.dataset.type; render(); });

on('change', 'deal-stage', async el => { await moveDealToStage(el.dataset.id, el.value); render(); });

async function setFollowUp(contactId, dateStr) {
  const c = getContact(contactId);
  const before = { ...c };
  c.nextFollowUp = dateStr;
  await saveRecord('contacts', c, { before });
  showToast(dateStr ? t('toast.fuSet', { date: formatDate(dateStr) }) : t('toast.fuCleared'));
  render();
}
on('change', 'set-follow-up', el => setFollowUp(el.dataset.id, el.value));
on('click', 'follow-up-in', el => setFollowUp(el.dataset.id, el.dataset.days === '' ? '' : addDays(Number(el.dataset.days))));
