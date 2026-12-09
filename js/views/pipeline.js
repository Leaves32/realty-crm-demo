/* =====================================================================
   views/pipeline.js — kanban board of DEALS + the deal form
   ---------------------------------------------------------------------
   Since contacts and deals are now separate, the board shows deals: one
   client can appear twice (e.g. Sophia: selling AND buying).

   Drag & drop uses the browser's HTML5 API:
     dragstart (card)    -> remember which deal id is being dragged
     dragover  (column)  -> preventDefault() = "dropping here is allowed"
     drop      (column)  -> read the id, change the stage, save
   HTML5 drag & drop doesn't work with touch, so on phones you tap a card
   and change the stage in the form instead.
   ===================================================================== */
addStrings({
  'pipeline.title': ['Pipeline', '交易进度'],
  'pipeline.hint': ['Each column is a stage, left to right. Drag a deal card to the next column to move it forward. On a phone, tap a card and change its stage.',
                    '每一列是交易的一个阶段，从左到右推进。按住卡片拖到下一列，就表示交易进入下一步。手机上拖不动的话，点开卡片就能修改进度。'],
  'pipeline.newDeal': ['+ New deal', '+ 新建交易'],
  'pipeline.total': ['{amount} total', '合计 {amount}'],
  'pipeline.drop': ['Drop deals here', '把交易拖到这里'],
  'pipeline.all': ['All', '全部'],
  'pipeline.followUp': ['Follow-up', '下次联系'],
  'stage.desc': [
    ['Just came in, no real conversation yet', 'Needs discussed by phone or WeChat', 'Viewing homes with the client',
     'Offer written, negotiating the price', 'Offer accepted, waiting for inspection, financing and other conditions to clear', 'Deal closed, keys handed over'],
    ['刚认识，还没深入聊过', '已经电话或微信聊过需求', '正在带客户看房', '已经出价，正在和对方谈价格',
     '出价已被接受，等验房、贷款批下来等条件都没问题', '交易完成，已经交钥匙']
  ],
  'deal.new': ['New deal', '新建交易'], 'deal.edit': ['Edit deal', '编辑交易'],
  'deal.contact': ['Client', '客户'], 'deal.title': ['Deal name (optional)', '交易名称（可不填）'],
  'deal.titlePh': ['e.g. Buy – Richmond townhouse', '例如：买 Richmond 联排'],
  'deal.side': ['Buy or sell', '买房还是卖房'], 'deal.value': ['Price / value (CAD)', '金额（加元）'],
  'deal.area': ['Area', '区域'], 'deal.close': ['Expected closing date', '预计成交日期'],
  'deal.openContact': ['Open client →', '查看客户 →'],
  'toast.dealSaved': ['Deal saved', '交易已保存'], 'toast.dealDeleted': ['Deal deleted', '交易已删除'],
  'toast.pickContact': ['Choose a client first', '请先选择客户'],
  'confirm.deleteDeal': ['Delete this deal? Its timeline entries stay on the client.', '确定要删除这笔交易吗？客户的沟通记录会保留。']
});

const pipelineView = { side: '', mine: false };

// Which deals the board shows
function boardDeals() {
  return state.deals.filter(d => (!pipelineView.side || d.side === pipelineView.side) && (!pipelineView.mine || isMyDeal(d)));
}

