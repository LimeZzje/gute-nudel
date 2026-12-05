// HEUTE (today's page: plan, tick, mood) and LISTE (everything not planned for today).
import * as C from './content.js';
import * as D from './data.js';
import { addDays, allTicked, commit, confetti, dayDone, endTime, esc, evening, floatStar, longDate, modal, monday, tags, today, uid, weekDays, workToday, capToday } from './core.js';
import { S, ui } from './state.js';
import { answerDone, earn, pn } from './sync.js';
import { choreDone, choreRhythm, isPick, openParts, partLabel, partsOf } from './chores.js';
import { carToday } from './termine.js';
import { dueBtns, dueCard, dueField, dueSort, dueDays, SOON } from './faellig.js';
import { knAsk, knChoreTrick } from './kniff.js';
import { dogStarsToday } from './hund.js';
import { inWeek, unsorted, viewPiles } from './piles.js';
import { offerLeft, whyFor } from './builder.js';   // 🧺 G36 (also fills A with onemore)   // 📚 G35 (also fills A with pdoor / psort / pairs …)
import { scheinBtn, viewSchein } from './schein.js';
import { bzOn } from './babyzeit.js';   // 🟡 G32 (also fills A with schein / scheinyes / scheinundo)
import { scheinOn } from './core.js';

