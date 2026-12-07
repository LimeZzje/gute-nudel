// 🔁 Jeden Tag (his ask 2026-12-07): every-day routines (Kochen, Gassi …) are no Heute lines and no Sprint-Planung
// entries any more. Home shows one tap button each; every tap = +1 ⭐ (inside the 10-star cap), "2× heute" = MY taps
// today (never the partner's). Buttons: my own daily routines + the partner's daily household ones and Gassi (post.rt),
// one per name. Log: {kind: 'task', tap: <name key>, tapc: <routine id>, stars}; − takes my last tap of today back.
import * as C from './content.js';
import { capToday, commit, esc, floatStar, today, uid } from './core.js';
import { A, S } from './state.js';
import { earn } from './sync.js';
import { isDaily } from './chores.js';
import { dogStarsToday } from './hund.js';
import { afterWork } from './heute.js';

const key = t => String(t || '').toLowerCase().replace(/[^a-zäöüß]/g, '');
export function tapList() {
  const out = [], seen = new Set();
  const add = (id, icon, name) => { const k = key(name); if (!k || seen.has(k)) return; seen.add(k); out.push({ id, icon: icon || '🔁', name, k }); };
  for (const c of S.chores || []) if (isDaily(c)) add(c.id, c.icon, c.name);
  const prt = S.partnerRt || {}, rows = Object.keys(prt).filter(d => /^\d{4}-/.test(d)).flatMap(d => prt[d] || []);
  for (const r of rows) if (r && typeof r === 'object' && r.daily && (r.hh || r.walk)) {
    const m = String(r.t || '').match(/^(\S+)\s+(.*)$/); if (m) add(r.id, m[1], m[2]);
  }
  return out;
}
const mine = k => S.log.filter(e => e.day === today() && e.tap === k);
export function tapCard() {
  const L = tapList(); if (!L.length) return '';
  return `<section class="card taps"><h3>🔁 Jeden Tag</h3><div class="tp-row">${L.map(x => { const n = mine(x.k).length;
    return `<div class="tp"><button class="tp-b${n ? ' on' : ''}" data-a="tap" data-k="${esc(x.k)}"><span class="tp-ic">${esc(x.icon)}</span><span class="tp-t">${esc(x.name)}</span><small>${n ? n + '× heute' : 'tippen = +1 ⭐'}</small></button>${n ? `<button class="tp-x" data-a="tapundo" data-k="${esc(x.k)}" aria-label="Einmal zurück">−</button>` : ''}</div>`; }).join('')}</div></section>`;
}
A.tap = el => {
  const x = tapList().find(t => t.k === el.dataset.k); if (!x) return;
  const n = capToday() + dogStarsToday(), stars = n < C.CAP ? 1 : 0;
  floatStar(el, stars ? '+1 ⭐' : '✓');
  S.log.push({ id: uid(), text: x.name, kind: 'task', day: today(), ts: Date.now(), stars, tap: x.k, tapc: x.id });
  earn(stars); afterWork(n + 1);
};
A.tapundo = el => {
  const e = mine(el.dataset.k).pop(); if (!e) return;
  S.log = S.log.filter(y => y !== e); earn(-(e.stars || 0)); commit();
};
