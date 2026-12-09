/* =====================================================================
   views/marketing.js — marketing consent (CASL) + bilingual templates
                        + SIMULATED bulk email
   ---------------------------------------------------------------------
   Canada's Anti-Spam Legislation (CASL), in plain words:
     · You need CONSENT before sending a marketing email.
       - Express consent: the person clearly said yes (signed form,
         website checkbox, recorded verbal yes …). Lasts until they
         unsubscribe.
       - Implied consent: e.g. they asked you a question (lasts 6 months)
         or bought/sold with you (lasts 2 years). It EXPIRES.
     · Every email must say who sent it, give a mailing address, and have
       an easy unsubscribe that is honoured within 10 business days.
     · You must be able to PROVE consent — so we store the date and how
       it was given.
   This page never sends anything. It builds previews only, and (if you
   choose) records "sent (simulated)" on each client's timeline.
   ===================================================================== */
addStrings({
  'mkt.title': ['Marketing email', '营销邮件'],
  'mkt.sub': ['Bulk email with consent checks (Canada\'s anti-spam law, CASL).', '带同意检查的群发邮件（加拿大反垃圾邮件法 CASL）。'],
  'mkt.tab.campaign': ['Bulk email', '群发邮件'], 'mkt.tab.templates': ['Templates', '邮件模板'],
  'mkt.simBanner': ['Simulation only — no email ever leaves this page. You will see previews of what each client would receive.',
                    '仅为模拟：不会真的发出任何邮件。你会看到每位客户将收到的邮件预览。'],
  'mkt.step1': ['1. Choose what to send', '1. 选择要发送的内容'],
  'mkt.step2': ['2. Choose who receives it', '2. 选择收件人'],
  'mkt.step3': ['3. Preview', '3. 预览'],
  'mkt.template': ['Template', '模板'], 'mkt.listing': ['Listing', '房源'], 'mkt.noListing': ['— No listing —', '— 不选房源 —'],
  'mkt.needListing': ['This template mentions a listing — please pick one.', '这个模板会提到房源，请先选一套房源。'],
  'mkt.matchOnly': ['Only clients who match this listing', '只发给和这套房源匹配的客户'],
  'mkt.canSend': ['{n} can receive it', '{n} 位可以收到'],
  'mkt.cannotSend': ['{n} cannot (greyed out)', '{n} 位不能发送（灰色显示）'],
  'mkt.selected': ['{n} selected', '已选 {n} 位'],
  'mkt.colClient': ['Client', '客户'], 'mkt.colEmail': ['Email', '邮箱'], 'mkt.colLang': ['Email language', '邮件语言'],
  'mkt.colConsent': ['Consent', '同意状态'], 'mkt.colWhy': ['Why', '原因'],
  'mkt.noAudience': ['Nobody matches these filters.', '没有符合条件的客户。'],
  'mkt.preview': ['Preview {n} emails', '预览 {n} 封邮件'],
  'mkt.hidePreview': ['Hide previews', '收起预览'],
  'mkt.logSent': ['Log as sent (simulated)', '记录为已发送（模拟）'],
  'mkt.logged': ['Simulated: {n} emails logged on client timelines. Nothing was actually sent.', '模拟完成：已在 {n} 位客户的沟通记录里登记。实际上没有发出任何邮件。'],
  'mkt.to': ['To', '收件人'], 'mkt.subject': ['Subject', '主题'],
  'mkt.unsubSim': ['Unsubscribe (simulate a click)', '退订（模拟客户点击）'],
  'mkt.unsubDone': ['{name} unsubscribed. They are now greyed out.', '{name} 已退订，现在显示为灰色。'],
  'mkt.sentNote': ['Marketing email (simulated): {subject}', '营销邮件（模拟发送）：{subject}'],
  'mkt.unsubNote': ['Unsubscribed from marketing emails', '退订了营销邮件'],
  'mkt.lang.zh': ['Chinese', '中文'], 'mkt.lang.en': ['English', '英文'],
  // footer (always added, cannot be removed)
  'mkt.footer': ['You are receiving this because you agreed to hear from Realty Team ({consent}).\nRealty Team · 100-1234 Example Street, Vancouver, BC (fictional address)\nDon\'t want these emails? Unsubscribe with one click below, or reply "STOP". We will stop within 10 business days.',
                 '您收到这封邮件，是因为您同意接收 Realty Team 的信息（{consent}）。\nRealty Team · 100-1234 Example Street, Vancouver, BC（虚构地址）\n不想再收到？点下面的退订链接，或回复“退订”。我们会在 10 个工作日内停止发送。'],
  'mkt.unsubLink': ['Unsubscribe', '退订'],
  // consent fields
  'cf.title': ['Marketing consent', '营销同意'],
  'cf.status': ['Consent', '同意状态'], 'cf.date': ['Consent date', '同意日期'], 'cf.method': ['How it was given', '同意方式'],
  'cf.hint': ['Canada\'s anti-spam law (CASL): marketing emails need consent. Implied consent expires — 6 months after an inquiry, 2 years after a purchase or sale.',
              '加拿大反垃圾邮件法（CASL）：发营销邮件需要客户同意。默示同意会过期——客户咨询后 6 个月，成交后 2 年。'],
  'why.noEmail': ['No email address', '没有邮箱'],
  'why.unsub': ['Unsubscribed on {date}', '已于 {date} 退订'],
  'why.none': ['No marketing consent on file', '没有营销同意记录'],
  'why.expired': ['Implied consent expired on {date}', '默示同意已于 {date} 过期'],
  'why.express': ['Express consent: {method}, {date}', '明示同意：{method}，{date}'],
  'why.implied': ['Implied consent until {date}', '默示同意，有效期到 {date}'],
  // templates tab
  'tpl.new': ['+ New template', '+ 新建模板'], 'tpl.edit': ['Edit template', '编辑模板'], 'tpl.newTitle': ['New template', '新建模板'],
  'tpl.nameEn': ['Name (English)', '名称（英文）'], 'tpl.nameZh': ['Name (Chinese)', '名称（中文）'],
  'tpl.subjectEn': ['Subject (English)', '主题（英文）'], 'tpl.bodyEn': ['Body (English)', '正文（英文）'],
  'tpl.subjectZh': ['Subject (Chinese)', '主题（中文）'], 'tpl.bodyZh': ['Body (Chinese)', '正文（中文）'],
  'tpl.needsListing': ['This template is about a listing', '这个模板和某套房源有关'],
  'tpl.vars': ['Variables you can use', '可以使用的变量'],
  'tpl.varsList': ['{{name}} client\'s name (Chinese name in Chinese emails) · {{area}} area · {{agent}} the client\'s agent · {{listing}} address · {{price}} · {{facts}} beds/baths/size · {{listingType}}',
                   '{{name}} 客户名字（中文邮件用中文名）· {{area}} 区域 · {{agent}} 负责经纪人 · {{listing}} 房源地址 · {{price}} 价格 · {{facts}} 几室几卫和面积 · {{listingType}} 房型'],
  'tpl.footerNote': ['The unsubscribe footer is added automatically to every email and cannot be removed.', '每封邮件都会自动加上退订说明，不能删除。'],
  'tpl.saved': ['Template saved', '模板已保存'], 'tpl.deleted': ['Template deleted', '模板已删除'],
  'tpl.confirmDelete': ['Delete this template?', '确定要删除这个模板吗？'],
  'tpl.needName': ['Please give the template a name', '请填写模板名称']
});
addLabels({
  'Express': '明示同意', 'Implied': '默示同意', 'None': '未同意', 'Unsubscribed': '已退订',
  'Signed form': '签字表格', 'Website form': '网站表单', 'Open house sign-in': '开放日签到表', 'Verbal (recorded)': '口头同意（有记录）',
  'WeChat message': '微信确认', 'Inquiry': '客户主动咨询', 'Past transaction': '曾经成交', 'Unsubscribe link': '退订链接'
});

