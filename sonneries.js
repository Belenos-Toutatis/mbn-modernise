// MBN modernisé — sonneries du minuteur, toutes synthétisées (aucun fichier audio).
//
// Le moteur de synthèse et les airs viennent de l'application « Plan de classe »
// du même auteur (github.com/Belenos-Toutatis/plan-de-classe, licence MIT),
// version 2.175.0, repris tels quels entre les deux repères ci-dessous : ne pas
// les retoucher ici, mais les recopier quand le plan de classe évolue. Les
// identifiants de ce bloc sont donc ceux du plan de classe.
// Les airs sont du domaine public (classique, traditionnel). Les thèmes de jeux
// vidéo protégés du plan de classe (Pac-Man, Mario) ne sont PAS repris : ce
// dépôt est public. « Korobeïniki » (air de Tetris) est un air populaire russe.
//
//   mbnSonneries.groupes                → [{ nom, sons: [[valeur, nom affiché], …] }]
//   mbnSonneries.jouer({ type, volume, apercu, cible })  → durée en millisecondes
//   mbnSonneries.arreter()
//   mbnSonneries.periode(date)          → nom de la période de l'année en cours
//   mbnSonneries.periodes, .fetes       → pour l'écran de réglage
//   mbnSonneries.zones                  → [[valeur, nom], …] : zones du calendrier scolaire embarqué
//   mbnSonneries.calendrierJusquA(zone) → dernier jour connu du calendrier de la zone ('AAAA-MM-JJ')
//   mbnSonneries.reglerPeriodes(prefs)  → { starts: { rentree: 'jj/mm' }, ends: { … }, off: { halloween: true },
//                                           zone: 'B', vacances: [{ debut: 'AAAA-MM-JJ', fin: 'AAAA-MM-JJ' }] }

