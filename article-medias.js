// MBN modernisé — édition d'un article : poids des médias.
//
// Ajoute à la colonne de droite un volet « Poids des médias ». Sur un clic,
// il passe en revue les images, vidéos et sons du corps de l'article, son
// illustration et ses pièces jointes, et signale ceux qu'il vaut mieux réduire
// avant de publier (fichier trop lourd, image bien plus large que nécessaire).
//
// Rien n'est modifié dans l'article. Le poids d'une image déjà affichée est lu
// dans les mesures du navigateur ; sinon l'extension demande à MBN l'en-tête
// du fichier (jamais son contenu), uniquement sur ce clic et uniquement pour
// un fichier hébergé par MBN. Un média hébergé ailleurs n'est pas interrogé.

(() => {
  if (window !== window.top) return;
  const formulaire = document.getElementById('form_saisie_article');
  if (!formulaire) return;
  formulaire.classList.add('mbn-edition-article');

  const SEUILS = { image: 500, video: 50 }; // Ko pour une image, Mo pour une vidéo, un son ou une pièce jointe
  const LARGEUR = 1920;                     // px : au-delà, une image gagne à être réduite
  const SUFFIXE_MBN = '.monbureaunumerique.fr';
  const EXT_IMAGE = /\.(jpe?g|png|gif|webp|avif|bmp|svg)$/i;
  const EXT_VIDEO = /\.(mp4|m4v|webm|mov|avi|mkv|ogv|wmv|flv)$/i;
  const EXT_SON = /\.(mp3|m4a|ogg|oga|wav|flac|aac)$/i;

  const creer = (balise, classe, contenu) => {
    const el = document.createElement(balise);
    if (classe) el.className = classe;
    if (contenu) el.textContent = contenu;
    if (balise === 'button') el.type = 'button';
    return el;
  };
  const texte = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const ecrirePoids = (octets) => {
    if (octets >= 1048576) return (octets / 1048576).toFixed(octets >= 10485760 ? 0 : 1).replace('.', ',') + ' Mo';
    if (octets >= 1024) return Math.round(octets / 1024) + ' Ko';
    return octets + ' o';
  };
  // « 1,2 Mo », « 350 Ko » : poids que MBN affiche déjà à côté d'un fichier.
  const lirePoids = (t) => {
    const m = /([\d\s.,]+)\s*(octets?|[kmg]?o|[kmg]b)\b/i.exec(t || '');
    if (!m) return null;
    const n = Number(m[1].replace(/\s/g, '').replace(',', '.'));
    const unite = m[2][0].toLowerCase();
    if (!Number.isFinite(n)) return null;
    return Math.round(n * ({ k: 1024, m: 1048576, g: 1073741824 }[unite] || 1));
  };
  const adresse = (valeur) => {
    if (!valeur || /^(data|blob|javascript|mailto|about):/i.test(valeur.trim())) return null;
    try { return new URL(valeur.trim(), location.href); } catch { return null; }
  };
  const chezMbn = (u) => u.origin === location.origin || u.hostname.endsWith(SUFFIXE_MBN);
  const nomDe = (u) => {
    let n = u.pathname.split('/').filter(Boolean).pop() || '';
    try { n = decodeURIComponent(n); } catch { /* nom tel quel */ }
    return n.length > 38 ? n.slice(0, 24) + '…' + n.slice(-12) : n;
  };

  // ---- Mesure d'un fichier ----
  // Demande à MBN l'en-tête du fichier ; si le serveur ne donne pas la taille
  // ainsi, demande son premier octet seulement, dont la réponse porte le total.
  const interroger = async (url) => {
    const lire = (r, total) => ({ poids: total, type: (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase() });
    try {
      const tete = await fetch(url, { method: 'HEAD', credentials: 'include' });
      const longueur = Number(tete.headers.get('content-length'));
      if (tete.ok && longueur > 0) return lire(tete, longueur);
    } catch { /* on tente l'autre méthode */ }
    const arret = new AbortController();
    try {
      const r = await fetch(url, { headers: { Range: 'bytes=0-0' }, credentials: 'include', signal: arret.signal });
      const plage = /\/(\d+)\s*$/.exec(r.headers.get('content-range') || '');
      const longueur = r.status === 206 && plage ? Number(plage[1]) : r.status === 200 ? Number(r.headers.get('content-length')) : 0;
      const resultat = r.ok && longueur > 0 ? lire(r, longueur) : null;
      arret.abort(); // le contenu n'est jamais lu
      return resultat;
    } catch { return null; }
  };
  const mesures = new Map();
  const mesurer = (u, dejaCharge) => {
    const cle = u.href;
    if (!mesures.has(cle)) {
      mesures.set(cle, (async () => {
        if (dejaCharge) {
          const entree = performance.getEntriesByName(cle).find((e) => e.encodedBodySize > 0);
          if (entree) return { poids: entree.encodedBodySize, type: '' };
        }
        if (!chezMbn(u)) return null;
        if (u.origin === location.origin) return interroger(cle);
        // Autre sous-domaine de MBN : la page n'y a pas accès, l'arrière-plan si.
        try { return await chrome.runtime.sendMessage({ mbn: 'poids-media', url: cle }); } catch { return null; }
      })());
    }
    return mesures.get(cle);
  };

  // ---- Inventaire ----
  // Toutes les adresses portées par un élément : « src », mais aussi les
  // attributs où MBN range l'adresse réelle d'une vidéo montrée par une vignette.
  const adressesDe = (el) => {
    const trouvees = new Map();
    const ajouter = (valeur) => {
      for (const morceau of String(valeur).split(/[\s,]+/)) {
        if (!/[/.]/.test(morceau) || morceau.length < 5) continue;
        const u = adresse(morceau);
        if (u && /^https?:$/.test(u.protocol)) trouvees.set(u.href, u);
      }
    };
    for (const noeud of [el, ...el.querySelectorAll('source, track, param, a[href]')]) {
      for (const attribut of noeud.attributes) {
        if (/^(class|style|id|alt|title|role|width|height|contenteditable|draggable|tabindex)$|^aria-/.test(attribut.name)) continue;
        ajouter(attribut.value);
      }
    }
    return [...trouvees.values()];
  };
  const genreDe = (el) => {
    if (el.matches('video, .k_video, [class*="video" i]')) return 'video';
    if (el.matches('audio, .k_audio, [class*="audio" i]')) return 'son';
    if (el.tagName === 'IMG') return 'image';
    return 'video'; // cadre ou objet intégré
  };
  const SELECTEUR = 'img, video, audio, iframe, embed, object';
  const inventaire = () => {
    const medias = [];
    const vues = new Set();
    const editeur = formulaire.querySelector('.ck-content, .cke_wysiwyg_div');
    const dansPage = editeur ? [...editeur.querySelectorAll(SELECTEUR)].filter((el) => !el.closest('.ck-widget__type-around, .ck-widget__selection-handle')) : [];
    for (const el of dansPage) {
      if (el.closest('video, audio, object') && !el.matches('video, audio, object')) continue;
      const adresses = adressesDe(el);
      adresses.forEach((u) => vues.add(u.href));
      medias.push({ genre: genreDe(el), el, adresses });
    }
    // Le code de l'article tel que MBN l'a fourni : il garde parfois des
    // adresses que l'éditeur ne reprend pas à l'écran. Un média de même rang
    // et de même genre complète celui de la page ; les autres sont ajoutés.
    const source = document.getElementById('CORPS');
    if (source && source.value) {
      const code = new DOMParser().parseFromString(source.value, 'text/html');
      const rangs = {};
      for (const el of code.body.querySelectorAll(SELECTEUR)) {
        if (el.closest('video, audio, object') && !el.matches('video, audio, object')) continue;
        const genre = genreDe(el);
        rangs[genre] = (rangs[genre] || 0) + 1;
        const adresses = adressesDe(el).filter((u) => !vues.has(u.href));
        if (!adresses.length) continue;
        const pareil = medias.filter((m) => m.genre === genre && m.el)[rangs[genre] - 1];
        if (pareil && code.body.querySelectorAll(SELECTEUR).length === dansPage.length) pareil.adresses.push(...adresses);
        else medias.push({ genre, el: null, adresses });
        adresses.forEach((u) => vues.add(u.href));
      }
    }
    // Illustration et pièces jointes : MBN affiche déjà leur poids.
    for (const ligne of formulaire.querySelectorAll('.js-media-upload__selection-item')) {
      if (!ligne.getClientRects().length) continue;
      const poids = lirePoids(texte(ligne.querySelector('.js-file-size')));
      // L'illustration est dans le même bloc que le titre de l'article.
      const bloc = ligne.closest('.panel');
      const illustration = !!bloc && !!bloc.querySelector('#TITRE, #RESUME');
      medias.push({
        genre: illustration ? 'illustration' : 'piece', el: ligne, adresses: [], poids,
        nom: texte(ligne.querySelector('.label-like')),
      });
    }
    return medias;
  };

  // ---- Examen d'un média ----
  const NOMS = { image: 'Image', video: 'Vidéo', son: 'Son', illustration: 'Illustration', piece: 'Pièce jointe' };
  const examiner = async (media, seuils) => {
    const remarques = [];
    if (media.genre === 'image') {
      const u = media.el && adresse(media.el.currentSrc || media.el.src) || media.adresses[0];
      if (u) {
        media.nom = nomDe(u);
        const mesure = await mesurer(u, true);
        if (mesure) media.poids = mesure.poids;
        else media.ailleurs = !chezMbn(u);
      }
      if (media.el && media.el.naturalWidth) {
        media.taille = `${media.el.naturalWidth} × ${media.el.naturalHeight} px`;
        if (media.el.naturalWidth > LARGEUR && !/\.svg$/i.test(u ? u.pathname : '')) {
          remarques.push(`${media.el.naturalWidth} px de large : ${LARGEUR} px suffisent`);
        }
      }
    } else if (media.genre === 'video' || media.genre === 'son') {
      // Parmi les adresses de l'élément, le fichier est celui que MBN annonce
      // comme vidéo ou son ; à défaut, celui dont le nom le dit.
      let fichier = null;
      let autre = null;
      for (const u of media.adresses) {
        if (!chezMbn(u)) { media.ailleurs = true; continue; }
        const mesure = await mesurer(u, false);
        if (!mesure) continue;
        const estMedia = /^(video|audio)\//.test(mesure.type) || EXT_VIDEO.test(u.pathname) || EXT_SON.test(u.pathname);
        if (estMedia && (!fichier || mesure.poids > fichier.poids)) fichier = { u, ...mesure };
        else if (!estMedia && !/^image\//.test(mesure.type) && !EXT_IMAGE.test(u.pathname) && !/^text\//.test(mesure.type)) autre = autre || { u, ...mesure };
      }
      const retenu = fichier || autre;
      if (retenu) {
        media.poids = retenu.poids;
        media.nom = nomDe(retenu.u);
        media.ailleurs = false;
      } else if (!media.ailleurs) {
        media.introuvable = true;
      }
    }
    if (media.poids != null) {
      const limite = media.genre === 'image' || media.genre === 'illustration' ? seuils.image * 1024 : seuils.video * 1048576;
      if (media.poids > limite) remarques.unshift(`${ecrirePoids(media.poids)} : plus que le seuil de ${ecrirePoids(limite)}`);
    }
    media.remarques = remarques;
    media.etat = remarques.length ? 'lourd' : media.poids != null ? 'bon' : 'inconnu';
    return media;
  };

  // ---- Volet ----
  const volet = creer('div', 'panel panel--outlined mbn-medias');
  volet.append(creer('h2', 'panel__title--sm', 'Poids des médias'));
  const bouton = creer('button', 'btn btn--secondary mbn-medias-analyser', 'Analyser les médias');
  bouton.title = 'Mesure les images, vidéos, sons et pièces jointes de l’article. Rien n’est modifié.';
  const bilan = creer('p', 'mbn-medias-bilan');
  bilan.setAttribute('role', 'status');
  const liste = creer('ul', 'mbn-medias-liste');
  const reglage = creer('p', 'mbn-medias-seuils');
  const champSeuil = (cle, unite, aide) => {
    const champ = creer('input');
    champ.type = 'number';
    champ.min = '1';
    champ.step = '1';
    champ.value = String(SEUILS[cle]);
    champ.setAttribute('aria-label', aide);
    champ.title = aide;
    champ.dataset.mbnSeuil = cle;
    const etiquette = creer('label');
    etiquette.append(cle === 'image' ? 'image ' : 'vidéo, son, pièce jointe ', champ, ' ' + unite);
    return etiquette;
  };
  reglage.append('Seuils : ', champSeuil('image', 'Ko', 'Poids maximal conseillé pour une image, en Ko'),
    ' · ', champSeuil('video', 'Mo', 'Poids maximal conseillé pour une vidéo, un son ou une pièce jointe, en Mo'));
  volet.append(bouton, bilan, liste, reglage);

  const lireSeuils = () => {
    const seuils = { ...SEUILS };
    for (const champ of reglage.querySelectorAll('input')) {
      const n = Number(champ.value);
      if (Number.isFinite(n) && n > 0) seuils[champ.dataset.mbnSeuil] = n;
    }
    return seuils;
  };
  chrome.storage.local.get({ articleSeuils: SEUILS }).then(({ articleSeuils }) => {
    for (const champ of reglage.querySelectorAll('input')) {
      const n = Number(articleSeuils && articleSeuils[champ.dataset.mbnSeuil]);
      if (Number.isFinite(n) && n > 0) champ.value = String(n);
    }
  });
  reglage.addEventListener('change', () => chrome.storage.local.set({ articleSeuils: lireSeuils() }));
  // Ces champs ne font pas partie de l'article : MBN ne doit pas y voir une modification.
  for (const type of ['input', 'change', 'keydown', 'keyup']) reglage.addEventListener(type, (e) => e.stopPropagation());

  const montrer = (el) => {
    if (!el || !el.isConnected) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.add('mbn-media-montre');
    setTimeout(() => el.classList.remove('mbn-media-montre'), 2200);
  };
  const ETATS = { lourd: 'À réduire', bon: 'Correct', inconnu: 'Non mesuré' };
  const afficher = (medias) => {
    const ordre = { lourd: 0, inconnu: 1, bon: 2 };
    medias.sort((a, b) => ordre[a.etat] - ordre[b.etat] || (b.poids || 0) - (a.poids || 0));
    const compteurs = {};
    liste.replaceChildren(...medias.map((media) => {
      compteurs[media.genre] = (compteurs[media.genre] || 0) + 1;
      const ligne = creer('li', 'mbn-media mbn-media-' + media.etat);
      const titre = creer(media.el ? 'button' : 'span', 'mbn-media-titre');
      titre.append(creer('span', 'mbn-media-etat', ETATS[media.etat]),
        creer('span', 'mbn-media-nom', media.nom || NOMS[media.genre]));
      if (media.el) {
        titre.title = 'Montrer dans la page';
        titre.addEventListener('click', () => montrer(media.el));
      }
      const details = [NOMS[media.genre]];
      if (media.poids != null) details.push(ecrirePoids(media.poids));
      if (media.taille) details.push(media.taille);
      if (media.ailleurs) details.push('hébergé hors de MBN, non mesuré');
      else if (media.introuvable) details.push('fichier introuvable dans la page');
      else if (media.poids == null) details.push('poids non communiqué par MBN');
      ligne.append(titre, creer('span', 'mbn-media-details', details.join(' · ')));
      for (const remarque of media.remarques) ligne.append(creer('span', 'mbn-media-remarque', remarque));
      return ligne;
    }));
    const total = medias.reduce((somme, m) => somme + (m.poids || 0), 0);
    const lourds = medias.filter((m) => m.etat === 'lourd').length;
    const inconnus = medias.filter((m) => m.etat === 'inconnu').length;
    if (!medias.length) { bilan.textContent = 'Aucun média dans cet article.'; bilan.className = 'mbn-medias-bilan'; return; }
    const morceaux = [`${medias.length} média${medias.length > 1 ? 's' : ''}, ${ecrirePoids(total)} mesurés`];
    morceaux.push(lourds ? `${lourds} à réduire` : 'rien à réduire');
    if (inconnus) morceaux.push(`${inconnus} non mesuré${inconnus > 1 ? 's' : ''}`);
    bilan.textContent = morceaux.join(' · ') + '.';
    bilan.className = 'mbn-medias-bilan ' + (lourds ? 'mbn-medias-alerte' : inconnus ? '' : 'mbn-medias-bien');
  };

  bouton.addEventListener('click', async () => {
    bouton.disabled = true;
    bilan.className = 'mbn-medias-bilan';
    bilan.textContent = 'Analyse en cours…';
    try {
      const seuils = lireSeuils();
      const medias = inventaire();
      // Quelques fichiers à la fois, pour ne pas assaillir MBN.
      let suivant = 0;
      const ouvrier = async () => {
        while (suivant < medias.length) {
          const media = medias[suivant];
          suivant += 1;
          await examiner(media, seuils).catch(() => { media.remarques = []; media.etat = 'inconnu'; });
        }
      };
      await Promise.all(Array.from({ length: 4 }, ouvrier));
      afficher(medias);
    } catch {
      bilan.textContent = 'L’analyse a échoué.';
      bilan.className = 'mbn-medias-bilan mbn-medias-alerte';
    }
    bouton.textContent = 'Analyser de nouveau';
    bouton.disabled = false;
  });

  const colonne = formulaire.querySelector('.row > .col--md-3, .row > [class*="col--md-3"]');
  if (colonne) colonne.prepend(volet);
  else (formulaire.querySelector('.container') || formulaire).append(volet);
})();
