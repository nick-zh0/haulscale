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

  /* Herkunft des Gewichts:
     real   = im Oopbuy-Lager gewogen
     manual = von Hand eingetragen
     oop    = Oopbuy-Daten von früheren Käufen derselben Variante (bzw. des Produkts)
     est    = Schätzung nach Kategorie */
  const srcOf = it => it.weightSrc || (it.weightReal ? 'manual' : 'est');

  /* Gewicht pro Stück, wie es in die Rechnung eingeht.
     Nur Schätzungen bekommen die Box dazu – gemessene Gewichte enthalten sie schon. */
  function unitWeight(it) {
    const base = it.weight || 0;
    if (srcOf(it) !== 'est' || !it.box) return base;
    return base + (CAT[it.category] || CAT.other).bx;
  }

  /* Gewichte von Oopbuy kommen in Gramm; sehr kleine Werte sind vermutlich kg. */
  const toGrams = v => { const n = Number(v) || 0; return n > 0 && n < 30 ? Math.round(n * 1000) : Math.round(n); };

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
    const src = srcOf(it);
    const wv = weight(unitWeight(it) * q);
    const w = src === 'real' ? `<span class="w-real" title="Im Oopbuy-Lager gewogen">${wv} gewogen</span>`
      : src === 'manual' ? `<span class="w-real" title="Von Hand eingetragen">${wv}</span>`
      : src === 'qc' ? `<span class="w-oop" title="${esc(it.weightNote || 'QC-Durchschnitt auf UUFinds')}">≈${wv} QC</span>`
      : src === 'oop' ? `<span class="w-oop" title="Gewicht aus früheren Oopbuy-Käufen${it.weightNote ? ' – ' + esc(it.weightNote) : ''}">≈${wv} Oopbuy</span>`
      : `<span class="w-est" title="Geschätzt nach Kategorie">~${wv} geschätzt</span>`;
    const boxTag = it.box && src === 'est' ? `<span>+ Box</span>` : '';
    const stage = it.stage === 'stored' ? '<span class="stage">im Lager</span>' : it.stage === 'transit' ? '<span class="stage">unterwegs ins Lager</span>' : '';
    const rate = state.settings.rate.value || FALLBACK_RATE;
    const unassigned = !state.persons.some(p => p.id === it.personId);
    const assign = !it.removed && (unassigned || state.persons.length > 1)
      ? `<div class="assign" role="group" aria-label="Zuteilen an">${state.persons.map(p =>
          `<button type="button" class="chip" data-assign="${esc(it.id)}" data-to="${esc(p.id)}" aria-pressed="${it.personId === p.id}"><span class="dot" style="background:${esc(p.color)}"></span>${esc(p.name)}</button>`
        ).join('')}</div>`
      : '';
    return `<li class="item${it.removed ? ' removed' : ''}">
      <button type="button" class="item-main" data-item="${esc(it.id)}">
        ${thumb}
        <span style="min-width:0">
          <div class="item-title">${esc(it.name || 'Ohne Namen')}</div>
          ${it.variant ? `<div class="item-variant">${esc(it.variant)}</div>` : ''}
          <div class="item-facts">${w}${q > 1 ? `<span>×${q}</span>` : ''}${boxTag}${stage}</div>
          ${it.removed ? '<span class="flag">Nicht mehr bei Oopbuy gefunden – antippen zum Löschen</span>' : ''}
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
    const act = state.items.filter(i => !i.removed);
    const nEst = act.filter(i => srcOf(i) === 'est').length;
    const nQc = act.filter(i => ['oop', 'qc'].includes(srcOf(i))).length;
    $('#items-hint').textContent = nEst ? `${nEst} geschätzt${nQc ? ` · ${nQc} QC` : ''}` : nQc ? `${nQc} mit QC-Daten` : 'Alle Gewichte gemessen';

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
  let weightSrc = 'est';
  let origWeight = null;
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
    const measured = weightSrc !== 'est';
    f.box.disabled = measured;
    $('#item-box-help').textContent = measured
      ? 'Ist im Gewicht schon drin.'
      : `+ ${weight(cat.bx)} pro Stück für Box, Hülle oder Dustbag.`;
    const back = `<button type="button" class="text-btn" data-action="use-estimate" style="min-height:0;padding:0;margin:0">Schätzung (${weight(cat.g)}) verwenden</button>`;
    const note = editingItem && editingItem.weightNote ? ' (' + esc(editingItem.weightNote) + ')' : '';
    $('#item-weight-help').innerHTML =
      weightSrc === 'real' ? 'Im Oopbuy-Lager gewogen – genau.'
      : weightSrc === 'qc' ? `${esc((editingItem && editingItem.weightNote) || 'QC-Durchschnitt auf UUFinds')}. Wird durch das gewogene Gewicht ersetzt, sobald das Item im Lager ist.`
      : weightSrc === 'oop' ? `Aus früheren Oopbuy-Käufen${note}. Wird beim Import im Lager durch das gewogene Gewicht ersetzt.`
      : weightSrc === 'manual' ? `Von dir eingetragen. ${back}`
      : `Geschätzt für ${esc(cat.label)}, ohne Box. Kein QC-Gewicht gefunden – schau dir die QC-Fotos an und trag das Gewicht ein.`;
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
    weightSrc = it ? srcOf(it) : 'est';
    f.weight.value = it ? Math.round(it.weight || 0) : CAT.other.g;
    origWeight = f.weight.value;
    const link = $('#item-uu-link');
    if (it && it.spu) {
      const ch = it.ch === '1688' || /alibaba/i.test(it.ch || '') ? 'alibaba' : String(it.ch || 'weidian').toLowerCase();
      link.href = `https://www.uufinds.com/goodItemDetail/qc/${encodeURIComponent(it.uuId || it.spu)}?spuNo=${encodeURIComponent(it.spu)}&channel=${encodeURIComponent(ch)}`;
      link.textContent = srcOf(it) === 'real' ? 'QC-Fotos auf UUFinds ansehen' : 'QC-Gewicht von UUFinds holen';
      $("#item-uu-box").hidden = false;
    } else $("#item-uu-box").hidden = true;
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
    if (e.target === f.name && !editingItem && weightSrc === 'est') {
      const g = guessCategory(f.name.value);
      if (g !== f.category.value) { f.category.value = g; f.weight.value = CAT[g].g; }
      if (!boxTouched) f.box.checked = guessBox(f.name.value, f.category.value);
    }
    if (e.target === f.weight) weightSrc = f.weight.value === origWeight && editingItem ? srcOf(editingItem) : 'manual';
    if (e.target === f.name) f.name.closest('.field').classList.remove('invalid');
    updateItemHelpers();
  });
  itemForm.addEventListener('change', e => {
    const f = itemForm.elements;
    if (e.target === f.category && weightSrc === 'est') f.weight.value = CAT[f.category.value].g;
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
      weightSrc = 'est';
      f.weight.value = CAT[f.category.value].g;
      origWeight = null;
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
      weightSrc,
      weightReal: weightSrc === 'manual' || weightSrc === 'real',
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

  /* Läuft als Lesezeichen auf oopbuy.com. Liest mit deinem eigenen Login:
     Warenkorb, Oopbuy-Gewichtsdaten pro Variante und dein Lager (gewogene Gewichte).
     Nur lesend; ohne Kommentare und mit Semikolons, weil Lesezeichen Zeilenumbrüche verlieren. */
  async function haulscaleBookmarklet(APP) {
    if (/(^|\.)uufinds\.com$/.test(location.hostname)) {
      const spu = new URLSearchParams(location.search).get('spuNo') || '';
      const txt = document.body.innerText;
      const list = txt.split(/Weight:\s*/).slice(1).map(p => { const m = p.match(/^([\d.,]+)\s*(kg|g)/i); if (!m) { return null; } let w = parseFloat(m[1].replace(',', '.')); if (/kg/i.test(m[2])) { w = w * 1000; } const c = (p.match(/Colou?r:\s*([^\n]*)/i) || [])[1] || ''; const z = (p.match(/Sizes?:\s*([^\n]*)/i) || [])[1] || ''; return { w: Math.round(w), c: c.slice(0, 80), s: z.slice(0, 80) }; }).filter(x => x && x.w > 0).slice(0, 80);
      const avg = (txt.match(/≈\s*([\d.,]+)\s*g/) || [])[1];
      if (!spu) { alert('HaulScale: Bitte die UUFinds-Seite über HaulScale öffnen (Button „QC-Gewicht von UUFinds holen“).'); return; }
      if (!list.length && !avg) { alert('HaulScale: Noch keine QC-Gewichte sichtbar. Warte kurz, bis die QC-Fotos geladen sind, und tippe nochmal.'); return; }
      location.href = APP + '#qc=' + encodeURIComponent(JSON.stringify({ spu: spu, avg: avg ? parseFloat(avg) : 0, list: list }));
      return;
    }
    const say = msg => { let el = document.getElementById('hs-note'); if (!el) { el = document.createElement('div'); el.id = 'hs-note'; el.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:2147483647;background:#141613;color:#f4a93a;font:600 14px/1.4 system-ui,sans-serif;padding:12px 16px;border-radius:10px;border:1px solid #424840;max-width:90vw'; document.body.appendChild(el); } el.textContent = 'HaulScale: ' + msg; };
    if (!/(^|\.)oopbuy\.com$/.test(location.hostname)) { if (confirm('HaulScale: Zuerst oopbuy.com öffnen und einloggen. Jetzt öffnen?')) { location.href = 'https://oopbuy.com/'; } return; }
    const tok = localStorage.getItem('USER_T_USER');
    if (!tok) { alert('HaulScale: Bitte zuerst bei Oopbuy einloggen.'); return; }
    const H = { 'X-Access-Token': tok, 'Oopbuy-Client-Type': 'WEB', lang: 'en_US', currency: 'CNY' };
    const get = async p => { try { const r = await fetch('https://webapi.oopbuy.com' + p, { headers: H }); return await r.json(); } catch (e) { return null; } };
    const attrs = l => Array.isArray(l) ? l.map(x => typeof x == 'string' ? x : (x.attrValue || x.value || x.valueName || x.enumValue || '')).filter(Boolean).join(' / ') : (typeof l == 'string' ? l : '');
    try {
      say('Warenkorb wird gelesen …');
      const c = await get('/shopcart/listV2');
      if (c && c.code == 401) { alert('HaulScale: Login abgelaufen – bitte neu bei Oopbuy einloggen.'); return; }
      const R = (c && c.result) || {};
      const items = [];
      (R.shopList || []).forEach(s => (s.itemList || []).forEach(i => items.push({ id: 'c' + i.id, st: 'cart', t: i.subject || '', v: attrs(i.skuAttrEnumFormatList), p: +i.price || 0, q: +i.quantity || 1, i: i.mainImg || '', spu: String(i.spuNo || ''), sku: String(i.skuNo || ''), ch: i.channel || s.channel || '' })));
      say('Gewichte von Oopbuy werden geholt …');
      const cache = {};
      await Promise.all(items.map(async it => {
        if (!it.spu) { return; }
        const k = it.ch + '|' + it.spu;
        if (!cache[k]) { cache[k] = get('/orderProduct/getSpuPurchaseInfo?spuNo=' + encodeURIComponent(it.spu) + '&channel=' + encodeURIComponent(it.ch)); }
        const j = await cache[k];
        const vw = ((j && j.result && j.result.volumeAndWeights) || []).map(x => ({ s: String(x.sku), w: +x.weight || 0 })).filter(x => x.w > 0);
        const hit = vw.find(x => x.s == it.sku);
        if (hit) { it.cw = hit.w; it.cm = 'sku'; } else if (vw.length) { const a = vw.map(x => x.w).sort((x, y) => x - y); it.cw = a[Math.floor(a.length / 2)]; it.cm = 'spu'; it.cn = a.length; }
      }));
      say('Lager wird gelesen …');
      for (const st of ['Y', 'WAIT_STORAGE']) {
        const q = '?isParcelable=' + st + '&orderNo=&status=&pageNo=1&pageSize=200';
        let j = await get('/order/stored/list@2' + q);
        if (!j || j.code != 200) { j = await get('/order/stored/list' + q); }
        const recs = (j && j.result && (j.result.records || j.result.list)) || [];
        recs.forEach(r => items.push({ id: 'w' + (r.orderItemId || r.id || r.orderNo), st: st == 'Y' ? 'stored' : 'transit', t: r.subject || r.goodsName || '', v: attrs(r.skuAttrEnumFormatList || r.skuAttr || r.skuDesc), p: +(r.price || r.goodsPrice) || 0, q: +r.quantity || 1, i: r.mainImg || r.productImg || '', spu: String(r.spuNo || ''), sku: String(r.skuNo || ''), ch: r.channel || '', rw: st == 'Y' ? (+r.weight || 0) : 0 }));
      }
      say('QC-Gewichte von UUFinds werden geholt …');
      const uu = {};
      await Promise.all(items.filter(it => it.spu && !it.rw).map(async it => {
        const ch = (it.ch == '1688' || /alibaba/i.test(it.ch)) ? 'alibaba' : String(it.ch || '').toLowerCase();
        const k = ch + '|' + it.spu;
        if (!uu[k]) { uu[k] = fetch('https://api.uufinds.com/goods/detail/v2/' + encodeURIComponent(it.spu) + '?spuNo=' + encodeURIComponent(it.spu) + '&channel=' + encodeURIComponent(ch)).then(r => r.json()).catch(() => null); }
        const j = await uu[k];
        const R = j && j.result;
        if (R && String(R.spuNo || '') == it.spu) { it.uid = String(R.id || ''); it.uq = +R.qcImgQuantity || 0; if (+R.weight > 0) { it.uw = +R.weight; } }
      }));
      if (!items.length) { say('Nichts gefunden.'); alert('HaulScale: Weder im Warenkorb noch im Lager Items gefunden.'); return; }
      say('Fertig – HaulScale wird geöffnet …');
      location.href = APP + '#import=' + encodeURIComponent(JSON.stringify({ v: 2, c: R.currency || '', items: items }));
    } catch (e) { alert('HaulScale: Import fehlgeschlagen – ' + e.message); }
  }

  function bookmarkletCode() {
    const body = haulscaleBookmarklet.toString().replace(/\n\s*/g, ' ');
    return 'javascript:(' + body + ')(' + JSON.stringify(appUrl()) + ')';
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
    const ids = new Set();
    const incoming = payload.items.slice(0, 400).filter(x => x && x.id != null && !ids.has(String(x.id)) && ids.add(String(x.id)));
    const byOop = new Map(state.items.filter(i => i.oopId).map(i => [i.oopId, i]));
    const incomingIds = new Set(incoming.map(x => String(x.id).slice(0, 64)));
    const seen = new Set();
    const claimed = new Set();
    let added = 0, updated = 0, gone = 0, weighed = 0;

    for (const x of incoming) {
      const oopId = String(x.id).slice(0, 64);
      const spu = String(x.spu || '').slice(0, 80), sku = String(x.sku || '').slice(0, 80);
      seen.add(oopId);
      const fields = {
        name: String(x.t || '').slice(0, 300) || 'Oopbuy-Item',
        variant: String(x.v || '').slice(0, 200),
        price: Math.max(0, num(x.p)),
        qty: Math.max(1, num(x.q, 1) | 0),
        img: safeImg(x.i),
        spu, sku,
        ch: String(x.ch || '').slice(0, 20),
        uuId: String(x.uid || '').slice(0, 40),
        qcCount: Math.max(0, num(x.uq)),
        stage: ['cart', 'transit', 'stored'].includes(x.st) ? x.st : 'cart',
        removed: false,
      };
      // gleiches Item, frühere ID (v1-Import ohne Präfix) oder vom Warenkorb ins Lager gewandert
      let ex = byOop.get(oopId) || (oopId[0] === 'c' ? byOop.get(oopId.slice(1)) : null);
      if (!ex && spu) {
        ex = state.items.find(i => !claimed.has(i) && i.spu === spu && (i.sku || '') === sku && i.oopId && !incomingIds.has(i.oopId));
      }
      const realW = toGrams(x.rw);
      const oopW = toGrams(x.cw);
      const qcW = toGrams(x.uw);
      const qcNote = x.uq ? `Durchschnitt aus ${x.uq} QC-Fotos auf UUFinds` : 'QC-Durchschnitt auf UUFinds';
      const oopNote = x.cm === 'sku' ? 'genau diese Variante' : x.cm === 'spu' ? `Durchschnitt aus ${x.cn || 'mehreren'} Varianten` : '';

      if (ex) {
        claimed.add(ex);
        const before = JSON.stringify([ex.removed, ex.price, ex.qty, ex.name, ex.variant, ex.stage, ex.weight]);
        Object.assign(ex, fields, { oopId });
        const src = srcOf(ex);
        if (realW > 0 && src !== 'manual') { if (src !== 'real') weighed++; Object.assign(ex, { weight: realW, weightSrc: 'real', weightReal: true, weightNote: '' }); }
        else if (qcW > 0 && ['est', 'oop', 'qc'].includes(src)) Object.assign(ex, { weight: qcW, weightSrc: 'qc', weightReal: false, weightNote: qcNote });
        else if (oopW > 0 && src === 'est') Object.assign(ex, { weight: oopW, weightSrc: 'oop', weightReal: false, weightNote: oopNote });
        if (JSON.stringify([ex.removed, ex.price, ex.qty, ex.name, ex.variant, ex.stage, ex.weight]) !== before) updated++;
      } else {
        const cat = guessCategory(fields.name + ' ' + fields.variant);
        const w = realW > 0 ? { weight: realW, weightSrc: 'real', weightReal: true, weightNote: '' }
          : qcW > 0 ? { weight: qcW, weightSrc: 'qc', weightReal: false, weightNote: qcNote }
          : oopW > 0 ? { weight: oopW, weightSrc: 'oop', weightReal: false, weightNote: oopNote }
          : { weight: CAT[cat].g, weightSrc: 'est', weightReal: false, weightNote: '' };
        if (realW > 0) weighed++;
        const it = { id: uid(), oopId, personId: state.persons.length === 1 ? state.persons[0].id : null, category: cat, box: guessBox(fields.name + ' ' + fields.variant, cat), ...fields, ...w };
        state.items.push(it);
        claimed.add(it);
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
    if (weighed) parts.push(`${weighed} gewogen`);
    if (gone) parts.push(`${gone} nicht mehr gefunden`);
    const cur = String(payload.c || '').toUpperCase();
    const curNote = cur && cur !== 'CNY' && cur !== 'RMB' ? ` · Achtung: Preise kamen in ${cur}` : '';
    const old = (payload.v || 1) < 2 ? ' · Lesezeichen ist veraltet – bitte neu einrichten für genauere Gewichte' : '';
    toast(`Import: ${incoming.length} Items${parts.length ? ' – ' + parts.join(', ') : ', alles aktuell'}${curNote}${old}`, old ? 7000 : 4500);
  }

  /* Passendes QC-Gewicht für eine Variante wählen: Grösse zählt doppelt, Farbe einfach.
     Aus der besten Gruppe nehmen wir den Median, damit Ausreisser nicht stören. */
  function pickQcWeight(it, list) {
    const parts = String(it.variant || '').toLowerCase().split(/\s*\/\s*/).map(p => p.trim()).filter(Boolean);
    const sizeTok = parts.find(p => /^(xxs|xs|s|m|l|xl|xxl|xxxl|[2-6]xl|\d{2,3}(\.5)?)$/i.test(p)) || '';
    const colorToks = parts.filter(p => p !== sizeTok).join(' ').split(/[^a-z0-9\u4e00-\u9fff]+/).filter(x => x.length > 2);
    const sizeRe = sizeTok ? new RegExp('(^|[^a-z0-9])' + sizeTok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])', 'i') : null;
    const scored = list.map(q => ({ ...q, score: (sizeRe && sizeRe.test(q.s) ? 2 : 0) + (colorToks.some(t => q.c.toLowerCase().includes(t)) ? 1 : 0) }));
    const best = Math.max(0, ...scored.map(q => q.score));
    const pool = scored.filter(q => q.score === best).map(q => q.w).sort((a, b) => a - b);
    if (!pool.length) return null;
    const w = pool.length % 2 ? pool[(pool.length - 1) / 2] : Math.round((pool[pool.length / 2 - 1] + pool[pool.length / 2]) / 2);
    const what = best >= 3 ? 'Farbe + Grösse' : best === 2 ? 'gleiche Grösse' : best === 1 ? 'gleiche Farbe' : 'alle Varianten';
    return { w, note: `UUFinds-QC: ${pool.length} ${pool.length === 1 ? 'Foto' : 'Fotos'}, ${what}` };
  }

  function applyQc(payload) {
    const spu = String(payload.spu || '');
    const list = (Array.isArray(payload.list) ? payload.list : []).map(q => ({ w: toGrams(q.w), c: String(q.c || ''), s: String(q.s || '') })).filter(q => q.w > 0).slice(0, 80);
    const targets = state.items.filter(i => i.spu === spu && !i.removed && srcOf(i) !== 'real');
    if (!targets.length) { toast('Dieses Produkt ist nicht in HaulScale – zuerst aus Oopbuy importieren.', 4500); return; }
    const msgs = [];
    for (const it of targets) {
      const pick = list.length ? pickQcWeight(it, list) : null;
      const w = pick ? pick.w : toGrams(payload.avg);
      if (!w) continue;
      Object.assign(it, { weight: w, weightSrc: 'qc', weightReal: false, weightNote: pick ? pick.note : 'UUFinds-QC-Durchschnitt' });
      msgs.push(`${it.name.slice(0, 30)}: ${weight(w)}`);
    }
    save(); render();
    toast(msgs.length ? 'QC-Gewicht übernommen – ' + msgs.join(', ') : 'Keine passenden QC-Gewichte gefunden', 5000);
  }

  function checkHashImport() {
    const m = location.hash.match(/^#(import|qc)=(.+)$/);
    if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const data = JSON.parse(decodeURIComponent(m[2]));
      if (m[1] === 'qc') applyQc(data); else applyImport(data);
    } catch (e) { toast('Import fehlgeschlagen: ' + e.message, 4500); }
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
      if (it && p && it.personId !== p.id) { it.personId = p.id; save(); render(); toast(`${it.name.slice(0, 30)} → ${p.name}`, 1800); }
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
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  }

  // test hook
  window.__haulscale = { applyImport, applyQc, pickQcWeight, guessCategory, guessBox, unitWeight, compute, bookmarkletCode, get state() { return state; } };
})();