const CONSENT_STATUSES = ['Express', 'Implied', 'None', 'Unsubscribed'];
const CONSENT_METHODS = ['Signed form', 'Website form', 'Open house sign-in', 'Verbal (recorded)', 'WeChat message', 'Inquiry', 'Past transaction'];

function plusDays(dateStr, n) { const d = parseDateStr(dateStr); d.setDate(d.getDate() + n); return toDateStr(d); }

// Implied consent lasts 2 years after a transaction, 6 months after an inquiry
function impliedExpiry(c) {
  if (!c.consentDate) return '';
  return plusDays(c.consentDate, c.consentMethod === 'Past transaction' ? 730 : 182);
}

/* THE compliance check: may we send this person a marketing email? */
function emailEligibility(c) {
  const status = c.consentStatus || 'None';
  if (!c.email) return { ok: false, reason: t('why.noEmail') };
  if (status === 'Unsubscribed') return { ok: false, reason: t('why.unsub', { date: formatDate(c.consentDate) }) };
  if (status === 'None') return { ok: false, reason: t('why.none') };
  if (status === 'Implied') {
    const until = impliedExpiry(c);
    if (!until || until < todayStr()) return { ok: false, expired: true, reason: t('why.expired', { date: formatDate(until) }) };
    return { ok: true, reason: t('why.implied', { date: formatDate(until) }) };
  }
  return { ok: true, reason: t('why.express', { method: label(c.consentMethod || '—'), date: formatDate(c.consentDate) }) };
}

