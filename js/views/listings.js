/* =====================================================================
   views/listings.js — fictional property listings + automatic matching
   ---------------------------------------------------------------------
   A listing = { id, address, area, type, price, beds, baths, sqft,
                 status 'Active'|'Sold', listedAt, soldAt, notes,
                 sellerContactId (if it is one of OUR seller clients) }

   MATCHING ("which buyers might like this home?") is a simple rule:
     1. the person is looking to buy (Buyer / Investor, or has an open
        Buy deal) — people whose purchase is already completed are skipped
     2. the listing is Active
     3. the listing's area is one of the client's preferred areas
     4. the price is between 50% and 105% of the client's budget
        (a little over budget is normal; far under is usually the wrong home)
   Results are sorted by how close the price is to the budget, and every
   match shows WHY it matched — staff trust a match they can explain.
   Real CRMs (Lofty, BoldTrail) do the same from MLS feeds and from what
   the client clicks on the agent's website.
   ===================================================================== */
addStrings({
  'listings.title': ['Listings', '房源'],
  'listings.sub': ['Fictional homes for practice — not real properties.', '练习用的虚构房源，不是真实房产。'],
  'listings.new': ['+ New listing', '+ 新增房源'],
  'listings.newTitle': ['New listing', '新增房源'], 'listings.editTitle': ['Edit listing', '编辑房源'],
  'listings.allTypes': ['All home types', '全部房型'], 'listings.allStatus': ['All statuses', '全部状态'],
  'listings.searchPh': ['Search address…', '搜索地址…'],
  'listings.count': ['{n} listings', '共 {n} 套房源'],
  'listings.none': ['No listings match these filters.', '没有符合条件的房源。'],
  'listings.notFound': ['Listing not found.', '找不到这套房源。'],
  'listings.back': ['← Listings', '← 返回房源列表'],
  'listings.buyers': ['Possibly interested buyers', '可能感兴趣的买家'],
  'listings.buyersHint': ['Clients whose preferred area matches and whose budget fits this price.', '意向区域相同、预算也合适的客户。'],
  'listings.noBuyers': ['No client matches this listing yet.', '目前没有客户匹配这套房源。'],
  'listings.soldNoMatch': ['This home is sold, so it is not matched to buyers.', '这套房已经卖出，不再匹配买家。'],
  'listings.possible': ['{n} possible buyers', '{n} 位可能的买家'],
  'listings.ourSeller': ['Our seller client', '我们的卖家客户'],
  'listings.ourListing': ['Our listing', '我们的房源'],
  'lf.address': ['Address', '地址'], 'lf.type': ['Home type', '房型'], 'lf.price': ['List price (CAD)', '挂牌价（加元）'],
  'lf.beds': ['Bedrooms', '卧室'], 'lf.baths': ['Bathrooms', '卫生间'], 'lf.sqft': ['Size (sq ft)', '面积（平方英尺）'],
  'lf.status': ['Status', '状态'], 'lf.listedAt': ['Listed on', '挂牌日期'], 'lf.seller': ['Seller (if our client)', '卖家（如果是我们的客户）'],
  'lf.noSeller': ['— Not our client —', '— 不是我们的客户 —'],
  'facts': ['{beds} bd · {baths} ba · {sqft} sq ft', '{beds} 室 · {baths} 卫 · {sqft} 平方英尺'],
  'match.panel': ['Matching listings', '匹配的房源'],
  'match.panelHint': ['Active listings in {areas} around the budget of {budget}.', '在 {areas}、预算 {budget} 左右的在售房源。'],
  'match.none': ['No active listing matches right now.', '目前没有匹配的在售房源。'],
  'match.notBuyer': ['Matching is for clients who are buying.', '房源匹配只针对要买房的客户。'],
  'match.area': ['📍 {area}', '📍 {area}'],
  'match.under': ['{n}% under budget', '比预算低 {n}%'],
  'match.over': ['{n}% over budget', '比预算高 {n}%'],
  'match.exact': ['On budget', '正好在预算内'],
  'match.budget': ['Budget {budget}', '预算 {budget}'],
  'match.send': ['Log as sent', '记录已发送'],
  'match.sent': ['Sent ✓', '已发送 ✓'],
  'match.sentNote': ['Sent listing: {address}', '已发送房源：{address}'],
  'toast.listingSaved': ['Listing saved', '房源已保存'], 'toast.listingDeleted': ['Listing deleted', '房源已删除'],
  'toast.sentLogged': ['Logged on {name}\'s timeline', '已记录到 {name} 的沟通记录'],
  'toast.needAddress': ['Please enter an address', '请填写地址'],
  'confirm.deleteListing': ['Delete this listing?', '确定要删除这套房源吗？'],
  'perm.listing.delete': ['Delete listings', '删除房源']
});
addLabels({ 'House': '独立屋', 'Townhouse': '联排别墅', 'Condo': '公寓', 'Active': '在售', 'Sold': '已售出' });

