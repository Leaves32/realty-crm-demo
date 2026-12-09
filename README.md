# Realty Team CRM — Learning Demo · 地产团队 CRM 学习演示

**Live demo / 在线演示:** https://leaves32.github.io/realty-crm-demo/ · **中文版:** https://leaves32.github.io/realty-crm-demo/?lang=zh

> All clients, phone numbers (604-555-01xx), emails, listings and addresses are **fictional**. This is a learning project, not an official tool of any brokerage.
> 所有客户、电话（604-555-01xx）、邮箱、房源和地址都是**虚构的**。这是一个学习项目，不是任何地产公司的官方工具。

[中文说明](#中文说明) · [English](#english)

---

## 中文说明

这是一个给地产团队用的小型 CRM（客户关系管理系统），用来学习 Follow Up Boss、Lofty、BoldTrail、HubSpot 这类主流 CRM 是怎么组织的。整个项目只用 HTML、CSS 和 JavaScript，**没有后端、不需要任何密钥**，可以直接放在 GitHub Pages 上，也可以双击 `index.html` 打开。

### 功能一览

| 模块 | 能做什么 |
|---|---|
| **首页** | 今天到期、已逾期、未来 7 天的跟进和任务；超过 14 天没联系的客户；各阶段交易金额；最近的沟通记录 |
| **客户** | 新增、编辑、删除客户；按类型、进度、区域、来源、标签筛选；按姓名、最近联系、预算等排序；导出 CSV（Excel 可直接打开，中文不乱码） |
| **客户详情页** | 左边是客户资料、交易、任务、匹配房源；右边是沟通时间线（电话、邮件、微信、短信、看房、备注），最新的在最上面 |
| **交易进度** | 看板：新客户 → 已联系 → 看房中 → 出价谈判 → 条件确认中 → 已成交。电脑上拖动卡片，手机上点卡片改进度。一个客户可以有多笔交易（比如先卖后买） |
| **全局搜索** | 顶部搜索框可以搜姓名、电话、邮箱、备注、沟通内容、任务和房源地址 |
| **标签** | VIP、首次购房、投资客、需要中文沟通等，可自由添加 |
| **任务和提醒** | 任务有截止日期、优先级、负责人；完成后自动写进客户时间线。开启浏览器通知后，任务到期会弹出提醒；不开启也照样在页面上显示 |
| **角色模拟** | 顶部可以切换“经纪人”和“文员”（**演示用，不是真正的登录**）。文员看不到佣金、不能删除客户；“我的客户”只显示和自己有关的记录 |
| **操作日志** | 记录谁在什么时间改了什么（逐个字段对比），在“设置”里查看 |
| **房源** | 8 套虚构房源（独立屋 / 联排别墅 / 公寓，在售 / 已售出）。根据客户的意向区域和预算自动匹配，并说明匹配原因 |
| **营销邮件** | 记录客户的营销同意（模拟加拿大 CASL 法规）；中英文模板，支持 `{{name}}`、`{{area}}` 等变量；模拟群发只生成预览，不会真的发出；没有同意的客户会变灰并说明原因；每封邮件都自动加退订说明 |
| **导入 CSV** | 上传或粘贴 CSV → 自动对应列（中英文表头都认）→ 逐行预览 → 按电话或邮箱查重，可以选择合并、跳过或仍然新建。附带 `sample-import.csv` 示例文件 |
| **报表** | 客户来源、各阶段交易数量和金额、每月新增客户、新客户到成交的转化漏斗。每个数字和柱子都能点开，看到背后的具体记录 |
| **中英文切换** | 每个页面都支持中英文；链接加 `?lang=zh` 直接打开中文版 |
| **手机适配** | 电脑上是左侧菜单 + 顶部搜索栏 + 卡片；手机上是底部导航栏，表格会变成卡片 |

示例数据：15 位客户、10 笔交易、8 套房源、20 条沟通记录、10 个任务、3 个邮件模板。在“设置 → 恢复示例数据”可以随时还原。

### 这个演示 vs. 真实的 CRM

| 方面 | 这个演示怎么做 | 真实 CRM 怎么做 |
|---|---|---|
| 登录和权限 | 顶部的角色切换，谁都可以随便选；权限只在浏览器里检查 | 用密码或公司统一登录（SSO）；**服务器**决定每个人能看到哪些数据，因为浏览器里的代码谁都能改 |
| 数据存在哪里 | 浏览器自带的 IndexedDB，只在这台电脑、这个浏览器里 | 云端数据库，全团队共享，自动备份，手机和电脑同步 |
| 群发邮件 | 只生成预览，在时间线里记一笔“模拟发送” | 通过专业邮件服务（如 SendGrid、Mailchimp）真的发出；自动处理退订、退信、打开率 |
| 退订 | 点一下“模拟退订”，客户状态改成“已退订” | 邮件里的退订链接直接连到服务器，自动更新状态，法律要求 10 个工作日内处理 |
| 提醒 | 浏览器通知，页面必须开着 | 服务器推送：手机 App 通知、邮件、短信，不管有没有打开网页 |
| 操作日志 | 存在同一个浏览器里，技术上可以被清除 | 存在服务器上，普通用户无法修改或删除，可用于合规审查 |
| 房源 | 8 套手动录入的虚构房源 | 自动从 MLS 同步真实房源，按客户的浏览行为推荐 |
| 导入 | 浏览器里读文件，按电话/邮箱查重 | 同样的思路，但数据量更大，还会做模糊匹配（比如名字拼写不同） |

### 每个阶段学到的概念

| 阶段 | 做了什么 | 学到的概念 |
|---|---|---|
| 1 | IndexedDB、客户和交易分开、全局搜索、客户详情页、标签 | **数据建模**（一对多关系：一个客户多笔交易）、浏览器数据库、数据迁移（把旧的 localStorage 数据搬过来）、时间线这种 CRM 的核心界面 |
| 2 | 任务模块、首页提醒、浏览器通知 | 用截止日期把任务分组（逾期 / 今天 / 7 天内）、“久未联系”提醒、浏览器权限要等用户点击才申请、权限被拒绝时如何优雅降级 |
| 3 | 角色切换、权限、交易分配、操作日志 | **基于角色的权限控制（RBAC）**：用一张表规定每个角色能做什么；前端隐藏只是体验，真正的安全靠服务器；**审计日志**为什么只能新增不能修改 |
| 4 | 房源和自动匹配 | 用简单、可解释的规则做匹配（区域 + 预算范围），并把匹配原因展示出来，员工才会信任它 |
| 5 | 营销同意、双语模板、模拟群发 | **加拿大反垃圾邮件法 CASL**：明示同意 vs. 默示同意（会过期）、必须能证明同意、每封邮件都要有发件人信息和退订方式；模板变量 |
| 6 | CSV 导入、报表 | 数据导入的四步（读取 → 对应列 → 预览 → 查重合并）、合并时不覆盖已有数据；报表要能**点进去看到原始记录**，数字才可信 |

### 文件结构

```
index.html            页面框架（侧边栏、顶部栏、底部导航）
css/styles.css        所有样式（电脑和手机）
js/i18n.js            中英文字典
js/core.js            公用工具：日期、金额、保存、路由、权限检查
js/db.js              IndexedDB 数据库和数据迁移
js/seed.js            示例数据
js/app.js             菜单、全局搜索、启动
js/views/*.js         每个页面一个文件（客户、交易进度、任务、房源、营销、导入、报表……）
sample-import.csv     导入功能的示例文件
```

代码里有详细的英文注释，解释每一块在做什么、为什么这样做。

---

## English

A small CRM for a real-estate team, built to learn how mainstream CRMs such as Follow Up Boss, Lofty, BoldTrail and HubSpot are organised. It uses plain HTML, CSS and JavaScript — **no backend, no API keys** — so it runs on GitHub Pages or straight from `index.html`.

### Features

| Module | What it does |
|---|---|
| **Dashboard** | Overdue, due-today and next-7-days follow-ups and tasks; clients not contacted in 14+ days; pipeline value by stage; recent activity |
| **Contacts** | Add, edit and delete clients; filter by type, stage, area, source and tag; sort by name, last contact, budget and more; CSV export that opens correctly in Excel (Chinese included) |
| **Contact page** | Profile, deals, tasks and matching listings on the left; activity timeline (call, email, WeChat, SMS, showing, note) on the right, newest first |
| **Pipeline** | Kanban: New Lead → Contacted → Showing → Offer → Subject Removal → Completed. Drag on desktop, tap to change stage on a phone. One contact can have several deals (e.g. sell, then buy) |
| **Global search** | The top bar searches names, phones, emails, notes, activity text, tasks and listing addresses |
| **Tags** | VIP, First-time buyer, Investor, Needs Chinese and any custom tag |
| **Tasks & reminders** | Tasks with due date, priority and assignee; completing one writes to the client's timeline. With browser notifications on, due tasks pop up; without them, they still show on the page |
| **Simulated roles** | Switch between Agent and Assistant in the top bar (**demo role switcher – not real authentication**). Assistants can't see commission or delete contacts; "My clients" shows the current user's records |
| **Audit log** | Who changed what and when, field by field, in Settings |
| **Listings** | 8 fictional listings (House / Townhouse / Condo, Active / Sold), automatically matched to buyers by preferred area and budget, with the reasons shown |
| **Marketing email** | Marketing consent per contact (simulating Canada's CASL); bilingual templates with `{{name}}`, `{{area}}` and other variables; simulated bulk send that only builds previews; ineligible contacts greyed out with the reason; unsubscribe footer on every email |
| **CSV import** | Upload or paste → automatic column mapping (English or Chinese headers) → row-by-row preview → duplicate check on phone or email with Merge / Skip / Create anyway. Comes with `sample-import.csv` |
| **Reports** | Contacts by source, deals and value per stage, new contacts per month, New Lead → Completed funnel. Every number and bar drills down to the records behind it |
| **English / 中文** | Every screen is bilingual; add `?lang=zh` to the link to open it in Chinese |
| **Mobile** | Sidebar + top search + cards on desktop; bottom navigation and stacked card tables on phones |

Sample data: 15 contacts, 10 deals, 8 listings, 20 activities, 10 tasks and 3 email templates. **Settings → Reset sample data** restores it at any time.

### This demo vs. a real CRM

| Topic | How this demo does it | How a real CRM does it |
|---|---|---|
| Login & permissions | A role switcher anyone can use; permissions are checked in the browser only | Password or company single sign-on (SSO); the **server** decides what each person may see, because anyone can edit code in their own browser |
| Where data lives | IndexedDB in this browser on this computer | A cloud database shared by the team, backed up and synced across phone and desktop |
| Bulk email | Builds previews and logs a "simulated send" on the timeline | Sends through an email service (e.g. SendGrid, Mailchimp) that handles unsubscribes, bounces and open rates |
| Unsubscribe | A "simulate unsubscribe" button changes the contact's status | The link in the email hits the server and updates consent automatically, within the 10 business days CASL allows |
| Reminders | Browser notifications while the page is open | Server push: mobile app notifications, email and SMS, whether or not the site is open |
| Audit log | Stored in the same browser, so it could be cleared | Stored on the server, read-only for normal users, used for compliance |
| Listings | 8 fictional listings entered by hand | Synced automatically from the MLS and recommended from what clients browse |
| Import | Reads the file in the browser and checks duplicates on phone/email | Same idea at larger scale, plus fuzzy matching (e.g. differently spelled names) |

### What each stage teaches

| Stage | What was built | Concepts |
|---|---|---|
| 1 | IndexedDB, contacts and deals split, global search, contact page, tags | **Data modelling** (one-to-many: one contact, many deals), a browser database, data migration from the old localStorage version, the timeline as a CRM's core screen |
| 2 | Tasks, dashboard agenda, browser notifications | Grouping work by due date, "gone quiet" alerts, asking for browser permission only after a click, degrading gracefully when it is denied |
| 3 | Roles, permissions, deal assignment, audit log | **Role-based access control (RBAC)** from one permission table; hiding buttons is convenience, real security is server-side; why an **audit log** is append-only |
| 4 | Listings and automatic matching | Simple, explainable matching rules (area + budget range) and showing *why* something matched so staff trust it |
| 5 | Marketing consent, bilingual templates, simulated bulk send | **Canada's CASL**: express vs. implied (expiring) consent, proving consent, sender details and unsubscribe in every message; template variables |
| 6 | CSV import and reports | The four steps of importing (read → map → preview → dedupe and merge), merging without overwriting; reports you can **drill into** so the numbers can be checked |

### Files

```
index.html            App shell (sidebar, top bar, bottom navigation)
css/styles.css        All styles (desktop and phone)
js/i18n.js            English / Chinese dictionary
js/core.js            Shared helpers: dates, money, saving, routing, permission checks
js/db.js              IndexedDB database and migration
js/seed.js            Sample data
js/app.js             Navigation, global search, start-up
js/views/*.js         One file per screen (contacts, pipeline, tasks, listings, marketing, import, reports …)
sample-import.csv     Example file for the import screen
```

The code is commented throughout to explain what each part does and why.

### Run it locally

Double-click `index.html`, or serve the folder (some browsers limit storage on `file://`):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
