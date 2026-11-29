// 🐕 HUNDESCHULE (2026-11-27, card G29): loose-leash training, on Stefan's devices only (D.me() !== 'stand').
// Each day the app picks ONE 5-minute exercise and says why; after a walk a 2-tap log (leash 1–5, how often he dragged).
// Julia's phone only gets the walk-rules card (a quiet link at the bottom of Home). The dog is never named in the app.
// Save: S.dogWalks [{id, day, ts, l (1–5), d (drag bucket), p (place rung 1–5, v2)}] (joined by id across his devices, never posted).
// Stars: a log entry 'dog-<day>' (kind 'dog', ex | tr, stars 0|1) once per day, inside the normal daily cap (C.CAP).
// v2 (2026-11-29, card G48, his picks): 🎓 tricks as the indoor alternative (useful 7 first, fun 5 unlock when all useful
// ones work on the word), 4 steps each, two "sitzt" in a row = next step (replayed from the log, so his devices agree);
// 🗺️ places ladder up to a small hike: rung done = 3 walks there with leash ≥ 4; the hike also needs the skill gate.
import * as C from './content.js';
import * as D from './data.js';
import { closeModal, commit, dayLog, esc, floatStar, modal, parse, today, undoToast, workToday } from './core.js';
import { A, S, ui } from './state.js';
import { earn, pn } from './sync.js';
import { render } from './app.js';

export const dogHere = () => D.me() !== 'stand';

// the walk rules: the same on both phones, so pulling never pays with either of us
export const RULES = [
  ['Leine straff = wir bleiben stehen.', 'Wie ein Baum. Erst wenn die Leine wieder locker hängt, geht es weiter.'],
  ['Schnüffeln ist die Belohnung.', 'Will er zu einer Stelle: kurz warten, bis die Leine locker ist, dann „Geh schnüffeln!“ – und gemeinsam hin.'],
  ['Kein Hallo an der Leine.', 'Andere Hunde: Abstand halten, ruhig vorbeigehen. Schaut er hin und bleibt ansprechbar, gibt es ein Leckerli.'],
  ['Eilig? Dann kein Training.', 'Wenn es nur schnell raus muss: kurze Leine, zügig hin und zurück – aber nie mitziehen lassen.'],
];

