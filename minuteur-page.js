// MBN modernisé — minuteur de classe : grande page.
//
// Ouverte en plein écran ou dans une fenêtre à part depuis la pastille de MBN
// (ou la fenêtre de l'extension). Elle n'affiche que le minuteur : on peut la
// projeter sans montrer MBN. « Au premier plan » la détache dans une petite
// fenêtre qui reste au-dessus des autres (Document Picture-in-Picture), quand
// le navigateur le permet.

(() => {
  const M = globalThis.mbnMinuteur;
  const $ = (id) => document.getElementById(id);
  const scene = $('scene');
  const temps = $('temps');
  const legende = $('legende');
  const barre = $('barre');
  const alarme = $('alarme');
  const arret = $('arret');
  const tiroir = $('tiroir');
  const envoyer = (message) => chrome.runtime.sendMessage(message).catch(() => null);

  const volet = globalThis.mbnMinuteurVolet.creer({ avecOuverture: false });
  tiroir.append(volet.element);

  let etat = { minuterie: null, alarme: null };
  let reglages = null;
  let dernierAppel = 0;

  const afficher = () => {
    const m = etat.minuterie;
    const maintenant = Date.now();
    const texte = m ? M.texteMinuterie(m, maintenant) : '00:00';
    if (temps.textContent !== texte) temps.textContent = texte;
    scene.dataset.longueur = texte.length > 5 ? 'long' : 'court';
    scene.dataset.urgence = M.urgence(m, maintenant);
    const part = m && m.type === 'rebours' && m.duree ? Math.max(0, Math.min(1, M.valeur(m, maintenant) / m.duree)) : 0;
    barre.style.width = `${(part * 100).toFixed(2)}%`;
    document.title = m ? `${texte} — Minuteur` : 'Minuteur';
    if (!tiroir.hidden) volet.afficherTemps();
    const echue = (m && m.type === 'rebours' && m.etat === 'marche' && maintenant >= m.fin)
      || (etat.alarme && etat.alarme.etat === 'prete' && maintenant >= etat.alarme.quand);
    if (echue && maintenant - dernierAppel > 1000) { dernierAppel = maintenant; envoyer({ mbn: 'minuteur-verifier' }); }
  };
  const rafraichir = () => {
    const m = etat.minuterie;
    const sonne = M.sonne(etat);
    scene.dataset.etat = sonne ? 'sonne' : m ? m.etat : 'vide';
    scene.dataset.type = m ? m.type : '';
    legende.textContent = !m ? 'Choisissez une durée avec « Régler »'
      : m.etat === 'fini' ? 'Temps écoulé'
        : m.type === 'chrono' ? `Chronomètre${m.etat === 'pause' ? ' — en pause' : ''}`
          : m.etat === 'pause' ? 'En pause' : '';
    alarme.textContent = etat.alarme
      ? `🔔 ${etat.alarme.etat === 'sonne' ? 'Il est' : 'Alarme à'} ${M.heure(etat.alarme.quand)}${etat.alarme.libelle ? ` — ${etat.alarme.libelle}` : ''}`
      : '';
    arret.hidden = !sonne;
    $('pause').textContent = m && m.etat === 'marche' ? 'Pause' : 'Reprendre';
    $('pause').hidden = !m || m.etat === 'fini';
    for (const id of ['moins', 'plus', 'remettre']) $(id).hidden = !m || m.type !== 'rebours' || m.etat === 'fini';
    volet.rafraichir(etat, reglages);
    afficher();
  };
  const charger = async () => {
    [etat, reglages] = await Promise.all([M.lire(), M.lireReglages()]);
    rafraichir();
  };
  chrome.storage.onChanged.addListener((changements, zone) => {
    if (zone === 'local' && (changements[M.CLE] || changements[M.CLE_REGLAGES])) charger();
  });

  // ---- Commandes ----
  const basculer = () => {
    const m = etat.minuterie;
    if (M.sonne(etat)) { envoyer({ mbn: 'minuteur-silence' }); M.acquitter(); return; }
    if (!m) { ouvrirTiroir(true); return; }
    if (m.etat === 'marche') M.pause(); else if (m.etat === 'pause') M.reprendre();
  };
  temps.addEventListener('click', basculer);
  $('pause').addEventListener('click', basculer);
  arret.addEventListener('click', basculer);
  $('moins').addEventListener('click', () => M.ajouter(-60000));
  $('plus').addEventListener('click', () => M.ajouter(60000));
  $('remettre').addEventListener('click', () => M.remettre());

  const ouvrirTiroir = (ouvert) => {
    tiroir.hidden = !ouvert;
    $('reglages').setAttribute('aria-expanded', String(ouvert));
    document.body.classList.toggle('mn-tiroir-ouvert', ouvert);
    if (!ouvert && globalThis.mbnRoue) globalThis.mbnRoue.fermer(true);
  };
  $('reglages').addEventListener('click', () => ouvrirTiroir(tiroir.hidden));

  // Plein écran : celui de la fenêtre (comme F11), pour une fenêtre à part comme pour un onglet.
  const pleinEcran = async (voulu) => {
    try {
      const fenetre = await chrome.windows.getCurrent();
      const plein = fenetre.state === 'fullscreen';
      const cible = voulu === undefined ? !plein : voulu;
      if (cible !== plein) await chrome.windows.update(fenetre.id, { state: cible ? 'fullscreen' : 'normal' });
    } catch {
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
    }
  };
  $('plein').addEventListener('click', () => pleinEcran());

  document.addEventListener('keydown', (e) => {
    if (!e.isTrusted || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target instanceof Element && e.target.closest('input, select, textarea, .mbn-roue')) return;
    if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); basculer(); }
    else if (e.key.toLowerCase() === 'f') { e.preventDefault(); pleinEcran(); }
    else if (e.key === 'Escape') {
      if (globalThis.mbnRoue && globalThis.mbnRoue.champOuvert()) return;
      if (!tiroir.hidden) ouvrirTiroir(false); else pleinEcran(false);
    }
  });

  // Les outils s'effacent quand la souris ne bouge plus (sauf à l'arrêt).
  let repos = 0;
  const reveiller = () => {
    scene.classList.remove('mn-au-repos');
    clearTimeout(repos);
    repos = setTimeout(() => { if (etat.minuterie && etat.minuterie.etat === 'marche' && tiroir.hidden) scene.classList.add('mn-au-repos'); }, 3500);
  };
  for (const type of ['mousemove', 'mousedown', 'keydown', 'touchstart']) addEventListener(type, reveiller, { passive: true });

  // ---- Petite fenêtre toujours au premier plan ----
  const dessus = $('dessus');
  const ailleurs = $('ailleurs');
  let petite = null;
  if ('documentPictureInPicture' in window) {
    dessus.hidden = false;
    const ramener = () => { if (petite) petite.close(); };
    dessus.addEventListener('click', async () => {
      if (petite) { ramener(); return; }
      try {
        petite = await window.documentPictureInPicture.requestWindow({ width: 380, height: 230 });
      } catch { petite = null; return; }
      ouvrirTiroir(false);
      for (const feuille of ['minuteur.css', 'minuteur-page.css']) {
        const lien = petite.document.createElement('link');
        lien.rel = 'stylesheet';
        lien.href = chrome.runtime.getURL(feuille);
        petite.document.head.append(lien);
      }
      petite.document.title = 'Minuteur';
      petite.document.body.classList.add('mn-petite');
      petite.document.body.append(scene);
      ailleurs.hidden = false;
      for (const type of ['mousemove', 'mousedown']) petite.addEventListener(type, reveiller, { passive: true });
      petite.addEventListener('pagehide', () => {
        petite = null;
        document.body.prepend(scene);
        ailleurs.hidden = true;
      });
    });
    $('ramener').addEventListener('click', ramener);
  }

  charger();
  reveiller();
  setInterval(afficher, 200);
})();