function renderPipeline() {
  const deals = boardDeals();
  const sideBtn = (value, text) => `<button class="${pipelineView.side === value ? 'on' : ''}" data-action="pipeline-side" data-side="${value}">${text}</button>`;
  return `
    <div class="page-head">
      <div><h1>${t('pipeline.title')}</h1></div>
      <div class="page-actions">
        <div class="segmented">${sideBtn('', t('pipeline.all'))}${sideBtn('Buy', label('Buy'))}${sideBtn('Sell', label('Sell'))}</div>
        ${pipelineExtraFilters()}
        <button class="btn primary" data-action="new-deal">${t('pipeline.newDeal')}</button>
      </div>
    </div>
    <p class="hint">${t('pipeline.hint')}</p>
    <div class="board" id="board">
      ${STAGES.map((stage, i) => {
        const list = deals.filter(d => d.stage === stage);
        return `
          <div class="column" data-stage="${esc(stage)}">
            <div class="col-head" style="--accent:${STAGE_COLORS[i]}"><span>${esc(label(stage))}</span><span class="pill">${list.length}</span></div>
            <div class="col-desc">${esc(t('stage.desc')[i])}</div>
            <div class="col-sum">${t('pipeline.total', { amount: shortMoney(sum(list, d => d.value)) })}</div>
            <div class="col-body">${list.map(dealCard).join('') || `<div class="col-empty">${t('pipeline.drop')}</div>`}</div>
          </div>`;
      }).join('')}
    </div>`;
}
function pipelineExtraFilters() { return ''; }    // Stage 3 adds "My deals"

function dealCard(d) {
  const c = getContact(d.contactId);
  const fu = c ? c.nextFollowUp : '';
  return `
    <div class="deal-card ${dueStatus(fu) === 'overdue' ? 'is-overdue' : ''}" draggable="true" data-id="${d.id}" data-action="edit-deal">
      <div class="name">${esc(c ? c.name : '?')}</div>
      <div class="line">${sideBadge(d.side)}<b style="color:var(--ink)">${shortMoney(d.value)}</b></div>
      <div class="line"><span>📍 ${esc(label(d.area) || '—')}</span>${dealCardExtra(d)}</div>
      <div class="line"><span>${t('pipeline.followUp')}</span>${dueChip(fu, { withDate: false })}</div>
    </div>`;
}
function dealCardExtra(d) { return ''; }          // Stage 3 shows the agent

function setupDragAndDrop() {
  const board = $('#board');
  if (!board) return;
  board.addEventListener('dragstart', e => {
    const card = e.target.closest('.deal-card');
    if (!card) return;
    e.dataTransfer.setData('text/plain', card.dataset.id);
    e.dataTransfer.effectAllowed = 'move';
    card.classList.add('dragging');
  });
  board.addEventListener('dragend', e => {
    const card = e.target.closest('.deal-card');
    if (card) card.classList.remove('dragging');
    $$('.drag-over', board).forEach(col => col.classList.remove('drag-over'));
  });
  board.addEventListener('dragover', e => {
    const col = e.target.closest('.column');
    if (!col) return;
    e.preventDefault();
    col.classList.add('drag-over');
  });
  board.addEventListener('dragleave', e => {
    const col = e.target.closest('.column');
    if (col && !col.contains(e.relatedTarget)) col.classList.remove('drag-over');
  });
  board.addEventListener('drop', async e => {
    const col = e.target.closest('.column');
    if (!col) return;
    e.preventDefault();
    col.classList.remove('drag-over');
    await moveDealToStage(e.dataTransfer.getData('text/plain'), col.dataset.stage);
    render();
  });
}

on('click', 'pipeline-side', el => { pipelineView.side = el.dataset.side; render(); });

