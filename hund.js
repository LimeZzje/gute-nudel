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
import { closeModal, commit, dayLog, esc, floatStar, modal, parse, today, undoToast, workToday, capToday } from './core.js';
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
  { id: 'decke', ic: '🛏️', t: 'Decke (Ruheplatz)', why: 'Auf seiner Decke liegen und runterkommen – fürs Baby zuhause und für die Pause auf der Wanderung.',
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
// the practical layer (user 2026-11-29: "very thin, I need practical tips, I don't know what Decke means"):
// what = what the finished trick looks like + when you use it · need = gear · tips[step] = 2–3 how-tos · fix[step] = "Klappt nicht?"
export const MORE = {
  touch: { what: 'Er stupst auf Zeichen mit der Nase gegen deine flache Hand. Fertig sieht das so aus: Du hältst die Hand hin, sagst „Touch!“, er kommt sofort und stupst. Draußen ist das dein „Komm mal kurz zu mir“ – weg von der Laterne, weg vom anderen Hund, hin zu deinem Bein.',
    need: 'Kleine, weiche Leckerlis (erbsengroß), ein ruhiger Raum.',
    tips: [['Hand nur 5–10 cm vor die Nase – so nah, dass er fast nicht anders kann.', 'Stupst er: sofort „Yes!“, dann die Belohnung aus der anderen Hand (nicht aus der Zielhand).', 'Hand nach jedem Stupser kurz hinter den Rücken nehmen und neu anbieten. 10 Wiederholungen, dann Pause.'],
      ['Nach 3–5 Treffern das Leckerli aus der Zielhand weglassen – die Hand selbst ist jetzt das Signal.', 'Abstand langsam vergrößern: 20 cm, 50 cm, dann muss er einen Schritt machen.', 'Mal links, mal rechts, mal tiefer – damit er die Hand sucht und nicht eine Stelle.'],
      ['Erst das Wort, eine Sekunde Pause, dann die Hand. Das Wort kommt immer VOR dem Zeichen.', 'Nach ein paar Tagen kommt er schon beim Wort in deine Richtung – dann die Hand kleiner halten.', 'Wort immer gleich und freundlich sagen, nie zweimal hintereinander.'],
      ['Erst draußen an ruhigen Stellen – eine neue Umgebung ist für ihn schwerer, als es aussieht.', 'Dann, wenn er schnüffeln will: „Touch!“, und zur Belohnung darf er zurück zum Schnüffeln.', 'Bei anderen Hunden lieber mehr Abstand als ein misslungenes Touch.']],
    fix: ['Er stupst nicht? Reib etwas Leckerli-Geruch an die Handfläche und halte sie noch näher.', 'Er starrt nur auf die Hand mit den Leckerlis? Leckerlis in die Tasche oder hinter den Rücken.', 'Er reagiert nicht aufs Wort? Ein paar Tage länger Wort + Hand zusammen.', 'Draußen klappt nichts? Zu viel Ablenkung – mehr Abstand oder bessere Leckerlis (Käse, Wurst).'] },
  schau: { what: 'Er schaut dir auf „Schau!“ in die Augen und hält den Blick ein paar Sekunden. So holst du seine Aufmerksamkeit von etwas Spannendem (Hund, Katze, Radfahrer) zu dir, bevor er losstürmt.',
    need: 'Kleine Leckerlis, ein ruhiger Raum.',
    tips: [['Leckerli zwischen Daumen und Zeigefinger, langsam von seiner Nase zu deinem Auge führen.', 'In dem Moment, in dem sein Blick deine Augen trifft: „Yes!“ und Leckerli.', 'Am Anfang reicht ein ganz kurzer Blick. 10 Wiederholungen.'],
      ['Leckerli in die Tasche, nur der leere Finger wandert zur Nase.', 'Die Belohnung kommt aus der Tasche oder der anderen Hand.', 'Schaut er dich im Alltag von selbst an: immer belohnen.'],
      ['Erst „Schau!“, dann – wenn nötig – der Finger zur Nase.', 'Den Blick langsam verlängern: „Yes!“ erst nach 1 Sekunde, dann 2, dann 3.', 'Nicht starren und nicht über ihn beugen – freundlich schauen, sonst wird es ihm unangenehm.'],
      ['Zuerst auf ruhigen Wegen, dann auf belebteren.', 'Taucht ein Hund auf: so viel Abstand, dass er ihn sieht, aber noch ansprechbar ist (nimmt noch Leckerlis).', 'Schaut er zu dir: drei Leckerlis, dann ruhig weiter oder umdrehen.']],
    fix: ['Er schaut nur auf das Leckerli? Warte still – irgendwann schaut er fragend hoch, genau dann „Yes!“.', 'Er schaut weg, sobald kein Leckerli im Finger ist? Ein paar Tage länger Schritt 1.', 'Er hält den Blick nicht? Kürzer anfangen und in ganz kleinen Schritten verlängern.', 'Draußen ignoriert er dich? Zu nah am Reiz – Abstand verdoppeln.'] },
  mitte: { what: 'Er stellt oder setzt sich zwischen deine Beine, Kopf nach vorn, Blick in dieselbe Richtung wie du. Das ist der sicherste Platz, wenn etwas vorbeikommt: dicht bei dir, er kann nicht losspringen und fühlt sich geschützt.',
    need: 'Leckerlis, etwas Platz im Flur oder Wohnzimmer. Bei seiner Größe: Beine weit auseinander.',
    tips: [['Er steht hinter dir. Leckerli in der Hand, den Arm von vorn zwischen deinen Beinen nach hinten bis zu seiner Nase.', 'Hand langsam nach vorn ziehen, er folgt durch deine Beine. Ist sein Kopf vorn zwischen deinen Knien: „Yes!“ und Leckerli von oben direkt vor seine Nase.', 'Mit „Frei!“ rauslocken und neu anfangen.'],
      ['Die gleiche Bewegung mit der leeren Hand, das Leckerli kommt aus der anderen Hand von oben.', 'Von oben belohnen, solange er in der Mitte ist – dann bleibt er dort, statt durchzulaufen.', 'Setzt er sich in der Mitte hin: gleich nochmal belohnen.'],
      ['„Mitte!“ sagen, kurz warten, dann die Handbewegung.', 'Ein paar Sekunden drin bleiben, alle 2 Sekunden ein Leckerli von oben – dann „Frei!“.', 'Aus verschiedenen Richtungen üben: er steht neben dir, vor dir, hinter dir.'],
      ['Erst draußen ohne Ablenkung.', 'Kommt jemand vorbei: früh „Mitte!“ und dort mehrere Leckerlis, bis der andere vorbei ist.', 'Bei Hunden am Anfang großen Abstand halten – die Mitte ist sein sicherer Hafen.']],
    fix: ['Er traut sich nicht durch? Beine weiter auseinander, Leckerli langsamer führen.', 'Er läuft einfach durch? Früher belohnen, sobald der Kopf zwischen den Beinen ist.', 'Er kommt nur von hinten? Mit der Hand den Weg um dich herum zeigen.', 'Draußen springt er raus? Mehr Abstand und öfter belohnen, solange er drin bleibt.'] },
  decke: { what: '„Decke“ heißt: Er geht auf seine Decke (oder Matte), legt sich hin und entspannt dort, bis du ihn mit „Frei!“ auflöst. Auf Englisch heißt das „Place“. Ein Ruheplatz zum Mitnehmen: zuhause, wenn das Baby da ist, im Café, bei Besuch oder in der Pause auf der Wanderung.',
    need: 'Eine eigene Decke oder Matte, die nur dafür da ist (handlich zum Mitnehmen). Leckerlis.',
    tips: [['Decke auf den Boden, du stehst daneben. Jeder Schritt Richtung Decke: „Yes!“ und ein Leckerli AUF die Decke werfen.', 'Steht er mit allen Pfoten drauf: mehrere Leckerlis nacheinander auf die Decke.', 'Legt er sich hin (oder du sagst „Platz“, wenn er das kann): viele Leckerlis zwischen die Pfoten. Dann „Frei!“ und ein Leckerli neben die Decke werfen, damit er runtergeht.'],
      ['Nur auf die Decke zeigen und warten, bis er hingeht und sich legt.', 'Liegt er: in ruhigen Abständen ein Leckerli zwischen die Pfoten – erst alle 3 Sekunden, dann alle 10, dann alle 30.', 'Belohne Entspannung extra: Kopf ablegen, Seufzer, auf die Seite rollen.'],
      ['„Decke!“ sagen, er geht hin und legt sich.', 'Jetzt Abstand: ein Schritt weg, zurück, belohnen. Dann zwei Schritte, dann kurz aus dem Zimmer.', 'Du löst immer auf mit „Frei!“. Steht er vorher auf: ruhig zurück auf die Decke führen, ohne Leckerli.'],
      ['Die Decke mitnehmen: im Park neben eine Bank, in den Hof, zu Besuch.', 'Draußen ist es schwerer: wieder kürzer anfangen und öfter belohnen.', 'Ziel: 5 Minuten liegen und zuschauen, während um euch etwas los ist.']],
    fix: ['Er geht nicht drauf? Decke mitten in den Weg legen und schon fürs Hinschauen belohnen.', 'Er legt sich nicht? Kein Druck – warten, eine weiche Matte hilft. Oder erst „Platz“ üben.', 'Er springt dauernd auf? Zu viel Abstand oder zu lange – einen Schritt zurück.', 'Draußen ist er zu aufgedreht? Erst eine Runde laufen lassen, dann die Decke.'] },
  warte: { what: 'Er bleibt stehen oder sitzen und geht erst los, wenn du „Weiter!“ (beim Napf „Nimm!“) sagst. Kurz und praktisch: an der Haustür, an der Bordsteinkante, am Gatter, beim Napf. Anders als „Bleib“ dauert „Warte“ nur ein paar Sekunden.',
    need: 'Sein Napf mit Futter, Leckerlis.',
    tips: [['Er sitzt vor dir, du hältst den Napf hoch.', 'Langsam absenken. Bewegt er sich zum Napf: Napf wortlos wieder hoch. Bleibt er sitzen: weiter runter.', 'Napf unten und er bleibt: „Nimm!“ – er darf fressen. Bei jeder Mahlzeit üben.'],
      ['Flache Hand hoch wie ein Stoppschild, 2 Sekunden, dann „Weiter!“ und Leckerli.', 'Langsam auf 5, dann 10 Sekunden.', 'An der Tür: Hand an die Klinke, er wartet, dann erst aufmachen.'],
      ['„Warte!“ ohne Hand.', 'An der Haustür und an jeder Bordsteinkante beim Spaziergang.', 'Das Auflöse-Wort „Weiter!“ ist genauso wichtig – immer sagen.'],
      ['Draußen an jeder Straße: „Warte!“, kurz stehen, dann „Weiter!“.', 'An Gattern, Brücken und engen Stellen auf Wegen.', 'Mit Ablenkung: Hund auf der anderen Straßenseite – erst warten, dann weiter.']],
    fix: ['Er stürzt auf den Napf? Langsamer absenken, früher wieder hoch.', 'Er bleibt nicht sitzen? Kürzer warten und sofort belohnen.', 'Er drängelt an der Tür? Tür nur einen Spalt auf, bei Drängeln wieder zu.', 'Draußen klappt es nicht? Erst an ruhigen Ecken, nicht an der belebten Kreuzung.'] },
  lass: { what: 'Er lässt etwas, das er haben will, liegen und schaut stattdessen zu dir – Essen auf dem Boden, ein toter Vogel, ein Pferdeapfel. Dafür bekommt er immer etwas Besseres von dir. Wichtig auf jedem Spaziergang und besonders auf der Wanderung.',
    need: 'Zwei Sorten Leckerlis: einfache (zum Liegenlassen) und richtig gute (als Belohnung).',
    tips: [['Ein einfaches Leckerli in die geschlossene Faust, Faust vor seine Nase.', 'Er schnüffelt, leckt, stupst – nichts sagen, nicht wegziehen, einfach warten.', 'Nimmt er die Nase weg (auch nur kurz): „Yes!“ und ein gutes Leckerli aus der ANDEREN Hand. Das aus der Faust bekommt er nie.'],
      ['Faust öffnen, das Leckerli liegt offen da. Geht er hin: Hand schließen.', 'Lässt er es liegen: „Yes!“ und Belohnung aus der anderen Hand.', 'Langsam länger warten, bis er dabei zu dir schaut.'],
      ['„Lass es!“ sagen und das Leckerli auf den Boden legen, der Fuß ist bereit zum Abdecken.', 'Lässt er es: Belohnung von dir, dann das Leckerli am Boden wegnehmen.', 'Danach auch mit Spielzeug oder einem Taschentuch üben.'],
      ['Draußen an der Leine: vorher ein Leckerli an den Wegrand legen und an ihm vorbeigehen.', 'Leine so kurz, dass er nicht hinkommt. Lässt er es: drei Leckerlis.', 'Bei echten Funden früh „Lass es!“ sagen – bevor die Nase drin ist.']],
    fix: ['Er knabbert an der Faust? Durchhalten – sobald er kurz aufhört: „Yes!“.', 'Er schnappt zu schnell zu? Hand schneller schließen, ein langweiligeres Leckerli nehmen.', 'Er schaut nicht zu dir? Fürs Liegenlassen belohnen reicht erstmal.', 'Draußen ist er zu schnell? Kürzere Leine, früher „Lass es!“.'] },
  hier: { what: 'Der Rückruf: Auf „Hier!“ kommt er sofort zu dir und bleibt bei dir. Ohne sicheren Rückruf läuft er auf der Wanderung nur an der kurzen Leine – mit Rückruf darf er an der langen Schleppleine (5–10 m) mehr schnüffeln und laufen.',
    need: 'Die allerbesten Leckerlis (Käse, Wurst – nur für „Hier!“), später eine Schleppleine 5–10 m am Geschirr, nie am Halsband.',
    tips: [['Drinnen, 2 Meter weg: fröhlich „Hier!“, in die Hocke, Arme auf.', 'Kommt er: Party! Das beste Leckerli, Lob, kurz das Geschirr anfassen.', 'Nur rufen, wenn er sicher kommt. 5 Mal, dann Pause.'],
      ['Aus einem anderen Zimmer rufen oder wenn er gerade an etwas schnüffelt.', 'Zu zweit geht es super: einer hält ihn kurz fest, der andere ruft – dann tauschen.', 'Nie rufen für etwas Doofes (Krallen schneiden, Baden) – dann holst du ihn lieber.'],
      ['Im Hof oder auf einer ruhigen Wiese an der Schleppleine.', 'Die Leine liegt locker am Boden, du hältst das Ende. Rufen, wenn er gerade nicht abgelenkt ist.', 'Kommt er nicht: nicht ziehen, nicht wiederholen – weggehen, in die Hocke, interessant sein.'],
      ['Im Park an der Schleppleine, mit Ablenkung.', 'Nach dem Kommen darf er oft gleich wieder los („Lauf!“) – sonst lernt er, „Hier“ heißt Spaß vorbei.', 'Kommt er gar nicht: die Leine sanft einholen, ohne Schimpfen, beim nächsten Mal leichter anfangen.']],
    fix: ['Er kommt nicht? Weglaufen statt hinterherlaufen – Hunde folgen dem, was sich entfernt.', 'Er kommt langsam? Bessere Leckerlis und mehr Party.', 'Er kommt nur bis kurz vor dich? Belohnung erst direkt bei dir, dabei kurz das Geschirr anfassen.', 'Draußen hört er nicht? Zurück an den ruhigen Ort, mehr Abstand zur Ablenkung.'] },
  dreh: { what: 'Er dreht sich auf Zeichen einmal im Kreis. Reiner Spaßtrick – lockert ihn auf und ist eine schöne kleine Belohnung zwischendurch.', need: 'Leckerlis.',
    tips: [['Leckerli an der Nase, einen großen, langsamen Kreis auf seiner Kopfhöhe führen.', 'Am Anfang reicht eine halbe Drehung für „Yes!“.'], ['Die gleiche Bewegung mit leerer Hand.', 'Die Bewegung langsam kleiner machen, bis ein Fingerkreis reicht.'],
      ['Erst „Dreh dich!“, dann die Hand.', 'Erst eine Richtung sicher, dann die andere mit eigenem Wort.'], ['Draußen, auf Rasen, vor Leuten.', 'Zwei Drehungen hintereinander für ein Leckerli.']],
    fix: ['Er dreht nicht ganz? Langsamer führen, schon halbe Drehungen belohnen.', 'Er springt nach der Hand? Hand tiefer halten.', 'Er dreht beim Wort nicht? Zurück zu Wort + kleiner Handbewegung.', 'Draußen zu aufgedreht? Erst eine Runde laufen.'] },
  pfote: { what: 'Er legt auf „Pfote!“ seine Pfote in deine Hand. Klassiker und praktisch: zum Abwischen nach dem Spaziergang oder um die Krallen anzuschauen.', need: 'Leckerlis. Er sollte „Sitz“ können.',
    tips: [['Er sitzt. Leckerli in der Faust auf Höhe seiner Brust, nah an der Pfote.', 'Er probiert es mit der Nase, dann mit der Pfote – sobald die Pfote sich hebt: „Yes!“.'], ['Offene Hand hinhalten, das Leckerli kommt aus der anderen Hand.', 'Erst fürs Berühren belohnen, dann fürs Reinlegen.'],
      ['Erst „Pfote!“, dann die Hand.', 'Später „Andere!“ für die andere Pfote – genauso aufbauen.'], ['Nach dem Spaziergang an der Tür: Pfote, abwischen, Leckerli.', 'Auch im Stehen üben.']],
    fix: ['Er hebt die Pfote nicht? Faust tiefer und etwas zur Seite halten.', 'Er kratzt? Nur für sanfte Berührung belohnen.', 'Er gibt immer dieselbe Pfote? Die andere Seite als eigene Übung.', 'Abwischen mag er nicht? Erst nur halten und belohnen.'] },
  verbeug: { what: 'Vorne geht er runter auf die Ellbogen, hinten bleibt der Po oben – wie die Spielaufforderung unter Hunden. Eine schöne Dehnung nach dem Laufen und ein Trick zum Angeben.', need: 'Leckerlis, ein weicher Untergrund.',
    tips: [['Er steht. Leckerli von der Nase senkrecht nach unten zwischen die Vorderpfoten, dann leicht Richtung Brust.', 'Gehen die Ellbogen runter und der Po bleibt oben: schnell „Yes!“ – bevor er sich ganz hinlegt.'], ['Eine Hand locker unter seinen Bauch halten, damit hinten oben bleibt.', 'Mit der leeren Hand führen.'],
      ['Erst „Verbeugung!“, dann die Handbewegung.', 'Die Hand unter dem Bauch weglassen.'], ['Draußen auf Rasen.', 'Als Abschluss nach einem guten Spaziergang.']],
    fix: ['Er legt sich ganz hin? Früher belohnen, Hand unter den Bauch.', 'Er setzt sich? Er muss stehen, bevor du anfängst.', 'Er geht nicht tief genug? Leckerli näher an die Brust führen.', 'Draußen ignoriert er es? Wieder mit Leckerli in der Hand anfangen.'] },
  zurueck: { what: 'Er geht auf Zeichen ein paar Schritte rückwärts. Gut für sein Körpergefühl (er lernt, die Hinterbeine bewusst zu setzen) und praktisch im engen Flur oder wenn er dir zu nah auf die Pelle rückt.', need: 'Ein schmaler Flur (die Wand hilft, dass er gerade bleibt), Leckerlis.',
    tips: [['Er steht vor dir im Flur. Du machst einen kleinen Schritt auf ihn zu.', 'Macht er einen Schritt zurück: „Yes!“ und das Leckerli direkt an seine Nase bringen (nicht nach vorn locken).'], ['Zwei, drei Schritte, dann belohnen.', 'Deine Schritte werden kleiner, er geht trotzdem.'],
      ['Erst „Zurück!“, dann eine kleine Bewegung.', 'Bis das Wort allein reicht.'], ['Draußen oder in einem breiten Raum, ohne Wand.', 'Auch rückwärts neben dir.']],
    fix: ['Er setzt sich hin? Belohnung höher an die Nase halten.', 'Er geht schief? Zurück in den schmalen Flur.', 'Er kommt nach vorn zum Leckerli? Das Leckerli zu ihm bringen, nicht ihn zum Leckerli.', 'Ohne Wand klappt es nicht? Weniger Schritte verlangen.'] },
  rolle: { what: 'Er rollt sich aus dem Liegen einmal über den Rücken auf die andere Seite. Der große Angeber-Trick – braucht „Platz“ und etwas Geduld.', need: 'Weicher Untergrund (Teppich), Leckerlis. Er sollte „Platz“ (Hinlegen) können.',
    tips: [['Er liegt. Leckerli von der Nase zu seiner Schulter führen, bis er auf die Hüfte kippt.', 'Schon fürs Kippen auf die Seite „Yes!“.'], ['Weiter über den Rücken führen, bis er ganz herumrollt.', 'Viele kleine Belohnungen auf dem Weg.'],
      ['Erst „Rolle!“, dann eine Kreisbewegung der Hand.', 'Die Bewegung immer kleiner.'], ['Auf Rasen, im Park, vor Zuschauern.', 'Zwei Rollen hintereinander.']],
    fix: ['Er steht auf? Hand näher am Boden führen.', 'Er kippt nicht? Leckerli dichter an die Schulter.', 'Er rollt nicht ganz herum? In zwei Etappen belohnen.', 'Er mag es draußen nicht? Untergrund zu kalt oder nass – nur bei trockenem Wetter.'] },
};
// how trick training works at all (folded on every trick card)
export const BASICS = [
  ['„Yes!“ ist dein Klick.', 'Sag es genau in der Sekunde, in der er es richtig macht – dann kommt das Leckerli. So weiß er, wofür er es bekommt.'],
  ['Kleine, weiche Leckerlis.', 'Erbsengroß, damit er nicht lange kaut: Käse, Wurst, für Leichtes auch sein Trockenfutter. Vom Tagesfutter abziehen.'],
  ['5 Minuten reichen.', '5–10 Wiederholungen, dann Pause. Immer mit einem Erfolg aufhören.'],
  ['Locken nur kurz.', 'Nach 3–5 Treffern mit Leckerli in der Hand auf die leere Hand wechseln, sonst arbeitet er nur fürs Sehen des Leckerlis.'],
  ['Das Wort kommt zuletzt.', 'Erst wenn er es mit Zeichen zuverlässig macht (8 von 10). Dann: Wort zuerst, kurze Pause, dann das Zeichen.'],
  ['Nie schieben, drücken oder schimpfen.', 'Klappt es nicht, war der Schritt zu groß – zurück zum leichteren und dort ein paar Erfolge holen.'],
  ['Immer nur eins schwerer machen.', 'Länger ODER weiter weg ODER mehr Ablenkung – nie alles gleichzeitig.'],
  ['Der richtige Moment.', 'Leicht hungrig lernt er am besten. Nicht direkt nach dem Fressen und nicht, wenn er völlig überdreht ist.'],
];
// 🛁 the bath (user 2026-11-29): supplies, the steps, what to look out for. Reading only, nothing saved.
// the supplies are a checklist of things to get (user 2026-11-29): ticks in S.dogBath {got: [ids], u}, the last edit wins.
// NEED_IDS runs parallel to BATH.need: a new supply gets a new id at the same place, ids never change.
export const NEED_IDS = ['shampoo', 'spuelung', 'buerste', 'matte', 'tuecher', 'schleck', 'becher', 'lappen', 'foehn', 'sieb'];
export const bathGot = () => ((S.dogBath || {}).got || []).filter(id => NEED_IDS.includes(id));
export const BATH = {
  need: [
    ['Hundeshampoo.', 'Mild und extra für Hunde. Kein Menschen- oder Babyshampoo: Hundehaut hat einen anderen pH-Wert und trocknet davon aus.'],
    ['Spülung oder Entwirrspray für Hunde.', 'Wollfell lässt sich damit viel leichter kämmen und verfilzt weniger.'],
    ['Zupfbürste und Metallkamm.', 'Die Bürste mit den feinen Drahtborsten, dazu ein Kamm zum Nachprüfen. Für vorher und für das Föhnen danach.'],
    ['Anti-Rutsch-Matte.', 'In die Wanne oder Dusche. Rutschen ist der häufigste Grund, warum Hunde das Baden hassen.'],
    ['2–3 große Handtücher.', 'Eins davon schon vor der Wanne auf dem Boden.'],
    ['Schleckmatte oder Leckerlis.', 'Schleckmatte mit Leberwurst oder Frischkäse an die Wand kleben. Erdnussmus nur ohne Xylit (Birkenzucker ist giftig für Hunde).'],
    ['Becher oder Handbrause.', 'Mit sanftem Strahl. Ein Becher ist leiser und macht weniger Angst.'],
    ['Waschlappen.', 'Fürs Gesicht.'],
    ['Föhn.', 'Auf lauwarm und leise, wenn er ihn schon kennt. Sonst mehr Handtücher.'],
    ['Haarsieb für den Abfluss.', 'Wolle haart kaum, aber was lose im Fell hängt, kommt beim Baden auf einmal heraus.'],
  ],
  how: [
    ['Vorher eine Runde gehen.', 'Er hat sich gelöst und ist etwas müder.'],
    ['Bis auf die Haut durchbürsten.', 'Wolle verfilzt von unten: Lage für Lage bürsten, dann muss der Kamm überall bis zur Haut durchgehen. Knoten müssen vorher raus, nass ziehen sie sich zu festen Platten zusammen. Typische Stellen: hinter den Ohren, Achseln, unter Halsband und Geschirr, Beine, Rutenansatz.'],
    ['Alles bereitlegen, Tür zu.', 'Shampoo offen, Handtücher griffbereit, Schleckmatte an der Wand. Mittendrin kannst du ihn nicht allein lassen.'],
    ['Er steigt selbst ein.', 'Mit Leckerli locken, nicht hineinheben oder -ziehen, wenn es geht. Auf der Matte gleich belohnen.'],
    ['Wasser lauwarm.', 'Am Handgelenk testen, eher kühler als für dich. Bei den Hinterpfoten anfangen und langsam nach vorn, den Kopf auslassen.'],
    ['Bis auf die Haut nass machen.', 'Wolle lässt Wasser erst abperlen und saugt sich nur langsam voll. Mit den Fingern durchkneten, bis es unten nass ist.'],
    ['Shampoo verdünnt auftragen.', 'Im Becher mit Wasser mischen, vom Nacken nach hinten einmassieren. Bauch, Achseln, Pfoten und unter der Rute nicht vergessen.'],
    ['Gesicht nur mit dem Waschlappen.', 'Feucht, ohne Shampoo. Kein Strahl auf den Kopf.'],
    ['Ausspülen, dann noch einmal ausspülen.', 'Bis das Wasser klar abläuft und das Fell sich nicht mehr glitschig anfühlt. Wolle hält Shampoo fest, das dauert länger als das Waschen.'],
    ['Spülung kurz einwirken lassen.', 'Durchs Fell verteilen, eine Minute warten, wieder gründlich ausspülen. Oder nach dem Abtrocknen Entwirrspray.'],
    ['Wasser ausdrücken, schütteln lassen.', 'Dann mit dem Handtuch drücken und tupfen, nicht rubbeln: Rubbeln verfilzt die Wolle.'],
    ['Trocken föhnen und dabei bürsten.', 'Bei Wolle der wichtigste Schritt: lauwarm, Föhn immer in Bewegung und eine Handbreit weg, Stelle für Stelle bis auf die Haut trocken bürsten. An der Luft getrocknet kräuselt sich die Wolle eng zusammen und verfilzt.'],
    ['Zum Schluss mit dem Kamm prüfen.', 'Geht er überall bis zur Haut durch, ist er fertig.'],
    ['Mit etwas Schönem aufhören.', 'Leckerli, Spiel oder Kauknochen. Danach flitzt er oft wild durch die Wohnung, das ist normal.'],
  ],
  care: [
    ['Filz.', 'Findest du vor dem Baden Filz, der fest an der Haut sitzt: erst lösen oder scheren lassen, dann baden. Nie mit der Schere an der Haut herausschneiden, die Haut zieht sich in den Knoten hinein. Das ist Arbeit für die Schermaschine oder den Hundefriseur.'],
    ['Ohren.', 'Kein Wasser hinein. Bei Pudeln wachsen Haare im Gehörgang, die Feuchtigkeit halten, und Hängeohren trocknen schlecht: danach die Ohrmuschel außen trocken tupfen. Schüttelt er Tage später oft den Kopf, kratzt sich oder riecht das Ohr: zum Tierarzt.'],
    ['Augen und Nase.', 'Kein Shampoo ins Gesicht. Kommt doch etwas ins Auge, mit viel klarem Wasser spülen.'],
    ['Shampoo-Reste.', 'Der häufigste Fehler. Reste jucken und machen schuppige Haut, besonders an Bauch und Achseln.'],
    ['Wie oft.', 'Wolle fällt nicht aus und sammelt Schmutz: etwa alle 4–6 Wochen ist in Ordnung, am besten passend zum Scheren. Öfter trocknet die Haut aus. Bei Matsch reicht meist klares Wasser ohne Shampoo, danach trotzdem trocknen und bürsten.'],
    ['Feuchte Wolle.', 'Wolle, die lange feucht bleibt, verfilzt, und die Haut darunter kann sich entzünden. Das gilt auch nach Regen. Im Winter erst raus, wenn er ganz trocken ist.'],
    ['Hitze.', 'Föhn nie heiß und nie auf eine Stelle halten. Hechelt er stark, Pause machen.'],
    ['Zeckenmittel.', 'Bei Spot-on-Tropfen in den Beipackzettel schauen: oft ein paar Tage davor und danach nicht baden.'],
    ['Stress erkennen.', 'Zittern, Lecken über die Schnauze, steifer Körper, Rute unten: langsamer werden, Pause, belohnen. Lieber kurz und gut als gründlich und mit Kampf.'],
    ['Wenn er die Wanne fürchtet.', 'Wie einen Trick aufbauen: erst nur auf die Matte in der trockenen Wanne und Leckerli, dann nasse Pfoten, dann mehr. Jedes Mal ein kleiner Schritt.'],
    ['Die Gelegenheit nutzen.', 'Nass sieht man die Haut gut: nach Zecken, roten Stellen, Knubbeln und rissigen Ballen schauen.'],
  ],
};
// 🏞️ the fenced dog park (user 2027-01-02): a cheat sheet from our chat, reading only, nothing saved.
export const PARK = {
  short: [
    ['🕘', 'Ruhige Zeiten', '2–3× pro Woche, 20–30 Minuten. Gehen, solange es noch schön ist.'],
    ['⏸️', 'Alle 5–10 Minuten rufen', 'Leckerli am Rand, dann mit „Lauf, spielen!“ zurückschicken.'],
    ['👀', 'Faires Spiel?', 'Rollen wechseln, kleine Pausen, beide kommen von selbst wieder.'],
    ['🛡️', 'Früh eingreifen', 'Ob er gemobbt wird oder selbst zu wild ist: ruhig rausholen, Pause oder heim.'],
    ['😌', 'Ruhig und ein bisschen langweilig', 'Auch holprige Besuche zählen.'],
  ],
  when: [
    ['Am besten: Mo–Fr 9–11:30 Uhr.', 'Auch gut: Mo–Fr 13–15 Uhr. Im Winter ist überall weniger los.'],
    ['Lieber nicht:', 'Mo–Fr 16:30–19 Uhr und am Wochenende 10–14 Uhr. Dann ist es voll.'],
    ['Die ersten 2 Wochen 1–2×.', 'Als Test: Wie spielt er, wie aufgedreht ist er danach? Läuft es gut, dann 2–3× pro Woche.'],
    ['Nicht jeden Tag.', 'Sonst lernt er: jeder Hund heißt Party. Dann zieht er beim Gassi noch mehr zu Hunden hin.'],
    ['Vorher 5 Minuten von außen schauen.', 'Nicht rein bei einer wilden Gruppe, vielen unkastrierten Rüden oder mehr als etwa 6 Hunden.'],
    ['Danach ruhig heim.', 'Langsame Schnüffelrunde, dann Pause. Ein müder, aufgedrehter Junghund streitet schneller.'],
    ['Stammhunde finden.', '2–3 Hunde, mit denen er gut spielt, und mit den Besitzern eine Zeit ausmachen. Das ist mehr wert als jeden Tag neue Hunde.'],
  ],
  bring: [
    ['Leine.', 'Am Tor an, drinnen gleich ab: An der Leine unter freien Hunden fühlt er sich eingeengt.'],
    ['Kleine Leckerlis, versteckt.', 'Für die Rufpausen. Nicht mitten in der Gruppe, nicht mit der Tüte rascheln. Fremde Hunde nur mit Erlaubnis füttern.'],
    ['Kein Spielzeug, wenn andere Hunde da sind.', 'Ein Ball im Rudel macht Wettrennen und Streit. Er soll mit Hunden spielen lernen, nicht mit dir.'],
    ['Ausnahme:', 'Park leer, oder ein kleines Zerrspielzeug in der Jacke als geheime Belohnung fürs Kommen, 10 Sekunden zerren, wieder weg.'],
    ['Kotbeutel, Wasser und Napf.', 'Der Napf im Park ist oft schmutzig.'],
    ['Handy in die Tasche.', 'Die Augen gehören ihm.'],
  ],
  play: [
    ['Faires Spiel:', 'Rollen wechseln (Jäger wird Gejagter, oben wird unten), Spielverbeugungen, kurze Pausen, lockere hüpfende Körper. Beide gehen von selbst wieder hin.'],
    ['Mobbing:', 'Immer derselbe jagt, drückt runter oder reitet auf. Einer will weg, versteckt sich, Rute unten. Mehrere Hunde auf einem. „Stopp“-Zeichen werden ignoriert.'],
    ['Der Test:', 'Einen Hund kurz festhalten. Kommt der andere sofort wieder, war es Spiel. Läuft er weg oder zu seinem Menschen, war es keins.'],
    ['Warnzeichen:', 'Steifer Körper, groß machen, Fell im Nacken hoch, starrer Blick, Kopf oder Pfoten auf die Schulter des anderen. Jetzt rausholen, bevor es kracht.'],
  ],
  bullied: [
    ['Fröhlich rufen.', 'Nicht panisch. Kommt er, belohnen.'],
    ['Kommt er nicht weg: dazwischen stellen.', 'Zum anderen Hund drehen, groß machen, ruhig „Nein“ oder „Geh“. Die meisten Hunde weichen vor einem ruhigen Erwachsenen.'],
    ['Anleinen, ein paar Meter weg.', 'Eine Minute Pause, ein Leckerli, wenn er es nimmt.'],
    ['Kurz mit dem Besitzer reden.', '„Meiner ist gerade überfordert, kannst du deinen kurz rufen?“'],
    ['Passiert es wieder: gehen.', 'Das ist kein Verlieren. Er lernt: Du holst ihn aus schlechten Situationen raus.'],
    ['Trösten ist okay.', 'Das belohnt keine Angst, das ist ein Mythos. Nächstes Mal andere Uhrzeit.'],
  ],
  rough: [
    ['Früh unterbrechen.', 'Wenn es noch Spaß ist, aber schneller und lauter wird. Aufgedreht ist es viel schwerer.'],
    ['Rausrufen oder ruhig hingehen.', 'Halsband nehmen oder anleinen. Nicht hinterherrennen, das wird ein Spiel.'],
    ['30–60 Sekunden Auszeit am Rand.', 'Ruhig und langweilig, bis sein Körper weich wird und er ruhiger atmet. Dann mit „Lauf, spielen!“ zurück.'],
    ['Das 2.–3. Mal: heim.', 'Ohne Schimpfen. Er lernt „zu wild = Spaß vorbei“, nicht „mein Mensch ist sauer“.'],
    ['Nicht schreien, nicht an der Leine reißen.', 'Das macht mehr Spannung. Und nicht warten, bis der andere Hund es ihm „beibringt“.'],
    ['Ein Satz genügt:', '„Sorry, er wird zu viel, ich nehm ihn kurz raus.“ Die anderen sind meist dankbar.'],
    ['Passende Spielpartner.', 'Robuste, ähnlich große Hunde, die gern raufen. Nicht kleine, ängstliche oder alte Hunde.'],
  ],
  ask: [
    ['„Rüde? Kastriert?“ ist keine Kritik.', 'Unkastrierte Rüden riechen nach Testosteron. Andere Rüden, auch kastrierte, reagieren darauf manchmal mit Imponieren, Aufreiten oder Streit. Besitzer von Hündinnen wollen wissen, ob er ihr nachläuft.'],
    ['Antwort:', '„Ja, unkastrierter Rüde, anderthalb. Freundlich, aber noch ein Teenager.“ Hält jemand dann Abstand: seine Entscheidung, nicht gegen dich.'],
    ['Selbst fragen.', 'Ist der andere auch ein unkastrierter Rüde: die erste Minute genau hinschauen.'],
    ['Läufige Hündinnen haben Hausverbot.', 'Das steht auf fast jedem Schild. War kürzlich eine da und er ist ganz fixiert: gehen.'],
  ],
  mind: [
    ['Er ist nicht unerzogen, er ist anderthalb.', 'Viel Energie bei anderen Hunden ist in dem Alter normal. Fast jeder dort hatte mal einen Junghund.'],
    ['Du bist sein Beschützer, nicht angeklagt.', 'Rausholen, Pause, neu probieren ist gute Führung, kein Versagen.'],
    ['Ein kurzer Satz, dann handeln.', 'Das respektieren die anderen mehr als einen perfekten Hund.'],
    ['Mit letztem Mal vergleichen.', 'Einmal öfter gekommen? Schneller runtergekommen? Das ist Fortschritt.'],
    ['Scham macht dich angespannt.', 'Das spürt er und dreht mehr auf. Lieber ruhig: „Ja, er ist aufgeregt. Wir machen kurz Pause.“'],
  ],
};
const INS_F = [['ins', 'Versicherung', 'z. B. Name der Gesellschaft'], ['nr', 'Vertragsnummer', 'steht auf dem Versicherungsschein'], ['tel', 'Telefon für Schäden', 'Schadenhotline'], ['note', 'Notiz', 'z. B. Selbstbeteiligung, wer zahlt']];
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
  // walks from before the "Wo?" tap (no p) count as the first rung (user 2026-11-29: "should include the old ones")
  const ws = walks(), n = r => ws.filter(w => (w.p || 1) === r && w.l >= 4).length, st = trickState();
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

const starBtn = () => capToday() + dogStarsToday() < C.CAP ? ' · +1 ⭐' : '';
const stepDots = s => `<span class="dg-steps" aria-label="Schritt ${s} von 4">${[1, 2, 3, 4].map(i => `<i class="${i < s ? 'on' : i === s ? 'now' : ''}">${i}</i>`).join('')}</span>`;
function trickCard(d) {
  const q = trickPick(), tr = d ? trById(d.tr) : q.tr, s = d ? d.step : q.s, M = MORE[tr.id] || {};
  return `<div class="card dg-ex dg-trick${d ? ' done' : ''}"><span class="dg-eye">${d ? 'Heute geübt ✓' : 'Heute drinnen · 5 Minuten · Trick'}</span>
    <span class="dg-t">${tr.ic} ${esc(tr.t)}</span>
    ${M.what ? `<p class="dg-what"><b>Was ist das?</b> ${esc(M.what)}</p><p class="dg-why"><b>Du brauchst:</b> ${esc(M.need)}</p>` : ''}
    <span class="dg-stepline">${stepDots(s)} <b>Schritt ${s}:</b> ${esc(STEPS[s - 1])}</span>
    <p class="dg-how1">${esc(tr.steps[s - 1])}</p>
    ${M.tips ? `<div class="dg-tipbox"><b>So klappt’s</b><ul class="dg-tips">${M.tips[s - 1].map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="dg-fix"><b>Klappt nicht?</b> ${esc(M.fix[s - 1])}</p></div>` : ''}
    <p class="dg-why"><b>Warum:</b> ${esc(tr.why)}</p>
    ${d ? `<p class="dg-why"><b>Ergebnis:</b> ${RES[d.res][1]} ${esc(RES[d.res][2])}</p><button class="btn soft wide" data-a="hundundo">↶ Doch nicht geübt</button>`
      : `<p class="dg-why"><b>Warum heute:</b> ${esc(q.why)}</p><button class="btn green wide" data-a="hundtr" data-tr="${tr.id}">✓ Geübt${starBtn()}</button>
         <button class="btn soft wide" data-a="hundout">🐾 Doch lieber Leine draußen</button>`}
    ${basicsHTML()}</div>`;
}
const basicsHTML = () => `<details class="dg-basics"><summary>🎓 So trainierst du Tricks – die Grundregeln</summary><ol>${BASICS.map(([t, x]) => `<li><b>${esc(t)}</b> ${esc(x)}</li>`).join('')}</ol></details>`;
const bathList = (tag, rows) => `<${tag} style="margin:4px 0 0;padding-left:22px;display:grid;gap:6px;color:var(--ink2)">${rows.map(([t, x]) => `<li><b>${esc(t)}</b> ${esc(x)}</li>`).join('')}</${tag}>`;
const needRow = ([t, x], i, got) => { const on = got.includes(NEED_IDS[i]); return `<button class="dg-opt${on ? ' on' : ''}" data-a="hundbath" data-v="${NEED_IDS[i]}"><span>${on ? '✅' : '⬜'}</span><div><b>${esc(t)}</b><br><small class="muted">${esc(x)}</small></div></button>`; };
function bathCard() {
  const got = bathGot(), n = BATH.need.length, all = got.length === n;
  const list = `<div class="dg-pick dg-need">${BATH.need.map((r, i) => needRow(r, i, got)).join('')}</div>`;
  // open while things are missing; once everything is there it folds away
  return `<div class="sec-title">🛁 Baden <small class="muted">etwa alle 4–6 Wochen</small></div><div class="card dg-bath">
    ${all ? `<details class="dg-basics"><summary>✅ Alles da zum Baden (${n} von ${n})</summary>${list}</details>`
      : `<p class="dg-why" style="margin-top:0"><b>🧴 Besorgen:</b> ${got.length} von ${n} da. Antippen, was du schon hast.</p>${list}`}
    <details class="dg-basics"><summary>🚿 So geht’s, Schritt für Schritt</summary>${bathList('ol', BATH.how)}</details>
    <details class="dg-basics"><summary>⚠️ Darauf achten</summary>${bathList('ul', BATH.care)}</details>
  </div>`;
}
// 🏞️ dog-park cheat sheet: the short version open, everything else as fold-outs (like the bath card)
function parkCard() {
  const fold = (sum, rows, tag = 'ul') => `<details class="dg-basics"><summary>${sum}</summary>${bathList(tag, rows)}</details>`;
  return `<div class="sec-title">🏞️ Hundepark <small class="muted">Spickzettel</small></div><div class="card dg-park">
    <ul style="margin:0;padding:0;list-style:none;display:grid;gap:8px">${PARK.short.map(([ic, t, x]) => `<li style="display:flex;gap:10px"><span style="font-size:20px">${ic}</span><span><b>${esc(t)}</b><br><span class="muted">${esc(x)}</span></span></li>`).join('')}</ul>
    ${fold('🕘 Wann und wie oft', PARK.when)}
    ${fold('🎒 Mitnehmen (und Spielzeug?)', PARK.bring)}
    ${fold('🤸 Spiel oder Mobbing?', PARK.play)}
    ${fold('🛡️ Wenn er gemobbt wird', PARK.bullied, 'ol')}
    ${fold('🐕 Wenn er zu wild ist', PARK.rough, 'ol')}
    ${fold('❓ „Rüde? Kastriert?“', PARK.ask)}
    ${fold('💛 Deine Haltung', PARK.mind)}
  </div>`;
}
// 📄 dog liability insurance (user 2027-01-02): he types the details in himself. S.dogIns {ins, nr, tel, note, u},
// his devices only (never posted, never in the public code), the last edit wins.
const insGet = () => S.dogIns || {};
function insCard() {
  const v = insGet(), has = INS_F.some(([k]) => (v[k] || '').trim());
  const tel = (v.tel || '').replace(/[^\d+]/g, '');
  return `<div class="sec-title">📄 Hundehaftpflicht <small class="muted">falls mal was passiert</small></div><div class="card dg-ins">
    ${has ? `<dl style="margin:0;display:grid;grid-template-columns:auto 1fr;gap:4px 12px">${INS_F.filter(([k]) => (v[k] || '').trim()).map(([k, t]) => `<dt class="muted">${esc(t)}</dt><dd style="margin:0"><b>${esc(v[k])}</b></dd>`).join('')}</dl>
      ${tel ? `<a class="btn blue wide" href="tel:${esc(tel)}" style="margin-top:10px;text-decoration:none;text-align:center">📞 Schaden melden</a>` : ''}`
      : `<p class="dg-why" style="margin-top:0"><b>Noch nicht eingetragen.</b> Schau im Ordner oder Online-Banking nach „Hundehaftpflicht“ oder „Tierhalterhaftpflicht“. Die normale Privathaftpflicht zahlt bei Hunden meist nicht.</p>`}
    <button class="btn soft wide" data-a="hundins" style="margin-top:8px">✎ ${has ? 'Ändern' : 'Eintragen'}</button>
    <p class="muted dg-n">Nach einem Vorfall: Namen, Telefon und Versicherung mit dem anderen Besitzer tauschen, Fotos machen.</p>
  </div>`;
}
function insModal() {
  const v = insGet();
  modal(`<h2>📄 Hundehaftpflicht</h2><p class="muted">Bleibt nur auf deinen Geräten.</p>
    ${INS_F.map(([k, t, ph]) => `<label style="display:block;margin:8px 0"><b>${esc(t)}</b><input id="dgi-${k}" type="${k === 'tel' ? 'tel' : 'text'}" value="${esc(v[k] || '')}" placeholder="${esc(ph)}" autocomplete="off" style="display:block;width:100%;box-sizing:border-box;margin-top:4px"></label>`).join('')}
    <div class="row"><button class="btn soft" data-a="close">Abbrechen</button><button class="btn green" data-a="hundinssave">Speichern</button></div>`, '', true);
}
// tap a trick in the overview: the whole trick, all 4 steps with tips (to read ahead)
function trickInfo(id) {
  const tr = trById(id), M = MORE[id]; if (!tr || !M) return;
  const s = trickState()[id].s;
  modal(`<h2>${tr.ic} ${esc(tr.t)}</h2><p class="dg-what"><b>Was ist das?</b> ${esc(M.what)}</p><p class="dg-why"><b>Du brauchst:</b> ${esc(M.need)}</p>
    ${tr.steps.map((x, i) => `<div class="dg-istep${i + 1 === s ? ' now' : ''}"><b>Schritt ${i + 1}: ${esc(STEPS[i])}${i + 1 === s ? ' · ihr seid hier' : ''}</b><p>${esc(x)}</p><ul class="dg-tips">${M.tips[i].map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="dg-fix"><b>Klappt nicht?</b> ${esc(M.fix[i])}</p></div>`).join('')}
    <div class="row"><button class="btn" data-a="close">Schließen</button></div>`, '', true);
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
    ${ws.length ? '' : '<p class="muted dg-n">Nach jeder Runde kurz tippen: Wie war die Leine, wie oft hat er gezogen, wo wart ihr? Daraus sucht die App die nächste Übung aus.</p>'}
    ${calHTML()}
  </div>`;
  h += ladderCard();
  // the tricks at a glance
  const st = trickState(), open = funOpen(st);
  h += `<div class="sec-title">🎓 Tricks <small class="muted">${open ? 'Spaß-Tricks sind offen' : 'Spaß-Tricks kommen, wenn alle nützlichen auf Zuruf klappen'}</small></div><div class="card dg-tricks">
    ${TRICKS.filter(x => open || !x.fun).map(x => `<button class="dg-trow" data-a="hundtinfo" data-tr="${x.id}"><span>${x.ic} <b>${esc(x.t)}</b></span>${trickDone(st[x.id]) ? '<span class="dg-mast">✓ sitzt</span>' : stepDots(st[x.id].s)}</button>`).join('')}
    <p class="muted dg-n">Tippen = alles zum Trick, alle 4 Schritte.</p>
  </div>`;
  h += parkCard();
  h += insCard();
  h += bathCard();
  h += `<div class="sec-title">📜 Gassi-Regeln <small class="muted">sieht auch ${esc(pn())}</small></div><div class="card">${rulesHTML()}</div>`;
  return h;
}

const lastPlace = () => { const w = walks().filter(x => x.p).pop(); return w ? w.p : 1; };
// 📅 the walks as a month calendar (user 2026-11-29): tap a day = its walks (delete, change place) + add a missed one
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function calHTML() {
  const t = today(), mo = ui.dogMonth || t.slice(0, 7), [y, m] = mo.split('-').map(Number);
  const first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), lead = (first.getDay() + 6) % 7, ws = walks();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<span class="dg-cd empty"></span>');
  for (let d = 1; d <= n; d++) {
    const day = ymd(new Date(y, m - 1, d)), on = ws.filter(w => w.day === day), fut = day > t;
    const marks = on.slice(0, 3).map(w => (w.p || 1) === 5 ? '🥾' : LEASH[w.l - 1][1]).join('') + (on.length > 3 ? `<i>+${on.length - 3}</i>` : '');
    cells.push(`<button class="dg-cd${on.length ? ' has' : ''}${day === t ? ' today' : ''}" data-a="hundday" data-d="${day}"${fut ? ' disabled' : ''}><b>${d}</b><span>${marks}</span></button>`);
  }
  const prev = ymd(new Date(y, m - 2, 1)).slice(0, 7), next = ymd(new Date(y, m, 1)).slice(0, 7), cnt = ws.filter(w => w.day.startsWith(mo)).length;
  return `<div class="dg-cal"><div class="dg-calhead"><button class="btn soft" data-a="hundmo" data-m="${prev}">‹</button><b>${C.MONTHS[m - 1]} ${y}</b><button class="btn soft" data-a="hundmo" data-m="${next}"${next > t.slice(0, 7) ? ' disabled' : ''}>›</button></div>
    <div class="dg-calgrid">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(x => `<span class="dg-wd">${x}</span>`).join('')}${cells.join('')}</div>
    <p class="muted dg-n">${cnt === 1 ? 'Eine Runde' : cnt + ' Runden'} im ${C.MONTHS[m - 1]}. Tippe auf einen Tag zum Ansehen, Löschen oder Nachtragen.</p></div>`;
}
function dayModal(day) {
  const on = walks().filter(w => w.day === day), dd = parse(day);
  const row = w => `<div class="dg-wrow"><div><b>${LEASH[w.l - 1][1]} ${esc(LEASH[w.l - 1][2])}</b> · ${esc((DRAGS.find(x => x[0] === w.d) || [0, '?'])[1])} gezogen
      <span class="muted">${new Date(w.ts).getHours()}:${String(new Date(w.ts).getMinutes()).padStart(2, '0')} Uhr</span></div>
    <div class="dg-places">${PLACES.map(([v, ic, x]) => `<button class="dg-pl${v === (w.p || 1) ? ' on' : ''}" data-a="hundwp" data-id="${w.id}" data-v="${v}" title="${esc(x)}">${ic}</button>`).join('')}
      <button class="dg-pl dg-del" data-a="hundwdel" data-id="${w.id}">🗑 Löschen</button></div></div>`;
  modal(`<h2>🐾 ${dd.getDate()}. ${C.MONTHS[dd.getMonth()]}</h2>${on.length ? on.map(row).join('') : '<p class="muted">An diesem Tag keine Runde eingetragen.</p>'}
    <div class="row"><button class="btn soft" data-a="close">Schließen</button><button class="btn blue" data-a="hundadd" data-d="${day}">＋ Runde ${day === today() ? 'eintragen' : 'nachtragen'}</button></div>`, '', true);
}
function walkModal(l) {
  if (!l) return modal(`<h2>🐾 Wie war die Leine?</h2><div class="dg-pick">${LEASH.map(([v, ic, x]) => `<button class="dg-opt" data-a="hundl" data-v="${v}"><span>${ic}</span><b>${esc(x)}</b></button>`).join('')}</div><div class="row"><button class="btn soft" data-a="close">Abbrechen</button></div>`, '', true);
  const pl = ui.dogPlace || lastPlace();
  modal(`<h2>🐾 Wie oft hat er gezogen?</h2><p class="muted">So richtig, mit Zerren. Grob geschätzt reicht.</p>
    <p class="dg-wo"><b>Wo?</b></p><div class="dg-places">${PLACES.map(([v, ic, x]) => `<button class="dg-pl${v === pl ? ' on' : ''}" data-a="hundp" data-l="${l}" data-v="${v}" title="${esc(x)}">${ic} ${esc(x.replace(/ \(.*\)$/, ''))}</button>`).join('')}</div>
    <div class="dg-pick">${DRAGS.map(([v, x]) => `<button class="dg-opt" data-a="hundd" data-l="${l}" data-v="${v}"><b>${esc(x)}</b></button>`).join('')}</div><div class="row"><button class="btn soft" data-a="hundback">← Zurück</button></div>`, '', true);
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
  hundwalk() { ui.dogPlace = 0; ui.dogDay = null; walkModal(0); },
  hundback() { walkModal(0); },
  hundadd(el) { ui.dogPlace = 0; ui.dogDay = el.dataset.d === today() ? null : el.dataset.d; walkModal(0); },
  hundmo(el) { ui.dogMonth = el.dataset.m; render(); },
  hundday(el) { dayModal(el.dataset.d); },
  hundwp(el) { const w = (S.dogWalks || []).find(x => x.id === el.dataset.id); if (!w) return; w.p = +el.dataset.v; commit(); dayModal(w.day); },
  hundwdel(el) {
    const w = (S.dogWalks || []).find(x => x.id === el.dataset.id); if (!w) return;
    S.dogWalks = S.dogWalks.filter(x => x !== w); commit(); dayModal(w.day);
    undoToast('🗑 Runde gelöscht', () => { S.dogWalks = (S.dogWalks || []).concat(w); commit(); });
  },
  hundl(el) { walkModal(+el.dataset.v); },
  hundp(el) { ui.dogPlace = +el.dataset.v; walkModal(+el.dataset.l); },
  hundd(el) {
    const day = ui.dogDay || today(), ts = ui.dogDay ? parse(day).getTime() + 12 * 36e5 : Date.now();   // a missed walk: noon of that day
    const w = { id: 'w' + Date.now().toString(36), day, ts, l: +el.dataset.l, d: +el.dataset.v, p: ui.dogPlace || lastPlace() };
    S.dogWalks = (S.dogWalks || []).concat(w); ui.dogPlace = 0; ui.dogDay = null; closeModal(); commit();
    undoToast(day === today() ? '🐾 Runde eingetragen' : '🐾 Runde nachgetragen', () => { S.dogWalks = S.dogWalks.filter(x => x.id !== w.id); commit(); });
  },
  hundin() { ui.dogIn = today(); render(); },
  hundout() { ui.dogIn = null; render(); },
  hundtr(el) { resModal(el.dataset.tr); },
  hundres(el) {
    if (dogDoneToday()) return closeModal();
    const tr = trById(el.dataset.tr); if (!tr) return;
    const s = trickState()[tr.id].s, stars = capToday() + dogStarsToday() < C.CAP ? 1 : 0;
    S.log.push({ id: 'dog-' + today(), text: '🐕 Trick: ' + tr.t, kind: 'dog', tr: tr.id, step: s, res: +el.dataset.v, day: today(), ts: Date.now(), stars });
    earn(stars); closeModal(); commit();
    const after = trickState()[tr.id];
    undoToast(after.s > s ? `🎉 ${tr.t}: weiter zu Schritt ${after.s}!` : (stars ? '+1 ⭐ ' : '') + '🎓 Trick eingetragen', () => A.hundundo());
  },
  hunddone(el) {
    if (dogDoneToday()) return;
    const ex = exById(el.dataset.ex); if (!ex) return;
    const stars = capToday() + dogStarsToday() < C.CAP ? 1 : 0;
    S.log.push({ id: 'dog-' + today(), text: '🐕 Hundeschule: ' + ex.t, kind: 'dog', ex: ex.id, day: today(), ts: Date.now(), stars });
    earn(stars); floatStar(el, stars ? '+1 ⭐' : '✓'); commit();
  },
  hundundo() {
    const e = dogDoneToday(); if (!e) return;
    S.log = S.log.filter(x => x !== e); S.stars = Math.max(0, S.stars - (e.stars || 0)); S.earned = Math.max(0, S.earned - (e.stars || 0)); commit();
  },
  hundpack() { packModal(); },
  hundbath(el) { const id = el.dataset.v, g = bathGot(); S.dogBath = { got: g.includes(id) ? g.filter(x => x !== id) : g.concat(id), u: Date.now() }; commit(); },
  hundtinfo(el) { trickInfo(el.dataset.tr); },
  hundins() { insModal(); },
  hundinssave() { const v = { u: Date.now() }; for (const [k] of INS_F) { const e = document.getElementById('dgi-' + k); v[k] = e ? e.value.trim().slice(0, 120) : ''; } S.dogIns = v; closeModal(); commit(); },
  hundpk(el) { const i = +el.dataset.v, g = ui.dogPack || []; ui.dogPack = g.includes(i) ? g.filter(x => x !== i) : g.concat(i); packModal(); },
});