function consentBadge(c) {
  const status = c.consentStatus || 'None';
  const e = emailEligibility(c);
  const style = status === 'Unsubscribed' ? 'background:var(--red-soft);color:var(--red);border-color:#f3c2c2'
    : e.expired ? 'background:var(--amber-soft);color:var(--amber);border-color:#f2dca5'
    : status === 'Express' ? 'background:var(--green-soft);color:var(--green);border-color:#bfe0c1'
    : status === 'Implied' ? 'background:var(--primary-soft);color:var(--primary)' : 'background:#eceff3;color:var(--muted)';
  return `<span class="badge" style="${style}">${esc(label(status))}${e.expired ? ' ⚠' : ''}</span>`;
}

/* Fields on the contact form (used by contacts.js) */
function consentFormFields(v) {
  return `
    <div class="field full" style="border-top:1px solid var(--line);padding-top:10px">${t('cf.title')}
      <span class="small" style="font-weight:400">${t('cf.hint')}</span></div>
    <label class="field">${t('cf.status')}<select name="consentStatus">${optionsHtml(CONSENT_STATUSES, v.consentStatus || 'None')}</select></label>
    <label class="field">${t('cf.date')}<input type="date" name="consentDate" value="${esc(v.consentDate || '')}"></label>
    <label class="field full">${t('cf.method')}<select name="consentMethod">${optionsHtml(v.consentMethod === 'Unsubscribe link' ? [...CONSENT_METHODS, 'Unsubscribe link'] : CONSENT_METHODS, v.consentMethod, { all: '—' })}</select></label>`;
}
function readConsentFields(fd) {
  const consentStatus = fd.get('consentStatus') || 'None';
  if (consentStatus === 'None') return { consentStatus, consentDate: '', consentMethod: '' };
  return { consentStatus, consentDate: fd.get('consentDate') || todayStr(), consentMethod: fd.get('consentMethod') || '' };
}

// Contacts from before this stage have no consent fields: fill them in once
AFTER_LOAD.push(async () => {
  for (const c of state.contacts.filter(c => c.consentStatus === undefined)) {
    Object.assign(c, typeof SEED_CONSENT !== 'undefined' && SEED_CONSENT[c.id] ? seedConsent(c.id) : { consentStatus: 'None', consentDate: '', consentMethod: '' });
    await saveRecord('contacts', c, { quiet: true });
  }
});