// ---------- HEUTE ----------
export function viewHeute() {
  const d = today(), heute = S.items.filter(i => i.where === 'heute'), done = workToday();
  const liste = dueSort(S.items.filter(i => i.where === 'liste' && (inWeek(i) || unsorted(i))));   // due soon / overdue on top (suggested, never preselected); 📚 G35: only Diese Woche + not yet sorted
  const capped = done.length >= C.CAP;
  let h = '';
  if (scheinOn(d)) return viewSchein();   // 🟡 G32: the covered page

  h += carToday() + comboCard(true) + giftCards() + dueCard();
  const lastMon = addDays(monday(d), -7);
  if (!S.weeksSeen.includes(lastMon) && S.log.some(e => weekDays(lastMon).includes(e.day)))
    h += `<button class="card btn soft wide" data-a="story" data-w="${lastMon}" style="text-align:left">✨ <b>Dein Wochenrückblick ist da.</b><br><span class="muted">Schau dir an, was du letzte Woche alles geschafft hast.</span></button>`;

  const finished = dayDone(), early = !finished && allTicked();
  if (early) {
    h += `<div class="card early"><b>Alles abgehakt! 🎉</b><span class="muted">Hol dir noch was aus der Liste – oder genieß die Lücke. Ab ${esc(endTime())} ist offiziell Feierabend.</span></div>`;
  }
  { const n = offerLeft(); if (n) h += `<div class="card offer"><span>Noch ${n} bis zu deinen ${C.CAP} Sternen. Magst du noch eine?</span><button class="btn soft" data-a="onemore">Ja, eine noch</button></div>`; }   // 🧺 G36
  if (finished) {
    h += `<div class="celebrate"><div class="big">Tag geschafft!</div>
      <p>${done.length === 1 ? 'Eine Sache' : done.length + ' Sachen'} erledigt. Für heute ist Schluss – der Rest wartet bis morgen.</p>
      <p class="muted">Und jetzt: Füße hoch. Das hast du dir verdient. 😌</p></div>`;
  } else if (capped) {
    h += `<div class="card warn" style="text-align:center">🌙 Genug für heute! Ab jetzt gibt es nur noch Sterne fürs Entspannen.</div>`;
  }

  h += `<section class="pad"><h2>${esc(longDate(d))}</h2>`;
  const due = heute.filter(i => i.chore);
  if (!S.today.planned && heute.length === due.length && done.length === 0) {
    if (due.length) h += `<p class="sub" style="margin-bottom:4px">🔁 Heute fällig – steht schon drauf:</p>` + due.map(i => `<div class="item"><span class="txt"><span>${esc(i.text)}</span>${partTag(i)}${tags(i)}</span><button class="mini-btn" data-a="choreskip" data-id="${i.id}" aria-label="Heute nicht" title="Heute nicht">⏭</button></div>`).join('');
    h += `<p class="sub">${S.name ? 'Hallo ' + esc(S.name) + '! ' : ''}Was kommt heute auf deine Seite? Hol dir, was du angehen magst – den Rest hebt die Liste für dich auf.</p>`;
    if (liste.some(i => i.due && dueDays(i.due) <= SOON)) h += `<p class="sub due-hint">📅 Bald fällig steht ganz oben – nur ein Vorschlag, du entscheidest.</p>`;
    if (liste.length) {
      h += liste.map(i => `<button class="pick ${ui.picks.has(i.id) ? 'on' : ''}" data-a="pickday" data-id="${i.id}"><span class="box">${ui.picks.has(i.id) ? '✓' : ''}</span><span>${esc(i.text)}${i.carried ? '<span class="tag">von gestern</span>' : ''}${tags(i).replace(/<button[^>]*toolbtn[\s\S]*?<\/button>/g, '')}</span></button>`).join('');
    }
    h += `<form class="add" data-f="addplan"><input name="t" placeholder="Etwas Neues für heute…" autocomplete="off" enterkeyhint="done">${dueField()}<button class="btn blue" aria-label="Hinzufügen">+</button></form>`;
    h += `<div class="row" style="margin-top:14px"><button class="btn green" data-a="plandone">${ui.picks.size ? 'Los geht\'s (' + ui.picks.size + ')' : 'Los geht\'s'}</button></div>`;
    h += `<p class="hint">Du kannst später jederzeit noch etwas dazuholen.</p>` + scheinBtn() + `</section>`;
    return h;
  }

  if (heute.length === 0 && done.length === 0) h += `<p class="sub">Nichts geplant. Genieß es – oder hol dir etwas aus der Liste.</p>`;
  h += heute.map((i, n) => `<div class="item${n === 0 ? ' start' : ''}" data-id="${i.id}"><button class="chk" data-a="tick" data-id="${i.id}" aria-label="Erledigt"></button><div class="txt ${i.carried ? 'carried' : ''}">${n === 0 && heute.length > 1 ? '<span class="startmark">▶ Fang hier an</span>' : ''}<span${i.chore ? '' : ` class="ftxt" data-a="flagedit" data-id="${i.id}"`}>${esc(i.text)}</span>${tags(i, true)}${whyFor(i.id) ? `<span class="why">${esc(whyFor(i.id))}</span>` : ''}</div>${i.chore ? '' : dueBtns(i)}${i.chore ? `<button class="mini-btn" data-a="choreskip" data-id="${i.id}" aria-label="Heute nicht" title="Heute nicht">⏭</button>` : `<button class="mini-btn" data-a="later" data-id="${i.id}" aria-label="Zurück auf die Liste" title="Zurück auf die Liste">↩</button>`}</div>${partRows(i)}`).join('');
  if (!finished) {
    h += `<form class="add" data-f="addtoday"><input name="t" placeholder="Noch etwas für heute…" autocomplete="off" enterkeyhint="done">${dueField()}<button class="btn blue" aria-label="Hinzufügen">+</button></form>`;
    h += `<div class="row" style="margin-top:12px">${liste.length ? '<button class="btn soft" data-a="fromlist">Aus der Liste holen</button>' : ''}${heute.length || early ? '<button class="btn soft" data-a="closeday">Für heute Schluss</button>' : ''}</div>`;
    if (D.canPost() && S.items.length) h += bzOn() ? `<p style="text-align:center;margin:10px 0 0"><button class="sc-undo" data-a="delegate">🤝 An ${esc(pn())} abgeben</button></p>` : `<button class="btn soft wide" data-a="delegate" style="margin-top:10px">🤝 An ${esc(pn())} abgeben</button>`;   // 👶 G37: steps back in Baby-Zeit
  }
  if (done.length) {
    h += `<div class="donebox"><div class="muted" style="margin:14px 0 4px;font-weight:800">Heute geschafft (${done.length})</div>` +
      done.slice().reverse().map(e => `<div class="item done"><button class="chk" data-a="undo" data-id="${e.id}" aria-label="Rückgängig">✓</button><div class="txt"><span>${esc(e.text)}</span></div>${againBtn(e, done)}${e.stars ? '<span class="muted">+' + e.stars + '⭐</span>' : ''}</div>`).join('') + '</div>';
  }
  h += `<form class="add" data-f="extra" style="margin-top:16px"><input name="t" placeholder="Sonst noch was geschafft?" autocomplete="off" enterkeyhint="done"><button class="btn green" aria-label="Als erledigt eintragen">✓</button></form>`;
  h += scheinBtn() + '</section>';
  return h;
}

