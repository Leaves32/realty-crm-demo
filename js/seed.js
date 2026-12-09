/* =====================================================================
   seed.js — fictional sample data
   ---------------------------------------------------------------------
   Every name, phone number (604-555-01xx is reserved for fiction),
   email (@example.com) and address is made up.
   Dates are RELATIVE to the day the data is created, so a fresh demo
   always has overdue, due-today and upcoming items.
   Each function returns a fresh array; db.js calls them when a store is empty.
   ===================================================================== */
const SEED = {
  contacts: () => {
    // Small helper so each row stays on a few lines
    const c = (id, name, n, email, type, areas, budget, language, source, tags, notes, followUp, ownerId, createdDaysAgo) => ({
      id, name, phone: `604-555-01${n}`, email: `${email}@example.com`, type, areas, budget, language, source,
      tags, notes, nextFollowUp: followUp === null ? '' : addDays(followUp), ownerId, createdAt: daysAgoISO(createdDaysAgo)
    });
    return [
      c('c1', 'Kevin Wang 王凯文', '01', 'kevin.wang', 'Buyer', ['Burnaby'], 850000, '中文', 'WeChat',
        ['First-time buyer', 'Needs Chinese'], '想买 Metrotown 附近两房公寓，自住。周末方便看房。', 0, 'u1', 5),
      c('c2', 'Linda Chen 陈琳', '02', 'linda.chen', 'Buyer', ['Richmond'], 1300000, '中文', 'Website',
        ['School district', 'Needs Chinese'], '孩子明年上中学，重点看 Richmond 学区内的联排别墅 (townhouse)，需要 3 房。', -3, 'u1', 40),
      c('c3', 'Michael Liu', '03', 'michael.liu', 'Investor', ['Vancouver East', 'Burnaby'], 2200000, 'English', 'Referral',
        ['Investor'], 'Looking for a duplex or small multiplex with rental income. Referred by Amy Li.', 2, 'u2', 75),
      c('c4', 'Grace Huang 黄雅琪', '04', 'grace.huang', 'Seller', ['West Vancouver'], 3600000, '中文', 'Referral',
        ['VIP'], '出售独立屋，挂牌价 360 万。收到一个 offer，等客户决定是否 counter offer。', -1, 'u1', 100),
      c('c5', 'Daniel Zhou 周大伟', '05', 'daniel.zhou', 'Buyer', ['Coquitlam'], 1100000, '中文', 'Open House',
        [], 'Offer 已接受。等待验房 (inspection) 和贷款审批 (financing)，subject removal 截止日快到了。', 0, 'u2', 60),
      c('c6', 'Amy Li 李晓雯', '06', 'amy.li', 'Buyer', ['Burnaby'], 780000, '中文', 'WeChat',
        ['Past client'], '已成交 Brentwood 一房公寓。交房一个月后回访，可以请她推荐朋友 (referral)。', 21, 'u1', 170),
      c('c7', 'Jason Xu', '07', 'jason.xu', 'Investor', ['Richmond'], 1500000, 'English', 'Open House',
        ['Presale'], 'Met at a Richmond open house. Interested in presale condos.', 1, 'u2', 3),
      c('c8', 'Emily Sun', '08', 'emily.sun', 'Seller', ['North Vancouver'], 1650000, 'English', 'Website',
        [], 'Wants a free home evaluation before deciding to list. 3-bed townhouse.', 5, 'u1', 12),
      c('c9', 'Sophia Yang 杨思雨', '09', 'sophia.yang', 'Seller', ['Burnaby', 'Coquitlam'], 1900000, '中文', 'Referral',
        ['Upsizing', 'VIP'], '先卖 Coquitlam 的联排，再在 Burnaby 买独立屋。两笔交易的交房时间要衔接好。', 3, 'u2', 50),
      c('c10', 'Henry Lam 林浩', '10', 'henry.lam', 'Investor', ['Richmond'], 1200000, '中文', 'Referral',
        ['Past client', 'Investor'], '去年买了 Richmond 的出租公寓。可以问问他明年还想不想再买一套。', null, 'u1', 150),
      c('c11', 'Olivia Tran', '11', 'olivia.tran', 'Buyer', ['Surrey'], 650000, 'English', 'Website',
        ['First-time buyer'], 'First-time buyer, getting pre-approved. Wants a 1-bed condo near SkyTrain.', 6, 'u2', 20),
      c('c12', 'Frank Wu 吴峰', '12', 'frank.wu', 'Buyer', ['Vancouver West'], 1800000, '中文', 'WeChat',
        [], '想换大一点的房子，但说要等明年春天。很久没联系了。', null, 'u1', 130),
      c('c13', 'Cindy Ho 何欣', '13', 'cindy.ho', 'Seller', ['Vancouver West'], 2400000, '中文', 'Referral',
        [], '考虑卖掉温西的公寓，想先了解市场价。', 10, 'u1', 35),
      c('c14', 'Ryan Park', '14', 'ryan.park', 'Buyer', ['Surrey', 'Coquitlam'], 950000, 'English', 'Open House',
        [], 'Signed in at a Surrey open house. Young family, needs 3 bedrooms.', 4, 'u2', 15),
      c('c15', 'Lily Zhao 赵莉', '15', 'lily.zhao', 'Buyer', ['Vancouver West'], 3200000, '中文', 'WeChat',
        ['VIP', 'Needs Chinese'], '在国内工作，常通过微信沟通。想买温西的豪华公寓，要有门卫。', 1, 'u1', 25)
    ];
  },

  // 10 deals. Sophia (c9) has two: sell her townhouse, then buy a house.
  deals: () => {
    const d = (id, contactId, side, stage, value, area, agentId, closeIn, createdDaysAgo, closedDaysAgo) => ({
      id, contactId, title: '', side, stage, value, commission: estimateCommission(value), area, agentId,
      expectedClose: closeIn === null ? '' : addDays(closeIn), createdAt: daysAgoISO(createdDaysAgo),
      closedAt: closedDaysAgo === undefined ? '' : daysAgoISO(closedDaysAgo)
    });
    return [
      d('d1', 'c1', 'Buy', 'New Lead', 850000, 'Burnaby', 'u1', 60, 5),
      d('d2', 'c2', 'Buy', 'Contacted', 1300000, 'Richmond', 'u1', 75, 40),
      d('d3', 'c3', 'Buy', 'Showing', 2200000, 'Vancouver East', 'u2', 45, 70),
      d('d4', 'c4', 'Sell', 'Offer', 3600000, 'West Vancouver', 'u1', 30, 95),
      d('d5', 'c5', 'Buy', 'Subject Removal', 1100000, 'Coquitlam', 'u2', 20, 55),
      d('d6', 'c6', 'Buy', 'Completed', 780000, 'Burnaby', 'u1', null, 165, 30),
      d('d7', 'c9', 'Sell', 'Showing', 1450000, 'Coquitlam', 'u2', 40, 45),
      d('d8', 'c9', 'Buy', 'Contacted', 1900000, 'Burnaby', 'u2', 90, 45),
      d('d9', 'c10', 'Buy', 'Completed', 1200000, 'Richmond', 'u1', null, 150, 120),
      d('d10', 'c15', 'Buy', 'Showing', 3200000, 'Vancouver West', 'u1', 50, 25)
    ];
  },

  // 20 activities across the contacts (u3 = the assistant)
  activities: () => {
    const a = (id, contactId, dealId, type, daysAgo, hour, note, userId) => ({
      id, contactId, dealId, type, date: daysAgoISO(daysAgo, hour), note, userId
    });
    return [
      a('a1', 'c1', 'd1', 'WeChat', 5, 20, '通过微信公众号文章加的好友，询问 Burnaby 两房公寓价格。', 'u3'),
      a('a2', 'c2', 'd2', 'Call', 38, 11, '第一次电话沟通，预算 130 万左右，希望 3 个月内买到。', 'u1'),
      a('a3', 'c2', 'd2', 'Email', 6, 15, '发送了 4 个 Richmond 联排别墅的 listing 链接，等客户回复。', 'u3'),
      a('a4', 'c3', 'd3', 'Call', 60, 14, 'Discussed investment criteria: rental suite, cap rate, holding 5+ years.', 'u2'),
      a('a5', 'c3', 'd3', 'Showing', 3, 13, 'Viewed 2 duplexes on the East side. Liked the one near Commercial Dr.', 'u2'),
      a('a6', 'c4', 'd4', 'Showing', 12, 16, 'Open house 共 18 组客人参观，3 组表示有兴趣。', 'u1'),
      a('a7', 'c4', 'd4', 'Call', 2, 18, '收到 offer 345 万，已电话告知客户，客户考虑中。', 'u1'),
      a('a8', 'c5', 'd5', 'WeChat', 5, 10, '发送验房师联系方式，约好周四验房。', 'u3'),
      a('a9', 'c5', 'd5', 'Email', 1, 9, '贷款经纪确认 pre-approval 已更新。', 'u2'),
      a('a10', 'c6', 'd6', 'Call', 30, 15, '交易完成 (completion)，已交钥匙，客户很满意。', 'u1'),
      a('a11', 'c7', '', 'Showing', 3, 14, 'Signed in at open house, asked about presale projects nearby.', 'u2'),
      a('a12', 'c8', '', 'Email', 4, 12, 'Sent home-evaluation questionnaire; CMA to follow.', 'u3'),
      a('a13', 'c9', 'd8', 'Note', 9, 17, '客户希望卖房成交后再买，需要和买家协商较长的交房日期。', 'u2'),
      a('a14', 'c9', 'd7', 'Showing', 2, 11, 'Coquitlam 联排周末开放参观，来了 12 组。', 'u2'),
      a('a15', 'c10', 'd9', 'SMS', 40, 10, 'Sent a reminder that the tenancy agreement renews next month.', 'u1'),
      a('a16', 'c11', '', 'Email', 8, 9, 'Sent first-time buyer guide and a list of mortgage brokers.', 'u3'),
      a('a17', 'c12', '', 'WeChat', 30, 21, '客户说明年春天再看，先不着急。', 'u1'),
      a('a18', 'c13', '', 'Call', 20, 14, '了解了公寓情况，答应下周做一份市场分析 (CMA)。', 'u1'),
      a('a19', 'c14', '', 'SMS', 1, 18, 'Thanks for visiting the open house! Sent 3 similar listings.', 'u3'),
      a('a20', 'c15', 'd10', 'WeChat', 1, 8, '发了两套温西公寓的视频，客户想下次回温哥华时看房。', 'u1')
    ];
  },

  // 10 tasks: 2 overdue, 2 due today, 4 later, 2 already done. u3 = the assistant.
  tasks: () => {
    const k = (id, title, contactId, dealId, dueIn, priority, assigneeId, done = false) => ({
      id, title, contactId, dealId, due: dueIn === null ? '' : addDays(dueIn), priority, assigneeId, done,
      doneAt: done ? daysAgoISO(1, 16) : '', createdAt: daysAgoISO(7), notes: ''
    });
    return [
      k('t1', 'Send Richmond townhouse listings', 'c2', 'd2', -2, 'High', 'u3'),
      k('t2', 'Call back about the counter offer', 'c4', 'd4', -1, 'High', 'u1'),
      k('t3', 'Confirm inspection time with inspector', 'c5', 'd5', 0, 'High', 'u3'),
      k('t4', 'Book first showing (2-bed condo near Metrotown)', 'c1', 'd1', 0, 'Medium', 'u1'),
      k('t5', 'Prepare CMA (market analysis) for the condo', 'c13', '', 3, 'Medium', 'u1'),
      k('t6', 'Order strata documents for the townhouse listing', 'c9', 'd7', 2, 'Medium', 'u3'),
      k('t7', 'Send presale project brochure', 'c7', '', 5, 'Low', 'u2'),
      k('t8', 'One-month check-in after closing', 'c6', 'd6', 21, 'Low', 'u1'),
      k('t9', 'Update mortgage pre-approval letter in file', 'c5', 'd5', -4, 'Medium', 'u3', true),
      k('t10', 'Print open house sign-in sheets', 'c9', 'd7', -3, 'Low', 'u3', true)
    ];
  },

  // 8 FICTIONAL listings — made-up street names, not real properties.
  listings: () => {
    const l = (id, address, area, type, price, beds, baths, sqft, status, listedDaysAgo, notes, sellerContactId = '') => ({
      id, address, area, type, price, beds, baths, sqft, status, notes, sellerContactId,
      listedAt: addDays(-listedDaysAgo), soldAt: status === 'Sold' ? addDays(-5) : '', createdAt: daysAgoISO(listedDaysAgo)
    });
    return [
      l('L1', '1208 – 4890 Maplewood Crest', 'Burnaby', 'Condo', 829000, 2, 2, 860, 'Active', 6, '近 Metrotown 和 SkyTrain，带一个车位和储物间。'),
      l('L2', '17 – 7350 Willowbrook Lane', 'Burnaby', 'Townhouse', 1120000, 3, 3, 1420, 'Sold', 40, 'Sold over asking after 9 days.'),
      l('L3', '42 – 9100 Lotus Garden Way', 'Richmond', 'Townhouse', 1280000, 3, 3, 1510, 'Active', 12, '学区好，步行到中文超市；适合自住或出租。'),
      l('L4', '6621 Cedar Hollow Drive', 'Burnaby', 'House', 1880000, 4, 3, 2380, 'Active', 9, 'Bright family home, large back yard, 2-bed suite downstairs.'),
      l('L5', '23 – 1585 Silverpine Court', 'Coquitlam', 'Townhouse', 1098000, 3, 2, 1380, 'Active', 4, '近 Evergreen Line，新装修厨房。'),
      l('L6', '2840 Harbourview Ridge', 'West Vancouver', 'House', 3580000, 5, 4, 3900, 'Active', 30, 'Our listing — ocean view, quiet street.', 'c4'),
      l('L7', '1974 Fernhill Street', 'Vancouver East', 'House', 2050000, 4, 3, 2150, 'Active', 15, 'Investor-friendly: legal suite with a tenant in place.'),
      l('L8', '3301 – 1088 Seawall Terrace', 'Vancouver West', 'Condo', 3100000, 3, 3, 1650, 'Active', 8, '高层海景，两个车位，适合换大房的家庭。')
    ];
  }
};

