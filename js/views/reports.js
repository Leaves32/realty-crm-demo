/* =====================================================================
   views/reports.js — reports with click-through ("drill-down")
   ---------------------------------------------------------------------
   Four questions a team lead asks every month:
     1. Where do our clients come from?          (contacts by source)
     2. How many deals sit at each stage, and how much are they worth?
     3. How many new clients did we add each month?
     4. Of the deals that start as New Lead, how many reach Completed?
   Every number is clickable and opens the records behind it — so a
   number is never a dead end, and you can check it yourself.

   Charts are drawn with plain HTML/SVG (no chart library needed).
   Chart rules used here: one colour for a single series (no legend
   needed — the title names it), thin bars with rounded ends that start
   from one baseline, value labels in text colour, hover tooltips, and a
   data table for every chart.
   ===================================================================== */
addStrings({
  'rep.title': ['Reports', '报表'],
  'rep.sub': ['Click any number or bar to see the records behind it.', '点任何数字或柱子，都能看到背后的具体记录。'],
  'rep.kpi.contacts': ['Contacts', '客户总数'], 'rep.kpi.deals': ['Deals', '交易总数'],
  'rep.kpi.closed': ['Closed value', '已成交金额'], 'rep.kpi.conv': ['New Lead → Completed', '新客户 → 成交 转化率'],
  'rep.source': ['Contacts by lead source', '客户来源分布'],
  'rep.stage': ['Deals per stage', '各阶段的交易'],
  'rep.stageHint': ['Bar = number of deals · text = total value', '柱子 = 交易数量 · 文字 = 总金额'],
  'rep.month': ['New contacts per month', '每月新增客户'],
  'rep.monthHint': ['Last 12 months, by the date the contact was added', '最近 12 个月，按客户录入日期统计'],
  'rep.funnel': ['Conversion: New Lead → Completed', '转化漏斗：新客户 → 成交'],
  'rep.funnelHint': ['How many deals reached each stage (using stage-change history). % = share of all deals.',
                     '每个阶段有多少交易走到过（根据进度变化记录）。百分比 = 占全部交易的比例。'],
  'rep.dealsN': ['{n} deals', '{n} 个交易'], 'rep.contactsN': ['{n} contacts', '{n} 位客户'],
  'rep.table': ['Show as table', '用表格显示'],
  'rep.colItem': ['Item', '项目'], 'rep.colCount': ['Count', '数量'], 'rep.colValue': ['Value', '金额'], 'rep.colShare': ['Share', '占比'],
  'rep.colMonth': ['Month', '月份'],
  'rep.stepOn': ['{pct}% moved on from the previous stage', '{pct}% 从上一阶段走到这里'],
  'drill.source': ['Lead source: {v}', '客户来源：{v}'], 'drill.stage': ['Deals at stage: {v}', '处于“{v}”阶段的交易'],
  'drill.month': ['Contacts added in {v}', '{v} 新增的客户'], 'drill.reached': ['Deals that reached: {v}', '走到过“{v}”阶段的交易'],
  'drill.allContacts': ['All contacts', '全部客户'], 'drill.allDeals': ['All deals', '全部交易'], 'drill.closed': ['Completed deals', '已成交的交易'],
  'drill.none': ['No records.', '没有记录。'],
  'drill.client': ['Client', '客户'], 'drill.deal': ['Deal', '交易'], 'drill.created': ['Added', '录入日期']
});

/* ---------- The numbers ---------- */
function monthKeys(n = 12) {
  const d = new Date(); d.setDate(1);
  const keys = [];
  for (let i = n - 1; i >= 0; i--) { const m = new Date(d.getFullYear(), d.getMonth() - i, 1); keys.push(toDateStr(m).slice(0, 7)); }
  return keys;
}
function monthLabel(key, long) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(locale(), long ? { month: 'long', year: 'numeric' } : { month: 'short' });
}
// Furthest stage a deal ever reached: its current stage, or an earlier one it was moved back from
function reachedIndex(d) {
  const history = state.activities.filter(a => a.type === 'Stage' && a.dealId === d.id).map(a => STAGES.indexOf(a.to));
  return Math.max(STAGES.indexOf(d.stage), ...history);
}

const REPORT_DATA = {
  source: () => {
    const keys = [...SOURCES, ...new Set(state.contacts.map(c => c.source).filter(s => !SOURCES.includes(s)))];
    return keys.map(s => ({ key: s, label: label(s), count: state.contacts.filter(c => c.source === s).length }))
      .filter(r => r.count).sort((a, b) => b.count - a.count);
  },
  stage: () => STAGES.map(s => {
    const deals = state.deals.filter(d => d.stage === s);
    return { key: s, label: label(s), count: deals.length, value: sum(deals, d => d.value) };
  }),
  month: () => monthKeys().map(k => ({ key: k, label: monthLabel(k), long: monthLabel(k, true),
    count: state.contacts.filter(c => (isoToDateStr(c.createdAt) || '').startsWith(k)).length })),
  funnel: () => STAGES.map((s, i) => ({ key: String(i), label: label(s), count: state.deals.filter(d => reachedIndex(d) >= i).length }))
};