globalThis.mbnSonneries = (() => {
// ======== Début du code repris du plan de classe ========
// (Extension) Ce que le plan de classe prend dans son application : les airs en
// ondes carrées admis par le tirage, et les réglages (dates, zone, vacances).
const _TIMER_THEME_TYPES = ['tetris'];
let _prefsSaisons = null;   // { starts, ends, off, zone, vacances } venus des réglages de l'extension
function _rotDate(k) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
function _rotKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
// Calendrier scolaire OFFICIEL, embarqué (l'app marche hors ligne et sa CSP ne laisse sortir que vers
// GitHub) : jeu de données « Calendrier scolaire » du ministère (data.education.gouv.fr,
// fr-en-calendrier-scolaire), relevé le 2026-12-03, années 2025-2026 à 2027-2028. Dates de jours de
// VACANCES, du premier au dernier inclus (le jeu donne la reprise des cours : on garde la veille) ;
// population « élèves », second degré pour la Polynésie. Pour la dernière année, seul le début de l'été
// est publié : fin posée au 31 août. Demande de l'utilisateur (2026-12-03) : « les vacances devraient se
// régler toutes seules […] juste un bouton de sélection des zones scolaires ». ⚠️ À rafraîchir quand le
// ministère publie l'année suivante (un test échoue quand il reste moins de huit mois de calendrier).
const _VAC_OFFICIAL = {
  'A': [['2025-10-18', '2025-11-02', 'Toussaint'], ['2025-12-20', '2026-01-04', 'Noël'], ['2026-02-07', '2026-02-22', 'Hiver'], ['2026-04-04', '2026-04-19', 'Printemps'], ['2026-05-14', '2026-05-17', 'Ascension'], ['2026-07-04', '2026-08-31', 'Été'], ['2026-10-17', '2026-11-01', 'Toussaint'], ['2026-12-19', '2027-01-03', 'Noël'], ['2027-02-13', '2027-02-28', 'Hiver'], ['2027-04-10', '2027-04-25', 'Printemps'], ['2027-05-07', '2027-05-07', 'Ascension'], ['2027-07-03', '2027-09-01', 'Été'], ['2027-10-23', '2027-11-07', 'Toussaint'], ['2027-12-18', '2028-01-02', 'Noël'], ['2028-02-19', '2028-03-05', 'Hiver'], ['2028-04-22', '2028-05-08', 'Printemps'], ['2028-05-25', '2028-05-28', 'Ascension'], ['2028-07-04', '2028-08-31', 'Été']],
  'B': [['2025-10-18', '2025-11-02', 'Toussaint'], ['2025-12-20', '2026-01-04', 'Noël'], ['2026-02-14', '2026-03-01', 'Hiver'], ['2026-04-11', '2026-04-26', 'Printemps'], ['2026-05-14', '2026-05-17', 'Ascension'], ['2026-07-04', '2026-08-31', 'Été'], ['2026-10-17', '2026-11-01', 'Toussaint'], ['2026-12-19', '2027-01-03', 'Noël'], ['2027-02-20', '2027-03-07', 'Hiver'], ['2027-04-17', '2027-05-02', 'Printemps'], ['2027-05-07', '2027-05-07', 'Ascension'], ['2027-07-03', '2027-09-01', 'Été'], ['2027-10-23', '2027-11-07', 'Toussaint'], ['2027-12-18', '2028-01-02', 'Noël'], ['2028-02-05', '2028-02-20', 'Hiver'], ['2028-04-08', '2028-04-23', 'Printemps'], ['2028-05-25', '2028-05-28', 'Ascension'], ['2028-07-04', '2028-08-31', 'Été']],
  'C': [['2025-10-18', '2025-11-02', 'Toussaint'], ['2025-12-20', '2026-01-04', 'Noël'], ['2026-02-21', '2026-03-08', 'Hiver'], ['2026-04-18', '2026-05-03', 'Printemps'], ['2026-05-14', '2026-05-17', 'Ascension'], ['2026-07-04', '2026-08-31', 'Été'], ['2026-10-17', '2026-11-01', 'Toussaint'], ['2026-12-19', '2027-01-03', 'Noël'], ['2027-02-06', '2027-02-21', 'Hiver'], ['2027-04-03', '2027-04-18', 'Printemps'], ['2027-05-07', '2027-05-07', 'Ascension'], ['2027-07-03', '2027-09-01', 'Été'], ['2027-10-23', '2027-11-07', 'Toussaint'], ['2027-12-18', '2028-01-02', 'Noël'], ['2028-02-12', '2028-02-27', 'Hiver'], ['2028-04-15', '2028-05-01', 'Printemps'], ['2028-05-25', '2028-05-28', 'Ascension'], ['2028-07-04', '2028-08-31', 'Été']],
  'Corse': [['2025-10-18', '2025-11-02', 'Toussaint'], ['2025-12-20', '2026-01-04', 'Noël'], ['2026-02-14', '2026-03-01', 'Hiver'], ['2026-04-11', '2026-04-26', 'Printemps'], ['2026-05-15', '2026-05-15', 'Ascension'], ['2026-07-04', '2026-09-02', 'Été'], ['2026-10-17', '2026-11-01', 'Toussaint'], ['2026-12-19', '2027-01-03', 'Noël'], ['2027-02-13', '2027-02-28', 'Hiver'], ['2027-04-10', '2027-04-25', 'Printemps'], ['2027-05-07', '2027-05-09', 'Ascension']],
  'Guadeloupe': [['2025-10-17', '2025-11-01', 'Toussaint'], ['2025-12-19', '2026-01-03', 'Noël'], ['2026-02-06', '2026-02-21', 'Carnaval'], ['2026-04-01', '2026-04-18', 'Pâques'], ['2026-07-03', '2026-08-30', 'Été'], ['2026-10-16', '2026-11-01', 'Toussaint'], ['2026-12-18', '2027-01-02', 'Noël'], ['2027-02-05', '2027-02-20', 'Carnaval'], ['2027-03-24', '2027-04-10', 'Pâques']],
  'Guyane': [['2025-10-17', '2025-11-01', 'Toussaint'], ['2025-12-19', '2026-01-03', 'Noël'], ['2026-02-06', '2026-02-21', 'Carnaval'], ['2026-03-31', '2026-04-14', 'Pâques'], ['2026-05-13', '2026-05-16', 'Ascension'], ['2026-07-03', '2026-08-30', 'Été'], ['2026-10-16', '2026-11-01', 'Toussaint'], ['2026-12-18', '2027-01-02', 'Noël'], ['2027-02-05', '2027-02-16', 'Carnaval'], ['2027-03-24', '2027-04-10', 'Pâques'], ['2027-04-28', '2027-05-08', 'Ascension']],
  'Martinique': [['2025-10-17', '2025-11-01', 'Toussaint'], ['2025-12-19', '2026-01-03', 'Noël'], ['2026-02-06', '2026-02-21', 'Carnaval'], ['2026-04-01', '2026-04-18', 'Pâques'], ['2026-05-13', '2026-05-16', 'Ascension'], ['2026-07-03', '2026-08-30', 'Été'], ['2026-10-19', '2026-11-01', 'Toussaint'], ['2026-12-18', '2027-01-02', 'Noël'], ['2027-02-05', '2027-02-20', 'Carnaval'], ['2027-03-23', '2027-03-30', 'Pâques'], ['2027-05-05', '2027-05-08', 'Ascension']],
  'Mayotte': [['2025-10-11', '2025-10-26', 'Toussaint'], ['2025-12-13', '2026-01-11', 'Noël'], ['2026-02-28', '2026-03-08', 'Carnaval'], ['2026-04-30', '2026-05-17', 'Printemps'], ['2026-07-04', '2026-08-23', 'Été'], ['2026-10-10', '2026-10-25', 'Toussaint'], ['2026-12-12', '2027-01-10', 'Noël'], ['2027-02-20', '2027-03-07', 'Carnaval'], ['2027-04-30', '2027-05-17', 'Printemps'], ['2027-07-10', '2027-08-22', 'Été'], ['2027-10-09', '2027-10-24', 'Toussaint'], ['2027-12-11', '2028-01-09', 'Noël'], ['2028-02-19', '2028-03-05', 'Carnaval'], ['2028-04-29', '2028-05-14', 'Printemps'], ['2028-07-08', '2028-08-20', 'Été']],
  'Polynésie': [['2025-09-12', '2025-09-20', 'Septembre'], ['2025-10-24', '2025-11-08', 'Novembre'], ['2025-12-12', '2026-01-10', 'Noël'], ['2026-02-13', '2026-02-21', 'Février'], ['2026-03-27', '2026-04-11', 'Pâques'], ['2026-05-22', '2026-05-30', 'Mai'], ['2026-07-03', '2026-08-09', 'Été'], ['2026-09-11', '2026-09-19', 'Septembre'], ['2026-10-23', '2026-11-07', 'Novembre'], ['2026-12-11', '2027-01-09', 'Noël'], ['2027-02-12', '2027-02-20', 'Février'], ['2027-03-26', '2027-04-10', 'Pâques'], ['2027-05-14', '2027-05-22', 'Mai'], ['2027-07-02', '2027-08-22', 'Été'], ['2027-09-24', '2027-10-02', 'Septembre'], ['2027-11-05', '2027-11-13', 'Novembre'], ['2027-12-17', '2028-01-15', 'Noël'], ['2028-02-18', '2028-03-04', 'Février'], ['2028-04-07', '2028-04-16', 'Pâques'], ['2028-05-19', '2028-05-27', 'Mai'], ['2028-07-07', '2028-08-20', 'Été']],
  'Réunion': [['2025-10-11', '2025-10-26', 'Vacances après 1ère période'], ['2025-12-19', '2026-01-20', 'Été austral'], ['2026-02-28', '2026-03-15', 'Vacances après 3ème période'], ['2026-05-02', '2026-05-17', 'Vacances après 4ème période'], ['2026-07-04', '2026-08-17', 'Hiver austral'], ['2026-10-10', '2026-10-25', 'Vacances après 1ère période'], ['2026-12-19', '2027-01-31', 'Été austral'], ['2027-03-16', '2027-03-29', 'Vacances après 3ème période'], ['2027-05-05', '2027-05-18', 'Vacances après 4ème période'], ['2027-07-03', '2027-08-31', 'Hiver austral']],
  'SPM': [['2025-10-20', '2025-11-01', 'Toussaint'], ['2025-12-18', '2026-01-03', 'Noël'], ['2026-02-12', '2026-02-28', 'Hiver'], ['2026-04-09', '2026-04-25', 'Printemps'], ['2026-05-12', '2026-05-16', 'Ascension'], ['2026-07-01', '2026-08-31', 'Été'], ['2026-10-19', '2026-10-31', 'Toussaint'], ['2026-12-17', '2027-01-02', 'Noël'], ['2027-02-18', '2027-03-06', 'Hiver'], ['2027-04-15', '2027-05-01', 'Printemps'], ['2027-05-04', '2027-05-08', 'Ascension'], ['2027-06-30', '2027-08-31', 'Été']],
};
const _VAC_ZONES = [['A', 'Zone A'], ['B', 'Zone B'], ['C', 'Zone C'], ['Corse', 'Corse'], ['Guadeloupe', 'Guadeloupe'], ['Guyane', 'Guyane'],
  ['Martinique', 'Martinique'], ['Mayotte', 'Mayotte'], ['Polynésie', 'Polynésie française'], ['Réunion', 'La Réunion'], ['SPM', 'Saint-Pierre-et-Miquelon']];
function _vacOfficial(z) { return (Object.prototype.hasOwnProperty.call(_VAC_OFFICIAL, z) ? _VAC_OFFICIAL[z] : []).map(([debut, fin, nom]) => ({ debut, fin, nom, officiel: true })); }
// (Extension) Vacances de l'établissement : celles de la zone choisie (calendrier officiel embarqué)
// et les autres jours sans cours saisis à la main.
function _vacList() {
  const p = _prefsSaisons || {};
  const manuelles = (Array.isArray(p.vacances) ? p.vacances : []).filter(v => v && _rotDate(v.debut) && _rotDate(v.fin) && v.debut <= v.fin);
  return [..._vacOfficial(typeof p.zone === 'string' ? p.zone : ''), ...manuelles].sort((a, b) => a.debut.localeCompare(b.debut));
}
const _NOTE_HZ = {
  'C3':130.81,'C#3':138.59,'D3':146.83,'D#3':155.56,'E3':164.81,'F3':174.61,'F#3':185.00,'G3':196.00,'G#3':207.65,'A3':220.00,'A#3':233.08,'B3':246.94,
  'C4':261.63,'C#4':277.18,'D4':293.66,'D#4':311.13,'E4':329.63,'F4':349.23,'F#4':369.99,'G4':392.00,'G#4':415.30,'A4':440.00,'A#4':466.16,'B4':493.88,
  'C5':523.25,'C#5':554.37,'D5':587.33,'D#5':622.25,'E5':659.25,'F5':698.46,'F#5':739.99,'G5':783.99,'G#5':830.61,'A5':880.00,'A#5':932.33,'B5':987.77,
  'C6':1046.50,'C#6':1108.73,'D6':1174.66,'D#6':1244.51,'E6':1318.51,'F6':1396.91,'F#6':1479.98,'G6':1567.98,'G#6':1661.22,'A6':1760.00,'A#6':1864.66,'B6':1975.53,
  'C7':2093.00,
};

// ═══════════════════════════════════════════════════════════════════
// 🎼 SONS SOIGNÉS ET MUSIQUES DE NOËL (v2.171.0)
// ═══════════════════════════════════════════════════════════════════
// Demande de l'utilisateur (2026-12-01) : un jeu de sonneries classiques « jouées plus finement,
// plus travaillées », et un jeu de musiques de Noël. Toujours AUCUN échantillon (l'app reste
// hors ligne et mono-fichier) : chaque instrument est synthétisé —
//   · additif à partiels inharmoniques (cloche d'église, bol chantant, glockenspiel, célesta,
//     boîte à musique, marimba, vibraphone avec trémolo) ;
//   · FM (cloche tubulaire) ;
//   · corde pincée de Karplus-Strong, calculée dans un AudioBuffer et accordée juste par un
//     passe-tout (harpe, contrebasse pizzicato) ;
//   · bruit filtré (grelots du traîneau) ; dents de scie filtrées (cuivres) ; orgue additif.
// Toutes les voix passent par un bus créé une fois par gain maître : réverbération synthétique
// + limiteur (la somme des notes ne sature jamais). Le volume et la coupure du son restent
// ceux des sonneries historiques (gain maître, `_noiseStopSound`, fermeture du contexte).
// Les motifs y accèdent par `_sndKit(blip)` : les deux fabriques de blip (sonomètre, minuteur)
// attachent au blip son contexte (`ctx`), sa sortie (`dest`), son origine (`at`) et `track`
// (enregistre une source à arrêter). Un blip sans contexte (tests) retombe sur le blip simple.
// La durée renvoyée par un motif est sa durée MUSICALE ; la résonance au-delà est notée dans
// `blip.ringEnd`, que les appelants attendent avant de fermer le contexte.
// Fermer un AudioContext sans bruit : close() renvoie une PROMESSE, rejetée si le contexte est déjà
// fermé — un try/catch ne la rattrape pas. Signalé par l'utilisateur (v2.172.1) : changer de son
// pendant un aperçu fermait l'ancien contexte, puis sa minuterie le refermait → « Une erreur est
// survenue » (InvalidStateError: Cannot close a closed AudioContext).
function _audioClose(ctx) {
  if (!ctx || ctx.state === 'closed' || typeof ctx.close !== 'function') return;
  try { const p = ctx.close(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
}
const _SND_NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function _sndHz(spec) {
  if (typeof spec === 'number') return spec;
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(String(spec || ''));
  if (!m) return 0;
  const midi = 12 * (+m[3] + 1) + _SND_NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * Math.pow(2, (midi - 69) / 12);
}
// Transpose d'un nombre de demi-tons (renvoie une fréquence).
function _sndShift(spec, semi) { const f = _sndHz(spec); return f > 0 ? f * Math.pow(2, semi / 12) : 0; }

const _SND_GAIN = 0.34;   // niveau d'une voix à vel = 1, avant le limiteur
// Instruments. gain : rattrapage de niveau mesuré (rendu hors ligne : sans lui, cloche tubulaire, bol,
// vibraphone, harpe et Westminster sonnaient 5 à 8 dB sous la cloche historique).
// add : parts = [rapport, amplitude, part de la résonance] ; det = désaccord (cents)
// de deux oscillateurs par partiel (battements) ; trem = trémolo (Hz). ring = résonance (s).
const _SND_INSTR = {
  bell:     { type: 'add', gain: 1.4, atk: .002, rev: .5, det: 2.5, ring: 3.6, parts: [[.25, .28, 1], [.5, .42, .85], [.6, .38, .7], [.75, .18, .5], [1, 1, .6], [1.25, .28, .35], [1.5, .18, .3], [2, .22, .22], [2.66, .09, .14], [3.2, .05, .1]] },
  tubular:  { type: 'fm', gain: 2, atk: .002, rev: .42, ring: 2.6, ratio: 3.5, index: 1.6, modDec: .5 },
  glock:    { type: 'add', atk: .001, rev: .3, ring: 1.4, parts: [[1, 1, 1], [2.76, .28, .35], [5.4, .1, .15], [8.93, .04, .08]] },
  celesta:  { type: 'add', atk: .003, rev: .36, ring: 1.3, parts: [[1, 1, 1], [2, .14, .4], [3, .05, .2], [4.2, .05, .12]] },
  musicbox: { type: 'add', atk: .001, rev: .3, ring: 1.5, parts: [[1, 1, 1], [2, .06, .5], [6.27, .16, .12], [17.55, .03, .04]] },
  marimba:  { type: 'add', atk: .005, rev: .2, ring: .9, parts: [[1, 1, 1], [3.99, .2, .2], [9.9, .04, .06]] },
  vibes:    { type: 'add', gain: 1.6, atk: .004, rev: .4, ring: 2.6, trem: 5.4, parts: [[1, 1, 1], [4, .1, .3], [10, .02, .1]] },
  bowl:     { type: 'add', gain: 1.9, atk: .03, rev: .45, ring: 6, det: 7, parts: [[1, 1, 1], [2.71, .55, .8], [5.15, .24, .5], [8.17, .1, .3]] },
  harp:     { type: 'ks', gain: 1.35, rev: .34, ring: 2.2, bright: .55, damp: .9985, amp: .9 },
  bass:     { type: 'ks', rev: .12, ring: 1.3, bright: .35, damp: .994, amp: 1 },
  brass:    { type: 'brass', rev: .3, ring: .4 },
  organ:    { type: 'organ', rev: .4, ring: .8 },
  // Sonneries des saisons (v2.174.0). oct : second jeu de cordes à l'octave (clavecin, 8' + 4').
  harpsi:   { type: 'ks', gain: 1.15, rev: .26, ring: 1.3, bright: .97, damp: .9968, amp: .8, oct: .32 },
  piano:    { type: 'add', gain: 1.25, atk: .003, rev: .3, ring: 1.8, det: 1.2, parts: [[1, 1, 1], [2.003, .45, .55], [3.008, .2, .35], [4.016, .11, .25], [5.03, .06, .18], [6.05, .035, .12]] },
  xylo:     { type: 'add', gain: 1.2, atk: .001, rev: .2, ring: .45, parts: [[1, 1, 1], [3.02, .32, .25], [6.3, .1, .1]] },
  flute:    { type: 'flute', gain: 1.1, rev: .38, ring: .6 },
  strings:  { type: 'strings', gain: 1.5, rev: .42, ring: .8 },
};
// Corde pincée de Karplus-Strong. Le filtre moyenneur ajoute une demi-période d'échantillon ;
// un passe-tout rattrape la fraction restante (sans lui, un sol aigu sonnait 22 cents trop bas).
function _sndKsFill(d, sr, f, bright, damp) {
  const D = sr / f - 0.5;
  let N = Math.floor(D), frac = D - N;
  if (frac < 0.1) { N -= 1; frac += 1; }
  N = Math.max(2, N);
  const C = (1 - frac) / (1 + frac);
  const line = new Float32Array(N);
  let prev = 0, mean = 0, peak = 0;
  for (let i = 0; i < N; i++) { prev += bright * ((Math.random() * 2 - 1) - prev); line[i] = prev; mean += prev; }
  mean /= N;
  for (let i = 0; i < N; i++) { line[i] -= mean; peak = Math.max(peak, Math.abs(line[i])); }
  if (peak > 0) for (let i = 0; i < N; i++) line[i] /= peak;
  let p = 0, apX = 0, apY = 0;
  for (let i = 0; i < d.length; i++) {
    const a = line[p], b = line[(p + 1) % N];
    d[i] = a;
    const lp = damp * 0.5 * (a + b);
    const ap = C * lp + apX - C * apY; apX = lp; apY = ap;
    line[p] = ap;
    p = (p + 1) % N;
  }
}
const _sndKsCache = new Map();
const _sndBuses = new WeakMap();
const _sndNoiseBufs = new WeakMap();
function _sndBus(ctx, dest) {
  let b = _sndBuses.get(dest);
  if (b) return b;
  const comp = ctx.createDynamicsCompressor();   // limiteur
  comp.threshold.value = -9; comp.knee.value = 6; comp.ratio.value = 16; comp.attack.value = 0.003; comp.release.value = 0.25;
  comp.connect(dest);
  const dry = ctx.createGain(); dry.connect(comp);
  // Réverbération : réponse impulsionnelle synthétique (bruit stéréo à décroissance, 2,4 s).
  const len = Math.floor(ctx.sampleRate * 2.4), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  const rev = ctx.createConvolver(); rev.buffer = ir;
  const wet = ctx.createGain(); wet.gain.value = 0.32;
  rev.connect(wet); wet.connect(comp);
  b = { dry, rev };
  _sndBuses.set(dest, b);
  return b;
}
function _sndKit(blip) {
  const kit = { end: 0 };
  const mark = e => { if (e > kit.end) kit.end = e; if (e > (blip.ringEnd || 0)) blip.ringEnd = e; };
  const ctx = blip.ctx;
  if (!ctx || !blip.dest) {   // fabrique sans contexte audio (tests) : repli sur le blip simple
    kit.note = (kind, spec, start, ring, vel) => { const f = _sndHz(spec); const r = ring || (_SND_INSTR[kind] || {}).ring || 1; if (f > 0) blip(f, start, Math.max(.05, r), Math.min(.9, vel || .8), 'sine'); mark(start + r); return start + r; };
    kit.sleigh = start => mark(start + .25);
    kit.slide = (a, b, start, dur, vel) => { const f = _sndHz(a); if (f > 0) blip(f, start, Math.max(.05, dur), Math.min(.9, vel || .7), 'sawtooth'); mark(start + dur); return start + dur; };
    kit.drum = (kind, start) => { mark(start + .3); return start + .3; };
    return kit;
  }
  const bus = _sndBus(ctx, blip.dest), at = blip.at || 0, sr = ctx.sampleRate, nyq = sr / 2.2;
  const track = typeof blip.track === 'function' ? blip.track : () => {};
  const voiceOut = (rev, pan, gain) => {
    const g = ctx.createGain(); g.gain.value = _SND_GAIN * (gain || 1);
    let node = g;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); node = p; }
    node.connect(bus.dry);
    if (rev > 0) { const s = ctx.createGain(); s.gain.value = rev; node.connect(s); s.connect(bus.rev); }
    return g;
  };
  const perc = (g, t, peak, atk, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + atk + dec); };
  const osc = (type, f, t, stopAt, dest, detune) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (detune) o.detune.value = detune; o.connect(dest); o.start(t); o.stop(stopAt); track(o); return o; };
  const additive = (f, t, ring, vel, P, pan) => {
    const out = voiceOut(P.rev, pan, P.gain);
    let end = t;
    for (const [r, a, k] of P.parts) {
      const fr = f * r; if (fr <= 20 || fr >= nyq) continue;
      const dec = Math.max(0.06, ring * k), dets = P.det ? [-P.det, P.det] : [0];
      for (const dt of dets) {
        const g = ctx.createGain(); g.connect(out);
        perc(g, t, vel * a / dets.length, P.atk, dec);
        osc('sine', fr, t, t + P.atk + dec + 0.05, g, dt);
      }
      end = Math.max(end, t + P.atk + dec);
    }
    if (P.trem) {   // trémolo du vibraphone : le gain oscille autour de 70 % de sa valeur
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      out.gain.value = _SND_GAIN * (P.gain || 1) * 0.7; lg.gain.value = _SND_GAIN * (P.gain || 1) * 0.28; lfo.frequency.value = P.trem;
      lfo.connect(lg); lg.connect(out.gain); lfo.start(t); lfo.stop(end + 0.05); track(lfo);
    }
    return end;
  };
  const fm = (f, t, ring, vel, P, pan) => {
    const out = voiceOut(P.rev, pan, P.gain), g = ctx.createGain(); g.connect(out);
    perc(g, t, vel, P.atk, ring);
    const car = osc('sine', f, t, t + P.atk + ring + 0.05, g);
    const mg = ctx.createGain(), idx = P.index * f * P.ratio;
    mg.gain.setValueAtTime(idx, t); mg.gain.exponentialRampToValueAtTime(Math.max(1, idx * 0.04), t + ring * P.modDec);
    mg.connect(car.frequency);
    osc('sine', f * P.ratio, t, t + P.atk + ring + 0.05, mg);
    return t + P.atk + ring;
  };
  const pluck = (f, t, ring, vel, P, pan) => {
    const n = Math.max(64, Math.floor(sr * Math.min(ring, 4)));
    const key = sr + '|' + f.toFixed(2) + '|' + n + '|' + P.bright + '|' + P.damp;
    let buf = _sndKsCache.get(key);
    if (!buf) {
      buf = ctx.createBuffer(1, n, sr); _sndKsFill(buf.getChannelData(0), sr, f, P.bright, P.damp);
      if (_sndKsCache.size > 80) _sndKsCache.clear();
      _sndKsCache.set(key, buf);
    }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const out = voiceOut(P.rev, pan, P.gain), g = ctx.createGain(), end = t + n / sr;
    g.gain.setValueAtTime(vel * P.amp, t); g.gain.setValueAtTime(vel * P.amp, Math.max(t, end - 0.08)); g.gain.linearRampToValueAtTime(0, end);
    src.connect(g); g.connect(out); src.start(t); src.stop(end + 0.02); track(src);
    if (P.oct && f * 2 < nyq) pluck(f * 2, t, ring * .8, vel * P.oct, { ...P, oct: 0 }, pan);
    return end;
  };
  const brass = (f, t, hold, vel, P, pan) => {
    const out = voiceOut(P.rev, pan), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    lp.type = 'lowpass'; lp.Q.value = 1.2;
    lp.frequency.setValueAtTime(Math.min(nyq, f * 1.2), t); lp.frequency.exponentialRampToValueAtTime(Math.min(nyq, f * 7), t + 0.06); lp.frequency.exponentialRampToValueAtTime(Math.min(nyq, f * 3), t + 0.3);
    lp.connect(g); g.connect(out);
    const h = Math.max(0.08, hold);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel * 0.5, t + 0.035); g.gain.linearRampToValueAtTime(vel * 0.4, t + Math.min(h, 0.2));
    g.gain.setValueAtTime(vel * 0.4, t + h); g.gain.exponentialRampToValueAtTime(0.0001, t + h + 0.14);
    for (const dt of [-7, 7]) osc('sawtooth', f, t, t + h + 0.2, lp, dt);
    return t + h + 0.14;
  };
  const organ = (f, t, hold, vel, P, pan) => {
    const out = voiceOut(P.rev, pan), h = Math.max(0.1, hold);
    for (const [r, a, dt] of [[1, 1, -4], [1, .6, 4], [2, .45, 0], [3, .18, 0], [4, .14, 0]]) {
      const fr = f * r; if (fr >= nyq) continue;
      const g = ctx.createGain(); g.connect(out);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * a * 0.32, t + 0.07); g.gain.setValueAtTime(vel * a * 0.32, t + h); g.gain.linearRampToValueAtTime(0, t + h + 0.35);
      osc('sine', fr, t, t + h + 0.4, g, dt);
    }
    return t + h + 0.35;
  };
  // Vibrato : un LFO qui module le désaccord (cents) des oscillateurs, après un court délai.
  const vibrato = (oscs, t, end, rate, cents, delay) => {
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = rate; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(cents, t + delay);
    lfo.connect(lg); oscs.forEach(o => lg.connect(o.detune)); lfo.start(t); lfo.stop(end); track(lfo);
  };
  const noiseBuf = () => {
    let nb = _sndNoiseBufs.get(ctx);
    if (!nb) { nb = ctx.createBuffer(1, sr, sr); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; _sndNoiseBufs.set(ctx, nb); }
    return nb;
  };
  // Flûte : fondamentale presque pure, deux harmoniques faibles, souffle filtré, vibrato retardé.
  const flute = (f, t, hold, vel, P, pan) => {
    const out = voiceOut(P.rev, pan, P.gain), h = Math.max(0.08, hold), end = t + h + 0.12, oscs = [];
    for (const [r, a] of [[1, 1], [2, .16], [3, .05]]) {
      if (f * r >= nyq) continue;
      const g = ctx.createGain(); g.connect(out);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel * a * 0.55, t + 0.05); g.gain.setValueAtTime(vel * a * 0.55, t + h); g.gain.exponentialRampToValueAtTime(0.0001, end);
      oscs.push(osc('sine', f * r, t, end + 0.02, g));
    }
    vibrato(oscs, t, end, 5, 9, Math.min(.25, h * .6));
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
    src.buffer = noiseBuf(); bp.type = 'bandpass'; bp.frequency.value = Math.min(nyq, f * 2); bp.Q.value = 1.5;
    ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(vel * 0.06, t + 0.03); ng.gain.exponentialRampToValueAtTime(vel * 0.015, t + 0.12); ng.gain.setValueAtTime(vel * 0.015, t + h); ng.gain.linearRampToValueAtTime(0, end);
    src.connect(bp); bp.connect(ng); ng.connect(out); src.start(t, Math.random() * 0.5, Math.min(0.95, end - t + 0.05)); track(src);
    return end;
  };
  // Cordes frottées : trois dents de scie désaccordées, filtre doux, attaque lente, vibrato.
  const strings = (f, t, hold, vel, P, pan) => {
    const out = voiceOut(P.rev, pan, P.gain), lp = ctx.createBiquadFilter(), g = ctx.createGain(), h = Math.max(0.1, hold), end = t + h + 0.3;
    lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.value = Math.min(nyq, f * 4.5);
    lp.connect(g); g.connect(out);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel * 0.3, t + 0.09); g.gain.setValueAtTime(vel * 0.3, t + h); g.gain.exponentialRampToValueAtTime(0.0001, end);
    const oscs = [-9, 0, 9].map(dt => osc('sawtooth', f, t, end + 0.02, lp, dt));
    vibrato(oscs, t, end, 5.6, 7, Math.min(.2, h * .5));
    return end;
  };
  // Une note. start : s (relatif au motif) ; ring : résonance, ou durée TENUE pour cuivres, orgue, flûte et cordes.
  kit.note = (kind, spec, start, ring, vel = .8, pan = 0) => {
    const P = _SND_INSTR[kind], f = _sndHz(spec);
    if (!P || !(f > 0)) return start;
    const t = at + start, r = ring || P.ring;
    const end = P.type === 'fm' ? fm(f, t, r, vel, P, pan) : P.type === 'ks' ? pluck(f, t, r, vel, P, pan)
      : P.type === 'brass' ? brass(f, t, r, vel, P, pan) : P.type === 'organ' ? organ(f, t, r, vel, P, pan)
      : P.type === 'flute' ? flute(f, t, r, vel, P, pan) : P.type === 'strings' ? strings(f, t, r, vel, P, pan) : additive(f, t, r, vel, P, pan);
    mark(end - at);
    return end - at;
  };
  // Glissando de trombone (Poisson d'avril) : une dent de scie filtrée qui glisse de `a` à `b`.
  kit.slide = (a, b, start, dur, vel = .7, pan = 0) => {
    const fa = _sndHz(a), fb = _sndHz(b);
    if (!(fa > 0) || !(fb > 0)) return start;
    const t = at + start, out = voiceOut(0.25, pan), lp = ctx.createBiquadFilter(), g = ctx.createGain(), end = t + dur;
    lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(Math.min(nyq, fa * 2), t); lp.frequency.linearRampToValueAtTime(Math.min(nyq, fa * 5), t + 0.08); lp.frequency.exponentialRampToValueAtTime(Math.min(nyq, fb * 2), end);
    lp.connect(g); g.connect(out);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel * 0.45, t + 0.05); g.gain.setValueAtTime(vel * 0.45, end - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, end + 0.05);
    for (const dt of [-6, 6]) { const o = osc('sawtooth', fa, t, end + 0.08, lp, dt); o.frequency.setValueAtTime(fa, t + Math.min(.12, dur * .3)); o.frequency.exponentialRampToValueAtTime(fb, end); }
    mark(start + dur + 0.05);
    return start + dur;
  };
  // Percussions : timbale (accordée), caisse claire, grosse caisse, claquement de mains.
  kit.drum = (kind, start, vel = .7, spec) => {
    const t = at + start, out = voiceOut(kind === 'timp' ? 0.3 : 0.15, 0);
    const noise = (type, freq, q, peak, dec, t0) => {
      const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noiseBuf(); fl.type = type; fl.frequency.value = freq; fl.Q.value = q;
      perc(g, t0, peak, 0.001, dec); src.connect(fl); fl.connect(g); g.connect(out); src.start(t0, Math.random() * 0.5, dec + 0.05); track(src);
    };
    let len = .3;
    if (kind === 'timp') {
      const f = _sndHz(spec || 'D3') || 147, g = ctx.createGain(); g.connect(out);
      perc(g, t, vel * 1.1, 0.004, 1.3);
      const o = osc('sine', f * 1.04, t, t + 1.4, g); o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
      const g2 = ctx.createGain(); g2.connect(out); perc(g2, t, vel * .35, 0.003, .5); osc('sine', f * 1.5, t, t + .6, g2);
      noise('lowpass', 900, .7, vel * .45, .08, t); len = 1.3;
    } else if (kind === 'snare') {
      noise('bandpass', 3200, .8, vel * 1.1, .16, t);
      const g = ctx.createGain(); g.connect(out); perc(g, t, vel * .5, 0.001, .08); osc('triangle', 190, t, t + .12, g); len = .2;
    } else if (kind === 'kick') {
      const g = ctx.createGain(); g.connect(out); perc(g, t, vel * 1.3, 0.002, .32);
      const o = osc('sine', 130, t, t + .4, g); o.frequency.exponentialRampToValueAtTime(48, t + .25); len = .35;
    } else {   // clap : trois bouffées rapprochées
      for (let i = 0; i < 3; i++) noise('bandpass', 1300, 1.1, vel * (i < 2 ? .7 : 1), i < 2 ? .02 : .12, t + i * 0.011);
      len = .16;
    }
    mark(start + len);
    return start + len;
  };
  // Grelots du traîneau : quelques grains de bruit résonant, plus deux tintements aigus.
  kit.sleigh = (start, vel = .6) => {
    const nb = noiseBuf();
    const t = at + start, out = voiceOut(0.18, (Math.random() - 0.5) * 0.4);
    for (let k = 0; k < 4; k++) {
      const tk = t + k * 0.011 + Math.random() * 0.006;
      const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = nb; bp.type = 'bandpass'; bp.frequency.value = 5200 + Math.random() * 4800; bp.Q.value = 9;
      perc(g, tk, vel * (k ? 0.55 : 1) * 1.6, 0.002, 0.07 + Math.random() * 0.05);
      src.connect(bp); bp.connect(g); g.connect(out);
      src.start(tk, Math.random() * 0.75, 0.2); track(src);
    }
    for (let k = 0; k < 2; k++) {
      const tk = t + Math.random() * 0.03, g = ctx.createGain(); g.connect(out);
      perc(g, tk, vel * 0.22, 0.001, 0.12);
      osc('sine', 4300 + Math.random() * 3800, tk, tk + 0.16, g);
    }
    mark(start + 0.25);
  };
  return kit;
}
// Mélodie : notes = [[note | [notes], temps, vel?], …] en battements de `beat` secondes ; 0 = silence.
// o : start (s), vel, ring (résonance), hold (part tenue pour cuivres et orgue), pan.
function _sndSeq(kit, kind, notes, beat, o = {}) {
  let s = o.start || 0;
  for (const [spec, b, v] of notes) {
    const dur = b * beat;
    for (const sp of (Array.isArray(spec) ? spec : [spec])) {
      if (sp && _sndHz(sp) > 0) kit.note(kind, sp, s, o.hold ? dur * o.hold : (o.ring || 0), v ?? o.vel ?? .8, o.pan || 0);
    }
    s += dur;
  }
  return s;
}
const _sndChord = (kit, kind, notes, start, ring, vel, spread) => notes.forEach((n, i) => kit.note(kind, n, start + i * (spread || 0), ring, vel, (i / Math.max(1, notes.length - 1) - 0.5) * 0.5));

