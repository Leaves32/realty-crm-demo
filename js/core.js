/* =====================================================================
   core.js — helpers every screen uses
   ---------------------------------------------------------------------
     §1 Fixed lists (stages, types, areas …)
     §2 Small utilities (escape HTML, money, ids)
     §3 Dates
     §4 In-memory state + save/delete (writes go to IndexedDB, see db.js)
     §5 Record helpers (contact stage, last contact, follow-up status …)
     §6 Shared bits of HTML (badges, tags, <option> lists)
     §7 Modal + toast
     §8 Event system (data-action / data-change / data-input / data-submit)
     §9 Router (#/contacts/c1 -> which screen to draw)
   ===================================================================== */

/* ---------- §1 Fixed lists. Stored values are always English. ---------- */
const STAGES = ['New Lead', 'Contacted', 'Showing', 'Offer', 'Subject Removal', 'Completed'];
const STAGE_COLORS = ['#90a4ae', '#42a5f5', '#7e57c2', '#ffa726', '#ef6c00', '#43a047'];
const TYPES = ['Buyer', 'Seller', 'Investor'];
const SIDES = ['Buy', 'Sell'];
const AREAS = ['Burnaby', 'Coquitlam', 'North Vancouver', 'Richmond', 'Surrey',
               'Vancouver East', 'Vancouver West', 'West Vancouver'];
const LANGUAGES = ['中文', 'English'];
const SOURCES = ['Website', 'WeChat', 'Referral', 'Open House'];
const ACTIVITY_TYPES = ['Call', 'Email', 'WeChat', 'SMS', 'Showing', 'Note'];
const ACTIVITY_ICONS = { Call: '📞', Email: '✉️', WeChat: '💬', SMS: '📱', Showing: '🏠', Note: '📝', Stage: '➜', System: '⚙️' };
const SUGGESTED_TAGS = ['VIP', 'First-time buyer', 'Investor', 'Needs Chinese', 'Past client', 'Upsizing', 'School district', 'Presale'];

// Team members (fictional). Roles matter from Stage 3 on.
const USERS = [
  { id: 'u1', name: 'Alex Lin', role: 'Agent' },
  { id: 'u2', name: 'Mia Wong', role: 'Agent' },
  { id: 'u3', name: 'Jamie Zhou', role: 'Assistant' }
];
const AGENTS = USERS.filter(u => u.role === 'Agent');
function userName(id) { const u = USERS.find(x => x.id === id); return u ? u.name : '—'; }

/* Who is "signed in". This is a DEMO role switcher (see roles.js), not real
   authentication — anyone can pick any user. */
let currentUser = USERS[0];
function currentUserId() { return currentUser.id; }
function currentRole() { return currentUser.role; }

/* ROLE-BASED ACCESS CONTROL (RBAC): one table says what each role may do.
   The UI hides what you may not do, AND every action checks can() again.
   In a real CRM the SERVER must also check, because anyone can edit the
   JavaScript in their own browser. */
const PERMISSIONS = {
  Agent:     { 'contact.delete': true,  'deal.delete': true,  'deal.commission': true,  'audit.view': true },
  Assistant: { 'contact.delete': false, 'deal.delete': false, 'deal.commission': false, 'audit.view': true }
};
function can(permission) { return !!(PERMISSIONS[currentRole()] || {})[permission]; }

/* "Mine": deals assigned to me (agents), or clients I have open tasks for (assistants) */
function isMyDeal(d) {
  if (currentRole() === 'Agent') return d.agentId === currentUserId();
  return state.tasks.some(x => !x.done && x.assigneeId === currentUserId() && (x.dealId === d.id || x.contactId === d.contactId));
}
function isMyContact(c) {
  if (currentRole() === 'Agent') return c.ownerId === currentUserId() || dealsOf(c.id).some(d => d.agentId === currentUserId());
  return state.tasks.some(x => !x.done && x.assigneeId === currentUserId() && x.contactId === c.id);
}

/* ---------- §2 Small utilities ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* SECURITY: anything a user typed must be "escaped" before it goes into
   innerHTML, otherwise a note like <img src=x onerror=alert(1)> would run
   as code (an "XSS" attack). Every template below wraps user data in esc(). */
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