// st = stage: 1 = Grundlagen (leash mostly tight), 2 = lockerer (sniffing as the prize), 3 = mit Ablenkung
export const EX = [
  { id: 'blick', st: 1, ic: '👀', t: 'Blick = Leckerli', where: 'drinnen',
    how: ['Leckerlis in die Tasche, er an der Leine im Flur oder Wohnzimmer.', 'Warte still. Sobald er dich anschaut: „Yes!“ und ein Leckerli an deinem Bein.', 'Ein paar Schritte gehen, wieder warten. 5 Minuten, dann Pause.'],
    why: 'Wer draußen zu dir schauen soll, muss erst drinnen lernen, dass sich das lohnt.' },
  { id: 'naht', st: 1, ic: '🦵', t: 'Die Hosennaht', where: 'Flur oder Hof',
    how: ['Leckerli immer genau an deiner Hosennaht geben, nie vor dir.', 'Gehen, und jedes Mal, wenn die Leine locker ist und er neben dir ist: Leckerli an der Naht.', 'Am Anfang sehr oft belohnen – lieber zu viel als zu wenig.'],
    why: 'So lernt er, wo der beste Platz ist: neben dir, nicht vor dir.' },
  { id: 'baum', st: 1, ic: '🌳', t: 'Der Baum', where: 'ruhige Straße',
    how: ['Sobald die Leine straff wird: sofort stehen bleiben, nichts sagen, nicht ziehen.', 'Warte, bis die Leine locker wird (er dreht sich um oder kommt einen Schritt zurück).', 'Dann „Weiter!“ und los. Am Anfang kommt ihr kaum voran – das ist richtig so.'],
    why: 'Ziehen hat ihn bisher ans Ziel gebracht. Ab jetzt hält Ziehen alles an.' },
  { id: 'tuer', st: 1, ic: '🚪', t: 'Ruhig zur Tür raus', where: 'Haustür',
    how: ['Leine dran, Hand an die Klinke.', 'Springt oder zieht er: Hand weg, warten. Ist er ruhig: Tür ein Stück auf.', 'Raus geht es erst, wenn er ruhig steht oder sitzt. Mehrmals üben, auch ohne danach rauszugehen.'],
    why: 'Wer schon an der Tür explodiert, zieht auch auf der Straße. Ruhe beginnt drinnen.' },
  { id: 'kehrt', st: 2, ic: '↩️', t: 'Kehrtwende', where: 'Gehweg',
    how: ['Läuft er vor und die Leine wird straff: fröhlich „Hier lang!“ und umdrehen.', 'Er muss dir folgen. Holt er auf und ist neben dir: Leckerli an der Naht.', 'Ein paar Mal pro Runde, immer gut gelaunt, nie mit Ruck.'],
    why: 'Er lernt: Du entscheidest die Richtung, und neben dir lohnt es sich.' },
  { id: 'schnupper', st: 2, ic: '👃', t: 'Schnüffeln verdienen', where: 'Runde mit Lieblingsstellen',
    how: ['Er will zu einer Stelle? Stehen bleiben, bis die Leine locker ist.', '2 Sekunden locker: „Geh schnüffeln!“ – und gemeinsam hin. Das ist sein Leckerli.', 'Nach dem Schnüffeln mit „Weiter!“ zurück auf den Weg.'],
    why: 'Das, was er am meisten will, wird zur Belohnung für lockere Leine.' },
  { id: 'markier', st: 2, ic: '🌿', t: 'Markieren auf Zeichen', where: 'Runde mit vielen Ecken',
    how: ['Du suchst die Stellen aus: „Geh schnüffeln!“ heißt, hier darf er.', 'An anderen Ecken zügig weitergehen, Leckerli an der Naht, solange er mitkommt.', 'Nicht jede Laterne gehört ihm – aber er bekommt jede Runde ein paar.'],
    why: 'So bestimmst du das Tempo, und er bekommt trotzdem seine Stellen.' },
  { id: 'futterspur', st: 2, ic: '🍪', t: 'Leckerli-Spur', where: 'Gehweg',
    how: ['Beim Gehen ab und zu ein Leckerli neben deinem Fuß fallen lassen.', 'Er lernt, unten neben dir zu suchen, statt nach vorn zu stürmen.', 'Gut für Stellen, an denen es spannend riecht.'],
    why: 'Nase unten bei dir statt vorne an der Leine – das holt ihn runter.' },
  { id: 'ablenk', st: 3, ic: '🐿️', t: 'Vorbei an der Lieblingsecke', where: 'bekannte Reizstelle',
    how: ['Geh an einer Stelle vorbei, an die er sonst unbedingt hin will – mit Abstand.', 'Leine locker: viele Leckerlis an der Naht. Wird sie straff: Kehrtwende, mehr Abstand.', 'Am Ende darf er zur Belohnung hin: „Geh schnüffeln!“.'],
    why: 'Lockere Leine klappt schon oft. Jetzt kommt die echte Ablenkung dazu.' },
  { id: 'neu', st: 3, ic: '🗺️', t: 'Neue Strecke', where: 'Weg, den er nicht kennt',
    how: ['Eine kurze neue Strecke – neue Gerüche sind für ihn die größte Versuchung.', 'Dieselben Regeln: straff = stehen, locker = weiter, Schnüffeln auf Zeichen.', 'Lieber kurz und gut als lang und ziehig.'],
    why: 'Was zuhause klappt, muss auch an neuen Orten klappen – darum geht es ja: ihn mitnehmen.' },
];
export const exById = id => EX.find(x => x.id === id);
export const LEASH = [[1, '🚜', 'Nur gezogen'], [2, '😬', 'Viel gezogen'], [3, '🙂', 'Mal so, mal so'], [4, '😊', 'Meist locker'], [5, '🪶', 'Ganz locker']];
export const DRAGS = [[0, 'gar nicht'], [2, '1–2×'], [4, '3–5×'], [8, '6–10×'], [12, 'öfter']];