/* What a click opens: a title + the matching records */
const DRILL = {
  source: k => ({ title: t('drill.source', { v: label(k) }), contacts: state.contacts.filter(c => c.source === k) }),
  stage: k => ({ title: t('drill.stage', { v: label(k) }), deals: state.deals.filter(d => d.stage === k) }),
  month: k => ({ title: t('drill.month', { v: monthLabel(k, true) }), contacts: state.contacts.filter(c => (isoToDateStr(c.createdAt) || '').startsWith(k)) }),
  reached: k => ({ title: t('drill.reached', { v: label(STAGES[k]) }), deals: state.deals.filter(d => reachedIndex(d) >= Number(k)) }),
  allContacts: () => ({ title: t('drill.allContacts'), contacts: state.contacts }),
  allDeals: () => ({ title: t('drill.allDeals'), deals: state.deals }),
  closed: () => ({ title: t('drill.closed'), deals: state.deals.filter(d => d.stage === 'Completed') })
};

on('click', 'drill', el => {
  const { title, contacts, deals } = DRILL[el.dataset.kind](el.dataset.key);
  const list = contacts || deals;
  const body = contacts
    ? `<table><thead><tr><th>${t('drill.client')}</th><th>${t('f.type')}</th><th>${t('f.stage')}</th><th>${t('f.source')}</th><th>${t('drill.created')}</th></tr></thead><tbody>
        ${[...contacts].sort((a, b) => a.name.localeCompare(b.name)).map(c => `<tr>
          <td class="first"><a href="#/contacts/${c.id}"><b>${esc(c.name)}</b></a></td>
          <td data-label="${t('f.type')}">${typeBadge(c.type)}</td><td data-label="${t('f.stage')}">${stageBadge(contactStage(c))}</td>
          <td data-label="${t('f.source')}">${esc(label(c.source))}</td><td data-label="${t('drill.created')}">${formatDate(isoToDateStr(c.createdAt))}</td></tr>`).join('')}</tbody></table>`
    : `<table><thead><tr><th>${t('drill.client')}</th><th>${t('drill.deal')}</th><th>${t('f.stage')}</th><th>${t('rep.colValue')}</th></tr></thead><tbody>
        ${[...deals].sort((a, b) => b.value - a.value).map(d => { const c = getContact(d.contactId); return `<tr>
          <td class="first">${c ? `<a href="#/contacts/${c.id}"><b>${esc(c.name)}</b></a>` : '—'}</td>
          <td data-label="${t('drill.deal')}">${sideBadge(d.side)} ${esc(dealName(d))}</td><td data-label="${t('f.stage')}">${stageBadge(d.stage)}</td>
          <td data-label="${t('rep.colValue')}">${money(d.value)}</td></tr>`; }).join('')}</tbody></table>`;
  openModal(`${modalHead(`${title} · ${contacts ? t('rep.contactsN', { n: list.length }) : t('rep.dealsN', { n: list.length })}`)}
    <div class="modal-body"><div class="table-card">${list.length ? body : `<div class="empty">${t('drill.none')}</div>`}</div></div>`, { wide: true });
});

/* ---------- Chart pieces ---------- */
// Horizontal bars (HTML). Each row is one button: label · bar · value
function hbars(rows, kind, valueText) {
  const max = Math.max(1, ...rows.map(r => r.count));
  return `<div class="hbars">${rows.map(r => `
    <button class="hbar-row" data-action="drill" data-kind="${kind}" data-key="${esc(r.key)}" data-tip="${esc(r.tip || `${r.label}: ${valueText(r)}`)}">
      <span class="hbar-label">${esc(r.label)}</span>
      <span class="hbar-track"><span class="hbar-fill" style="width:${r.count ? Math.max(2, r.count / max * 100) : 0}%"></span></span>
      <span class="hbar-value">${valueText(r)}</span>
    </button>`).join('')}</div>`;
}

// Column chart (SVG) for the monthly numbers
function columnChart(rows) {
  const W = 640, H = 220, top = 22, bottom = 28, left = 30, right = 8;
  const plotH = H - top - bottom, slot = (W - left - right) / rows.length, bw = Math.min(24, slot * 0.6);
  const max = Math.max(4, ...rows.map(r => r.count));
  const niceMax = Math.ceil(max / 4) * 4;
  const y = v => top + plotH - (v / niceMax) * plotH;
  const peak = rows.reduce((a, b) => (b.count > a.count ? b : a), rows[0]);
  const grid = [0, niceMax / 2, niceMax].map(v => `
    <line x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" ${v ? 'stroke-dasharray="2 4"' : ''}/>
    <text x="${left - 6}" y="${y(v) + 4}" text-anchor="end" class="viz-axis">${v}</text>`).join('');
  const bars = rows.map((r, i) => {
    const x = left + slot * i + (slot - bw) / 2, h = (r.count / niceMax) * plotH, yTop = top + plotH - h, rad = Math.min(4, h);
    // Rounded top (the data end), square at the baseline
    const path = h ? `M${x},${top + plotH} V${yTop + rad} Q${x},${yTop} ${x + rad},${yTop} H${x + bw - rad} Q${x + bw},${yTop} ${x + bw},${yTop + rad} V${top + plotH} Z` : '';
    const showLabel = r.count && (r === peak || i === rows.length - 1);     // label selectively: the peak and the latest month
    return `
      <g class="col" data-action="drill" data-kind="month" data-key="${r.key}" data-tip="${esc(`${r.long}: ${t('rep.contactsN', { n: r.count })}`)}" tabindex="0" role="button" aria-label="${esc(`${r.long}: ${r.count}`)}">
        <rect x="${left + slot * i}" y="${top}" width="${slot}" height="${plotH}" fill="transparent"/>
        ${path ? `<path d="${path}" fill="var(--series-1)"/>` : ''}
        ${showLabel ? `<text x="${x + bw / 2}" y="${yTop - 6}" text-anchor="middle" class="viz-value">${r.count}</text>` : ''}
        <text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" class="viz-axis">${esc(r.label)}</text>
      </g>`;
  }).join('');
  return `<svg class="viz-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('rep.month'))}">${grid}${bars}</svg>`;
}

