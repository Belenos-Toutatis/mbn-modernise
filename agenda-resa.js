// MBN modernisé — cahier de textes, vue semaine : vos ressources réservées
// rappelées sur chaque séance.
//
// La vue semaine ne dit pas quelles ressources vous avez réservées. Pour la
// semaine affichée, le script relit donc les plannings de réservation que vous
// avez déjà ouverts (planning-resa.js en retient l'adresse), n'en garde que vos
// réservations et pose une étiquette sur la séance du même créneau. L'étiquette
// mène au planning. Lecture seule : rien n'est réservé, modifié ni enregistré,
// et les réservations des collègues ne sont pas conservées.

(() => {
  if (window !== window.top) return;
  const grille = document.getElementById('cdt-scheduler');
  const outils = globalThis.mbnResa;
  if (!grille || !outils) return;
  const { propre, plat, estAMoi } = outils;

  const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
  const moderne = () => document.documentElement.classList.contains('mbn-moderne');
  const COULEUR = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i;

  // « 7 décembre » → date, dans l'année qui la rapproche le plus d'aujourd'hui.
  const lireDate = (texte) => {
    const m = /(\d{1,2})(?:er)?\s+(\p{L}+)/u.exec(plat(texte || ''));
    const mois = m ? MOIS.indexOf(m[2]) : -1;
    if (mois < 0) return null;
    const an = new Date().getFullYear();
    return [an - 1, an, an + 1].map((a) => new Date(a, mois, Number(m[1])))
      .sort((x, y) => Math.abs(x - Date.now()) - Math.abs(y - Date.now()))[0];
  };
  const lundiDe = (date) => {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  };

  // Heure de début de la grille. Chaque ligne de la grille de MBN vaut cinq
  // minutes, mais les étiquettes de gauche peuvent être des noms de créneaux
  // (« M1 », « S2 ») et non des heures. On la cherche donc, dans l'ordre :
  //  1. dans le texte caché d'une séance, s'il donne deux heures dont l'écart
  //     correspond bien à la hauteur de la séance ;
  //  2. dans les étiquettes, si ce sont des heures ;
  //  3. en retenant le début qui fait coïncider exactement le plus de vos
  //     réservations avec une séance (une réservation faite depuis une séance
  //     en reprend les horaires) ; à défaut, 8 h.
  const HEURES = /(\d{1,2})\s*[h:]\s*(\d{2})\D+?(\d{1,2})\s*[h:]\s*(\d{2})/;
  const debutGrille = (seances, reservations) => {
    for (const s of seances) {
      const m = HEURES.exec((s.carte.querySelector('.scheduler__card-link .screen-reader-text') || {}).textContent || '');
      if (!m) continue;
      const debut = Number(m[1]) * 60 + Number(m[2]);
      const fin = Number(m[3]) * 60 + Number(m[4]);
      if (fin - debut === (s.f - s.d) * 5) return debut - (s.d - 1) * 5;
    }
    for (const el of grille.querySelectorAll('.scheduler__slots .scheduler__time')) {
      const m = /^\s*(\d{1,2})\s*(?:h|:)\s*(\d{2})?\s*$/i.exec(el.textContent);
      if (m) return Number(m[1]) * 60 + Number(m[2] || 0);
    }
    let meilleur = 8 * 60;
    let record = 0;
    for (let depart = 6 * 60; depart <= 10 * 60; depart += 5) {
      let exactes = 0;
      for (const r of reservations) {
        if (seances.some((s) => s.date.getTime() === r.date && depart + (s.d - 1) * 5 === r.debut && depart + (s.f - 1) * 5 === r.fin)) exactes += 1;
      }
      if (exactes > record) { record = exactes; meilleur = depart; }
    }
    return meilleur;
  };

  // ---- Lecture d'un planning pour une semaine (gardée quelques minutes) ----
  const DUREE = 3 * 60 * 1000;
  const lus = new Map(); // adresse → { quand, promesse }
  const lirePlanning = (planning, lundi) => {
    let u;
    try {
      u = new URL(planning.chemin + planning.requete, location.origin);
    } catch { return Promise.resolve(null); }
    if (!u.searchParams.has('DATECOURANTE')) return Promise.resolve(null);
    u.searchParams.set('DATECOURANTE', String(lundi.getTime()));
    const connu = lus.get(u.href);
    if (connu && Date.now() - connu.quand < DUREE) return connu.promesse;
    const promesse = (async () => {
      const reponse = await fetch(u.href, { credentials: 'include' });
      if (!reponse.ok || new URL(reponse.url).origin !== location.origin) return null;
      const page = new DOMParser().parseFromString(await reponse.text(), 'text/html');
      // Garde-fou : la page reçue est bien celle de la semaine demandée.
      const jour = /\d{1,2}/.exec((page.querySelector('#semaine_jour_lundi .semaine_jj_mm') || {}).textContent || '');
      if (!jour || Number(jour[0]) !== lundi.getDate()) return null;
      const colonnes = [...page.querySelectorAll('table.evenements tr > td.colonne_journee')];
      const miennes = [];
      colonnes.forEach((colonne, i) => {
        for (const bloc of colonne.querySelectorAll('.bloc_evenement')) {
          if (!estAMoi(propre((bloc.querySelector('.personne') || {}).textContent))) continue;
          const h = /(\d{1,2})\s*[:h]\s*(\d{2})\s*[-–]\s*(\d{1,2})\s*[:h]\s*(\d{2})/.exec((bloc.querySelector('.heure_precise') || {}).textContent || '');
          if (!h) continue;
          const couleur = (bloc.style.backgroundColor || '').trim();
          miennes.push({
            jour: i,
            debut: Number(h[1]) * 60 + Number(h[2]),
            fin: Number(h[3]) * 60 + Number(h[4]),
            couleur: COULEUR.test(couleur) ? couleur : '',
          });
        }
      });
      const titre = propre((page.querySelector('h1.content-toolbar__title') || {}).textContent).slice(0, 60) || planning.titre || 'Réservation';
      return { titre, adresse: u.href, miennes };
    })().catch(() => null);
    lus.set(u.href, { quand: Date.now(), promesse });
    return promesse;
  };

  // ---- Étiquettes ----
  const poser = (carte, groupes) => {
    const signature = groupes.map((g) => `${g.titre}|${g.adresse}|${g.heures}|${g.couleurs.join(',')}`).join('§');
    const ancienne = carte.querySelector(':scope .mbn-resa-seance');
    if ((ancienne ? ancienne.dataset.signature : '') === signature) return;
    if (ancienne) ancienne.remove();
    if (!groupes.length) return;
    const zone = document.createElement('div');
    zone.className = 'mbn-resa-seance';
    zone.dataset.signature = signature;
    for (const g of groupes) {
      const lien = document.createElement('a');
      lien.className = 'mbn-resa-etiquette';
      lien.href = g.adresse;
      const nombre = g.couleurs.length;
      lien.title = `Réservé : ${g.titre}${nombre > 1 ? ` (${nombre})` : ''}, ${g.heures}\nOuvrir le planning`;
      for (const couleur of g.couleurs) {
        const pastille = document.createElement('span');
        pastille.className = 'mbn-resa-pastille';
        if (couleur) pastille.style.backgroundColor = couleur;
        lien.append(pastille);
      }
      lien.append(g.titre);
      zone.append(lien);
    }
    (carte.querySelector('.scheduler__card-body') || carte).append(zone);
  };

  const deux = (n) => String(n).padStart(2, '0');
  const heure = (m) => `${deux(Math.floor(m / 60))}:${deux(m % 60)}`;

  let tour = 0;
  const etiqueter = async () => {
    const ceTour = ++tour;
    const cartes = [...grille.querySelectorAll('.scheduler__card')];
    if (!moderne()) { cartes.forEach((c) => poser(c, [])); return; }
    const { resaPlannings } = await chrome.storage.local.get({ resaPlannings: {} });
    const plannings = Object.values(resaPlannings).filter((p) => p && p.origine === location.origin && p.chemin && p.requete);
    if (!plannings.length) return;

    const seances = []; // { carte, date, d, f } puis debut, fin
    for (const jour of grille.querySelectorAll('.js-scheduler__day')) {
      const date = lireDate((jour.querySelector('.js-scheduler__header-date') || {}).textContent);
      if (!date) continue;
      for (const carte of jour.querySelectorAll('.scheduler__card')) {
        const d = parseInt(carte.style.gridRowStart, 10);
        const f = parseInt(carte.style.gridRowEnd, 10);
        if (!(d >= 1 && f > d)) continue;
        seances.push({ carte, date, d, f });
      }
    }
    if (!seances.length) return;

    const lundis = [...new Set(seances.map((s) => lundiDe(s.date).getTime()))].map((t) => new Date(t));
    const lectures = [];
    for (const lundi of lundis) for (const p of plannings) lectures.push(lirePlanning(p, lundi).then((r) => r && { ...r, lundi }));
    const resultats = (await Promise.all(lectures)).filter(Boolean);
    if (ceTour !== tour) return; // la semaine a changé entre-temps

    const reservations = [];
    for (const { titre, adresse, miennes, lundi } of resultats) {
      for (const r of miennes) {
        reservations.push({ ...r, titre, adresse, date: new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + r.jour).getTime() });
      }
    }
    const depart = debutGrille(seances, reservations);
    for (const s of seances) { s.debut = depart + (s.d - 1) * 5; s.fin = depart + (s.f - 1) * 5; }

    const parCarte = new Map(seances.map((s) => [s.carte, []]));
    for (const r of reservations) {
      // Séance du même jour qui recouvre le mieux la réservation (au moins la moitié).
      let meilleure = null;
      let record = 0;
      for (const s of seances) {
        if (s.date.getTime() !== r.date) continue;
        const commun = Math.min(s.fin, r.fin) - Math.max(s.debut, r.debut);
        const part = commun / Math.min(s.fin - s.debut, r.fin - r.debut);
        if (part >= 0.5 && commun > record) { record = commun; meilleure = s; }
      }
      if (!meilleure) continue;
      const groupes = parCarte.get(meilleure.carte);
      let groupe = groupes.find((g) => g.adresse === r.adresse);
      if (!groupe) groupes.push(groupe = { titre: r.titre, adresse: r.adresse, heures: `${heure(r.debut)} - ${heure(r.fin)}`, couleurs: [] });
      groupe.couleurs.push(r.couleur);
    }
    for (const [carte, groupes] of parCarte) poser(carte, groupes);
  };

  let attente = 0;
  const planifier = () => { clearTimeout(attente); attente = setTimeout(() => etiqueter().catch(() => {}), 400); };
  new MutationObserver((mutations) => {
    // Nos propres étiquettes ne relancent pas la lecture.
    if (mutations.every((m) => m.target instanceof Element && m.target.closest('.mbn-resa-seance, .scheduler__card-body'))) return;
    planifier();
  }).observe(grille, { childList: true, subtree: true });
  new MutationObserver(planifier).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  planifier();
})();