// 🎓 tricks (v2): fun = unlocks once every useful trick works on the word (step ③); steps[i] = how to practise step i+1
export const STEPS = ['mit Leckerli locken', 'nur Handzeichen', 'nur das Wort', 'draußen & mit Ablenkung'];
export const TRICKS = [
  { id: 'touch', ic: '👆', t: 'Touch', why: 'Seine Nase an deiner Hand – damit holst du ihn draußen von jeder Ecke und jedem Hund weg.',
    steps: ['Flache Hand 5 cm vor seine Nase halten, ein Leckerli zwischen den Fingern. Stupst er die Hand an: „Yes!“ und ein Leckerli aus der anderen Hand.',
      'Ohne Leckerli in der Hand: nur die flache Hand hinhalten, mal links, mal rechts, etwas weiter weg. Stupst er: „Yes!“ und Leckerli.',
      'Jetzt das Wort: erst „Touch!“, dann die Hand zeigen. Nach ein paar Runden kommt er schon beim Wort.',
      'Draußen an der Leine: „Touch!“, wenn er gerade woanders hinwill. Erst an ruhigen Stellen, dann mit Ablenkung.'] },
  { id: 'schau', ic: '👀', t: 'Schau', why: 'Blickkontakt auf Zuruf – dein Werkzeug für jeden Hund, der euch entgegenkommt.',
    steps: ['Leckerli in der Hand, die Hand langsam zu deinem Gesicht führen. Schaut er dir in die Augen: „Yes!“ und Leckerli.',
      'Nur noch der Finger zur Nase, ohne Leckerli darin. Blick zu dir: „Yes!“ und ein Leckerli aus der Tasche.',
      '„Schau!“ sagen, ohne Handbewegung. Den Blick langsam länger halten: 1, 2, 3 Sekunden.',
      'Draußen: „Schau!“, sobald ein anderer Hund auftaucht – mit viel Abstand. Schaut er dich an: drei Leckerlis auf einmal.'] },
  { id: 'mitte', ic: '🦵', t: 'Mitte', why: 'Zwischen deinen Beinen ist er sicher und ruhig – genau richtig, wenn ein Hund vorbeigeht.',
    steps: ['Breitbeinig hinstellen, er steht hinter dir. Mit einem Leckerli von hinten zwischen deinen Beinen nach vorn locken. Steht er in der Mitte: „Yes!“ und Leckerli.',
      'Nur noch die leere Hand zeigt den Weg. Belohnen, sobald er zwischen deinen Beinen steht oder sitzt.',
      'Erst „Mitte!“ sagen, dann die Hand. Ein paar Sekunden dort bleiben lassen, dann „Frei!“.',
      'Draußen: „Mitte!“, wenn ein Hund, ein Jogger oder ein Rad vorbeikommt. Am Anfang mit viel Abstand.'] },
  { id: 'decke', ic: '🛏️', t: 'Decke', why: 'Auf seiner Decke liegen und runterkommen – fürs Baby zuhause und für die Pause auf der Wanderung.',
    steps: ['Decke auf den Boden. Jeder Schritt auf die Decke: „Yes!“ und ein Leckerli auf die Decke. So lange, bis er sich hinlegt.',
      'Auf die Decke zeigen und warten. Legt er sich hin: Leckerlis zwischen seine Pfoten. Langsam länger liegen lassen, bis 1 Minute.',
      '„Decke!“ sagen, er geht hin und legt sich. Du gehst ein paar Schritte weg und kommst zurück, dann „Frei!“.',
      'Die Decke mit rausnehmen: an einer Bank oder im Park 5 Minuten liegen und zuschauen. Ruhig belohnen.'] },
  { id: 'warte', ic: '✋', t: 'Warte', why: 'Stehen bleiben, bis du „Weiter!“ sagst – an Türen, Straßen und Gattern.',
    steps: ['Den Napf langsam absenken. Springt er hin: Napf wieder hoch. Bleibt er sitzen: Napf ab und „Nimm!“.',
      'Die Hand hoch als Zeichen. 2–3 Sekunden warten, dann „Weiter!“ und Leckerli. Langsam länger.',
      '„Warte!“ ohne Hand – auch an der Haustür und an Bordsteinkanten.',
      'Draußen an jeder Straße und jedem Gatter: „Warte!“. Erst „Weiter!“ heißt los.'] },
  { id: 'lass', ic: '🚫', t: 'Lass es', why: 'Weg von Essen, Dreck und Duftstellen – auf einer Wanderung liegt überall etwas.',
    steps: ['Ein Leckerli in der geschlossenen Faust. Er schnüffelt und stupst – du wartest. Nimmt er die Nase weg: „Yes!“ und ein Leckerli aus der ANDEREN Hand.',
      'Das Leckerli offen auf der Handfläche, bei Zugriff die Hand schließen. Lässt er es: Belohnung aus der anderen Hand.',
      '„Lass es!“ sagen und das Leckerli auf den Boden legen, den Fuß bereit zum Abdecken. Lässt er es liegen: Belohnung von dir.',
      'Draußen an der Leine: ein Leckerli an den Wegrand legen (oder echte Funde). „Lass es!“ und vorbei – dann drei Leckerlis.'] },
  { id: 'hier', ic: '📣', t: 'Hier', why: 'Der sichere Rückruf – ohne ihn keine Wanderung an der langen Leine.',
    steps: ['Drinnen, 2 Meter weg: fröhlich „Hier!“ und in die Hocke gehen. Kommt er: das beste Leckerli und viel Lob.',
      'Durch die Wohnung: aus einem anderen Zimmer rufen. Nur rufen, wenn er sicher kommt.',
      'Im Hof oder auf einer ruhigen Wiese an der Schleppleine (5–10 m): „Hier!“, wenn er gerade nicht zu abgelenkt ist.',
      'Im Park an der Schleppleine, mit Ablenkung: „Hier!“. Kommt er, gibt es das Beste (Käse, Wurst) – und er darf wieder los.'] },
  { id: 'dreh', fun: 1, ic: '🌀', t: 'Dreh dich', why: 'Ein kleiner Kreisel – macht Spaß und lockert ihn auf.',
    steps: ['Ein Leckerli an seiner Nase, langsam einen Kreis führen. Dreht er sich mit: „Yes!“ und Leckerli.',
      'Nur noch die Handbewegung, der Kreis wird immer kleiner.',
      'Erst „Dreh dich!“, dann eine kleine Handbewegung – bis das Wort allein reicht.',
      'In beide Richtungen und auch draußen: „Dreh dich“ links herum, „Kreisel“ rechts herum.'] },
  { id: 'pfote', fun: 1, ic: '🐾', t: 'Pfote', why: 'Der Klassiker – und praktisch zum Pfotenabwischen nach dem Gassi.',
    steps: ['Er sitzt. Ein Leckerli in der Faust auf Brusthöhe. Hebt er die Pfote an deine Faust: „Yes!“ und Leckerli.',
      'Die offene Hand hinhalten statt der Faust. Pfote in die Hand: Belohnung.',
      'Erst „Pfote!“, dann die Hand. Später auch „Andere!“ für die andere Pfote.',
      'Nach dem Gassi an der Tür: „Pfote!“ – und abwischen.'] },
  { id: 'verbeug', fun: 1, ic: '🙇', t: 'Verbeugung', why: 'Vorne runter, hinten hoch – eine schöne Dehnung nach dem Laufen.',
    steps: ['Er steht. Ein Leckerli von der Nase gerade nach unten zwischen die Vorderpfoten. Geht er vorne runter und der Po bleibt oben: „Yes!“.',
      'Eine Hand locker unter seinen Bauch halten, damit er sich nicht hinlegt, mit der anderen leer führen.',
      'Erst „Verbeugung!“, dann die Handbewegung, später nur das Wort.',
      'Auch draußen, zum Beispiel als kleine Show am Ende einer Runde.'] },
  { id: 'zurueck', fun: 1, ic: '⏪', t: 'Rückwärts', why: 'Rückwärts gehen trainiert sein Körpergefühl – und macht Platz im engen Flur.',
    steps: ['Im schmalen Flur vor ihm stehen und einen Schritt auf ihn zu gehen. Macht er einen Schritt zurück: „Yes!“ und Leckerli.',
      'Zwei, drei Schritte rückwärts, bevor das Leckerli kommt.',
      '„Zurück!“ sagen, ohne auf ihn zuzugehen.',
      'Draußen oder in einem breiten Raum, ohne Wand als Hilfe.'] },
  { id: 'rolle', fun: 1, ic: '🔄', t: 'Rolle', why: 'Der große Trick zum Angeben – für den Schluss, wenn alles andere sitzt.',
    steps: ['Er liegt. Ein Leckerli von seiner Nase zur Schulter führen, bis er sich auf die Seite legt: „Yes!“.',
      'Weiter über den Rücken führen, bis er ganz herumrollt. Viele kleine Belohnungen auf dem Weg.',
      'Erst „Rolle!“, dann nur noch eine Kreisbewegung der Hand.',
      'Auf neuem Untergrund: Teppich, Rasen, auch draußen.'] },
];
export const trById = id => TRICKS.find(x => x.id === id);
export const RES = [[0, '😕', 'Noch nicht'], [1, '🙂', 'Klappt meist'], [2, '🤩', 'Sitzt']];
// 🗺️ the places ladder; the 5th rung is the hike
export const PLACES = [[1, '🏘️', 'Ruhige Straße'], [2, '🌳', 'Park'], [3, '🚶', 'Belebter Park oder Stadt'], [4, '🌲', 'Kurzer Naturweg (ca. 3 km)'], [5, '🥾', 'Kleine Wanderung (5–8 km mit Pause)']];
export const PACK = ['Wasser und Napf', 'Kotbeutel', 'Schleppleine', 'Gute Leckerlis (Käse, Wurst)', 'Seine Decke für die Pause'];
const RUNG_N = 3, GATE_AVG = 4, GATE_TRICKS = ['lass', 'hier', 'decke'];