/* ---------- Building one email ---------- */
function fillTemplate(text, vars) { return String(text || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => (vars[k] ?? m)); }
function emailLang(c) { return c.language === '中文' ? 'zh' : 'en'; }
function getTemplate(id) { return state.templates.find(x => x.id === id); }
function tplName(tpl) { return (lang === 'zh' ? tpl.name_zh : tpl.name_en) || tpl.name_en || tpl.name_zh; }

function buildEmail(c, tpl, listing) {
  const lng = emailLang(c);
  return inLang(lng, () => {
    const cjk = (c.name.match(/[一-鿿]+/g) || []).join('');
    const vars = {
      name: lng === 'zh' ? (cjk || c.name) : c.name.split(' ')[0],
      area: label(listing ? listing.area : (c.areas || [])[0] || (lng === 'zh' ? '大温哥华' : 'Greater Vancouver')),
      agent: userName(c.ownerId),
      listing: listing ? listing.address : '',
      price: listing ? money(listing.price) : '',
      facts: listing ? listingFacts(listing) : '',
      listingType: listing ? (lng === 'zh' ? label(listing.type) : listing.type.toLowerCase()) : ''
    };
    return {
      lng,
      subject: fillTemplate(lng === 'zh' ? tpl.subject_zh : tpl.subject_en, vars),
      body: fillTemplate(lng === 'zh' ? tpl.body_zh : tpl.body_en, vars),
      footer: t('mkt.footer', { consent: `${label(c.consentStatus)} · ${label(c.consentMethod || '—')}` }),
      unsubLabel: t('mkt.unsubLink')
    };
  });
}

/* ---------- Page state ---------- */
const mktView = { tab: 'campaign', tplId: 'tpl-listing', listingId: 'L3', matchOnly: true, type: '', area: '', tag: '', excluded: new Set(), previews: false };

function audience() {
  const v = mktView;
  const listing = v.listingId ? getListing(v.listingId) : null;
  return state.contacts.filter(c =>
    (!v.type || c.type === v.type) && (!v.area || (c.areas || []).includes(v.area)) && (!v.tag || (c.tags || []).includes(v.tag)) &&
    (!(listing && v.matchOnly) || matchListing(c, listing))
  ).sort((a, b) => a.name.localeCompare(b.name)).map(c => ({ c, e: emailEligibility(c) }));
}
function recipients() { return audience().filter(r => r.e.ok && !mktView.excluded.has(r.c.id)).map(r => r.c); }

function renderMarketing() {
  const tabs = `<div class="segmented">
    <button class="${mktView.tab === 'campaign' ? 'on' : ''}" data-action="mkt-tab" data-tab="campaign">${t('mkt.tab.campaign')}</button>
    <button class="${mktView.tab === 'templates' ? 'on' : ''}" data-action="mkt-tab" data-tab="templates">${t('mkt.tab.templates')}</button></div>`;
  return `
    <div class="page-head">
      <div><h1>${t('mkt.title')}</h1><div class="sub">${t('mkt.sub')}</div></div>
      <div class="page-actions">${tabs}</div>
    </div>
    <div class="card sim-banner">🧪 ${t('mkt.simBanner')}</div>
    ${mktView.tab === 'templates' ? renderTemplatesTab() : renderCampaignTab()}`;
}
on('click', 'mkt-tab', el => { mktView.tab = el.dataset.tab; render(); });

