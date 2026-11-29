// 📋 G50 Baby-Protokoll: one tap per feed / wet diaper / full diaper, shared by both phones. Team numbers only:
// the app never shows who tapped. Own entries live in S.blog [{id, k, ts, day}] (joined across my devices in merge.js),
// the partner's arrive in post.blog (the last 14 days, as [id, k, ts, day]) and are kept in S.partnerBlog.
// Undo = the entry is removed (the partner's copy goes with the next post). Entries older than 60 days are dropped.
import { commit, esc, parse, today, uid, undoToast } from './core.js';
import { A, S, ui } from './state.js';
import { render } from './app.js';

export const KINDS = [['f', '🍼', 'Gefüttert'], ['w', '💧', 'Nasse Windel'], ['v', '💩', 'Volle Windel']];
const DAY = 864e5, SEND = 14 * DAY, KEEP = 60 * DAY;
const mine = () => S.blog || [];
const theirs = () => S.partnerBlog || [];
export const blogAll = () => mine().concat(theirs());
export function blogDay(d) {
  const n = { f: 0, w: 0, v: 0 };
  blogAll().forEach(e => { if (e.day === d && n[e.k] != null) n[e.k]++; });
  return n;
}
export const blogPost = () => mine().filter(e => Date.now() - e.ts < SEND).map(e => [e.id, e.k, e.ts, e.day]);
export function blogReceive(list) {
  if (!Array.isArray(list)) return false;
  const now = Date.now(), got = list.map(([id, k, ts, day]) => ({ id, k, ts, day })), ids = new Set(got.map(e => e.id));
  // inside the partner's 14-day window their post is the truth (that is how an undo arrives); older entries stay
  const next = theirs().filter(e => now - e.ts >= SEND && now - e.ts < KEEP && !ids.has(e.id)).concat(got);
  if (JSON.stringify(next) === JSON.stringify(theirs())) return false;
  S.partnerBlog = next;
  return true;
}

const hm = ts => { const d = new Date(ts); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
function ago(ts) {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (m < 1) return 'gerade eben';
  if (m < 60) return 'vor ' + m + ' Min.';
  const h = Math.floor(m / 60), r = m % 60;
  return 'vor ' + h + ' Std.' + (r ? ' ' + r + ' Min.' : '');
}
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const dayLabel = (k, t) => { if (k === t) return 'Heute'; const d = parse(k); return WD[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'; };
const dayBack = (k, n) => { const d = parse(k); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

// one line for the Home tile, '' while nothing was logged today
export function blogLine() {
  const n = blogDay(today());
  return n.f + n.w + n.v ? `Heute: 🍼 ${n.f} · 💧 ${n.w} · 💩 ${n.v}` : '';
}

export function blogCard() {
  const t = today(), n = blogDay(t), all = blogAll();
  const lastFed = all.filter(e => e.k === 'f').sort((a, b) => b.ts - a.ts)[0];
  let h = `<div class="sec-title bl-title">📋 Protokoll <small class="muted">heute, ihr beide zusammen</small></div><div class="card bl-card">`;
  h += `<div class="bl-btns">${KINDS.map(([k, ic, name]) => `<button class="bl-btn" data-a="blogtap" data-k="${k}"><span class="bl-ic">${ic}</span><span class="bl-n" data-k="${k}">${n[k]}</span><span class="bl-name">${esc(name)}</span></button>`).join('')}</div>`;
  h += lastFed && Date.now() - lastFed.ts < 2 * DAY
    ? `<p class="bl-last">Zuletzt gefüttert: <b>${hm(lastFed.ts)} Uhr</b> <span class="muted">(${ago(lastFed.ts)})</span></p>`
    : `<p class="muted bl-hint">Ein Tipp pro Mahlzeit oder Windel. Beide Handys zählen zusammen, die Hebamme fragt in den ersten Wochen danach.</p>`;
  // the last 7 days, only once there is something to show
  const days = Array.from({ length: 7 }, (_, i) => dayBack(t, i)).map(d => [d, blogDay(d)]).filter(([d, x], i) => i === 0 || x.f + x.w + x.v);
  if (days.length > 1) {
    h += `<table class="bl-week"><tr><th></th>${KINDS.map(k => `<th>${k[1]}</th>`).join('')}</tr>${days.map(([d, x]) => `<tr><td>${dayLabel(d, t)}</td><td>${x.f}</td><td>${x.w}</td><td>${x.v}</td></tr>`).join('')}</table>`;
    h += `<p class="muted bl-hint">Zur Orientierung: ab etwa Tag 5 sind sechs oder mehr nasse Windeln am Tag ein gutes Zeichen.</p>`;
  }
  const own = mine().filter(e => e.day === t).sort((a, b) => b.ts - a.ts);
  if (own.length) {
    h += `<button class="lnk bl-edit" data-a="blogedit">${ui.blogEdit ? 'Fertig' : 'Falsch getippt? Eintrag löschen'}</button>`;
    if (ui.blogEdit) h += `<div class="bl-own">${own.map(e => { const k = KINDS.find(x => x[0] === e.k) || KINDS[0]; return `<div class="bl-row"><span>${k[1]} ${esc(k[2])} · ${hm(e.ts)} Uhr</span><button class="btn soft" data-a="blogdel" data-id="${e.id}" aria-label="Eintrag löschen">✕</button></div>`; }).join('')}<p class="muted bl-hint">Hier stehen nur die Einträge von diesem Handy.</p></div>`;
  }
  return h + `</div>`;
}

A.blogtap = el => {
  const k = el.dataset.k, kind = KINDS.find(x => x[0] === k); if (!kind) return;
  const now = Date.now(), e = { id: uid(), k, ts: now, day: today() };
  S.blog = mine().filter(x => now - x.ts < KEEP).concat(e);
  commit(true);
  undoToast(kind[1] + ' ' + kind[2] + ' · ' + hm(now) + ' Uhr', () => { S.blog = mine().filter(x => x.id !== e.id); commit(true); });
};
A.blogedit = () => { ui.blogEdit = !ui.blogEdit; render(); };
A.blogdel = el => { S.blog = mine().filter(x => x.id !== el.dataset.id); if (!mine().some(x => x.day === today())) ui.blogEdit = false; commit(true); };
