// MBN modernisé — avis de mise à jour.
//
// Une extension installée depuis un dossier ne se met pas à jour toute seule.
// Ce script compare donc, deux fois par jour, le numéro de version installé à
// celui publié sur GitHub, et affiche une pastille sur l'icône de l'extension
// quand une version plus récente existe. La fenêtre de l'extension dit alors
// comment la récupérer.
//
// La seule requête faite ici est la lecture du fichier « manifest.json » public
// du dépôt : rien n'est envoyé, ni sur vous ni sur MBN. Le téléchargement de la
// nouvelle version, lui, n'a lieu que sur un clic, dans mise-a-jour.html.

// Coffre des identifiants de la connexion sans clic (pages de connexion).
importScripts('coffre.js');
// Minuteur de classe : réveils, sonnerie, grande page.
importScripts('minuteur-commun.js', 'minuteur-arriere-plan.js');

const SOURCE = 'https://raw.githubusercontent.com/Belenos-Toutatis/mbn-modernise/main/manifest.json';
const ALARME = 'mbn-verifier-maj';

// Vrai si la version « a » est plus récente que « b » (comparaison nombre à nombre).
const plusRecente = (a, b) => {
  const x = String(a).split('.').map(Number);
  const y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d > 0;
  }
  return false;
};

const afficher = async (version) => {
  await chrome.action.setBadgeText({ text: version ? '↑' : '' });
  if (version) await chrome.action.setBadgeBackgroundColor({ color: '#d9480f' });
  await chrome.action.setTitle({ title: version ? `MBN modernisé — version ${version} disponible` : 'MBN modernisé' });
};

const verifier = async () => {
  const installee = chrome.runtime.getManifest().version;
  const { verifierMaj } = await chrome.storage.local.get({ verifierMaj: true });
  if (verifierMaj === false) {
    await chrome.storage.local.remove('majDisponible');
    await afficher('');
    return;
  }
  try {
    const reponse = await fetch(SOURCE, { cache: 'no-store', credentials: 'omit' });
    if (!reponse.ok) throw new Error('HTTP ' + reponse.status);
    const publiee = String((await reponse.json()).version || '');
    const nouvelle = /^\d+(\.\d+)*$/.test(publiee) && plusRecente(publiee, installee) ? publiee : '';
    await chrome.storage.local.set({ majDisponible: nouvelle, majVerifiee: Date.now(), majErreur: '' });
    await afficher(nouvelle);
  } catch (erreur) {
    // Hors ligne, dépôt inaccessible… : on garde le dernier résultat connu.
    await chrome.storage.local.set({ majErreur: String(erreur && erreur.message || erreur), majVerifiee: Date.now() });
  }
};

const programmer = () => chrome.alarms.create(ALARME, { delayInMinutes: 1, periodInMinutes: 720 });

chrome.runtime.onInstalled.addListener(() => { programmer(); verifier(); });
chrome.runtime.onStartup.addListener(() => { programmer(); verifier(); });
chrome.alarms.onAlarm.addListener((alarme) => { if (alarme.name === ALARME) verifier(); });
// La fenêtre de l'extension peut demander une vérification immédiate.
chrome.runtime.onMessage.addListener((message, _expediteur, repondre) => {
  if (!message || message.mbn !== 'verifier-maj') return false;
  verifier().then(() => repondre(true), () => repondre(false));
  return true;
});
chrome.storage.onChanged.addListener((changements) => { if (changements.verifierMaj) verifier(); });

// ---- Poids d'un média hébergé par MBN (article-medias.js) ----
// L'éditeur d'articles ne peut pas interroger un autre sous-domaine de MBN que
// le sien. Sur demande d'une page de MBN, on lit ici l'en-tête du fichier, et
// lui seul : jamais son contenu, jamais une adresse hors de MBN.
const SUFFIXE_MBN = '.monbureaunumerique.fr';
const estMbn = (adresse) => {
  try {
    const u = new URL(adresse);
    return u.protocol === 'https:' && u.hostname.endsWith(SUFFIXE_MBN);
  } catch { return false; }
};
const poidsMedia = async (adresse) => {
  const lire = (r, total) => ({ poids: total, type: (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase() });
  try {
    const tete = await fetch(adresse, { method: 'HEAD', credentials: 'include', redirect: 'error' });
    const longueur = Number(tete.headers.get('content-length'));
    if (tete.ok && longueur > 0) return lire(tete, longueur);
  } catch { /* on tente l'autre méthode */ }
  const arret = new AbortController();
  try {
    const r = await fetch(adresse, { headers: { Range: 'bytes=0-0' }, credentials: 'include', redirect: 'error', signal: arret.signal });
    const plage = /\/(\d+)\s*$/.exec(r.headers.get('content-range') || '');
    const longueur = r.status === 206 && plage ? Number(plage[1]) : r.status === 200 ? Number(r.headers.get('content-length')) : 0;
    const resultat = r.ok && longueur > 0 ? lire(r, longueur) : null;
    arret.abort();
    return resultat;
  } catch { return null; }
};
chrome.runtime.onMessage.addListener((message, expediteur, repondre) => {
  if (!message || message.mbn !== 'poids-media') return false;
  if (!expediteur.tab || !estMbn(expediteur.url || '') || !estMbn(message.url)) { repondre(null); return false; }
  poidsMedia(message.url).then(repondre, () => repondre(null));
  return true;
});