/* ---------------------------------------------------------------------
   Marketing consent for the sample contacts (Canada's anti-spam law, CASL):
   a mix of express consent, implied consent (one of them expired), no
   consent and one unsubscribe — so the bulk-email screen has something
   to show. [status, method, days ago]
   --------------------------------------------------------------------- */
const SEED_CONSENT = {
  c1: ['Express', 'Signed form', 60],          c2: ['Express', 'Website form', 75],
  c3: ['Implied', 'Inquiry', 100],             c4: ['Express', 'Verbal (recorded)', 95],
  c5: ['Express', 'WeChat message', 55],       c6: ['Implied', 'Past transaction', 30],
  c7: ['Implied', 'Inquiry', 220],             c8: ['None', '', null],
  c9: ['Express', 'Signed form', 45],          c10: ['Unsubscribed', 'Unsubscribe link', 20],
  c11: ['Implied', 'Inquiry', 30],             c12: ['None', '', null],
  c13: ['Express', 'Open house sign-in', 25],  c14: ['Express', 'Open house sign-in', 15],
  c15: ['Express', 'WeChat message', 50]
};
function seedConsent(id) {
  const [consentStatus, consentMethod, daysAgo] = SEED_CONSENT[id] || ['None', '', null];
  return { consentStatus, consentMethod, consentDate: daysAgo === null ? '' : addDays(-daysAgo) };
}
const _seedContactsBase = SEED.contacts;
SEED.contacts = () => _seedContactsBase().map(c => ({ ...c, ...seedConsent(c.id) }));

