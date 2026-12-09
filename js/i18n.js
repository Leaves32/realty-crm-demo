/* =====================================================================
   i18n.js — English ⇄ 中文  ("i18n" = internationalisation)
   ---------------------------------------------------------------------
   Two ideas:
   1. UI text lives in a dictionary: one key -> [English, 中文].
      Every screen file registers the words it needs with addStrings(),
      so the translations sit right next to the code that uses them.
         t('btn.save')                       -> "Save" / "保存"
         t('count', { n: 3 })                -> fills in {n}
   2. Stored values (stages, types, areas …) are ALWAYS saved in English.
      label('Showing') only changes how they are DISPLAYED (看房中).
      One stored value means filters, CSV, reports and old data keep
      working whichever language is on screen.
   ===================================================================== */
const STRINGS = {};      // key -> [en, zh]
const LABELS_ZH = {};    // stored English value -> Chinese display name

function addStrings(dict) { Object.assign(STRINGS, dict); }
function addLabels(dict) { Object.assign(LABELS_ZH, dict); }

const LANG_KEY = 'realtyCrmDemo.lang';

// Starting language: ?lang=zh in the URL wins (handy for sharing a Chinese
// link), then the last choice saved in this browser, then English.
// (A UI preference like this is fine in localStorage; the CRM DATA lives in IndexedDB.)
let lang = (() => {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (fromUrl === 'zh' || fromUrl === 'en') return fromUrl;
  try { const saved = localStorage.getItem(LANG_KEY); if (saved === 'zh' || saved === 'en') return saved; } catch (e) { /* storage blocked */ }
  return 'en';
})();

