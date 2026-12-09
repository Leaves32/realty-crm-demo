/* =====================================================================
   db.js — IndexedDB: the browser's built-in database
   ---------------------------------------------------------------------
   Why switch from localStorage?
     localStorage   one big text string per key; ~5 MB; you re-save
                    EVERYTHING on every change; no structure.
     IndexedDB      real "object stores" (like tables) holding objects;
                    much larger limits; save one record at a time;
                    indexes for fast look-ups; transactions.

   IndexedDB's own API is callback-based and wordy, so we wrap the parts
   we use in Promises (that is all libraries like "idb" do). Then we can
   write:   const contacts = await DB.getAll('contacts');

   SCHEMA VERSIONS: every time we add a store, DB_VERSION goes up by one.
   The browser then runs onupgradeneeded, where we create whatever is
   missing — existing data is kept. (Real databases call this a "schema
   migration".)
   ===================================================================== */
const DB_NAME = 'realtyCrmDemo';
const DB_VERSION = 5;   // v1: contacts, deals, activities · v2: + tasks · v3: + audit · v4: + listings · v5: + templates

// Every store ("table") and its indexes. keyPath = the field used as the primary key.
const STORE_DEFS = {
  contacts:   { keyPath: 'id' },
  deals:      { keyPath: 'id', indexes: ['contactId', 'stage'] },
  activities: { keyPath: 'id', indexes: ['contactId'] },
  tasks:      { keyPath: 'id', indexes: ['contactId', 'assigneeId', 'due'] },   // added in v2
  audit:      { keyPath: 'id', indexes: ['userId', 'at'] },                    // added in v3 (append-only log)
  listings:   { keyPath: 'id', indexes: ['area', 'status'] },                  // added in v4
  templates:  { keyPath: 'id' },                                               // added in v5 (email templates)
  meta:       { keyPath: 'key' }          // small settings, e.g. "already seeded?"
};
const DATA_STORES = () => Object.keys(STORE_DEFS).filter(n => n !== 'meta');