/* Three bilingual email templates. {{variables}} are filled in per client. */
SEED.templates = () => [
  {
    id: 'tpl-listing', needsListing: true,
    name_en: 'New listing alert', name_zh: '新房源通知',
    subject_en: 'New listing in {{area}}: {{listing}}',
    body_en: 'Hi {{name}},\n\nA new {{listingType}} just came up in {{area}} that fits what you are looking for:\n\n{{listing}} — {{price}}\n{{facts}}\n\nWould you like to see it this week? Just reply and I will book a showing.\n\n{{agent}}',
    subject_zh: '{{area}}新房源：{{listing}}',
    body_zh: '{{name}}您好，\n\n{{area}}刚上了一套{{listingType}}，挺符合您的要求：\n\n{{listing}} — {{price}}\n{{facts}}\n\n这周想去看看吗？直接回复我，我帮您约时间。\n\n{{agent}}'
  },
  {
    id: 'tpl-holiday', needsListing: false,
    name_en: 'Holiday greeting', name_zh: '节日问候',
    subject_en: 'Happy holidays from {{agent}}',
    body_en: 'Hi {{name}},\n\nWishing you and your family a warm and happy holiday season. Thank you for your trust this year. If there is anything I can help with in {{area}} or anywhere else, I am always here.\n\nBest wishes,\n{{agent}}',
    subject_zh: '{{agent}} 祝您节日快乐',
    body_zh: '{{name}}您好，\n\n祝您和家人节日快乐、新年顺利！谢谢您这一年的信任。不管是{{area}}还是其他地区的房产问题，随时可以找我。\n\n{{agent}} 敬上'
  },
  {
    id: 'tpl-showing', needsListing: true,
    name_en: 'Showing follow-up', name_zh: '看房后跟进',
    subject_en: 'Thanks for viewing {{listing}}',
    body_en: 'Hi {{name}},\n\nThanks for coming to see {{listing}}. What did you think? If you would like a second look, more details, or similar homes in {{area}}, just let me know.\n\n{{agent}}',
    subject_zh: '谢谢您来看 {{listing}}',
    body_zh: '{{name}}您好，\n\n谢谢您来看 {{listing}}，您觉得怎么样？如果想再看一次、了解更多细节，或者看看{{area}}类似的房子，告诉我就行。\n\n{{agent}}'
  }
];
