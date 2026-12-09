/* =====================================================================
   app.js — builds the navigation, runs the global search, starts the app
   ===================================================================== */

/* Navigation items. `bottom: true` = shown in the phone's bottom bar;
   the rest go in the "More" sheet. Later stages add items here. */
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="8" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="15" width="7" height="6" rx="1.5"/>',
  contacts: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.2 3.2 0 010 6.3M18.5 14.8c1.7.7 2.7 2.4 3 5.2"/>',
  pipeline: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>',
  tasks: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 12.5l2.7 2.7L16.5 9"/>',
  listings: '<path d="M3 11l9-7 9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
  marketing: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',
  reports: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  import: '<path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path d="M4 14v5a1 1 0 001 1h14a1 1 0 001-1v-5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  mine: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'
};
const icon = name => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

const NAV_ITEMS = [
  { route: 'dashboard', label: 'nav.dashboard', bottom: true },
  { route: 'contacts', label: 'nav.contacts', bottom: true },
  { route: 'mine', label: 'nav.mine', icon: 'mine' },
  { route: 'pipeline', label: 'nav.pipeline', bottom: true },
  { route: 'tasks', label: 'nav.tasks', bottom: true },
  { route: 'listings', label: 'nav.listings' },
  { route: 'marketing', label: 'nav.marketing' },
  { route: 'reports', label: 'nav.reports' },
  { route: 'import', label: 'nav.import' },
  { route: 'settings', label: 'nav.settings' }
];
// Optional small number next to a nav item (e.g. overdue tasks); filled via NAV_BADGES
function navBadge(route) { return NAV_BADGES[route] ? NAV_BADGES[route]() : ''; }

function renderNav() {
  const link = item => `<a href="#/${item.route}" data-route="${item.route}">${icon(item.icon || item.route)}<span>${t(item.label)}</span>${navBadge(item.route)}</a>`;
  $('#sideNav').innerHTML = NAV_ITEMS.map(link).join('');
  const bottom = NAV_ITEMS.filter(i => i.bottom).slice(0, 4);
  const rest = NAV_ITEMS.filter(i => !bottom.includes(i));
  $('#bottomNav').innerHTML = bottom.map(link).join('') +
    `<button type="button" data-action="open-more">${icon('more')}<span>${t('nav.more')}</span></button>`;
  $('#moreSheetBody').innerHTML = rest.map(link).join('');
}
on('click', 'open-more', () => { $('#moreSheet').hidden = false; });
window.addEventListener('hashchange', () => { $('#moreSheet').hidden = true; });

// Runs after every screen redraw (router in core.js calls it)
function afterRender() {
  renderNav();
  const { name } = currentRoute();
  $$('[data-route]').forEach(a => a.classList.toggle('active', a.dataset.route === name));
}

// Language switched: redraw everything that has text in it
function onLanguageChange() { render(); }

/* ---------------------------------------------------------------------
   GLOBAL SEARCH (top bar)
   Searches contacts by name, phone, email, notes and tags, plus the text
   of every activity. Results appear in a dropdown; Enter opens the first.
   --------------------------------------------------------------------- */
addStrings({
  'search.contacts': ['Contacts', '客户'],
  'search.activities': ['In activity notes', '沟通记录里'],
  'search.none': ['No results for “{q}”', '没有找到“{q}”'],
  'search.more': ['See all matching contacts →', '查看所有匹配的客户 →']
});
// Other stages can add result groups: fn(q) -> { title, items: [{href, html}] }
const SEARCH_PROVIDERS = [searchContacts, searchActivities, ...EXTRA_SEARCH_PROVIDERS];

function searchContacts(q) {
  const ql = q.toLowerCase(), qd = digits(q);
  const items = state.contacts.filter(c =>
    [c.name, c.email, c.notes, ...(c.tags || []).map(label)].join(' ').toLowerCase().includes(ql) ||
    (qd.length >= 3 && digits(c.phone).includes(qd))
  ).slice(0, 6).map(c => {
    const where = c.notes && c.notes.toLowerCase().includes(ql) && !c.name.toLowerCase().includes(ql)
      ? highlight(truncate(c.notes, 70), q) : `${highlight(c.phone, qd.length >= 3 ? '' : q)} · ${highlight(c.email, q)}`;
    return { href: '#/contacts/' + c.id, html: `<b>${highlight(c.name, q)}</b> ${typeBadge(c.type)}<div class="sr-sub">${where}</div>` };
  });
  return { title: t('search.contacts'), items };
}
function searchActivities(q) {
  const ql = q.toLowerCase();
  const items = state.activities.filter(a => (a.note || '').toLowerCase().includes(ql))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(a => {
      const c = getContact(a.contactId);
      return { href: '#/contacts/' + a.contactId, html: `${ACTIVITY_ICONS[a.type] || ''} <b>${esc(c ? c.name : '?')}</b> <span class="sr-sub">${esc(formatDate(isoToDateStr(a.date)))}</span><div class="sr-sub">${highlight(truncate(a.note, 80), q)}</div>` };
    });
  return { title: t('search.activities'), items };
}

function runGlobalSearch() {
  const q = $('#globalSearch').value.trim();
  const box = $('#searchResults');
  if (q.length < 1) { box.hidden = true; return; }
  const groups = SEARCH_PROVIDERS.map(fn => fn(q)).filter(g => g.items.length);
  box.innerHTML = groups.length
    ? groups.map(g => `<div class="sr-group">${esc(g.title)}</div>` + g.items.map(i => `<a class="sr-item" href="${i.href}">${i.html}</a>`).join('')).join('') +
      `<a class="sr-item small" href="#/contacts" data-action="search-to-list">${t('search.more')}</a>`
    : `<div class="empty" style="padding:10px">${t('search.none', { q: esc(q) })}</div>`;
  box.hidden = false;
}
function closeSearch() { $('#searchResults').hidden = true; }

$('#globalSearch').addEventListener('input', runGlobalSearch);
$('#globalSearch').addEventListener('focus', runGlobalSearch);
$('#globalSearch').addEventListener('keydown', e => {
  if (e.key === 'Enter') { const first = $('#searchResults .sr-item'); if (first) { location.hash = first.getAttribute('href'); closeSearch(); } }
  if (e.key === 'Escape') { closeSearch(); e.target.blur(); }
});
document.addEventListener('click', e => { if (!e.target.closest('.search-wrap')) closeSearch(); });
$('#searchResults').addEventListener('click', e => { if (e.target.closest('.sr-item')) { closeSearch(); } });
// "See all": put the search text into the contact list's own filter
on('click', 'search-to-list', (el, e) => {
  e.preventDefault();
  contactsView.q = $('#globalSearch').value.trim();
  closeSearch();
  go('#/contacts');
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* ---------------------------------------------------------------------
   START
   --------------------------------------------------------------------- */
async function boot() {
  applyStaticText();
  renderNav();
  try {
    await DB.open();
    const migrated = await migrateFromLocalStorage();   // one-time import of the old version's data
    await ensureSeeded();                                // sample data for any empty store
    await loadState();                                   // IndexedDB -> memory
    for (const fn of AFTER_LOAD) await fn();
    render();
    if (migrated) showToast(t('settings.migrated', { ...migrated, date: formatDateTime(migrated.at) }));
  } catch (err) {
    console.error(err);
    $('#view').innerHTML = `<div class="card"><h2>Could not open the database</h2><p class="muted">${esc(err.message || err)}</p>
      <p class="muted">IndexedDB may be blocked (for example in some private-browsing modes). Try a normal window in Chrome, Edge, Safari or Firefox.</p></div>`;
  }
}
boot();