const LISTING_TYPES = ['House', 'Townhouse', 'Condo'];
const LISTING_STATUSES = ['Active', 'Sold'];
const LISTING_ICONS = { House: '🏡', Townhouse: '🏘️', Condo: '🏢' };
PERMISSIONS.Agent['listing.delete'] = true;
PERMISSIONS.Assistant['listing.delete'] = false;

function getListing(id) { return state.listings.find(x => x.id === id); }
function statusBadge(s) { return `<span class="badge st-${esc(s)}">${esc(label(s))}</span>`; }
function listingFacts(x) { return t('facts', { beds: x.beds, baths: x.baths, sqft: Number(x.sqft || 0).toLocaleString(locale()) }); }

/* ---------- The matching rule ---------- */
const MATCH_MIN = 0.5, MATCH_MAX = 1.05;

// What the client is shopping for: preferred areas + budget (open Buy deals win over the profile)
function buyerProfile(c) {
  const buyDeals = dealsOf(c.id).filter(d => d.side === 'Buy');
  const openBuys = buyDeals.filter(d => d.stage !== 'Completed');
  const isShopping = openBuys.length > 0 || (['Buyer', 'Investor'].includes(c.type) && buyDeals.length === 0);
  if (!isShopping) return null;
  const areas = [...new Set([...(c.areas || []), ...openBuys.map(d => d.area).filter(Boolean)])];
  const budget = openBuys.length ? Math.max(...openBuys.map(d => d.value || 0)) : c.budget;
  return budget ? { areas, budget } : null;
}

// Does listing x suit contact c? Returns null, or { score, reasons }
function matchListing(c, x) {
  const p = buyerProfile(c);
  if (!p || x.status !== 'Active' || !p.areas.includes(x.area)) return null;
  const ratio = x.price / p.budget;
  if (ratio < MATCH_MIN || ratio > MATCH_MAX) return null;
  const pct = Math.round(Math.abs(1 - ratio) * 100);
  const reasons = [
    { text: t('match.area', { area: label(x.area) }) },
    pct === 0 ? { text: t('match.exact') } : ratio > 1 ? { text: t('match.over', { n: pct }), warn: true } : { text: t('match.under', { n: pct }) },
    { text: t('match.budget', { budget: shortMoney(p.budget) }) }
  ];
  return { score: 100 - pct, reasons };
}
function reasonChips(reasons) {
  return `<div class="match-reasons">${reasons.map(r => `<span class="reason ${r.warn ? 'warn' : ''}">${esc(r.text)}</span>`).join('')}</div>`;
}
function matchesForContact(c) {
  return state.listings.map(x => ({ x, m: matchListing(c, x) })).filter(r => r.m).sort((a, b) => b.m.score - a.m.score);
}
function buyersForListing(x) {
  return state.contacts.map(c => ({ c, m: matchListing(c, x) })).filter(r => r.m).sort((a, b) => b.m.score - a.m.score);
}
function wasSent(c, x) { return state.activities.some(a => a.contactId === c.id && a.listingId === x.id); }

/* "Log as sent": the clerk sent the listing by WeChat (Chinese-speaking
   clients) or email, and records it on the client's timeline. */
