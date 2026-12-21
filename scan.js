// 📷🧐 G52 (his picks 2026-12-21): the Vorrat empties itself.
// 📷 Scan an EMPTY pack (phone camera, or a Bluetooth/USB scanner that types the code into the field) = one pack of that thing
//    is gone. A barcode is linked to a Vorrat thing ONCE (first scan asks, Open Food Facts name as a hint), then it's automatic.
//    Both phones share what they learned (post.bc). "Später" parks the code in ❓ Wer bin ich? (S.bcWait).
// 🧐 Noch da? = a swipe deck over the Vorrat, oldest-past-its-shelf-life first. Shelf life per thing comes from Claude
//    (post/claude.json vorrat.hb {nkey(table name): days}, tools/rezepte.py haltbar), else a guess by where it sits.
//    Right = still there (asked again after another shelf life), left = gone. ↶ undoes the last swipe.
import * as Sh from './shop.js';
import { closeModal, commit, esc, modal, toast, uid, undoToast } from './core.js';
import { A, S, ui } from './state.js';
import { fmtQty, groupQty, nkey, parseQty, tname, useGroup, usePack, vGroup, vorrat, vorratGroups } from './sync.js';
import { PLACES, placeOf } from './kochbuch.js';
import { FORMS } from './recipes.js';
import { render } from './app.js';

const DAY = 864e5;
// ---------- 📷 barcode → thing ----------
export const bcOf = code => { const a = (S.bc || {})[code], b = (S.partnerBc || {})[code]; return a && b ? ((a.u || 0) >= (b.u || 0) ? a : b) : a || b || null; };
const groupFor = name => { const k = Sh.thingKey(name), k2 = Sh.thingKey(tname(name)); return vorratGroups().find(g => Sh.thingKey(g.name) === k || Sh.thingKey(g.name) === k2) || null; };
const isCode = t => /^\d{8}$|^\d{12,14}$/.test(t);