/* ---------- Deal form (modal) ---------- */
function openDealForm(id, presetContactId) {
  const d = id ? getDeal(id) : null;
  const contactId = d ? d.contactId : presetContactId;
  const c = contactId ? getContact(contactId) : null;
  const v = d || { side: c && c.type === 'Seller' ? 'Sell' : 'Buy', stage: 'New Lead', value: c ? c.budget : '', area: c && c.areas ? c.areas[0] : '' };
  const contactOptions = [...state.contacts].sort((a, b) => a.name.localeCompare(b.name))
    .map(x => `<option value="${x.id}" ${x.id === contactId ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
  openModal(`
    <form data-submit="save-deal" novalidate>
      ${modalHead(d ? t('deal.edit') : t('deal.new'))}
      <div class="modal-body">
        <input type="hidden" name="dealId" value="${esc(d ? d.id : '')}">
        <div class="form-grid">
          <label class="field full">${t('deal.contact')}
            <select name="contactId" ${d ? 'disabled' : ''}><option value="">—</option>${contactOptions}</select></label>
          <label class="field full">${t('deal.title')}<input name="title" value="${esc(v.title || '')}" placeholder="${esc(t('deal.titlePh'))}"></label>
          <label class="field">${t('deal.side')}<select name="side">${optionsHtml(SIDES, v.side)}</select></label>
          <label class="field">${t('f.stage')}<select name="stage">${optionsHtml(STAGES, v.stage)}</select></label>
          <label class="field">${t('deal.value')}<input name="value" type="number" min="0" step="10000" value="${esc(v.value || '')}"></label>
          <label class="field">${t('deal.area')}<select name="area">${optionsHtml(AREAS, v.area, { all: '—' })}</select></label>
          <label class="field">${t('deal.close')}<input name="expectedClose" type="date" value="${esc(v.expectedClose || '')}"></label>
          ${dealFormExtraFields(v)}
        </div>
      </div>
      <div class="modal-foot">
        ${d && canDeleteDeal() ? `<button type="button" class="btn danger" data-action="delete-deal" data-id="${d.id}">${t('btn.delete')}</button>` : ''}
        ${c ? `<a class="btn ghost" href="#/contacts/${c.id}">${t('deal.openContact')}</a>` : ''}
        <span class="spacer"></span>
        <button type="button" class="btn" data-action="close-modal">${t('btn.cancel')}</button>
        <button type="submit" class="btn primary">${t('btn.save')}</button>
      </div>
    </form>`);
}
function dealFormExtraFields(v) { return ''; }   // Stage 3 adds agent + commission
function canDeleteDeal() { return true; }

on('click', 'new-deal', el => openDealForm(null, el.dataset.contact));
on('click', 'edit-deal', (el, e) => { e.preventDefault(); openDealForm(el.dataset.id); });

on('submit', 'save-deal', async form => {
  const fd = new FormData(form);
  const id = fd.get('dealId');
  const existing = id ? getDeal(id) : null;
  const contactId = existing ? existing.contactId : fd.get('contactId');
  if (!contactId) { showToast(t('toast.pickContact')); return; }
  const data = {
    title: (fd.get('title') || '').trim(), side: fd.get('side'), value: Number(fd.get('value')) || 0,
    area: fd.get('area') || '', expectedClose: fd.get('expectedClose') || ''
  };
  readDealExtraFields(fd, data);
  const newStage = fd.get('stage');
  if (existing) {
    const before = { ...existing };
    Object.assign(existing, data);
    await saveRecord('deals', existing, { before });
    await moveDealToStage(existing.id, newStage, { quiet: true });   // logs the stage change if it changed
  } else {
    await saveRecord('deals', {
      id: uid('d'), contactId, ...data, stage: newStage,
      commission: data.commission ?? estimateCommission(data.value),
      agentId: data.agentId || (AGENTS.some(a => a.id === currentUserId()) ? currentUserId() : AGENTS[0].id),
      createdAt: new Date().toISOString(), closedAt: newStage === 'Completed' ? new Date().toISOString() : ''
    });
  }
  closeModal();
  showToast(t('toast.dealSaved'));
  render();
});
function readDealExtraFields(fd, data) { /* Stage 3 */ }

on('click', 'delete-deal', async el => {
  if (!can('deal.delete')) { showToast(t('toast.denied', { role: label(currentRole()) })); return; }
  if (!confirm(t('confirm.deleteDeal'))) return;
  const d = getDeal(el.dataset.id);
  await deleteRecord('deals', el.dataset.id, { summary: d ? dealName(d) : '' });
  closeModal();
  showToast(t('toast.dealDeleted'));
  render();
});

addRoute('pipeline', { render: renderPipeline, after: setupDragAndDrop });