// Unique id such as "c-lq3k9x2ab". Real databases generate these for you.
function uid(prefix = 'id') { return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

const moneyFmt = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
function money(n) { return n ? moneyFmt.format(n) : '—'; }
function shortMoney(n) {                        // 1250000 -> "$1.25M", 850000 -> "$850K"
  if (!n) return '$0';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
  return '$' + Math.round(n / 1e3) + 'K';
}
function truncate(s, len) { s = String(s || ''); return s.length > len ? s.slice(0, len - 1) + '…' : s; }
function initials(name) { return String(name || '?').split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).map(w => w[0]).join('').slice(0, 2).toUpperCase() || String(name || '?')[0]; }
function digits(s) { return String(s || '').replace(/\D/g, ''); }
function sum(list, fn) { return list.reduce((total, x) => total + (Number(fn(x)) || 0), 0); }

/* Wrap matches of `q` in <mark>, escaping everything else. */
function highlight(text, q) {
  text = String(text ?? '');
  if (!q) return esc(text);
  const lower = text.toLowerCase(), needle = q.toLowerCase();
  let out = '', i = 0, hit;
  while ((hit = lower.indexOf(needle, i)) !== -1) {
    out += esc(text.slice(i, hit)) + '<mark>' + esc(text.slice(hit, hit + needle.length)) + '</mark>';
    i = hit + needle.length;
  }
  return out + esc(text.slice(i));
}

/* ---------- §3 Dates ----------
   Due dates are stored as "YYYY-MM-DD" strings (they sort and compare
   correctly as text). Moments in time (activity times) are full ISO strings.
   We build date strings from LOCAL time — toISOString() is UTC, which in
   Vancouver would flip to "tomorrow" after 4 pm. */
function toDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function todayStr() { return toDateStr(new Date()); }
function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return toDateStr(d); }
function daysAgoISO(n, hour = 10, minute = 0) { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(hour, minute, 0, 0); return d.toISOString(); }
function parseDateStr(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function daysBetween(a, b) { return Math.round((parseDateStr(b) - parseDateStr(a)) / 86400000); }
function isoToDateStr(iso) { return iso ? toDateStr(new Date(iso)) : ''; }
function formatDate(s) { return s ? parseDateStr(s).toLocaleDateString(locale(), { month: 'short', day: 'numeric', year: 'numeric' }) : '—'; }
function formatDateTime(iso) {
  return new Date(iso).toLocaleString(locale(), { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
// <input type="datetime-local"> needs "YYYY-MM-DDTHH:mm" in local time
function toLocalInputValue(d = new Date()) {
  return `${toDateStr(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
// "3 days ago" style text for a YYYY-MM-DD string
function agoText(dateStr) {
  if (!dateStr) return t('fu.never');
  const n = daysBetween(dateStr, todayStr());
  return n <= 0 ? t('ago.today') : t('ago.days', { n });
}

/* ---------- §4 In-memory state ----------
   On start, app.js copies every IndexedDB store into `state` (the data is
   small). Screens read from `state` synchronously; every change goes
   through saveRecord / deleteRecord, which write to IndexedDB first and
   then update `state`. */
const state = { contacts: [], deals: [], activities: [], tasks: [], audit: [], listings: [], templates: [] };

// Functions to run once after the data has loaded (e.g. start the reminder timer)
const AFTER_LOAD = [];
// Small counters shown next to nav items: route -> function returning HTML
const NAV_BADGES = {};
// Functions to run after every screen redraw (e.g. the role button in the top bar)
const AFTER_RENDER = [];
// Extra groups for the global search box (each: query -> { title, items })
const EXTRA_SEARCH_PROVIDERS = [];

async function saveRecord(store, record, opts = {}) {
  const isNew = !state[store].some(x => x.id === record.id);
  record.updatedAt = new Date().toISOString();
  try {
    await DB.put(store, record);
  } catch (err) {
    console.error(err);
    showToast(t('toast.saveFail'));
    throw err;
  }
  const list = state[store];
  const i = list.findIndex(x => x.id === record.id);
  if (i >= 0) list[i] = record; else list.push(record);
  if (typeof Audit !== 'undefined' && !opts.quiet) await Audit.onSave(store, record, isNew, opts);   // roles.js
  return record;
}

async function deleteRecord(store, id, opts = {}) {
  const old = state[store].find(x => x.id === id);
  await DB.delete(store, id);
  if (typeof Audit !== 'undefined' && old && !opts.quiet) await Audit.onDelete(store, old, opts);
  state[store] = state[store].filter(x => x.id !== id);
}

/* ---------- §5 Record helpers ---------- */
function getContact(id) { return state.contacts.find(c => c.id === id); }
function getDeal(id) { return state.deals.find(d => d.id === id); }
function dealsOf(contactId) { return state.deals.filter(d => d.contactId === contactId); }
function activitiesOf(contactId) {
  return state.activities.filter(a => a.contactId === contactId).sort((a, b) => b.date.localeCompare(a.date));
}
function dealName(d) { return d.title || `${label(d.side)} · ${label(d.area)}`; }

/* A contact's stage comes from their deals: the furthest-along OPEN deal,
   or "Completed" if every deal is closed, or '' if they have no deal yet. */
function contactStage(c) {
  const deals = dealsOf(c.id);
  const open = deals.filter(d => d.stage !== 'Completed');
  if (open.length) return STAGES[Math.max(...open.map(d => STAGES.indexOf(d.stage)))];
  return deals.length ? 'Completed' : '';
}

// Last real contact = newest activity that a person logged (not system entries)
function lastContactDate(c) {
  const a = state.activities.filter(x => x.contactId === c.id && x.type !== 'Stage' && x.type !== 'System')
    .sort((x, y) => y.date.localeCompare(x.date))[0];
  return a ? isoToDateStr(a.date) : '';
}

/* Follow-up urgency for a YYYY-MM-DD date: 'none' | 'overdue' | 'today' | 'upcoming' */
function dueStatus(dateStr) {
  if (!dateStr) return 'none';
  const today = todayStr();
  return dateStr < today ? 'overdue' : dateStr === today ? 'today' : 'upcoming';
}
function dueText(dateStr) {
  const status = dueStatus(dateStr);
  if (status === 'none') return t('fu.notSet');
  const diff = daysBetween(todayStr(), dateStr);
  if (status === 'today') return t('fu.today');
  if (status === 'overdue') return diff === -1 ? t('fu.overdue1') : t('fu.overdueN', { n: -diff });
  return diff === 1 ? t('fu.tomorrow') : t('fu.inN', { n: diff });
}
function dueChip(dateStr, { withDate = true } = {}) {
  const status = dueStatus(dateStr);
  if (status === 'none') return `<span class="due none">${t('fu.notSet')}</span>`;
  const urgent = status === 'overdue' || status === 'today';
  const text = withDate ? formatDate(dateStr) + (urgent ? ' · ' + dueText(dateStr) : '') : dueText(dateStr);
  return `<span class="due ${status}" title="${esc(formatDate(dateStr))}">${esc(text)}</span>`;
}

/* Estimated commission. A common BC split for the buyer's agent is
   3.22% on the first $100,000 + 1.15% on the rest. Real teams use their
   own agreements; this only gives a sensible default. */
function estimateCommission(value) {
  const v = Number(value) || 0;
  return Math.round(0.0322 * Math.min(v, 100000) + 0.0115 * Math.max(v - 100000, 0));
}

/* ---------- §6 Shared bits of HTML ---------- */
function typeBadge(type) { return type ? `<span class="badge t-${esc(type)}">${esc(label(type))}</span>` : ''; }
function sideBadge(side) { return `<span class="badge s-${esc(side)}">${esc(label(side))}</span>`; }
function stageBadge(stage) { return `<span class="badge">${esc(stage ? label(stage) : t('stage.none'))}</span>`; }
function tagChips(tags = []) { return tags.map(tg => `<span class="tag ${tg === 'VIP' ? 'VIP' : ''}">${esc(label(tg))}</span>`).join(' '); }
function areaText(areas = []) { return areas.map(a => label(a)).join(', ') || '—'; }

// <option> list; values stay English, the visible text is translated
function optionsHtml(values, selected, { all, labeler = label } = {}) {
  return (all !== undefined ? `<option value="">${esc(all)}</option>` : '') +
    values.map(v => `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(labeler(v))}</option>`).join('');
}

/* ---------- §7 Modal + toast ---------- */
function openModal(html, { wide = false } = {}) {
  const box = $('#modalBox');
  box.className = 'modal' + (wide ? ' wide' : '');
  box.innerHTML = html;
  $('#modal').classList.add('open');
  document.body.classList.add('modal-open');
  const first = box.querySelector('[autofocus]');
  if (first) first.focus();
}
function closeModal() {
  $('#modal').classList.remove('open');
  document.body.classList.remove('modal-open');
  $('#modalBox').innerHTML = '';
}
function modalHead(title) {
  return `<div class="modal-head"><h2>${title}</h2><button type="button" class="x" data-action="close-modal" aria-label="${t('btn.close')}">×</button></div>`;
}

let toastTimer;
function showToast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ---------- §8 Event system ("event delegation") ----------
   Instead of attaching a listener to every button after every redraw, we
   listen ONCE on the document. Elements declare what they do:
     <button data-action="new-contact">          -> on('click', 'new-contact', fn)
     <select data-change="contacts-filter">      -> on('change', ...)
     <input  data-input="contacts-filter">       -> on('input', ...)
     <form   data-submit="save-contact">         -> on('submit', ...)
   Each screen file registers its own handlers with on(). */
const HANDLERS = { click: {}, change: {}, input: {}, submit: {} };
function on(type, name, fn) { HANDLERS[type][name] = fn; }

document.addEventListener('click', e => {
  if (e.target.id === 'modal') { closeModal(); return; }                 // click on the dark backdrop
  if (e.target.id === 'moreSheet') { e.target.hidden = true; return; }
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = HANDLERS.click[el.dataset.action];
  if (fn) fn(el, e);
});
['change', 'input'].forEach(type => document.addEventListener(type, e => {
  const el = e.target.closest(`[data-${type}]`);
  if (!el) return;
  const fn = HANDLERS[type][el.dataset[type]];
  if (fn) fn(el, e);
}));
document.addEventListener('submit', e => {
  const fn = HANDLERS.submit[e.target.dataset.submit];
  if (fn) { e.preventDefault(); fn(e.target, e); }
});

on('click', 'close-modal', () => closeModal());
on('click', 'go', el => go(el.dataset.href));
on('click', 'noop', () => {});        // e.g. a tel: link inside a clickable row
on('click', 'toggle-lang', () => setLanguage(lang === 'en' ? 'zh' : 'en'));

/* ---------- §9 Router ----------
   The part after # in the address bar decides the screen:
     #/dashboard        -> dashboard
     #/contacts         -> contact list
     #/contacts/c-123   -> that contact's detail page
   Browser Back/Forward work for free, and every screen has its own link.
   Each view file calls addRoute(name, { render(param) -> html, after?(param) }). */
const ROUTES = {};
function addRoute(name, def) { ROUTES[name] = def; }

function currentRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const name = ROUTES[parts[0]] ? parts[0] : 'dashboard';
  return { name, param: parts[1] ? decodeURIComponent(parts[1]) : null };
}

let lastRouteKey = '';
function render() {
  const { name, param } = currentRoute();
  const route = ROUTES[name];
  $('#view').innerHTML = route.render(param);
  $$('[data-route]').forEach(a => a.classList.toggle('active', a.dataset.route === name));
  if (route.after) route.after(param);
  const key = name + '/' + (param || '');
  if (key !== lastRouteKey) { window.scrollTo(0, 0); lastRouteKey = key; }
  if (typeof afterRender === 'function') afterRender();
  AFTER_RENDER.forEach(fn => fn());
}
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
window.addEventListener('hashchange', () => { closeModal(); render(); });

/* Change a deal's stage and log it on the timeline (an "audit trail").
   Used by drag & drop, the stage dropdowns and the deal form. */
async function moveDealToStage(dealId, newStage, { quiet = false } = {}) {
  const d = getDeal(dealId);
  if (!d || d.stage === newStage) return;
  const from = d.stage;
  const before = { ...d };
  d.stage = newStage;
  d.closedAt = newStage === 'Completed' ? (d.closedAt || new Date().toISOString()) : '';
  await saveRecord('deals', d, { before });
  await saveRecord('activities', {
    id: uid('a'), contactId: d.contactId, dealId: d.id, type: 'Stage',
    date: new Date().toISOString(), from, to: newStage, note: `Stage changed: ${from} → ${newStage}`, userId: currentUserId()
  });
  const c = getContact(d.contactId);
  if (!quiet) showToast(t('toast.moved', { name: c ? c.name : dealName(d), stage: label(newStage) }));
}

