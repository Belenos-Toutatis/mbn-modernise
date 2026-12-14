// MBN modernisé — cahier de textes, vue semaine : vos ressources réservées
// rappelées sur chaque séance.
//
// La vue semaine ne dit pas quelles ressources vous avez réservées. Pour la
// semaine affichée, le script relit donc les plannings de réservation que vous
// avez déjà ouverts (planning-resa.js en retient l'adresse), n'en garde que vos
// réservations et pose une étiquette sur la séance du même créneau. L'étiquette
// mène au planning et son infobulle nomme chaque ressource réservée ; l'aperçu
// qui s'ouvre au clic sur une séance les rappelle aussi. Lecture seule : rien n'est réservé, modifié ni enregistré,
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
  const adresseDe = (planning, lundi) => {
    try {
      const u = new URL(planning.chemin + planning.requete, location.origin);
      if (!u.searchParams.has('DATECOURANTE')) return null;
      u.searchParams.set('DATECOURANTE', String(lundi.getTime()));
      return u;
    } catch { return null; }
  };
  // Une seule lecture à la fois : MBN garde le filtre demandé dans la session,
  // et deux lectures simultanées se mélangent (la page d'une ressource
  // arrivait avec les réservations d'une autre, d'où un lot nommé à tort,
  // signalé le 2026-12-02 et le 2026-12-03).
  let file = Promise.resolve();
  const chacunSonTour = (f) => { const p = file.then(f, f); file = p.catch(() => {}); return p; };

  // ---- Contexte de MBN rétabli après les lectures ----
  // MBN ne garde dans la session que le contexte du dernier écran servi :
  // lire un planning remplace celui du cahier de textes, et les formulaires
  // de la page (choix du cahier en haut de page, envoyé en POST) recevaient
  // une « Erreur de contexte » (signalé le 2026-12-14) ; les liens, eux,
  // refont leur contexte. Une fois les plannings lus, l'écran affiché est donc
  // redemandé, comme le ferait un rafraîchissement, à l'adresse que MBN lui
  // donne : l'onglet de vue actif, à défaut l'adresse de la page.
  // Redemander l'écran n'a pas suffi (signalé le même jour) : le contexte
  // porte sans doute un code propre à chaque page servie. Les champs cachés
  // et l'adresse d'envoi des formulaires de la page prennent donc les valeurs
  // de la page reçue, seulement là où MBN ne les a pas changés depuis
  // l'arrivée sur la page. Rien n'est envoyé : c'est le geste de
  // l'utilisateur qui envoie le formulaire. Bilan sur la grille
  // (data-mbn-contexte, que montre la capture) : « retabli » (rien à
  // reprendre), « maj-N » (N valeurs reprises), « garde-N » (N valeurs déjà
  // changées par MBN, laissées), « sans-formulaire », « sans-adresse »,
  // « echec ».
  const depart = new WeakMap(); // formulaire ou champ caché → valeur à l'arrivée sur la page
  for (const f of document.forms) {
    depart.set(f, f.getAttribute('action'));
    for (const c of f.querySelectorAll('input[type="hidden"]')) depart.set(c, c.value);
  }
  const cheminDe = (adresse) => { try { return new URL(adresse || '', location.href).pathname; } catch { return ''; } };
  const signature = (f) => [f.getAttribute('id') || '', (f.getAttribute('method') || 'get').toLowerCase(), cheminDe(f.getAttribute('action'))].join('|');
  const caches = (f) => [...f.querySelectorAll('input[type="hidden"][name]')];
  // Champs cachés appariés : dans l'ordre si les deux formulaires ont les
  // mêmes, sinon par nom quand il n'y en a qu'un de ce nom de chaque côté.
  const apparier = (recu, ici) => {
    const a = caches(recu);
    const b = caches(ici);
    if (a.length === b.length && a.every((c, i) => c.name === b[i].name)) return a.map((c, i) => [c, b[i]]);
    const seul = (liste, nom) => { const l = liste.filter((c) => c.name === nom); return l.length === 1 ? l[0] : null; };
    return a.map((c) => [c, seul(a, c.name) && seul(b, c.name)]).filter(([, cible]) => cible);
  };
  const reprendre = (page) => {
    const bilan = { formulaires: 0, maj: 0, garde: 0 };
    for (const recu of page.forms) {
      if (!caches(recu).length) continue;
      const classes = [...recu.classList];
      const candidats = [...document.forms].filter((f) => signature(f) === signature(recu) &&
        classes.every((k) => f.classList.contains(k)) && caches(recu).every((c) => caches(f).some((x) => x.name === c.name)));
      if (candidats.length !== 1) continue;
      const ici = candidats[0];
      bilan.formulaires += 1;
      const action = recu.getAttribute('action');
      if (action !== null && ici.getAttribute('action') !== action) {
        if (ici.getAttribute('action') === depart.get(ici)) { ici.setAttribute('action', action); depart.set(ici, action); bilan.maj += 1; } else bilan.garde += 1;
      }
      for (const [champ, cible] of apparier(recu, ici)) {
        if (cible.value === champ.value) continue;
        if (depart.has(cible) && cible.value === depart.get(cible)) { cible.value = champ.value; depart.set(cible, champ.value); bilan.maj += 1; } else bilan.garde += 1;
      }
    }
    return bilan;
  };
  let lecturesFaites = 0; // pages de MBN lues depuis le dernier rétablissement
  let attenteContexte = 0;
  const lirePage = (adresse) => {
    lecturesFaites += 1;
    clearTimeout(attenteContexte);
    return fetch(adresse, { credentials: 'include' }).finally(() => planifierContexte());
  };
  const adresseContexte = () => {
    const onglet = document.querySelector('a.js-cdt-view-link.active[href]');
    for (const adresse of [onglet && onglet.getAttribute('href'), location.href]) {
      if (!adresse) continue;
      try {
        const u = new URL(adresse, location.href);
        if (u.origin === location.origin && u.searchParams.get('PROC') === 'CDT_AFFICHAGE' && u.searchParams.get('ACTION') === 'AFFICHER') return u;
      } catch { /* adresse illisible */ }
    }
    return null;
  };
  const retablirContexte = () => chacunSonTour(async () => {
    if (!lecturesFaites) return;
    lecturesFaites = 0;
    const u = adresseContexte();
    if (!u) { grille.dataset.mbnContexte = 'sans-adresse'; return; }
    try {
      // Jamais une copie gardée par le navigateur : c'est MBN qui doit servir l'écran.
      const reponse = await fetch(u.href, { credentials: 'include', cache: 'no-store' });
      if (!reponse.ok || new URL(reponse.url).origin !== location.origin) { grille.dataset.mbnContexte = 'echec'; return; }
      const { formulaires, maj, garde } = reprendre(new DOMParser().parseFromString(await reponse.text(), 'text/html'));
      grille.dataset.mbnContexte = !formulaires ? 'sans-formulaire'
        : [maj && `maj-${maj}`, garde && `garde-${garde}`].filter(Boolean).join('-') || 'retabli';
    } catch { grille.dataset.mbnContexte = 'echec'; }
  });
  // Rétabli quand les lectures cessent : les relectures par ressource suivent
  // de près la première, un seul rétablissement suffit pour l'ensemble.
  const planifierContexte = () => {
    clearTimeout(attenteContexte);
    attenteContexte = setTimeout(() => { if (lecturesFaites) retablirContexte(); }, 600);
  };

  const jetons = (texte) => (String(texte || '').match(/[A-Z]@\d{1,9}/g) || []).sort().join(' ');
  // « seule » : la valeur de l'unique ressource demandée ; la page reçue doit
  // alors porter ce filtre-là dans ses propres liens, sinon elle est écartée.
  const lire = (u, lundi, seule) => {
    const connu = lus.get(u.href);
    if (connu && Date.now() - connu.quand < DUREE) return connu.promesse;
    const promesse = chacunSonTour(async () => {
      const reponse = await lirePage(u.href);
      if (!reponse.ok || new URL(reponse.url).origin !== location.origin) return null;
      const page = new DOMParser().parseFromString(await reponse.text(), 'text/html');
      if (seule) {
        const lien = page.querySelector('.navigation_agenda a[href*="FILTREMETIER"]');
        let recu = '';
        try { recu = jetons(new URL(lien.getAttribute('href'), location.href).searchParams.get('FILTREMETIER')); } catch { /* pas de lien */ }
        if (recu !== seule) return { ecartee: true };
      }
      // Garde-fou : la page reçue est bien celle de la semaine demandée.
      const jour = /\d{1,2}/.exec((page.querySelector('#semaine_jour_lundi .semaine_jj_mm') || {}).textContent || '');
      if (!jour || Number(jour[0]) !== lundi.getDate()) return null;
      const colonnes = [...page.querySelectorAll('table.evenements tr > td.colonne_journee')];
      const miennes = [];
      const blocs = []; // toutes les réservations, sans leur auteur : créneau et couleur
      colonnes.forEach((colonne, i) => {
        for (const bloc of colonne.querySelectorAll('.bloc_evenement')) {
          const h = /(\d{1,2})\s*[:h]\s*(\d{2})\s*[-–]\s*(\d{1,2})\s*[:h]\s*(\d{2})/.exec((bloc.querySelector('.heure_precise') || {}).textContent || '');
          if (!h) continue;
          const couleur = (bloc.style.backgroundColor || '').trim();
          const r = {
            jour: i,
            debut: Number(h[1]) * 60 + Number(h[2]),
            fin: Number(h[3]) * 60 + Number(h[4]),
            couleur: COULEUR.test(couleur) ? couleur : '',
          };
          blocs.push(r);
          if (estAMoi(propre((bloc.querySelector('.personne') || {}).textContent))) miennes.push({ ...r });
        }
      });
      // Ressources du planning : les cases à cocher du volet de MBN (valeur « R@numéro »).
      const ressources = [...page.querySelectorAll('#selecteur_agenda_simple input.js-select-rubrique')].map((caseACocher) => {
        const libelle = caseACocher.id && page.querySelector(`label[for="${CSS.escape(caseACocher.id)}"]`);
        return { valeur: caseACocher.value, nom: propre((libelle || {}).textContent).slice(0, 90) };
      }).filter((r) => /^[A-Z]@\d{1,9}$/.test(r.valeur) && r.nom);
      const titre = propre((page.querySelector('h1.content-toolbar__title') || {}).textContent).slice(0, 60);
      return { titre, adresse: u.href, miennes, blocs, ressources };
    }).catch(() => null);
    lus.set(u.href, { quand: Date.now(), promesse });
    // Une lecture manquée ou écartée n'est pas gardée : elle sera retentée.
    promesse.then((r) => { if (!r || r.ecartee) lus.delete(u.href); });
    return promesse;
  };
  const lirePlanning = async (planning, lundi) => {
    const u = adresseDe(planning, lundi);
    const r = u && await lire(u, lundi);
    return r && { ...r, titre: r.titre || planning.titre || 'Réservation' };
  };

  // ---- Nom de chaque ressource réservée ----
  // Sur le planning, une réservation ne désigne sa ressource que par sa
  // couleur, et rien dans la page ne relie couleur et nom. On relit donc le
  // planning ressource par ressource, comme le fait le volet de MBN quand on
  // n'y coche qu'une case (FILTREMETIER=[valeur de la case]) : la ressource
  // qui porte une de vos réservations sur un créneau y est réservée. Quand
  // les couleurs se révèlent propres à chaque ressource, la correspondance
  // est retenue (resaPlannings[…].teintes) et ces relectures ne sont plus
  // nécessaires. La dernière requête rétablit le filtre d'origine, au cas où
  // MBN retiendrait le dernier filtre demandé.
  const memeCreneau = (x, y) => x.jour === y.jour && x.debut === y.debut && x.fin === y.fin;
  const nommer = async (cle, planning, lundi, resultat) => {
    const connues = { ...(planning.teintes || {}) }; // couleur → nom (l'ancien champ « couleurs » n'est plus lu)
    const { ressources, miennes } = resultat;
    resultat.bilan = { ressources: ressources.length, aLire: 0, relues: 0, ecartees: 0, blocs: 0, miennes: 0 };
    if (ressources.length === 1) { for (const r of miennes) r.noms = [ressources[0].nom]; return; }
    for (const r of miennes) if (connues[r.couleur]) r.noms = [connues[r.couleur]];
    const inconnues = miennes.filter((r) => !r.noms);
    for (const r of inconnues) delete r.candidats;
    if (!inconnues.length || ressources.length < 2 || ressources.length > 24) return;
    const base = adresseDe(planning, lundi);
    if (!base) return;
    const dejaNommees = new Set(Object.values(connues));
    const aLire = ressources.filter((x) => !dejaNommees.has(x.nom));
    const bilan = resultat.bilan;
    bilan.aLire = aLire.length;
    const vues = {}; // couleur → noms des ressources vues seules sous cette couleur
    for (let i = 0; i < aLire.length; i += 4) {
      await Promise.all(aLire.slice(i, i + 4).map(async (ressource) => {
        const u = new URL(base.href);
        u.searchParams.set('FILTREMETIER', `[${ressource.valeur}]`);
        const seule = await lire(u, lundi, ressource.valeur);
        if (!seule) return;
        if (seule.ecartee) { bilan.ecartees += 1; return; }
        bilan.relues += 1;
        bilan.blocs += seule.blocs.length;
        bilan.miennes += seule.miennes.length;
        for (const r of inconnues) {
          if (seule.miennes.some((m) => memeCreneau(m, r))) (r.candidats = r.candidats || []).push(ressource.nom);
        }
        // Couleur propre à la ressource : une seule couleur, et chacune de ses
        // réservations se retrouve à l'identique dans le planning complet.
        const couleurs = [...new Set(seule.blocs.map((x) => x.couleur))];
        if (couleurs.length === 1 && couleurs[0] && seule.blocs.every((x) => resultat.blocs.some((y) => memeCreneau(x, y) && y.couleur === x.couleur))) {
          (vues[couleurs[0]] = vues[couleurs[0]] || new Set()).add(ressource.nom);
        }
      }));
    }
    // Filtre d'origine rétabli, à son tour dans la file.
    if (aLire.length) await chacunSonTour(() => lirePage(base.href)).catch(() => {});
    // La correspondance n'est retenue que si les couleurs sont prouvées
    // propres aux ressources : au moins deux ressources lues seules, sous des
    // couleurs toutes différentes, aucune déjà connue sous un autre nom, et
    // un accord avec les créneaux. Quand MBN colore selon le rang dans le
    // filtre, toutes les ressources lues seules ont la même couleur : rien
    // n'est alors retenu, et l'on s'en tient aux ressources trouvées créneau
    // par créneau (corrige un lot nommé à tort, signalé le 2026-12-02).
    let apprises = {};
    for (const [couleur, noms] of Object.entries(vues)) if (noms.size === 1) apprises[couleur] = [...noms][0];
    const nomsAppris = Object.values(apprises);
    const sure = nomsAppris.length >= 2 &&
      Object.values(vues).every((noms) => noms.size === 1) &&
      new Set(nomsAppris).size === nomsAppris.length &&
      nomsAppris.every((nom) => !dejaNommees.has(nom)) &&
      Object.keys(apprises).every((couleur) => !connues[couleur]) &&
      inconnues.every((r) => !apprises[r.couleur] || (r.candidats || []).includes(apprises[r.couleur]));
    if (!sure) apprises = {};
    bilan.couleurs = Object.keys(vues).length;
    bilan.retenues = Object.keys(apprises).length;
    for (const r of inconnues) {
      if (apprises[r.couleur]) r.noms = [apprises[r.couleur]];
      else if (r.candidats) r.noms = r.candidats;
    }
    if (Object.keys(apprises).length) {
      const { resaPlannings } = await chrome.storage.local.get({ resaPlannings: {} });
      if (resaPlannings[cle]) {
        resaPlannings[cle].teintes = { ...(resaPlannings[cle].teintes || {}), ...apprises };
        delete resaPlannings[cle].couleurs;
        planning.teintes = resaPlannings[cle].teintes;
        await chrome.storage.local.set({ resaPlannings });
      }
    }
  };

  // ---- Aperçu de la séance (volet ouvert par un clic sur une séance) ----
  // Les ressources réservées pour la séance choisie y sont rappelées, sous
  // l'en-tête, avec un lien vers le planning.
  const groupesDe = new WeakMap(); // carte → groupes
  const apercu = () => {
    const fenetre = document.getElementById('cdt-scheduler-scheduler-window');
    const entete = fenetre && !fenetre.classList.contains('hide') && fenetre.querySelector('.js-window__header .panel');
    const carte = grille.querySelector('.scheduler__card--focus');
    const groupes = (entete && moderne() && carte && groupesDe.get(carte)) || [];
    const signature = groupes.map((g) => `${g.titre}|${g.adresse}|${g.heures}|${g.couleurs.join(',')}|${g.noms.join(';')}`).join('§');
    const ancien = fenetre && fenetre.querySelector('.mbn-resa-apercu');
    if (ancien && (ancien.dataset.signature !== signature || !entete || !entete.contains(ancien))) ancien.remove();
    else if (ancien) return;
    if (!groupes.length) return;
    const bloc = document.createElement('div');
    bloc.className = 'mbn-resa-apercu';
    bloc.dataset.signature = signature;
    for (const g of groupes) {
      const titre = document.createElement('div');
      titre.className = 'mbn-resa-apercu__titre';
      titre.append(`Réservé, ${g.heures} — `);
      const lien = document.createElement('a');
      lien.href = g.adresse;
      lien.textContent = g.titre;
      lien.title = 'Ouvrir le planning';
      titre.append(lien);
      const liste = document.createElement('ul');
      const lignes = g.lignes.length ? g.lignes : g.couleurs.map((couleur) => ({ couleur, nom: '' }));
      for (const l of lignes) {
        const li = document.createElement('li');
        const pastille = document.createElement('span');
        pastille.className = 'mbn-resa-pastille';
        // Couleur du planning si elle est sûre, sinon celle écrite dans le nom.
        const couleur = l.couleur || (globalThis.mbnCouleurs ? globalThis.mbnCouleurs.couleurNommee(l.nom) : '');
        if (couleur) pastille.style.backgroundColor = couleur;
        li.append(pastille, l.nom || 'Ressource réservée');
        liste.append(li);
      }
      bloc.append(titre, liste);
    }
    entete.append(bloc);
  };

  // Quand le nom des ressources n'a pas pu être trouvé, l'infobulle dit où la
  // recherche s'est arrêtée (des nombres seulement), pour pouvoir le signaler.
  const diagnostic = (g) => {
    const b = g.bilan;
    if (!b) return '';
    if (!b.ressources) return '\n(Noms : aucune ressource listée par le planning)';
    return `\n(Noms non trouvés — ressources ${b.ressources}, à relire ${b.aLire}, relues ${b.relues}, écartées ${b.ecartees}, réservations vues ${b.blocs}, à vous ${b.miennes}, couleurs ${b.couleurs ?? '?'}, retenues ${b.retenues ?? '?'})`;
  };

  // ---- Étiquettes ----
  const poser = (carte, groupes) => {
    groupesDe.set(carte, groupes);
    const signature = groupes.map((g) => `${g.titre}|${g.adresse}|${g.heures}|${g.couleurs.join(',')}|${g.noms.join(';')}|${diagnostic(g)}`).join('§');
    const ancienne = carte.querySelector(':scope .mbn-resa-seance');
    if ((ancienne ? ancienne.dataset.signature : '') === signature) return;
    if (ancienne) ancienne.remove();
    if (!groupes.length) return;
    const zone = document.createElement('div');
    zone.className = 'mbn-resa-seance';
    zone.dataset.signature = signature;
    // L'étiquette se range à droite du titre et s'y abrège au besoin ; la
    // largeur gardée aux pastilles seules se calcule dans agenda-moderne.css.
    zone.style.setProperty('--mbn-resa-etiquettes', String(groupes.length));
    zone.style.setProperty('--mbn-resa-pastilles', String(groupes.reduce((n, g) => n + g.couleurs.length, 0)));
    for (const g of groupes) {
      const lien = document.createElement('a');
      lien.className = 'mbn-resa-etiquette';
      lien.href = g.adresse;
      const nombre = g.couleurs.length;
      lien.title = g.noms.length
        ? `Réservé, ${g.heures} :\n${g.noms.map((n) => `• ${n}`).join('\n')}\nOuvrir le planning`
        : `Réservé : ${g.titre}${nombre > 1 ? ` (${nombre})` : ''}, ${g.heures}\nOuvrir le planning${diagnostic(g)}`;
      for (const couleur of g.couleurs) {
        const pastille = document.createElement('span');
        pastille.className = 'mbn-resa-pastille';
        if (couleur) pastille.style.backgroundColor = couleur;
        lien.append(pastille);
      }
      const nom = document.createElement('span');
      nom.className = 'mbn-resa-nom';
      nom.textContent = g.titre;
      lien.append(nom);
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
    const plannings = Object.entries(resaPlannings)
      .filter(([, p]) => p && p.origine === location.origin && p.chemin && p.requete)
      .map(([cle, p]) => ({ cle, p }));
    if (!plannings.length) return;

    const seances = []; // { carte, date, d, f } puis debut, fin
    for (const jour of grille.querySelectorAll('.js-scheduler__day')) {
      const date = lireDate((jour.querySelector('.js-scheduler__header-date') || {}).textContent);
      for (const carte of jour.querySelectorAll('.scheduler__card')) {
        // MBN donne le début et la fin de chaque séance (data-start-date,
        // data-end-date, en millisecondes) ; à défaut, ses lignes de grille.
        const a = Number(carte.dataset.startDate);
        const b = Number(carte.dataset.endDate);
        if (a > 1e11 && b > a && b - a < 864e5) {
          const quand = new Date(a);
          const minuit = new Date(quand.getFullYear(), quand.getMonth(), quand.getDate());
          const debut = Math.round((a - minuit.getTime()) / 60000);
          seances.push({ carte, date: minuit, debut, fin: debut + Math.round((b - a) / 60000) });
          continue;
        }
        if (!date) continue;
        const d = parseInt(carte.style.gridRowStart, 10);
        const f = parseInt(carte.style.gridRowEnd, 10);
        if (!(d >= 1 && f > d)) continue;
        seances.push({ carte, date, d, f });
      }
    }
    if (!seances.length) return;

    const lundis = [...new Set(seances.map((s) => lundiDe(s.date).getTime()))].map((t) => new Date(t));
    const lectures = [];
    for (const lundi of lundis) for (const { cle, p } of plannings) lectures.push(lirePlanning(p, lundi).then((r) => r && { ...r, lundi, cle, planning: p }));
    const resultats = (await Promise.all(lectures)).filter(Boolean);
    if (ceTour !== tour) return; // la semaine a changé entre-temps

    const reservations = [];
    for (const resultat of resultats) {
      const { titre, adresse, miennes, lundi } = resultat;
      for (const r of miennes) {
        reservations.push({ source: r, resultat, titre, adresse, jour: r.jour, debut: r.debut, fin: r.fin, couleur: r.couleur, date: new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + r.jour).getTime() });
      }
    }
    const sansHeure = seances.filter((s) => s.debut === undefined);
    if (sansHeure.length) {
      const depart = debutGrille(sansHeure, reservations);
      for (const s of sansHeure) { s.debut = depart + (s.d - 1) * 5; s.fin = depart + (s.f - 1) * 5; }
    }

    const grouper = () => {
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
      if (!groupe) groupes.push(groupe = { titre: r.titre, adresse: r.adresse, heures: `${heure(r.debut)} - ${heure(r.fin)}`, couleurs: [], noms: [], lignes: [] });
      groupe.couleurs.push(r.couleur);
      for (const nom of r.source.noms || []) if (!groupe.noms.includes(nom)) groupe.noms.push(nom);
      groupe.noms.sort(new Intl.Collator('fr', { numeric: true, sensitivity: 'base' }).compare);
      // Pour l'aperçu de la séance : une ligne par ressource, avec sa couleur
      // quand la réservation n'en désigne qu'une.
      const noms = r.source.noms || [];
      groupe.bilan = r.resultat.bilan;
      for (const nom of noms) {
        const ligne = groupe.lignes.find((l) => l.nom === nom);
        if (!ligne) groupe.lignes.push({ nom, couleur: noms.length === 1 ? r.couleur : '' });
        else if (noms.length === 1 && !ligne.couleur) ligne.couleur = r.couleur;
      }
      groupe.lignes.sort((x, y) => x.nom.localeCompare(y.nom, 'fr', { numeric: true, sensitivity: 'base' }));
    }
    for (const [carte, groupes] of parCarte) poser(carte, groupes);
    apercu();
    };
    grouper();

    // Puis le nom de chaque ressource, qui peut demander d'autres lectures.
    await Promise.all(resultats.filter((r) => r.miennes.length).map((r) => nommer(r.cle, r.planning, r.lundi, r).catch(() => {})));
    if (ceTour !== tour) return;
    grouper();
  };

  let attente = 0;
  const planifier = () => { clearTimeout(attente); attente = setTimeout(() => etiqueter().catch(() => {}), 400); };
  new MutationObserver((mutations) => {
    // Nos propres étiquettes ne relancent pas la lecture, ni le volet d'aperçu
    // (une lecture y remplacerait le contexte de MBN pendant qu'on s'en sert).
    if (mutations.every((m) => m.target instanceof Element && m.target.closest('.mbn-resa-seance, .scheduler__card-body, .window'))) return;
    planifier();
  }).observe(grille, { childList: true, subtree: true });
  new MutationObserver(planifier).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  // Le volet d'aperçu s'ouvre, change de séance ou recharge son contenu.
  let attenteApercu = 0;
  const planifierApercu = () => { clearTimeout(attenteApercu); attenteApercu = setTimeout(apercu, 120); };
  const fenetreApercu = document.getElementById('cdt-scheduler-scheduler-window');
  if (fenetreApercu) {
    new MutationObserver((mutations) => {
      if (mutations.every((m) => m.target instanceof Element && m.target.closest('.mbn-resa-apercu'))) return;
      planifierApercu();
    }).observe(fenetreApercu, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
  }
  document.addEventListener('click', () => setTimeout(planifierApercu, 150), true);
  planifier();
})();