const walks = () => (S.dogWalks || []).slice().sort((a, b) => a.ts - b.ts);
const sessions = () => S.log.filter(e => e.kind === 'dog');
const num = n => n.toFixed(1).replace('.', ',');
// stars a dog session took from today's cap (heute.js tick counts it in)
export const dogStarsToday = () => dayLog(today()).filter(e => e.kind === 'dog').reduce((a, e) => a + (e.stars || 0), 0);
export const dogDoneToday = () => sessions().find(e => e.day === today()) || null;

// today's exercise: from the walks BEFORE today (so it doesn't change after logging one), stable within a day
export function dogPick(t = today()) {
  const before = walks().filter(w => w.day < t), rec = before.slice(-5), last = before[before.length - 1];
  const done = sessions().filter(e => e.day < t && e.ex), times = id => done.filter(e => e.ex === id).length;
  const lastDay = id => { const e = done.filter(x => x.ex === id).pop(); return e ? e.day : null; };
  const yest = (done[done.length - 1] || {}).ex;
  if (!done.length) return { ex: exById('blick'), why: 'Der erste Tag: Wir fangen mit der Grundlage an.' };
  if (last && last.d >= 8) return { ex: exById('baum'), why: `Bei der letzten Runde hat er ${DRAGS.find(x => x[0] === last.d)[1].replace('×', ' Mal')} gezogen – heute also: Ziehen hält alles an.` };
  const avg = rec.length ? rec.reduce((a, w) => a + w.l, 0) / rec.length : 0;
  const st = !rec.length || avg < 2.5 ? 1 : avg < 3.8 ? 2 : 3;
  const stWhy = !rec.length ? 'Noch keine Runde eingetragen – deshalb erst Grundlagen.'
    : st === 1 ? `Die letzten Runden waren eher ziehig (Ø ${num(avg)} von 5) – deshalb noch Grundlagen.`
    : st === 2 ? `Die Leine wird lockerer (Ø ${num(avg)} von 5) – jetzt wird Schnüffeln zur Belohnung.`
    : `Meist schon locker (Ø ${num(avg)} von 5) – Zeit für echte Ablenkung.`;
  // the stage's exercise done least often; not yesterday's; ties broken by the day so it varies
  const pool = EX.filter(x => x.st === st), seed = parse(t).getDate();
  const ranked = pool.map((x, i) => [x, times(x.id) * 10 + (x.id === yest ? 5 : 0) + ((i + seed) % pool.length) / 10]).sort((a, b) => a[1] - b[1]);
  const ex = ranked[0][0], ld = lastDay(ex.id);
  const fresh = ld ? `Zuletzt geübt am ${parse(ld).getDate()}. ${C.MONTHS[parse(ld).getMonth()]}.` : 'Habt ihr noch nie geübt.';
  return { ex, why: stWhy + ' ' + fresh };
}

