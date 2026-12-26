/* Feste Plan-Vorgaben. Aus den Angaben (Trainingsart, Ziel, Erfahrung, Tage, Minuten, Equipment, Schwerpunkte)
   entsteht immer dasselbe Gerüst: Aufteilung, Länge, Übungszahl, Sätze, Wiederholungen und Übungen aus dem Katalog.
   Claude prüft den Entwurf nur noch und passt ihn bei Beschwerden oder besonderen Wünschen an. */

const EQ_ALLOW = {
  gym: ['gym', 'lh', 'kh', 'kg', 'frei'],
  'gym-hyrox': ['gym', 'lh', 'kh', 'kg', 'frei', 'hyrox'],
  'home-rack': ['lh', 'kh', 'kg', 'band', 'frei'],
  'home-db': ['kh', 'kg', 'band', 'frei'],
  bodyweight: ['kg', 'band', 'frei']
}; // was davon wirklich da ist (Bank, Klimmzugstange, Band …), sagt gear: canDo() in core.js
// Welches Equipment zuerst gewählt wird: Anfänger geführt, Fortgeschrittene frei.
const EQ_PREF = {
  anfaenger: ['gym', 'kh', 'kg', 'band', 'lh', 'frei', 'hyrox'],
  leicht: ['kh', 'gym', 'lh', 'kg', 'band', 'frei', 'hyrox'],
  fortgeschritten: ['lh', 'kh', 'gym', 'kg', 'band', 'frei', 'hyrox'],
  kraft: ['lh', 'kh', 'gym', 'kg', 'band', 'frei', 'hyrox'],
  functional: ['kh', 'kg', 'band', 'gym', 'lh', 'frei', 'hyrox'] // im Zirkel nichts, was man umbauen oder lange einstellen muss
};
const lvlIdx = (level) => (level === 'anfaenger' ? 0 : level === 'leicht' ? 1 : 2);
/* Reihenfolge je Level [Anfänger, leicht, fortgeschritten], wo das Gerät allein nicht reicht: Beim Goblet Squat werden die Arme vor den Beinen müde. */
const LEGS_FIRST = ['Kniebeuge', 'Beinpresse', 'Bulgarian Split Squats', 'Hackenschmidt-Kniebeuge', 'Ausfallschritte (Kurzhantel)'];
const PICK_FIRST = {
  beine: [[], LEGS_FIRST, LEGS_FIRST],
  lat: [['Latzug', 'Latzug Neutralgriff'], ['Latzug', 'Latzug Neutralgriff', 'Einarmiger Latzug'], ['Klimmzüge', 'Latzug', 'Latzug Neutralgriff', 'Einarmiger Latzug']],
  core: [['Bauchmaschine', 'Crunches am Kabel', 'Unterarmstütz (Plank)', 'Dead Bug'], [], []],
  bizeps: [['Kabelcurls', 'Kurzhantel-Curls', 'Scottcurl-Maschine'], [], []],
  trizeps: [['Trizepsdrücken Seil', 'Trizepsmaschine'], [], []]
};
/* Ohne Geräte entscheidet die Variante, wie schwer es wird. Je Level nur, was dazu passt, und nur mit dem, was da ist. Bleibt nichts: Ersatzgruppe */
const KG_PICK = {
  brust: [['Liegestütze erhöht', 'Liegestütze auf den Knien', 'Liegestütze an der Wand'], ['Liegestütze', 'Liegestütze Füße erhöht'], ['Dips', 'Liegestütze Füße erhöht', 'Liegestütze']],
  schulter: [[], ['Pike Push-ups'], ['Pike Push-ups']],
  lat: [['Klimmzüge mit Band', 'Latzug mit Band'], ['Klimmzüge', 'Klimmzüge mit Band', 'Latzug mit Band'], ['Klimmzüge', 'Latzug mit Band']],
  rudern: [['Rudern mit Band', 'Australian Pull-ups', 'Rudern mit Rucksack'], ['Australian Pull-ups', 'Rudern mit Rucksack', 'Rudern mit Band'], ['Australian Pull-ups', 'Rudern mit Rucksack', 'Rudern mit Band']],
  hintere: [['Face Pulls mit Band'], ['Face Pulls mit Band'], ['Face Pulls mit Band']],
  beine: [['Kniebeuge ohne Gewicht', 'Ausfallschritte ohne Gewicht', 'Kniebeuge auf den Stuhl'], ['Bulgarian Split Squats ohne Gewicht', 'Ausfallschritte ohne Gewicht', 'Step-ups', 'Kniebeuge auf den Stuhl'], ['Bulgarian Split Squats ohne Gewicht', 'Ausfallschritte ohne Gewicht', 'Step-ups', 'Kniebeuge auf den Stuhl']],
  strecker: [[], [], ['Sissy Squats']],
  beuger: [['Beinbeuger mit Handtuch'], ['Beinbeuger mit Handtuch'], ['Beinbeuger mit Handtuch', 'Nordic Curls']],
  hinge: [['Superman', 'Kreuzheben einbeinig ohne Gewicht'], ['Kreuzheben einbeinig ohne Gewicht', 'Superman'], ['Kreuzheben einbeinig ohne Gewicht', 'Superman']],
  po: [['Glute Bridge'], ['Glute Bridge einbeinig'], ['Glute Bridge einbeinig']],
  waden: [['Wadenheben stehend'], ['Wadenheben einbeinig', 'Wadenheben stehend'], ['Wadenheben einbeinig', 'Wadenheben stehend']],
  core: [['Unterarmstütz (Plank)', 'Dead Bug', 'Seitstütz', 'Crunches'], ['Beinheben liegend', 'Unterarmstütz (Plank)', 'Seitstütz', 'Crunches'], ['Beinheben liegend', 'Seitstütz', 'Unterarmstütz (Plank)', 'Crunches']]
};
/* Zirkel: Kurzhanteln und alles, was auf der Stelle geht. Man wechselt ohne Pause, da passt kein Umbauen, keine lange Strecke und kein Gerät, das andere brauchen.
   Je Level [Anfänger, leicht, fortgeschritten]. Anfänger starten ohne Sprünge, Geübte bekommen Schwung und Sprünge */
const FUNC_BEINE = ['Goblet Squat', 'Step-ups', 'Kniebeuge auf den Stuhl'], FUNC_PICK = {
  beine: [FUNC_BEINE, ['Goblet Squat', 'Bulgarian Split Squats', 'Step-ups'], ['Goblet Squat', 'Bulgarian Split Squats', 'Step-ups']], lunges: [['Step-ups'], ['Ausfallschritte (Kurzhantel)'], ['Ausfallschritte (Kurzhantel)']],
  brust: [['Flachbank KH', 'Floor Press KH', 'Liegestütze erhöht'], ['Flachbank KH', 'Schrägbankdrücken KH', 'Floor Press KH', 'Liegestütze'], ['Flachbank KH', 'Schrägbankdrücken KH', 'Floor Press KH', 'Liegestütze Füße erhöht']],
  schulter: [['Schulterdrücken KH'], ['Schulterdrücken KH'], ['Schulterdrücken KH']], rudern: [['Einarmiges KH-Rudern', 'Rudern vorgebeugt KH'], ['Einarmiges KH-Rudern', 'Rudern vorgebeugt KH'], ['Einarmiges KH-Rudern', 'Rudern vorgebeugt KH']],
  lat: [['Rudern vorgebeugt KH', 'Einarmiges KH-Rudern'], ['Rudern vorgebeugt KH', 'Einarmiges KH-Rudern'], ['Klimmzüge', 'Rudern vorgebeugt KH']],
  hinge: [['Rumänisches Kreuzheben KH'], ['Rumänisches Kreuzheben KH'], ['Kettlebell Swings', 'Rumänisches Kreuzheben KH']], po: [['Hip Thrust KH', 'Glute Bridge'], ['Hip Thrust KH', 'Glute Bridge einbeinig'], ['Hip Thrust KH', 'Glute Bridge einbeinig']],
  wallballs: [['Schulterdrücken KH', 'Kniebeuge auf den Stuhl'], ['Thrusters KH'], ['Thrusters KH']], burpee: [['Schattenboxen', 'Marschieren auf der Stelle'], ['Burpees', 'Schattenboxen'], ['Box Jumps', 'Burpees', 'Schattenboxen']]
};
const FUNC_REPS = { fit: ['10-12', '12-15'], kraftausdauer: ['15-20', '15-20'], abnehmen: ['12-15', '12-15'] }; // [große Übung, kleine Übung]
/* Mit dem eigenen Körper lässt sich das Gewicht nicht wählen. Die Wiederholungen richten sich deshalb nach Übung und Level, nah am Limit wirken auch 20 bis 30. */
const KG_REPS = {
  'Liegestütze an der Wand': ['10-20', '15-25', '15-30'], 'Liegestütze auf den Knien': ['6-15', '10-20', '15-25'], 'Liegestütze erhöht': ['8-15', '12-25', '15-30'], 'Liegestütze': ['6-12', '10-20', '12-25'], 'Liegestütze Füße erhöht': ['5-10', '8-15', '10-20'], 'Dips': ['5-10', '5-10', '6-12'],
  'Pike Push-ups': ['5-10', '6-12', '8-15'], 'Klimmzüge': ['3-8', '4-8', '6-10'], 'Klimmzüge mit Band': ['4-8', '5-10', '6-10'], 'Negative Klimmzüge': ['3-5', '3-6', '4-6'], 'Australian Pull-ups': ['6-12', '8-15', '10-20'], 'Trizeps-Dips an der Bank': ['8-15', '10-20', '12-25'],
  'Rudern mit Rucksack': ['8-15', '10-20', '12-25'], 'Rudern mit Band': ['10-15', '12-20', '15-25'], 'Latzug mit Band': ['10-15', '12-20', '15-25'], 'Face Pulls mit Band': ['12-20', '15-25', '15-25'],
  'Kniebeuge auf den Stuhl': ['8-15', '12-20', '15-25'], 'Kniebeuge ohne Gewicht': ['12-20', '15-25', '20-30'], 'Step-ups': ['8-12', '10-15', '12-20'], 'Ausfallschritte ohne Gewicht': ['8-15', '12-20', '15-25'], 'Bulgarian Split Squats ohne Gewicht': ['6-12', '8-15', '10-20'], 'Jump Squats': ['5-8', '6-10', '8-12'],
  'Sissy Squats': ['5-10', '6-12', '8-15'], 'Nordic Curls': ['3-6', '3-6', '4-8'], 'Beinbeuger mit Handtuch': ['5-10', '8-12', '10-15'], 'Superman': ['10-15', '12-20', '15-25'], 'Kreuzheben einbeinig ohne Gewicht': ['8-12', '10-15', '12-20'],
  'Glute Bridge': ['12-20', '15-25', '20-30'], 'Glute Bridge einbeinig': ['8-12', '10-15', '12-20'], 'Wadenheben stehend': ['12-20', '15-25', '15-30'], 'Wadenheben einbeinig': ['6-12', '10-15', '12-20'], 'Beinheben liegend': ['8-12', '10-15', '12-20'],
  'Crunches': ['10-20', '15-25', '15-30'], 'Sit-ups': ['8-15', '10-20', '15-25'], 'Russian Twist': ['12-20', '16-30', '20-30']
};
const KG_PLUS = ['Klimmzüge', 'Dips', 'Wadenheben stehend', 'Wadenheben einbeinig', 'Step-ups']; // mit Geräten gibt es dafür Zusatzgewicht, dann gilt der normale Bereich
/* Eigene Wiederholungen oder Zeiten, wo die übliche Vorgabe nicht passt [Anfänger, leicht, fortgeschritten] */
const OWN_REPS = { 'Hyperextensions': ['10-15', '10-15', '10-15'], 'Kettlebell Swings': ['12-15', '12-20', '15-20'], 'Box Jumps': ['5-8', '6-10', '8-12'], 'Seitstütz': ['15-30 s', '20-40 s', '30-45 s'], 'Copenhagen Plank': ['10-15 s', '10-20 s', '15-20 s'], 'Einbeinstand': ['20-30 s', '20-30 s', '30-45 s'], 'Schattenboxen': ['30-45 s', '45-60 s', '60 s'], 'Marschieren auf der Stelle': ['45-60 s', '60 s', '60 s'], 'Crosstrainer': ['2 min', '2 min', '2 min'], 'Treppensteiger': ['1-2 min', '2 min', '2 min'] };
const HOME_ONLY = ['Rudern vorgebeugt KH', 'Trizepsstrecken über Kopf KH', 'Hip Thrust KH', 'Beinbeuger mit Handtuch', 'Wadenheben einbeinig', 'Mountain Climbers', 'Hampelmänner', 'Marschieren auf der Stelle', 'Schattenboxen', 'Rudern mit Rucksack', 'Liegestütze an der Wand', 'Liegestütze auf den Knien', 'Kniebeuge auf den Stuhl', 'Floor Press KH', 'Floor Press (Langhantel)', 'Step-ups', 'Klimmzüge mit Band']; // im Studio gibt es dafür Geräte
const KG_HARD = ['Klimmzüge', 'Klimmzüge mit Band', 'Dips', 'Nordic Curls', 'Pike Push-ups'];
const KG_NOTE = { 'Beinbeuger mit Handtuch': 'Auf glattem Boden, mit einem Handtuch unter den Fersen.', 'Ausfallschritte ohne Gewicht': 'Wiederholungen pro Bein.', 'Bulgarian Split Squats ohne Gewicht': 'Wiederholungen pro Bein.', 'Kreuzheben einbeinig ohne Gewicht': 'Wiederholungen pro Bein.', 'Glute Bridge einbeinig': 'Wiederholungen pro Bein.', 'Wadenheben einbeinig': 'Wiederholungen pro Bein.', 'Step-ups': 'Wiederholungen pro Bein.',
  'Rudern mit Rucksack': 'Rucksack mit Büchern oder Wasserflaschen füllen.', 'Kniebeuge auf den Stuhl': 'Den Stuhl nur kurz antippen, nicht hinsetzen.' };
// Jede Seite einzeln: Die Angabe gilt pro Seite
const TO_AND_FRO = 'Hin und her gehen zählt auch.';
const SIDE_NOTE = { 'Seitstütz': 'Zeit pro Seite.', 'Copenhagen Plank': 'Zeit pro Seite. Zum Lernen das Knie auflegen statt den Fuß.', 'Hüftbeuger-Dehnung': 'Zeit pro Seite.', 'Brustwirbelsäulen-Rotation': 'Zeit pro Seite.', 'Gesäßdehnung im Liegen': 'Zeit pro Seite.', 'Ausfallschritt mit Drehung': 'Zeit pro Seite.', 'Beinrückseiten-Dehnung': 'Zeit pro Seite.', 'Wadendehnung an der Wand': 'Zeit pro Seite.', 'Nackendehnung': 'Zeit pro Seite.', 'Suitcase Carry': 'Strecke pro Seite.', Einbeinstand: 'Zeit pro Seite. Stell dich neben etwas, an dem du dich festhalten kannst.' };
// Einarmig oder einbeinig mit Wiederholungen: Die Zahl gilt für jede Seite, der Satz dauert länger
const ONE_SIDE = { 'Einarmiger Latzug': 'Arm', 'Einarmiges Kabelrudern': 'Arm', 'Einarmiges KH-Rudern': 'Arm', 'Außenrotation am Kabel': 'Arm', 'Trizeps-Kickbacks KH': 'Arm', 'Ausfallschritte (Kurzhantel)': 'Bein', 'Ausfallschritte ohne Gewicht': 'Bein', 'Step-ups': 'Bein', 'Bulgarian Split Squats': 'Bein', 'Bulgarian Split Squats ohne Gewicht': 'Bein', 'Kreuzheben einbeinig ohne Gewicht': 'Bein', 'Glute Bridge einbeinig': 'Bein', 'Wadenheben einbeinig': 'Bein', 'Kabel-Kickbacks': 'Bein', 'Dead Bug': 'Seite', 'Pallof Press': 'Seite' };
// Ausdauer ohne Geräte. Nur zuhause im Zirkel, im Studio gibt es dafür Geräte. Anfänger ohne Sprünge
const HOME_CARDIO = ['Mountain Climbers', 'Hampelmänner', 'Marschieren auf der Stelle', 'Schattenboxen'], HOME_CARDIO_PICK = [['Marschieren auf der Stelle', 'Schattenboxen'], ['Mountain Climbers', 'Hampelmänner', 'Schattenboxen'], ['Mountain Climbers', 'Hampelmänner', 'Schattenboxen']];