function renderCampaignTab() {
  const v = mktView;
  if (!getTemplate(v.tplId) && state.templates.length) v.tplId = state.templates[0].id;
  const tpl = getTemplate(v.tplId);
  const listing = v.listingId ? getListing(v.listingId) : null;
  const rows = audience();
  const okRows = rows.filter(r => r.e.ok), badRows = rows.filter(r => !r.e.ok);
  const chosen = recipients();
  const missingListing = tpl && tpl.needsListing && !listing;
  return `
    <div class="card">
      <div class="card-head"><h2>${t('mkt.step1')}</h2></div>
      <div class="filters" style="padding:0">
        <label class="field">${t('mkt.template')}
          <select data-change="mkt-set" data-key="tplId">${state.templates.map(x => `<option value="${x.id}" ${x.id === v.tplId ? 'selected' : ''}>${esc(tplName(x))}</option>`).join('')}</select></label>
        <label class="field">${t('mkt.listing')}
          <select data-change="mkt-set" data-key="listingId"><option value="">${t('mkt.noListing')}</option>
            ${state.listings.filter(x => x.status === 'Active').map(x => `<option value="${x.id}" ${x.id === v.listingId ? 'selected' : ''}>${esc(x.address)} · ${shortMoney(x.price)}</option>`).join('')}</select></label>
        ${listing ? `<label class="inline-check" style="align-self:end;padding-bottom:8px"><input type="checkbox" data-change="mkt-set" data-key="matchOnly" ${v.matchOnly ? 'checked' : ''}> ${t('mkt.matchOnly')}</label>` : ''}
      </div>
      ${missingListing ? `<p class="small" style="color:var(--amber);margin:8px 0 0">⚠ ${t('mkt.needListing')}</p>` : ''}
    </div>

    <div class="card">
      <div class="card-head"><h2>${t('mkt.step2')}</h2>
        <span class="small"><b style="color:var(--green)">${t('mkt.canSend', { n: okRows.length })}</b> · <span class="muted">${t('mkt.cannotSend', { n: badRows.length })}</span> · ${t('mkt.selected', { n: chosen.length })}</span></div>
      <div class="filters" style="padding:0">
        <select data-change="mkt-set" data-key="type">${optionsHtml(TYPES, v.type, { all: t('all.types') })}</select>
        <select data-change="mkt-set" data-key="area">${optionsHtml(AREAS, v.area, { all: t('all.areas') })}</select>
        <select data-change="mkt-set" data-key="tag">${optionsHtml(allTags(), v.tag, { all: t('all.tags') })}</select>
      </div>
      ${rows.length ? `
      <div class="table-card" style="border:1px solid var(--line);border-radius:8px;margin-top:10px">
        <table>
          <thead><tr><th></th><th>${t('mkt.colClient')}</th><th>${t('mkt.colLang')}</th><th>${t('mkt.colConsent')}</th><th>${t('mkt.colWhy')}</th></tr></thead>
          <tbody>${[...okRows, ...badRows].map(({ c, e }) => `
            <tr class="${e.ok ? '' : 'row-disabled'}">
              <td class="no-label">${e.ok ? `<input type="checkbox" data-change="mkt-pick" data-id="${c.id}" ${v.excluded.has(c.id) ? '' : 'checked'} aria-label="${esc(c.name)}">` : '🚫'}</td>
              <td class="first"><a href="#/contacts/${c.id}"><b>${esc(c.name)}</b></a><div class="small muted">${esc(c.email || '—')}</div></td>
              <td data-label="${t('mkt.colLang')}">${t('mkt.lang.' + emailLang(c))}</td>
              <td data-label="${t('mkt.colConsent')}">${consentBadge(c)}</td>
              <td data-label="${t('mkt.colWhy')}" class="small" style="${e.ok ? '' : 'color:var(--red)'}">${esc(e.reason)}</td>
            </tr>`).join('')}</tbody>
        </table>
      </div>` : `<div class="empty">${t('mkt.noAudience')}</div>`}
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap">
        <button class="btn" data-action="mkt-preview" ${!chosen.length || missingListing ? 'disabled' : ''}>${v.previews ? t('mkt.hidePreview') : t('mkt.preview', { n: chosen.length })}</button>
        <button class="btn primary" data-action="mkt-log" ${!chosen.length || missingListing ? 'disabled' : ''}>${t('mkt.logSent')}</button>
      </div>
    </div>

    ${v.previews && tpl && !missingListing ? `
    <div class="card">
      <div class="card-head"><h2>${t('mkt.step3')} <span class="pill">${chosen.length}</span></h2></div>
      ${chosen.map(c => emailPreview(c, buildEmail(c, tpl, listing))).join('')}
    </div>` : ''}`;
}