on('click', 'send-listing', async el => {
  const c = getContact(el.dataset.contact), x = getListing(el.dataset.listing);
  if (!c || !x) return;
  await saveRecord('activities', { id: uid('a'), contactId: c.id, dealId: '', listingId: x.id,
    type: c.language === '中文' ? 'WeChat' : 'Email', date: new Date().toISOString(),
    note: `Sent listing: ${x.address}`, userId: currentUserId() });
  showToast(t('toast.sentLogged', { name: c.name }));
  render();
});
function sendButton(c, x) {
  return wasSent(c, x)
    ? `<span class="small" style="color:var(--green)">${t('match.sent')}</span>`
    : `<button class="btn sm" data-action="send-listing" data-contact="${c.id}" data-listing="${x.id}">${t('match.send')}</button>`;
}
const _activityTextListings = activityText;
activityText = a => {
  if (a.listingId) { const x = getListing(a.listingId); return t('match.sentNote', { address: x ? x.address : a.note.replace('Sent listing: ', '') }); }
  return _activityTextListings(a);
};

/* ---------- Listings page ---------- */
const listingsView = { q: '', area: '', type: '', status: 'Active' };

function renderListingsPage() {
  const v = listingsView;
  const list = state.listings.filter(x =>
    (!v.q || x.address.toLowerCase().includes(v.q.toLowerCase())) &&
    (!v.area || x.area === v.area) && (!v.type || x.type === v.type) && (!v.status || x.status === v.status)
  ).sort((a, b) => (a.status === b.status ? 0 : a.status === 'Active' ? -1 : 1) || b.listedAt.localeCompare(a.listedAt));
  return `
    <div class="page-head">
      <div><h1>${t('listings.title')}</h1><div class="sub">${t('listings.sub')}</div></div>
      <div class="page-actions"><button class="btn primary" data-action="new-listing">${t('listings.new')}</button></div>
    </div>
    <div class="card filters">
      <input type="search" placeholder="${esc(t('listings.searchPh'))}" value="${esc(v.q)}" data-input="listings-filter" data-key="q">
      <select data-change="listings-filter" data-key="area">${optionsHtml(AREAS, v.area, { all: t('all.areas') })}</select>
      <select data-change="listings-filter" data-key="type">${optionsHtml(LISTING_TYPES, v.type, { all: t('listings.allTypes') })}</select>
      <select data-change="listings-filter" data-key="status">${optionsHtml(LISTING_STATUSES, v.status, { all: t('listings.allStatus') })}</select>
    </div>
    <div class="result-count">${t('listings.count', { n: list.length })}</div>
    <div class="listing-grid" id="listingGrid">${list.map(listingCard).join('') || `<div class="card empty">${t('listings.none')}</div>`}</div>`;
}

function listingCard(x) {
  const n = x.status === 'Active' ? buyersForListing(x).length : 0;
  return `
    <a class="card listing-card" href="#/listings/${x.id}">
      <div class="listing-photo ${esc(x.type)}">${statusBadge(x.status)}${LISTING_ICONS[x.type] || '🏠'}</div>
      <div class="listing-body">
        <div class="listing-price">${money(x.price)}</div>
        <div><b>${esc(x.address)}</b></div>
        <div class="listing-facts">${esc(label(x.type))} · ${esc(label(x.area))}</div>
        <div class="listing-facts">${esc(listingFacts(x))}</div>
        <div class="small" style="margin-top:4px">
          ${x.sellerContactId ? `<span class="tag VIP">${t('listings.ourListing')}</span> ` : ''}
          ${n ? `<span style="color:var(--primary);font-weight:600">👥 ${t('listings.possible', { n })}</span>` : ''}
        </div>
      </div>
    </a>`;
}

on('input', 'listings-filter', el => {
  listingsView[el.dataset.key] = el.value;
  // Only redraw the grid while typing, so the search box keeps focus
  const tmp = document.createElement('div');
  tmp.innerHTML = renderListingsPage();
  $('#listingGrid').innerHTML = tmp.querySelector('#listingGrid').innerHTML;
  $('.result-count').innerHTML = tmp.querySelector('.result-count').innerHTML;
});
on('change', 'listings-filter', el => { listingsView[el.dataset.key] = el.value; render(); });