export function giftCards() {
  return S.gifts.filter(g => g.day === today()).map(g => `<div class="card quest active"><div class="lvl">🎁 HEUTE WARTET AUF DICH</div><h3>${esc(g.reward)}</h3><p style="color:#d8cdee">${esc(g.icon + ' ' + g.name)} ist erledigt. Jetzt kommt der schöne Teil – gleich oder heute Abend.</p><button class="btn wide" data-a="giftdone" data-id="${g.id}">Genossen! +${C.COMBO_REWARD_STARS} ⭐</button></div>`).join('');
}

function comboCard(small) {
  const c = S.combo && S.combo.day === today() && C.COMBOS.find(x => x.id === S.combo.id);
  if (!c) return '';
  if (S.combo.phase === 'work') return small ? '' : `<div class="card quest active"><div class="lvl">⚔ AKTIVE DOPPEL-QUEST</div><h3>${c.icon} ${esc(c.title)}</h3><p><b>Teil 1:</b> ${esc(c.work)} <span class="muted" style="color:#d8cdee">– steht auf deiner Seite für heute</span></p><p style="opacity:.75"><b>Teil 2 (heute):</b> ${esc(c.reward)}</p><button class="btn soft wide" data-a="combocancel">Doch nicht heute</button></div>`;
  return `<div class="card quest active"><div class="lvl">🎁 HEUTE WARTET AUF DICH</div><h3>${c.icon} ${esc(c.reward)}</h3><p style="color:#d8cdee">Teil 1 (${esc(c.work)}) ist geschafft. Jetzt kommt der schöne Teil – gleich oder heute Abend.</p><button class="btn wide" data-a="combodone">Genossen! +${C.COMBO_REWARD_STARS} ⭐</button></div>`;
}

export function incomingCard() {
  if (!S.incoming.length) return '';
  return `<div class="card incoming"><h3>🤝 ${esc(pn())} bittet dich um Hilfe</h3>` + S.incoming.map(x => `<div class="inc">
      <div class="inc-t"><b>${esc(x.text)}</b>${x.today ? '<span class="tag hot">bitte heute</span>' : ''}${x.list ? `<br><span class="muted">🛒 ${x.list.length} Sachen: ${esc(x.list.slice(0, 6).join(', '))}${x.list.length > 6 ? ' …' : ''}</span>` : ''}</div>
      ${ui.declining === x.id
        ? `<form class="add" data-f="decline" data-id="${x.id}"><input name="t" placeholder="Warum? z.B. schaff ich nicht wegen Terminen" autocomplete="off" enterkeyhint="send"><button class="btn" aria-label="Absenden">➤</button></form><button class="btn soft wide" data-a="declinecancel" style="margin-top:6px">Doch nicht</button>`
        : `<div class="row"><button class="btn green" data-a="accept" data-id="${x.id}">Übernehmen</button><button class="btn soft" data-a="declinestart" data-id="${x.id}">Geht nicht</button></div>`}
    </div>`).join('') + '</div>';
}