// a scanned code: known → take one pack out (undo in the toast); unknown → ask (or park it)
export async function bcHit(code, fromCam) {
  code = String(code || '').replace(/\D/g, '');
  if (!isCode(code)) { toast('Das ist kein Strichcode – 8 oder 13 Ziffern'); return; }
  const m = bcOf(code);
  if (m) { take(code, m); return; }
  if (fromCam) stopCam();
  modal(`<h2>📷 Neu hier!</h2><p class="muted">Schau kurz nach, was das ist …</p>`, 'bcpick');
  const off = await offLookup(code);
  pickModal({ code, off, ts: Date.now() });
}
function take(code, m) {
  const g = groupFor(m.n);
  if (!g) { toast(`🤷 ${m.n} war gar nicht im Vorrat`); return; }
  const recs = new Set(usePack(g.id, m.p || null)); commit(true);
  const after = vGroup(g.id), left = after ? groupQty(after) : '';
  if (navigator.vibrate) navigator.vibrate(60);
  undoToast(`🧊 ${g.name}: eine Packung weg${after ? (left ? ' · noch ' + left : ' · noch was da') : ' · ist alle!'}`, () => {
    S.vorratUsed = (S.vorratUsed || []).filter(u => !recs.has(u.id)); commit(true); toast('↩ ' + g.name + ' ist wieder im Vorrat');
  });
  if (ui.tab === 'daheim' || document.querySelector('.bcscan')) render();
  const st = document.querySelector('.bc-last'); if (st) st.textContent = '✓ ' + g.name + (after ? '' : ' ist alle');
}
// Open Food Facts: product name + pack size as a hint (only the barcode is sent)
async function offLookup(code) {
  try {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 5000);
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name_de,product_name,generic_name_de,brands,quantity`, { signal: ac.signal });
    clearTimeout(t); if (!r.ok) return null;
    const j = await r.json(), p = j && j.product; if (!p) return null;
    const name = (p.product_name_de || p.product_name || p.generic_name_de || '').trim();
    return name ? { name, brand: String(p.brands || '').split(',')[0].trim(), q: String(p.quantity || '').trim() } : null;
  } catch (e) { return null; }
}
// suggestions: the Vorrat rows whose words show up in the product name (Open Food Facts), best first
function suggest(off) {
  const G = vorratGroups(); if (!off) return [];
  const t = off.name.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss'), tn = Sh.thingKey(tname(off.name));
  const score = g => { if (Sh.thingKey(g.name) === tn) return 100; const ws = Sh.thingKey(g.name).split(' ').filter(w => w.length > 2); return ws.filter(w => t.includes(w)).length * 10 / Math.max(1, ws.length); };
  return G.map(g => [g, score(g)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]);
}
let picking = null;   // {code, off, ts, wid?}
function pickModal(w) {
  picking = w;
  const sg = suggest(w.off), q = w.off && parseQty(w.off.q);
  modal(`<h2>📷 Was ist das?</h2>
    ${w.off ? `<p style="margin:4px 0"><b>${esc(w.off.name)}</b>${w.off.brand ? ` <span class="muted">· ${esc(w.off.brand)}</span>` : ''}${w.off.q ? ` <span class="muted">· ${esc(w.off.q)}</span>` : ''}</p>` : `<p class="muted" style="margin:4px 0">Kenn ich nicht (Code ${esc(w.code)}).</p>`}
    <p class="muted" style="margin-top:2px">Einmal sagen, welche Sache im Vorrat das ist – ab dann geht's von allein.</p>
    ${sg.length ? `<div class="bc-sg">${sg.map(g => `<button class="pick" data-a="bcpick" data-n="${esc(g.name)}"><span style="flex:1">${esc(g.name)}</span>${groupQty(g) ? `<b class="qty">${esc(groupQty(g))}</b>` : ''}</button>`).join('')}</div>` : ''}
    <form class="add" data-f="bcname"><input name="t" placeholder="${sg.length ? 'Was anderes? Name …' : 'Name, z.B. Milch'}" autocomplete="off" enterkeyhint="done" list="bc-names"><button class="btn blue" aria-label="Merken">✓</button></form>
    <datalist id="bc-names">${vorratGroups().map(g => `<option value="${esc(g.name)}">`).join('')}</datalist>
    ${q ? `<p class="hint">Eine Packung = ${esc(fmtQty(q))}: so viel geht pro Piep raus.</p>` : ''}
    <div class="row">${w.wid ? '' : '<button class="btn soft" data-a="bclater">Später</button>'}<button class="btn soft" data-a="bcclose">Abbrechen</button></div>`, 'bcpick');
}
function learn(name) {
  const w = picking; if (!w) return; picking = null;
  name = String(name || '').trim().slice(0, 60); if (!name) return;
  const g = groupFor(name), n = g ? g.name : tname(name), p = w.off && parseQty(w.off.q);
  (S.bc = S.bc || {})[w.code] = { n, ...(p ? { p: { n: p.n, unit: p.unit } } : {}), ...(w.off ? { o: w.off.name.slice(0, 80) } : {}), u: Date.now() };
  if (w.wid) S.bcWait = (S.bcWait || []).filter(x => x.id !== w.wid);
  closeModal(); take(w.code, S.bc[w.code]);
  if (!g) commit(true);
}
Object.assign(FORMS, {
  bcname(t) { learn(t); },
  bcin(t) { bcHit(t, false); },   // the code field: typed by hand or by a Bluetooth/USB scanner (it types + Enter)
});

// ---------- 📷 the scanner ----------
let stream = null, loop = 0;
function stopCam() { clearInterval(loop); loop = 0; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; }
async function detector() {
  const F = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
  try { if ('BarcodeDetector' in window) { const ok = await window.BarcodeDetector.getSupportedFormats(); if (ok.includes('ean_13')) return new window.BarcodeDetector({ formats: F }); } } catch (e) {}
  const m = await import('./vendor/barcode.js');   // iPhone: no BarcodeDetector → zxing (WebAssembly, served from here)
  m.setZXingModuleOverrides({ locateFile: (p, pre) => p.endsWith('.wasm') ? new URL('./vendor/zxing_reader.wasm', import.meta.url).href : pre + p });
  return new m.BarcodeDetector({ formats: F });
}
function scanModal() {
  const touch = matchMedia('(pointer: coarse)').matches;
  modal(`<h2>📷 Packung leer?</h2><p class="muted" style="margin-top:2px">Strichcode in die Kamera halten – piep, weg aus dem Vorrat.</p>
    <div class="bc-cam"><video playsinline muted></video><i class="bc-frame" aria-hidden="true"></i><span class="bc-st muted">Kamera startet …</span></div>
    <p class="bc-last" aria-live="polite"></p>
    <form class="add" data-f="bcin"><input name="t" inputmode="numeric" placeholder="Code eintippen (oder Scanner)" autocomplete="off" enterkeyhint="done"${touch ? '' : ' autofocus'}><button class="btn blue" aria-label="Los">✓</button></form>
    <div class="row"><button class="btn soft" data-a="bcclose">Fertig</button></div>`, 'bcscan');
  if (!touch) { const i = document.querySelector('.bcscan input'); if (i) i.focus(); }
  startCam();
}
async function startCam() {
  const v = document.querySelector('.bc-cam video'), st = document.querySelector('.bc-st'); if (!v) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { st.textContent = 'Keine Kamera – Code unten eintippen.'; return; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
    if (!v.isConnected) { stopCam(); return; }
    v.srcObject = stream; await v.play(); st.textContent = '';
  } catch (e) { st.textContent = 'Kamera geht nicht (erlaubt?) – Code unten eintippen.'; return; }
  let det; try { det = await detector(); } catch (e) { st.textContent = 'Scanner lädt nicht – Code unten eintippen.'; return; }
  let last = '', same = 0, busy = false, cool = {};
  loop = setInterval(async () => {
    if (!v.isConnected) { stopCam(); return; }
    if (busy || v.readyState < 2) return; busy = true;
    try {
      const r = await det.detect(v), c = r && r[0] && String(r[0].rawValue || '');
      if (c && isCode(c)) {
        same = c === last ? same + 1 : 1; last = c;
        if (same >= 2 && !(cool[c] > Date.now())) { cool[c] = Date.now() + 3000; same = 0; bcHit(c, true); }   // the same code twice in a row = sure; 3 s pause per code
      }
    } catch (e) {} busy = false;
  }, 220);
}

// ---------- 🧐 Noch da? ----------
const GUESS = { obst: 10, kuehl: 14, tk: 180, schrank: 365 };
const HB = { 1: '1 Tag', 7: '1 Woche', 14: '2 Wochen', 30: '1 Monat', 60: '2 Monate', 90: '3 Monate', 180: 'ein halbes Jahr', 365: '1 Jahr' };
export const hbOf = x => { const hb = (S.claudeVorrat || {}).hb || {}; return hb[nkey(x.name)] || hb[nkey(tname(x.name))] || null; };
const hbText = d => HB[d] || (d < 14 ? d + ' Tage' : d < 60 ? Math.round(d / 7) + ' Wochen' : d < 365 ? Math.round(d / 30) + ' Monate' : Math.round(d / 365) + ' Jahre');
const okAt = id => Math.max((S.vOk || {})[id] || 0, (S.partnerVOk || {})[id] || 0);
// every Vorrat item with how far past its shelf life it is (1 = just now); staples without an amount count too
export function vdeckItems() {
  const now = Date.now();
  return vorrat().map(x => {
    const d = hbOf(x) || GUESS[placeOf(x)] || 60, since = Math.max(x.ts || 0, okAt(x.id));
    return { x, d, guess: !hbOf(x), r: (now - since) / (d * DAY), since };
  }).sort((a, b) => b.r - a.r);
}
function viewVDeck() {
  const all = vdeckItems(), due = all.filter(e => e.r >= 1), list = ui.vdeck === 'alle' ? all : due;
  const done = ui.vdDone || new Set(), L = list.filter(e => !done.has(e.x.id));
  const head = `<div class="row" style="justify-content:space-between;margin:0 0 8px"><button class="btn soft" data-a="vdeck">‹ Zurück</button>${ui.vdLast ? '<button class="mini-btn dd-undo" data-a="vdundo" aria-label="Rückgängig">↶</button>' : ''}</div>`;
  if (!L.length) return head + `<div class="card" style="text-align:center"><p style="font-size:44px;margin:6px 0">✨</p><p><b>${ui.vdeck === 'alle' ? 'Alles durchgeschaut!' : 'Nichts Überfälliges mehr.'}</b></p>
    ${ui.vdeck !== 'alle' && all.length ? `<p class="muted">Der Rest ist noch frisch genug. Trotzdem durchgehen?</p><button class="btn soft" data-a="vdall">Alle anderen auch (${all.filter(e => !done.has(e.x.id)).length})</button>` : ''}</div>`;
  const e = L[0], x = e.x, pl = PLACES.find(p => p[0] === placeOf(x)) || PLACES[3], back = Math.min(2, L.length - 1);
  const age = Math.max(0, Math.round((Date.now() - (x.ts || 0)) / DAY)), q = x.left ? fmtQty(x.left) : x.q || '';
  return head + `<section class="card ddeck vdeck"><div class="dd-h"><b>🧐 Noch da?</b><span class="muted">noch ${L.length}</span></div>
    <div class="dd-stack">${back ? '<i class="dd-back b1"></i>' : ''}${back > 1 ? '<i class="dd-back b2"></i>' : ''}
      <div class="dd-card vd-card" data-id="${esc(x.id)}">
        <span class="dd-yes" aria-hidden="true">Noch da</span><span class="dd-no" aria-hidden="true">Weg</span>
        <span class="dd-ic">${pl[1]}</span><b class="dd-t">${esc(x.name)}</b>${q ? `<span class="dd-m">${esc(q)}</span>` : ''}
        <span class="dd-n">${x.ts ? (age < 1 ? 'seit heute' : age === 1 ? 'seit gestern' : 'seit ' + age + ' Tagen') + ' im Vorrat' : 'schon lange im Vorrat'} · ${pl[2]}</span>
        <span class="dd-n muted">hält ${e.guess ? 'etwa' : 'ca.'} ${hbText(e.d)}${e.r >= 2 ? ' · <b class="vd-old">längst drüber</b>' : e.r >= 1 ? ' · <b class="vd-old">drüber</b>' : ''}</span>
      </div></div>
    <div class="dd-btns"><button class="dd-b no" data-a="vdswipe" data-v="no" data-id="${esc(x.id)}" aria-label="Weg">✕</button><button class="dd-b yes vd-yes" data-a="vdswipe" data-v="yes" data-id="${esc(x.id)}" aria-label="Noch da">✓</button></div>
    <p class="hint" style="text-align:center">← Weg · Noch da →</p></section>`;
}
export function wireVDeck() {
  let c = null, x0 = 0, dx = 0;
  document.addEventListener('pointerdown', e => {
    const k = e.target.closest('.vd-card'); if (!k || e.button) return;
    c = k; x0 = e.clientX; dx = 0; try { c.setPointerCapture(e.pointerId); } catch (er) {} c.style.transition = 'none';
  });
  document.addEventListener('pointermove', e => {
    if (!c) return;
    dx = e.clientX - x0; c.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 18 + 'deg)';
    c.classList.toggle('yes', dx > 60); c.classList.toggle('no', dx < -60);
  });
  const up = () => {
    if (!c) return;
    const k = c, id = k.dataset.id; c = null; k.style.transition = '';
    if (Math.abs(dx) > 110) { k.style.transform = 'translateX(' + (dx > 0 ? 600 : -600) + 'px) rotate(' + (dx > 0 ? 30 : -30) + 'deg)'; const v = dx > 0 ? 'yes' : 'no'; setTimeout(() => A.vdswipe({ dataset: { id, v } }), 200); }
    else { k.style.transform = ''; k.classList.remove('yes', 'no'); }
  };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
}

// ---------- Daheim: the buttons + the deck view ----------
export const scanBtns = () => { const n = vdeckItems().filter(e => e.r >= 1).length;
  return `<div class="row bc-row"><button class="btn soft" data-a="bcscan">📷 Packung leer</button><button class="btn soft" data-a="vdeck">🧐 Noch da?${n ? ` <span class="vd-n">${n}</span>` : ''}</button></div>`
  + ((S.bcWait || []).length ? `<button class="btn soft wide" data-a="bcwho">❓ Wer bin ich? <span class="muted">${S.bcWait.length} ${S.bcWait.length === 1 ? 'Code' : 'Codes'} ohne Namen</span></button>` : ''); };
export const vdeckView = () => ui.vdeck ? viewVDeck() : null;

Object.assign(A, {
  bcscan() { scanModal(); },
  bcclose() { stopCam(); picking = null; closeModal(); render(); },
  bcpick(el) { learn(el.dataset.n); },
  bclater() {
    const w = picking; picking = null; if (!w) return;
    if (!(S.bcWait || []).some(x => x.code === w.code)) (S.bcWait = S.bcWait || []).push({ id: uid(), code: w.code, ts: w.ts, ...(w.off ? { off: w.off } : {}) });
    commit(); closeModal(); toast('❓ Kommt in „Wer bin ich?“ – später zuordnen'); render();
  },
  async bcwho() {   // the parked codes one by one (a screenless fridge scanner can only park them)
    const w = (S.bcWait || [])[0]; if (!w) return;
    if (bcOf(w.code)) { S.bcWait = S.bcWait.filter(x => x.id !== w.id); take(w.code, bcOf(w.code)); commit(); return; }
    let off = w.off; if (!off) { modal(`<h2>❓ Wer bin ich?</h2><p class="muted">Schau kurz nach …</p>`, 'bcpick'); off = await offLookup(w.code); }
    pickModal({ code: w.code, off, ts: w.ts, wid: w.id });
  },
  vdeck() { ui.vdeck = ui.vdeck ? null : 'due'; ui.vdDone = new Set(); ui.vdLast = null; render(); scrollTo(0, 0); },
  vdall() { ui.vdeck = 'alle'; render(); },
  vdswipe(el) {
    const id = el.dataset.id, x = vorrat().find(y => y.id === id); (ui.vdDone = ui.vdDone || new Set()).add(id);
    if (!x) { render(); return; }
    if (el.dataset.v === 'yes') { const was = (S.vOk || {})[id]; (S.vOk = S.vOk || {})[id] = Date.now(); ui.vdLast = { id, ok: true, was }; }
    else { const n0 = (S.vorratUsed || []).length; (S.vorratUsed = S.vorratUsed || []).push({ id: uid(), item: id, ts: Date.now() }); ui.vdLast = { id, recs: new Set(S.vorratUsed.slice(n0).map(u => u.id)), name: x.name }; }
    commit(true); render();
  },
  vdundo() {
    const l = ui.vdLast; if (!l) return; ui.vdLast = null; ui.vdDone.delete(l.id);
    if (l.ok) { if (l.was) S.vOk[l.id] = l.was; else delete S.vOk[l.id]; }
    else S.vorratUsed = (S.vorratUsed || []).filter(u => !l.recs.has(u.id));
    commit(true); render();
  },
});