/* ---------- Listing detail ---------- */
function renderListingDetail(id) {
  const x = getListing(id);
  if (!x) return `<a class="back-link" href="#/listings">${t('listings.back')}</a><div class="card empty">${t('listings.notFound')}</div>`;
  const seller = x.sellerContactId ? getContact(x.sellerContactId) : null;
  const buyers = buyersForListing(x);
  return `
    <a class="back-link" href="#/listings">${t('listings.back')}</a>
    <div class="detail">
      <div class="card">
        <div class="listing-photo big ${esc(x.type)}">${statusBadge(x.status)}${LISTING_ICONS[x.type] || '🏠'}</div>
        <div class="listing-price" style="font-size:22px">${money(x.price)}</div>
        <h1 style="font-size:18px;margin:4px 0 2px">${esc(x.address)}</h1>
        <div class="muted">${esc(label(x.type))} · ${esc(label(x.area))} · ${esc(listingFacts(x))}</div>
        <div class="quick-actions">
          <button class="btn sm" data-action="edit-listing" data-id="${x.id}">${t('btn.edit')}</button>
          ${can('listing.delete') ? `<button class="btn sm danger" data-action="delete-listing" data-id="${x.id}">${t('btn.delete')}</button>` : ''}
        </div>
        <dl class="kv" style="margin-top:14px">
          <dt>${t('lf.status')}</dt><dd>${statusBadge(x.status)}</dd>
          <dt>${t('lf.listedAt')}</dt><dd>${formatDate(x.listedAt)}</dd>
          ${seller ? `<dt>${t('listings.ourSeller')}</dt><dd><a href="#/contacts/${seller.id}">${esc(seller.name)}</a></dd>` : ''}
        </dl>
        ${x.notes ? `<div class="notes-box">${esc(x.notes)}</div>` : ''}
      </div>
      <div class="card">
        <div class="card-head"><h2>👥 ${t('listings.buyers')} <span class="pill">${buyers.length}</span></h2></div>
        <p class="hint">${x.status === 'Active' ? t('listings.buyersHint') : t('listings.soldNoMatch')}</p>
        <div class="list">${buyers.map(({ c, m }) => `
          <div class="row-item upcoming">
            <div>
              <div class="row-title"><a href="#/contacts/${c.id}">${esc(c.name)}</a> ${typeBadge(c.type)} ${tagChips(c.tags)}</div>
              ${reasonChips(m.reasons)}
            </div>
            <div class="row-side">${sendButton(c, x)}</div>
          </div>`).join('') || (x.status === 'Active' ? `<div class="empty">${t('listings.noBuyers')}</div>` : '')}
        </div>
      </div>
    </div>`;
}

/* ---------- "Matching listings" panel on the contact page ---------- */
function panelListings(c) {
  const p = buyerProfile(c);
  if (!p) return '';                       // sellers etc.: no panel at all
  const matches = matchesForContact(c);
  return `
    <div class="card">
      <div class="card-head"><h2>🏠 ${t('match.panel')} <span class="pill">${matches.length}</span></h2></div>
      <p class="hint">${t('match.panelHint', { areas: p.areas.map(label).join(' / '), budget: shortMoney(p.budget) })}</p>
      <div class="list">${matches.slice(0, 5).map(({ x, m }) => `
        <div class="row-item upcoming">
          <div>
            <div class="row-title"><a href="#/listings/${x.id}">${LISTING_ICONS[x.type]} ${esc(x.address)}</a></div>
            <div class="row-meta">${money(x.price)} · ${esc(label(x.type))} · ${esc(listingFacts(x))}</div>
            ${reasonChips(m.reasons)}
          </div>
          <div class="row-side">${sendButton(c, x)}</div>
        </div>`).join('') || `<div class="empty">${t('match.none')}</div>`}
      </div>
    </div>`;
}
CONTACT_PANELS.splice(CONTACT_PANELS.indexOf(panelDeals) + 1, 0, panelListings);