function emailPreview(c, m) {
  return `
    <div class="email-preview">
      <div class="email-head">
        <div><span class="muted">${t('mkt.to')}:</span> <b>${esc(c.name)}</b> &lt;${esc(c.email)}&gt; · ${t('mkt.lang.' + m.lng)}</div>
        <div><span class="muted">${t('mkt.subject')}:</span> <b>${esc(m.subject)}</b></div>
      </div>
      <div class="email-body">${esc(m.body)}</div>
      <div class="email-foot">${esc(m.footer)}
        <div style="margin-top:6px"><button class="btn sm" data-action="mkt-unsub" data-id="${c.id}">🔕 ${esc(m.unsubLabel)}</button>
        <span class="small muted">← ${t('mkt.unsubSim')}</span></div>
      </div>
    </div>`;
}

on('change', 'mkt-set', el => {
  mktView[el.dataset.key] = el.type === 'checkbox' ? el.checked : el.value;
  if (el.dataset.key === 'tplId') {
    const tpl = getTemplate(el.value);
    if (tpl && !tpl.needsListing) mktView.listingId = '';
  }
  mktView.previews = false;
  render();
});
on('change', 'mkt-pick', el => {
  if (el.checked) mktView.excluded.delete(el.dataset.id); else mktView.excluded.add(el.dataset.id);
  render();
});
on('click', 'mkt-preview', () => { mktView.previews = !mktView.previews; render(); });

on('click', 'mkt-log', async () => {
  const tpl = getTemplate(mktView.tplId);
  const listing = mktView.listingId ? getListing(mktView.listingId) : null;
  const list = recipients();
  if (!tpl || !list.length) return;
  const now = new Date().toISOString();
  for (const c of list) {
    const m = buildEmail(c, tpl, listing);
    await saveRecord('activities', { id: uid('a'), contactId: c.id, dealId: '', listingId: '', type: 'Email', date: now,
      note: `Marketing email (simulated): ${m.subject}`, campaign: true, subject: m.subject, userId: currentUserId() }, { quiet: true });
  }
  await Audit.add('campaign', 'templates', tpl.id, `${tpl.name_en} → ${list.length}`, [{ field: 'recipients', from: '', to: list.map(c => c.name).join(', ') }]);
  mktView.previews = false;
  showToast(t('mkt.logged', { n: list.length }));
  render();
});

/* Simulate the client clicking "Unsubscribe" in the email footer */
on('click', 'mkt-unsub', async el => {
  const c = getContact(el.dataset.id);
  if (!c) return;
  const before = { ...c };
  Object.assign(c, { consentStatus: 'Unsubscribed', consentDate: todayStr(), consentMethod: 'Unsubscribe link' });
  await saveRecord('contacts', c, { before });
  await saveRecord('activities', { id: uid('a'), contactId: c.id, dealId: '', type: 'System', date: new Date().toISOString(),
    note: 'Unsubscribed from marketing emails', unsubscribe: true, userId: currentUserId() });
  showToast(t('mkt.unsubDone', { name: c.name }));
  render();
});

// Timeline text in the current language
const _activityTextMkt = activityText;
activityText = a => a.campaign ? t('mkt.sentNote', { subject: a.subject }) : a.unsubscribe ? t('mkt.unsubNote') : _activityTextMkt(a);