// Turn an IDBRequest (onsuccess / onerror callbacks) into a Promise
function promisify(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

const DB = {
  conn: null,

  open() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) { reject(new Error('IndexedDB is not available in this browser')); return; }
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      // Runs only when the database is new or DB_VERSION went up
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const [name, def] of Object.entries(STORE_DEFS)) {
          if (db.objectStoreNames.contains(name)) continue;
          const store = db.createObjectStore(name, { keyPath: def.keyPath });
          (def.indexes || []).forEach(field => store.createIndex(field, field));
        }
      };
      req.onsuccess = () => {
        this.conn = req.result;
        // If another tab opens a NEWER version, let it upgrade and ask this tab to reload
        this.conn.onversionchange = () => { this.conn.close(); alert('The app was updated in another tab. Please reload this page.'); };
        resolve(this.conn);
      };
      req.onerror = () => reject(req.error);
    });
  },

  store(name, mode = 'readonly') { return this.conn.transaction(name, mode).objectStore(name); },
  getAll(name) { return promisify(this.store(name).getAll()); },
  get(name, key) { return promisify(this.store(name).get(key)); },
  put(name, value) { return promisify(this.store(name, 'readwrite').put(value)); },
  delete(name, key) { return promisify(this.store(name, 'readwrite').delete(key)); },
  count(name) { return promisify(this.store(name).count()); },
  clear(name) { return promisify(this.store(name, 'readwrite').clear()); },
  // Look up by an index, e.g. all deals of one contact: DB.byIndex('deals', 'contactId', 'c1')
  byIndex(name, index, value) { return promisify(this.store(name).index(index).getAll(value)); },

  // Many writes in ONE transaction: either all succeed or none do
  putMany(name, values) {
    return new Promise((resolve, reject) => {
      const tx = this.conn.transaction(name, 'readwrite');
      const store = tx.objectStore(name);
      values.forEach(v => store.put(v));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  },

  async getMeta(key) { const row = await this.get('meta', key); return row ? row.value : undefined; },
  setMeta(key, value) { return this.put('meta', { key, value }); }
};

/* ---------------------------------------------------------------------
   MIGRATION: old localStorage data -> new IndexedDB structure
   ---------------------------------------------------------------------
   The first version kept everything in ONE array under this key, and each
   contact carried its own stage, budget, single area and activity list.
   The new structure splits that into three stores:
       contacts    (the person)
       deals       (a transaction; one person can have several)
       activities  (calls, emails … linked by contactId)
   This runs once. The old data is kept under a ".backup" key, just in case.
   --------------------------------------------------------------------- */
const OLD_STORAGE_KEY = 'realtyCrmDemo.contacts.v1';

async function migrateFromLocalStorage() {
  let raw;
  try { raw = localStorage.getItem(OLD_STORAGE_KEY); } catch (e) { return null; }
  if (!raw || await DB.getMeta('migratedFromLocalStorage')) return null;

  let old;
  try { old = JSON.parse(raw); } catch (e) { console.warn('Old data is not valid JSON; skipping migration.'); return null; }
  if (!Array.isArray(old)) return null;

  const contacts = [], deals = [], activities = [];
  const now = new Date().toISOString();

  for (const o of old) {
    const contactId = o.id || uid('c');
    contacts.push({
      id: contactId, name: o.name || '(no name)', phone: o.phone || '', email: o.email || '',
      type: o.type || 'Buyer', areas: o.area ? [o.area] : [], budget: Number(o.budget) || 0,
      language: o.language || 'English', source: o.source || 'Website', tags: [],
      notes: o.notes || '', nextFollowUp: o.nextFollowUp || '', ownerId: 'u1',
      createdAt: o.createdAt || now, updatedAt: now
    });
    // The old "stage" becomes one deal for this contact
    const dealId = 'd-' + contactId;
    deals.push({
      id: dealId, contactId, title: '', side: o.type === 'Seller' ? 'Sell' : 'Buy',
      stage: STAGES.includes(o.stage) ? o.stage : 'New Lead', value: Number(o.budget) || 0,
      commission: estimateCommission(o.budget), area: o.area || '', agentId: 'u1',
      expectedClose: '', createdAt: o.createdAt || now, closedAt: o.stage === 'Completed' ? now : '', updatedAt: now
    });
    // Nested activities move to their own store, linked back by contactId
    for (const a of (o.activities || [])) {
      activities.push({
        id: a.id || uid('a'), contactId, dealId: a.type === 'Stage' ? dealId : '',
        type: a.type, date: a.date || now, note: a.note || '', from: a.from, to: a.to, userId: 'u1'
      });
    }
  }

  await DB.putMany('contacts', contacts);
  await DB.putMany('deals', deals);
  await DB.putMany('activities', activities);
  const summary = { at: now, contacts: contacts.length, deals: deals.length, activities: activities.length };
  await DB.setMeta('migratedFromLocalStorage', summary);
  // These stores now hold real data, so the sample-data step must not add to them
  for (const s of ['contacts', 'deals', 'activities']) await DB.setMeta('seeded:' + s, true);
  try {
    localStorage.setItem(OLD_STORAGE_KEY + '.backup', raw);
    localStorage.removeItem(OLD_STORAGE_KEY);
  } catch (e) { /* ignore */ }
  return summary;
}

/* ---------------------------------------------------------------------
   SAMPLE DATA: fill each store once (also fills stores added by later
   schema versions, e.g. "tasks", without touching existing data)
   --------------------------------------------------------------------- */
async function ensureSeeded() {
  for (const name of DATA_STORES()) {
    if (await DB.getMeta('seeded:' + name)) continue;
    if (SEED[name] && await DB.count(name) === 0) await DB.putMany(name, SEED[name]());
    await DB.setMeta('seeded:' + name, true);
  }
}

async function loadState() {
  for (const name of DATA_STORES()) state[name] = await DB.getAll(name);
}

// "Reset sample data": empty every store and seed again
async function resetAllData() {
  for (const name of Object.keys(STORE_DEFS)) await DB.clear(name);
  await DB.setMeta('migratedFromLocalStorage', null);
  await ensureSeeded();
  await loadState();
}