function t(key, vars) {
  const pair = STRINGS[key];
  let s = pair ? pair[lang === 'zh' ? 1 : 0] : key;
  if (vars && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}
function label(value) { return lang === 'zh' ? (LABELS_ZH[value] || value) : value; }
// Run fn with a different language, e.g. to write an email in the CLIENT's language
function inLang(lng, fn) { const prev = lang; lang = lng; try { return fn(); } finally { lang = prev; } }
function locale() { return lang === 'zh' ? 'zh-CN' : 'en-CA'; }

// Fixed text written in the HTML carries data-i18n="key" (text) or
// data-i18n-ph="key" (placeholder). This swaps them to the current language.
function applyStaticText(root = document) {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('app.title');
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
}

function setLanguage(next) {
  lang = next;
  try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
  // Keep ?lang= in the address bar so a copied link opens in the same language
  const url = new URL(location.href);
  url.searchParams.set('lang', lang);
  history.replaceState(null, '', url);
  applyStaticText();
  if (typeof onLanguageChange === 'function') onLanguageChange();
}

/* ---------- Words shared by many screens ---------- */
addStrings({
  'app.title': ['Realty Team CRM Demo', '地产团队客户管理（CRM）演示'],
  'brand.name': ['Realty Team CRM', '地产团队 CRM'],
  'banner.zh': ['', '学习演示，客户资料均为虚构'],
  'lang.switch': ['中文', 'English'],
  'search.placeholder': ['Search name, phone, email, notes…', '搜索姓名、电话、邮箱、备注…'],

  'nav.dashboard': ['Dashboard', '首页'],
  'nav.contacts': ['Contacts', '客户'],
  'nav.pipeline': ['Pipeline', '交易进度'],
  'nav.tasks': ['Tasks', '任务'],
  'nav.mine': ['My clients', '我的客户'],
  'nav.listings': ['Listings', '房源'],
  'nav.marketing': ['Marketing', '营销邮件'],
  'nav.reports': ['Reports', '报表'],
  'nav.import': ['Import CSV', '导入 CSV'],
  'nav.settings': ['Settings', '设置'],
  'nav.more': ['More', '更多'],

  'btn.save': ['Save', '保存'], 'btn.cancel': ['Cancel', '取消'], 'btn.delete': ['Delete', '删除'],
  'btn.edit': ['Edit', '编辑'], 'btn.add': ['Add', '添加'], 'btn.close': ['Close', '关闭'],
  'btn.done': ['Done', '完成'], 'btn.clear': ['Clear', '清空'], 'btn.back': ['← Back', '← 返回'],
  'btn.call': ['📞 Call', '📞 打电话'], 'btn.email': ['✉️ Email', '✉️ 发邮件'],
  'btn.tomorrow': ['Tomorrow', '明天'], 'btn.plus3': ['+3 days', '3 天后'], 'btn.plus7': ['+1 week', '1 周后'],
  'btn.none': ['None', '不设置'],

  'f.name': ['Full name', '姓名'], 'f.phone': ['Phone', '电话'], 'f.email': ['Email', '邮箱'],
  'f.type': ['Client type', '客户类型'], 'f.stage': ['Stage', '目前进度'],
  'f.budget': ['Budget / price (CAD)', '预算 / 售价（加元）'], 'f.areas': ['Preferred areas', '关注区域'],
  'f.language': ['Preferred language', '沟通语言'], 'f.source': ['Lead source', '客户来源'],
  'f.tags': ['Tags', '标签'], 'f.followUp': ['Next follow-up', '下次联系'], 'f.notes': ['Notes', '备注'],
  'f.created': ['Added', '录入日期'], 'f.lastContact': ['Last contacted', '上次联系'],

  'all.types': ['All types', '全部客户类型'], 'all.stages': ['All stages', '全部进度'],
  'all.areas': ['All areas', '全部区域'], 'all.sources': ['All sources', '全部来源'], 'all.tags': ['All tags', '全部标签'],

  'fu.notSet': ['Not set', '未安排'], 'fu.today': ['Today', '今天'], 'fu.tomorrow': ['Tomorrow', '明天'],
  'fu.overdue1': ['1 day overdue', '逾期 1 天'], 'fu.overdueN': ['{n} days overdue', '逾期 {n} 天'],
  'fu.inN': ['in {n} days', '{n} 天后'], 'fu.never': ['Never', '从未联系'],
  'ago.today': ['today', '今天'], 'ago.days': ['{n} days ago', '{n} 天前'],

  'stage.none': ['No deal yet', '暂无交易'],
  'stageChanged': ['Stage changed: {from} → {to}', '进度更新：{from} → {to}'],
  'toast.saveFail': ['⚠️ Could not save — browser storage is blocked or full', '⚠️ 保存失败：浏览器不允许保存数据，或者空间已满'],
  'toast.moved': ['{name} moved to {stage}', '已把 {name} 移到「{stage}」'],
  'toast.fuSet': ['Follow-up set for {date}', '已安排 {date} 联系'],
  'toast.fuCleared': ['Follow-up cleared', '已取消下次联系日期'],
  'confirm.generic': ['Are you sure?', '确定吗？'],
  'toast.denied': ['Your role ({role}) is not allowed to do that.', '你当前的角色（{role}）没有这个权限。']
});

/* Chinese display names for stored values */
addLabels({
  // pipeline stages
  'New Lead': '新客户', 'Contacted': '已联系', 'Showing': '看房中', 'Offer': '出价谈判',
  'Subject Removal': '条件确认中',   // BC: offer accepted, waiting for inspection / financing "subjects"
  'Completed': '已成交',
  // client types
  'Buyer': '买家', 'Seller': '卖家', 'Investor': '投资客',
  // deal sides
  'Buy': '买房', 'Sell': '卖房',
  // lead sources ('WeChat' is also an activity type)
  'Website': '网站', 'WeChat': '微信', 'Referral': '朋友介绍', 'Open House': '开放日看房',
  // areas — the names local Chinese-speaking clients use
  'Burnaby': '本拿比', 'Coquitlam': '高贵林', 'North Vancouver': '北温', 'Richmond': '列治文',
  'Surrey': '素里', 'Vancouver East': '温东', 'Vancouver West': '温西', 'West Vancouver': '西温',
  // activity types ('Showing' as an activity = 看房, handled by activityLabel())
  'Call': '电话', 'Email': '邮件', 'SMS': '短信', 'Note': '备注', 'Stage': '进度更新', 'System': '系统',
  // suggested tags
  'First-time buyer': '首次购房', 'Needs Chinese': '需要中文沟通', 'Past client': '老客户',
  'Upsizing': '换大房', 'School district': '看重学区', 'Presale': '楼花'
});
function activityLabel(type) { return lang === 'zh' && type === 'Showing' ? '看房' : label(type); }
