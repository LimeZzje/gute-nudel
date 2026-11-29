// 👶 G49 Baby-Wissen: the library page (both phones). Home tile → shelves (+ 📋 Protokoll on top) → one shelf with
// fold-out cards. Screen state only: ui.sub = 'bib', ui.bibShelf = shelf id or null, ui.bibCard = open card id or null.
// Cards with `tick` (Papierkram, G51) can be ticked off: the tick lives in the same shared store as the
// Babyerstausstattung list (S.babyMine / S.partnerBaby, post.baby; the newest action of either phone wins), no stars.
import { SHELVES, SRC, shelfById } from './babywissen.js';
import * as B from './baby.js';
import { blogCard, blogLine } from './babylog.js';
import { commit, esc } from './core.js';
import { A, S, ui } from './state.js';
import { render } from './app.js';

const LV = { ok: ['🟢', 'Meist normal'], watch: ['🟡', 'Beobachten'], call: ['🔴', 'Sofort anrufen'] };
const written = s => s.cards.length > 0;
export const tickOn = id => { const x = B.state(S.babyMine, S.partnerBaby, id); return !!(x && x[0]); };

export function bibHomeCard() {
  return `<button class="card hcard bw-home" data-a="bib"><span class="hc-txt"><b>👶 Baby-Wissen</b><span class="muted">${blogLine() || 'Zum Nachschlagen: Geburt bis Woche 8'}</span></span><span class="hc-go">›</span></button>`;
}

function shelfList() {
  let h = `<button class="btn soft" data-a="babyback" style="margin:4px 0 12px">← Zurück</button>`;
  h += `<div class="sec-title" style="margin-top:0">👶 Baby-Wissen <small class="muted">Geburt bis Woche 8</small></div>`;
  h += blogCard();
  h += `<div class="sec-title">📚 Regale</div><p class="muted bw-intro">Ihr müsst nichts davon auswendig können. Schaut rein, wenn eine Frage auftaucht.</p>`;
  h += SHELVES.map(s => {
    const ticks = s.cards.filter(c => c.tick), done = ticks.filter(c => tickOn(c.tick)).length;
    const sub = ticks.length ? `${done} von ${ticks.length} erledigt` : s.sub;
    return written(s)
      ? `<button class="card hcard bw-shelf" data-a="bibshelf" data-id="${s.id}"><span class="bw-ic">${s.ic}</span><span class="hc-txt"><b>${esc(s.t)}</b><span class="muted">${esc(sub)}</span></span><span class="hc-go">›</span></button>`
      : `<div class="card hcard bw-shelf soon"><span class="bw-ic">${s.ic}</span><span class="hc-txt"><b>${esc(s.t)}</b><span class="muted">Wird noch geschrieben.</span></span></div>`;
  }).join('');
  return h;
}

function cardHTML(c) {
  const open = ui.bibCard === c.id, lv = LV[c.lv], done = c.tick && tickOn(c.tick);
  let h = `<div class="card bw-card${open ? ' open' : ''}${done ? ' done' : ''}"><button class="bw-head" data-a="bibcard" data-id="${c.id}" aria-expanded="${open}"><span class="bw-ic">${done ? '✅' : c.ic}</span><span class="hc-txt">${lv ? `<span class="bw-lv ${c.lv}">${lv[0]} ${lv[1]}</span>` : ''}<b>${esc(c.t)}</b><span class="muted">${esc(c.sum)}</span></span><span class="bw-chev">${open ? '−' : '+'}</span></button>`;
  if (open) {
    h += `<ul class="bw-pts">${c.pts.map(p => p[0] === '!' ? `<li class="no">${esc(p.slice(1))}</li>` : `<li>${esc(p)}</li>`).join('')}</ul>`;
    if (c.call) h += `<p class="bw-call"><b>📞 Wann anrufen?</b> ${esc(c.call)}</p>`;
    if (c.tick) h += `<button class="btn ${done ? 'soft' : 'green'} wide bw-tick" data-a="bibtick" data-id="${c.tick}">${done ? '↶ Doch noch offen' : '✓ Erledigt'}</button>`;
  }
  return h + `</div>`;
}

function shelfView(s) {
  let h = `<button class="btn soft" data-a="bibback" style="margin:4px 0 12px">← Alle Regale</button>`;
  h += `<div class="sec-title" style="margin-top:0">${s.ic} ${esc(s.t)}</div>`;
  h += `<p class="muted bw-intro">${esc(s.sub)}.</p>`;
  h += s.cards.map(cardHTML).join('');
  h += `<p class="muted bw-src">${esc(SRC)}</p>`;
  return h;
}

export function viewBib() {
  const s = ui.bibShelf && shelfById(ui.bibShelf);
  return s && written(s) ? shelfView(s) : shelfList();
}

A.bib = () => { ui.sub = 'bib'; ui.bibShelf = null; ui.bibCard = null; ui.blogEdit = false; render(); scrollTo(0, 0); };
A.bibshelf = el => { ui.bibShelf = el.dataset.id; ui.bibCard = null; render(); scrollTo(0, 0); };
A.bibback = () => { ui.bibShelf = null; ui.bibCard = null; render(); scrollTo(0, 0); };
A.bibcard = el => { ui.bibCard = ui.bibCard === el.dataset.id ? null : el.dataset.id; render(); };
A.bibtick = el => { const id = el.dataset.id; (S.babyMine = S.babyMine || {})[id] = [tickOn(id) ? 0 : 1, Date.now()]; commit(true); };