// 🎓 where each trick stands, replayed from the sessions (before day t): s = step 1–4, ok = "sitzt" in a row, last = day
export function trickState(t = '9999-99-99') {
  const st = Object.fromEntries(TRICKS.map(x => [x.id, { s: 1, ok: 0, last: null, n: 0 }]));
  sessions().filter(e => e.tr && st[e.tr] && e.day < t).sort((a, b) => a.ts - b.ts).forEach(e => {
    const x = st[e.tr]; x.last = e.day; x.n++;
    if (e.res === 2) { x.ok++; if (x.ok >= 2 && x.s < 4) { x.s++; x.ok = 0; } } else x.ok = 0;
  });
  return st;
}
export const trickDone = x => x.s === 4 && x.ok >= 2;
export const funOpen = st => TRICKS.filter(x => !x.fun).every(x => st[x.id].s >= 3);
export function trickPick(t = today()) {
  const st = trickState(t), open = funOpen(st);
  const yest = (sessions().filter(e => e.day < t && e.tr).pop() || {}).tr;
  const pool = TRICKS.filter(x => (open || !x.fun) && !trickDone(st[x.id]));
  if (!pool.length) return { tr: TRICKS[0], s: 4, why: 'Alle Tricks sitzen – heute einfach einen Lieblingstrick zeigen lassen.' };
  // not yesterday's; the lowest step first; then the one practised longest ago
  const rank = x => (x.id === yest && pool.length > 1 ? 1e6 : 0) + st[x.id].s * 1e4 + (st[x.id].last ? +st[x.id].last.replace(/-/g, '') % 1e4 : 0);
  const tr = pool.slice().sort((a, b) => rank(a) - rank(b))[0], x = st[tr.id];
  const why = `${tr.t} steht bei Schritt ${x.s} von 4 (${STEPS[x.s - 1]}).` + (x.ok ? ` Noch 1× „Sitzt“, dann geht es weiter.` : x.n ? '' : ' Noch nie geübt.')
    + (tr.fun && open ? ' Die nützlichen Tricks klappen schon auf Zuruf – jetzt gibt es auch Spaß-Tricks.' : '');
  return { tr, s: x.s, why };
}

// 🗺️ the ladder: a rung is done after RUNG_N walks there with leash ≥ 4; the hike also needs the gate
export function ladder() {
  const ws = walks(), n = r => ws.filter(w => w.p === r && w.l >= 4).length, st = trickState();
  const rec = ws.slice(-5), avg = rec.length ? rec.reduce((a, w) => a + w.l, 0) / rec.length : 0;
  const gate = [
    { ok: rec.length >= 5 && avg >= GATE_AVG, t: `Leine Ø ${rec.length ? num(avg) : '–'} von 5 über die letzten 5 Runden (Ziel: ${GATE_AVG})` },
    ...GATE_TRICKS.map(id => ({ ok: st[id].s >= 4, t: `${trById(id).ic} ${trById(id).t}: Schritt ${st[id].s} von 4` })),
  ];
  const rungs = []; let open = true;
  for (const [r, ic, t] of PLACES) {
    const done = r < 5 && n(r) >= RUNG_N, hike = r === 5;
    const isOpen = open && (!hike || gate.every(g => g.ok));
    rungs.push({ r, ic, t, n: n(r), done, open: isOpen, hikes: hike ? ws.filter(w => w.p === 5).length : 0 });
    open = open && done;
  }
  return { rungs, gate, gateOk: gate.every(g => g.ok), reached4: rungs[3].done };
}