function dataTable(head, rows) {
  return `<details class="viz-table"><summary>${t('rep.table')}</summary>
    <table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
}

/* ---------- The page ---------- */
function renderReports() {
  const src = REPORT_DATA.source(), stg = REPORT_DATA.stage(), mon = REPORT_DATA.month(), fun = REPORT_DATA.funnel();
  const total = state.deals.length;
  const closed = state.deals.filter(d => d.stage === 'Completed');
  const conv = total ? Math.round(closed.length / total * 100) : 0;
  const pct = n => (total ? Math.round(n / total * 100) : 0);
  const kpi = (kind, num, labelKey) => `<button class="card stat" data-action="drill" data-kind="${kind}"><div class="stat-num">${num}</div><div class="stat-label">${t(labelKey)}</div></button>`;
  return `
    <div class="page-head"><div><h1>${t('rep.title')}</h1><div class="sub">${t('rep.sub')}</div></div></div>
    <div class="stats">
      ${kpi('allContacts', state.contacts.length, 'rep.kpi.contacts')}
      ${kpi('allDeals', total, 'rep.kpi.deals')}
      ${kpi('closed', shortMoney(sum(closed, d => d.value)), 'rep.kpi.closed')}
      ${kpi('closed', conv + '%', 'rep.kpi.conv')}
    </div>
    <div class="viz">
      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h2>${t('rep.source')}</h2></div>
          ${hbars(src, 'source', r => `${r.count} · ${Math.round(r.count / Math.max(1, state.contacts.length) * 100)}%`)}
          ${dataTable([t('rep.colItem'), t('rep.colCount'), t('rep.colShare')], src.map(r => [esc(r.label), r.count, Math.round(r.count / Math.max(1, state.contacts.length) * 100) + '%']))}
        </div>
        <div class="card">
          <div class="card-head"><h2>${t('rep.stage')}</h2></div>
          <p class="hint">${t('rep.stageHint')}</p>
          ${hbars(stg, 'stage', r => `${r.count} · ${shortMoney(r.value)}`)}
          ${dataTable([t('rep.colItem'), t('rep.colCount'), t('rep.colValue')], stg.map(r => [esc(r.label), r.count, money(r.value)]))}
        </div>
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h2>${t('rep.month')}</h2></div>
          <p class="hint">${t('rep.monthHint')}</p>
          ${columnChart(mon)}
          ${dataTable([t('rep.colMonth'), t('rep.colCount')], mon.map(r => [esc(r.long), r.count]))}
        </div>
        <div class="card">
          <div class="card-head"><h2>${t('rep.funnel')}</h2></div>
          <p class="hint">${t('rep.funnelHint')}</p>
          ${hbars(fun.map((r, i) => ({ ...r, tip: `${r.label}: ${t('rep.dealsN', { n: r.count })}${i ? ' · ' + t('rep.stepOn', { pct: fun[i - 1].count ? Math.round(r.count / fun[i - 1].count * 100) : 0 }) : ''}` })),
            'reached', r => `${r.count} · ${pct(r.count)}%`)}
          ${dataTable([t('rep.colItem'), t('rep.colCount'), t('rep.colShare')], fun.map(r => [esc(r.label), r.count, pct(r.count) + '%']))}
        </div>
      </div>
    </div>
    <div id="vizTip" class="viz-tip" hidden></div>`;
}

/* Hover tooltip for anything inside a chart that has data-tip */
document.addEventListener('mouseover', e => {
  const el = e.target.closest && e.target.closest('.viz [data-tip]');
  const tip = $('#vizTip');
  if (!tip) return;
  if (!el) { tip.hidden = true; return; }
  tip.textContent = el.dataset.tip;
  tip.hidden = false;
});
document.addEventListener('mousemove', e => {
  const tip = $('#vizTip');
  if (tip && !tip.hidden) { tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; }
});
// Keyboard: Enter on a focused column opens its records
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches && e.target.matches('.viz-svg .col')) e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
});

addRoute('reports', { render: renderReports });
