/* HaulScale-Import. Wird vom Lesezeichen nachgeladen und läuft auf oopbuy.com, m.oopbuy.com oder uufinds.com.
   Liest nur: deinen Warenkorb und dein Lager bei Oopbuy (mit deinem eigenen Login) sowie die QC-Gewichte,
   die UUFinds anzeigt. Danach öffnet es HaulScale mit den Daten. Nichts wird bestellt, geändert oder an Dritte geschickt. */
(function () {
  if (window.__haulscaleRunning) { return; }
  window.__haulscaleRunning = true;
  const me = document.currentScript && document.currentScript.src;
  const APP = me ? new URL("./", me).href : "https://nick-zh0.github.io/haulscale/";
  async function haulscaleBookmarklet(APP) {
      const say = msg => { let el = document.getElementById('hs-note'); if (!el) { el = document.createElement('div'); el.id = 'hs-note'; el.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:2147483647;background:#141613;color:#f4a93a;font:600 14px/1.4 system-ui,sans-serif;padding:12px 16px;border-radius:10px;border:1px solid #424840;max-width:90vw'; document.body.appendChild(el); } el.textContent = 'HaulScale: ' + msg; };
      if (/(^|\.)uufinds\.com$/.test(location.hostname)) {
        const spu = new URLSearchParams(location.search).get('spuNo') || '';
        if (!spu) { alert('HaulScale: Bitte die UUFinds-Seite über HaulScale öffnen.'); return; }
        const read = () => {
          const txt = document.body.innerText;
          const list = txt.split(/Weight:\s*/).slice(1).map(p => { const m = p.match(/^([\d.,]+)\s*(kg|g)/i); if (!m) { return null; } let w = parseFloat(m[1].replace(',', '.')); if (/kg/i.test(m[2])) { w = w * 1000; } const c = (p.match(/Colou?r:\s*([^\n]*)/i) || [])[1] || ''; const z = (p.match(/Sizes?:\s*([^\n]*)/i) || [])[1] || ''; return { w: Math.round(w), c: c.slice(0, 80), s: z.slice(0, 80) }; }).filter(x => x && x.w > 0).slice(0, 80);
          const avg = (txt.match(/≈\s*([\d.,]+)\s*g/) || [])[1];
          return { spu: spu, avg: avg ? parseFloat(avg) : 0, list: list };
        };
        // Warten, bis die QC-Fotos (mit Gewicht) geladen sind – höchstens ~12 Sekunden.
        let d = read();
        for (let i = 0; i < 24 && !d.list.length && !d.avg; i++) { say('QC-Gewichte werden gelesen …'); await new Promise(r => setTimeout(r, 500)); d = read(); }
        if (!d.list.length && !d.avg) { d.none = 1; say('Keine QC-Gewichte gefunden – weiter …'); } else { say(d.list.length + ' QC-Gewichte gefunden – weiter …'); }
        location.href = APP + '#qc=' + encodeURIComponent(JSON.stringify(d));
        return;
      }
      if (!/(^|\.)oopbuy\.com$/.test(location.hostname)) { if (confirm('HaulScale: Zuerst oopbuy.com öffnen und einloggen. Jetzt öffnen?')) { location.href = 'https://oopbuy.com/'; } return; }
      const readTok = k => { const v = localStorage.getItem(k); if (!v) { return ''; } try { const o = JSON.parse(v); return (o && typeof o == 'object') ? String(o.data || '') : String(o); } catch (e) { return v; } }; const tok = readTok('USER_T_USER') || readTok('USER_TOKEN');
      if (!tok) { alert('HaulScale: Bitte zuerst bei Oopbuy einloggen.'); return; }
      const H = { 'X-Access-Token': tok, 'Oopbuy-Client-Type': /^m\./.test(location.hostname) ? 'H5' : 'WEB', lang: 'en_US', currency: 'CNY' };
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
          if (R && String(R.spuNo || '') == it.spu) { it.uid = String(R.id || ''); it.uq = +R.qcImgQuantity || 0; if (+R.weight > 0) { it.uw = +R.weight; } it.uc = String(R.originCategoryNameEn || '').slice(0, 60); }
        }));
        if (!items.length) { say('Nichts gefunden.'); alert('HaulScale: Weder im Warenkorb noch im Lager Items gefunden.'); return; }
        say('Fertig – HaulScale wird geöffnet …');
        location.href = APP + '#import=' + encodeURIComponent(JSON.stringify({ v: 2, c: R.currency || '', items: items }));
      } catch (e) { alert('HaulScale: Import fehlgeschlagen – ' + e.message); }
    }
  haulscaleBookmarklet(APP).finally(() => { window.__haulscaleRunning = false; });
})();
