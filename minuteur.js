// MBN modernisé — minuteur de classe : pastille dans le bandeau de MBN.
//
// Une pastille à côté de « Ma journée » montre le compte à rebours, le
// chronomètre ou l'heure de l'alarme en cours ; un clic ouvre le volet de
// commande (minuteur-volet.js), d'où l'on passe en plein écran ou dans une
// fenêtre à part. Quand la sonnerie retentit, un clic sur la pastille l'arrête.
// Rien ici ne lit ni ne modifie MBN.

(() => {
  if (window !== window.top) return;
  const M = globalThis.mbnMinuteur;
  const V = globalThis.mbnMinuteurVolet;
  const bandeau = document.querySelector('header.header .header__set2');
  if (!M || !V || !bandeau) return;

  const pastille = document.createElement('button');
  pastille.type = 'button';
  pastille.className = 'mbn-minuteur-pastille';
  pastille.setAttribute('aria-haspopup', 'dialog');
  pastille.setAttribute('aria-expanded', 'false');
  const icone = document.createElement('span');
  icone.className = 'mbn-minuteur-pastille__icone';
  icone.textContent = '⏱';
  icone.setAttribute('aria-hidden', 'true');
  const texte = document.createElement('span');
  texte.className = 'mbn-minuteur-pastille__texte';
  pastille.append(icone, texte);
  const repere = bandeau.querySelector('.header__day');
  if (repere) repere.before(pastille); else bandeau.append(pastille);

  const panneau = document.createElement('div');
  panneau.className = 'mbn-minuteur-panneau';
  panneau.setAttribute('role', 'dialog');
  panneau.setAttribute('aria-label', 'Minuteur de classe');
  panneau.hidden = true;
  const volet = V.creer({ avecOuverture: true });
  panneau.append(volet.element);
  document.body.append(panneau);

  const placer = () => {
    const r = pastille.getBoundingClientRect();
    panneau.style.top = `${Math.round(r.bottom + 6)}px`;
    panneau.style.right = `${Math.max(8, Math.round(innerWidth - r.right))}px`;
  };
  const ouvert = () => !panneau.hidden;
  const fermer = () => {
    if (!ouvert()) return;
    if (globalThis.mbnRoue) globalThis.mbnRoue.fermer(true);
    panneau.hidden = true;
    pastille.setAttribute('aria-expanded', 'false');
  };
  const ouvrir = () => { placer(); panneau.hidden = false; pastille.setAttribute('aria-expanded', 'true'); };

  let etat = { minuterie: null, alarme: null };
  let reglages = null;
  const envoyer = (message) => chrome.runtime.sendMessage(message).catch(() => null);

  pastille.addEventListener('click', () => {
    // Pendant la sonnerie, le premier clic l'arrête.
    if (M.sonne(etat)) { envoyer({ mbn: 'minuteur-silence' }); M.acquitter(); return; }
    if (ouvert()) fermer(); else ouvrir();
  });
  document.addEventListener('click', (e) => {
    if (!ouvert() || !(e.target instanceof Element)) return;
    if (e.target.closest('.mbn-minuteur-panneau, .mbn-minuteur-pastille, .mbn-roue')) return;
    fermer();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !ouvert() || !e.isTrusted) return;
    if (globalThis.mbnRoue && globalThis.mbnRoue.champOuvert()) return; // Échap ferme d'abord les molettes
    e.preventDefault();
    e.stopPropagation();
    fermer();
    pastille.focus();
  }, true);
  addEventListener('resize', () => { if (ouvert()) placer(); });

  // ---- Affichage ----
  let dernierAppel = 0;
  const afficher = () => {
    const m = etat.minuterie;
    const maintenant = Date.now();
    const sonne = M.sonne(etat);
    texte.textContent = m ? M.texteMinuterie(m, maintenant) : etat.alarme ? `🔔 ${M.heure(etat.alarme.quand)}` : '';
    pastille.dataset.etat = sonne ? 'sonne' : m ? m.etat : etat.alarme ? 'alarme' : 'vide';
    pastille.dataset.urgence = M.urgence(m, maintenant);
    pastille.title = sonne ? 'Temps écoulé — cliquer pour arrêter la sonnerie'
      : m ? `${m.type === 'chrono' ? 'Chronomètre' : 'Compte à rebours'}${m.etat === 'pause' ? ' en pause' : ''} — cliquer pour le régler`
        : 'Minuteur de classe : compte à rebours, chronomètre, alarme';
    if (ouvert()) volet.afficherTemps();
    // Échéance atteinte : on prévient l'arrière-plan, qui fait sonner (une fois par seconde au plus).
    const echue = (m && m.type === 'rebours' && m.etat === 'marche' && maintenant >= m.fin)
      || (etat.alarme && etat.alarme.etat === 'prete' && maintenant >= etat.alarme.quand);
    if (echue && maintenant - dernierAppel > 1000) { dernierAppel = maintenant; envoyer({ mbn: 'minuteur-verifier' }); }
  };
  const charger = async () => {
    [etat, reglages] = await Promise.all([M.lire(), M.lireReglages()]);
    volet.rafraichir(etat, reglages);
    afficher();
  };
  chrome.storage.onChanged.addListener((changements, zone) => {
    if (zone === 'local' && (changements[M.CLE] || changements[M.CLE_REGLAGES])) charger();
  });
  charger();
  setInterval(() => { if (!document.hidden) afficher(); }, 250);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) afficher(); });
})();