const rulesHTML = () => `<ol class="dg-rules">${RULES.map(([t, x]) => `<li><b>${esc(t)}</b> <span>${esc(x)}</span></li>`).join('')}</ol>`;
export function rulesModal() {
  modal(`<h2>🐕 Gassi-Regeln</h2><p class="muted">Damit Ziehen nie belohnt wird – bei keinem von uns.</p>${rulesHTML()}<div class="row"><button class="btn" data-a="close">Alles klar</button></div>`);
}

const indoor = () => ui.dogIn === today();
// Home: his card (today's exercise) · her quiet link (rules only)
export function dogHomeCard() {
  if (!dogHere()) return '';
  const d = dogDoneToday();
  let line;
  if (d) line = 'Heute geübt: ' + esc(d.tr ? (trById(d.tr) || {}).t || '' : (exById(d.ex) || {}).t || '');
  else if (indoor()) { const q = trickPick(); line = 'Heute drinnen: ' + q.tr.ic + ' ' + esc(q.tr.t) + ' · 5 Min.'; }
  else { const p = dogPick(); line = 'Heute: ' + p.ex.ic + ' ' + esc(p.ex.t) + ' · 5 Min.'; }
  return `<button class="card hcard dg-home" data-a="hund"><span class="hc-txt"><b>🐕 Hundeschule${d ? ' ✓' : ''}</b><span class="muted">${line}</span></span><span class="hc-go">›</span></button>`;
}
export const dogRulesLink = () => dogHere() ? '' : `<button class="gamelink dglink" data-a="hundregeln">🐕 <b>Gassi-Regeln</b></button>`;

const starBtn = () => workToday().length + dogStarsToday() < C.CAP ? ' · +1 ⭐' : '';
const stepDots = s => `<span class="dg-steps" aria-label="Schritt ${s} von 4">${[1, 2, 3, 4].map(i => `<i class="${i < s ? 'on' : i === s ? 'now' : ''}">${i}</i>`).join('')}</span>`;
function trickCard(d) {
  const q = trickPick(), tr = d ? trById(d.tr) : q.tr, s = d ? d.step : q.s;
  return `<div class="card dg-ex dg-trick${d ? ' done' : ''}"><span class="dg-eye">${d ? 'Heute geübt ✓' : 'Heute drinnen · 5 Minuten · Trick'}</span>
    <span class="dg-t">${tr.ic} ${esc(tr.t)}</span>
    <span class="dg-stepline">${stepDots(s)} <b>Schritt ${s}:</b> ${esc(STEPS[s - 1])}</span>
    <p class="dg-how1">${esc(tr.steps[s - 1])}</p>
    <p class="dg-why"><b>Warum:</b> ${esc(tr.why)}</p>
    ${d ? `<p class="dg-why"><b>Ergebnis:</b> ${RES[d.res][1]} ${esc(RES[d.res][2])}</p><button class="btn soft wide" data-a="hundundo">↶ Doch nicht geübt</button>`
      : `<p class="dg-why"><b>Warum heute:</b> ${esc(q.why)}</p><button class="btn green wide" data-a="hundtr" data-tr="${tr.id}">✓ Geübt${starBtn()}</button>
         <button class="btn soft wide" data-a="hundout">🐾 Doch lieber Leine draußen</button>`}</div>`;
}
function ladderCard() {
  const L = ladder();
  const row = g => `<li class="${g.done ? 'done' : g.open ? 'open' : 'locked'}"><span class="dg-ric">${g.done ? '✓' : g.open ? '➜' : '🔒'}</span><span><b>${g.ic} ${esc(g.t)}</b><br><span class="muted">${
    g.r === 5 ? (g.open ? (g.hikes ? `${g.hikes}× gewandert 🥾` : 'Bereit! Wann geht es los?') : 'Erst wenn alles unten ✓ ist.')
    : g.done ? 'Geschafft' : g.open ? `${g.n} von ${RUNG_N} lockeren Runden (Leine ab „Meist locker“)` : 'Kommt nach der Stufe davor'}</span></span></li>`;
  return `<div class="sec-title">🗺️ Ausflugs-Leiter <small class="muted">Ziel: kleine Wanderung</small></div><div class="card dg-ladder">
    <ol class="dg-rungs">${L.rungs.slice().reverse().map(row).join('')}</ol>
    <p class="dg-gt"><b>Für die Wanderung braucht ihr:</b></p>
    <ul class="dg-gate">${L.gate.map(g => `<li class="${g.ok ? 'ok' : ''}">${g.ok ? '✓' : '○'} ${esc(g.t)}${g.ok || /Leine/.test(g.t) ? '' : ' (Ziel: 4)'}</li>`).join('')}
      <li class="${L.reached4 ? 'ok' : ''}">${L.reached4 ? '✓' : '○'} Kurzer Naturweg geschafft</li></ul>
    ${L.rungs[4].open ? `<button class="btn green wide" data-a="hundpack">🎒 Wanderung packen</button>` : ''}
  </div>`;
}