/* ---------- Beschwerden: Was fällt weg, was tritt an die Stelle ---------- */
const careOf = (f) => (f && Array.isArray(f.care) ? f.care : []);
/* Wer ab 60 neu anfängt: geführte Geräte statt freier schwerer Übungen, dazu am Ende eine Übung fürs Gleichgewicht. Läuft wie eine Beschwerde mit dem Namen „alter“ mit */
const oldStart = (f) => planLevel(f) === 'anfaenger' && (num(f.age) || about().age || 0) >= 60;
const withAge = (f) => (f && oldStart(f) && !careOf(f).includes('alter') ? Object.assign({}, f, { care: careOf(f).concat('alter') }) : f);
const steadyEx = (sets) => ({ name: 'Einbeinstand', mode: 'zeit', sets: sets || 2, reps: '20-30 s', rpe: 5, rest: 30, ss: false, notes: SIDE_NOTE.Einbeinstand, alt: [], role: 'balance' });
const ageNote = (f) => (!oldStart(f) || careOf(f).includes('beine') || !['bodybuilding', 'kraft', 'mobility'].includes(f.type) ? '' : `${f.type !== 'mobility' && /^gym/.test(f.equipment || 'gym') ? 'Am Anfang trainierst du vor allem an geführten Geräten. ' : ''}Am Ende jedes Trainings steht eine Übung fürs Gleichgewicht, sie hilft gegen Stürze.`);
const CARE_SOFT = ['schonend', 'herz', 'schwanger'], isSoft = (f) => careOf(f).some((c) => CARE_SOFT.includes(c)); // bleibt immer weit weg vom Limit
/* g = ganze Gruppen, n = einzelne Übungen. Die Liste ist mit Absicht vorsichtig: Übungen, die diese Stelle stark belasten, werden ersetzt.
   Wer damit gut klarkommt, kann jede davon über die Suche wieder hineinnehmen. */