// ── Motifs : chacun reçoit le kit et renvoie sa durée musicale (s) ──
// Mélodies de Noël : uniquement des airs du domaine public (Pierpont 1857, Gruber 1818, chants
// traditionnels allemand et anglais, Mason 1839 d'après Haendel, Léontovytch 1914). « Petit papa
// Noël » (1946) est encore protégé : volontairement absent.
const _SND_PATTERNS = {
  // Carillon de Westminster (1793) : la demi-heure — deux « changes » — puis la cloche des heures.
  westminster: k => {
    const n = .58; let s = 0;
    for (const c of [['E5', 'G#5', 'F#5', 'B4'], ['E5', 'F#5', 'G#5', 'E5']]) {
      c.forEach((x, i) => k.note('bell', x, s + i * n, 3.2, i === 3 ? .95 : .8, [-.25, .15, -.1, .25][i]));
      s += 5 * n;
    }
    k.note('bell', 'E4', s + n * .5, 5.5, 1);
    return s + n * .5 + 1.4;
  },
  tubular: k => { k.note('tubular', 'E5', 0, 2.6, .9, -.15); k.note('tubular', 'C5', .62, 3, .85, .15); return 1.9; },
  bowl: k => { k.note('bowl', 'D4', 0, 6, .95); return 4.2; },
  marimba: k => {
    const e = .13;
    _sndSeq(k, 'marimba', [['C5', 1], ['E5', 1], ['G5', 1], ['C6', 2], ['A5', 1], ['G5', 2], ['E5', 1], ['G5', 1], [['C6', 'G5', 'E5', 'C5'], 4]], e, { vel: .85 });
    k.note('marimba', 'C4', 10 * e, 1.2, .55);
    return 14 * e + .3;
  },
  vibes: k => {
    ['C4', 'E4', 'G4', 'B4', 'D5'].forEach((x, i) => k.note('vibes', x, i * .08, 3, .62, (i - 2) * .12));
    k.note('vibes', 'G5', .95, 2.4, .5, .2);
    return 2.4;
  },
  musicbox: k => {
    const e = .17;
    const end = _sndSeq(k, 'musicbox', [['E5', 1], ['G5', 1], ['C6', 2], ['B5', 1], ['G5', 1], ['A5', 1], ['G5', 1], ['E5', 2], ['D5', 1], ['E5', 1], ['C5', 4]], e, { vel: .85 });
    _sndSeq(k, 'musicbox', [[['C4', 'G4'], 4], [['G3', 'D4'], 4], [['A3', 'E4'], 4], [['C4', 'G4'], 4]], e, { vel: .3 });
    return end;
  },
  harp: k => {
    const g = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'];
    g.forEach((x, i) => k.note('harp', x, i * .05, 2.2, .5 + .03 * i, (i / g.length - .5) * .6));
    const t = g.length * .05 + .15;
    _sndChord(k, 'harp', ['C3', 'G3', 'C4', 'E4', 'G4'], t, 2.6, .8, .025);
    return t + 1.4;
  },
  celesta: k => {
    const d = ['C7', 'G6', 'E6', 'C6', 'G5', 'E5', 'C5'];
    d.forEach((x, i) => k.note('celesta', x, i * .085, 1.6, .75, i % 2 ? .25 : -.25));
    d.forEach((x, i) => k.note('celesta', x, .75 + i * .085, 1.6, .3, i % 2 ? -.3 : .3));
    k.note('celesta', 'C6', 1.5, 2, .6);
    return 2.2;
  },
  awaken: k => {   // Réveil en douceur : un accord brisé qui revient, de plus en plus présent
    let s = 0;
    for (let i = 0; i < 4; i++) {
      const v = .35 + i * .2;
      ['C5', 'E5', 'G5'].forEach((x, j) => k.note('marimba', x, s + j * .14, .9, v));
      k.note('marimba', i === 3 ? 'C6' : 'G4', s + .42, 1.1, v);
      s += .8;
    }
    return s + .3;
  },

  // ── Musiques de Noël ──
  'noel-vent': k => {   // Vive le vent (Jingle Bells, J. Pierpont, 1857) — le refrain
    const b = .27;
    const mel = [['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', .5], ['E5', 4],
                 ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5], ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4]];
    const end = _sndSeq(k, 'celesta', mel, b, { vel: .85 });
    _sndSeq(k, 'glock', mel.map(([n, d]) => [_sndShift(n, 12), d]), b, { vel: .2 });
    const chord = { C: ['E4', 'G4', 'C5'], F: ['F4', 'A4', 'C5'], G: ['F4', 'G4', 'B4'] };
    [['C3', 'G2', 'C'], ['C3', 'G2', 'C'], ['C3', 'G2', 'C'], ['C3', 'G2', 'C'], ['F2', 'C3', 'F'], ['C3', 'G2', 'C'], ['G2', 'D3', 'G'], ['C3', 'G2', 'C']].forEach(([r1, r2, c], i) => {
      const s = i * 4 * b;
      k.note('bass', r1, s, 1.2, .9);
      if (i < 7) {
        k.note('bass', r2, s + 2 * b, 1.2, .8);
        chord[c].forEach(x => { k.note('harp', x, s + b, .9, .3); k.note('harp', x, s + 3 * b, .9, .3); });
      } else _sndChord(k, 'harp', ['C4', 'E4', 'G4', 'C5'], s, 2.4, .5, .03);
    });
    for (let q = 0; q < 28; q++) k.sleigh(q * b, q % 4 === 0 ? .75 : .5);
    k.sleigh(28 * b, .8);
    k.note('bell', 'C6', 28 * b, 3, .45);
    return end + .4;
  },
  'noel-nuit': k => {   // Douce nuit (F. X. Gruber, 1818) — la première moitié
    const b = .4;
    const end = _sndSeq(k, 'vibes', [['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['D5', 2], ['D5', 1], ['B4', 3], ['C5', 2], ['C5', 1], ['G4', 3]], b, { vel: .8, ring: 2.6 });
    const arp = { C: ['C3', 'G3', 'C4', 'E4', 'C4', 'G3'], G7: ['G2', 'D3', 'F3', 'B3', 'F3', 'D3'] };
    ['C', 'C', 'C', 'C', 'G7', 'G7', 'C', 'C'].forEach((c, i) => arp[c].forEach((x, j) => k.note('harp', x, i * 3 * b + j * b / 2, 1.8, .4, (j - 2.5) * .08)));
    k.note('harp', 'C3', 24 * b, 3, .55);
    _sndChord(k, 'vibes', ['C5', 'E5'], 24 * b, 3.5, .3);
    return end + .6;
  },
  'noel-sapin': k => {   // Mon beau sapin (O Tannenbaum, chant traditionnel) — la phrase, deux fois
    const b = .4;
    const A = [['G4', 1], ['C5', .75], ['C5', .25], ['C5', 1.5], ['D5', .5], ['E5', .75], ['E5', .25], ['E5', 1.5], ['E5', .5], ['D5', .5], ['E5', .5], ['F5', 1], ['B4', 1], ['D5', 1], ['C5', 1]];
    const H = ['E4', 'G4', 'G4', 'G4', 'B4', 'C5', 'C5', 'C5', 'C5', 'B4', 'C5', 'A4', 'G4', 'B4', 'E4'];   // seconde voix du deuxième passage
    const bassAt = [[1, 'C3'], [4, 'C3'], [7, 'F2'], [9, 'G2'], [10, 'G2'], [11, 'C3']];
    _sndSeq(k, 'musicbox', A, b, { vel: .85 });
    const off = 12 * b;
    _sndSeq(k, 'celesta', A.map(([n, d], i) => [n, i === A.length - 1 ? 2 : d]), b, { start: off, vel: .85 });
    _sndSeq(k, 'celesta', H.map((n, i) => [n, i === H.length - 1 ? 2 : A[i][1]]), b, { start: off, vel: .4 });
    for (const [o, v] of [[0, .45], [off, .7]]) for (const [bt, n] of bassAt) k.note('harp', n, o + bt * b, 1.6, v);
    for (const [bt, d, ch] of [[1, 6, ['C4', 'E4', 'G4']], [7, 2, ['C4', 'F4', 'A4']], [9, 2, ['B3', 'D4', 'F4']], [11, 2, ['C4', 'E4', 'G4']]]) _sndChord(k, 'organ', ch, off + bt * b, d * b, .3);
    return off + 13 * b + .4;
  },
  'noel-wish': k => {   // We Wish You a Merry Christmas (chant traditionnel anglais)
    const b = .3;
    const mel = [['G4', 1], ['C5', 1], ['C5', .5], ['D5', .5], ['C5', .5], ['B4', .5], ['A4', 1], ['A4', 1], ['A4', 1], ['D5', 1], ['D5', .5], ['E5', .5], ['D5', .5], ['C5', .5],
                 ['B4', 1], ['G4', 1], ['G4', 1], ['E5', 1], ['E5', .5], ['F5', .5], ['E5', .5], ['D5', .5], ['C5', 1], ['A4', 1], ['G4', .5], ['G4', .5], ['A4', 1], ['D5', 1], ['B4', 1], ['C5', 3]];
    const end = _sndSeq(k, 'celesta', mel, b, { vel: .85 });
    _sndSeq(k, 'glock', mel.map(([n, d]) => [_sndShift(n, 12), d]), b, { vel: .22 });
    const CH = { C: ['G3', 'C4', 'E4'], F: ['A3', 'C4', 'F4'], D7: ['A3', 'C4', 'F#4'], G: ['G3', 'B3', 'D4'], E7: ['G#3', 'B3', 'D4'], Am: ['A3', 'C4', 'E4'], G7: ['G3', 'B3', 'F4'] };
    const bars = [['C3', 'C'], ['F2', 'F'], ['D3', 'D7'], ['G2', 'G'], ['E3', 'E7'], ['A2', 'Am']];
    bars.forEach(([r, c], i) => {
      const s = (1 + 3 * i) * b;
      k.note('bass', r, s, 1, .9);
      _sndChord(k, 'harp', CH[c], s + b, .8, .28); _sndChord(k, 'harp', CH[c], s + 2 * b, .8, .28);
      k.sleigh(s, .55);
    });
    const s7 = 19 * b;
    k.note('bass', 'F2', s7, .9, .9); _sndChord(k, 'harp', CH.G7, s7 + b, .8, .3); k.note('bass', 'G2', s7 + b, .9, .85); _sndChord(k, 'harp', CH.G7, s7 + 2 * b, .8, .3);
    k.sleigh(s7, .55);
    const s8 = 22 * b;
    k.note('bass', 'C3', s8, 2.4, .9); _sndChord(k, 'harp', ['C4', 'E4', 'G4', 'C5'], s8, 2.4, .5, .03); k.sleigh(s8, .8);
    k.note('bell', 'C6', s8, 3, .4);
    return end + .4;
  },
  'noel-deck': k => {   // Deck the Halls (chant traditionnel gallois) — la phrase, deux fois
    const b = .26;
    const L = [['G5', 1.5], ['F5', .5], ['E5', 1], ['D5', 1], ['C5', 1], ['D5', 1], ['E5', 1], ['C5', 1], ['D5', .5], ['E5', .5], ['F5', .5], ['D5', .5], ['E5', 1.5], ['D5', .5], ['C5', 1], ['B4', 1], ['C5', 2]];
    _sndSeq(k, 'celesta', L, b, { vel: .85 });
    _sndSeq(k, 'glock', L, b, { vel: .25 });
    const off = 16 * b;
    const end = _sndSeq(k, 'brass', L.map(([n, d]) => [_sndShift(n, -12), d]), b, { start: off, vel: .75, hold: .88 });
    _sndSeq(k, 'brass', [['E4', 1.5], ['D4', .5], ['C4', 1], ['B3', 1], ['A3', 1], ['B3', 1], ['C4', 1], ['A3', 1], ['B3', .5], ['C4', .5], ['D4', .5], ['B3', .5], ['C4', 1.5], ['B3', .5], ['A3', 1], ['G3', 1], ['G3', 2]], b, { start: off, vel: .42, hold: .88 });
    for (const [o, v] of [[0, .75], [off, .9]]) for (const [bt, n] of [[0, 'C3'], [2, 'G2'], [4, 'C3'], [6, 'E3'], [8, 'G2'], [10, 'C3'], [12, 'C3'], [13, 'G2'], [14, 'C3']]) k.note('bass', n, o + bt * b, 1, v);
    _sndChord(k, 'harp', ['C4', 'E4', 'G4', 'C5'], off + 14 * b, 2.4, .5, .03);
    return end + .3;
  },
  'noel-joy': k => {   // Joy to the World (L. Mason, 1839, d'après Haendel) — le début, en cloches et orgue
    const b = .46;
    const end = _sndSeq(k, 'tubular', [['C5', 1], ['B4', .75], ['A4', .25], ['G4', 1.5], ['F4', .5], ['E4', 1], ['D4', 1], ['C4', 1.5], ['G4', .5], ['A4', 1.5], ['A4', .5], ['B4', 1.5], ['B4', .5], ['C5', 2]], b, { vel: .85, ring: 2.4 });
    const CH = { C: ['C3', 'G3', 'C4', 'E4'], G: ['G2', 'D3', 'G3', 'B3'], F: ['F2', 'C3', 'F3', 'A3'] };
    for (const [bt, d, c] of [[0, 1, 'C'], [1, 1, 'G'], [2, 1, 'C'], [3, 1, 'F'], [4, 1, 'C'], [5, 1, 'G'], [6, 2, 'C'], [8, 2, 'F'], [10, 2, 'G'], [12, 3.5, 'C']]) _sndChord(k, 'organ', CH[c], bt * b, d * b * .96, .32);
    k.note('bell', 'C4', 12 * b, 4.5, .8);
    return end + .8;
  },
  'noel-carol': k => {   // Carol of the Bells (Chtchedryk, M. Léontovytch, 1914) — l'ostinato, puis la seconde voix
    const b = .3;
    const ost = [['Bb4', 1], ['A4', .5], ['Bb4', .5], ['G4', 1]], up = [['D5', 1], ['C5', .5], ['D5', .5], ['Bb4', 1]];
    const bass = ['G3', 'F3', 'Eb3', 'D3', 'G3', 'F3', 'Eb3', 'D3'];
    for (let i = 0; i < 8; i++) {
      const s = i * 3 * b;
      _sndSeq(k, 'celesta', ost, b, { start: s, vel: .75 });
      if (i >= 4) _sndSeq(k, 'glock', up, b, { start: s, vel: .45 });
      k.note('harp', bass[i], s, 1.6, .65);
      k.note('bass', _sndShift(bass[i], -12), s, 1.2, i >= 4 ? .85 : .6);
    }
    const s9 = 24 * b;
    _sndChord(k, 'bell', ['G4', 'Bb4', 'D5'], s9, 4, .7, .02);
    k.note('bass', 'G2', s9, 2, .9); k.note('tubular', 'G5', s9, 2.6, .5);
    return s9 + 1.4;
  },
};
const _SND_CLASSIC_TYPES = ['westminster', 'tubular', 'bowl', 'marimba', 'vibes', 'musicbox', 'harp', 'celesta', 'awaken'];
_SND_PATTERNS['classic-random'] = k => _SND_PATTERNS[_SND_CLASSIC_TYPES[Math.floor(Math.random() * _SND_CLASSIC_TYPES.length)] || 'tubular'](k);
const _SND_NOEL_TYPES = ['noel-vent', 'noel-nuit', 'noel-sapin', 'noel-wish', 'noel-deck', 'noel-joy', 'noel-carol'];
_SND_PATTERNS['noel-random'] = k => _SND_PATTERNS[_SND_NOEL_TYPES[Math.floor(Math.random() * _SND_NOEL_TYPES.length)] || 'noel-vent'](k);
// Airs joués UNE fois en sonnerie de fin du minuteur (comme les thèmes de jeux) ; les autres se répètent.
// ── Motifs des saisons (v2.174.0) ──
// Accompagnement de valse : list = [[début (temps), durée (temps), basse, [accord]]] ; la basse sur le
// premier temps, l'accord sur les suivants.
function _sndWaltz(k, list, beat, o = {}) {
  const bk = o.bass || 'bass', ck = o.chord || 'harp', bv = o.bv ?? .8, cv = o.cv ?? .26, start = o.start || 0;
  for (const [b0, len, bn, ch] of list) {
    for (let i = 0; i < len; i++) {
      const t = start + (b0 + i) * beat;
      if (i === 0) k.note(bk, bn, t, o.ring || 1.1, bv);
      else _sndChord(k, ck, ch, t, o.cring || .7, cv);
    }
  }
}
// Tempo qui change : notes jouées avec un temps qui va de beat0 à beat1 (accelerando / ritardando).
function _sndSeqRamp(kit, kind, notes, beat0, beat1, o = {}) {
  const total = notes.reduce((a, n) => a + n[1], 0);
  let s = o.start || 0, pos = 0;
  for (const [spec, b, v] of notes) {
    const beat = beat0 + (beat1 - beat0) * (pos / Math.max(1, total)), dur = b * beat;
    for (const sp of (Array.isArray(spec) ? spec : [spec])) if (sp && _sndHz(sp) > 0) kit.note(kind, sp, s, o.hold ? dur * o.hold : (o.ring || 0), v ?? o.vel ?? .8, o.pan || 0);
    s += dur; pos += b;
  }
  return s;
}
const _SND_OCT = (notes, semi) => notes.map(([n, d, v]) => [Array.isArray(n) ? n.map(x => _sndShift(x, semi)) : (n && _sndHz(n) > 0 ? _sndShift(n, semi) : 0), d, v]);

const _SND_SEASON_PATTERNS = {
  // ── Rentrée ──
  'rentree-frere': k => {   // Frère Jacques (chanson traditionnelle), en canon à trois voix, puis « ding, dang, dong »
    const b = .24;
    const F = [['C5', 1], ['D5', 1], ['E5', 1], ['C5', 1], ['C5', 1], ['D5', 1], ['E5', 1], ['C5', 1], ['E5', 1], ['F5', 1], ['G5', 2], ['E5', 1], ['F5', 1], ['G5', 2],
               ['G5', .5], ['A5', .5], ['G5', .5], ['F5', .5], ['E5', 1], ['C5', 1], ['G5', .5], ['A5', .5], ['G5', .5], ['F5', .5], ['E5', 1], ['C5', 1],
               ['C5', 1], ['G4', 1], ['C5', 2], ['C5', 1], ['G4', 1], ['C5', 2]];
    const upTo = n => { const out = []; let acc = 0; for (const x of F) { if (acc >= n) break; out.push(x); acc += x[1]; } return out; };
    _sndSeq(k, 'marimba', F, b, { vel: .85, pan: -.25 });
    _sndSeq(k, 'celesta', upTo(24), b, { start: 8 * b, vel: .75, pan: .25 });
    _sndSeq(k, 'glock', _SND_OCT(upTo(16), 12), b, { start: 16 * b, vel: .35 });
    for (let i = 0; i < 16; i++) k.note('bass', i % 2 ? 'G2' : 'C3', i * 2 * b, .9, i < 4 ? .55 : .75);
    const e = 32 * b;
    k.note('tubular', 'C5', e, 2.4, .8, -.2); k.note('tubular', 'G4', e + 2 * b, 2.4, .8, .2); k.note('tubular', 'C5', e + 4 * b, 3, .9);
    k.note('bass', 'C2', e + 4 * b, 2, .9); _sndChord(k, 'harp', ['C4', 'E4', 'G4', 'C5'], e + 4 * b, 2.4, .45, .03);
    return e + 4 * b + 1.3;
  },

  // ── Halloween ──
  'halloween-toccata': k => {   // J.-S. Bach, Toccata en ré mineur BWV 565 (vers 1708) — les trois premiers gestes, à l'orgue, en octaves
    const oct = x => [x, _sndShift(x, -12)];
    const play = (notes, s) => { for (const [n, d, h] of notes) { k.note('organ', oct(n)[0], s, h || d * .95, .75); k.note('organ', oct(n)[1], s, h || d * .95, .75); s += d; } return s; };
    let s = play([['A5', .09], ['G5', .09], ['A5', .8], ['G5', .085], ['F5', .085], ['E5', .085], ['D5', .085], ['C#5', .35], ['D5', .9]], 0) + .35;
    s = play([['A4', .09], ['G4', .09], ['A4', .8], ['E4', .12], ['F4', .12], ['C#4', .12], ['D4', .9]], s) + .3;
    s = play([['A3', .09], ['G3', .09], ['A3', .8], ['G3', .085], ['F3', .085], ['E3', .085], ['D3', .085], ['C#3', .35], ['D3', .8]], s) + .15;
    k.note('organ', 'D2', s, 2.9, .8);
    ['C#3', 'E3', 'G3', 'Bb3', 'C#4', 'E4', 'G4', 'Bb4'].forEach((x, i) => k.note('organ', x, s + i * .07, 1.2 - i * .07, .45));
    for (const x of ['D3', 'F#3', 'A3', 'D4', 'F#4', 'A4', 'D5']) k.note('organ', x, s + 1.3, 1.6, .45);   // résolution en ré majeur
    return s + 3.1;
  },
  'halloween-grieg': k => {   // E. Grieg, Dans l'antre du roi de la montagne (Peer Gynt, 1875) — deux fois, de plus en plus vite
    const T = [['B3', 1], ['C#4', 1], ['D4', 1], ['E4', 1], ['F#4', 1], ['D4', 1], ['F#4', 2], ['F4', 1], ['C#4', 1], ['F4', 2], ['E4', 1], ['C4', 1], ['E4', 2],
               ['B3', 1], ['C#4', 1], ['D4', 1], ['E4', 1], ['F#4', 1], ['D4', 1], ['F#4', 1], ['B4', 1], ['A4', 1], ['F#4', 1], ['D4', 1], ['F#4', 1], ['A4', 4]];
    let s = _sndSeqRamp(k, 'bass', _SND_OCT(T, -12), .17, .15, { vel: .85, ring: .5 });
    _sndSeqRamp(k, 'harpsi', T, .17, .15, { vel: .25, ring: .3 });
    const s2 = s;
    s = _sndSeqRamp(k, 'strings', T, .14, .1, { start: s2, vel: .7, hold: .6 });
    _sndSeqRamp(k, 'brass', _SND_OCT(T, -12), .14, .1, { start: s2, vel: .5, hold: .6 });
    for (let i = 0; i < 8; i++) k.drum(i % 2 ? 'snare' : 'timp', s2 + i * (s - s2) / 8, .5 + i * .05, 'B2');
    for (const x of ['B2', 'F#3', 'B3', 'D4', 'F#4']) k.note('brass', x, s, .5, .7);
    k.note('strings', 'B4', s, .5, .6); k.drum('timp', s, 1, 'B2'); k.drum('kick', s, .9);
    return s + 1.1;
  },
  'halloween-chopin': k => {   // F. Chopin, Marche funèbre (Sonate n° 2, 1839) — le début, version clin d'œil
    const b = .5;
    const end = _sndSeq(k, 'piano', [['Bb3', 1], ['Bb3', .75], ['Bb3', .25], ['Bb3', 2], ['Bb3', 1], ['Bb3', .75], ['Bb3', .25], ['Bb3', 1], ['Db4', .75], ['C4', .25], ['C4', .75], ['Bb3', .25], ['Bb3', .75], ['A3', .25], ['Bb3', 2]], b, { vel: .8 });
    for (let i = 0; i < 11; i++) _sndChord(k, 'piano', i % 2 ? ['Db2', 'Gb2', 'Db3'] : ['Bb1', 'F2', 'Bb2'], i * b, 1.2, .42);
    k.note('tubular', 'Bb3', end - .2, 3.5, .7);
    k.drum('timp', end - .2, .7, 'Bb2');
    return end + 1.3;
  },

  // ── Pâques et 1er avril ──
  'paques-cloches': k => {   // Volée de cloches : six cloches sonnées « en rond », puis deux changements, puis à toute volée
    const bells = ['E5', 'D5', 'C5', 'B4', 'A4', 'G4'], st = .2;
    let s = 0;
    const row = (order, v) => { order.forEach((i, j) => k.note('bell', bells[i - 1], s + j * st, 2.8, v, (i - 3.5) * .12)); s += order.length * st + (s ? .12 : .1); };
    row([1, 2, 3, 4, 5, 6], .55); row([1, 2, 3, 4, 5, 6], .65); row([1, 3, 5, 2, 4, 6], .7); row([1, 4, 2, 5, 3, 6], .75); row([1, 2, 3, 4, 5, 6], .8);
    k.note('tubular', 'G3', s, 3.5, .8); _sndChord(k, 'bell', ['G4', 'B4', 'D5', 'G5'], s, 3.5, .5, .04);
    return s + 1.6;
  },
  'avril-poisson': k => {   // Poisson d'avril : une sonnerie bien sage… qui déraille
    const e = .14;
    _sndSeq(k, 'marimba', [['C5', 1], ['E5', 1], ['G5', 1], ['C6', 3]], e, { vel: .8 });
    _sndSeq(k, 'marimba', [['C5', 1], ['E5', 1], ['G5', 1], ['Gb5', 1.2], ['F5', 1.4], ['E5', 1.6]], e, { start: 7 * e, vel: .8 });
    let s = 7 * e + 7.2 * e + .25;
    for (const [n, d] of [['G3', .35], ['F#3', .35], ['F3', .35]]) { k.slide(n, n, s, d, .7); s += d + .06; }
    k.slide('E3', 'D#3', s, 1.1, .75); s += 1.3;
    k.slide('C4', 'G4', s, .16, .6); k.slide('C4', 'G4', s + .28, .16, .6); s += .6;
    for (let i = 0; i < 3; i++) k.note('glock', ['C6', 'E6', 'A6'][i], s + i * .09, .5, .35);
    k.slide('C5', 'C6', s + .35, .12, .35);
    return s + .8;
  },

  // ── Mai et juin ──
  'mai-joie': k => {   // L. van Beethoven, Ode à la joie (9e symphonie, 1824) — pour le 9 mai, Journée de l'Europe
    const b = .3;
    const P1 = [['F#4', 1], ['F#4', 1], ['G4', 1], ['A4', 1], ['A4', 1], ['G4', 1], ['F#4', 1], ['E4', 1], ['D4', 1], ['D4', 1], ['E4', 1], ['F#4', 1], ['F#4', 1.5], ['E4', .5], ['E4', 2]];
    const P2 = P1.slice(0, 12).concat([['E4', 1.5], ['D4', .5], ['D4', 2]]);
    _sndSeq(k, 'flute', _SND_OCT(P1, 12), b, { vel: .7, hold: .92 });
    const s2 = 16 * b;
    const end = _sndSeq(k, 'brass', P2, b, { start: s2, vel: .75, hold: .9 });
    _sndSeq(k, 'strings', _SND_OCT(P2, 12), b, { start: s2, vel: .45, hold: .95 });
    const H = [['D3', ['F#3', 'A3', 'D4']], ['A2', ['E3', 'A3', 'C#4']], ['D3', ['F#3', 'A3', 'D4']], ['A2', ['E3', 'G3', 'C#4']]];
    H.forEach(([bn, ch], i) => { k.note('harp', bn, i * 4 * b, 1.6, .55); _sndChord(k, 'harp', ch, i * 4 * b + 2 * b, 1.2, .25, .03); });
    H.forEach(([bn, ch], i) => { k.note('bass', bn, s2 + i * 4 * b, 1.1, .85); _sndChord(k, 'strings', ch, s2 + i * 4 * b, 3.8 * b, .2); });
    k.drum('timp', s2, .6, 'D3'); k.drum('timp', s2 + 12 * b, .7, 'A2');
    k.drum('timp', end - 2 * b, .9, 'D3'); _sndChord(k, 'brass', ['D3', 'A3', 'D4', 'F#4'], end - 2 * b, 2 * b, .5);
    return end + .5;
  },
  'juin-mozart': k => {   // W. A. Mozart, Une petite musique de nuit (1787) — l'ouverture, pour la Fête de la musique
    const b = .3;
    const M = [['G4', 1], [0, .5], ['D4', .5], ['G4', 1], [0, .5], ['D4', .5], ['G4', .5], ['D4', .5], ['G4', .5], ['B4', .5], ['D5', 2],
               ['C5', 1], [0, .5], ['A4', .5], ['C5', 1], [0, .5], ['A4', .5], ['C5', .5], ['A4', .5], ['F#4', .5], ['A4', .5], ['D4', 2]];
    const end = _sndSeq(k, 'strings', M, b, { vel: .7, hold: .75 });
    _sndSeq(k, 'strings', _SND_OCT(M, -12), b, { vel: .45, hold: .75 });
    _sndSeq(k, 'harpsi', _SND_OCT(M, 12), b, { vel: .2, ring: .6 });
    _sndChord(k, 'strings', ['G3', 'D4', 'B4', 'G5'], end, 1.4, .5);
    k.note('bass', 'G2', end, 1.6, .9); k.drum('timp', end, .6, 'G2');
    return end + 1.5;
  },

  // ── Fin d'année ──
  'ete-joplin': k => {   // S. Joplin, The Entertainer (1902) — deuxième phrase puis la première, qui finit sur la tonique, au piano
    const b = .4;
    const head = [['D4', .25], ['D#4', .25], ['E4', .25], ['C5', .5], ['E4', .25], ['C5', .5], ['E4', .25], ['C5', 1.5]];
    const B = head.concat([['A5', .25], ['G5', .25], ['F#5', .25], ['A5', .25], ['C6', .25], ['E6', .5], ['D6', .25], ['C6', .25], ['A5', .25], ['D6', 1.5]]);
    const A = head.concat([['C6', .25], ['D6', .25], ['D#6', .25], ['E6', .25], ['C6', .25], ['D6', .25], ['E6', .5], ['B5', .25], ['D6', .5], ['C6', 1.5]]);
    const lenB = B.reduce((a, n) => a + n[1], 0);
    _sndSeq(k, 'piano', B, b, { vel: .8 });
    const end = _sndSeq(k, 'piano', A, b, { start: lenB * b, vel: .85 });
    // main gauche « oum-pa » : basse sur le temps, accord à contretemps
    const Cc = ['E3', 'G3', 'C4'], D7 = ['F#3', 'A3', 'C4'], G7 = ['F3', 'G3', 'B3'];   // main gauche sous le thème
    const LH = [[.75, 'C3', Cc], [1.75, 'G2', Cc], [2.75, 'C3', Cc], [3.75, 'C3', D7], [4.75, 'D3', D7], [5.75, 'G2', ['G3', 'B3', 'D4']], [6.75, 'G2', G7]];
    const LH2 = [[.75, 'C3', Cc], [1.75, 'G2', Cc], [2.75, 'C3', Cc], [3.75, 'G2', Cc], [4.75, 'C3', Cc], [5.75, 'E2', Cc], [6.75, 'G2', G7], [7.75, 'C3', Cc]];
    for (const [t, bn, ch] of LH) { k.note('piano', bn, t * b, 1, .5); _sndChord(k, 'piano', ch, (t + .5) * b, .5, .28); }
    for (const [t, bn, ch] of LH2) { k.note('piano', bn, (lenB + t) * b, 1, .5); _sndChord(k, 'piano', ch, (lenB + t + .5) * b, .5, .28); }
    return end + .5;
  },
  'ete-vivaldi': k => {   // A. Vivaldi, L'Été (Les Quatre Saisons, 1725), presto — l'orage : notes répétées, puis la gamme qui dévale
    const x = .075;
    let s = 0;
    const bar = (top, low, n) => { k.note('strings', top, s, x * .8, .75); k.note('harpsi', top, s, .3, .25); s += x; for (let i = 0; i < n; i++) { k.note('strings', low, s, x * .7, .45 + (i % 4 === 3 ? .1 : 0)); s += x; } };
    for (const t of ['G4', 'F4', 'Eb4']) bar(t, 'G3', 11);
    bar('D4', 'G3', 7); k.note('strings', 'G3', s, 2 * x, .5); s += 4 * x;
    k.drum('timp', s, .8, 'G2'); s += 6 * x;
    for (const t of ['D5', 'C5', 'Bb4']) bar(t, 'D4', 11);
    bar('A4', 'D4', 7); k.note('strings', 'D4', s, 2 * x, .5); s += 4 * x;
    s += x;
    ['D5', 'C5', 'Bb4', 'A4', 'G4', 'F#4', 'E4', 'D4', 'C4', 'Bb3', 'A3'].forEach(n => { k.note('strings', n, s, x * .85, .7); k.note('harpsi', n, s, .3, .25); s += x; });
    for (let i = 0; i < 12; i++) { k.note('strings', 'G3', s, x * .7, .55); if (i % 3 === 0) k.drum('timp', s, .35 + i * .04, 'G2'); s += x; }
    _sndChord(k, 'strings', ['G3', 'D4', 'G4', 'Bb4', 'G5'], s, .9, .55); k.note('bass', 'G2', s, 1.3, .9);
    k.drum('timp', s, 1, 'G2'); k.drum('kick', s, .8);
    return s + 1.3;
  },

  // ── Hors calendrier ──
  'anniversaire': k => {   // Joyeux anniversaire (Happy Birthday, sœurs Hill, domaine public en Europe depuis 2017)
    const b = .36;
    const M = [['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2], ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
               ['G4', .75], ['G4', .25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2], ['F5', .75], ['F5', .25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 3]];
    const end = _sndSeq(k, 'musicbox', M, b, { vel: .85 });
    _sndSeq(k, 'celesta', _SND_OCT(M, 12), b, { vel: .2 });
    const C = ['E4', 'G4', 'C5'], G7 = ['F4', 'G4', 'B4'], F = ['F4', 'A4', 'C5'];
    _sndWaltz(k, [[1, 3, 'C3', C], [4, 3, 'G2', G7], [7, 3, 'G2', G7], [10, 3, 'C3', C], [13, 3, 'C3', C], [16, 4, 'F2', F], [20, 2, 'C3', C], [22, 1, 'G2', G7]], b, { cv: .22 });
    k.note('bass', 'C3', 23 * b, 2.4, .85); _sndChord(k, 'harp', ['C4', 'E4', 'G4', 'C5', 'E5'], 23 * b, 2.6, .45, .04);
    ['C6', 'E6', 'G6', 'C7'].forEach((x, i) => k.note('glock', x, 23 * b + .5 + i * .08, 1.2, .3));
    return end + .3;
  },
};
// Mélodies vérifiées sur partitions (éditions Mutopia d'après les originaux, lead sheets, ABC) — v2.174.0.
// Accords : [basse, [accord]] ; oom(k, liste, beat, o) joue « basse sur le temps, accord à contretemps »,
// liste = [[début (temps), durée (temps), basse, [accord]]], un coup de basse par `step` temps.
function _sndOom(k, list, beat, o = {}) {
  const step = o.step || 1, bk = o.bass || 'bass', ck = o.chord || 'harp';
  for (const [b0, len, bn, ch] of list) {
    for (let i = 0; i < len; i += step) {
      const t = (o.start || 0) + (b0 + i) * beat;
      k.note(bk, bn, t, o.ring || .8, o.bv ?? .75);
      if (i + step / 2 < len) _sndChord(k, ck, ch, t + step / 2 * beat, o.cring || .5, o.cv ?? .24);
    }
  }
}
Object.assign(_SND_SEASON_PATTERNS, {
  // ── Rentrée et automne ──
  'rentree-mouret': k => {   // J.-J. Mouret, Rondeau (Suite de symphonies, 1729) — trompette, timbales, orgue
    const b = .28;
    const M = [['F#5', .5], ['E5', .5],
      ['D5', 1], ['A4', 1], ['D5', 1], ['E5', 1],
      ['F#5', .5], ['G5', .5], ['F#5', .5], ['E5', .5], ['D5', .5], ['E5', .5], ['F#5', .5], ['G5', .5],
      ['A5', 1], ['A5', .5], ['A5', .5], ['A5', 1], ['B5', 1],
      ['A5', 1.5], ['G5', .5], ['F#5', 1], ['F#5', .5], ['G5', .5],
      ['A5', 1], ['D6', 1], ['A5', 1], ['A5', 1],
      ['F#5', 1], ['E5', .5], ['F#5', .5], ['G5', .5], ['A5', .5], ['F#5', .5], ['G5', .5],
      ['E5', .5], ['A5', .5], ['G5', .5], ['F#5', .5], ['E5', 1.5], ['D5', .5], ['D5', 3]];
    const end = _sndSeq(k, 'brass', M, b, { vel: .8, hold: .85 });
    _sndSeq(k, 'organ', _SND_OCT(M, -12), b, { vel: .22, hold: .8 });
    for (let bar = 0; bar < 7; bar++) {
      const t = (1 + bar * 4) * b;
      k.drum('timp', t, .75, bar === 6 ? 'A2' : 'D3'); k.drum('timp', t + 2 * b, .55, 'A2');
      _sndChord(k, 'organ', bar === 6 ? ['A3', 'C#4', 'E4'] : ['D3', 'F#3', 'A3'], t, 3.8 * b, .2);
    }
    const tf = 29 * b;
    k.drum('timp', tf, .9, 'D3'); _sndChord(k, 'organ', ['D3', 'A3', 'D4', 'F#4'], tf, 2.8 * b, .35); k.note('bass', 'D2', tf, 1.4, .9);
    return end + .5;
  },
  'automne-vivaldi': k => {   // A. Vivaldi, L'Automne (Les Quatre Saisons, 1725), allegro — la danse des paysans, puis son écho
    const b = .33;
    const M = [['A5', .5], ['A5', .5], ['A5', .5], ['Bb5', .5], ['A5', 1], ['A5', .5], ['Bb5', .5],
               ['A5', .5], ['A5', .5], ['A5', .5], ['A5', .5], ['Bb5', 1], ['A5', .5], ['Bb5', .5],
               ['A5', .5], ['G5', .25], ['A5', .25], ['Bb5', .5], ['A5', .5], ['G5', 1], [0, 1]];
    const B = [['F3', 1], ['F3', 1], ['F3', 1], ['C3', 1], ['F3', 1], ['F3', 1], ['F3', 1], ['C3', 1], ['F3', 1], ['Bb2', 1], ['B2', 1], ['C3', 1]];
    _sndSeq(k, 'strings', M, b, { vel: .75, hold: .8 });
    _sndSeq(k, 'harpsi', M, b, { vel: .3, ring: .5 });
    _sndSeq(k, 'bass', B, b, { vel: .8, ring: .6 });
    const s2 = 12 * b;
    const end = _sndSeq(k, 'strings', _SND_OCT(M, -12), b, { start: s2, vel: .4, hold: .8 });
    _sndSeq(k, 'harpsi', _SND_OCT(M, -12), b, { start: s2, vel: .2, ring: .5 });
    _sndSeq(k, 'bass', B, b, { start: s2, vel: .45, ring: .6 });
    const tf = end - b;
    _sndChord(k, 'strings', ['F3', 'C4', 'A4', 'F5'], tf, 2.4 * b, .55); k.note('bass', 'F2', tf, 1.2, .9); _sndChord(k, 'harpsi', ['F3', 'A3', 'C4', 'F4'], tf, 1.2, .4, .03);
    return tf + 1.2;
  },

  // ── Halloween ──
  'halloween-macabre': k => {   // C. Saint-Saëns, Danse macabre (1874) — minuit à la harpe, l'accord du diable, la valse des squelettes
    let s = 0;
    _sndChord(k, 'strings', ['D3', 'A3'], 0, 12 * .27, .22);
    for (let i = 0; i < 12; i++) { k.note('harp', 'D4', s, 1.4, .65); k.note('harp', 'D5', s, 1.2, .35); s += .27; }
    s += .25;
    for (const [d, v] of [[.32, .7], [.55, .75], [.32, .7], [.7, .8]]) { _sndChord(k, 'strings', ['A4', 'Eb5'], s, d * .85, v); s += d; }
    s += .15;
    const b = .21;
    const F = [['G4', 1], ['G4', .5], ['Bb4', .5], ['G4', .5], ['A4', .5], ['Bb4', 1], ['A4', .5], ['Bb4', .5], ['G4', .5], ['Bb4', .5],
               ['A4', .25], ['A4', .25], ['G4', .5], ['G4', .5], ['Bb4', .5], ['G4', .5], ['A4', .5], ['Bb4', 1], ['A4', .5], ['Bb4', .5], ['G4', .5], ['Bb4', .5]];
    const end = _sndSeq(k, 'flute', F, b, { start: s, vel: .75, hold: .85 });
    _sndSeq(k, 'xylo', F, b, { start: s, vel: .35 });
    const Gm = ['G3', 'Bb3', 'D4'];
    _sndWaltz(k, [[0, 3, 'G2', Gm], [3, 3, 'D2', Gm], [6, 3, 'G2', Gm], [9, 3, 'D2', Gm]], b, { start: s, cv: .22, cring: .4 });
    ['G5', 'D5', 'Bb4', 'G4', 'D4', 'G3'].forEach((x, i) => k.note('xylo', x, end + i * .06, .4, .7));
    k.note('bass', 'G2', end + .36, .9, .9); k.drum('timp', end + .36, .7, 'G2');
    return end + 1.1;
  },

  // ── Hiver ──
  'hiver-fee': k => {   // P. I. Tchaïkovski, Danse de la fée Dragée (Casse-Noisette, 1892) — au célesta
    const b = .5;
    const M = [['G5', .5], ['E5', .5], ['G5', 1], ['F#5', 1], ['D#5', 1], ['E5', 1], ['D5', .5], ['D5', .5], ['D5', 1], ['C#5', .5], ['C#5', .5], ['C#5', 1],
               ['C5', .5], ['C5', .5], ['C5', 1], ['B4', .5], ['E5', .5], ['C5', .5], ['E5', .5], ['B4', 1.5]];
    const end = _sndSeq(k, 'celesta', M, b, { vel: .85, ring: 1.1 });
    for (let i = 0; i < 15; i++) { const t = (1 + i) * b; k.note('harp', i % 2 ? 'B2' : 'E3', t, .45, .5); }
    _sndChord(k, 'celesta', ['E4', 'G4', 'B4', 'E5'], end - .25, 1.8, .45, .05);
    k.note('harp', 'E2', end - .25, 1.6, .6);
    return end + .9;
  },
  'hiver-patineurs': k => {   // É. Waldteufel, Les Patineurs (1882) — la valse, avec les grelots
    const b = .21;
    const M = [['C#5', 3], ['E5', 2], ['F#5', 1], ['F#5', 6], ['D5', 3], ['F#5', 2], ['G#5', 1], ['G#5', 6], ['B5', 3], ['A5', 2], ['C#5', 1], ['E5', 3], ['D5', 2], ['C#5', 1], ['C#5', 3], ['B4', 3], ['A4', 3]];
    const end = _sndSeq(k, 'strings', M, b, { vel: .7, hold: .9 });
    _sndSeq(k, 'flute', _SND_OCT(M, 12), b, { vel: .28, hold: .85 });
    const A = ['C#4', 'E4', 'A4'], D = ['D4', 'F#4', 'A4'], E7 = ['D4', 'E4', 'G#4'], E = ['E4', 'G#4', 'B4'];
    const H = [['A2', A], ['A2', A], ['D3', D], ['D3', D], ['E2', E7], ['E2', E7], ['E3', E], ['E2', E], ['E2', E7], ['A2', A], ['A2', A], ['E2', E7], ['A2', A], ['E2', E7], ['A2', A]];
    _sndWaltz(k, H.map(([bn, ch], i) => [i * 3, 3, bn, ch]), b, { cv: .2 });
    for (let i = 0; i < 15; i++) k.sleigh(i * 3 * b, i % 4 === 0 ? .6 : .4);
    return end + .5;
  },
  'hiver-vivaldi': k => {   // A. Vivaldi, L'Hiver (Les Quatre Saisons, 1725), largo — le violon, sur la pluie des pizzicati
    const b = .6;
    const M = [['Eb5', .5], ['Bb5', .25], ['Ab5', .25], ['G5', .5], ['F5', .25], ['Eb5', .25], ['F5', .5], ['Bb4', .5], [0, .5], ['Bb4', .5],
               ['Ab5', .25], ['G5', .25], ['F5', .25], ['Eb5', .25], ['D5', .5], ['Ab5', .5], ['Ab5', .5], ['G5', .5], [0, .5], ['G5', .5]];
    const end = _sndSeq(k, 'strings', M, b, { vel: .75, hold: .92 });
    const Eb = ['G4', 'Bb4', 'Eb5'], Bb7 = ['F4', 'Ab4', 'D5'];
    [Eb, Eb, Eb, Eb, Bb7, Bb7, Bb7, Bb7, Bb7, Bb7, Bb7, Bb7, Eb, Eb, Eb, Eb].forEach((ch, i) => _sndChord(k, 'harp', ch, i * b / 2, .45, .22));
    k.note('strings', 'Eb3', 0, 2 * b, .25); k.note('strings', 'Bb2', 2 * b, 4 * b, .25); k.note('strings', 'Eb3', 6 * b, 2 * b, .25);
    _sndChord(k, 'harp', ['Eb3', 'Bb3', 'Eb4', 'G4', 'Bb4', 'Eb5'], end, 2.4, .5, .06);
    k.note('strings', 'Eb4', end, 1.2, .45); k.note('strings', 'G5', end, 1.2, .5);
    return end + 1.6;
  },

  // ── Nouvel An et Épiphanie ──
  'janvier-danube': k => {   // J. Strauss fils, Le Beau Danube bleu (1867) — la valse
    const b = .2;
    const M = [['D4', 1], ['D4', 1], ['F#4', 1], ['A4', 1], ['A4', 2], ['A5', 1], ['A5', 2], ['F#5', 1], ['F#5', 2], ['D4', 1],
               ['D4', 1], ['F#4', 1], ['A4', 1], ['A4', 2], ['A5', 1], ['A5', 2], ['G5', 1], ['G5', 2], ['C#4', 1],
               ['C#4', 1], ['E4', 1], ['B4', 1], ['B4', 2], ['B5', 1], ['B5', 2], ['G5', 1], ['G5', 2], ['C#4', 1],
               ['C#4', 1], ['E4', 1], ['B4', 1], ['B4', 2], ['B5', 1], ['B5', 2], ['F#5', 1], ['F#5', 3]];
    const end = _sndSeq(k, 'harp', M, b, { vel: .8, ring: 1.4 });
    _sndSeq(k, 'musicbox', M.map(([n, d]) => [_sndHz(n) >= 800 ? n : 0, d]), b, { vel: .55 });
    const D = ['D4', 'F#4', 'A4'], A7 = ['C#4', 'E4', 'G4'];
    const H = [['D3', D], ['D3', D], ['D3', D], ['D3', D], ['D3', D], ['D3', D], ['A2', A7], ['A2', A7], ['A2', A7], ['A2', A7], ['A2', A7], ['A2', A7], ['A2', A7], ['A2', A7], ['A2', A7], ['D3', D]];
    _sndWaltz(k, H.map(([bn, ch], i) => [1 + i * 3, 3, bn, ch]), b, { cv: .2, chord: 'celesta' });
    _sndChord(k, 'harp', ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], end - 3 * b, 2.4, .45, .04);
    return end + .4;
  },
  'janvier-radetzky': k => {   // J. Strauss père, Marche de Radetzky (1848) — et le public qui frappe dans ses mains
    const b = .27;
    const M = [['F#4', .5], ['F4', .5],
      ['F#4', 1], ['F#4', .5], ['F4', .5], ['F#4', 1], ['F#4', .5], ['F4', .5],
      ['F#4', .5], [0, .5], ['E4', .5], [0, .5], ['D4', .5], [0, .5], ['F#4', .5], ['F4', .5],
      ['F#4', 1], ['F#4', .5], ['F4', .5], ['F#4', 1], ['F#4', .5], ['F4', .5],
      ['F#4', .5], [0, .5], ['B4', .5], [0, .5], ['A4', .5], [0, .5], ['A4', .5], ['F#4', .5],
      ['G4', .5], [0, .5], ['B4', .5], [0, .5], ['A4', .5], [0, .5], ['A4', .5], ['E4', .5],
      ['F#4', .5], [0, .5], ['B4', .5], [0, .5], ['A4', .5], [0, .5], ['A4', .5], ['F#4', .5],
      ['E4', .5], [0, .5], ['C#5', 1], ['D4', .5], [0, .5], ['B4', 1],
      ['A4', .5], [0, .5], ['A4', .5], ['G#4', .5], ['A4', .5], ['B4', .5], ['A4', .5], ['G4', .5], ['F#4', 2]];
    const end = _sndSeq(k, 'brass', _SND_OCT(M, 12), b, { vel: .7, hold: .75 });
    _sndSeq(k, 'flute', _SND_OCT(M, 24), b, { vel: .25, hold: .7 });
    const D = ['F#3', 'A3', 'D4'], G = ['G3', 'B3', 'D4'], A7 = ['G3', 'C#4', 'E4'];
    const halves = [['D3', D], ['A2', D], ['D3', D], ['A2', D], ['D3', D], ['A2', D], ['D3', D], ['A2', D], ['G2', G], ['A2', A7], ['D3', D], ['A2', D], ['A2', A7], ['G2', G], ['A2', A7], ['A2', A7], ['D3', D]];
    _sndOom(k, halves.map(([bn, ch], i) => [1 + i * 2, 2, bn, ch]), b, { chord: 'brass', cv: .16, cring: .15, step: 1 });
    for (let q = 1; q < 34; q++) k.drum('clap', q * b, .55 + (q % 2 ? 0 : .1));
    k.drum('timp', 33 * b, .9, 'D3'); k.drum('snare', 33 * b, .6);
    return end + .3;
  },
  'janvier-rois': k => {   // La Marche des rois (chant provençal, repris par Bizet dans L'Arlésienne, 1872) — fifre et tambourin, puis les cuivres
    const b = .3;
    const P = [['D5', 1], ['A4', 1], ['D5', 1.75], ['E5', .25], ['F5', .75], ['E5', .25], ['F5', .75], ['D5', .25], ['A5', 1.25], [0, .25], ['F5', .5],
               ['G5', 1], ['A5', 1], ['Bb5', .5], ['A5', .5], ['G5', .5], ['F5', .5]];
    const M = [['D5', .25]].concat(P, [['E5', 1], ['A5', 1], ['G5', .5], ['F5', .5], ['E5', .5], [0, .25], ['F5', .25]],
      P, [['F5', 1], ['E5', 1], ['D5', 2]]);
    const half = .25 + 16;
    _sndSeq(k, 'flute', M.slice(0, 25), b, { vel: .75, hold: .85 });
    const end = _sndSeq(k, 'brass', _SND_OCT(M.slice(25), -12), b, { start: half * b, vel: .75, hold: .88 });
    _sndSeq(k, 'flute', M.slice(25), b, { start: half * b, vel: .45, hold: .85 });
    for (let i = 0; i < 16; i++) { const t = (.25 + i) * b; k.drum('snare', t, i % 4 === 0 ? .6 : .38); if (i % 2) k.drum('snare', t + b / 2, .25); }
    _sndChord(k, 'organ', ['D3', 'A3'], .25 * b, 16 * b, .2);
    for (let i = 0; i < 4; i++) k.drum('timp', (half + i * 4) * b, .7, i === 3 ? 'A2' : 'D3');
    _sndChord(k, 'brass', ['D3', 'A3', 'D4', 'F4'], end - 2 * b, 2 * b, .55); k.drum('timp', end - 2 * b, .9, 'D3');
    return end + .4;
  },

  // ── Chandeleur et Carnaval ──
  'carnaval-cancan': k => {   // J. Offenbach, Galop infernal d'Orphée aux Enfers (1858) — le French cancan
    const b = .2;
    const A = [['E5', .5], ['G5', .5], ['F#5', .5], ['E5', .5], ['A5', 1], ['A5', 1], ['A5', .5], ['B5', .5], ['F#5', .5], ['G5', .5], ['E5', 1], ['E5', 1],
               ['E5', .5], ['G5', .5], ['F#5', .5], ['E5', .5], ['D5', .5], ['D6', .5], ['C#6', .5], ['B5', .5]];
    const M = [['D5', 2]].concat(A, [['A5', .5], ['G5', .5], ['F#5', .5], ['E5', .5], ['D5', 2]], A, [['D5', .5], ['A5', .5], ['E5', .5], ['F#5', .5], ['D5', 1], [0, 1]]);
    const end = _sndSeq(k, 'brass', M, b, { vel: .75, hold: .7 });
    _sndSeq(k, 'strings', _SND_OCT(M, 12), b, { vel: .3, hold: .6 });
    const D = ['F#3', 'A3', 'D4'], A7 = ['G3', 'C#4', 'E4'];
    const bars = ['D', 'A7', 'D', 'D', 'A7', 'A7', 'D', 'A7', 'D', 'A7', 'D', 'D', 'A7', 'A7', 'D', 'A7', 'D'];
    bars.forEach((c, i) => {
      const t = i * 2 * b, bn = c === 'D' ? ['D3', 'A2'] : ['A2', 'E2'];
      k.note('bass', bn[0], t, .4, .8); _sndChord(k, 'harp', c === 'D' ? D : A7, t + b / 2, .3, .2);
      k.note('bass', bn[1], t + b, .4, .7); _sndChord(k, 'harp', c === 'D' ? D : A7, t + 1.5 * b, .3, .2);
      k.drum('kick', t, .5); k.drum('snare', t + b, .4);
    });
    _sndChord(k, 'brass', ['D3', 'A3', 'D4', 'F#4'], end - 2 * b, .3, .6); k.drum('timp', end - 2 * b, .9, 'D3'); k.drum('clap', end - 2 * b, .5);
    return end + .2;
  },
  'carnaval-aquarium': k => {   // C. Saint-Saëns, Aquarium (Le Carnaval des animaux, 1886) — l'harmonica de verre sur les arpèges
    const b = .55;
    const M = [['E6', 1], ['D#6', 1], ['E6', 1], ['D#6', 1], ['E6', 1], ['A5', 3], ['E6', 1], ['D#6', 1], ['E6', 1], ['D#6', 1], ['E6', 1], ['A5', 3]];
    const end = _sndSeq(k, 'flute', M, b, { vel: .55, hold: .95 });
    _sndSeq(k, 'celesta', M, b, { vel: .35, ring: 1.6 });
    const Am = ['A3', 'E4', 'A4', 'C5', 'E5', 'C6'], Ds = ['A3', 'F4', 'A4', 'B4', 'D#5', 'B5'], Dm = ['A3', 'F4', 'A4', 'D5', 'F5', 'D6'], DF = ['F#3', 'A3', 'D4', 'F#4', 'A4', 'D5'];
    const beats = [Am, Ds, Am, Ds, Am, Dm, Dm, Dm, Am, Ds, Am, Ds, Am, DF, DF, Am];
    beats.forEach((arp, i) => arp.forEach((x, j) => k.note('piano', x, i * b + j * b / 6, .8, .2 + j * .03, (j - 2.5) * .1)));
    for (let i = 0; i < 16; i += 2) ['E7', 'C7', 'A6', 'E6', 'C6', 'A5'].forEach((x, j) => k.note('celesta', x, (i + .5) * b + j * .05, .5, .12));
    _sndChord(k, 'celesta', ['A4', 'C5', 'E5', 'A5'], end, 2, .3, .08);
    return end + 1;
  },
  'carnaval-venise': k => {   // Le Carnaval de Venise (« Mon chapeau a trois bosses », air populaire) — à la boîte à musique
    const b = .3;
    const P = [['E5', 1], ['D5', .5], ['C5', 1], ['B4', .5], ['D5', 1], ['C5', .5], ['A4', 1], ['B4', .5], ['C5', .5], ['B4', .5], ['C5', .5], ['E5', 1], ['D5', .5]];
    const M = [['D5', .5]].concat(P, [['B4', 2.5], ['D5', .5]], P, [['G4', 3]]);
    const end = _sndSeq(k, 'musicbox', M, b, { vel: .85 });
    _sndSeq(k, 'celesta', _SND_OCT(M, 12), b, { vel: .15 });
    const G = ['B3', 'D4', 'G4'], D7 = ['A3', 'C4', 'F#4'], C = ['C4', 'E4', 'G4'];
    const H = [['G2', G], ['G2', G], ['D3', D7], ['D3', D7], ['C3', C], ['D3', D7], ['G2', G], ['G2', G], ['G2', G], ['G2', G], ['D3', D7], ['D3', D7], ['C3', C], ['D3', D7], ['G2', G]];
    H.forEach(([bn, ch], i) => { const t = (.5 + i * 1.5) * b; k.note('harp', bn, t, 1, .5); _sndChord(k, 'harp', ch, t + .5 * b, .6, .18); _sndChord(k, 'harp', ch, t + b, .6, .18); });
    _sndChord(k, 'harp', ['G2', 'D3', 'G3', 'B3', 'D4', 'G4'], end - 3 * b, 2.4, .45, .04);
    return end + .3;
  },

  // ── Printemps ──
  'printemps-vivaldi': k => {   // A. Vivaldi, Le Printemps (Les Quatre Saisons, 1725) — le thème, puis son écho
    const b = .3;
    const R = [['G#5', .5], ['G#5', .5], ['G#5', .5], ['F#5', .25], ['E5', .25], ['B5', 1.5], ['B5', .25], ['A5', .25]];
    const P = [['E5', .5]].concat(R, R, [['G#5', .5], ['A5', .25], ['B5', .25], ['A5', .5], ['G#5', .5], ['F#5', .5], ['D#5', .5], ['B4', .5], ['E5', .5]]);
    const BS = [['E3', 1], ['E3', 1], ['E3', 1], ['E3', 1], ['E3', 1], ['E3', 1], ['E3', 1], ['E3', 1], ['E3', 1], ['A2', 1], ['B2', 1], ['E3', 1]];
    _sndSeq(k, 'strings', P, b, { vel: .75, hold: .85 });
    _sndSeq(k, 'harpsi', P, b, { vel: .3, ring: .5 });
    _sndSeq(k, 'bass', BS, b, { start: .5 * b, vel: .8, ring: .6 });
    const s2 = 12.5 * b;
    const end = _sndSeq(k, 'strings', P, b, { start: s2, vel: .38, hold: .85 });
    _sndSeq(k, 'flute', _SND_OCT(P, 12), b, { start: s2, vel: .2, hold: .8 });
    _sndSeq(k, 'bass', BS, b, { start: s2 + .5 * b, vel: .4, ring: .6 });
    _sndChord(k, 'strings', ['E3', 'B3', 'G#4', 'E5'], end, 1.1, .5); k.note('bass', 'E2', end, 1.2, .85); _sndChord(k, 'harpsi', ['E3', 'G#3', 'B3', 'E4'], end, 1.2, .35, .03);
    return end + 1.2;
  },
  'printemps-grieg': k => {   // E. Grieg, Au matin (Peer Gynt, 1875) — la flûte qui se lève
    const b = .5;
    const M = [['B5', .5], ['G#5', .5], ['F#5', .5], ['E5', .5], ['F#5', .5], ['G#5', .5], ['B5', .5], ['G#5', .5], ['F#5', .5], ['E5', .5], ['F#5', .25], ['G#5', .25], ['F#5', .25], ['G#5', .25],
               ['B5', .5], ['G#5', .5], ['B5', .5], ['C#6', .5], ['G#5', .5], ['C#6', .5], ['B5', .5], ['G#5', .5], ['F#5', .5], ['E5', 1.5]];
    const end = _sndSeq(k, 'flute', M, b, { vel: .75, hold: .9 });
    k.note('strings', 'E3', 0, 12 * b, .22); k.note('strings', 'B3', 0, 12 * b, .18); k.note('strings', 'G#4', 6 * b, 6 * b, .15);
    for (let i = 0; i < 4; i++) k.note('harp', i % 2 ? 'B2' : 'E2', i * 3 * b, 2, .4);
    _sndChord(k, 'harp', ['E3', 'B3', 'E4', 'G#4', 'B4', 'E5'], end - 1.5 * b, 2.4, .4, .07);
    return end + .7;
  },
  'printemps-fleurs': k => {   // P. I. Tchaïkovski, Valse des fleurs (Casse-Noisette, 1892) — la cadence de harpe, puis la valse des cors
    const up = ['A2', 'C#3', 'E3', 'G3', 'A3', 'C#4', 'E4', 'G4', 'A4', 'C#5', 'E5', 'G5', 'A5', 'C#6', 'E6', 'G6'];
    let s = 0;
    up.forEach((x, i) => k.note('harp', x, s + i * .07, 1.8, .45 + i * .02, (i / up.length - .5) * .7)); s += up.length * .07;
    up.slice(4).reverse().forEach((x, i) => k.note('harp', x, s + i * .06, 1.6, .5, .3 - i * .05)); s += 12 * .06 + .05;
    up.slice(2).forEach((x, i) => k.note('harp', x, s + i * .04, 1.8, .5)); s += 14 * .04 + .1;
    _sndChord(k, 'harp', ['A3', 'C#4', 'E4', 'G4', 'A4'], s, 2, .55, .05); s += .7;
    const b = .24;
    const D = ['F#3', 'A3', 'D4'];
    // Quatre mesures d'accompagnement, puis la première phrase des cors (la suite n'a pas pu être vérifiée : on s'arrête là).
    _sndWaltz(k, [[0, 3, 'D3', D], [3, 3, 'A2', D], [6, 3, 'D3', D], [9, 3, 'A2', D], [12, 3, 'D3', D], [15, 3, 'G2', ['G3', 'B3', 'D4']], [18, 3, 'D3', D], [21, 3, 'A2', D]], b, { start: s, cv: .22, bass: 'bass', chord: 'strings', cring: .25 });
    const end = _sndSeq(k, 'brass', [['A3', 1], ['D4', 1], ['F#4', 1], ['G4', 3], ['F#4', 6]], b, { start: s + 12 * b, vel: .55, hold: .9 });
    _sndChord(k, 'harp', ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], end - 3 * b, 2.2, .4, .04);
    return end + .3;
  },

  // ── Mai ──
  'mai-cerises': k => {   // A. Renard et J.-B. Clément, Le Temps des cerises (1866-1868) — la première phrase
    const b = .27;
    const M = [['D4', 1], ['G4', 1], ['G4', 1], ['G4', 1], ['G4', 2], ['G4', 1], ['A4', 1], ['A4', 1], ['A4', 1], ['A4', 1], ['A4', 1], ['A4', 1],
               ['B4', 1], ['B4', 1], ['B4', 1], ['B4', 2], ['B4', 1], ['C5', 1], ['C5', 1], ['C5', 1], ['C5', 2], ['B4', 1],
               ['B4', 1], ['B4', 1], ['C5', 1], ['B4', 3], ['A4', 3], ['G4', 3]];
    const end = _sndSeq(k, 'musicbox', _SND_OCT(M, 12), b, { vel: .85 });
    _sndSeq(k, 'flute', M, b, { vel: .3, hold: .9 });
    const G = ['B3', 'D4', 'G4'], D7 = ['A3', 'C4', 'F#4'], C = ['C4', 'E4', 'G4'];
    const H = [['G2', G], ['G2', G], ['D3', D7], ['D3', D7], ['G2', G], ['G2', G], ['C3', C], ['C3', C], ['G2', G], ['G2', G], ['D3', D7]];
    _sndWaltz(k, H.map(([bn, ch], i) => [1 + i * 3, 3, bn, ch]), b, { cv: .2 });
    k.note('bass', 'G2', 34 * b, 1.6, .8); _sndChord(k, 'harp', ['G3', 'B3', 'D4', 'G4'], 34 * b, 2, .4, .04);
    return end + .3;
  },

  // ── Fin d'année ──
  'ete-elgar': k => {   // E. Elgar, Pomp and Circumstance n° 1 (1901), le trio — la marche des diplômés
    const b = .3;
    const M = [['G4', 2], ['F#4', .5], ['G4', .5], ['A4', 1], ['E4', 2], ['D4', 2], ['C4', 2], ['B3', .5], ['C4', .5], ['D4', 1], ['A3', 4],
               ['B3', 2], ['C#4', .5], ['D4', 1], ['E4', .5], ['A4', 2], ['D4', 2], ['G4', 2.5], ['F#4', 1], ['E4', .5], ['D4', 4]];
    const end = _sndSeq(k, 'brass', M, b, { vel: .75, hold: .92 });
    _sndSeq(k, 'strings', _SND_OCT(M, 12), b, { vel: .4, hold: .95 });
    const H = { G: ['G2', ['G3', 'B3', 'D4']], D: ['D3', ['F#3', 'A3', 'D4']], C: ['C3', ['C4', 'E4', 'G4']], Am: ['A2', ['A3', 'C4', 'E4']], A7: ['A2', ['G3', 'C#4', 'E4']], D7: ['D3', ['F#3', 'C4', 'D4']] };
    ['G', 'D', 'C', 'G', 'Am', 'G', 'D', 'D', 'G', 'A7', 'D', 'D', 'C', 'D7', 'G', 'G'].forEach((c, i) => {
      const [bn, ch] = H[c], t = i * 2 * b;
      k.note('bass', bn, t, 2 * b + .2, .8); _sndChord(k, 'organ', ch, t, 2 * b * .95, .22);
      if (i % 2 === 0) k.drum('timp', t, .5, i % 4 ? 'D3' : 'G2');
    });
    k.drum('timp', end - 4 * b, .9, 'G2'); _sndChord(k, 'organ', ['G2', 'D3', 'G3', 'B3', 'D4'], end - 4 * b, 4 * b, .35);
    return end + .5;
  },
});
Object.assign(_SND_PATTERNS, _SND_SEASON_PATTERNS);
// ── Sonneries des saisons (v2.174.0) : airs du domaine public par moment de l'année ──
// Les motifs sont dans _SND_SEASON_PATTERNS (plus haut, fusionnés dans _SND_PATTERNS).
// « Au fil de l'année » : chaque période PARTICULIÈRE a un début et une fin (jj/mm, réglables,
// chacune désactivable) ; le reste de l'année — période ordinaire — tire parmi les jeux vidéo rétro
// (demande de l'utilisateur). Fêtes calculées par-dessus : 1er avril, 21 juin, Pâques (J-10 → J+7),
// Chandeleur et Carnaval (2/2 → Mardi gras). Réglage partagé par le minuteur et le sonomètre,
// propre à l'ordinateur (localStorage planClasse_sndSeasons).
const _SND_SEASONS = [
  { k: 'rentree',   label: 'Rentrée',                start: '25/08', end: '21/09', types: ['rentree-frere', 'rentree-mouret'] },
  { k: 'automne',   label: 'Automne',                start: '22/09', end: '20/10', types: ['automne-vivaldi', 'rentree-mouret'] },
  { k: 'halloween', prio: 1, label: 'Halloween',              start: '21/10', end: '04/11', types: ['halloween-toccata', 'halloween-grieg', 'halloween-macabre', 'halloween-chopin'] },
  { k: 'noel', prio: 1,      label: 'Noël',                   start: '01/12', end: '25/12', types: _SND_NOEL_TYPES },
  { k: 'nouvelan', prio: 1,  label: 'Nouvel An et Épiphanie', start: '26/12', end: '15/01', types: ['janvier-danube', 'janvier-radetzky', 'janvier-rois'] },
  { k: 'hiver',     label: 'Hiver',                  start: '16/01', end: '01/02', types: ['hiver-fee', 'hiver-patineurs', 'hiver-vivaldi'] },
  { k: 'printemps', label: 'Printemps',              start: '20/03', end: '15/04', types: ['printemps-vivaldi', 'printemps-grieg', 'printemps-fleurs'] },
  { k: 'mai',       label: 'Mai',                    start: '01/05', end: '15/05', types: ['mai-joie', 'mai-cerises', 'printemps-fleurs'] },
  { k: 'ete',       label: 'Fin d\'année et brevet',  start: '15/06', end: '10/07', types: ['ete-elgar', 'ete-joplin', 'ete-vivaldi'] },
];
const _SND_FEASTS = [
  { k: 'carnaval',  label: 'Chandeleur et Carnaval (2 février → Mardi gras)', types: ['carnaval-cancan', 'carnaval-aquarium', 'carnaval-venise'] },
  { k: 'paques',    label: 'Pâques (la semaine avant et la semaine après)',   types: ['paques-cloches'] },
  { k: 'poisson',   label: '1er avril',                                       types: ['avril-poisson'] },
  { k: 'musique',   label: 'Fête de la musique (21 juin)',                    types: ['juin-mozart'] },
];
// Période ordinaire : tout ce qui n'est dans aucune période particulière.
// (Extension) Période ordinaire : le plan de classe y tire des jeux vidéo rétro, dont deux thèmes
// protégés que ce dépôt public ne reprend pas ; ici, les sons classiques et l'air de Tetris.
const _SND_ORDINARY = { k: 'ordinaire', label: 'Période ordinaire', types: [..._SND_CLASSIC_TYPES, 'tetris'] };
const _SND_SEASON_TYPES = ['rentree-frere', 'rentree-mouret', 'automne-vivaldi',
  'halloween-toccata', 'halloween-grieg', 'halloween-macabre', 'halloween-chopin',
  'hiver-fee', 'hiver-patineurs', 'hiver-vivaldi', 'janvier-danube', 'janvier-radetzky', 'janvier-rois',
  'carnaval-cancan', 'carnaval-aquarium', 'carnaval-venise', 'printemps-vivaldi', 'printemps-grieg', 'printemps-fleurs',
  'paques-cloches', 'avril-poisson', 'mai-joie', 'mai-cerises', 'juin-mozart', 'ete-elgar', 'ete-joplin', 'ete-vivaldi', 'anniversaire'];
// Dimanche de Pâques (calendrier grégorien, algorithme dit « anonyme » de Meeus, Jones et Butcher).
function _sndEaster(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}
// « jj/mm » → nombre mmjj (comparable), ou null.
function _sndParseDM(v) {
  const m = /^\s*(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*$/.exec(String(v || ''));
  if (!m) return null;
  const d = +m[1], mo = +m[2];
  if (mo < 1 || mo > 12 || d < 1 || d > [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1]) return null;
  return mo * 100 + d;
}
const _sndFmtDM = md => String(md % 100).padStart(2, '0') + '/' + String(Math.floor(md / 100)).padStart(2, '0');
// (Extension) Les dates viennent des réglages de l'extension, pas de localStorage.
function _sndSeasonPrefs() {
  const p = _prefsSaisons;
  const starts = {}, ends = {}, off = {};
  for (const S0 of _SND_SEASONS) {
    starts[S0.k] = (p && p.starts && _sndParseDM(p.starts[S0.k])) || _sndParseDM(S0.start);
    ends[S0.k] = (p && p.ends && _sndParseDM(p.ends[S0.k])) || _sndParseDM(S0.end);
  }
  for (const P of [..._SND_SEASONS, ..._SND_FEASTS]) off[P.k] = !!(p && p.off && p.off[P.k]);
  return { starts, ends, off };
}
// Jours de classe : du lundi au vendredi, hors jours fériés et vacances de l'établissement (_vacList : zone
// officielle + saisies à la main, les mêmes que pour le ⤵ décalage des places). Demande de l'utilisateur (2026-12-02) : une période qui tombe presque
// entièrement pendant les vacances (Halloween et la Toussaint) doit pouvoir être entendue en classe.
// Jours fériés (métropole) : fixes, plus lundi de Pâques, Ascension et lundi de Pentecôte.
function _frHoliday(d) {
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  if ([101, 501, 508, 714, 815, 1101, 1111, 1225].includes(md)) return true;
  const E = _sndEaster(d.getFullYear()), n = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - E) / 864e5);
  return n === 1 || n === 39 || n === 50;
}
function _sndSchoolDay(d, vac) {
  const w = d.getDay();
  if (w === 0 || w === 6 || _frHoliday(d)) return false;
  const k = _rotKey(d);
  return !vac.some(v => k >= v.debut && k <= v.fin);
}
// Plage [s, e] : si elle compte moins de 5 jours de classe, elle prend aussi les 5 jours de classe qui la
// précèdent (la semaine avant les vacances).
function _sndSpan(s, e, vac) {
  let n = 0;
  for (const d = new Date(s); d <= e && n < 5; d.setDate(d.getDate() + 1)) if (_sndSchoolDay(d, vac)) n++;
  if (n >= 5) return [s, e];
  const ns = new Date(s);
  for (let k = 0, g = 0; k < 5 && g < 60; g++) { ns.setDate(ns.getDate() - 1); if (_sndSchoolDay(ns, vac)) k++; }
  return [ns, e];
}
// Jour de fête (1er avril, 21 juin) : un week-end ou en vacances, il passe au dernier jour de classe avant.
function _sndFeastDay(y, md, vac) {
  const d = new Date(y, Math.floor(md / 100) - 1, md % 100);
  for (let g = 0; g < 21 && !_sndSchoolDay(d, vac); g++) d.setDate(d.getDate() - 1);
  return d;
}
// Période du jour : un jour de fête, Pâques, le Carnaval, une période particulière (les fêtes courtes
// — prio 1 — avant les saisons, une période peut enjamber le 31 décembre), sinon la période ordinaire.
function _sndSeasonOf(date, prefs, vacances) {
  const d = date || new Date(), pr = prefs || _sndSeasonPrefs();
  const vac = vacances || (typeof _vacList === 'function' ? _vacList() : []);
  const y = d.getFullYear(), day = new Date(y, d.getMonth(), d.getDate()), DAY = 864e5;
  const at = (Y, md) => new Date(Y, Math.floor(md / 100) - 1, md % 100);
  const inSpan = (s, e) => { const [a, b] = _sndSpan(s, e, vac); return day >= a && day <= b; };
  const feast = k => !pr.off[k] && _SND_FEASTS.find(F => F.k === k);
  const sameDay = (a, b) => a.getTime() === b.getTime();
  for (const Y of [y, y + 1]) {
    if (feast('poisson') && sameDay(day, _sndFeastDay(Y, 401, vac))) return feast('poisson');
    if (feast('musique') && sameDay(day, _sndFeastDay(Y, 621, vac))) return feast('musique');
  }
  for (const Y of [y, y + 1]) {
    const E = _sndEaster(Y);
    if (feast('paques') && inSpan(new Date(E.getTime() - 10 * DAY), new Date(E.getTime() + 7 * DAY))) return feast('paques');
    const mg = new Date(E.getFullYear(), E.getMonth(), E.getDate() - 47);   // Mardi gras, inclus
    if (feast('carnaval') && inSpan(at(Y, 202), mg)) return feast('carnaval');
  }
  const list = _SND_SEASONS.filter(S0 => !pr.off[S0.k]).sort((a, b) => (a.prio || 2) - (b.prio || 2));
  for (const S0 of list) {
    const a = pr.starts[S0.k], b = pr.ends[S0.k];
    for (const Y of [y - 1, y, y + 1]) if (inSpan(at(Y, a), at(a <= b ? Y : Y + 1, b))) return S0;
  }
  return _SND_ORDINARY;
}
function _sndSeasonPick(date) {
  const pool = (_sndSeasonOf(date).types || []).filter(t => _SND_PATTERNS[t] || _TIMER_THEME_TYPES.includes(t));
  return pool[Math.floor(Math.random() * pool.length)] || 'tubular';
}
const _SND_LONG_TYPES = new Set(['westminster', 'noel-random', ..._SND_NOEL_TYPES, ..._SND_SEASON_TYPES, 'saison-auto']);
// ======== Fin du code repris du plan de classe ========

  // Motif d'un son : les sons soignés, sinon l'air en ondes carrées.
  const motif = (type, blip) => {
    if (_SND_PATTERNS[type]) return _SND_PATTERNS[type](_sndKit(blip));
    if (type === 'tetris') {
      // Korobeïniki (domaine public) — phrase A complète, résolue sur la tonique.
      let s = 0;
      for (const [nom, d] of [['E5', .32], ['B4', .16], ['C5', .16], ['D5', .32], ['C5', .16], ['B4', .16],
        ['A4', .32], ['A4', .16], ['C5', .16], ['E5', .32], ['D5', .16], ['C5', .16],
        ['B4', .32], ['C5', .16], ['D5', .32], ['E5', .32], ['C5', .32], ['A4', .32], ['A4', .5]]) {
        blip(_NOTE_HZ[nom], s, Math.max(0.05, d * 0.9), 0.85, 'square');
        s += d;
      }
      return s;
    }
    return _SND_PATTERNS.tubular(_sndKit(blip));
  };
  const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];
  const resoudre = (type) => {
    if (type === 'saison-auto') return _sndSeasonPick();
    if (type === 'classic-random') return auHasard(_SND_CLASSIC_TYPES) || 'tubular';
    if (type === 'noel-random') return auHasard(_SND_NOEL_TYPES) || 'tubular';
    return type;
  };
  const fabrique = (ctx, maitre, t0, decalage) => {
    const b = (freq, start, dur, peak, type) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      const st = t0 + decalage + start;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(peak, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
      o.connect(g); g.connect(maitre);
      o.start(st); o.stop(st + dur + 0.03);
    };
    b.ctx = ctx; b.dest = maitre; b.at = t0 + decalage; b.track = () => {};
    return b;
  };

  let enCours = null; // { ctx, minuterie }
  const arreter = () => {
    if (!enCours) return;
    clearTimeout(enCours.minuterie);
    _audioClose(enCours.ctx);
    enCours = null;
  };
  // Les airs longs sont joués une fois en entier ; un son court est répété
  // jusqu'à « cible » secondes. « apercu » ne fait entendre que le début.
  const jouer = ({ type = 'tubular', volume = 0.8, apercu = false, cible = 8 } = {}) => {
    arreter();
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    const vol = Math.max(0, Math.min(1, Number(volume)));
    if (!Ctx || !(vol > 0)) return 0;
    const ctx = new Ctx();
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch { /* sans geste de l'utilisateur */ } }
    const t0 = ctx.currentTime;
    const maitre = ctx.createGain(); maitre.gain.value = vol; maitre.connect(ctx.destination);
    const reel = resoudre(type);
    let total;
    if (_SND_LONG_TYPES.has(reel)) {
      const b = fabrique(ctx, maitre, t0, 0);
      total = Math.max(motif(reel, b), b.ringEnd || 0);
      if (apercu) total = Math.min(total, 4.2);
    } else if (apercu) {
      const b = fabrique(ctx, maitre, t0, 0);
      total = Math.max(motif(reel, b), b.ringEnd || 0);
    } else {
      let decalage = 0, garde = 0, resonance = 0;
      while (decalage < cible && garde < 40) {
        const b = fabrique(ctx, maitre, t0, decalage);
        const duree = motif(reel, b);
        resonance = Math.max(resonance, decalage + (b.ringEnd || 0));
        decalage += (duree || 0.5) + 0.15; garde += 1;
      }
      total = Math.max(decalage, resonance);
    }
    const ms = Math.round((total + 0.6) * 1000);
    const lecture = { ctx, minuterie: 0 };
    lecture.minuterie = setTimeout(() => { _audioClose(ctx); if (enCours === lecture) enCours = null; }, ms);
    enCours = lecture;
    return ms;
  };

  const groupes = [
    { nom: 'Au fil de l\'année', sons: [['saison-auto', '🗓 Au fil de l\'année (selon la date)']] },
    { nom: 'Sons classiques', sons: [['westminster', 'Carillon de Westminster'], ['tubular', 'Cloche tubulaire'], ['bowl', 'Bol chantant'], ['marimba', 'Marimba'], ['vibes', 'Vibraphone'], ['musicbox', 'Boîte à musique'], ['harp', 'Harpe'], ['celesta', 'Célesta'], ['awaken', 'Réveil en douceur'], ['classic-random', '🎲 Au hasard (son classique)']] },
    { nom: 'Musiques de Noël', sons: [['noel-vent', 'Vive le vent'], ['noel-nuit', 'Douce nuit'], ['noel-sapin', 'Mon beau sapin'], ['noel-wish', 'We Wish You a Merry Christmas'], ['noel-deck', 'Deck the Halls'], ['noel-joy', 'Joy to the World'], ['noel-carol', 'Carol of the Bells'], ['noel-random', '🎲 Au hasard (Noël)']] },
    { nom: 'Rentrée et automne', sons: [['rentree-frere', 'Frère Jacques en canon'], ['rentree-mouret', 'Mouret — Fanfare-Rondeau'], ['automne-vivaldi', 'Vivaldi — L\'Automne']] },
    { nom: 'Halloween', sons: [['halloween-toccata', 'Bach — Toccata en ré mineur'], ['halloween-grieg', 'Grieg — Dans l\'antre du roi de la montagne'], ['halloween-macabre', 'Saint-Saëns — Danse macabre'], ['halloween-chopin', 'Chopin — Marche funèbre']] },
    { nom: 'Hiver', sons: [['hiver-fee', 'Tchaïkovski — Danse de la fée Dragée'], ['hiver-patineurs', 'Waldteufel — Valse des patineurs'], ['hiver-vivaldi', 'Vivaldi — L\'Hiver']] },
    { nom: 'Nouvel An et Épiphanie', sons: [['janvier-danube', 'Strauss — Le Beau Danube bleu'], ['janvier-radetzky', 'Strauss père — Marche de Radetzky'], ['janvier-rois', 'La Marche des rois']] },
    { nom: 'Chandeleur et Carnaval', sons: [['carnaval-cancan', 'Offenbach — French cancan'], ['carnaval-aquarium', 'Saint-Saëns — Aquarium'], ['carnaval-venise', 'Le Carnaval de Venise']] },
    { nom: 'Printemps et Pâques', sons: [['printemps-vivaldi', 'Vivaldi — Le Printemps'], ['printemps-grieg', 'Grieg — Au matin'], ['printemps-fleurs', 'Tchaïkovski — Valse des fleurs'], ['paques-cloches', 'Cloches de Pâques'], ['avril-poisson', 'Poisson d\'avril']] },
    { nom: 'Mai et juin', sons: [['mai-joie', 'Beethoven — Ode à la joie'], ['mai-cerises', 'Le Temps des cerises'], ['juin-mozart', 'Mozart — Petite musique de nuit']] },
    { nom: 'Fin d\'année', sons: [['ete-elgar', 'Elgar — Pomp and Circumstance'], ['ete-joplin', 'Joplin — The Entertainer'], ['ete-vivaldi', 'Vivaldi — L\'Été, l\'orage']] },
    { nom: 'Autres', sons: [['tetris', 'Korobeïniki (air de Tetris)'], ['anniversaire', 'Joyeux anniversaire']] },
  ];

  return {
    groupes,
    jouer,
    arreter,
    periode: (date) => String((_sndSeasonOf(date || new Date()) || {}).label || '').replace(/ \(.*\)$/, ''),
    periodes: _SND_SEASONS.map((s) => ({ cle: s.k, nom: s.label, debut: s.start, fin: s.end })),
    fetes: _SND_FEASTS.map((f) => ({ cle: f.k, nom: f.label })),
    zones: _VAC_ZONES.map(([valeur, nom]) => [valeur, nom]),
    calendrierJusquA: (zone) => { const liste = Object.prototype.hasOwnProperty.call(_VAC_OFFICIAL, zone) ? _VAC_OFFICIAL[zone] : []; return liste.length ? liste[liste.length - 1][1] : ''; },
    reglerPeriodes: (prefs) => { _prefsSaisons = prefs && typeof prefs === 'object' ? prefs : null; },
  };
})();