export function viewHund() {
  if (!dogHere()) { ui.sub = null; return ''; }
  const p = dogPick(), d = dogDoneToday(), t = today();
  let h = `<button class="btn soft" data-a="babyback" style="margin:4px 0 12px">← Zurück</button>`;
  h += `<div class="sec-title" style="margin-top:0">🐕 Hundeschule <small class="muted">${(d ? d.tr : indoor()) ? 'Tricks' : 'Lockere Leine'}</small></div>`;
  if (d ? d.tr : indoor()) h += trickCard(d && d.tr ? d : null);
  else {
    const ex = d && exById(d.ex) || p.ex;
    h += `<div class="card dg-ex${d ? ' done' : ''}"><span class="dg-eye">${d ? 'Heute geübt ✓' : 'Heute · 5 Minuten · ' + esc(ex.where)}</span>
    <span class="dg-t">${ex.ic} ${esc(ex.t)}</span>
    <ol class="dg-how">${ex.how.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    <p class="dg-why"><b>Warum:</b> ${esc(ex.why)}</p>
    ${d ? '' : `<p class="dg-why"><b>Warum heute:</b> ${esc(p.why)}</p>`}
    ${d ? `<button class="btn soft wide" data-a="hundundo">↶ Doch nicht geübt</button>` : `<button class="btn green wide" data-a="hunddone" data-ex="${ex.id}">✓ Geübt${starBtn()}</button>
      <button class="btn soft wide dg-swap" data-a="hundin">🌧️ Heute lieber drinnen: Trick</button>`}</div>`;
  }
  // the walks
  const ws = walks(), mine = ws.filter(w => w.day === t);
  h += `<div class="sec-title">🐾 Gassi-Runden</div><div class="card dg-walks">
    <button class="btn blue wide" data-a="hundwalk">🐾 Runde eintragen</button>
    ${mine.length ? `<p class="muted dg-n">Heute ${mine.length === 1 ? 'eine Runde' : mine.length + ' Runden'} eingetragen.</p>` : ''}
    ${ws.length ? `<div class="dg-dots" aria-label="Die letzten Runden">${ws.slice(-14).map(w => `<span class="dg-dot l${w.l}${w.p === 5 ? ' hike' : ''}" title="${esc(LEASH[w.l - 1][2])}">${w.p === 5 ? '🥾' : LEASH[w.l - 1][1]}</span>`).join('')}</div>
      <p class="muted dg-n">Die letzten ${Math.min(14, ws.length)} Runden, links die älteste.</p>` : '<p class="muted dg-n">Nach jeder Runde kurz tippen: Wie war die Leine, wie oft hat er gezogen, wo wart ihr? Daraus sucht die App die nächste Übung aus.</p>'}
  </div>`;
  h += ladderCard();
  // the tricks at a glance
  const st = trickState(), open = funOpen(st);
  h += `<div class="sec-title">🎓 Tricks <small class="muted">${open ? 'Spaß-Tricks sind offen' : 'Spaß-Tricks kommen, wenn alle nützlichen auf Zuruf klappen'}</small></div><div class="card dg-tricks">
    ${TRICKS.filter(x => open || !x.fun).map(x => `<div class="dg-trow"><span>${x.ic} <b>${esc(x.t)}</b></span>${trickDone(st[x.id]) ? '<span class="dg-mast">✓ sitzt</span>' : stepDots(st[x.id].s)}</div>`).join('')}
  </div>`;
  h += `<div class="sec-title">📜 Gassi-Regeln <small class="muted">sieht auch ${esc(pn())}</small></div><div class="card">${rulesHTML()}</div>`;
  return h;
}