const CARE_OFF = {
  knie: { g: ['lunges', 'burpee', 'wallballs'], n: /split squat|ausfallschritt|sissy|front squat|hackenschmidt|jump|step-ups|wandsitz|tiefe hocke|90\/90|nordic|^kniebeuge( ohne gewicht)?$|smith|beinstrecker|mountain climbers|hampelm|seilspring|treppen/i },
  schulter: { g: ['schulter', 'wallballs'], n: /dips|bankdrücken|pike|french press|overhead|über kopf|aufrecht|klimmzüge|hängendes|überzüge|schulterkreisen|battle|slam|schrägbank-brust|kobra/i },
  ruecken: { g: ['sledpull', 'wallballs', 'burpee'], n: /kreuzheben|good morning|rack pull|swings|vorgebeugt|t-bar|^kniebeuge$|front squat|hackenschmidt|military|crunch|bauchmaschine|sit-up|russian|superman|hyperext|rucksack|slam|landmine|wheel|beinheben|kobra|suitcase|sandbag|trap-bar/i },
  beine: { g: ['beine', 'strecker', 'beuger', 'hinge', 'po', 'waden', 'adduktoren', 'lunges', 'sledpush', 'burpee', 'wallballs', 'laufen', 'carry'], n: /radfahren|spinning|assault|crosstrainer|treppen|rudergerät|mountain|hampelm|seilspring|marschieren|beinheben|stütz|dead bug|wheel|copenhagen|vorgebeugt|military|einarmiges kh|t-bar|liegestütz|dips|klimmz|pull-ups|einlaufen|einrollen|einrudern/i },
  schwanger: { g: ['burpee'], n: /crunch|bauchmaschine|sit-up|russian|superman|beinheben|wheel|kobra|jump|dips|t-bar|brustauflage|hyperext|good morning|rack pull|liegend|(bankdrücken|kreuzheben) \(lang|hampelm|seilspring|mountain|stütz \(plank|slam/i },
  herz: { g: ['burpee'], n: /stütz|plank|wandsitz|hängendes|(bankdrücken|kreuzheben) \(lang|^kniebeuge$|klimmzüge$|dips|front squat|jump|hampelm|seilspring|mountain|assault|battle/i },
  schonend: { g: [], n: /jump|sissy|nordic|copenhagen/i },
  alter: { g: ['burpee', 'sledpush', 'sledpull'], n: /hackenschmidt|kreuzheben|good morning|rack pull|swings|split squat|ausfallschritt|walking|step-ups|sissy|nordic|copenhagen|jump|dips|smith|^kniebeuge$|front squat|vorgebeugt|t-bar|hyperext|superman|(bankdrücken|press) \(lang|liegend \(kh|french press|pike|wheel|hängendes|handtuch|tiefe hocke|kobra|seitstütz/i }
};
const careOk = (e, f) => !careOf(f).some((c) => { const o = CARE_OFF[c]; return o && (o.g.includes(e.g) || o.n.test(e.n)); });
/* Sprünge: nichts für den Anfang, bei Beschwerden und bei hohem Körpergewicht (BMI ab 35) */
function noJump(f, level) {
  if (level === 'anfaenger' || careOf(f).length) return true;
  const a = about(); return !!(a.weight && a.height) && bmiOf(a.weight, a.height) >= 35;
}
const MAIN_LIFTS = ['Kniebeuge', 'Bankdrücken (Langhantel)', 'Kreuzheben (Langhantel)', 'Trap-Bar-Kreuzheben', 'Military Press (Langhantel)'];
// Gibt es für eine Muskelgruppe mit dem Equipment keine Übung, wird diese Gruppe genommen.
const SLOT_FALLBACK = { lat: ['rudern'], hintere: ['rudern'], seitheben: ['schulter'], strecker: ['beine'], beuger: ['hinge'], po: ['hinge'], adduktoren: ['po'], trizeps: ['brust'], bizeps: ['rudern'], skierg: ['cardio', 'rudern'], cardio: ['laufen'], sledpull: ['rudern'], sledpush: ['beine'], carry: ['core'], wallballs: ['beine'], lunges: ['beine'], burpee: ['cardio'], nacken: ['hintere'] };
// Fallen wegen Beschwerden ganze Gruppen weg, kommt das dafür
const CARE_FALLBACK = { schulter: ['seitheben', 'hintere'], hinge: ['beuger', 'po'], beine: ['po', 'beuger'], strecker: ['beine'], rudern: ['hintere', 'lat'], burpee: ['cardio', 'core'], wallballs: ['beine', 'core'], lunges: ['beine', 'po'], sledpull: ['rudern', 'lat'], core: [] };
// Gruppen, die standardmäßig als Isolationsübung gefüllt werden.
const ISO_DEFAULT = ['seitheben', 'hintere', 'bizeps', 'trizeps', 'strecker', 'beuger', 'waden', 'adduktoren'];
// Strecke, wenn eine Übung nach Strecke erfasst wird, die Vorlage aber Wiederholungen vorsieht.
const DIST_DEFAULT = { carry: '40 m', lunges: '20 m', sledpush: '25 m', sledpull: '25 m', burpee: '20 m', laufen: '500 m', cardio: '500 m', skierg: '500 m', wallballs: '20 m' };
const FOCUS_GROUPS = { 'Brust': ['brust'], 'Rücken': ['rudern', 'lat'], 'Schultern': ['seitheben', 'schulter'], 'Arme': ['bizeps', 'trizeps'], 'Bauch & Core': ['core'], 'Beine': ['beine', 'strecker', 'beuger'], 'Po': ['po', 'hinge'], 'Haltung': ['hintere', 'rudern'] };
/* Schwerpunkt: Jeder dieser Muskeln bekommt mindestens zwei, besser drei Sätze pro Woche mehr (focusUp) */
const FOCUS_MUSCLE = { 'Brust': ['brust'], 'Rücken': ['ruecken'], 'Schultern': ['schultern', 'hinten'], 'Arme': ['bizeps', 'trizeps'], 'Bauch & Core': ['core'], 'Beine': ['quads', 'hams'], 'Po': ['po'], 'Haltung': ['hinten', 'ruecken'] };
const FOCUS_SLOT = { brust: 'brust', ruecken: 'rudern', schultern: 'seitheben', hinten: 'hintere', bizeps: 'bizeps', trizeps: 'trizeps', core: 'core', quads: 'beine', hams: 'beuger', po: 'po' };
const COUNT_BY_MIN = { 20: 3, 30: 4, 45: 5, 60: 6, 75: 7, 90: 8, 120: 8 };

/* ---------- Tagesvorlagen (Krafttraining) ---------- */
const DAY_T = {
  gkA: ['Ganzkörper', ['beine', 'brust', 'rudern', 'hinge', 'seitheben', 'trizeps', 'bizeps', 'core']],
  gkB: ['Ganzkörper', ['hinge', 'schulter', 'lat', 'beine', 'brust:iso', 'hintere', 'core', 'waden']],
  // Drei Tage mit etwas Erfahrung: Oberkörper, Unterkörper, Ganzkörper. So kommt jeder Muskel zweimal pro Woche dran
  ok3: ['Oberkörper', ['brust', 'rudern', 'schulter', 'lat', 'trizeps', 'bizeps', 'seitheben', 'hintere']],
  uk3: ['Unterkörper', ['beine', 'hinge', 'beuger', 'strecker', 'waden', 'po', 'core', 'adduktoren']],
  gk3: ['Ganzkörper', ['beine', 'brust', 'lat', 'po', 'rudern', 'seitheben', 'beuger', 'trizeps']],
  // Ohne Beine
  obA: ['Oberkörper', ['brust', 'rudern', 'schulter', 'lat', 'trizeps', 'bizeps', 'hintere', 'core']],
  obB: ['Oberkörper', ['lat', 'brust', 'rudern', 'seitheben', 'bizeps', 'trizeps', 'core', 'brust:iso']],
  obK: ['Kraft', ['brust:main', 'rudern', 'schulter:main', 'lat', 'trizeps', 'bizeps', 'core', 'hintere']],
  fO: ['Zirkel', ['brust', 'rudern', 'cardio', 'schulter', 'lat', 'bizeps', 'core', 'trizeps']],
  // Ruhige Tage zwischen den harten, siehe easyDay
  locker: ['Locker', []], beweglich: ['Beweglich', []],
  gkC: ['Ganzkörper', ['beine', 'rudern', 'brust', 'po', 'lat', 'seitheben', 'bizeps', 'trizeps']],
  push: ['Push', ['brust', 'schulter', 'brust', 'seitheben', 'trizeps', 'brust:iso', 'trizeps', 'core']],
  pull: ['Pull', ['lat', 'rudern', 'rudern', 'hintere', 'bizeps', 'lat:iso', 'bizeps', 'core']],
  beine: ['Beine', ['beine', 'hinge', 'beine', 'strecker', 'beuger', 'waden', 'po', 'core']],
  ok: ['Oberkörper', ['brust', 'rudern', 'schulter', 'lat', 'seitheben', 'trizeps', 'bizeps', 'hintere']],
  // Zwei Oberkörper-Tage: Brust und Rücken je zweimal pro Tag, einmal mit Drücken und einmal mit Ziehen zuerst
  okA: ['Oberkörper', ['brust', 'rudern', 'schulter', 'lat', 'brust:iso', 'trizeps', 'bizeps', 'seitheben']],
  okB: ['Oberkörper', ['lat', 'brust', 'rudern', 'brust', 'seitheben', 'bizeps', 'trizeps', 'hintere']],
  uk: ['Unterkörper', ['beine', 'hinge', 'strecker', 'beuger', 'po', 'waden', 'adduktoren', 'core']],
  // Zweiter Beintag der Woche: Heben zuerst, Waden früher
  ukB: ['Unterkörper', ['hinge', 'beine', 'waden', 'beuger', 'strecker', 'po', 'adduktoren', 'core']],
  beineB: ['Beine', ['hinge', 'beine', 'waden', 'beuger', 'strecker', 'po', 'beine', 'core']],
  kA: ['Kraft A', ['beine:main', 'brust:main', 'rudern', 'beuger', 'trizeps', 'core', 'hintere', 'waden']],
  kB: ['Kraft B', ['hinge:main', 'schulter:main', 'lat', 'beine', 'bizeps', 'core', 'rudern', 'seitheben']],
  kC: ['Kraft C', ['beine:main', 'brust:main', 'rudern', 'hinge', 'hintere', 'core', 'trizeps', 'bizeps']],
  kSq: ['Kniebeuge', ['beine:main', 'beine', 'beuger', 'po', 'waden', 'core', 'adduktoren', 'strecker']],
  kBp: ['Bankdrücken', ['brust:main', 'lat', 'schulter', 'rudern', 'trizeps', 'hintere', 'bizeps', 'core']],
  kDl: ['Kreuzheben', ['hinge:main', 'beine', 'rudern', 'beuger', 'po', 'core', 'waden', 'lat']],
  // Bei genau vier Tagen kommen Kniebeuge und Bankdrücken hier ein zweites Mal dran, etwas leichter: Kraft wächst besser mit zwei Einheiten pro Woche
  kDl2: ['Kreuzheben', ['hinge:main', 'beine:zwei', 'rudern', 'beuger', 'po', 'core', 'waden', 'lat']],
  kOhp2: ['Schulterdrücken', ['schulter:main', 'brust:zwei', 'lat', 'rudern', 'seitheben', 'trizeps', 'bizeps', 'hintere']],
  kOhp: ['Schulterdrücken', ['schulter:main', 'brust', 'lat', 'rudern', 'seitheben', 'trizeps', 'bizeps', 'hintere']],
  // Einmal pro Woche: alle drei schweren Übungen an einem Tag
  k1: ['Kraft', ['beine:main', 'brust:main', 'hinge:zwei', 'rudern', 'core', 'trizeps', 'hintere', 'waden']],
  // Powerlifting: Schulterdrücken ist hier Zusatzübung, dafür kommt Bankdrücken öfter dran
  kPl: ['Kraft B', ['hinge:main', 'brust:zwei', 'lat', 'schulter', 'bizeps', 'core', 'rudern', 'seitheben']],
  kPl2: ['Kraft B', ['hinge:main', 'schulter', 'lat', 'beine', 'bizeps', 'core', 'rudern', 'seitheben']],
  kBp2: ['Bankdrücken', ['brust:zwei', 'schulter', 'rudern', 'lat', 'trizeps', 'seitheben', 'bizeps', 'hintere']],
  // Ohne Pause dazwischen: Nacheinander kommen immer andere Muskeln dran, und die Beine höchstens zweimal pro Runde
  fA: ['Zirkel', ['beine', 'brust', 'rudern', 'cardio', 'hinge', 'wallballs', 'core', 'carry']],
  fB: ['Zirkel', ['lunges', 'schulter', 'lat', 'burpee', 'po', 'core', 'cardio', 'carry']],
  fC: ['Zirkel', ['hinge', 'brust', 'rudern', 'cardio', 'beine', 'schulter', 'core', 'burpee']]
};
/* Manche Ziele tauschen den Inhalt eines Tages. Körper formen: Schultern, Rücken und Po früher am Tag, so viele Übungen wie sonst.
   Allgemeine Kraft: dazu Tragen und Ausfallschritte, beides hilft im Alltag. Bei Muskelaufbau und Definition ist der Plan mit Absicht gleich:
   Schweres Training hält beim Abnehmen die Muskeln, das Fett geht über die Ernährung weg. */
const GOAL_DAY = {
  form: {
    gkA: ['beine', 'brust', 'rudern', 'po', 'seitheben', 'bizeps', 'trizeps', 'core'], gkB: ['hinge', 'schulter', 'lat', 'beine', 'seitheben', 'hintere', 'core', 'waden'], gkC: ['beine', 'rudern', 'brust', 'po', 'seitheben', 'lat', 'bizeps', 'trizeps'],
    push: ['schulter', 'brust', 'seitheben', 'brust', 'trizeps', 'seitheben', 'trizeps', 'core'], pull: ['lat', 'rudern', 'hintere', 'rudern', 'bizeps', 'lat:iso', 'bizeps', 'core'], beine: ['beine', 'po', 'hinge', 'beuger', 'strecker', 'waden', 'beine', 'core'],
    okA: ['brust', 'rudern', 'schulter', 'lat', 'seitheben', 'brust:iso', 'trizeps', 'bizeps'], okB: ['lat', 'brust', 'rudern', 'seitheben', 'hintere', 'bizeps', 'trizeps', 'brust'], ok: ['rudern', 'schulter', 'lat', 'brust', 'seitheben', 'hintere', 'bizeps', 'trizeps'], uk: ['beine', 'po', 'hinge', 'beuger', 'strecker', 'waden', 'adduktoren', 'core']
  },
  allkraft: {
    kA: ['beine:main', 'brust:main', 'rudern', 'lunges', 'core', 'trizeps', 'hintere', 'waden'], kB: ['hinge:main', 'schulter:main', 'lat', 'carry', 'core', 'beine', 'bizeps', 'rudern'], kC: ['beine:main', 'brust:main', 'rudern', 'hinge', 'carry', 'core', 'trizeps', 'bizeps'],
    kSq: ['beine:main', 'lunges', 'beuger', 'po', 'waden', 'core', 'adduktoren', 'strecker'], kDl: ['hinge:main', 'beine', 'rudern', 'carry', 'po', 'core', 'waden', 'lat'], kDl2: ['hinge:main', 'beine:zwei', 'rudern', 'carry', 'po', 'core', 'waden', 'lat']
  }
};
/* Bei höchstens 45 Minuten passen nur fünf Übungen: eine Brustübung weniger, dafür Arme */
const SHORT_DAY = { okA: ['brust', 'rudern', 'schulter', 'lat', 'trizeps', 'bizeps', 'brust:iso', 'seitheben'], okB: ['lat', 'brust', 'rudern', 'seitheben', 'bizeps', 'trizeps', 'brust', 'hintere'], ok: ['brust', 'rudern', 'schulter', 'lat', 'bizeps', 'trizeps', 'seitheben', 'hintere'], gkC: ['beine', 'rudern', 'brust', 'po', 'bizeps', 'trizeps', 'lat', 'seitheben'], gk3: ['beine', 'brust', 'lat', 'po', 'trizeps', 'bizeps', 'rudern', 'seitheben'] };
const dayT = (k, goal, minutes) => (GOAL_DAY[goal] || {})[k] || (minutes <= 45 && SHORT_DAY[k]) || DAY_T[k][1];
const SPLITS = {
  // Ohne Geräte fehlen Zugübungen für eigene Rückentage, deshalb immer Ganzkörper.
  bodybuilding: (n, lvl, eq, goal, legs) => goal === 'gesund' ? HEALTHY[n].map((k) => (!legs && k.startsWith('gk') ? { gkA: 'obA', gkB: 'obB', gkC: 'obA' }[k] : k)) : !legs ? ['obA', 'obB', 'obA', 'obB', 'obA', 'obB'].slice(0, n)
    : eq === 'bodyweight' ? ['gkA', 'gkB', 'gkC', 'gkA', 'gkB', 'gkC'].slice(0, n) : ({ 1: ['gkA'], 2: ['gkA', 'gkB'], 3: lvl === 'anfaenger' ? ['gkA', 'gkB', 'gkC'] : ['ok3', 'uk3', 'gk3'], 4: ['okA', 'uk', 'okB', 'ukB'], 5: ['push', 'pull', 'beine', 'ok', 'ukB'], 6: ['push', 'pull', 'beine', 'push', 'pull', 'beineB'] })[n],
  kraft: (n, lvl, eq, goal, legs) => !legs ? ['obK', 'obB', 'obK', 'obB', 'obK', 'obB'].slice(0, n) : (goal === 'powerlifting' ? { 1: ['k1'], 2: ['kA', 'kPl'], 3: ['kA', 'kPl', 'kC'], 4: ['kSq', 'kBp', 'kDl2', 'kBp2'], 5: ['kSq', 'kBp', 'kDl', 'kBp2', 'kA'], 6: ['kSq', 'kBp', 'kDl', 'kBp2', 'kA', 'kPl2'] } : { 1: ['k1'], 2: ['kA', 'kB'], 3: ['kA', 'kB', 'kC'], 4: ['kSq', 'kBp', 'kDl2', 'kOhp2'], 5: ['kSq', 'kBp', 'kDl', 'kOhp', 'kA'], 6: ['kSq', 'kBp', 'kDl', 'kOhp', 'kA', 'kB'] })[n],
  // Ab dem vierten Tag (Geübte ab dem fünften) sind ruhige Tage dazwischen: Jeden Tag ein harter Zirkel lässt keine Erholung zu
  functional: (n, lvl, eq, goal, legs) => (n < 4 ? ['fA', 'fB', 'fC'].slice(0, n) : lvl === 'fortgeschritten' ? { 4: ['fA', 'fB', 'fC', 'fA'], 5: ['fA', 'fB', 'locker', 'fC', 'fA'], 6: ['fA', 'fB', 'locker', 'fC', 'fA', 'beweglich'] }[n]
    : { 4: ['fA', 'fB', 'locker', 'fC'], 5: ['fA', 'locker', 'fB', 'beweglich', 'fC'], 6: ['fA', 'locker', 'fB', 'beweglich', 'fC', 'locker'] }[n]).map((k) => (legs || !/^f/.test(k) ? k : 'fO'))
};
/* Gesund und fit: zwei- bis dreimal Kraft für den ganzen Körper, dazwischen lockere Ausdauer und Beweglichkeit. So empfiehlt es auch die WHO (2 Tage Kraft, 150 Minuten Ausdauer) */
const HEALTHY = { 1: ['gkA'], 2: ['gkA', 'gkB'], 3: ['gkA', 'gkB', 'gkC'], 4: ['gkA', 'locker', 'gkB', 'beweglich'], 5: ['gkA', 'locker', 'gkB', 'beweglich', 'gkC'], 6: ['gkA', 'locker', 'gkB', 'locker', 'gkC', 'beweglich'] };
const SPLIT_NAME = {
  bodybuilding: (n, lvl, eq, goal, legs) => !legs ? 'Oberkörper' : goal === 'gesund' ? 'Gesund und fit' : eq === 'bodyweight' && n > 3 ? 'Ganzkörper ohne Geräte' : ({ 1: 'Ganzkörper', 2: 'Ganzkörper A/B', 3: lvl === 'anfaenger' || eq === 'bodyweight' ? 'Ganzkörper A/B/C' : 'Ober-/Unter-/Ganzkörper', 4: 'Oberkörper/Unterkörper', 5: 'Push/Pull/Beine + Ober/Unter', 6: 'Push/Pull/Beine 2×' })[n],
  kraft: (n, lvl, eq, goal, legs) => (!legs ? 'Kraft Oberkörper' : n <= 3 ? 'Kraft Ganzkörper' : 'Kraft nach Grundübungen'),
  functional: (n, lvl, eq, goal, legs) => (legs ? 'Functional Zirkel' : 'Zirkel Oberkörper')
};

/* ---------- Übungsauswahl ---------- */
const byName = (names, ok) => names.map((n) => CAT.exercises.find((e) => e.n === n)).filter((e) => e && ok(e));
function slotList(group, want, ctx) {
  const L = lvlIdx(ctx.level), home = isHome(ctx.equipment), jumps = ctx.type === 'hyrox' || !ctx.noJump;
  const ok = (e) => canDo(e, ctx) && careOk(e, ctx) && (jumps || !e.j); // am Ort machbar, passt zu den Beschwerden
  if (ctx.equipment === 'bodyweight' && KG_PICK[group]) return byName(KG_PICK[group][L], ok);
  if (ctx.type === 'functional' && FUNC_PICK[group]) { const l = byName(FUNC_PICK[group][L], ok); if (l.length) return l; }
  if (ctx.type === 'functional' && group === 'cardio') { const l = byName(careOf(ctx).includes('beine') ? ['Armkurbel-Ergometer', 'Battle Ropes', 'Schattenboxen'] : home ? HOME_CARDIO_PICK[L] : [], ok); if (l.length) return l; }
  let list = CAT.exercises.filter((e) => e.g === group && !e.x && ok(e) && !(home ? [] : HOME_ONLY).includes(e.n) && !(group === 'cardio' && e.e === 'frei') && !(ctx.type === 'hyrox' && (HOME_CARDIO.includes(e.n) || (home && e.n === 'Bergsprints'))));
  if (!want && ISO_DEFAULT.includes(group)) want = 'iso';
  let iso = [];
  if (want === 'iso') { iso = list.filter((e) => e.i); if (iso.length) list = iso; }
  else if (group !== 'core') { const comp = list.filter((e) => !e.i); if (comp.length) list = comp; }
  // Anfänger bekommen nie eine anspruchsvolle Übung: Bleibt nichts übrig, nimmt pickSlot die Ersatzgruppe.
  // Anspruchsvolle Isolation (Nordic Curls, Sissy Squats) nur für Fortgeschrittene und nur, wenn es keine Maschine gibt.
  const easy = list.filter((e) => !e.d);
  if (!L || (iso.length && (L === 1 || easy.length))) list = easy;
  else if (L === 1 && want !== 'main' && want !== 'zwei' && easy.length) list = easy;
  const pref = ctx.pref, front = (names) => { const f = names.map((n) => list.find((e) => e.n === n)).filter(Boolean); list = f.concat(list.filter((e) => !f.includes(e))); };
  if (pref) list = list.map((e, i) => ({ e, i })).sort((a, b) => (pref.indexOf(a.e.e) - pref.indexOf(b.e.e)) || (a.i - b.i)).map((x) => x.e);
  if (PICK_FIRST[group] && pref && !(ctx.type === 'functional' && group !== 'lat')) front(PICK_FIRST[group][L]);
  if (want === 'main' || want === 'zwei') front(MAIN_LIFTS);
  return list;
}
/* Fast dieselbe Bewegung, nur anderes Gerät: nicht zweimal am selben Tag, solange es etwas anderes gibt */
const SAME_MOVE = [['Langhantel-Curls', 'SZ-Curls', 'Kurzhantel-Curls'], ['Bankdrücken (Langhantel)', 'Flachbank KH', 'Brustpresse Maschine', 'Floor Press KH', 'Floor Press (Langhantel)'],
  ['Goblet Squat', 'Kniebeuge ohne Gewicht', 'Kniebeuge auf den Stuhl'], ['Bulgarian Split Squats', 'Ausfallschritte (Kurzhantel)', 'Step-ups', 'Walking Lunges KH'], ['Rudern vorgebeugt KH', 'Einarmiges KH-Rudern', 'Rudern mit Rucksack'],
  ['Seitheben KH', 'Seitheben Kabel', 'Seitheben Maschine'],
  ['Schrägbankdrücken (Langhantel)', 'Schrägbankdrücken KH', 'Schrägbank-Brustpresse Maschine'], ['Hip Thrust', 'Hip Thrust KH', 'Hip Thrust Maschine']];
/* slot = Gruppe, dazu :main (Hauptübung), :zwei (Hauptübung ein zweites Mal in der Woche) oder :iso. name = diese Übung, wenn sie frei ist */
function pickSlot(slot, ctx, name) {
  const [group, want] = slot.split(':');
  const groups = [group].concat(careOf(ctx).length ? CARE_FALLBACK[group] || [] : [], SLOT_FALLBACK[group] || [], ctx.type === 'functional' && group === 'schulter' ? ['brust'] : []);
  for (const g of groups) {
    const list = slotList(g, want, ctx);
    if (!list.length) continue;
    const free = list.filter((e) => !ctx.dayUsed.has(e.n));
    if (!free.length) continue;
    // Hauptübungen dürfen sich über die Woche wiederholen, alle anderen möglichst nicht. Wo es Gewichte gibt,
    // kommt aber lieber dieselbe Übung noch einmal als eine, die man nicht schwerer machen kann.
    const loaded = (e) => (e.e !== 'kg' || KG_PLUS.includes(e.n) || (e.n === 'Klimmzüge mit Band' && ctx.level !== 'anfaenger')) && !(e.n === 'Goblet Squat' && ctx.level !== 'anfaenger'), any = ctx.type === 'functional' || !free.some(loaded);
    const fresh = want === 'main' || want === 'zwei' || g === 'laufen' ? free : free.filter((e) => !ctx.used.has(e.n) && (any || loaded(e)));
    // In Woche B ist oft schon alles benutzt: dann wenigstens etwas anderes als am selben Tag in Woche A
    const else_ = ctx.avoid ? free.filter((e) => !ctx.avoid.has(e.n)) : [], pool = fresh.length ? fresh : else_.length ? else_ : free, other = (x) => !SAME_MOVE.some((t) => t.includes(x.n) && t.some((n) => ctx.dayUsed.has(n)));
    const best = (x) => other(x) && (any || loaded(x)), iso = () => { const l = want ? [] : slotList(g, 'iso', ctx).filter((x) => x.i && !ctx.dayUsed.has(x.n)); return l.find((x) => !ctx.used.has(x.n)) || l[0]; };
    const e = (name && free.find((x) => x.n === name)) || pool.find(best) || free.find(best) || iso() || pool.find(other) || free.find(other) || pool[0];
    ctx.used.add(e.n); ctx.dayUsed.add(e.n);
    const alts = list.filter((x) => x !== e).map((x) => x.n).slice(0, 4);
    return { e, want, alts };
  }
  return null;
}

/* ---------- Sätze, Wiederholungen, Intensität ---------- */
function dose(type, level, role, e, mode, ctx, goal) {
  const L = lvlIdx(level), eq = ctx.equipment, d = doseBase(type, L, role, e, mode, goal), own = ['kg', 'band'].includes(e.e) && mode === 'kraft' && KG_REPS[e.n], soft = isSoft(ctx);
  if (goal === 'gesund' && mode === 'kraft') Object.assign(d, { sets: L ? 3 : 2, reps: role === 'comp' ? '10-15' : '12-15', rpe: 7, rest: role === 'comp' ? 90 : 60 });
  // Schonend: mehr Wiederholungen mit weniger Gewicht, nie nah am Limit
  if (soft) { d.sets = Math.min(L ? 3 : 2, d.sets); d.rpe = Math.min(7, d.rpe); if (mode === 'kraft' && type !== 'functional') { d.reps = role === 'core' ? d.reps : '10-15'; d.rest = Math.min(120, d.rest); } }
  if (SIDE_NOTE[e.n]) d.notes = SIDE_NOTE[e.n];
  if (OWN_REPS[e.n]) { d.reps = OWN_REPS[e.n][L]; d.notes = d.notes || ''; }
  if (e.e === 'band') d.notes = 'Schreib dir die Stärke des Bands in deine Notiz.';
  if (own) d.notes = d.notes || KG_NOTE[e.n] || '';
  if (careOf(ctx).includes('knie') && ['beine', 'strecker'].includes(e.g)) d.notes = [d.notes, 'Nur so tief, wie es ohne Schmerz geht.'].filter(Boolean).join(' ');
  if (!own || (eq !== 'bodyweight' && KG_PLUS.includes(e.n) && type !== 'functional')) return d; // im Zirkel hängt sich niemand Gewicht um
  d.reps = own[L];
  if (type !== 'functional' && role === 'comp') d.rest = KG_HARD.includes(e.n) ? 120 : 90;
  return d;
}
function doseBase(type, L, role, e, mode, goal) {
  const heavyFree = e.e === 'lh' || e.e === 'kh';
  if (mode === 'zeit') return { sets: L ? 3 : 2, reps: L === 2 ? '45-60 s' : '30-45 s', rpe: 7, rest: 60 };
  if (role === 'core') return { sets: L ? 3 : 2, reps: '10-15', rpe: 8, rest: 60 };
  if (type === 'functional') return { sets: 3, reps: (FUNC_REPS[goal] || FUNC_REPS.fit)[role === 'iso' ? 1 : 0], rpe: 8, rest: 45 };
  if (type === 'kraft') {
    if (role === 'zwei') return { sets: 3, reps: e.e === 'lh' ? '5-8' : '6-10', rpe: 8, rest: 150 };
    if (role === 'main' && goal === 'allkraft') return { sets: L ? 4 : 3, reps: L ? '5-8' : '6-8', rpe: 8, rest: 150 }; // stark im Alltag: schwer, aber keine Fast-Maximalversuche
    if (role === 'main' && e.e !== 'lh') return { sets: L ? 4 : 3, reps: '5-8', rpe: 8, rest: 150 }; // 3 bis 5 schwere Wiederholungen gehen nur mit der Langhantel
    if (role === 'main') return [{ sets: 3, reps: '5', rpe: 8, rest: 180 }, { sets: 4, reps: '4-6', rpe: 8, rest: 180 }, { sets: 5, reps: '3-5', rpe: 8, rest: 180 }][L];
    if (role === 'iso') return { sets: 3, reps: '10-12', rpe: 8, rest: 75 };
    return { sets: 3, reps: '6-10', rpe: 8, rest: heavyFree ? 150 : 120 };
  }
  // Bodybuilding
  if (role === 'iso') return { sets: L ? 3 : 2, reps: L ? '10-15' : '12-15', rpe: L === 2 ? 9 : 8, rest: 75 };
  return { sets: L === 2 ? 4 : 3, reps: L ? '6-10' : '10-12', rpe: 8, rest: heavyFree ? 150 : 120 };
}
/* ---------- Dauer: der Tag soll in die gewählte Zeit passen ---------- */
// Sekunden pro Meter: Laufen und Geräte etwa 6 Minuten pro km, Rad, Rudern und Schwimmen eigenes Tempo.
const secPerM = (n) => (/wechsel/i.test(n) ? 0.57 : isWalk(n) ? 0.6 : isBike(n) ? 0.15 : /armkurbel/i.test(n) ? 0.2 : /schwimm/i.test(n) ? 1.7 : /ruder|skierg/i.test(n) ? 0.28 : 0.36);
// Geschätzte Sekunden: 5 Minuten Aufwärmen, je Satz 45 s (oder die Strecke) plus Pause.
// Verbundene Übungen (Supersatz, Zirkel): dazwischen nur der Wechsel, etwa 15 s. Halten pro Seite dauert doppelt so lang.
const holdSec = (x) => { const t = modeOf(x) === 'zeit' ? parseRangeSec(x.reps) : null; return t && t.hi > 60 ? t.hi : 45; }; // lange Zeiten wie „30 min“ zählen ganz
const isWarm = (n) => /^(ein|aus)(laufen|rollen|rudern|schwimmen)/i.test(n || '');
function planSec(rows, l) { return rows.reduce((a, r) => { const m = modeOf(r.ex) === 'strecke' ? parseDist(r.ex.reps) : 0; return a + r.sets * ((m ? m * (l ? easyPerM(r.ex.name, l) : secPerM(r.ex.name)) : /pro Seite/.test(SIDE_NOTE[r.ex.name] || '') ? 90 : holdSec(r.ex) + (ONE_SIDE[r.ex.name] && modeOf(r.ex) === 'kraft' ? 30 : 0)) + (r.ex.ss ? 15 : r.ex.rest == null ? 60 : r.ex.rest || (modeOf(r.ex) === 'kraft' ? 60 : 0))); }, rows.length && isWarm(rows[0].ex.name) ? 0 : 300); } // Einlaufen ist schon das Aufwärmen
const exsSec = (exs, l) => planSec(exs.map((ex) => ({ ex, sets: ex.sets })), l);
const TIME_SLACK = 140; // so viel darf ein Tag drüber liegen, angezeigt wird auf 5 Minuten gerundet
// Mehr als etwa 11 Sätze pro Muskel in einem Training bringen nachweislich kaum mehr (Helfer zählen anteilig, siehe load.js).
const MUSCLE_MAX = 11, MUSCLE_WEEK = 25, FUNC_WEEK = 30; // im Zirkel sind die Gewichte leichter, da darf es etwas mehr sein
function tooMuch(exs, max) {
  const s = {};
  exs.forEach((x) => Object.entries(loadOf(x.name)).forEach(([m, v]) => { s[m] = (s[m] || 0) + v * x.sets; }));
  return Object.values(s).some((v) => v > max);
}
const halfDist = (x) => { const m = Math.round(parseDist(x.reps) / 200) * 100; x.reps = m >= 1000 ? String(m / 1000).replace('.', ',') + ' km' : m + ' m'; };
/* Intervalle und Hyrox-Einheiten: erst weniger Runden, dann das Auslaufen halbieren, dann kürzere Strecken. Das Einlaufen bleibt: Vor schnellen Abschnitten braucht es etwa 7 bis 8 Minuten */
function fitCardio(exs, minutes, minSets) {
  const max = minutes * 60 + TIME_SLACK; let cool = exs.filter((x) => /^aus/i.test(x.name)), low = minSets;
  for (let i = 0; i < 60 && exsSec(exs) > max; i++) {
    const most = exs.reduce((a, x) => (x.sets > low && (!a || x.sets >= a.sets) ? x : a), null);
    if (most) { most.sets--; continue; }
    if (cool.length) { cool.forEach(halfDist); cool = []; continue; }
    const far = exs.reduce((a, x) => (x.mode === 'strecke' && !isWarm(x.name) && parseDist(x.reps) >= (exGroup(x.name) === 'laufen' ? 600 : 400) && (!a || parseDist(x.reps) * secPerM(x.name) > parseDist(a.reps) * secPerM(a.name)) ? x : a), null);
    if (far) { halfDist(far); continue; }
    if (low > 2) { low--; continue; }
    if (exs.length > 4 && !exs.some((x) => isWarm(x.name))) { exs.pop(); continue; }
    break;
  }
  return exs;
}
/* Compromised Running: Reicht die Zeit nicht, werden erst die Läufe kürzer (800, dann 500 m), damit die Stationen bleiben.
   Danach fallen die zusätzlichen Stationen weg, zuletzt hinten ein Paar aus Lauf und Station */
function fitPairs(exs, minutes) {
  const max = minutes * 60 + TIME_SLACK, runs = () => exs.filter((x) => x.name === 'Laufen');
  [800, 500].forEach((m) => { if (exsSec(exs) > max) runs().forEach((x) => { if (parseDist(x.reps) > m) x.reps = m + ' m'; }); });
  while (exsSec(exs) > max && exs.some((x) => x.extra)) exs.splice(exs.map((x) => !!x.extra).lastIndexOf(true), 1);
  while (exsSec(exs) > max && runs().length > 2) exs.splice(exs.lastIndexOf(runs().pop()));
  exs.forEach((x) => { delete x.extra; });
  for (let i = 0; i < 2 && exsSec(exs) > max && parseDist(runs()[0].reps) >= 400; i++) runs().forEach(halfDist);
  return exs;
}
// An diesen Tagen kommt Bauch dazu, wenn die Vorlage ihn wegen der Zeit nicht erreicht.
const CORE_DAYS = ['gkA', 'gkB', 'gk3', 'obA', 'obB', 'obK', 'beine', 'beineB', 'uk', 'ukB', 'kA', 'kB', 'kC', 'kSq', 'kDl', 'kDl2', 'k1', 'kPl', 'kPl2'];
/* Zu lang: erst Zusatzsätze, dann Pausen, dann Sätze, zuletzt Übungen kürzen. Immer von hinten, die erste Übung ist die wichtigste. */
function fitTime(exs, minutes) {
  const max = minutes * 60 + TIME_SLACK, fits = () => exsSec(exs) <= max;
  const cap = (key, limit) => { for (let i = exs.length - 1; i >= 0 && !fits(); i--) { const l = limit(exs[i].role, i); if (l && exs[i][key] > l) exs[i][key] = l; } };
  const small = (r) => r === 'iso' || r === 'core';
  cap('sets', (r) => (r === 'main' ? 0 : 3));
  cap('rest', (r) => (r === 'comp' ? 120 : 0));
  cap('sets', (r) => (small(r) ? 2 : 0));
  cap('rest', (r) => (r === 'main' ? 150 : small(r) ? 60 : 90));
  cap('sets', (r) => (r === 'main' ? 4 : 0));
  cap('sets', (r, i) => (r === 'main' ? 3 : i ? 2 : 0));
  while (!fits() && exs.length > 3) exs.pop();
  cap('rest', (r) => (r === 'main' ? 120 : 0));
  cap('sets', () => 2);
}
/* Letzte Woche ist Deload (üblich sind alle 4 bis 8 Wochen etwa 7 Tage). Für Muskelaufbau geht es näher ans Limit,
   für Kraft nicht: Dort bringt das nach Studienlage kaum etwas und kostet nur Erholung. */
const CYCLE_RIR = {
  kraft: {
    anfaenger: [[3, 3, 3, 2, 2, 'D'], [3, 3, 2, 2, 2, 'D']],
    leicht: [[3, 3, 2, 2, 2, 2, 'D'], [3, 2, 2, 2, 1, 1, 'D']],
    fortgeschritten: [[3, 3, 2, 2, 2, 1, 1, 'D'], [3, 2, 2, 2, 1, 1, 'D']]
  },
  // Muskelaufbau: Der erste Zyklus ist zum Einspielen, danach geht es früher nah ans Limit. Je mehr Erfahrung, desto früher.
  bodybuilding: {
    anfaenger: [[3, 3, 2, 2, 2, 'D'], [3, 2, 2, 2, 1, 'D'], [2, 2, 2, 1, 1, 'D']],
    leicht: [[3, 3, 2, 2, 1, 1, 'D'], [2, 2, 2, 1, 1, '0-1', 'D'], [2, 2, 1, 1, '0-1', '0-1', 'D']],
    fortgeschritten: [[3, 2, 2, 1, 1, '0-1', '0-1', 'D'], [2, 2, 1, 1, '0-1', '0-1', 'D']]
  }
};
// Gesund und fit: mittlere Anstrengung reicht. Schonend (Herz, schwanger, eigener Wunsch): nie näher als 3 Wiederholungen ans Limit, auch in späteren Zyklen nicht
const CALM_RIR = { gesund: [[3, 3, 3, 2, 2, 'D'], [3, 3, 2, 2, 2, 'D']], schonend: [[4, 4, 3, 3, 3, 'D'], [3, 3, 3, 3, 3, 'D']] };
const calmCycle = (f) => (isSoft(f) ? CALM_RIR.schonend : f && f.goal === 'gesund' ? CALM_RIR.gesund : null);
const CYCLE_PRESETS = {
  bodybuilding: [{ name: 'Schonend', rir: [3, 3, 3, 3, 3, 'D'] }, { name: 'Ruhig', rir: [3, 3, 2, 2, 2, 'D'] }, { name: 'Mittel', rir: [2, 2, 2, 1, 1, '0-1', 'D'] }, { name: 'Hart', rir: [2, 2, 1, 1, '0-1', '0-1', 'D'] }],
  kraft: [{ name: 'Schonend', rir: [3, 3, 3, 3, 3, 'D'] }, { name: 'Ruhig', rir: [3, 3, 3, 2, 2, 'D'] }, { name: 'Mittel', rir: [3, 3, 2, 2, 2, 2, 'D'] }, { name: 'Hart', rir: [3, 2, 2, 2, 1, 1, 'D'] }]
};
function cycleRir(type, level, c) { const l = CYCLE_RIR[type][level] || CYCLE_RIR[type].leicht; return l[Math.min(c, l.length) - 1].slice(); }
/* Level aus den Antworten. `level` sind die Trainingsjahre. Wer bei freien Übungen unsicher ist, startet eine Stufe leichter. */
const levelDown = (l) => (l === 'fortgeschritten' ? 'leicht' : 'anfaenger');
function baseLevel(f) {
  if (f.did === 'nie' || f.did === 'etwas') return 'anfaenger';
  const l = LEVELS.some((x) => x.id === f.level) ? f.level : 'leicht';
  return f.did === 'regel' && f.tech === 'unsicher' && LIFTING.includes(f.type) ? levelDown(l) : l;
}
const LIFTING = ['bodybuilding', 'kraft', 'functional', 'hyrox'];
const pauseOf = (f) => (f.did === 'regel' ? f.pause || 'keine' : 'keine');
/* Level für einen neuen Plan: nach langer Pause eine Stufe weniger, also weniger Sätze. Ausdauer geht schneller verloren als Kraft. */
function planLevel(f) {
  const l = baseLevel(f), pa = pauseOf(f);
  return pa === 'jahr' || (pa === 'lang' && (f.type === 'ausdauer' || f.type === 'hyrox')) ? levelDown(l) : l;
}
/* Wiedereinstieg: so viel muss in den ersten Wochen mindestens im Tank bleiben */
const COMEBACK = { keine: [], kurz: [3, 3], lang: [4, 3, 3], jahr: [4, 4, 3, 3] };
const comeback = (rir, pause) => rir.map((v, i) => { const r = parseRir(v), min = COMEBACK[pause][i]; return min && r && !r.deload && r.hi < min ? min : v; });
function cycleFor(type, level, f) {
  const g = f || {};
  if (type === 'kraft' || type === 'bodybuilding') {
    const calm = calmCycle(Object.assign({}, g, { type })), n = CYCLE_RIR[type][level].length;
    let rir = calm ? calm[0].slice() : cycleRir(type, level, 1);
    if (!calm && g.did === 'nie' && type === 'bodybuilding') rir = [3, 3, 3, 2, 2, 'D'];
    rir = comeback(rir, pauseOf(g));
    // Ab Zyklus 2 zählt wieder das eigentliche Level, denn Verlorenes kommt nach einer Pause schnell zurück
    const lvl = f ? baseLevel(f) : level, m = calm ? 2 : Math.max(n, CYCLE_RIR[type][lvl].length), cycles = [];
    for (let c = 2; c <= m; c++) cycles.push({ from: c, rir: calm ? calm[1].slice() : cycleRir(type, lvl, c) });
    return { weeks: rir.length, scale: 'rir', rir, repeat: true, cycles };
  }
  if (type === 'functional') { const weeks = level === 'anfaenger' ? 6 : 8; return { weeks, scale: 'rpe', rir: Array.from({ length: weeks }, (_, i) => (i === weeks - 1 ? 'D' : null)), repeat: true }; }
  if (type === 'mobility') return { weeks: level === 'anfaenger' ? 6 : 8, scale: 'rpe', rir: [], repeat: false };
  // Ausdauer und Hyrox: Bei einem Termin endet der Plan in dieser Woche, und sie ist leichter. Wer fünfmal oder öfter trainiert, bekommt alle vier Wochen eine leichtere
  const to = eventWeeks(g), weeks = to || (runStart(type, f) ? 12 : level === 'anfaenger' ? 6 : 8), often = +g.days >= 5 && !(type === 'ausdauer' && isNew(g));
  const rir = Array.from({ length: weeks }, (_, i) => ((to && i === weeks - 1) || (often && (to ? (weeks - 1 - i) % 4 === 0 : (i + 1) % 4 === 0) && i > 1) ? 'D' : null));
  return { weeks, scale: 'rpe', rir: rir.some(Boolean) ? rir : [], repeat: false, calm: CALM_WEEKS[pauseOf(g)] || undefined };
}
/* Wiedereinstieg in Ausdauer: so viele Wochen bleiben auch die schnellen Tage ruhig. Ausdauer geht in einer Pause schneller verloren als Kraft */
const CALM_WEEKS = { keine: 0, kurz: 1, lang: 3, jahr: 4 };
/* Wochen bis zum Termin (die Terminwoche zählt mit). 0 = kein Termin, schon vorbei oder zu weit weg für einen Plan */
const EVENT_MAX = 20;
function eventIn(f) {
  if (!f || !['ausdauer', 'hyrox'].includes(f.type) || !/^\d{4}-\d\d-\d\d$/.test(f.eventAt || '')) return 0;
  const a = new Date(); a.setHours(0, 0, 0, 0); const b = new Date(f.eventAt + 'T00:00:00'); return b >= a ? Math.floor(Math.round((b - a) / DAY) / 7) + 1 : 0;
}
const eventWeeks = (f) => { const n = eventIn(f); return n > 1 && n <= EVENT_MAX ? n : 0; };
/* Laufeinstieg: 12 Wochen, bis etwa 30 Minuten am Stück drin sind. In einer Studie mit 532 Einsteigern gab es bei 8 und bei 13 Wochen gleich viele Verletzungen. */
const runStart = (type, f) => !!f && type === 'ausdauer' && isNew(f) && (!(f.sports || []).length || f.sports.includes('Laufen'));
/* Eigene Pläne und der Beispielplan bekommen denselben Zyklus mit Deload wie ein erstellter Plan */
function withCycle(raw, type) {
  const f = Object.assign({}, S.form, { type }), level = planLevel(f), c = cycleFor(type, level, f);
  return Object.assign(raw, c, { progression: progressionFor(type, level, c, f) });
}
/* Anfänger mit fünf oder sechs Tagen: nur ein Rat, kein Verbot */
const daysNote = (f) => (baseLevel(f) === 'anfaenger' && +f.days >= 5 && f.type !== 'mobility' ? 'Für den Anfang reichen 3 oder 4 Tage. Dazwischen erholst du dich, und es lässt sich leichter durchhalten.' : '');
/* Ein Satz, der erklärt, was die Antworten bewirken */
function levelNote(f) {
  const rir = cycleFor(f.type, planLevel(f), f), tank = ['kraft', 'bodybuilding'].includes(f.type), pa = pauseOf(f), less = planLevel(f) !== baseLevel(f), start = isNew(f) ? 0 : { keine: 0, kurz: 2, lang: 3, jahr: 4 }[pa];
  const first = !start ? '' : tank ? `${pa === 'jahr' ? 'Nach der langen Pause' : 'Nach deiner Pause'} starten die ersten ${start} Wochen leichter${less ? ' und mit weniger Sätzen' : ''}. `
    : ['ausdauer', 'hyrox'].includes(f.type) ? `Nach deiner Pause ${CALM_WEEKS[pa] === 1 ? 'bleibt in der ersten Woche auch der schnelle Tag' : `bleiben in den ersten ${CALM_WEEKS[pa]} Wochen auch die schnellen Tage`} ruhig. ` : f.type === 'functional' && less ? 'Nach der langen Pause startest du mit weniger Runden. ' : '';
  const back = start && (pa === 'lang' || pa === 'jahr') ? 'Was du mal aufgebaut hattest, kommt meist schneller zurück als beim ersten Mal. ' : '';
  const run = !(f.sports || []).length || f.sports[0] === 'Laufen';
  const base = !isNew(f) ? '' : f.type === 'ausdauer' ? (run ? 'Du startest mit Laufen und Gehen im Wechsel, ganz ohne schnelle Einheiten. Nach und nach läufst du länger am Stück. ' : 'Du startest mit kurzen, lockeren Einheiten. ')
    : f.type === 'mobility' ? 'Du startest ruhig und gehst nur so weit, wie es angenehm zieht. '
    : f.did === 'nie' ? 'Du startest mit einfachen Übungen und hörst früh genug auf, um die Technik zu lernen. ' : f.did === 'etwas' ? 'Du startest mit gut erlernbaren Übungen. ' : '';
  const un = f.did === 'regel' && f.tech === 'unsicher' && LIFTING.includes(f.type) ? 'Weil du dir bei freien Übungen noch unsicher bist, bekommst du erst leichter erlernbare. ' : '';
  return (base + first + back + un + (tank && rir.cycles.length && !calmCycle(f) ? 'Ab Zyklus 2 wird es härter.' : '')).trim();
}
/* Was die Angaben unter „Gibt es etwas zu beachten?“ am Plan ändern */
const CARE_TXT = {
  knie: 'Ausfallschritte, Sprünge und tiefe Kniebeugen sind nicht dabei.', schulter: 'Schweres Drücken über Kopf und Dips sind nicht dabei.', ruecken: 'Schweres Kreuzheben, freie Kniebeugen und vorgebeugtes Rudern sind nicht dabei.',
  beine: 'Du trainierst nur Oberkörper und Rumpf.', schonend: 'Du bleibst immer deutlich vor dem Limit.', herz: 'Du bleibst immer deutlich vor dem Limit. Atme beim Anheben aus und halte nie die Luft an.',
  schwanger: 'Nichts in Bauchlage, keine Sprünge, nie ans Limit. Besprich den Plan mit deiner Ärztin, deinem Arzt oder deiner Hebamme.'
};
function careNote(f) {
  const c = careOf(f).filter((id) => careList(f.type).some((x) => x.id === id)); if (!c.length) return '';
  if (f.type === 'hyrox' && c.includes('schwanger')) return 'In der Schwangerschaft und kurz danach passt ein Hyrox-Plan nicht. Besser sind „Gesund und fit“ oder Beweglichkeit, abgesprochen mit deiner Ärztin, deinem Arzt oder deiner Hebamme.';
  const txt = f.type === 'ausdauer' ? { knie: 'Schnelle Einheiten stehen nicht im Plan, nur ruhige. Rad und Schwimmen schonen die Knie am meisten.', schonend: 'Alle Einheiten bleiben locker.', herz: 'Alle Einheiten bleiben locker. Du solltest dabei immer reden können.', schwanger: 'Alle Einheiten bleiben locker. Besprich den Plan mit deiner Ärztin, deinem Arzt oder deiner Hebamme.' } : CARE_TXT;
  return [...new Set(c.filter((id) => !(id === 'schonend' && c.includes('herz'))).map((id) => txt[id]).filter(Boolean))].join(' ');
}
/* ---------- Ausdauer und Hyrox: Einheiten mit festen Inhalten ---------- */
const PACE = { anfaenger: 7, leicht: 6.25, fortgeschritten: 5.5 }; // Minuten pro km, lockeres Laufen
const BIKE_KM = { anfaenger: 0.35, leicht: 0.42, fortgeschritten: 0.47 }, ROW_M = { anfaenger: 200, leicht: 225, fortgeschritten: 245 }, SWIM_M = { anfaenger: 30, leicht: 40, fortgeschritten: 48 }; // pro Minute, locker
const WALK_PACE = { anfaenger: 12, leicht: 11, fortgeschritten: 10 }, WALK_TXT = 'So zügig, dass du tiefer atmest, aber noch reden kannst.'; // Minuten pro km, zügiges Gehen
/* Sekunden pro Meter im lockeren Tempo des Levels. Reine Ausdauertage sollen so lang dastehen, wie sie gewählt sind */
const easyPerM = (n, l) => (isBike(n) ? 0.06 / BIKE_KM[l] : /schwimm/i.test(n) ? 60 / SWIM_M[l] : /ruder|skierg/i.test(n) ? 60 / ROW_M[l] : /wechsel|armkurbel/i.test(n) || isWalk(n) ? secPerM(n) : PACE[l] * 0.06);
const SPORT_EX = { Laufen: 'Lockerer Dauerlauf', Radfahren: 'Radfahren', Rudern: 'Rudergerät', Schwimmen: 'Schwimmen', Gehen: 'Zügiges Gehen' };
const WARM = { Laufen: ['Einlaufen', 'Auslaufen'], Radfahren: ['Einrollen', 'Ausrollen'], Rudern: ['Einrudern', 'Ausrudern'], Schwimmen: ['Einschwimmen', 'Ausschwimmen'] };
const SPORT_INT = { Laufen: ['Intervall-Läufe', [[6, '400 m'], [6, '800 m'], [6, '800 m']]], Radfahren: ['Radfahren', [[5, '2 km'], [6, '3 km'], [5, '4 km']]], Rudern: ['Rudergerät', [[5, '250 m'], [6, '500 m'], [7, '500 m']]] };
const kmText = (km) => String(km).replace('.', ',') + ' km', half = (km) => Math.round(km * 2) / 2;
/* So weit läuft jemand zurzeit am Stück, in km. 0 = nicht gefragt */
const runNow = (f) => (f && +f.run > 0 ? +f.run : 0);
function easyDist(sport, minutes, level, factor) {
  const m = minutes * 0.85 * (factor || 1), l = level || 'leicht';
  if (sport === 'Radfahren') return Math.max(5, Math.round(m * BIKE_KM[l])) + ' km';
  if (sport === 'Rudern') return kmText(Math.max(2, Math.round((m * ROW_M[l]) / 500) * 500) / 1000);
  if (sport === 'Schwimmen') return Math.max(400, Math.round((m * SWIM_M[l]) / 100) * 100) + ' m';
  if (sport === 'Gehen') return kmFor(m, WALK_PACE[l]);
  return kmText(Math.max(2, half(m / PACE[l])));
}
/* Laufstrecke für den Plan: nach der Zeit, aber nie weiter als das, was zurzeit geht (lange Einheit höchstens 10 % mehr) */
const runDistFor = (f, minutes, level, factor, share) => { const d = parseDist(easyDist('Laufen', minutes, level, factor)) / 1000, now = runNow(f); if (now && now <= 5) share = Math.max(1, share); return kmText(now ? Math.max(1, Math.min(d, Math.floor(now * share * 10 + 1e-6) / 10)) : d); };
/* Lange Einheit je Ziel: Faktor zur normalen Dauer, Obergrenze in km und wie weit sie während des Plans mindestens wachsen darf (longGoal in training.js).
   Auf dem Rudergerät und im Wasser nur etwas länger als sonst */
const LONG_RUN = { k5: [1.3, 14, 8], k10: [1.5, 18, 12], hm: [1.8, 21, 18] };
function longDist(sport, minutes, level, goal, f) {
  const [k, top] = LONG_RUN[goal] || [1.5, 18];
  if (sport === 'Rudern') return easyDist(sport, minutes, level, 1.2);
  if (sport !== 'Laufen') return easyDist(sport, minutes, level, k);
  const d = runDistFor(f, minutes, level, k, 1.1);
  return parseDist(d) > top * 1000 ? top + ' km' : d;
}
const longNote = (f, days) => (f.type === 'ausdauer' && days.some((d) => exsSec(d.exercises, planLevel(f)) >= (Number(f.minutes) + 8) * 60) ? `Die lange Einheit dauert mit Absicht länger als ${f.minutes} Minuten. Leg sie auf einen Tag, an dem du mehr Zeit hast.` : '');
const kmFor = (minutes, pace) => kmText(Math.max(1, half(minutes / pace)));
function ex(name, sets, reps, rpe, rest, notes) { return { name, sets, reps, rpe, rest, notes: notes || '' }; }
/* „52:30“ oder „52“ sind Minuten, „1:52“ auf 10 km und mehr sind Stunden und Minuten */
const bestSec = (f) => { const t = parseDur(f.best, 'min'); return t && +f.bestD >= 10000 && t < 1200 ? t * 60 : t; };
/* Bestzeit auf eine andere Strecke umgerechnet (Formel von Riegel) und daraus grobe Tempobereiche pro km. Ohne Bestzeit '' */
function paceHint(f, kind) {
  const d = +f.bestD || 0, t = bestSec(f); if (!d || !t || t / d < 0.15 || t / d > 0.72) return ''; // langsamer als 12 oder schneller als 2:30 Minuten pro km ist ein Tippfehler
  const per = (m) => (t * Math.pow(m / d, 1.06)) / (m / 1000), k = { locker: [per(10000), 1.2, 1.35], tempo: [per(10000), 1.03, 1.1], intervall: [per(5000), 0.97, 1.01] }[kind], p = (x) => fmtTime(Math.round((k[0] * x) / 5) * 5);
  return k ? ` Nach deiner Bestzeit etwa ${p(k[1])} bis ${p(k[2])} pro km.` : '';
}
/* Schwimmen in Abschnitten mit kurzer Pause: Anfänger schaffen selten lange Strecken am Stück, und Geübte trainieren auch so */
function swimSets(kind, min, L) {
  const fast = kind === 'intervall', rest = L === 2 ? 20 : 30, speed = Object.values(SWIM_M)[L] * (fast ? 1.25 : 1);
  const time = Math.max(10, min - (fast ? 14 : 5)) * 60 * ({ neu: 0.5, lang: 1.2, intervall: 0.8 }[kind] || 0.9);
  // Bei wenig Zeit kürzere Abschnitte, damit es mindestens vier werden
  let len = kind === 'neu' ? 50 : fast ? [50, 50, 100][L] : [50, 200, 400][L]; const n = () => time / ((len / speed) * 60 + rest); while (len > 50 && n() < 3.5) len /= 2;
  return [Math.max(4, Math.min(24, Math.round(n()))), len + ' m', rest];
}
/* Knie, Herz, schwanger oder schonend: keine schnellen Abschnitte */
const noFast = (f) => isSoft(f) || careOf(f).includes('knie');
function enduranceDay(kind, sport, f, lvlIdx) {
  const min = Number(f.minutes) || 45, lvl = f.level, run = sport === 'Laufen', walk = sport === 'Gehen', tag = run ? '' : ' · ' + sport;
  if (noFast(f) && (kind === 'intervall' || kind === 'tempo')) kind = 'locker';
  // Gehen: 3 Minuten zügig und 3 Minuten gemütlich im Wechsel. In Studien mit Menschen ab 60 wurden Ausdauer und Beine davon stärker als bei gleichmäßigem Tempo
  if (walk && (kind === 'intervall' || kind === 'tempo')) return { name: 'Intervalle' + tag, focus: 'Kreislauf und Beine', exercises: [ex('Zügiges Gehen', Math.max(3, Math.min(8, Math.round((min - 5) / 6))), '300 m', 7, 180, 'Geh dich 5 Minuten gemütlich ein. Dann etwa 3 Minuten so schnell, dass Reden schwerfällt, danach 3 Minuten langsam weitergehen.')] };
  const [wIn, wOut] = WARM[sport] || WARM.Laufen;
  const wu = sport === 'Schwimmen' ? '200 m' : sport === 'Radfahren' ? '4 km' : sport === 'Rudern' ? '1,5 km' : min >= 45 && lvlIdx ? '1,5 km' : '1 km', wo = { Schwimmen: '100 m', Radfahren: '3 km', Rudern: '1 km' }[sport] || '1 km';
  const swim = (k, rpe, note) => { const [n, d, r] = swimSets(k, min, lvlIdx); return ex('Schwimmen', n, d, rpe, r, note); };
  // Erste Einheiten auf Rad, Rudergerät und im Wasser. Rudern und Schwimmen in Abschnitten, jedes Mal kommt einer dazu
  const first = (m) => (sport === 'Schwimmen' ? swim('neu', 6, 'Ruhig schwimmen, nach jedem Abschnitt am Beckenrand durchatmen.') : sport === 'Rudern' ? ex('Rudergerät', Math.max(2, Math.min(5, Math.round((m * 0.5) / 6))), '1 km', 6, 60, 'Ruhiges Tempo, dazwischen kurz Pause.') : ex(SPORT_EX[sport], 1, easyDist(sport, Math.min(m, 35), lvl), 6, 0, (walk ? WALK_TXT : 'Ruhiges Tempo.') + ' Pausen sind völlig in Ordnung.'));
  if (kind === 'neu') return run
    ? { name: 'Laufen & Gehen', focus: 'Einstieg ins Laufen', exercises: [ex('Laufen und Gehen im Wechsel', 1, kmFor(Math.min(min * 0.85, 30), 9.5), 6, 0, `Am Anfang ${f.did === 'nie' ? '1 Minute' : '2 Minuten'} laufen, 2 Minuten gehen, immer im Wechsel. Danach läufst du nach und nach länger am Stück, die App nennt dir die Minuten.`)] }
    : { name: 'Locker · ' + sport, focus: 'Grundlage aufbauen', exercises: [first(min)] };
  if (kind === 'gehen') return { name: 'Zügiges Gehen', focus: 'Grundlage, schont die Gelenke', exercises: [ex('Zügiges Gehen', 1, kmFor(Math.min(min * 0.85, 45), 10), 6, 0, 'So zügig, dass du tiefer atmest, aber noch reden kannst.')] };
  if (kind === 'stabi' && isNew(f)) return run ? { name: 'Gehen + Stabi', focus: 'Grundlage und Rumpf', exercises: [ex('Zügiges Gehen', 1, kmFor(Math.min(20, Math.max(10, min * 0.85 - 20)), 10), 6, 0, 'Zum Warmwerden.'), { slot: 'core' }, { slot: 'po' }, { slot: 'hinge' }] }
    : { name: 'Locker + Stabi', focus: 'Grundlage und Rumpf', exercises: [first(Math.max(15, min - 20)), { slot: 'core' }, { slot: 'po' }, { slot: 'hinge' }] };
  if (kind === 'locker') return { name: 'Locker' + tag, focus: 'Grundlage, Zone 2', exercises: [sport === 'Schwimmen' ? swim('locker', 6, 'Ruhiges Tempo, ohne außer Atem zu kommen (Zone 2).') : ex(SPORT_EX[sport], 1, run ? runDistFor(f, min, lvl, 1, 0.7) : easyDist(sport, min, lvl), 6, 0, (walk ? WALK_TXT : 'Ruhiges Tempo, du kannst dich unterhalten (Zone 2).') + (run ? paceHint(f, 'locker') : ''))] };
  if (kind === 'lang') return { name: 'Lange Einheit' + tag, focus: 'Ausdauer verlängern', exercises: [sport === 'Schwimmen' ? swim('lang', 6, 'Sehr ruhig und gleichmäßig.') : ex(SPORT_EX[sport], 1, longDist(sport, min, lvl, f.goal, f), 6, 0, (walk ? 'Etwas ruhiger als sonst, dafür länger.' : 'Sehr locker, lieber langsamer als zu schnell.') + (run ? (runNow(f) ? ' Die Strecke wächst nach und nach mit.' : ' So weit bist du lange nicht gelaufen? Dann höchstens 10 % weiter als deine längste Strecke im letzten Monat.') : ''))] };
  if (kind === 'tempo') return { name: 'Tempo' + tag, focus: 'Zügig und gleichmäßig', exercises: [ex(wIn, 1, wu, 5, 0, ''), sport === 'Schwimmen' ? ex('Schwimmen', Math.max(3, Math.round(min / 12)), '200 m', 7, 30, 'Zügig, aber gleichmäßig (Zone 3–4).') : ex(run ? 'Tempolauf' : SPORT_EX[sport], 1, run ? runDistFor(f, min * 0.6, lvl, 1, 0.5) : easyDist(sport, min * 0.6, lvl), 7, 0, 'Zügig, aber gleichmäßig. Kurze Sätze gehen noch (Zone 3–4).' + (run ? paceHint(f, 'tempo') : '')), ex(wOut, 1, wo, 5, 0, '')] };
  if (kind === 'intervall') {
    const txt = 'Schnelle Abschnitte, dazwischen ' + ({ Radfahren: 'locker rollen.', Rudern: 'ganz leicht weiterrudern.', Schwimmen: 'am Beckenrand ausruhen.' }[sport] || 'locker traben oder gehen.'), rpe = lvlIdx ? 9 : 8;
    let [n, d] = (SPORT_INT[sport] || [0, []])[1][lvlIdx] || [6, '400 m'];
    if (run && runNow(f) && runNow(f) < 5) { n = Math.min(4, n); d = '400 m'; }
    const main = sport === 'Schwimmen' ? swim('intervall', rpe, txt) : ex(SPORT_INT[sport][0], n, d, rpe, 90, txt + (run ? paceHint(f, 'intervall') : ''));
    return { name: 'Intervalle' + tag, focus: 'Tempo und Herz-Kreislauf', exercises: [ex(wIn, 1, wu, 5, 0, ''), main, ex(wOut, 1, wo, 5, 0, '')] };
  }
  // stabi
  const m = Math.max(12, min - 20); return { name: 'Locker + Stabi', focus: 'Grundlage und Rumpf', exercises: [sport === 'Schwimmen' ? Object.assign(swim('locker', 6, 'Ruhiges Tempo.'), { sets: Math.max(3, swimSets('locker', m, lvlIdx)[0]) }) : ex(SPORT_EX[sport], 1, run ? runDistFor(f, m, lvl, 1, 0.5) : easyDist(sport, m, lvl), 6, 0, walk ? WALK_TXT : 'Ruhiges Tempo (Zone 2).'), { slot: 'core' }, { slot: 'po' }, { slot: 'hinge' }] };
}
/* Noch nie oder nur mal ausprobiert: höchstens drei Lauftage, nichts Schnelles. So sind gängige Einsteigerprogramme aufgebaut, genaue Studien dazu gibt es nicht.
   Wer sonst regelmäßig trainiert, aber noch gar nicht läuft, fängt beim Laufen ebenso an */
const runsNot = (f) => f.run === '0' && (f.type === 'hyrox' || (f.type === 'ausdauer' && (!(f.sports || []).length || f.sports[0] === 'Laufen')));
const isNew = (f) => f.did === 'nie' || f.did === 'etwas' || runsNot(f);
/* Neu bei Hyrox, läuft aber schon: Bei den Läufen zählt, wie weit jemand läuft */
const newRunner = (f) => (f.type === 'hyrox' && runNow(f) >= 5 ? false : isNew(f));
const ENDURANCE_NEW = { 1: ['neu'], 2: ['neu', 'neu'], 3: ['neu', 'neu', 'neu'], 4: ['neu', 'stabi', 'neu', 'neu'], 5: ['neu', 'stabi', 'neu', 'gehen', 'neu'], 6: ['neu', 'stabi', 'neu', 'gehen', 'neu', 'stabi'] };
const ENDURANCE_SPLIT = { 1: ['locker'], 2: ['locker', 'intervall'], 3: ['locker', 'intervall', 'lang'], 4: ['locker', 'intervall', 'stabi', 'lang'], 5: ['locker', 'intervall', 'stabi', 'tempo', 'lang'], 6: ['locker', 'intervall', 'locker', 'tempo', 'stabi', 'lang'] };
/* Mehrere Sportarten: Die erste bekommt die lange Einheit, die nächsten der Reihe nach die schnellen. Die übrigen Tage gleichen aus, bei Gleichstand gewinnt die erste */
function shareSports(kinds, sports) {
  const KEY = ['lang', 'intervall', 'tempo'], out = [], all = {}, key = {}, rank = (k) => (KEY.includes(k) ? KEY.indexOf(k) : 3), least = (c, s) => c[s] || 0;
  kinds.map((k, i) => i).sort((a, b) => rank(kinds[a]) - rank(kinds[b]) || a - b).forEach((i) => {
    const k = KEY.includes(kinds[i]), s = sports.slice().sort((a, b) => (k ? least(key, a) - least(key, b) : 0) || least(all, a) - least(all, b) || sports.indexOf(a) - sports.indexOf(b))[0];
    out[i] = s; all[s] = least(all, s) + 1; if (k) key[s] = least(key, s) + 1;
  });
  return out;
}

/* Hyrox-Stationen, wie sie im Rennen heißen. Im Plan steht bei einem Ersatz dabei, wofür er da ist */
const STATION = { skierg: ['SkiErg'], sledpush: ['Sled Push', 'Schlitten schieben'], sledpull: ['Sled Pull', 'Schlitten ziehen'], burpee: ['Burpee Broad Jumps'], cardio: ['Rudergerät', 'Rudern'], carry: ['Farmers Carry'], lunges: ['Sandbag Lunges'], wallballs: ['Wall Balls'] };
/* Wettkampfgewichte im Einzel (Regelwerk 2025/26), beim Schlitten samt Schlitten, beim Tragen pro Hand: Frauen, Frauen Pro und Männer, Männer Pro */
const RACE_KG = { 'Sled Push': [102, 152, 202], 'Sled Pull': [78, 103, 153], 'Farmers Carry': [16, 24, 32], 'Sandbag Lunges': [10, 20, 30], 'Wall Balls': [4, 6, 9] };
function raceKg(name) { const l = RACE_KG[(catEntry(name) || {}).n], c = (S.profile || {}).hclass || (S.form || {}).hclass; return l && c ? l[{ w: 0, wp: 1, m: 1, mp: 2 }[c]] || 0 : 0; }
// Strecke bzw. Wiederholungen je Erfahrung [Anfänger, leicht, fortgeschritten]
function hyroxDay(kind, f, L, kinds) {
  const gym = /^gym/.test(f.equipment || 'gym'), min = Number(f.minutes) || 60, big = L > 0 && !isNew(f) && min >= 60; // big = geübt und genug Zeit: mehr Stationen. Für den Einstieg reicht eine kurze Einheit
  const duo = f.goal === 'doubles'; // zu zweit: Gelaufen wird zusammen, an den Stationen wechselt man sich ab. Also kürzer, schneller, mit kleiner Pause
  const st = (g, sets, reps, repsK, notes) => ({ slot: g, sets, reps, repsK, notes: notes || '', rest: duo ? 45 : undefined });
  if (kind === 'kraft') return { name: 'Kraft', focus: 'Beine, Rücken, Griffkraft', strength: ['beine', 'hinge', 'rudern', 'brust', 'lunges', 'carry', 'core', 'schulter'] };
  if (kind === 'kraft2') return { name: 'Kraft 2', focus: 'Ganzkörper', strength: ['hinge', 'beine', 'lat', 'schulter', 'carry', 'core', 'lunges', 'rudern'] };
  if (kind === 'intervall' && !noFast(f)) { const [n, d] = SPORT_INT.Laufen[1][L]; return { name: 'Lauf-Intervalle', focus: 'Lauftempo', exercises: [ex('Einlaufen', 1, '1 km', 5, 0, ''), ex('Intervall-Läufe', runNow(f) && runNow(f) < 5 ? 4 : n, runNow(f) && runNow(f) < 5 ? '400 m' : d, 8, 90, 'So schnell, dass alle Abschnitte gleich schnell werden.' + paceHint(f, 'intervall')), ex('Auslaufen', 1, '1 km', 5, 0, '')] }; }
  if (kind === 'locker' || kind === 'intervall') return runsNot(f) ? { name: 'Laufen & Gehen', focus: 'Einstieg ins Laufen', exercises: [ex('Laufen und Gehen im Wechsel', 1, kmFor(Math.min(min * 0.85, 30), 9.5), 6, 0, 'Am Anfang 1 Minute laufen, 2 Minuten gehen, immer im Wechsel. Danach läufst du nach und nach länger am Stück, die App nennt dir die Minuten.')] }
    : { name: 'Lockerer Lauf', focus: 'Grundlage, Zone 2', exercises: [ex('Lockerer Dauerlauf', 1, runDistFor(f, newRunner(f) ? Math.min(30, min) : min, f.level === 'anfaenger' && runNow(f) >= 8 ? 'leicht' : f.level, 1, 0.8), 6, 0, 'Ruhiges Tempo (Zone 2).' + (newRunner(f) ? ' Gehpausen sind in Ordnung.' : paceHint(f, 'locker')))] };
  if (kind === 'stationen') return { name: 'Stationen', focus: 'Technik und Kraftausdauer', exercises: (big ? [st('skierg', 2, '500 m', '15'), st('sledpush', 4, '25 m', '12')] : []).concat([
    st('sledpull', [3, 4, 4][L], '25 m', '12', 'Kurze Pausen, saubere Technik.'), st('cardio', 2, '500 m', '500 m'), st('carry', [3, 4, 4][L], '50 m', '50 m'),
    st('lunges', [3, 4, 4][L], '25 m', '10', 'Pro Bein.'), st('wallballs', [3, 4, 5][L], ['10', '15', '20'][L], ['10', '15', '20'][L]), st('burpee', 3, '20 m', '10')]) };
  // Compromised Running: Laufen im Wechsel mit Stationen, in der Reihenfolge des Rennens. Ohne eigenen Stationen-Tag kommen Sled Pull und Rudern hier dazu
  // (extra = fällt bei wenig Zeit zuerst weg), sonst kämen sie nie vor. Tragen und Ausfallschritte stehen am Kraft-Tag, bei viel Zeit auch hier.
  const far = L > 0 || (!newRunner(f) && runNow(f) >= 8), lauf = (t) => ex('Laufen', 1, far ? '1000 m' : '500 m', far ? 8 : 7, 0, t || ''), erg = duo ? '250 m' : ['250 m', '500 m', '500 m'][L];
  const all = gym && (big || !(kinds || []).includes('stationen')), plus = (x) => (all ? [Object.assign(x, { extra: true })] : []);
  const blocks = [[st('skierg', 2, erg, '15', duo ? 'Arbeite an den Stationen schnell. In der Pause wäre dein Partner dran.' : '')], [st('sledpush', 2, '25 m', '12')].concat(plus(st('sledpull', 2, '25 m', '12'))),
    [st('burpee', 2, ['10 m', '20 m', '20 m'][L], '10')].concat(plus(st('cardio', 2, erg, erg)))]
    .concat((all ? min >= 75 : big) ? [[st('carry', 2, '50 m', '50 m'), st('lunges', 2, '25 m', '10', 'Pro Bein.')]] : [], [[st('wallballs', 2, ['10', '20', '25'][L], ['10', '20', '25'][L])]]);
  return { name: 'Laufen mit Stationen', focus: 'Abwechselnd laufen und Station, wie im Rennen', exercises: blocks.flatMap((b, i) => [lauf(i ? '' : 'Lauf dich vorher 5 Minuten locker ein. Dann Lauf und Station im Wechsel, genau in dieser Reihenfolge' + (duo ? '.' : ' und möglichst ohne Pause.') + (newRunner(f) ? ' Gehpausen sind in Ordnung.' : '') + ' Im Rennen läufst du vor jeder Station 1 km, hier sind manche zusammengelegt.')].concat(b)) };
}
const HYROX_NEW = { 1: ['comp'], 2: ['kraft', 'comp'], 3: ['kraft', 'locker', 'comp'], 4: ['kraft', 'locker', 'kraft2', 'comp'], 5: ['kraft', 'locker', 'stationen', 'kraft2', 'comp'], 6: ['kraft', 'locker', 'stationen', 'kraft2', 'locker', 'comp'] }; // erst locker laufen lernen, dann Intervalle
const HYROX_SPLIT = { 1: ['comp'], 2: ['kraft', 'comp'], 3: ['kraft', 'intervall', 'comp'], 4: ['kraft', 'intervall', 'locker', 'comp'], 5: ['kraft', 'intervall', 'stationen', 'locker', 'comp'], 6: ['kraft', 'intervall', 'stationen', 'kraft2', 'locker', 'comp'] };

/* Beweglichkeit: Jeder Tag geht durch alle Bereiche, die Übungen wechseln. So kommt jeder Bereich mehrmals pro Woche dran.
   Mehr als etwa 4 Minuten pro Muskel und Training oder 10 pro Woche bringen beim Dehnen nichts extra, deshalb höchstens 3 Sätze. */
const MOBIL = {
  huefte: ['Hüftbeuger-Dehnung', 'Gesäßdehnung im Liegen', '90/90 Hüftmobilisation', 'Ausfallschritt mit Drehung'],
  beine: ['Beinrückseiten-Dehnung', 'Tiefe Hocke halten', 'Wadendehnung an der Wand'],
  ruecken: ['Katze-Kuh', 'Brustwirbelsäulen-Rotation', 'Kindhaltung', 'Kobra'],
  brust: ['Brustdehnung im Türrahmen', 'Schulterkreisen mit Band oder Handtuch', 'Nackendehnung']
};
const MOBIL_AREA = { huefte: 'Hüfte', beine: 'Beine', ruecken: 'Rücken', brust: 'Brust und Schultern' };
// Reihenfolge der Bereiche. Vorn steht, was zum Ziel am besten passt: Bei wenig Zeit bleibt das übrig
const MOBIL_GOAL = { beweglich: ['huefte', 'ruecken', 'beine', 'brust'], ruecken: ['ruecken', 'brust', 'huefte', 'ruecken', 'beine', 'brust'], regeneration: ['huefte', 'ruecken', 'beine', 'brust'] };
// Kraft am Ende: beim Rücken zwei Übungen, zur Erholung keine
const MOBIL_CORE = { beweglich: 1, ruecken: 2, regeneration: 0 }, MOBIL_BACK = ['Superman', 'Glute Bridge'];

/* Ruhige Tage zwischen den harten (Zirkel ab vier Tagen, Gesund und fit): 30 bis 40 Minuten lockere Ausdauer oder Beweglichkeit */
function calmDay(kind, f, turn) {
  const min = Number(f.minutes) || 45, gym = !isHome(f.equipment), care = careOf(f), ok = (n) => careOk(catEntry(n) || {}, f);
  if (kind === 'locker') {
    const time = Math.min(40, Math.max(15, Math.round((min - 5) / 5) * 5));
    if (care.includes('beine')) return [gym ? ex('Armkurbel-Ergometer', 1, `${Math.max(1, Math.round(time / 6))} km`, 6, 0, 'Ruhiges Tempo, du kannst dabei reden. Schwimmen oder der Rollstuhl draußen gehen genauso.') : ex('Schattenboxen', Math.max(4, Math.round(time / 3)), '2 min', 6, 60, 'Im Sitzen oder Stehen, ruhiges Tempo. Schwimmen oder der Rollstuhl draußen gehen genauso.')];
    return [gym && ok('Crosstrainer') ? ex('Crosstrainer', 1, `${time} min`, 6, 0, 'Ruhiges Tempo, du kannst dabei reden. Rad, Rudergerät oder zügiges Gehen gehen genauso.') : ex('Zügiges Gehen', 1, kmFor(time, 10), 6, 0, `Etwa ${time} Minuten, so zügig, dass du tiefer atmest, aber noch reden kannst. Rad oder Schwimmen gehen genauso.`)];
  }
  const all = ['huefte', 'ruecken', 'brust', 'beine', 'huefte', 'ruecken'].map((a, i) => { const l = MOBIL[a].filter(ok); return l[(turn + (i > 3 ? 1 : 0)) % l.length]; });
  return [...new Set(all.filter(Boolean))].slice(0, min < 30 ? 4 : 6).map((n) => ex(n, 2, '45-60 s', 5, 15, SIDE_NOTE[n] || ''));
}

/* ---------- Gerüst bauen ---------- */
function buildSkeleton(f) {
  f = withAge(f);
  const answers = f, steady = careOf(f).includes('alter') && !careOf(f).includes('beine');
  const type = TYPES.some((t) => t.id === f.type) ? f.type : 'bodybuilding';
  const level = planLevel(f);
  f = Object.assign({}, f, { type, level });
  // Laufziele ohne Laufen: Dann zählt einfach die Grundlage
  if (type === 'ausdauer' && LONG_RUN[f.goal] && (f.sports || []).length && !f.sports.includes('Laufen')) f.goal = 'grundlage';
  const L = lvlIdx(level), legs = !careOf(f).includes('beine');
  const nDays = Math.min(6, Math.max(1, Number(f.days) || 3));
  const minutes = Number(f.minutes) || 60;
  const count = Math.min(level === 'anfaenger' ? 6 : 8, COUNT_BY_MIN[minutes] || 6);
  const equipment = type === 'ausdauer' || type === 'mobility' ? 'bodyweight' : (EQ_ALLOW[f.equipment] ? f.equipment : 'gym');
  const ctx = { type, equipment, level, gear: equipment === f.equipment ? f.gear : [], care: careOf(f), noJump: noJump(f, level), pref: (!steady && EQ_PREF[type]) || EQ_PREF[level], used: new Set(), dayUsed: new Set() };
  const cyc = cycleFor(type, level, answers);
  const days = [];

  const fromSlot = (slot, name) => {
    const p = pickSlot(slot, ctx, name); if (!p) return null;
    const e = p.e, mode = detectMode(e.n, '');
    const role = !e.i && (p.want === 'main' || p.want === 'zwei') ? p.want : /* Ersatz wie Beinbeuger ist keine Hauptübung */ e.g === 'core' ? 'core' : e.i || p.want === 'iso' ? 'iso' : 'comp';
    const d = dose(type, level, role, e, mode, ctx, f.goal);
    if (type === 'bodybuilding' && !L && nDays >= 5) d.sets = Math.min(2, d.sets); // fünf oder sechs Tage summieren sich für Anfänger sonst auf fast das Doppelte
    if (mode === 'strecke' && !/\d\s*(m|km)\b/.test(String(d.reps))) { d.reps = isBike(e.n) ? '1000 m' : DIST_DEFAULT[e.g] || '500 m'; d.rest = 90; }
    return { name: e.n, mode, sets: d.sets, reps: d.reps, rpe: d.rpe, rest: d.rest, ss: false, notes: d.notes || '', alt: p.alts, role: role === 'zwei' ? 'comp' : role };
  };
  // keep = die ersten beiden Übungen aus Woche A. Sie bleiben in Woche B, sonst käme jede Übung nur alle 14 Tage dran
  const strengthDay = (name, focus, slots, week, core, keep) => {
    ctx.dayUsed = new Set();
    const list = slots.slice(), exs = [];
    let at = 0;
    // Nächste Übung aus der Vorlage. Passt sie nicht, bleibt sie für andere Tage frei.
    const take = (slot, ok) => { const before = new Set(ctx.used), x = fromSlot(slot, keep && keep[at]); if (x) x.at = at;
      const twice = x && slot === 'adduktoren' && exGroup(x.name) !== 'adduktoren' && exs.some((y) => exGroup(y.name) === exGroup(x.name)); // Ersatz wäre ein zweiter Hip Thrust am selben Tag
      if (!x || (!twice && ok(x))) return x;
      // Zu viele Sätze für einen Muskel an einem Tag: dann lieber mit weniger Sätzen als gar nicht (dritte Zugübung mit 4 + 4 + 3)
      if (!twice && type !== 'functional' && x.role !== 'main') for (let n = x.sets - 1; n >= 2; n--) { x.sets = n; if (ok(x)) return x; }
      ctx.used = before; ctx.dayUsed.delete(x.name); return null; };
    // Ohne Geräte ist jeder Tag Ganzkörper: Da muss auch die Summe der Woche passen.
    const dayMax = equipment === 'bodyweight' ? Math.min(MUSCLE_MAX, MUSCLE_WEEK / (+f.days || 3)) : MUSCLE_MAX;
    const fitsMuscles = (x) => type === 'functional' || !exs.length || !tooMuch(exs.concat(x), dayMax);
    for (; at < list.length && exs.length < (type === 'functional' ? 8 : count); at++) { const x = take(list[at], fitsMuscles); if (x) exs.push(x); }
    if (type === 'functional') { // Zirkel: alle Übungen verbunden und gleich viele Runden, Pause erst nach der Runde. Erst mehr Übungen, dann mehr Runden
      const chain = () => exs.forEach((x, i) => { x.ss = i < exs.length - 1; x.rest = x.ss ? 45 : 90; }); // die 45 s gelten, wenn man den Zirkel auflöst
      const rounds = (n) => exs.forEach((x) => { x.sets = n; }), over = () => { chain(); return exsSec(exs) > minutes * 60 + TIME_SLACK; };
      let n = 3; rounds(n);
      while (exs.length > 3 && over()) exs.pop();
      while (n < [3, 4, 5][L]) { rounds(n + 1); if (over()) { rounds(n); break; } n++; }
      chain();
    } else {
      const hasCore = () => exs.some((x) => x.role === 'core'), bal = steady && ['bodybuilding', 'kraft'].includes(type) ? (minutes < 30 ? 2 : 4) : 0; // Minuten für das Gleichgewicht
      if (core && !hasCore()) {
        if (minutes < 45 || exs.length >= 8) exs.pop();
        const x = fromSlot('core'); if (x) exs.push(x);
      }
      // Noch Zeit übrig: weitere Übungen aus der Vorlage, Bauch bleibt am Ende
      const most = L ? 8 : minutes > 60 ? 8 : 7;
      for (; at < list.length && exs.length < most; at++) {
        if (list[at] === 'core' && hasCore()) continue;
        const x = take(list[at], (y) => fitsMuscles(y) && exsSec(exs.concat(y)) <= (minutes - bal) * 60); if (!x) continue;
        const last = exs[exs.length - 1];
        if (last && last.role === 'core') exs.splice(-1, 0, x); else exs.push(x);
      }
      fitTime(exs, minutes - bal);
      exs.sort((a, b) => (a.role === 'core') - (b.role === 'core')); // Bauch ans Ende, der Rest behält die Reihenfolge
      const big = exs.findIndex((x) => ['main', 'comp'].includes(x.role) && x.name !== 'Hyperextensions'); if (exs.length > 2 && big > 0 && (exs[0].name === 'Hyperextensions' || exs[0].role === 'iso')) exs.unshift(exs.splice(big, 1)[0]); // leichte Übung nie vor der ersten schweren
      if (bal) exs.push(steadyEx(bal / 2));
    }
    const first = {}; exs.forEach((x) => { if (x.at < 2) first[x.at] = x.name; delete x.at; });
    return { name, week: week || '', focus, exercises: exs, first };
  };
  const nameDays = (keys, labelOf) => {
    const totals = {}, seen = {};
    keys.forEach((k) => { const n = labelOf(k); totals[n] = (totals[n] || 0) + 1; });
    return keys.map((k) => { const n = labelOf(k); seen[n] = (seen[n] || 0) + 1; return totals[n] > 1 ? n + ' ' + seen[n] : n; });
  };
  const FOCUS_TXT = { gkA: 'Ganzer Körper', gkB: 'Ganzer Körper', gkC: 'Ganzer Körper', push: 'Brust, Schultern, Trizeps', pull: 'Rücken, hintere Schulter, Bizeps', beine: 'Beine, Po', ok: 'Brust, Rücken, Schultern, Arme', okA: 'Brust, Rücken, Schultern, Arme', okB: 'Rücken, Brust, Schultern, Arme', uk: 'Beine, Po, Rumpf', kA: 'Kniebeuge, Bankdrücken', kB: 'Kreuzheben, Schulterdrücken', kC: 'Kniebeuge, Bankdrücken', kSq: 'Kniebeuge, Beine', kBp: 'Bankdrücken, Oberkörper', kDl: 'Kreuzheben, hintere Kette', kOhp: 'Schulterdrücken, Oberkörper', kDl2: 'Kreuzheben, dazu Kniebeuge', kOhp2: 'Schulterdrücken, dazu Bankdrücken', k1: 'Kniebeuge, Bankdrücken, Kreuzheben', kPl: 'Kreuzheben, dazu Bankdrücken', kPl2: 'Kreuzheben, Oberkörper', kBp2: 'Bankdrücken, etwas leichter', fA: 'Ganzkörper-Zirkel', fB: 'Ganzkörper-Zirkel', fC: 'Ganzkörper-Zirkel',
    ok3: 'Brust, Rücken, Schultern, Arme', uk3: 'Beine, Po, Rumpf', gk3: 'Ganzer Körper', ukB: 'Beine, Po, Rumpf', beineB: 'Beine, Po', obA: 'Brust, Rücken, Schultern, Arme', obB: 'Rücken, Brust, Schultern, Arme', obK: 'Bankdrücken, Rudern, Schultern', fO: 'Oberkörper-Zirkel', locker: 'Ausdauer, ruhiges Tempo', beweglich: 'Hüfte, Rücken, Schultern' };
  let planName = '', focusTxt = '';
  /* Sätze pro Muskel in einer Woche, Helfer zählen anteilig */
  const weekSets = (ds) => { const s = {}; ds.forEach((d) => d.exercises.forEach((x) => Object.entries(loadOf(x.name)).forEach(([m, v]) => { if (x.mode === 'kraft' || x.role) s[m] = (s[m] || 0) + v * x.sets; }))); return s; };
  /* Mehr Sätze, als die App selbst empfiehlt, bringt kaum mehr Muskeln und kostet Erholung: bei der kleinsten Übung für diesen Muskel kürzen */
  const weekCap = (ds) => {
    const top = SET_BAND[level][1] * 1.15;
    for (let i = 0; i < 40; i++) {
      const s = weekSets(ds), m = Object.keys(s).filter((k) => s[k] > top + 0.01).sort((a, b) => s[b] - s[a])[0]; if (!m) return;
      const l = ds.flatMap((d) => d.exercises).filter((x) => (loadOf(x.name)[m] || 0) >= 0.5 && x.role !== 'main' && x.sets > 2);
      if (!l.length) { // überall schon zwei Sätze: dann eine Übung weniger, wo am selben Tag noch eine für diesen Muskel steht
        const hits = (d) => d.exercises.filter((x) => (loadOf(x.name)[m] || 0) >= 0.5), d = ds.filter((x) => x.exercises.length > 3 && hits(x).length > 1).sort((a, b) => hits(b).length - hits(a).length || b.exercises.length - a.exercises.length)[0]; if (!d) return;
        const x = hits(d).filter((y) => y.role !== 'main').pop(); if (!x) return; d.exercises.splice(d.exercises.indexOf(x), 1); continue;
      }
      const pos = (x) => ds.find((d) => d.exercises.includes(x)).exercises.indexOf(x); l.sort((a, b) => b.sets - a.sets || pos(b) - pos(a))[0].sets--; // die Übungen weiter hinten zuerst
    }
  };
  /* Schwerpunkt: Jeder Muskel daraus bekommt etwa drei Sätze pro Woche mehr. Erst eine eigene Übung, wo noch keine steht, dann mehr Sätze,
     und wenn die Zeit voll ist, im Tausch gegen Sätze für etwas anderes. Klappt das nicht, sagt der Plan es */
  const focusUp = (ds) => {
    const want = [...new Set((f.focus || []).flatMap((x) => FOCUS_MUSCLE[x] || []))].filter((m) => legs || !['quads', 'hams', 'po', 'waden'].includes(m)); if (!want.length) return [];
    const base = weekSets(ds), round = type === 'functional', direct = (x, m) => (loadOf(x.name)[m] || 0) >= 1, limit = minutes * 60 + TIME_SLACK, lift = ds.filter((d) => d.exercises.some((x) => x.role));
    const dayOf = (d, m) => d.exercises.reduce((a, x) => a + (loadOf(x.name)[m] || 0) * x.sets, 0), cost = (x) => (x.ss ? 60 : 45 + (x.rest || 60));
    // Platz schaffen: Sätze kleiner Übungen, die mit dem Schwerpunkt nichts zu tun haben, zuletzt eine ganze davon
    const room = (d, sec) => {
      for (let i = 0; i < 8 && exsSec(d.exercises) + sec > limit; i++) {
        const free = d.exercises.filter((x) => x.role && x.role !== 'main' && !want.some((m) => (loadOf(x.name)[m] || 0) >= 0.5)), small = free.filter((x) => x.role !== 'comp');
        const cut = small.concat(free).find((x) => x.sets > 2) || null; if (cut) { cut.sets--; continue; }
        const last = small.filter((x) => x.role === 'iso').pop(); if (!last || d.exercises.length < 5) return false; d.exercises.splice(d.exercises.indexOf(last), 1);
      }
      return exsSec(d.exercises) + sec <= limit;
    };
    const add = (m) => {
      const days = lift.slice().sort((a, b) => dayOf(a, m) - dayOf(b, m)), has = days.filter((d) => d.exercises.some((x) => direct(x, m)));
      // Neue Übung an einem Tag ohne eigene Übung für diesen Muskel
      if (has.length < Math.min(lift.length, 2) || !has.length) for (const d of days.filter((x) => !has.includes(x))) {
        if (d.exercises.length > 8 || (round && d.exercises.length > 7)) continue;
        ctx.dayUsed = new Set(d.exercises.map((x) => x.name));
        const x = fromSlot(FOCUS_SLOT[m]); if (!x || !((loadOf(x.name)[m] || 0) >= 0.5) || d.exercises.some((y) => y.name === x.name)) continue;
        x.sets = round ? d.exercises[0].sets : Math.min(3, x.sets);
        if (dayOf(d, m) + x.sets * (loadOf(x.name)[m] || 0) > MUSCLE_MAX || !room(d, x.sets * cost(x))) { ctx.used.delete(x.name); continue; }
        if (round) { const at = d.exercises.length - 1; x.ss = true; x.rest = 45; d.exercises.splice(at, 0, x); }
        else { const big = d.exercises.map((y) => ['main', 'comp'].includes(y.role)).lastIndexOf(true); d.exercises.splice(big + 1 || d.exercises.length, 0, x); } // gleich nach den großen Übungen
        return true;
      }
      if (round) return false;
      for (const d of days) { // ein Satz mehr
        const x = d.exercises.filter((y) => (loadOf(y.name)[m] || 0) >= 0.5 && y.role && y.sets < (L ? 5 : 4)).sort((a, b) => (loadOf(b.name)[m] || 0) - (loadOf(a.name)[m] || 0) || a.sets - b.sets)[0];
        if (x && dayOf(d, m) + 1 <= MUSCLE_MAX + 1 && room(d, cost(x))) { x.sets++; return true; }
      }
      return false;
    };
    const gain = (m) => (weekSets(ds)[m] || 0) - (base[m] || 0), goal = round ? 2 : 3, stuck = new Set();
    for (let i = 0; i < 24; i++) { const m = want.filter((k) => !stuck.has(k) && gain(k) < goal - 0.01).sort((a, b) => gain(a) - gain(b))[0]; if (!m) break; if (!add(m)) stuck.add(m); }
    return (f.focus || []).filter((x) => (FOCUS_MUSCLE[x] || []).some((m) => gain(m) < 1.5));
  };

  if (type === 'bodybuilding' || type === 'kraft' || type === 'functional') {
    const keys = SPLITS[type](nDays, level, equipment, f.goal, legs);
    const names = nameDays(keys, (k) => DAY_T[k][0]);
    planName = SPLIT_NAME[type](nDays, level, equipment, f.goal, legs);
    const weeks = f.ab && type !== 'functional' ? ['A', 'B'] : [''];
    // Unter 45 Minuten reicht die Zeit nur für einen Tag mit Bauch pro Woche, bei 20 Minuten gar nicht.
    const coreKeys = keys.map((k, i) => CORE_DAYS.includes(k) && type !== 'functional' && minutes >= 30 && (minutes >= 45 || i === keys.findIndex((x) => CORE_DAYS.includes(x))));
    // Ab fünf Tagen kein Bauch am Push-Tag: Viermal pro Woche reicht
    const slots = (k) => (nDays >= 5 && k === 'push' ? dayT(k, f.goal, minutes).filter((s) => s !== 'core') : dayT(k, f.goal, minutes)), first = [];
    const short = (n) => n.replace(/ \(.*?\)| KH$| Maschine$/g, ''), focusOf = (k, d) => { const t = FOCUS_TXT[k] || ''; return type !== 'kraft' || t.split(/, (?:dazu )?/).slice(0, 2).every((w) => d.exercises.some((x) => x.name.toLowerCase().includes({ Schulterdrücken: 'press', Oberkörper: '', Beine: '', 'hintere Kette': '' }[w] ?? w.toLowerCase()))) ? t : d.exercises.slice(0, 2).map((x) => short(x.name)).join(', '); };
    const calm = (k, i) => calmDay(k, Object.assign({}, f, { equipment }), i).map((x) => Object.assign(x, { mode: detectMode(x.name, x.reps), ss: false, alt: [] }));
    weeks.forEach((w) => keys.forEach((k, i) => { if (!DAY_T[k][1].length) { days.push({ name: names[i] + (w ? ' ' + w : ''), week: w, focus: FOCUS_TXT[k], exercises: calm(k, i) }); return; }
      ctx.avoid = w && first[i] ? new Set(days[i].exercises.map((x) => x.name)) : null;
      const d = strengthDay(names[i] + (w ? ' ' + w : ''), FOCUS_TXT[k], slots(k), w, coreKeys[i], first[i]); first[i] = first[i] || d.first; delete d.first; d.focus = focusOf(k, d); days.push(d); }));
    ctx.avoid = null;
    // Viele Tage mit vielen Übungen summieren sich: dann eine Übung für den vollen Muskel weniger, nie weniger Runden. Mehr Zeit heißt sonst weniger Training
    const lifts = () => days.flatMap((d) => d.exercises).filter((x) => x.role && !ENDURANCE_GROUPS.includes(exGroup(x.name)));
    for (let i = 0; type === 'functional' && i < 12 && tooMuch(lifts(), FUNC_WEEK); i++) {
      const s = weekSets(days), m = Object.keys(s).sort((a, b) => s[b] - s[a])[0], d = days.filter((x) => x.exercises.length > 5 && x.exercises.some((y) => y.role && (loadOf(y.name)[m] || 0) >= 0.5)).sort((a, b) => b.exercises.length - a.exercises.length)[0]; if (!d) break;
      const x = d.exercises.filter((y) => y.role && (loadOf(y.name)[m] || 0) >= 0.5).pop(); d.exercises.splice(d.exercises.indexOf(x), 1); d.exercises.forEach((y, k, l) => { y.ss = k < l.length - 1; y.rest = y.ss ? 45 : 90; });
    }
    weeks.forEach((w) => {
      const own = days.filter((d) => d.week === w); if (type === 'bodybuilding') weekCap(own);
      const miss = focusUp(own); if (w !== 'B' && (f.focus || []).length) focusTxt = (f.focus || []).length > 4 ? 'Bei so vielen Schwerpunkten verteilt sich das Training wieder auf alles. Zwei reichen.' : miss.length ? `${miss.join(' und ')}: mehr ${miss.length > 1 ? 'passen' : 'passt'} bei dieser Zeit nicht in die Woche, ohne dass anderes zu kurz kommt.` : `Mehr Sätze für ${f.focus.join(' und ')}.`;
    });
  } else if (type === 'ausdauer') {
    const sports = (f.sports && f.sports.length ? f.sports : ['Laufen']).filter((s) => SPORT_EX[s]);
    const main = sports[0] || 'Laufen';
    let rot = 0;
    const start = ENDURANCE_NEW[nDays].map((k) => (k === 'gehen' && (main !== 'Laufen' || sports.length > 3) ? 'neu' : k));
    // Vier Sportarten an vier Tagen: Dann ist für den Stabi-Tag kein Platz
    const kinds = !isNew(answers) ? ENDURANCE_SPLIT[nDays] : start.filter((k) => k === 'neu').length < Math.min(sports.length, nDays) ? start.map((k) => (k === 'stabi' ? 'neu' : k)) : start;
    // Mehr Sportarten als Tage: Die ersten zählen, der Plan sagt es dazu
    const share = isNew(answers) ? [] : shareSports(kinds, sports.length ? sports.slice(0, nDays) : ['Laufen']), used = new Set();
    kinds.forEach((k, i) => {
      const sport = k === 'neu' ? sports[rot++ % sports.length] : share[i] || main; used.add(sport);
      const d = enduranceDay(k, sport, f, L);
      ctx.dayUsed = new Set();
      const exs = d.exercises.map((x) => (x.slot ? fromSlot(x.slot) : Object.assign(x, { mode: detectMode(x.name, x.reps), ss: false, alt: [] }))).filter(Boolean);
      if (k === 'intervall' || k === 'tempo' || k === 'stabi') fitCardio(exs, minutes, k === 'intervall' ? 4 : 2);
      days.push({ name: d.name, week: '', focus: d.focus, exercises: exs });
    });
    const dn = nameDays(days.map((d) => d.name), (n) => n); days.forEach((d, i) => { d.name = dn[i]; });
    planName = 'Ausdauer · ' + sports.filter((s) => used.has(s)).join(', ');
    const out = sports.filter((s) => !used.has(s)); if (out.length) focusTxt = `Für ${out.join(' und ')} ist an ${nOf(nDays, 'Tag', 'Tagen')} kein Platz mehr. Mit mindestens ${sports.length} Tagen kommt alles dran.`;
  } else if (type === 'hyrox') {
    ctx.pref = null; // Stationen in Katalog-Reihenfolge: Original zuerst, sonst Ersatz
    const kinds = (newRunner(answers) || f.goal === 'finish' ? HYROX_NEW : HYROX_SPLIT)[nDays]; // zum Ankommen reicht lockeres Laufen, schnelle Einheiten helfen für die Zeit
    // Die echten Stationen dürfen an mehreren Tagen vorkommen, dafür trainiert man ja. Ersatz nur, wo das Gerät fehlt
    const station = (slot) => { const used = ctx.used; ctx.used = new Set(); const p = pickSlot(slot, ctx); ctx.used.forEach((n) => used.add(n)); ctx.used = used; return p; };
    kinds.forEach((k) => {
      const d = hyroxDay(k, f, L, kinds);
      ctx.dayUsed = new Set();
      let exs;
      if (d.strength) { ctx.pref = EQ_PREF[level]; ctx.type = 'bodybuilding'; exs = strengthDay(d.name, d.focus, d.strength).exercises; ctx.pref = null; ctx.type = type; }
      else exs = d.exercises.map((x) => {
        if (!x.slot) return Object.assign(x, { mode: detectMode(x.name, x.reps), ss: false, alt: [] });
        const p = station(x.slot); if (!p) return null;
        // Erfassungsart aus dem Katalog, nicht aus der Vorlage: Ersatzübungen werden oft nach Wiederholungen erfasst.
        const mode = detectMode(p.e.n, '');
        const reps = mode === 'strecke' ? x.reps : mode === 'zeit' ? '30-45 s' : (/\d\s*(m|km)/.test(x.repsK) ? '12' : x.repsK);
        const real = STATION[x.slot] || [], instead = real.length && real[0] !== p.e.n ? `Statt ${real[1] || real[0]}.` : '';
        return { name: p.e.n, mode, sets: x.sets, reps, rpe: 8, rest: x.rest || (k === 'stationen' ? 60 : 0), ss: false, notes: [instead, SIDE_NOTE[p.e.n] || (x.notes === 'Pro Bein.' && mode === 'strecke' ? '' : x.notes)].filter(Boolean).join(' '), alt: p.alts, extra: x.extra };
      }).filter(Boolean);
      if (k === 'comp') fitPairs(exs, minutes); else if (!d.strength && k !== 'locker') fitCardio(exs, minutes, k === 'intervall' ? 4 : 2);
      days.push({ name: d.name, week: '', focus: d.focus, exercises: exs });
    });
    const hn = nameDays(days.map((d) => d.name), (n) => n); days.forEach((d, i) => { d.name = hn[i]; });
    planName = 'Hyrox · ' + nOf(nDays, 'Einheit', 'Einheiten');
  } else {
    // Ab 60 neu dabei: Aufstehen vom Stuhl gehört dazu, das braucht man jeden Tag. Langes Stützen dagegen nicht
    const chair = steady ? byName(['Kniebeuge auf den Stuhl'], (e) => careOk(e, f)) : [], core = chair.concat(slotList('core', '', { equipment: 'bodyweight', level, care: careOf(f), noJump: true, pref: null })).filter((e) => !steady || !/stütz/i.test(e.n)), goal = MOBIL_GOAL[f.goal] ? f.goal : 'beweglich', turn = {}, max = minutes * 60 + TIME_SLACK;
    const fits = (n) => careOk(catEntry(n) || {}, f), POOL = Object.fromEntries(Object.entries(MOBIL).map(([k, l]) => [k, l.filter(fits)])), order = MOBIL_GOAL[goal].filter((a) => POOL[a].length), back = MOBIL_BACK.filter(fits);
    const hold = (n) => ({ name: n, mode: 'zeit', sets: 2, reps: '45-60 s', rpe: 5, rest: 15, ss: false, notes: SIDE_NOTE[n] || '', alt: [] });
    const firm = (n) => { const m = detectMode(n, ''); return { name: n, mode: m, sets: 2, reps: m === 'zeit' ? '30-45 s' : (KG_REPS[n] || ['10', '10', '12'])[L], rpe: 6, rest: 30, ss: false, notes: SIDE_NOTE[n] || '', alt: [] }; };
    for (let i = 0; i < nDays; i++) {
      const end = [core.length && core[i % core.length].n, back.length && back[i % back.length]].slice(0, minutes < 30 ? Math.min(1, MOBIL_CORE[goal]) : MOBIL_CORE[goal]).filter(Boolean).map(firm).concat(steady ? steadyEx() : []), exs = [], areas = [];
      for (let k = 0; k < order.length * 2 && exs.length < 8 - end.length; k++) { // reihum aus jedem Bereich die nächste Übung, solange Zeit ist
        const a = order[k % order.length], t = turn[a] || 0, l = POOL[a], free = l.map((_, j) => l[(t + j) % l.length]).find((n) => !exs.some((x) => x.name === n));
        if (!free) continue;
        if (exs.length > 1 && exsSec(exs.concat(hold(free), end)) > max) break;
        exs.push(hold(free)); turn[a] = l.indexOf(free) + 1; if (!areas.includes(a)) areas.push(a);
      }
      if (goal !== 'regeneration') { exs.forEach((x) => { x.sets = 3; }); if (exsSec(exs.concat(end)) > max) exs.forEach((x) => { x.sets = 2; }); }
      days.push({ name: goal === 'regeneration' ? 'Lockern' : 'Mobilität', week: '', focus: areas.map((a) => MOBIL_AREA[a]).join(', '), exercises: exs.concat(end) });
    }
    const mn = nameDays(days.map((d) => d.name), (n) => n); days.forEach((d, i) => { d.name = mn[i]; });
    planName = 'Mobilität · ' + nDays + '× pro Woche';
  }

  // In der Wohnung sind 20 bis 40 Meter am Stück selten möglich
  if (isHome(equipment)) days.forEach((d) => d.exercises.forEach((x) => { if (['carry', 'lunges'].includes(exGroup(x.name)) && modeOf(x) === 'strecke') x.notes = [x.notes, TO_AND_FRO].filter(Boolean).join(' '); }));
  days.forEach((d) => d.exercises.forEach((x) => { delete x.role; delete x.extra; }));
  const t = typeOf(type);
  return {
    name: planName,
    summary: [summaryFor(type, level, nDays, planName, Object.assign({}, answers, { type, goal: f.goal })), focusTxt, careNote(f), ageNote(f), eventNote(f), longNote(answers, days)].filter(Boolean).join(' '),
    progression: progressionFor(type, level, cyc, answers),
    weeks: cyc.weeks, scale: cyc.scale, rir: cyc.rir, repeat: cyc.repeat, cycles: cyc.cycles, calm: cyc.calm,
    // Wofür der Plan gedacht ist. Danach richten sich Vorschläge, Tauschen und Grenzen
    place: ['ausdauer', 'mobility'].includes(type) ? undefined : equipment, gear: isHome(equipment) && type !== 'ausdauer' && type !== 'mobility' ? (Array.isArray(f.gear) ? f.gear.slice() : undefined) : undefined,
    eventAt: eventWeeks(f) ? f.eventAt : undefined,
    type: t.id, goal: ['ausdauer', 'hyrox'].includes(type) ? f.goal : undefined, days
  };
}
/* Termin: Der Plan endet mit der Terminwoche, und sie ist leichter. Studien zeigen: Weniger Umfang bei gleichem Tempo macht vor dem Wettkampf schneller */
function eventNote(f) {
  const n = eventIn(f); if (!n) return '';
  const when = keyToDate(f.eventAt).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
  if (n === 1) return `Dein Termin am ${when} ist schon diese Woche. Mach bis dahin nur noch wenig und locker, der Plan passt für die Zeit danach.`;
  if (n > EVENT_MAX) return `Bis zu deinem Termin am ${when} sind es noch ${n} Wochen. Mach erst diesen Plan zu Ende und erstell danach den nächsten.`;
  return `Der Plan endet mit deinem Termin am ${when}. Die letzte Woche ist leichter, damit du ausgeruht bist.${n < 5 ? ' In so kurzer Zeit wird man kaum noch fitter, es geht vor allem darum, frisch anzukommen.' : ''}`;
}
function summaryFor(type, level, n, planName, f) {
  const pa = pauseOf(f), who = pa === 'lang' || pa === 'jahr' ? 'Zum Wiedereinstieg' : { anfaenger: 'Für Anfänger', leicht: 'Für leicht Fortgeschrittene', fortgeschritten: 'Für Fortgeschrittene' }[level], goal = labelOf(typeOf(type).goals, f.goal);
  const run = !(f.sports || []).length || f.sports[0] === 'Laufen', legs = !careOf(f).includes('beine');
  const what = type === 'ausdauer' ? (isNew(f) ? (run ? 'Laufen und Gehen im Wechsel, ohne schnelle Einheiten' : 'kurze, lockere Einheiten ohne schnelle Abschnitte') : n > 1 && !noFast(f) ? 'meist lockere Einheiten, dazu schnelle Abschnitte' : 'lockere Einheiten')
    : type === 'hyrox' ? (n > 1 ? `Kraft, ${{ finish: 'lockeres Laufen und die Stationen', zeit: `${newRunner(f) || noFast(f) ? 'lockeres' : 'schnelles'} Laufen und die Stationen`, doubles: 'Laufen und kurze, schnelle Stationen' }[f.goal] || 'Laufen und die Stationen'}` : 'Laufen im Wechsel mit den Stationen')
    : type === 'mobility' ? { ruecken: 'vor allem Rücken, Brust und Hüfte, dazu Übungen, die den Rumpf stärken', regeneration: 'sanfte Übungen für den ganzen Körper, ohne Anstrengung' }[f.goal] || 'Übungen für Hüfte, Rücken, Beine und Schultern, dazu etwas für den Rumpf'
    : type === 'functional' ? `Zirkel aus Kraft- und Ausdauerübungen, Pause erst nach jeder Runde${n > (level === 'fortgeschritten' ? 4 : 3) ? '. Dazwischen liegen ruhige Tage, damit du dich erholst' : ''}`
    : f.goal === 'gesund' ? `Kraft für ${legs ? 'den ganzen Körper' : 'Oberkörper und Rumpf'} mit mittlerer Anstrengung${n > 3 ? ', dazwischen lockere Ausdauer und Beweglichkeit' : ''}`
    : f.equipment === 'bodyweight' ? 'Übungen mit dem eigenen Körper in passenden Varianten'
    : type === 'kraft' && f.goal === 'allkraft' ? 'große Übungen mit mittleren Wiederholungen'
    : type === 'kraft' && f.goal === 'powerlifting' && f.equipment !== 'home-db' && legs ? 'Kniebeuge, Bankdrücken und Kreuzheben stehen im Mittelpunkt, alles andere unterstützt sie'
    : type === 'kraft' ? (f.equipment === 'home-db' ? 'schwere Grundübungen mit Kurzhanteln, dazu Zusatzübungen' : careOf(f).length ? 'große Übungen, die dazu passen, dazu Zusatzübungen' : 'die großen Übungen mit der Langhantel, dazu Zusatzübungen')
    : level !== 'anfaenger' ? 'Grund- und Isolationsübungen gemischt' : (f.equipment || 'gym') === 'gym' ? 'gut erlernbare, meist geführte Übungen' : 'gut erlernbare Übungen';
  const what1 = { hyrox: 'Hyrox-Vorbereitung', mobility: 'Mobilitätstraining' }[type] || planName; // „4 Einheiten mit 4 Trainingstagen“ wäre doppelt
  const apart = n > 1 && n < 4 && ['bodybuilding', 'kraft', 'functional'].includes(type) && !/Unter/.test(planName); // jedes Mal sind dieselben Muskeln dran
  return `${what1} mit ${n} Trainingstag${n === 1 ? '' : 'en'} pro Woche${planName === goal ? '' : ` für das Ziel „${goal}“`}. ${who}: ${what}.${apart ? ' Am besten liegt zwischen den Trainings ein freier Tag.' : ''}${aimNote(f) ? ' ' + aimNote(f) : ''}`;
}
/* Was das gewählte Ziel am Plan ändert, in einem Satz. Steht im Plan und beim Einstieg */
function aimNote(f) {
  const legs = !careOf(f).includes('beine'), lunge = !careOf(withAge(f)).some((c) => ['knie', 'alter'].includes(c));
  if (f.type === 'bodybuilding') return { definition: `Du trainierst wie beim Muskelaufbau, damit die Muskeln bleiben.${isNew(f) ? ' Fang mit leichten Gewichten an, ans Limit musst du nie.' : ''} Das Fett verlierst du über das Essen.`, form: f.equipment === 'bodyweight' || !legs ? '' : 'Schultern, Rücken und Po kommen früh im Training dran.', gesund: +f.days < 4 ? 'Dazu tun dir zwei bis drei zügige Spaziergänge oder Radfahrten pro Woche gut.' : '' }[f.goal] || '';
  if (f.type === 'kraft') return f.goal === 'allkraft' ? (!legs ? '' : lunge ? 'Tragen und Ausfallschritte gehören dazu, weil beides im Alltag hilft.' : 'Tragen gehört dazu, weil es im Alltag hilft.') : f.goal !== 'powerlifting' || !legs ? '' : f.equipment === 'home-db' ? 'Für Powerlifting brauchst du eine Langhantel. Ohne sie trainierst du die gleichen Muskeln mit Kurzhanteln.' : +f.days > 1 ? 'Bankdrücken kommt mehrmals pro Woche dran, dazu jede Woche Kniebeuge und Kreuzheben.' : 'Mit einem Tag pro Woche ist es derselbe Plan wie bei „Maximalkraft“. Ab zwei Tagen kommt mehr Bankdrücken dazu.';
  if (f.type === 'hyrox') return f.goal === 'doubles' ? 'An den Stationen arbeitest du kurz und schnell mit kleinen Pausen, so wie im Wechsel mit deinem Partner.' : newRunner(f) || f.goal === 'finish' ? 'Schnelle Läufe sind noch nicht dabei. Erst zählt, dass du die Strecke gut durchhältst, deshalb werden die Läufe nach und nach länger.' : '';
  // Einstieg: Der eigentliche Plan für 5 km, 10 km oder Halbmarathon kommt erst danach
  if (f.type === 'ausdauer' && isNew(f) && LONG_RUN[f.goal]) return `Erst lernst du, 30 Minuten am Stück zu laufen, das sind etwa 3 bis 4 km. Danach erstellst du dir den Plan für ${{ k5: '5 km', k10: '10 km', hm: 'den Halbmarathon' }[f.goal]}.`;
  if (f.type === 'ausdauer' && f.goal === 'abnehmen') return 'Abnehmen klappt vor allem über das Essen. Die Einheiten helfen dabei und machen dich fitter.';
  return '';
}
function progressionFor(type, level, cyc, f) {
  if (type === 'functional') return `Steigere langsam: erst mehr Wiederholungen oder Zeit, dann mehr Gewicht. In Woche ${cyc.weeks} ist Deload: weniger Runden und etwas leichter. Danach beginnt der Zyklus von vorn.`;
  const body = f.equipment === 'bodyweight', calm = calmCycle(Object.assign({}, f, { type })), light = (cyc.rir || []).map((v, i) => (v === 'D' ? i + 1 : 0)).filter(Boolean);
  if (cyc.scale === 'rir') return `${body ? 'Steigere erst die Wiederholungen. Schaffst du deutlich mehr als geplant, nimm etwas Gewicht in den Rucksack oder tausch die Übung gegen eine schwerere.' : 'Steigere Gewicht oder Wiederholungen, sobald du das obere Ende des Bereichs schaffst.'} ${calm === CALM_RIR.schonend ? 'Du hörst immer auf, wenn noch mindestens 3 Wiederholungen gingen.' : 'Die Wochen werden härter (weniger Wiederholungen im Tank).'} In Woche ${cyc.weeks} ist Deload: ${body ? 'weniger Wiederholungen' : 'Gewicht etwa 10 % runter'}, halbe Sätze. Danach beginnt Zyklus 2${calm ? '' : ', der etwas härter wird'}.${!isNew(f) && (pauseOf(f) === 'lang' || pauseOf(f) === 'jahr') ? ' Weil du länger nicht trainiert hast, fängst du leichter an. Hast du in den ersten Tagen starken Muskelkater, lass pro Übung einen Satz weg.' : ''}${pauseOf(f) === 'jahr' && planLevel(f) !== baseLevel(f) ? ' Nach Zyklus 1 kannst du dir einen neuen Plan mit mehr Sätzen erstellen.' : ''}`;
  const run = type === 'hyrox' || !(f.sports || []).length || f.sports.includes('Laufen'), rest = light.length ? ` ${light.length > 1 ? `In den Wochen ${light.slice(0, -1).join(', ')} und ${light[light.length - 1]}` : `In Woche ${light[0]}`} machst du etwa die Hälfte, im gleichen Tempo wie sonst.` : ' Bist du länger müde, mach eine Woche nur die Hälfte, im gleichen Tempo wie sonst.';
  if (type === 'ausdauer' && isNew(f)) return run ? 'Du läufst nach und nach länger am Stück, die App nennt dir die Minuten. Trag ein, wie anstrengend es war: War es zu viel, geht sie eine Stufe zurück. Schaffst du 20 bis 30 Minuten ohne Gehpause, ist es Zeit für einen neuen Plan.' : 'Erst länger, dann schneller: Jedes Mal kommt ein bisschen dazu, solange es sich leicht anfühlt.';
  if (type === 'hyrox') return `Steigere langsam: Die Läufe werden nach und nach länger, an den Stationen steigt erst das Gewicht, dann das Tempo.${rest} ${newRunner(f) || f.goal === 'finish' ? 'Zwei bis drei Wochen vor dem Rennen lohnt sich eine Generalprobe: achtmal 500 m laufen und dazwischen jede Station mit der halben Menge.' : 'Lockere Läufe wirklich locker halten.'}`;
  if (type === 'ausdauer') return `Steigere langsam: erst länger oder mehr Abschnitte, dann schneller.${run ? ' Beim Laufen ist keine Einheit mehr als etwa 10 % weiter als deine längste in den letzten 30 Tagen.' : ''}${rest} Lockere Einheiten wirklich locker halten.`;
  return 'Steigere langsam: erst länger halten, dann tiefer in die Position. Es soll ziehen, aber nie weh tun.';
}
function skeletonJSON(sk) {
  return JSON.stringify({ name: sk.name, summary: sk.summary, weeks: sk.weeks, progression: sk.progression, scale: sk.scale, rir: sk.rir, repeat: sk.repeat, days: sk.days.map((d) => ({ name: d.name, week: d.week, focus: d.focus, exercises: d.exercises.map((e) => ({ name: e.name, mode: e.mode, sets: e.sets, reps: e.reps, rpe: e.rpe, rest: e.rest, ss: e.ss, notes: e.notes, alt: e.alt })) })) });
}