/* ---------- Listing form ---------- */
function openListingForm(id) {
  const x = id ? getListing(id) : null;
  const v = x || { type: 'Condo', status: 'Active', area: AREAS[0], listedAt: todayStr(), beds: 2, baths: 2 };
  openModal(`
    <form data-submit="save-listing" novalidate>
      ${modalHead(x ? t('listings.editTitle') : t('listings.newTitle'))}
      <div class="modal-body"><div class="form-grid">
        <input type="hidden" name="listingId" value="${esc(x ? x.id : '')}">
        <label class="field full">${t('lf.address')}<input name="address" value="${esc(v.address || '')}" autofocus></label>
        <label class="field">${t('deal.area')}<select name="area">${optionsHtml(AREAS, v.area)}</select></label>
        <label class="field">${t('lf.type')}<select name="type">${optionsHtml(LISTING_TYPES, v.type)}</select></label>
        <label class="field">${t('lf.price')}<input name="price" type="number" min="0" step="1000" value="${esc(v.price ?? '')}"></label>
        <label class="field">${t('lf.status')}<select name="status">${optionsHtml(LISTING_STATUSES, v.status)}</select></label>
        <label class="field">${t('lf.beds')}<input name="beds" type="number" min="0" value="${esc(v.beds ?? '')}"></label>
        <label class="field">${t('lf.baths')}<input name="baths" type="number" min="0" value="${esc(v.baths ?? '')}"></label>
        <label class="field">${t('lf.sqft')}<input name="sqft" type="number" min="0" value="${esc(v.sqft ?? '')}"></label>
        <label class="field">${t('lf.listedAt')}<input name="listedAt" type="date" value="${esc(v.listedAt || '')}"></label>
        <label class="field full">${t('lf.seller')}
          <select name="sellerContactId"><option value="">${t('lf.noSeller')}</option>
            ${state.contacts.filter(c => c.type === 'Seller' || c.id === v.sellerContactId).map(c => `<option value="${c.id}" ${c.id === v.sellerContactId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select></label>
        <label class="field full">${t('f.notes')}<textarea name="notes">${esc(v.notes || '')}</textarea></label>
      </div></div>
      <div class="modal-foot"><span class="spacer"></span>
        <button type="button" class="btn" data-action="close-modal">${t('btn.cancel')}</button>
        <button type="submit" class="btn primary">${t('btn.save')}</button>
      </div>
    </form>`);
}
on('click', 'new-listing', () => openListingForm());
on('click', 'edit-listing', el => openListingForm(el.dataset.id));

on('submit', 'save-listing', async form => {
  const fd = new FormData(form);
  const address = (fd.get('address') || '').trim();
  if (!address) { showToast(t('toast.needAddress')); return; }
  const num = k => Number(fd.get(k)) || 0;
  const data = { address, area: fd.get('area'), type: fd.get('type'), price: num('price'), status: fd.get('status'),
    beds: num('beds'), baths: num('baths'), sqft: num('sqft'), listedAt: fd.get('listedAt') || todayStr(),
    sellerContactId: fd.get('sellerContactId') || '', notes: (fd.get('notes') || '').trim() };
  const existing = fd.get('listingId') ? getListing(fd.get('listingId')) : null;
  let rec;
  if (existing) {
    const before = { ...existing };
    if (data.status === 'Sold' && existing.status !== 'Sold') data.soldAt = todayStr();
    if (data.status === 'Active') data.soldAt = '';
    rec = Object.assign(existing, data);
    await saveRecord('listings', rec, { before });
  } else {
    rec = await saveRecord('listings', { id: uid('L'), ...data, soldAt: data.status === 'Sold' ? todayStr() : '', createdAt: new Date().toISOString() });
  }
  closeModal();
  showToast(t('toast.listingSaved'));
  go('#/listings/' + rec.id);
  render();
});

on('click', 'delete-listing', async el => {
  if (!can('listing.delete')) { showToast(t('toast.denied', { role: label(currentRole()) })); return; }
  if (!confirm(t('confirm.deleteListing'))) return;
  await deleteRecord('listings', el.dataset.id);
  showToast(t('toast.listingDeleted'));
  go('#/listings');
});

/* Global search: find listings by address */
EXTRA_SEARCH_PROVIDERS.push(q => {
  const ql = q.toLowerCase();
  const items = state.listings.filter(x => (x.address + ' ' + (x.notes || '')).toLowerCase().includes(ql)).slice(0, 4).map(x => ({
    href: '#/listings/' + x.id,
    html: `${LISTING_ICONS[x.type]} ${highlight(x.address, q)} ${statusBadge(x.status)}<div class="sr-sub">${money(x.price)} · ${esc(label(x.area))}</div>`
  }));
  return { title: t('listings.title'), items };
});

addRoute('listings', { render: id => id ? renderListingDetail(id) : renderListingsPage() });
