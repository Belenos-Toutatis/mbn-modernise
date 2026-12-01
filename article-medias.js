// MBN modernisé — édition d'un article : poids des médias.
//
// Ajoute à la colonne de droite un volet « Poids des médias ». Sur un clic,
// il passe en revue les images, vidéos et sons du corps de l'article, son
// illustration et ses pièces jointes, et signale ceux qu'il vaut mieux réduire
// avant de publier (fichier trop lourd, image bien plus large que nécessaire).
//
// Une vidéo n'est montrée dans l'éditeur que par une image d'aperçu, une
// galerie par une icône : leurs fichiers sont cherchés dans l'article tel
// qu'il est enregistré, relu pour cela.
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

  // Nom du fichier tel que MBN l'annonce en le servant, s'il le donne.
  const nomAnnonce = (entete) => {
    const etendu = /filename\*\s*=\s*[\w-]*''([^;]+)/i.exec(entete || '');
    const simple = /filename\s*=\s*"?([^";]+)"?/i.exec(entete || '');
    let nom = etendu ? etendu[1] : simple ? simple[1] : '';
    try { nom = decodeURIComponent(nom); } catch { /* nom tel quel */ }
    nom = nom.trim();
    return nom.length > 38 ? nom.slice(0, 24) + '…' + nom.slice(-12) : nom;
  };

  // ---- Mesure d'un fichier ----
  // Demande à MBN l'en-tête du fichier ; si le serveur ne donne pas la taille
  // ainsi, demande son premier octet seulement, dont la réponse porte le total.
  const interroger = async (url) => {
    const lire = (r, total) => ({
      poids: total,
      type: (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase(),
      nom: nomAnnonce(r.headers.get('content-disposition')),
    });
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
        // Une adresse commence comme telle, ou porte une extension ou des
        // paramètres : « video/mp4 » ou « 16/9 » n'en sont pas.
        if (morceau.length < 5 || !/^(https?:|\/|\.\.?\/)|\.[a-z0-9]{2,5}(\?|#|$)|\?/i.test(morceau)) continue;
        const u = adresse(morceau);
        if (u && /^https?:$/.test(u.protocol)) trouvees.set(u.href, u);
      }
    };
    for (const noeud of [el, ...el.querySelectorAll('*')]) {
      for (const attribut of noeud.attributes) {
        if (/^(class|style|id|alt|title|role|type|width|height|contenteditable|draggable|tabindex)$|^aria-/.test(attribut.name)) continue;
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
      // Une galerie n'est dans l'éditeur qu'une icône portant son numéro
      // (« [kgp]123[/kgp] ») ; un formulaire aussi, et n'a rien à mesurer.
      if (el.matches('img.k_gp')) {
        const numero = /\[kgp\]\s*(\d+)\s*\[\/kgp\]/i.exec(el.getAttribute('data-tag') || '');
        medias.push({ genre: 'galerie', el, adresses: [], numero: numero ? numero[1] : '' });
        continue;
      }
      if (el.matches('img[class*="k_form" i]')) continue;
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

  // ---- Vidéos : version enregistrée de l'article ----
  // Dans l'éditeur, MBN montre une vidéo par une simple image d'aperçu
  // (« lectureImageToolbox »), sans l'adresse du fichier. Celle-ci n'apparaît
  // que dans le code de l'article affiché (« <source> » du lecteur, que MBN
  // retire ensuite de la page) : on relit donc cet article pour y trouver ses
  // lecteurs. Il reflète le dernier enregistrement, pas les modifications en cours.
  const LECTEURS = 'video, audio, iframe, embed, object, .k_video, .k_audio, [class*="video" i], [class*="player" i]';
  // ---- Détails techniques ----
  // Quand une vidéo reste introuvable, le volet décrit ce qu'il a vu, sous la
  // même forme anonyme que la capture : nom des balises, des classes et des
  // attributs, hébergement et extension des adresses, jamais leur valeur.
  let journal = [];
  const formeDe = (valeur) => {
    const v = String(valeur).trim();
    if (/^data:/i.test(v)) return 'data:';
    if (/^blob:/i.test(v)) return 'blob:';
    if (/[/.]/.test(v) && !/\s/.test(v)) {
      try {
        const u = new URL(v, location.href);
        const ext = /\.([a-z0-9]{2,5})$/i.exec(u.pathname);
        const service = /\/([A-Za-z_]{2,40})\.do$/.exec(u.pathname);
        let forme = (u.origin === location.origin ? 'même-site' : u.hostname.endsWith(SUFFIXE_MBN) ? 'autre-mbn' : 'externe') +
          `/${u.pathname.split('/').filter(Boolean).length}` + (ext ? '.' + ext[1].toLowerCase() : '') + (service ? `(${service[1]})` : '');
        const parametres = [...u.searchParams].slice(0, 8).map(([cle, val]) =>
          `${cle.replace(/\d{3,}/g, '#').slice(0, 24)}=${/^\d+$/.test(val) ? '#' : `txt:${val.length}`}`);
        if (parametres.length) forme += '?' + parametres.join('&');
        return forme;
      } catch { /* pas une adresse */ }
    }
    return `txt:${v.length}`;
  };
  const decrire = (el) => {
    const classes = (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 6)
      .map((c) => '.' + c.replace(/\d{3,}/g, '#').slice(0, 40)).join('');
    const attributs = [...el.attributes].filter((a) => !/^(class|style|id|alt|title)$/.test(a.name)).slice(0, 12)
      .map((a) => `${a.name.replace(/\d{3,}/g, '#').slice(0, 30)}=${formeDe(a.value)}`).join(' ');
    const enfants = [...el.children].slice(0, 6).map((e) => e.tagName.toLowerCase()).join(',');
    return el.tagName.toLowerCase() + classes + (attributs ? ` [${attributs}]` : '') + (enfants ? ` > ${enfants}` : '');
  };
  const A_DECRIRE = 'video, audio, source, iframe, embed, object, img.k_media, [class*="media" i], [class*="video" i], [class*="plyr" i]';

  const RIEN = { lecteurs: [], galeries: [] };
  const mediasEnregistres = async () => {
    // L'adresse de l'article affiché n'a rien de commun avec celle de la page
    // d'édition (« …/sg.do?…&ID_FICHE=… ») : on la prend au lien de retour vers
    // l'article, en tête du formulaire. Un nouvel article n'en a pas encore.
    const retour = [...formulaire.querySelectorAll('a[href]')].find((a) => a.querySelector('.icon--prev'));
    const vue = retour ? adresse(retour.getAttribute('href')) : null;
    if (!vue || vue.origin !== location.origin || /(\.do|\/)$/.test(vue.pathname)) {
      journal.push('article enregistré : ' + (retour ? 'le lien de retour ne mène pas à un article' : 'pas de lien de retour vers l’article') + ', non relu');
      return RIEN;
    }
    try {
      const reponse = await fetch(vue.origin + vue.pathname, { credentials: 'include' });
      const type = (reponse.headers.get('content-type') || '').split(';')[0];
      journal.push(`article enregistré : réponse ${reponse.status} ${type}${reponse.redirected ? ' (redirigée)' : ''}`);
      if (!reponse.ok || !/html/i.test(type)) return RIEN;
      const page = new DOMParser().parseFromString(await reponse.text(), 'text/html');
      const zone = page.querySelector('main') || page.body;
      const corps = page.querySelector('#corps') || zone;
      const vus = [...corps.querySelectorAll(A_DECRIRE)];
      journal.push(`corps de l’article : ${corps === zone ? 'bloc #corps absent' : 'bloc #corps trouvé'}, ${vus.length} élément(s) de média`);
      vus.slice(0, 15).forEach((el) => journal.push('  ' + decrire(el)));
      const scripts = [...zone.querySelectorAll('script:not([src])')].filter((s) => /plyr|video|mp4/i.test(s.textContent)).length;
      if (scripts) journal.push(`  ${scripts} script(s) de la page mentionnent un lecteur ou une vidéo`);
      // On cherche dans le corps de l'article : dans le code relu, il n'est pas
      // toujours rangé à l'intérieur de « main » comme dans la page affichée.
      const lecteurs = [...corps.querySelectorAll(LECTEURS)]
        .filter((el) => !el.parentElement.closest(LECTEURS))
        .map((el) => ({ genre: el.matches('audio, .k_audio') ? 'son' : 'video', el: null, adresses: adressesDe(el), enregistre: true }))
        .filter((media) => media.adresses.length);
      // Galeries : la liste des photos est donnée à MBN par un script de la
      // page, « initGalerieAlbum(numéro, "titre", [{nom, url}, …]) ».
      const galeries = [];
      for (const script of page.querySelectorAll('script:not([src])')) {
        for (const appel of script.textContent.matchAll(/initGalerieAlbum\(\s*(\d+)\s*,\s*"((?:[^"\\]|\\.)*)"\s*,\s*\[([\s\S]*?)\]/g)) {
          const photos = [];
          for (const objet of appel[3].matchAll(/\{([^{}]*)\}/g)) {
            const url = /url\s*:\s*"([^"]+)"/.exec(objet[1]);
            const nom = /nom\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(objet[1]);
            const u = url ? adresse(url[1]) : null;
            if (u) photos.push({ u, nom: nom ? nom[1] : '' });
          }
          // Le titre est écrit en HTML (« &mdash; ») et se termine par le nombre de photos.
          const titre = (new DOMParser().parseFromString(appel[2], 'text/html').body.textContent || '').split(/\s+[\u2014\u2013-]\s+\d+\s+photos?\s*$/i)[0].trim();
          galeries.push({ genre: 'galerie', el: null, adresses: [], numero: appel[1], titre, photos, enregistre: true });
          journal.push(`galerie de l’article : ${photos.length} photo(s)` + (photos[0] ? `, ${formeDe(photos[0].u.href)}` : ''));
        }
      }
      return { lecteurs, galeries };
    } catch (erreur) {
      journal.push('article enregistré : lecture impossible (' + String(erreur && erreur.name || 'erreur') + ')');
      return RIEN;
    }
  };
  // Autant de lecteurs que d'aperçus : chacun complète l'aperçu de même rang.
  // Sinon ils sont listés à part.
  const completer = async (medias) => {
    const apercus = medias.filter((m) => m.el && (m.genre === 'video' || m.genre === 'son'));
    const icones = medias.filter((m) => m.el && m.genre === 'galerie');
    if (!apercus.length && !icones.length) return;
    const { lecteurs, galeries } = await mediasEnregistres();
    if (lecteurs.length === apercus.length) {
      apercus.forEach((apercu, rang) => { apercu.secours = lecteurs[rang].adresses; });
    } else {
      apercus.forEach((apercu) => { apercu.doublon = lecteurs.length > 0; });
      medias.push(...lecteurs);
    }
    // Une galerie se retrouve par son numéro ; celles que l'éditeur n'a plus sont ignorées.
    for (const icone of icones) {
      const galerie = galeries.find((g) => g.numero === icone.numero) || (icones.length === 1 && galeries.length === 1 ? galeries[0] : null);
      if (galerie) { icone.photos = galerie.photos; icone.titre = galerie.titre; icone.enregistre = true; }
    }
  };

  // ---- Examen d'un média ----
  const NOMS = { image: 'Image', video: 'Vidéo', son: 'Son', galerie: 'Galerie', illustration: 'Illustration', piece: 'Pièce jointe' };
  // Pèse chaque photo d'une galerie, quelques-unes à la fois.
  const peserGalerie = async (media, seuils, remarques) => {
    if (!media.photos) { media.introuvable = true; return; }
    const limite = seuils.image * 1024;
    let suivant = 0;
    let total = 0;
    let mesurees = 0;
    const lourdes = [];
    const ouvrier = async () => {
      while (suivant < media.photos.length) {
        const photo = media.photos[suivant];
        suivant += 1;
        const mesure = chezMbn(photo.u) ? await mesurer(photo.u, false) : null;
        if (!mesure) continue;
        mesurees += 1;
        total += mesure.poids;
        if (mesure.poids > limite) lourdes.push({ nom: mesure.nom || photo.nom, poids: mesure.poids });
      }
    };
    await Promise.all(Array.from({ length: 4 }, ouvrier));
    journal.push(`galerie : ${mesurees} photo(s) mesurée(s) sur ${media.photos.length}, ${ecrirePoids(total)}`);
    media.nom = media.titre || '';
    media.taille = `${media.photos.length} photo${media.photos.length > 1 ? 's' : ''}`;
    if (mesurees < media.photos.length) media.taille += `, dont ${media.photos.length - mesurees} non mesurée${media.photos.length - mesurees > 1 ? 's' : ''}`;
    if (mesurees) media.poids = total;
    if (lourdes.length) {
      lourdes.sort((a, b) => b.poids - a.poids);
      remarques.push(`${lourdes.length} photo${lourdes.length > 1 ? 's' : ''} au-dessus de ${ecrirePoids(limite)}`);
      for (const photo of lourdes.slice(0, 5)) remarques.push(`${photo.nom || 'photo'} : ${ecrirePoids(photo.poids)}`);
      if (lourdes.length > 5) remarques.push(`… et ${lourdes.length - 5} autre${lourdes.length > 6 ? 's' : ''}`);
    }
  };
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
      const connues = new Set(media.adresses.map((u) => u.href));
      for (const u of [...media.adresses, ...(media.secours || []).filter((s) => !connues.has(s.href))]) {
        if (!chezMbn(u)) { media.ailleurs = true; journal.push(`sonde : ${formeDe(u.href)} → hors de MBN, non interrogé`); continue; }
        const mesure = await mesurer(u, false);
        journal.push(`sonde : ${formeDe(u.href)} → ${mesure ? `${mesure.type || 'type inconnu'}, ${ecrirePoids(mesure.poids)}` : 'pas de taille communiquée'}`);
        if (!mesure) continue;
        const estMedia = /^(video|audio)\//.test(mesure.type) || EXT_VIDEO.test(u.pathname) || EXT_SON.test(u.pathname);
        if (estMedia && (!fichier || mesure.poids > fichier.poids)) fichier = { u, ...mesure };
        else if (!estMedia && !/^image\//.test(mesure.type) && !EXT_IMAGE.test(u.pathname) && !/^text\//.test(mesure.type)) autre = autre || { u, ...mesure };
      }
      const retenu = fichier || autre;
      if (retenu) {
        media.poids = retenu.poids;
        // Une page de service (« ….do ») n'est pas un nom de fichier.
        media.nom = retenu.nom || (/\.do$/i.test(retenu.u.pathname) ? '' : nomDe(retenu.u));
        media.ailleurs = false;
        media.enregistre = media.enregistre || !connues.has(retenu.u.href);
      } else if (!media.ailleurs) {
        media.introuvable = true;
      }
    }
    if (media.genre === 'galerie') await peserGalerie(media, seuils, remarques);
    else if (media.poids != null) {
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
  const details = creer('details', 'mbn-medias-details');
  details.hidden = true;
  const texteDetails = creer('pre');
  details.append(creer('summary', '', 'Détails techniques (sans nom ni adresse)'),
    creer('p', '', 'Si une vidéo reste non mesurée, copiez ces lignes et transmettez-les : elles ne contiennent que la forme des adresses.'),
    texteDetails);
  volet.append(bouton, bilan, liste, details, reglage);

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
      else if (media.introuvable && media.genre === 'galerie') details.push('photos introuvables dans l’article enregistré');
      else if (media.introuvable) details.push(media.doublon ? 'aperçu ; fichier listé à part' : 'fichier introuvable, même dans l’article enregistré');
      else if (media.poids == null) details.push('poids non communiqué par MBN');
      if (media.enregistre && media.poids != null) details.push('d’après l’article enregistré');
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
      journal = [];
      const medias = inventaire();
      for (const media of medias.filter((m) => m.el && m.genre !== 'illustration' && m.genre !== 'piece')) journal.push('éditeur : ' + decrire(media.el));
      await completer(medias);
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
      // Un lecteur de l'article enregistré dont rien n'a pu être mesuré n'apprend rien.
      afficher(medias.filter((m) => m.el || m.poids != null || m.ailleurs));
      texteDetails.textContent = journal.join('\n');
      details.hidden = !medias.some((m) => (m.genre === 'video' || m.genre === 'son' || m.genre === 'galerie') && m.poids == null);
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
