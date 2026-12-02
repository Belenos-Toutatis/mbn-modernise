// MBN modernisé — minuteur de classe : volet de commande.
// Le même volet sert sous la pastille de MBN (minuteur.js) et dans la grande
// page (minuteur-page.js) : compte à rebours, chronomètre, alarme, sonnerie.
// Il ne fait qu'appeler les commandes de minuteur-commun.js.
//
//   mbnMinuteurVolet.creer({ avecOuverture }) → { element, rafraichir(etat, reglages) }

globalThis.mbnMinuteurVolet = (() => {
  const M = globalThis.mbnMinuteur;
  const sonneries = globalThis.mbnSonneries;
  const el = (balise, classe, texte) => {
    const e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte !== undefined) e.textContent = texte;
    return e;
  };
  const bouton = (texte, classe, action, titre) => {
    const b = el('button', `mbn-mn-bouton${classe ? ` ${classe}` : ''}`, texte);
    b.type = 'button';
    if (titre) b.title = titre;
    b.addEventListener('click', action);
    return b;
  };
  const envoyer = (message) => chrome.runtime.sendMessage(message).catch(() => null);

  const creer = ({ avecOuverture = true } = {}) => {
    const volet = el('div', 'mbn-mn-volet');
    // Les frappes dans le volet ne doivent pas déclencher les raccourcis de MBN.
    for (const type of ['keydown', 'keyup', 'keypress']) volet.addEventListener(type, (e) => e.stopPropagation());

    // ---- Affichage et commandes de la minuterie en cours ----
    const ecran = el('div', 'mbn-mn-ecran');
    const temps = el('div', 'mbn-mn-temps', '00:00');
    const legende = el('div', 'mbn-mn-legende');
    const commandes = el('div', 'mbn-mn-commandes');
    ecran.append(temps, legende, commandes);
    const stop = bouton('Arrêter la sonnerie', 'mbn-mn-bouton--alerte', () => { envoyer({ mbn: 'minuteur-silence' }); M.acquitter(); });
    const bPause = bouton('Pause', 'mbn-mn-bouton--principal', () => M.pause());
    const bReprendre = bouton('Reprendre', 'mbn-mn-bouton--principal', () => M.reprendre());
    const bMoins = bouton('− 1 min', '', () => M.ajouter(-60000));
    const bPlus = bouton('+ 1 min', '', () => M.ajouter(60000));
    const bRemettre = bouton('Remettre', '', () => M.remettre(), 'Revenir à la durée de départ, à l’arrêt');
    const bEffacer = bouton('Effacer', '', () => M.effacer());

    // ---- Onglets ----
    const onglets = el('div', 'mbn-mn-onglets');
    onglets.setAttribute('role', 'tablist');
    const pages = el('div', 'mbn-mn-pages');
    const liste = [];
    let courant = 'rebours';
    const montrer = (cle) => {
      courant = cle;
      for (const o of liste) {
        o.bouton.setAttribute('aria-selected', String(o.cle === cle));
        o.page.hidden = o.cle !== cle;
      }
    };
    const onglet = (cle, nom) => {
      const b = el('button', 'mbn-mn-onglet', nom);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.addEventListener('click', () => montrer(cle));
      const page = el('div', 'mbn-mn-page');
      page.setAttribute('role', 'tabpanel');
      onglets.append(b);
      pages.append(page);
      liste.push({ cle, bouton: b, page });
      return page;
    };

    // Compte à rebours : durées d'un clic, puis durée libre.
    const pRebours = onglet('rebours', 'Compte à rebours');
    const favoris = el('div', 'mbn-mn-favoris');
    const libre = el('div', 'mbn-mn-libre');
    const minutes = el('input', 'mbn-mn-nombre');
    minutes.type = 'number'; minutes.min = '0'; minutes.max = '600'; minutes.value = '3';
    minutes.setAttribute('aria-label', 'Minutes');
    const secondes = el('input', 'mbn-mn-nombre');
    secondes.type = 'number'; secondes.min = '0'; secondes.max = '59'; secondes.step = '5'; secondes.value = '0';
    secondes.setAttribute('aria-label', 'Secondes');
    const lancerLibre = () => {
      const ms = (Math.max(0, Number(minutes.value) || 0) * 60 + Math.max(0, Number(secondes.value) || 0)) * 1000;
      if (ms >= 1000) M.rebours(ms);
    };
    for (const champ of [minutes, secondes]) champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); lancerLibre(); } });
    libre.append(el('span', '', 'Autre durée :'), minutes, el('span', '', 'min'), secondes, el('span', '', 's'),
      bouton('Démarrer', 'mbn-mn-bouton--principal', lancerLibre));
    pRebours.append(favoris, libre);

    // Chronomètre.
    const pChrono = onglet('chrono', 'Chronomètre');
    pChrono.append(bouton('Démarrer le chronomètre', 'mbn-mn-bouton--principal', () => M.chrono()),
      el('p', 'mbn-mn-aide', 'Il remplace le compte à rebours en cours.'));

    // Alarme : heure sur les molettes quand elles sont disponibles.
    const pAlarme = onglet('alarme', 'Alarme');
    const ligneAlarme = el('div', 'mbn-mn-libre');
    const heure = el('input', 'mbn-mn-heure');
    heure.type = 'text'; heure.inputMode = 'numeric'; heure.placeholder = 'hh:mm'; heure.maxLength = 5;
    heure.setAttribute('aria-label', 'Heure de l’alarme');
    const libelle = el('input', 'mbn-mn-libelle');
    libelle.type = 'text'; libelle.maxLength = 60; libelle.placeholder = 'Libellé (facultatif)';
    libelle.setAttribute('aria-label', 'Libellé de l’alarme');
    const lireHeure = () => {
      const m = /^\s*(\d{1,2})\s*[h:]\s*(\d{2})?\s*$/i.exec(heure.value);
      const h = m ? Number(m[1]) : -1;
      const mn = m ? Number(m[2] || 0) : -1;
      return h >= 0 && h < 24 && mn >= 0 && mn < 60 ? h * 60 + mn : null;
    };
    const deux = (n) => String(n).padStart(2, '0');
    const ouvrirRoue = () => {
      const roue = globalThis.mbnRoue;
      if (!roue || roue.champOuvert() === heure) return;
      const maintenant = new Date();
      const depart = lireHeure() ?? (Math.ceil((maintenant.getHours() * 60 + maintenant.getMinutes() + 1) / 5) * 5) % 1440;
      roue.ouvrir({
        champ: heure,
        depart,
        surChangement: (v) => { heure.value = `${deux(Math.floor(v / 60))}:${deux(v % 60)}`; },
        surFermeture: () => {},
      });
    };
    heure.addEventListener('click', ouvrirRoue);
    heure.addEventListener('focus', ouvrirRoue);
    const reglerAlarme = () => {
      const v = lireHeure();
      if (v === null) { heure.focus(); return; }
      if (globalThis.mbnRoue) globalThis.mbnRoue.fermer(true);
      M.alarme(v, libelle.value.trim());
    };
    for (const champ of [heure, libelle]) champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); reglerAlarme(); } });
    ligneAlarme.append(el('span', '', 'Sonner à'), heure, libelle, bouton('Régler', 'mbn-mn-bouton--principal', reglerAlarme));
    const alarmeEnCours = el('div', 'mbn-mn-alarme');
    pAlarme.append(ligneAlarme, alarmeEnCours);

    // ---- Sonnerie et réglages ----
    const reglages = el('details', 'mbn-mn-reglages');
    reglages.append(el('summary', '', 'Sonnerie et réglages'));
    const choix = el('select', 'mbn-mn-select');
    choix.setAttribute('aria-label', 'Sonnerie');
    for (const groupe of sonneries.groupes) {
      const g = document.createElement('optgroup');
      g.label = groupe.nom;
      for (const [valeur, nom] of groupe.sons) {
        const o = document.createElement('option');
        o.value = valeur; o.textContent = nom;
        g.append(o);
      }
      choix.append(g);
    }
    let ecoute = 0;
    const ecouter = bouton('▶ Écouter', '', async () => {
      if (ecoute) { clearTimeout(ecoute); ecoute = 0; ecouter.textContent = '▶ Écouter'; envoyer({ mbn: 'minuteur-silence' }); return; }
      const ms = await envoyer({ mbn: 'minuteur-ecouter', type: choix.value });
      if (!(ms > 0)) return;
      ecouter.textContent = '■ Couper';
      ecoute = setTimeout(() => { ecoute = 0; ecouter.textContent = '▶ Écouter'; }, ms);
    });
    choix.addEventListener('change', () => M.ecrireReglages({ sonnerie: choix.value }));
    const volume = el('input', 'mbn-mn-volume');
    volume.type = 'range'; volume.min = '0'; volume.max = '100'; volume.step = '5';
    volume.setAttribute('aria-label', 'Volume de la sonnerie');
    const volumeTexte = el('span', 'mbn-mn-valeur');
    volume.addEventListener('input', () => { volumeTexte.textContent = Number(volume.value) ? `${volume.value} %` : 'muet'; });
    volume.addEventListener('change', () => M.ecrireReglages({ volume: Number(volume.value) / 100 }));
    const duree = el('select', 'mbn-mn-select');
    duree.setAttribute('aria-label', 'Durée d’un son court');
    for (const s of [4, 8, 15, 30]) { const o = document.createElement('option'); o.value = String(s); o.textContent = `${s} s`; duree.append(o); }
    duree.addEventListener('change', () => M.ecrireReglages({ duree: Number(duree.value) }));
    const ligne = (nom, ...contenu) => { const l = el('div', 'mbn-mn-ligne'); l.append(el('span', 'mbn-mn-nom', nom), ...contenu); return l; };
    const periode = el('p', 'mbn-mn-aide');
    // Durées d'un clic.
    const champFavoris = el('input', 'mbn-mn-libelle');
    champFavoris.type = 'text';
    champFavoris.setAttribute('aria-label', 'Durées d’un clic, en minutes');
    champFavoris.addEventListener('change', () => {
      const liste2 = champFavoris.value.split(/[^\d.,]+|,\s*/).map((t) => Number(String(t).replace(',', '.'))).filter((m) => m > 0 && m <= 600);
      if (liste2.length) M.ecrireReglages({ favoris: [...new Set(liste2)].sort((a, b) => a - b).slice(0, 10) });
    });
    // Périodes de l'année : début, fin et activation de chacune, fêtes, vacances.
    const calendrier = el('details', 'mbn-mn-calendrier');
    calendrier.append(el('summary', '', 'Périodes de « Au fil de l’année »'));
    const grille = el('div', 'mbn-mn-grille');
    const fetes = el('div', 'mbn-mn-fetes');
    const vacances = el('div', 'mbn-mn-vacances');
    const vide = () => ({ starts: {}, ends: {}, off: {}, zone: '', vacances: [] });
    let prefs = vide();
    const sauverPeriodes = () => M.ecrireReglages({ periodes: prefs });
    const lireJourMois = (texte) => {
      const m = /^\s*(\d{1,2})\s*[/.\-]\s*(\d{1,2})\s*$/.exec(texte);
      return m && Number(m[2]) >= 1 && Number(m[2]) <= 12 && Number(m[1]) >= 1 && Number(m[1]) <= 31
        ? `${deux(Number(m[1]))}/${deux(Number(m[2]))}` : '';
    };
    const champsPeriodes = {};
    const casesPeriodes = {};
    const caseA = (cle, nom) => {
      const c = document.createElement('input');
      c.type = 'checkbox';
      c.setAttribute('aria-label', nom);
      c.addEventListener('change', () => { if (c.checked) delete prefs.off[cle]; else prefs.off[cle] = true; sauverPeriodes(); });
      casesPeriodes[cle] = c;
      return c;
    };
    for (const p of sonneries.periodes) {
      const champDate = (sens, defaut) => {
        const champ = el('input', 'mbn-mn-date');
        champ.type = 'text'; champ.maxLength = 5; champ.inputMode = 'numeric'; champ.placeholder = defaut;
        champ.setAttribute('aria-label', `${sens === 'starts' ? 'Début' : 'Fin'} de la période ${p.nom}`);
        champ.addEventListener('change', () => {
          const v = lireJourMois(champ.value);
          if (v) prefs[sens][p.cle] = v; else delete prefs[sens][p.cle];
          sauverPeriodes();
        });
        return champ;
      };
      champsPeriodes[p.cle] = { starts: champDate('starts', p.debut), ends: champDate('ends', p.fin) };
      const l = el('div', 'mbn-mn-periode');
      const nom = el('label', 'mbn-mn-periode__nom');
      nom.append(caseA(p.cle, p.nom), ` ${p.nom}`);
      l.append(nom, champsPeriodes[p.cle].starts, el('span', '', '→'), champsPeriodes[p.cle].ends);
      grille.append(l);
    }
    for (const f of sonneries.fetes) {
      const l = el('label', 'mbn-mn-fete');
      l.append(caseA(f.cle, f.nom), ` ${f.nom}`);
      fetes.append(l);
    }
    // Vacances de l'établissement : celles de sa zone (calendrier officiel
    // embarqué), plus d'autres jours sans cours saisis à la main. Une période
    // qui y tombe presque entière est avancée à la semaine de classe précédente.
    const zone = el('select', 'mbn-mn-select');
    zone.setAttribute('aria-label', 'Zone scolaire');
    for (const [valeur, nom] of [['', 'Aucune (vacances ignorées)'], ...sonneries.zones]) {
      const o = document.createElement('option');
      o.value = valeur; o.textContent = nom;
      zone.append(o);
    }
    const zoneInfo = el('p', 'mbn-mn-aide');
    zone.addEventListener('change', () => { prefs.zone = zone.value; sauverPeriodes(); });
    const dessinerVacances = () => {
      vacances.textContent = '';
      prefs.vacances.forEach((v, i) => {
        const l = el('div', 'mbn-mn-vacance');
        const champ = (cle, nom) => {
          const c = el('input', 'mbn-mn-jour');
          c.type = 'date'; c.value = v[cle] || '';
          c.setAttribute('aria-label', `${nom} des jours sans cours ${i + 1}`);
          c.addEventListener('change', () => { v[cle] = c.value; sauverPeriodes(); });
          return c;
        };
        l.append(el('span', '', 'du'), champ('debut', 'Début'), el('span', '', 'au'), champ('fin', 'Fin'),
          bouton('✕', 'mbn-mn-bouton--petit', () => { prefs.vacances.splice(i, 1); sauverPeriodes(); }, 'Retirer ces jours'));
        vacances.append(l);
      });
    };
    calendrier.append(el('p', 'mbn-mn-aide', 'Chaque période a un début et une fin (jour/mois) ; en dehors, la période ordinaire tire un son classique. Un air de la période est tiré au hasard à chaque sonnerie.'),
      grille, fetes,
      el('p', 'mbn-mn-aide', 'Vacances et jours fériés : une période qui tombe presque entière pendant les vacances, comme Halloween à la Toussaint, est jouée la semaine de classe d’avant.'),
      ligne('Zone scolaire', zone), zoneInfo,
      el('p', 'mbn-mn-aide', 'Autres jours sans cours (facultatif) :'),
      vacances,
      bouton('+ Ajouter des jours', '', () => { prefs.vacances.push({ debut: '', fin: '' }); dessinerVacances(); }),
      bouton('Dates par défaut', '', () => { const garde = prefs; prefs = vide(); prefs.vacances = garde.vacances; prefs.zone = garde.zone; sauverPeriodes(); }, 'Remet les périodes à leurs dates et les réactive ; la zone et les jours sans cours sont gardés'));
    reglages.append(ligne('Sonnerie', choix, ecouter), ligne('Volume', volume, volumeTexte), ligne('Son court répété', duree),
      periode, calendrier, ligne('Durées d’un clic', champFavoris, el('span', 'mbn-mn-valeur', 'min')));

    // ---- Ouverture de la grande page ----
    const ouverture = el('div', 'mbn-mn-ouverture');
    if (avecOuverture) {
      ouverture.append(
        bouton('⛶ Plein écran', '', () => envoyer({ mbn: 'minuteur-ouvrir', mode: 'plein' }), 'Afficher le minuteur en grand, pour la classe'),
        bouton('🗗 Fenêtre à part', '', () => envoyer({ mbn: 'minuteur-ouvrir', mode: 'fenetre' }), 'Une fenêtre que vous placez et dimensionnez comme vous voulez'),
      );
    }

    volet.append(ecran, onglets, pages, reglages, ouverture);
    montrer('rebours');

    // ---- Mise à jour ----
    let signatureFavoris = '';
    let etatCourant = { minuterie: null, alarme: null };
    const afficherTemps = () => {
      const m = etatCourant.minuterie;
      temps.textContent = m ? M.texteMinuterie(m) : '00:00';
      ecran.dataset.urgence = M.urgence(m);
    };
    const rafraichir = (etat, r) => {
      etatCourant = etat;
      const m = etat.minuterie;
      afficherTemps();
      ecran.dataset.etat = m ? m.etat : 'vide';
      legende.textContent = !m ? 'Aucune minuterie en cours'
        : m.etat === 'fini' ? 'Temps écoulé'
          : `${m.type === 'chrono' ? 'Chronomètre' : `Compte à rebours de ${M.texte(m.duree, true)}`}${m.etat === 'pause' ? ' — en pause' : ''}`;
      commandes.textContent = '';
      if (M.sonne(etat)) commandes.append(stop);
      else if (m) {
        if (m.etat === 'marche') commandes.append(bPause);
        else commandes.append(bReprendre);
        if (m.type === 'rebours') commandes.append(bMoins, bPlus, bRemettre);
        commandes.append(bEffacer);
      }
      alarmeEnCours.textContent = '';
      if (etat.alarme) {
        alarmeEnCours.append(el('span', '', `🔔 ${etat.alarme.etat === 'sonne' ? 'Sonne' : 'Alarme à'} ${M.heure(etat.alarme.quand)}${etat.alarme.libelle ? ` — ${etat.alarme.libelle}` : ''}`),
          bouton('Supprimer', '', () => { envoyer({ mbn: 'minuteur-silence' }); M.sansAlarme(); }));
      }
      if (!r) return;
      const s = r.favoris.join(',');
      if (s !== signatureFavoris) {
        signatureFavoris = s;
        favoris.textContent = '';
        for (const mn of r.favoris) favoris.append(bouton(`${mn} min`, 'mbn-mn-bouton--duree', () => M.rebours(mn * 60000)));
      }
      if (document.activeElement !== champFavoris) champFavoris.value = r.favoris.join(', ');
      if (document.activeElement !== choix) choix.value = r.sonnerie;
      if (!choix.value) choix.value = 'saison-auto';
      if (document.activeElement !== volume) { volume.value = String(Math.round(r.volume * 100)); volumeTexte.textContent = r.volume > 0 ? `${volume.value} %` : 'muet'; }
      duree.value = String([4, 8, 15, 30].includes(r.duree) ? r.duree : 8);
      const p0 = r.periodes || {};
      const actif = document.activeElement;
      // On ne redessine pas sous les doigts : la liste des vacances reste telle quelle pendant la saisie.
      const enSaisie = !!actif && calendrier.contains(actif) && actif.tagName === 'INPUT' && actif.type !== 'checkbox';
      prefs = {
        starts: { ...(p0.starts || {}) }, ends: { ...(p0.ends || {}) }, off: { ...(p0.off || {}) },
        zone: typeof p0.zone === 'string' ? p0.zone : '',
        vacances: enSaisie ? prefs.vacances : (Array.isArray(p0.vacances) ? p0.vacances : []).map((v) => ({ debut: String(v.debut || ''), fin: String(v.fin || '') })),
      };
      sonneries.reglerPeriodes(prefs);
      periode.textContent = `Période de l’année en ce moment : ${sonneries.periode(new Date())}.`;
      for (const p of sonneries.periodes) {
        for (const sens of ['starts', 'ends']) if (actif !== champsPeriodes[p.cle][sens]) champsPeriodes[p.cle][sens].value = prefs[sens][p.cle] || '';
      }
      for (const [cle, c] of Object.entries(casesPeriodes)) c.checked = !prefs.off[cle];
      if (!enSaisie) dessinerVacances();
      if (actif !== zone) zone.value = prefs.zone;
      if (zone.value !== prefs.zone) zone.value = '';
      const jusque = sonneries.calendrierJusquA(prefs.zone);
      zoneInfo.textContent = jusque
        ? `Calendrier officiel du ministère, connu jusqu’au ${jusque.split('-').reverse().join('/')}.`
        : 'Sans zone, seuls les week-ends et les jours fériés sont pris en compte.';
    };

    return { element: volet, rafraichir, afficherTemps, montrer, ongletCourant: () => courant };
  };

  return { creer };
})();
