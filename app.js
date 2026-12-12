/* HaulScale – Oopbuy-Sammelbestellung: Gewicht & Kosten pro Person */
(() => {
  'use strict';

  const STORE_KEY = 'haulscale:v1';
  const RATE_MAX_AGE = 12 * 60 * 60 * 1000;
  const FALLBACK_RATE = 0.112;

  const COLORS = ['#7fb8e6', '#e58a6e', '#9bd08a', '#c9a3e8', '#6fd1c3', '#e68fb5', '#d9c86a', '#a7b0c4'];
  const UNASSIGNED_COLOR = '#5d645b';

  /* Kategorien: g = typisches Gewicht ohne Box (inkl. Polybag),
     bx = typisches Gewicht der Marken-Box / Hülle, bd = kommt meistens mit Box.
     Reihenfolge der Muster zählt: spezifisch vor allgemein. */
  const CATEGORIES = [
    { id: 'puffer',     label: 'Daunen-/Pufferjacke', g: 1300, bx: 500, bd: false, re: /puffer|down\s?jacket|daunen|羽绒|maya|nuptse|parka/i },
    { id: 'coat',       label: 'Mantel',              g: 1500, bx: 500, bd: false, re: /\bcoat\b|mantel|大衣|trench/i },
    { id: 'windbreaker',label: 'Windbreaker / leichte Jacke', g: 500, bx: 400, bd: false, re: /windbreaker|wind\s?jacket|windjacke|冲锋衣|皮肤衣|anorak|shell/i },
    { id: 'zip',        label: 'Zip-Hoodie',          g: 800, bx: 400, bd: false, re: /zip[\s-]?(up)?\s?hood|拉链卫衣|zip\s?jacket/i },
    { id: 'hoodie',     label: 'Hoodie',              g: 750, bx: 400, bd: false, re: /hoodie|hoody|kapuzen|卫衣/i },
    { id: 'tracksuit',  label: 'Trainingsanzug / Set', g: 1100, bx: 400, bd: false, re: /tracksuit|trainingsanzug|\bset\b|套装/i },
    { id: 'jacket',     label: 'Jacke',               g: 1000, bx: 500, bd: false, re: /jacket|jacke|夹克|外套|bomber|varsity/i },
    { id: 'cardigan',   label: 'Cardigan',            g: 600, bx: 400, bd: false, re: /cardigan|strickjacke|开衫/i },
    { id: 'sweater',    label: 'Pullover / Strick',   g: 600, bx: 400, bd: false, re: /sweater|pullover|jumper|knit|crewneck|sweatshirt|毛衣|针织/i },
    { id: 'polo',       label: 'Polo',                g: 280, bx: 300, bd: false, re: /\bpolo\b|polo衫/i },
    { id: 'longsleeve', label: 'Longsleeve',          g: 300, bx: 300, bd: false, re: /long\s?sleeve|longsleeve|长袖/i },
    { id: 'tshirt',     label: 'T-Shirt',             g: 250, bx: 300, bd: false, re: /t-?shirt|\btee\b|短袖|t恤/i },
    { id: 'shirt',      label: 'Hemd',                g: 320, bx: 300, bd: false, re: /\bshirt\b|hemd|衬衫/i },
    { id: 'shorts',     label: 'Shorts',              g: 300, bx: 300, bd: false, re: /shorts|短裤/i },
    { id: 'jeans',      label: 'Jeans',               g: 700, bx: 300, bd: false, re: /jeans|denim|牛仔/i },
    { id: 'sweatpants', label: 'Jogger / Sweatpants', g: 600, bx: 300, bd: false, re: /jogger|sweat\s?pants|trackpants|卫裤/i },
    { id: 'underwear',  label: 'Unterwäsche',         g: 90,  bx: 200, bd: false, re: /boxer|underwear|brief|内裤/i },
    { id: 'pants',      label: 'Hose',                g: 550, bx: 300, bd: false, re: /pants|trousers|hose|cargo|裤/i },
    { id: 'boots',      label: 'Stiefel / Boots',     g: 1400, bx: 600, bd: true,  re: /boots?\b|stiefel|靴/i },
    { id: 'slides',     label: 'Slides / Sandalen',   g: 600, bx: 350, bd: false, re: /slides?\b|slipper|sandal|拖鞋|凉鞋/i },
    { id: 'sneakers',   label: 'Sneaker',             g: 1000, bx: 500, bd: true,  re: /sneaker|shoe|schuh|trainer|jordan|dunk|yeezy|air\s?force|\baf1\b|\bsb\b|runner|鞋/i },
    { id: 'backpack',   label: 'Rucksack',            g: 1000, bx: 300, bd: false, re: /backpack|rucksack|背包|双肩/i },
    { id: 'wallet',     label: 'Cardholder / Wallet', g: 80, bx: 250, bd: true, re: /wallet|card\s?holder|card\s?case|portemonnaie|geldbörse|kartenetui|钱包|卡包|卡套/i },
    { id: 'bag',        label: 'Tasche',              g: 800, bx: 500, bd: false, re: /\bbag\b|tasche|tote|handbag|crossbody|包/i },
    { id: 'belt',       label: 'Gürtel',              g: 250, bx: 350, bd: true,  re: /belt|gürtel|腰带|皮带/i },
    { id: 'beanie',     label: 'Mütze / Beanie',      g: 120, bx: 200, bd: false, re: /beanie|mütze|毛线帽/i },
    { id: 'cap',        label: 'Cap / Hut',           g: 130, bx: 250, bd: false, re: /\bcap\b|\bhat\b|bucket|帽/i },
    { id: 'scarf',      label: 'Schal',               g: 250, bx: 300, bd: false, re: /scarf|schal|围巾/i },
    { id: 'socks',      label: 'Socken',              g: 80,  bx: 150, bd: false, re: /socks?\b|socken|袜/i },
    { id: 'watch',      label: 'Uhr',                 g: 150, bx: 350, bd: true,  re: /watch|uhr|手表/i },
    { id: 'glasses',    label: 'Sonnenbrille',        g: 50,  bx: 200, bd: true,  re: /glasses|sunglass|brille|眼镜/i },
    { id: 'jewelry',    label: 'Schmuck',             g: 50,  bx: 150, bd: true,  re: /necklace|chain|bracelet|ring\b|earring|kette|armband|项链|手链|戒指|耳环/i },
    { id: 'other',      label: 'Sonstiges',           g: 500, bx: 300, bd: false, re: null },
  ];
  const CAT = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));

  function guessCategory(text) {
    const t = String(text || '');
    for (const c of CATEGORIES) if (c.re && c.re.test(t)) return c.id;
    return 'other';
  }

  /* Box aus Produkttext erkennen; sonst Standard der Kategorie. */
  function guessBox(text, catId) {
    const t = String(text || '');
    if (/no\s?box|without\s?box|ohne\s?box|无盒|不带盒|裸鞋/i.test(t)) return false;
    if (/with\s?box|\+\s?box|full\s?(set|package|packaging)|box\s?set|mit\s?box|带盒|盒装|全套|原盒/i.test(t)) return true;
    return !!(CAT[catId] || CAT.other).bd;
  }

  /* Gewicht pro Stück, wie es in die Rechnung eingeht.
     Echt gewogene Items (aus dem Oopbuy-Lager) enthalten die Box schon. */
  function unitWeight(it) {
    const base = it.weight || 0;
    if (it.weightReal || !it.box) return base;
    return base + (CAT[it.category] || CAT.other).bx;
  }

  /* ---------- state ---------- */
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

  function defaultState() {
    return {
      persons: [{ id: uid(), name: 'Ich', color: COLORS[0] }],
      items: [],
      settings: { shipping: 0, extra: 0, packPct: 10, rate: { value: FALLBACK_RATE, ts: 0, manual: false, source: '' } },
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      const s = JSON.parse(raw);
      const d = defaultState();
      return {
        persons: Array.isArray(s.persons) && s.persons.length ? s.persons : d.persons,
        items: Array.isArray(s.items) ? s.items : [],
        settings: { ...d.settings, ...(s.settings || {}), rate: { ...d.settings.rate, ...((s.settings || {}).rate || {}) } },
      };
    } catch { return defaultState(); }
  }

  let state = load();
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {} };

  /* ---------- formatting ---------- */
  const chfFmt = new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const numFmt2 = new Intl.NumberFormat('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const chf = v => chfFmt.format(Number.isFinite(v) ? v : 0);
  const cny = v => '¥ ' + numFmt2.format(Number.isFinite(v) ? v : 0);
  const kg = g => (g / 1000).toFixed(2);
  const weight = g => (g < 1000 ? Math.round(g) + ' g' : (g / 1000).toFixed(2) + ' kg');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v, d = 0) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
  const safeImg = u => (typeof u === 'string' && /^https:\/\//i.test(u) ? u : '');

  /* ---------- calculations ---------- */
  function compute() {
    const rate = state.settings.rate.value || FALLBACK_RATE;
    const active = state.items.filter(i => !i.removed);
    const groups = new Map();
    const keyOf = pid => (state.persons.some(p => p.id === pid) ? pid : null);
    for (const p of state.persons) groups.set(p.id, { person: p, items: [], grams: 0, goodsCny: 0 });
    groups.set(null, { person: null, items: [], grams: 0, goodsCny: 0 });

    for (const it of active) {
      const g = groups.get(keyOf(it.personId));
      const q = Math.max(1, it.qty | 0);
      g.items.push(it);
      g.grams += unitWeight(it) * q;
      g.goodsCny += (it.price || 0) * q;
    }

    const totalGrams = [...groups.values()].reduce((a, g) => a + g.grams, 0);
    const payers = [...groups.values()].filter(g => g.items.length);
    const shipping = state.settings.shipping || 0;
    const extra = state.settings.extra || 0;

    for (const g of groups.values()) {
      g.goodsChf = g.goodsCny * rate;
      g.shipChf = totalGrams > 0 ? shipping * (g.grams / totalGrams) : (payers.length ? shipping / payers.length : 0);
      if (!g.items.length) g.shipChf = 0;
      g.extraChf = g.items.length && payers.length ? extra / payers.length : 0;
      g.totalChf = g.goodsChf + g.shipChf + g.extraChf;
    }

    const parcelGrams = totalGrams * (1 + (state.settings.packPct || 0) / 100);
    const goodsChf = [...groups.values()].reduce((a, g) => a + g.goodsChf, 0);
    const totalChf = goodsChf + (payers.length ? shipping + extra : 0);
    return { rate, groups, totalGrams, parcelGrams, goodsChf, totalChf, count: active.reduce((a, i) => a + Math.max(1, i.qty | 0), 0), activeCount: active.length };
  }

  /* ---------- rendering ---------- */
  const $ = s => document.querySelector(s);

  function render() {
    const c = compute();
    renderReadout(c);
    renderPeople(c);
    renderItems(c);
    renderSettings(c);
  }

  function renderReadout(c) {
    $('#ro-weight').innerHTML = `${kg(c.parcelGrams)}<span class="unit">kg</span>`;
    $('#ro-label').textContent = state.settings.packPct
      ? `Paket · ${weight(c.totalGrams)} Ware + ${state.settings.packPct} % Karton`
      : 'Paketgewicht';
    $('#ro-total').textContent = chf(c.totalChf);
    $('#ro-items').textContent = String(c.count);
    $('#ro-perkg').textContent = state.settings.shipping && c.parcelGrams
      ? chf(state.settings.shipping / (c.parcelGrams / 1000)).replace('CHF', '').trim()
      : '–';

    const bar = $('#ro-bar');
    const segs = [...c.groups.values()].filter(g => g.grams > 0);
    bar.innerHTML = segs.map(g =>
      `<span style="flex-grow:${g.grams};background:${g.person ? esc(g.person.color) : UNASSIGNED_COLOR}"></span>`
    ).join('');
    bar.setAttribute('aria-label', segs.length
      ? 'Gewichtsanteile: ' + segs.map(g => `${g.person ? g.person.name : 'Nicht zugeteilt'} ${weight(g.grams)}`).join(', ')
      : 'Noch kein Gewicht');
  }

  function renderPeople(c) {
    const rows = [];
    for (const g of c.groups.values()) {
      if (!g.person && !g.items.length) continue;
      const p = g.person;
      const n = g.items.reduce((a, i) => a + Math.max(1, i.qty | 0), 0);
      const meta = n
        ? `<span class="tabular">${weight(g.grams)}</span> · ${n} ${n === 1 ? 'Item' : 'Items'}`
        : 'Noch keine Items';
      const breakdown = n
        ? `Ware ${numFmt2.format(g.goodsChf)}${g.shipChf ? ' + Versand ' + numFmt2.format(g.shipChf) : ''}${g.extraChf ? ' + ' + numFmt2.format(g.extraChf) : ''}`
        : '';
      rows.push(`<li>
        <button type="button" class="person${p ? '' : ' unassigned'}" ${p ? `data-person="${esc(p.id)}"` : 'data-unassigned'}>
          <span class="dot" style="background:${p ? esc(p.color) : UNASSIGNED_COLOR}"></span>
          <span style="min-width:0">
            <div class="person-name">${p ? esc(p.name) : 'Nicht zugeteilt'}</div>
            <div class="person-meta">${meta}</div>${breakdown ? `<div class="person-meta">${breakdown}</div>` : ""}
          </span>
          <span class="person-total"><strong class="tabular">${chf(g.totalChf)}</strong></span>
        </button>
      </li>`);
    }
    $('#people').innerHTML = rows.join('');
  }

  function itemRow(it) {
    const cat = CAT[it.category] || CAT.other;
    const q = Math.max(1, it.qty | 0);
    const img = safeImg(it.img);
    const thumb = img
      ? `<img class="thumb" src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" width="52" height="52">`
      : `<span class="thumb"><svg class="ic"><use href="#i-box"/></svg></span>`;
    const w = it.weightReal
      ? `<span class="w-real" title="Echtes Gewicht">${weight(unitWeight(it) * q)}</span>`
      : `<span class="w-est" title="Geschätzt">~${weight(unitWeight(it) * q)}</span>`;
    const boxTag = it.box && !it.weightReal ? `<span>+ Box</span>` : '';
    const rate = state.settings.rate.value || FALLBACK_RATE;
    const unassigned = !state.persons.some(p => p.id === it.personId);
    const assign = unassigned && !it.removed
      ? `<div class="assign" role="group" aria-label="Zuteilen an">${state.persons.map(p =>
          `<button type="button" class="chip" data-assign="${esc(it.id)}" data-to="${esc(p.id)}"><span class="dot" style="background:${esc(p.color)}"></span>${esc(p.name)}</button>`
        ).join('')}</div>`
      : '';
    return `<li class="item${it.removed ? ' removed' : ''}">
      <button type="button" class="item-main" data-item="${esc(it.id)}">
        ${thumb}
        <span style="min-width:0">
          <div class="item-title">${esc(it.name || 'Ohne Namen')}</div>
          ${it.variant ? `<div class="item-variant">${esc(it.variant)}</div>` : ''}
          <div class="item-facts">${w}${q > 1 ? `<span>×${q}</span>` : ''}${boxTag}<span>${esc(cat.label)}</span></div>
          ${it.removed ? '<span class="flag">Nicht mehr im Oopbuy-Warenkorb – antippen zum Löschen</span>' : ''}
        </span>
        <span class="item-price"><strong>${chf((it.price || 0) * q * rate).replace('CHF', '').trim()}</strong><small>${cny((it.price || 0) * q)}</small></span>
      </button>
      ${assign}
    </li>`;
  }

  function renderItems(c) {
    const box = $('#items');
    if (!state.items.length) {
      $('#items-hint').textContent = '';
      box.innerHTML = `<div class="card empty">
        <svg class="ic empty-icon"><use href="#i-box"/></svg>
        <h3>Noch nichts auf der Waage</h3>
        <p>Hol deinen Oopbuy-Warenkorb mit einem Tipp rein oder trag ein Item von Hand ein.</p>
        <div class="row">
          <button type="button" class="btn primary" data-action="import"><svg class="ic"><use href="#i-import"/></svg>Importieren</button>
          <button type="button" class="btn secondary" data-action="add-item"><svg class="ic"><use href="#i-plus"/></svg>Von Hand</button>
        </div>
      </div>`;
      return;
    }
    const est = state.items.filter(i => !i.removed && !i.weightReal).length;
    $('#items-hint').textContent = est ? `~ = geschätzt (${est})` : 'Alle Gewichte echt';

    const out = [];
    const removed = state.items.filter(i => i.removed);
    for (const g of c.groups.values()) {
      if (!g.items.length) continue;
      const label = g.person ? esc(g.person.name) : 'Nicht zugeteilt';
      const color = g.person ? esc(g.person.color) : UNASSIGNED_COLOR;
      out.push(`<div class="group">
        <div class="group-head"><span class="dot" style="background:${color}"></span>${label}<span class="sum">${weight(g.grams)} · ${chf(g.goodsChf)}</span></div>
        <ul class="items">${g.items.map(itemRow).join('')}</ul>
      </div>`);
    }
    if (removed.length) {
      out.push(`<div class="group">
        <div class="group-head">Entfernt (${removed.length})<button type="button" class="text-btn danger-text" style="margin-left:auto" data-action="purge">Alle löschen</button></div>
        <ul class="items">${removed.map(itemRow).join('')}</ul>
      </div>`);
    }
    box.innerHTML = out.join('');
  }

  function renderSettings(c) {
    const s = state.settings;
    const setIfIdle = (sel, v) => { const el = $(sel); if (document.activeElement !== el) el.value = v; };
    setIfIdle('#set-shipping', s.shipping ? s.shipping : '');
    setIfIdle('#set-extra', s.extra ? s.extra : '');
    setIfIdle('#set-pack', s.packPct ?? '');
    setIfIdle('#set-rate', (s.rate.value || FALLBACK_RATE).toFixed(4));
    const r = s.rate;
    let help;
    if (r.manual) help = 'Von Hand gesetzt. Tippe auf ↻ für den aktuellen Kurs.';
    else if (r.ts) help = `Aktueller Kurs vom ${new Date(r.ts).toLocaleString('de-CH', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}${r.source ? ' · ' + r.source : ''}`;
    else help = 'Ungefährer Kurs – wird geladen, sobald du online bist.';
    $('#rate-help').textContent = help;
  }

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(msg, ms = 2800) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }

  /* ---------- sheets ---------- */
  function openSheet(d) {
    d.classList.remove('closing');
    d.showModal();
  }
  function closeSheet(d) {
    if (!d.open || d.classList.contains('closing')) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    d.classList.add('closing');
    setTimeout(() => { d.close(); d.classList.remove('closing'); }, reduce ? 200 : 200);
  }
  document.querySelectorAll('dialog.sheet').forEach(d => {
    d.addEventListener('cancel', e => { e.preventDefault(); closeSheet(d); });
    d.addEventListener('click', e => {
      if (e.target === d) closeSheet(d); // backdrop
      if (e.target.closest('[data-close]')) closeSheet(d);
    });
  });

  /* ---------- item sheet ---------- */
  const itemSheet = $('#sheet-item');
  const itemForm = $('#form-item');
  let editingItem = null;
  let itemPerson = null;
  let weightTouched = false;
  let boxTouched = false;

  $('#item-category').innerHTML = CATEGORIES.map(c => `<option value="${c.id}">${esc(c.label)} · ~${weight(c.g)}${c.bd ? ' + Box' : ''}</option>`).join('');

  function renderPersonChips() {
    const chips = state.persons.map(p =>
      `<button type="button" class="chip" data-pick="${esc(p.id)}" aria-pressed="${itemPerson === p.id}"><span class="dot" style="background:${esc(p.color)}"></span>${esc(p.name)}</button>`
    );
    chips.push(`<button type="button" class="chip" data-pick="" aria-pressed="${!itemPerson}">Offen</button>`);
    $('#item-person-chips').innerHTML = chips.join('');
  }

  function updateItemHelpers() {
    const f = itemForm.elements;
    const rate = state.settings.rate.value || FALLBACK_RATE;
    const q = Math.max(1, num(f.qty.value, 1) | 0);
    const p = num(f.price.value);
    $('#item-price-chf').textContent = p ? `≈ ${chf(p * rate)}${q > 1 ? ` · total ${chf(p * q * rate)}` : ''}` : '';
    const cat = CAT[f.category.value] || CAT.other;
    const boxEl = f.box;
    boxEl.disabled = weightTouched;
    $('#item-box-help').textContent = weightTouched
      ? 'Das echte Gewicht aus dem Lager enthält die Box schon.'
      : `+ ${weight(cat.bx)} pro Stück für Box, Hülle oder Dustbag.`;
    $('#item-weight-help').innerHTML = weightTouched
      ? `Echtes Gewicht. <button type="button" class="text-btn" data-action="use-estimate" style="min-height:0;padding:0;margin:0">Schätzung (${weight(cat.g)}) verwenden</button>`
      : `Geschätzt für ${esc(cat.label)}, ohne Box. Trag das echte Gewicht ein, sobald Oopbuy es nach der Ankunft im Lager anzeigt.`;
  }

  function openItem(id) {
    const it = id ? state.items.find(i => i.id === id) : null;
    editingItem = it;
    const f = itemForm.elements;
    itemForm.querySelectorAll('.field.invalid').forEach(el => el.classList.remove('invalid'));
    $('#sheet-item-title').textContent = it ? 'Item bearbeiten' : 'Neues Item';
    f.name.value = it ? it.name : '';
    f.variant.value = it ? (it.variant || '') : '';
    f.price.value = it && it.price ? it.price : '';
    f.qty.value = it ? Math.max(1, it.qty | 0) : 1;
    f.category.value = it ? (CAT[it.category] ? it.category : 'other') : 'other';
    weightTouched = !!(it && it.weightReal);
    f.weight.value = it ? Math.round(it.weight || 0) : CAT.other.g;
    f.box.checked = it ? !!it.box : CAT.other.bd;
    boxTouched = !!it;
    itemPerson = it ? (state.persons.some(p => p.id === it.personId) ? it.personId : null) : (state.persons.length === 1 ? state.persons[0].id : null);
    $('#btn-delete-item').hidden = !it;
    renderPersonChips();
    updateItemHelpers();
    openSheet(itemSheet);
    if (!it) setTimeout(() => f.name.focus(), 50);
  }

  itemForm.addEventListener('input', e => {
    const f = itemForm.elements;
    if (e.target === f.name && !editingItem && !weightTouched) {
      const g = guessCategory(f.name.value);
      if (g !== f.category.value) { f.category.value = g; f.weight.value = CAT[g].g; }
      if (!boxTouched) f.box.checked = guessBox(f.name.value, f.category.value);
    }
    if (e.target === f.weight) weightTouched = true;
    if (e.target === f.name) f.name.closest('.field').classList.remove('invalid');
    updateItemHelpers();
  });
  itemForm.addEventListener('change', e => {
    const f = itemForm.elements;
    if (e.target === f.category && !weightTouched) f.weight.value = CAT[f.category.value].g;
    if (e.target === f.category && !boxTouched) f.box.checked = !!CAT[f.category.value].bd;
    if (e.target === f.box) boxTouched = true;
    updateItemHelpers();
  });
  itemForm.addEventListener('click', e => {
    const pick = e.target.closest('[data-pick]');
    if (pick) { itemPerson = pick.dataset.pick || null; renderPersonChips(); return; }
    const step = e.target.closest('[data-step]');
    if (step) {
      const f = itemForm.elements;
      f.qty.value = Math.max(1, (num(f.qty.value, 1) | 0) + Number(step.dataset.step));
      updateItemHelpers();
      return;
    }
    if (e.target.closest('[data-action="use-estimate"]')) {
      const f = itemForm.elements;
      weightTouched = false;
      f.weight.value = CAT[f.category.value].g;
      updateItemHelpers();
    }
  });
  itemForm.addEventListener('submit', e => {
    e.preventDefault();
    const f = itemForm.elements;
    const name = f.name.value.trim();
    if (!name) { f.name.closest('.field').classList.add('invalid'); f.name.focus(); return; }
    const data = {
      name,
      variant: f.variant.value.trim(),
      price: Math.max(0, num(f.price.value)),
      qty: Math.max(1, num(f.qty.value, 1) | 0),
      category: f.category.value,
      weight: Math.max(0, num(f.weight.value)),
      weightReal: weightTouched,
      box: f.box.checked,
      personId: itemPerson,
    };
    if (editingItem) Object.assign(editingItem, data);
    else state.items.push({ id: uid(), oopId: null, img: '', removed: false, ...data });
    save(); render(); closeSheet(itemSheet);
    toast(editingItem ? 'Gespeichert' : 'Item hinzugefügt');
  });
  $('#btn-delete-item').addEventListener('click', () => {
    if (!editingItem) return;
    const removed = editingItem;
    const idx = state.items.indexOf(removed);
    state.items.splice(idx, 1);
    save(); render(); closeSheet(itemSheet);
    toast(`„${removed.name.slice(0, 40)}“ gelöscht`);
  });

  /* ---------- person sheet ---------- */
  const personSheet = $('#sheet-person');
  const personForm = $('#form-person');
  let editingPerson = null;
  let personColor = COLORS[0];

  function renderSwatches() {
    $('#person-swatches').innerHTML = COLORS.map(c =>
      `<button type="button" class="swatch" data-color="${c}" style="background:${c}" aria-pressed="${c === personColor}" aria-label="Farbe ${c}"></button>`
    ).join('');
  }

  function openPerson(id) {
    const p = id ? state.persons.find(x => x.id === id) : null;
    editingPerson = p;
    personForm.querySelector('.field').classList.remove('invalid');
    $('#sheet-person-title').textContent = p ? 'Person bearbeiten' : 'Neue Person';
    personForm.elements.name.value = p ? p.name : '';
    const used = new Set(state.persons.map(x => x.color));
    personColor = p ? p.color : (COLORS.find(c => !used.has(c)) || COLORS[state.persons.length % COLORS.length]);
    $('#btn-delete-person').hidden = !p || state.persons.length <= 1;
    renderSwatches();
    openSheet(personSheet);
    if (!p) setTimeout(() => personForm.elements.name.focus(), 50);
  }

  personForm.addEventListener('click', e => {
    const s = e.target.closest('[data-color]');
    if (s) { personColor = s.dataset.color; renderSwatches(); }
  });
  personForm.addEventListener('input', () => personForm.querySelector('.field').classList.remove('invalid'));
  personForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = personForm.elements.name.value.trim();
    if (!name) { personForm.querySelector('.field').classList.add('invalid'); personForm.elements.name.focus(); return; }
    if (editingPerson) Object.assign(editingPerson, { name, color: personColor });
    else state.persons.push({ id: uid(), name, color: personColor });
    save(); render(); closeSheet(personSheet);
  });
  $('#btn-delete-person').addEventListener('click', () => {
    if (!editingPerson || state.persons.length <= 1) return;
    const p = editingPerson;
    const n = state.items.filter(i => i.personId === p.id).length;
    if (n && !confirm(`${p.name} hat ${n} ${n === 1 ? 'Item' : 'Items'}. Diese werden „Nicht zugeteilt“. Entfernen?`)) return;
    state.persons = state.persons.filter(x => x.id !== p.id);
    state.items.forEach(i => { if (i.personId === p.id) i.personId = null; });
    save(); render(); closeSheet(personSheet);
    toast(`${p.name} entfernt`);
  });

  /* ---------- import ---------- */
  const importSheet = $('#sheet-import');

  function appUrl() {
    return location.origin + location.pathname.replace(/index\.html$/, '');
  }

  function bookmarkletCode() {
    // Runs on oopbuy.com: reads the user's own cart via the site's API and hands it to HaulScale.
    const src = `(async()=>{const A=${JSON.stringify(appUrl())};try{if(!/oopbuy\\.com$/.test(location.hostname)){if(confirm('HaulScale: Zuerst oopbuy.com öffnen und einloggen. Jetzt öffnen?'))location.href='https://oopbuy.com/';return}const t=localStorage.getItem('USER_T_USER');if(!t){alert('HaulScale: Bitte zuerst bei Oopbuy einloggen.');return}const r=await fetch('https://webapi.oopbuy.com/shopcart/listV2',{headers:{'X-Access-Token':t,'Oopbuy-Client-Type':'WEB',lang:'en_US',currency:'CNY'}});const j=await r.json();const R=j&&j.result||{};const L=[];(R.shopList||[]).forEach(s=>(s.itemList||[]).forEach(i=>{const a=(i.skuAttrEnumFormatList||[]).map(x=>typeof x=='string'?x:(x.attrValue||x.value||x.valueName||x.name||'')).filter(Boolean).join(' / ');L.push({id:String(i.id),t:i.subject||i.goodsName||'',v:a,p:+i.price||0,q:+i.quantity||1,i:i.mainImg||'',s:i.spuStatus||''})}));if(!L.length){alert('HaulScale: Keine Items gefunden'+(j&&j.message?' ('+j.message+')':'')+'.');return}location.href=A+'#import='+encodeURIComponent(JSON.stringify({v:1,c:R.currency||R.currencyCode||'',items:L}))}catch(e){alert('HaulScale: Import fehlgeschlagen – '+e.message)}})()`;
    return 'javascript:' + src;
  }

  function openImport() {
    $('#bm-code').value = bookmarkletCode();
    $('#bm-link').setAttribute('href', bookmarkletCode());
    openSheet(importSheet);
  }

  $('#bm-link').addEventListener('click', e => { e.preventDefault(); toast('Nicht klicken – in die Lesezeichenleiste ziehen'); });
  $('#btn-copy-bm').addEventListener('click', async e => {
    const btn = e.currentTarget;
    const code = $('#bm-code').value;
    let ok = false;
    try { await navigator.clipboard.writeText(code); ok = true; } catch {
      const ta = $('#bm-code'); ta.focus(); ta.select();
      try { ok = document.execCommand('copy'); } catch {}
    }
    btn.querySelector('span').textContent = ok ? 'Kopiert' : 'Markiert – jetzt kopieren';
    setTimeout(() => { btn.querySelector('span').textContent = 'Code kopieren'; }, 2000);
  });

  importSheet.addEventListener('click', e => {
    const tab = e.target.closest('[role="tab"]');
    if (!tab) return;
    const android = tab.id === 'tab-android';
    $('#tab-android').setAttribute('aria-selected', String(android));
    $('#tab-ios').setAttribute('aria-selected', String(!android));
    $('#steps-android').hidden = !android;
    $('#steps-ios').hidden = android;
  });
  $('#btn-open-oopbuy').addEventListener('click', () => { window.open('https://oopbuy.com/', '_blank', 'noopener'); });
  if (/iPhone|iPad|iPod/.test(navigator.userAgent)) $('#tab-ios').click();

  function applyImport(payload) {
    if (!payload || !Array.isArray(payload.items)) throw new Error('Ungültige Daten');
    const incoming = payload.items.slice(0, 300).filter(x => x && x.id != null);
    const byOop = new Map(state.items.filter(i => i.oopId).map(i => [i.oopId, i]));
    const seen = new Set();
    let added = 0, updated = 0, gone = 0;

    for (const x of incoming) {
      const oopId = String(x.id).slice(0, 64);
      seen.add(oopId);
      const fields = {
        name: String(x.t || '').slice(0, 300) || 'Oopbuy-Item',
        variant: String(x.v || '').slice(0, 200),
        price: Math.max(0, num(x.p)),
        qty: Math.max(1, num(x.q, 1) | 0),
        img: safeImg(x.i),
        removed: false,
      };
      const ex = byOop.get(oopId);
      if (ex) {
        const changed = ex.removed || ex.price !== fields.price || ex.qty !== fields.qty || ex.name !== fields.name || ex.variant !== fields.variant;
        Object.assign(ex, fields);
        if (changed) updated++;
      } else {
        const cat = guessCategory(fields.name + ' ' + fields.variant);
        state.items.push({ id: uid(), oopId, personId: state.persons.length === 1 ? state.persons[0].id : null, category: cat, weight: CAT[cat].g, weightReal: false, box: guessBox(fields.name + ' ' + fields.variant, cat), ...fields });
        added++;
      }
    }
    for (const it of state.items) {
      if (it.oopId && !seen.has(it.oopId) && !it.removed) { it.removed = true; gone++; }
    }
    save(); render();
    const parts = [];
    if (added) parts.push(`${added} neu`);
    if (updated) parts.push(`${updated} aktualisiert`);
    if (gone) parts.push(`${gone} nicht mehr im Warenkorb`);
    const cur = String(payload.c || '').toUpperCase();
    const curNote = cur && cur !== 'CNY' && cur !== 'RMB' ? ` · Achtung: Preise kamen in ${cur}` : '';
    toast(`Import: ${incoming.length} Items${parts.length ? ' – ' + parts.join(', ') : ', alles aktuell'}${curNote}`, 4500);
  }

  function checkHashImport() {
    const m = location.hash.match(/^#import=(.+)$/);
    if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    try { applyImport(JSON.parse(decodeURIComponent(m[1]))); }
    catch (e) { toast('Import fehlgeschlagen: ' + e.message, 4500); }
  }

  /* ---------- exchange rate ---------- */
  async function fetchRate(force = false) {
    const r = state.settings.rate;
    if (!force && (r.manual || (r.ts && Date.now() - r.ts < RATE_MAX_AGE))) return;
    const btn = $('#btn-rate');
    btn.disabled = true;
    const sources = [
      ['https://open.er-api.com/v6/latest/CNY', j => j && j.rates && j.rates.CHF, 'open.er-api.com'],
      ['https://api.frankfurter.app/latest?from=CNY&to=CHF', j => j && j.rates && j.rates.CHF, 'frankfurter.app'],
    ];
    try {
      for (const [url, pick, name] of sources) {
        try {
          const res = await fetch(url, { cache: 'no-store' });
          if (!res.ok) continue;
          const v = Number(pick(await res.json()));
          if (v > 0.01 && v < 1) {
            state.settings.rate = { value: v, ts: Date.now(), manual: false, source: name };
            save(); render();
            if (force) toast(`Kurs aktualisiert: 1 ¥ = ${v.toFixed(4)} CHF`);
            return;
          }
        } catch {}
      }
      if (force) toast('Kurs konnte nicht geladen werden. Bist du online?');
    } finally { btn.disabled = false; }
  }

  /* ---------- settings inputs ---------- */
  $('#set-shipping').addEventListener('input', e => { state.settings.shipping = Math.max(0, num(e.target.value)); save(); render(); });
  $('#set-extra').addEventListener('input', e => { state.settings.extra = Math.max(0, num(e.target.value)); save(); render(); });
  $('#set-pack').addEventListener('input', e => { state.settings.packPct = Math.min(100, Math.max(0, num(e.target.value))); save(); render(); });
  $('#set-rate').addEventListener('change', e => {
    const v = num(e.target.value);
    if (v > 0) { state.settings.rate = { value: v, ts: Date.now(), manual: true, source: '' }; save(); render(); }
    else render();
  });
  $('#btn-rate').addEventListener('click', () => fetchRate(true));
  $('#btn-reset').addEventListener('click', () => {
    if (!confirm('Alle Items, Personen und Einstellungen löschen? Das kann nicht rückgängig gemacht werden.')) return;
    state = defaultState(); save(); render(); fetchRate(true);
    toast('Zurückgesetzt');
  });

  /* ---------- share summary ---------- */
  function summaryText() {
    const c = compute();
    const lines = [`HaulScale – Paket ${kg(c.parcelGrams)} kg · ${chf(c.totalChf)}`, ''];
    for (const g of c.groups.values()) {
      if (!g.items.length) continue;
      lines.push(`${g.person ? g.person.name : 'Nicht zugeteilt'}: ${chf(g.totalChf)} (${weight(g.grams)})`);
      for (const it of g.items) {
        const q = Math.max(1, it.qty | 0);
        lines.push(`  · ${q > 1 ? q + '× ' : ''}${it.name.slice(0, 60)} – ${chf(it.price * q * c.rate)}`);
      }
      if (g.shipChf || g.extraChf) lines.push(`  + Versand/Gebühren ${chf(g.shipChf + g.extraChf)}`);
    }
    lines.push('', `Kurs 1 ¥ = ${c.rate.toFixed(4)} CHF`);
    return lines.join('\n');
  }

  $('#btn-share').addEventListener('click', async () => {
    if (!state.items.some(i => !i.removed)) { toast('Noch keine Items zum Teilen'); return; }
    const text = summaryText();
    if (navigator.share) {
      try { await navigator.share({ title: 'HaulScale', text }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(text); toast('Zusammenfassung kopiert'); }
    catch { toast('Teilen nicht möglich'); }
  });

  /* ---------- global clicks ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    const assign = t.closest('[data-assign]');
    if (assign) {
      const it = state.items.find(i => i.id === assign.dataset.assign);
      const p = state.persons.find(x => x.id === assign.dataset.to);
      if (it && p) { it.personId = p.id; save(); render(); toast(`→ ${p.name}`, 1500); }
      return;
    }
    const item = t.closest('[data-item]');
    if (item) {
      const it = state.items.find(i => i.id === item.dataset.item);
      if (it && it.removed) {
        state.items = state.items.filter(i => i !== it); save(); render(); toast('Gelöscht');
      } else openItem(item.dataset.item);
      return;
    }
    const person = t.closest('[data-person]');
    if (person) { openPerson(person.dataset.person); return; }
    const action = t.closest('[data-action]');
    if (action && !action.closest('dialog')) {
      const a = action.dataset.action;
      if (a === 'import') openImport();
      if (a === 'add-item') openItem(null);
      if (a === 'purge') { state.items = state.items.filter(i => !i.removed); save(); render(); toast('Entfernte Items gelöscht'); }
    }
  });
  $('#btn-add-item').addEventListener('click', () => openItem(null));
  $('#btn-import').addEventListener('click', openImport);
  $('#btn-add-person').addEventListener('click', () => openPerson(null));

  window.addEventListener('hashchange', checkHashImport);

  /* ---------- boot ---------- */
  render();
  checkHashImport();
  fetchRate();
  window.addEventListener('online', () => fetchRate());

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // test hook
  window.__haulscale = { applyImport, guessCategory, guessBox, unitWeight, compute, bookmarkletCode, get state() { return state; } };
})();
