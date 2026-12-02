// MBN modernisé — minuteur de classe : état partagé.
//
// Compte à rebours, chronomètre et alarme vivent dans chrome.storage.local
// (clé « minuteur »), pour être les mêmes dans la pastille de MBN, la grande
// page et l'arrière-plan. Aucun compteur ne tourne : l'état ne retient que des
// instants (fin prévue, début), et chaque affichage calcule le reste lui-même.
// Rien ici ne touche à MBN.
//
//   minuterie : { type: 'rebours' | 'chrono', etat: 'marche' | 'pause' | 'fini',
//                 duree, fin, restant, debut, cumul }   (ou null)
//   alarme    : { quand, libelle, etat: 'prete' | 'sonne' }   (ou null)
//
// Chargé par minuteur.js (pages de MBN), minuteur-page.js et arriere-plan.js.

globalThis.mbnMinuteur = (() => {
  const CLE = 'minuteur';
  const CLE_REGLAGES = 'minuteurReglages';
  const REGLAGES = {
    sonnerie: 'saison-auto', // valeur de mbnSonneries.groupes
    volume: 0.8,             // 0 à 1
    duree: 8,                // secondes visées pour un son court, répété
    favoris: [1, 2, 5, 10, 15, 20, 30], // durées d'un clic, en minutes
    periodes: null,          // { starts: { rentree: 'jj/mm' }, ends: { … }, off: { halloween: true }, zone: 'B', vacances: [{ debut, fin }] }
  };
  const VIDE = { minuterie: null, alarme: null };

  const lire = async () => ({ ...VIDE, ...((await chrome.storage.local.get({ [CLE]: VIDE }))[CLE] || {}) });
  const ecrire = (etat) => chrome.storage.local.set({ [CLE]: { minuterie: etat.minuterie || null, alarme: etat.alarme || null, maj: Date.now() } });
  const changer = async (f) => { const etat = await lire(); f(etat); await ecrire(etat); return etat; };
  const lireReglages = async () => {
    const r = { ...REGLAGES, ...((await chrome.storage.local.get({ [CLE_REGLAGES]: {} }))[CLE_REGLAGES] || {}) };
    r.volume = Math.max(0, Math.min(1, Number(r.volume)));
    if (!Number.isFinite(r.volume)) r.volume = REGLAGES.volume;
    r.duree = Math.max(2, Math.min(30, Number(r.duree) || REGLAGES.duree));
    r.favoris = (Array.isArray(r.favoris) ? r.favoris : REGLAGES.favoris)
      .map(Number).filter((m) => m > 0 && m <= 600).slice(0, 10);
    if (!r.favoris.length) r.favoris = REGLAGES.favoris.slice();
    return r;
  };
  const ecrireReglages = async (morceau) => {
    const r = { ...(await lireReglages()), ...morceau };
    await chrome.storage.local.set({ [CLE_REGLAGES]: r });
    return r;
  };

  // ---- Lecture de l'état à un instant donné ----
  // Millisecondes restantes (compte à rebours) ou écoulées (chronomètre).
  const valeur = (m, maintenant = Date.now()) => {
    if (!m) return 0;
    if (m.type === 'chrono') return (m.cumul || 0) + (m.etat === 'marche' ? Math.max(0, maintenant - m.debut) : 0);
    if (m.etat === 'marche') return Math.max(0, m.fin - maintenant);
    return m.etat === 'pause' ? Math.max(0, m.restant || 0) : 0;
  };
  const deux = (n) => String(n).padStart(2, '0');
  // « 04:32 », « 1:05:00 ». Un compte à rebours s'arrondit à la seconde
  // supérieure (il affiche « 00:01 » jusqu'au bout), un chronomètre à l'inférieure.
  const texte = (ms, versLeHaut) => {
    const s = Math.max(0, versLeHaut ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
    const h = Math.floor(s / 3600);
    return (h ? `${h}:` : '') + `${deux(Math.floor((s % 3600) / 60))}:${deux(s % 60)}`;
  };
  const texteMinuterie = (m, maintenant) => texte(valeur(m, maintenant), !!m && m.type === 'rebours');
  const heure = (quand) => { const d = new Date(quand); return `${deux(d.getHours())}:${deux(d.getMinutes())}`; };
  // Dernière minute, dix dernières secondes : pour colorer l'affichage.
  const urgence = (m, maintenant = Date.now()) => {
    if (!m || m.type !== 'rebours') return '';
    if (m.etat === 'fini') return 'fini';
    const r = valeur(m, maintenant);
    return r <= 10000 ? 'rouge' : r <= 60000 ? 'orange' : '';
  };

  // ---- Commandes (elles ne font qu'écrire l'état) ----
  const rebours = (ms) => changer((e) => {
    const duree = Math.max(1000, Math.min(24 * 3600e3, Math.round(ms)));
    e.minuterie = { type: 'rebours', etat: 'marche', duree, fin: Date.now() + duree };
  });
  const chrono = () => changer((e) => { e.minuterie = { type: 'chrono', etat: 'marche', debut: Date.now(), cumul: 0 }; });
  const pause = () => changer((e) => {
    const m = e.minuterie;
    if (!m || m.etat !== 'marche') return;
    if (m.type === 'chrono') { m.cumul = valeur(m); delete m.debut; } else { m.restant = valeur(m); delete m.fin; }
    m.etat = 'pause';
  });
  const reprendre = () => changer((e) => {
    const m = e.minuterie;
    if (!m || m.etat !== 'pause') return;
    if (m.type === 'chrono') m.debut = Date.now(); else { m.fin = Date.now() + (m.restant || 0); delete m.restant; }
    m.etat = 'marche';
  });
  // Ajoute (ou retire) du temps à un compte à rebours, en marche ou en pause.
  const ajouter = (ms) => changer((e) => {
    const m = e.minuterie;
    if (!m || m.type !== 'rebours' || m.etat === 'fini') return;
    if (m.etat === 'marche') m.fin = Math.max(Date.now() + 1000, m.fin + ms);
    else m.restant = Math.max(1000, (m.restant || 0) + ms);
    m.duree = Math.max(m.duree, valeur(m));
  });
  // Remet le compte à rebours à sa durée de départ, à l'arrêt ; efface un chronomètre.
  const remettre = () => changer((e) => {
    const m = e.minuterie;
    if (m && m.type === 'rebours') e.minuterie = { type: 'rebours', etat: 'pause', duree: m.duree, restant: m.duree };
    else e.minuterie = null;
  });
  const effacer = () => changer((e) => { e.minuterie = null; });
  // Prochaine occurrence de l'heure donnée (minutes depuis minuit).
  const alarme = (minutes, libelle) => changer((e) => {
    const d = new Date();
    d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
    if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
    e.alarme = { quand: d.getTime(), libelle: String(libelle || '').slice(0, 60), etat: 'prete' };
  });
  const sansAlarme = () => changer((e) => { e.alarme = null; });
  // Fin de sonnerie reconnue : le compte à rebours revient à sa durée, l'alarme s'efface.
  const acquitter = () => changer((e) => {
    const m = e.minuterie;
    if (m && m.type === 'rebours' && m.etat === 'fini') e.minuterie = { type: 'rebours', etat: 'pause', duree: m.duree, restant: m.duree };
    if (e.alarme && e.alarme.etat === 'sonne') e.alarme = null;
  });
  const sonne = (etat) => !!etat && ((!!etat.minuterie && etat.minuterie.etat === 'fini') || (!!etat.alarme && etat.alarme.etat === 'sonne'));

  return {
    CLE, CLE_REGLAGES, REGLAGES,
    lire, ecrire, changer, lireReglages, ecrireReglages,
    valeur, texte, texteMinuterie, heure, urgence, sonne,
    rebours, chrono, pause, reprendre, ajouter, remettre, effacer, alarme, sansAlarme, acquitter,
  };
})();