const lastPlace = () => { const w = walks().filter(x => x.p).pop(); return w ? w.p : 1; };
function walkModal(l) {
  if (!l) return modal(`<h2>🐾 Wie war die Leine?</h2><div class="dg-pick">${LEASH.map(([v, ic, x]) => `<button class="dg-opt" data-a="hundl" data-v="${v}"><span>${ic}</span><b>${esc(x)}</b></button>`).join('')}</div><div class="row"><button class="btn soft" data-a="close">Abbrechen</button></div>`, '', true);
  const pl = ui.dogPlace || lastPlace();
  modal(`<h2>🐾 Wie oft hat er gezogen?</h2><p class="muted">So richtig, mit Zerren. Grob geschätzt reicht.</p>
    <p class="dg-wo"><b>Wo?</b></p><div class="dg-places">${PLACES.map(([v, ic, x]) => `<button class="dg-pl${v === pl ? ' on' : ''}" data-a="hundp" data-l="${l}" data-v="${v}" title="${esc(x)}">${ic} ${esc(x.replace(/ \(.*\)$/, ''))}</button>`).join('')}</div>
    <div class="dg-pick">${DRAGS.map(([v, x]) => `<button class="dg-opt" data-a="hundd" data-l="${l}" data-v="${v}"><b>${esc(x)}</b></button>`).join('')}</div><div class="row"><button class="btn soft" data-a="hundwalk">← Zurück</button></div>`, '', true);
}
function resModal(id) {
  const tr = trById(id); if (!tr) return;
  modal(`<h2>${tr.ic} Wie lief „${esc(tr.t)}“?</h2><p class="muted">Zweimal hintereinander „Sitzt“ = nächster Schritt.</p><div class="dg-pick">${RES.map(([v, ic, x]) => `<button class="dg-opt" data-a="hundres" data-tr="${id}" data-v="${v}"><span>${ic}</span><b>${esc(x)}</b></button>`).join('')}</div><div class="row"><button class="btn soft" data-a="close">Abbrechen</button></div>`, '', true);
}
function packModal() {
  const got = ui.dogPack || [];
  modal(`<h2>🎒 Wanderung packen</h2><div class="dg-pick">${PACK.map((x, i) => `<button class="dg-opt${got.includes(i) ? ' on' : ''}" data-a="hundpk" data-v="${i}"><span>${got.includes(i) ? '✅' : '⬜'}</span><b>${esc(x)}</b></button>`).join('')}</div>
    <p class="muted">Danach die Runde wie immer eintragen, bei „Wo?“ 🥾 wählen.</p><div class="row"><button class="btn" data-a="close">${got.length === PACK.length ? 'Los geht’s! 🥾' : 'Schließen'}</button></div>`, '', true);
}

Object.assign(A, {
  hund() { closeModal(); ui.tab = 'home'; ui.sub = 'hund'; render(); scrollTo(0, 0); },
  hundregeln() { rulesModal(); },
  hundwalk() { ui.dogPlace = 0; walkModal(0); },
  hundl(el) { walkModal(+el.dataset.v); },
  hundp(el) { ui.dogPlace = +el.dataset.v; walkModal(+el.dataset.l); },
  hundd(el) {
    const w = { id: 'w' + Date.now().toString(36), day: today(), ts: Date.now(), l: +el.dataset.l, d: +el.dataset.v, p: ui.dogPlace || lastPlace() };
    S.dogWalks = (S.dogWalks || []).concat(w); ui.dogPlace = 0; closeModal(); commit();
    undoToast('🐾 Runde eingetragen', () => { S.dogWalks = S.dogWalks.filter(x => x.id !== w.id); commit(); });
  },
  hundin() { ui.dogIn = today(); render(); },
  hundout() { ui.dogIn = null; render(); },
  hundtr(el) { resModal(el.dataset.tr); },
  hundres(el) {
    if (dogDoneToday()) return closeModal();
    const tr = trById(el.dataset.tr); if (!tr) return;
    const s = trickState()[tr.id].s, stars = workToday().length + dogStarsToday() < C.CAP ? 1 : 0;
    S.log.push({ id: 'dog-' + today(), text: '🐕 Trick: ' + tr.t, kind: 'dog', tr: tr.id, step: s, res: +el.dataset.v, day: today(), ts: Date.now(), stars });
    earn(stars); closeModal(); commit();
    const after = trickState()[tr.id];
    undoToast(after.s > s ? `🎉 ${tr.t}: weiter zu Schritt ${after.s}!` : (stars ? '+1 ⭐ ' : '') + '🎓 Trick eingetragen', () => A.hundundo());
  },
  hunddone(el) {
    if (dogDoneToday()) return;
    const ex = exById(el.dataset.ex); if (!ex) return;
    const stars = workToday().length + dogStarsToday() < C.CAP ? 1 : 0;
    S.log.push({ id: 'dog-' + today(), text: '🐕 Hundeschule: ' + ex.t, kind: 'dog', ex: ex.id, day: today(), ts: Date.now(), stars });
    earn(stars); floatStar(el, stars ? '+1 ⭐' : '✓'); commit();
  },
  hundundo() {
    const e = dogDoneToday(); if (!e) return;
    S.log = S.log.filter(x => x !== e); S.stars = Math.max(0, S.stars - (e.stars || 0)); S.earned = Math.max(0, S.earned - (e.stars || 0)); commit();
  },
  hundpack() { packModal(); },
  hundpk(el) { const i = +el.dataset.v, g = ui.dogPack || []; ui.dogPack = g.includes(i) ? g.filter(x => x !== i) : g.concat(i); packModal(); },
});