// 🧩 G33: a routine with parts = one row, its open parts below as small tick rows, this round's done ones muted
const partTag = i => { const c = i.chore && S.chores.find(x => x.id === i.chore); const l = c && partLabel(c); return l ? `<span class="tag">🧩 ${esc(l)}</span>` : ''; };
function partRows(i) {
  const c = i.chore && S.chores.find(x => x.id === i.chore), ps = partsOf(c); if (!ps.length) return '';
  return `<div class="parts"><div class="parts-n muted">${esc(partLabel(c))}</div>${ps.map(p => (c.round || []).includes(p.id)
    ? `<div class="part on"><span class="pchk">✓</span><span>${esc(p.name)}</span></div>`
    : `<div class="part"><button class="pchk" data-a="tickpart" data-id="${i.id}" data-p="${p.id}" aria-label="${esc(p.name)} erledigt"></button><span>${esc(p.name)}</span></div>`).join('')}</div>`;
}
// ➕ "mehrmals am Tag" (Kochen, Gassi): the newest entry of today gets a small "+ nochmal" – never an open debt
function againBtn(e, done) {
  const cid = e.chore || e.againOf, c = cid && S.chores.find(x => x.id === cid);
  if (!c || !c.again || (e.partOf && !isPick(c))) return '';
  const last = done.filter(x => (x.chore || x.againOf) === cid).pop();
  return last === e ? `<button class="mini-btn again" data-a="again" data-id="${c.id}">+ nochmal</button>` : '';
}
export function again(cid, el) {
  const c = S.chores.find(x => x.id === cid); if (!c) return;
  const n = capToday() + dogStarsToday(), stars = n < C.CAP ? 1 : 0;
  floatStar(el, stars ? '+1 ⭐' : '✓');
  S.log.push({ id: uid(), text: c.name, kind: 'task', day: today(), ts: Date.now(), stars, againOf: c.id });
  earn(stars); afterWork(n + 1); askMood(S.log[S.log.length - 1]);
}
// tick some open parts (one star each inside the cap); ticking the last open part finishes the routine.
// free = the big routine box ("alles erledigt"): closes the rest without stars, only parts ticked one by one pay (his pick 12-05)
export function tickParts(it, c, ids, el, free) {
  const open0 = openParts(c);
  if (!open0.length && partsOf(c).length) return finishRound(it, c, el);   // every part already ticked: the main box closes the routine
  ids = ids.filter(x => open0.includes(x)); if (!ids.length) return;
  const pick = isPick(c); if (pick) ids = ids.slice(0, 1);   // ☝️ pick-one: one part = the whole routine
  const n0 = capToday() + dogStarsToday(), guess = free ? 0 : ids.filter((_, k) => n0 + k < C.CAP).length;
  const row = el && el.closest(pick || ids.length === open0.length ? '.item' : '.part'); if (row) row.classList.add('done', 'ticking');
  floatStar(el, guess ? '+' + guess + ' ⭐' : '✓');
  setTimeout(() => {
    // recount now: two parts tapped within the 650 ms both saw the other still open, so neither closed the routine (Küche aufräumen 11-28)
    const open = openParts(c); ids = ids.filter(x => open.includes(x)); if (!ids.length) return;
    if (!S.items.includes(it)) return;
    if (pick) ids = ids.slice(0, 1);
    const last = pick || ids.length === open.length, n = capToday() + dogStarsToday();
    const got = ids.map((_, k) => !free && n + k < C.CAP ? 1 : 0), sum = got.reduce((a, b) => a + b, 0);
    const prevRound = (c.round || []).slice(), prevLast = c.last || null, prevMoved = c.moved || null, d = today();
    ids.forEach((pid, k) => {
      const p = partsOf(c).find(x => x.id === pid), fin = last && k === ids.length - 1;
      S.log.push({ id: uid(), text: c.name + ': ' + p.name, kind: 'task', day: d, ts: Date.now() + k, stars: got[k], partOf: c.id, part: pid, ...(free ? { free: 1 } : {}),
        ...(fin ? { chore: c.id, prevLast, prevMoved, prevRound: prevRound.concat(ids.slice(0, -1)) } : {}) });
    });
    earn(sum);
    if (!last) { c.round = prevRound.concat(ids); afterWork(n + (free ? 0 : ids.length)); return; }
    S.items = S.items.filter(i => i !== it);
    choreDone(c, d);
    if (c.reward) S.gifts.push({ id: uid(), cid: c.id, day: d, icon: c.icon, name: c.name, reward: c.reward });
    afterWork(n + (free ? 0 : ids.length), answerDone(it));
    askMood(S.log[S.log.length - 1]);
    choreFlow(c, null);
  }, 650);
}
// all parts ticked but the routine still open (old race, or merged rounds): close it, no extra star for the whole.
// The finish rides on today's last part entry so its undo opens the routine again; none today → a 0-star entry.
function finishRound(it, c, el) {
  const row = el && el.closest('.item'); if (row) row.classList.add('done', 'ticking');
  floatStar(el, '✓');
  setTimeout(() => {
    if (!S.items.includes(it)) return;
    const d = today(), prevRound = (c.round || []).slice(), prevLast = c.last || null, prevMoved = c.moved || null;
    const e = S.log.filter(x => x.day === d && x.partOf === c.id && !x.chore && prevRound.includes(x.part)).pop();
    if (e) Object.assign(e, { chore: c.id, prevLast, prevMoved, prevRound: prevRound.filter(x => x !== e.part) });
    else S.log.push({ id: uid(), text: c.name, kind: 'task', day: d, ts: Date.now(), stars: 0, chore: c.id, prevLast, prevMoved });
    S.items = S.items.filter(i => i !== it);
    choreDone(c, d);
    if (c.reward) S.gifts.push({ id: uid(), cid: c.id, day: d, icon: c.icon, name: c.name, reward: c.reward });
    afterWork(capToday() + dogStarsToday(), answerDone(it));
    choreFlow(c, null);
  }, 650);
}
export function tick(id, el) {
  const it = S.items.find(i => i.id === id); if (!it) return;
  const pc = it.chore && S.chores.find(c => c.id === it.chore);
  if (pc && partsOf(pc).length && !isPick(pc)) return tickParts(it, pc, openParts(pc), el, true);   // 🧩 the main box = "alles erledigt", no stars
  const free = !!(pc && partsOf(pc).length);   // ☝️ a pick-one routine closed by the big box: done, no star, no part claimed
  const row = el && el.closest('.item');
  if (row) row.classList.add('done', 'ticking', 'leaving');
  const n = capToday() + dogStarsToday(), stars = !free && n < C.CAP ? 1 : 0;   // 🐕 a dog session's star counts into the cap
  floatStar(el, stars ? '+1 ⭐' : '✓');
  setTimeout(() => {
    S.items = S.items.filter(i => i !== it);
    const ch = it.chore && S.chores.find(c => c.id === it.chore);
    S.log.push({ id: uid(), text: it.text, kind: 'task', day: today(), ts: Date.now(), stars, ...(it.hh ? { hh: it.hh.k, hhc: it.hh.cid } : {}), ...(it.gm ? { gm: it.id } : {}), ...(it.did ? { did: it.did, from: it.from } : {}), ...(ch ? { chore: ch.id, prevLast: ch.last || null, prevMoved: ch.moved || null } : {}), ...(free ? { free: 1 } : {}) });
    earn(stars);
    if (ch) { choreDone(ch, today()); if (ch.reward) S.gifts.push({ id: uid(), cid: ch.id, day: today(), icon: ch.icon, name: ch.name, reward: ch.reward }); }
    const combo = S.combo && S.combo.iid === it.id && S.combo.phase === 'work' && C.COMBOS.find(c => c.id === S.combo.id);
    if (combo) S.combo.phase = 'reward';
    afterWork(n + (free ? 0 : 1), answerDone(it));
    askMood(S.log[S.log.length - 1]);
    choreFlow(ch, combo);
  }, 650);
}
// after a routine is done: the Kniff question first, then its reward (or a Doppel-Quest's reward)
function choreFlow(ch, combo) {
  const kid = ch && knChoreTrick(ch);   // 💡 the chore carried a Kniff: ask first, then what comes next
  const next = () => {
  if (ch && ch.reward) modal(`<h2>${esc(ch.icon)} Erledigt!</h2><p><b>${esc(ch.name)}</b> ist für ${esc(choreRhythm(ch))} erledigt.</p><p>Heute wartet auf dich:</p><p class="hand" style="font-size:30px;color:var(--accent)">🎁 ${esc(ch.reward)}</p><p class="muted">Ob gleich oder heute Abend – Hauptsache heute. +${C.COMBO_REWARD_STARS} ⭐ wenn du's genossen hast.</p><div class="row"><button class="btn" data-a="close">Freu mich!</button></div>`);
  if (combo) modal(`<h2>Teil 1 geschafft!</h2><p><b>${esc(combo.work)}</b> ist erledigt.</p><p>Heute wartet auf dich:</p><p class="hand" style="font-size:30px;color:var(--accent)">${combo.icon} ${esc(combo.reward)}</p><p class="muted">Ob gleich oder heute Abend – Hauptsache heute. +${C.COMBO_REWARD_STARS} ⭐ wenn du's genossen hast.</p><div class="row"><button class="btn" data-a="close">Freu mich!</button></div>`);
  };
  if (kid) knAsk(kid, next); else next();
}
// "wie war's?": five faces under the screen for a few seconds — one tap, or just ignore it
const MOOD_SECS = 12;
export function askMood(e) {
  if (!e) return;
  document.querySelectorAll('.moodbar').forEach(b => b.remove());
  const b = document.createElement('div'); b.className = 'moodbar';
  b.innerHTML = `<span>Wie war’s?</span>` + C.MOODS.map((m, i) => `<button data-a="mood" data-id="${e.id}" data-v="${i + 1}" aria-label="${C.MOOD_WORDS[i]}">${m}</button>`).join('') +
    `<i class="mtime" style="animation-duration:${MOOD_SECS}s"></i>`;
  document.body.appendChild(b);
  const t = setTimeout(() => b.remove(), MOOD_SECS * 1000);
  b.addEventListener('pointerdown', () => { clearTimeout(t); const i = b.querySelector('.mtime'); if (i) i.remove(); setTimeout(() => b.remove(), 15000); }, { once: true });   // touched: it stays
}
export function afterWork(count, post = false) {
  commit(post);
  if (count === C.CAP && !S.today.capShown) {
    S.today.capShown = true; commit();
    modal(`<h2>Genug für heute!</h2><p>Du hast heute <b>${C.CAP} Sachen</b> geschafft. Das ist richtig viel.</p>
      <p>Du kannst weiter abhaken – Sterne gibt es dafür heute aber keine mehr. Gönn dir eine Pause. 😌</p>
      <div class="row"><button class="btn" data-a="close">Okay</button></div>`);
    return;
  }
  if (allTicked() && ui.tab === 'heute' && ui.htab === 'heute') {
    if (evening()) { if (!S.today.celebrated) { S.today.celebrated = true; commit(); confetti(); } }
    else confetti(30);
  }
}
// the clock passes "Feierabend" while everything is already ticked: now it's really "Tag geschafft"
export function checkEvening() {
  if (!allTicked() || !evening() || S.today.celebrated || S.today.closed || scheinOn()) return;
  S.today.celebrated = true; commit();
  if (document.visibilityState === 'visible' && (ui.tab === 'heute' || ui.tab === 'home')) confetti();
}

// ---------- LISTE ----------
export function viewListe() {
  let h = viewPiles();   // 📚 G35: the three piles
  const sent = S.sent.filter(x => x.status === 'wartet' || x.status === 'ok');
  if (sent.length) {
    const lbl = { wartet: 'wartet auf Antwort', ok: 'übernommen 💛', erledigt: 'erledigt 🎉' };
    h += `<div class="card"><h3>🤝 Abgegeben an ${esc(pn())}</h3><ul class="list-plain">${sent.slice().reverse().map(x => `<li><span>${esc(x.text)}${x.today ? ' <span class="tag hot">heute</span>' : ''}</span><span class="st st-${x.status}">${lbl[x.status]}</span>${x.status !== 'erledigt' ? `<button class="mini-btn" data-a="withdraw" data-id="${x.id}" aria-label="Zurückholen" title="Zurückholen">↩</button>` : ''}</li>`).join('')}</ul><p class="hint">Mit ↩ holst du eine Aufgabe zurück, solange sie noch nicht erledigt ist.</p></div>`;
  }
  return h;
}