/* ---------- Templates tab ---------- */
function renderTemplatesTab() {
  return `
    <div class="card">
      <div class="card-head"><h2>${t('mkt.tab.templates')} <span class="pill">${state.templates.length}</span></h2>
        <button class="btn primary sm" data-action="tpl-edit">${t('tpl.new')}</button></div>
      <p class="hint">${t('tpl.footerNote')}</p>
      <div class="list">${state.templates.map(x => `
        <div class="row-item upcoming" data-action="tpl-edit" data-id="${x.id}" style="cursor:pointer">
          <div>
            <div class="row-title">✉️ ${esc(tplName(x))} ${x.needsListing ? `<span class="badge">${t('mkt.listing')}</span>` : ''}</div>
            <div class="row-meta">EN: ${esc(x.subject_en)}</div>
            <div class="row-meta">中文：${esc(x.subject_zh)}</div>
          </div>
          <div class="row-side"><button class="btn sm">${t('btn.edit')}</button></div>
        </div>`).join('')}
      </div>
    </div>`;
}

on('click', 'tpl-edit', el => {
  const x = el.dataset.id ? getTemplate(el.dataset.id) : null;
  const v = x || { needsListing: false };
  openModal(`
    <form data-submit="tpl-save" novalidate>
      ${modalHead(x ? t('tpl.edit') : t('tpl.newTitle'))}
      <div class="modal-body">
        <p class="hint"><b>${t('tpl.vars')}:</b> ${esc(t('tpl.varsList'))}</p>
        <div class="form-grid">
          <input type="hidden" name="tplId" value="${esc(x ? x.id : '')}">
          <label class="field">${t('tpl.nameEn')}<input name="name_en" value="${esc(v.name_en || '')}" autofocus></label>
          <label class="field">${t('tpl.nameZh')}<input name="name_zh" value="${esc(v.name_zh || '')}"></label>
          <label class="inline-check field full"><input type="checkbox" name="needsListing" ${v.needsListing ? 'checked' : ''}> ${t('tpl.needsListing')}</label>
          <label class="field full">${t('tpl.subjectEn')}<input name="subject_en" value="${esc(v.subject_en || '')}"></label>
          <label class="field full">${t('tpl.bodyEn')}<textarea name="body_en" rows="7">${esc(v.body_en || '')}</textarea></label>
          <label class="field full">${t('tpl.subjectZh')}<input name="subject_zh" value="${esc(v.subject_zh || '')}"></label>
          <label class="field full">${t('tpl.bodyZh')}<textarea name="body_zh" rows="7">${esc(v.body_zh || '')}</textarea></label>
        </div>
        <p class="small muted">🔒 ${t('tpl.footerNote')}</p>
      </div>
      <div class="modal-foot">
        ${x ? `<button type="button" class="btn danger" data-action="tpl-delete" data-id="${x.id}">${t('btn.delete')}</button>` : ''}
        <span class="spacer"></span>
        <button type="button" class="btn" data-action="close-modal">${t('btn.cancel')}</button>
        <button type="submit" class="btn primary">${t('btn.save')}</button>
      </div>
    </form>`, { wide: true });
});

on('submit', 'tpl-save', async form => {
  const fd = new FormData(form);
  const get = k => (fd.get(k) || '').trim();
  const data = { name_en: get('name_en'), name_zh: get('name_zh'), needsListing: !!fd.get('needsListing'),
    subject_en: get('subject_en'), body_en: get('body_en'), subject_zh: get('subject_zh'), body_zh: get('body_zh') };
  if (!data.name_en && !data.name_zh) { showToast(t('tpl.needName')); return; }
  const existing = fd.get('tplId') ? getTemplate(fd.get('tplId')) : null;
  if (existing) {
    const before = { ...existing };
    await saveRecord('templates', Object.assign(existing, data), { before });
  } else {
    await saveRecord('templates', { id: uid('tpl'), ...data, createdAt: new Date().toISOString() });
  }
  closeModal();
  showToast(t('tpl.saved'));
  render();
});

on('click', 'tpl-delete', async el => {
  if (!confirm(t('tpl.confirmDelete'))) return;
  await deleteRecord('templates', el.dataset.id);
  closeModal();
  showToast(t('tpl.deleted'));
  render();
});

addRoute('marketing', { render: renderMarketing });
