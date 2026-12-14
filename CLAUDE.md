# MBN modernisé — consignes pour Claude

Extension Chrome (Manifest V3) qui corrige et modernise l'affichage de Mon Bureau
Numérique (`*.monbureaunumerique.fr`, socle Skolengo/Kosmos), pour un usage
enseignant. Le `README.md` décrit les écrans couverts et le rôle de chaque fichier.

Répondre en français.

## Règle absolue : ne jamais ouvrir MBN

MBN contient des données d'élèves protégées par le RGPD. Ne jamais naviguer sur
le site, ni dans Chrome ni dans un autre navigateur, même si une session y est
ouverte.

Le travail se fait à partir des **captures anonymisées** que produit le bouton
« Capturer cette page » de l'extension : structure, classes, positions et
couleurs, chaque texte remplacé par sa longueur. Les captures d'écran envoyées
par l'utilisateur servent de complément.

1. Reproduire la page en maquette locale à partir de la capture, hors du dépôt
   (dossier temporaire), servie par `python3 -m http.server --bind 127.0.0.1`.
2. Y charger les fichiers de l'extension et vérifier dans le navigateur intégré.
3. Dire clairement ce qui a été vérifié sur maquette et ce qui reste à confirmer
   sur MBN par l'utilisateur.

Ne jamais mettre dans un fichier suivi un nom d'élève, de professeur,
d'établissement ou de classe réelle, ni une capture.

## Git et publication

- Dépôt public `Belenos-Toutatis/mbn-modernise`, branche `main`.
- Ne valider et ne pousser **que sur demande explicite** de l'utilisateur.
- Les commits portent l'adresse anonyme `noreply` du compte GitHub, réglée dans
  la configuration Git locale : vérifier `git config user.email` avant de
  valider. Ni nom réel ni adresse personnelle dans le dépôt.
- Chaque version publiée incrémente `version` dans `manifest.json` : l'avis de
  mise à jour (`arriere-plan.js`) compare ce numéro à celui du dépôt.
- Tenir `README.md` à jour (tableau des écrans, réglages, organisation du code).
- Tenir ce fichier `CLAUDE.md` à jour lui aussi, dans la même modification que
  le code : nouvelle convention, nouveau réglage ou classe sur `<html>`, nouvel
  événement du pont, règle donnée par l'utilisateur. Retirer ce qui n'est plus
  vrai.

## Conventions du code

- JavaScript et CSS sans dépendance ni étape de construction ; identifiants,
  commentaires et textes en français.
- Un couple `ecran.js` / `ecran.css` par écran, déclaré dans `manifest.json`.
  Chaque script repère sa page, lui pose une classe `mbn-…`, et ne fait rien
  ailleurs.
- Les styles dépendent des classes posées sur `<html>` par `moderne.js`
  (`mbn-moderne`, `mbn-couleurs`, `mbn-compact`, `mbn-menu-survol`, `mbn-minuteur`…), pour que
  chaque réglage se désactive séparément depuis la fenêtre de l'extension.
- Couleurs de classe : toujours passer par `globalThis.mbnCouleurs`
  (`couleurs-classes.js`).
- L'extension n'enregistre rien dans MBN de sa propre initiative. Pour agir,
  piloter les commandes d'origine de MBN (valeur + événement `change`, clic sur
  ses propres boutons) à la suite d'un clic de l'utilisateur. Garder un moyen de
  retrouver les commandes d'origine si la version modernisée échoue.
- `pont.js` est le seul script exécuté dans le contexte de la page (monde
  `MAIN`) ; on lui parle par des `CustomEvent` (`mbn-regler-champ`,
  `mbn-sonder-champ`). Ne pas y ajouter autre chose que l'accès aux objets de la
  page.
- Choix d'une heure : toujours par les molettes de `roue-heure.js`
  (`globalThis.mbnRoue`), que l'utilisateur préfère à une liste ou à une grille
  d'heures (demande du 2026-11-17). Pour régler un champ d'heure d'une ancienne
  page depuis un autre script : `globalThis.mbnHeuresAnciennes.regler(champ, 'HH:MM')`. Les anciennes pages ne sont pas en
  « border-box » : tout composant ajouté doit l'imposer lui-même.
- Évaluation : l'énoncé et le corrigé ne peuvent pas être diffusés avant les
  résultats. `devoir-edition.js` les reporte à la date des résultats quand
  l'utilisateur la change ou joint un fichier (demande du 2026-11-22), jamais
  au chargement de la page : le formulaire porte l'enregistrement automatique
  de MBN (`js-autosaved`), un changement sans geste pourrait donc enregistrer.
- Connexion (demandes du 2026-11-28), seule exception à la règle du clic :
  - `connexion.js` valide seul le profil retenu sur l'écran de choix de MBN
    (réglage `connexionRapide`) ; « Annuler » rend l'onglet classique. Jamais
    après une déconnexion volontaire (`connexionDeconnexion`, effacé à la
    prochaine validation à la main) ni deux fois en une minute dans un onglet ;
  - connexion sans clic (réglage `connexionAuto`, désactivé par défaut) : la
    fenêtre `connexion-saisie.html` (cadre de l'extension, jamais de champ de
    mot de passe dans la page de MBN) enregistre profil, identifiant, mot de
    passe et date de naissance ; `coffre.js` (arrière-plan) les chiffre
    (AES-GCM 256) et est **seul** à les déchiffrer. Protection choisie par
    ordinateur (demande du 2026-11-28) : `phrase` (par défaut ; clé PBKDF2-
    SHA-256 600 000 tours, gardée seulement dans `chrome.storage.session`,
    jamais sur le disque ; déverrouillage une fois par ouverture de Chrome dans
    la fenêtre de l'extension) ou `appareil` (clé non exportable en IndexedDB,
    pour un ordinateur personnel au disque chiffré). L'extension ne peut pas
    détecter le chiffrement du disque : c'est à l'utilisateur de choisir. Il ne donne le mot de passe qu'à une page `/idp/` d'une
    académie de MBN (adresse vérifiée côté arrière-plan), un écran par onglet
    en deux minutes ; un deuxième essai ou une erreur affichée suspend tout
    (`connexionEchec`) jusqu'à un nouvel enregistrement. Jamais le mot de passe
    aux pages de l'extension, jamais dans un fichier, un journal ou une requête ;
  - `connexion-academie.js` reconnaît l'écran (identifiants, mot de passe seul,
    date de naissance par le mot « naissance ») et ne tape rien s'il ne le
    reconnaît pas. Sans connexion sans clic, il met seulement en avant « Se
    connecter » quand les champs sont `:autofill` ;
  - dire à l'utilisateur la limite du chiffrement (clé dans le même profil
    Chrome), sans le présenter comme équivalent au gestionnaire de mots de
    passe de Chrome. Ne pas nommer dans le dépôt l'académie de l'utilisateur.
- Raccourcis clavier : n'accepter que les frappes réelles (`isTrusted`), et rien
  quand une fenêtre modale est ouverte.
- `rafraichissement.js` ne doit jamais recharger une page pendant une saisie :
  ajouter à `bloque()` tout nouveau formulaire.
- Aucune requête vers l'extérieur, hormis la lecture du `manifest.json` publié
  et, sur un clic de l'utilisateur dans `mise-a-jour.html`, le téléchargement
  de l'archive ZIP du dépôt (mise à jour en un clic, demandée le 2026-11-18).
- Poids des médias d'un article (`article-medias.js`, demande du 2026-12-01) :
  seulement sur le clic « Analyser les médias », lecture de l'en-tête (`HEAD`,
  à défaut premier octet) des fichiers hébergés par MBN, jamais de leur
  contenu, jamais d'un hébergeur extérieur. L'éditeur ne montre une vidéo que
  par une image d'aperçu (`img.k_video`, servie par `lectureImageToolbox`) :
  le fichier est cherché dans l'article enregistré, dont l'adresse est celle
  du lien de retour en tête du formulaire (lien portant `.icon--prev` ; rien à
  voir avec l'adresse d'édition `…/sg.do?…&ID_FICHE=…`). Son code contient
  `div.wysiwyg_media--video > video > source[src]` (`lectureFichiergw`), que
  MBN retire de la page une fois le lecteur installé : il faut donc relire le
  code de l'article, pas la page affichée. Une galerie n'est dans l'éditeur
  qu'une icône `img.k_gp` portant `data-tag="[kgp]numéro[/kgp]"` ; ses photos
  sont listées dans un script de l'article, `initGalerieAlbum(numéro, "titre",
  [{nom, url}, …])` (`ressources-galerie`), et pesées une à une sans être
  téléchargées (donc sans leurs dimensions). `img.k_form_v2` est l'icône d'un
  formulaire, à ignorer. Ne pas deviner d'adresse en modifiant les paramètres
  d'une page de service de MBN ; un autre sous-domaine de MBN passe
  par `arriere-plan.js` (message `poids-media`, adresses vérifiées des deux
  côtés). Le volet signale, il ne modifie ni l'article ni ses fichiers ; ses
  champs de seuil (`articleSeuils`) ne doivent pas être vus par MBN comme une
  modification de l'article.
- Réservations rappelées sur les séances (`agenda-resa.js`, demande du
  2026-12-02) : à l'affichage de la vue semaine du cahier de textes, lecture
  seule des plannings de réservation de la semaine affichée, une requête par
  planning. Les adresses ne sont jamais écrites dans le code (elles portent
  des numéros de ressources propres à l'établissement) : `planning-resa.js`
  retient, dans `resaPlannings` (stockage local), le lien « semaine suivante »
  de chaque planning ouvert, forme `…/sg.do?PROC=GRR&DATECOURANTE=…&TYPEVUE=
  hebdomadaire&FILTREMETIER=…` ; seul `DATECOURANTE` est remplacé (lundi de la
  semaine à minuit, heure locale, en millisecondes). Sur un planning, la
  couleur d'un bloc désigne la ressource, son titre est celui de la
  réservation. Seules les réservations de l'utilisateur sont gardées, en
  mémoire, quelques minutes ; `globalThis.mbnResa` (défini par
  `planning-resa.js`) porte la reconnaissance de son nom. Une séance est
  située par l'en-tête de sa colonne (« 7 décembre ») et par ses lignes de
  grille (cinq minutes chacune). Les étiquettes de gauche de la grille sont
  des noms de créneaux (« M1 », « S2 »), pas des heures : le début de la
  grille est donc déduit (texte caché d'une séance s'il est cohérent, sinon
  début qui fait coïncider le plus de réservations avec une séance, sinon
  8 h), jamais lu dans ces étiquettes.
  Nom des ressources (demande du 2026-12-02) : rien dans la page ne relie la
  couleur d'un bloc au nom de la ressource. Le volet « Matériels » du planning
  (`#selecteur_agenda_simple input.js-select-rubrique`, valeur `R@numéro`,
  libellé par `label[for]`) donne les ressources, et `FILTREMETIER` est la
  suite des `[valeur]` cochées. `agenda-resa.js` relit donc le planning avec
  une seule ressource à la fois, seulement pour une semaine où l'utilisateur
  a une réservation dont la couleur est inconnue, puis redemande le filtre
  d'origine. La correspondance couleur → nom n'est retenue
  (`resaPlannings[…].teintes`) que si les couleurs sont prouvées propres aux
  ressources (au moins deux ressources lues seules sous des couleurs toutes
  différentes) ; sinon les noms sont ceux trouvés créneau par créneau. Ne
  jamais déduire un nom d'une couleur sans cette preuve : MBN peut colorer
  selon le rang dans le filtre, et un lot non réservé a été nommé à tort
  (signalé le 2026-12-02).
  Les lectures d'un planning se font **une à la fois** (`chacunSonTour`) :
  MBN semble garder le filtre demandé dans la session, et des lectures
  simultanées se mélangent (la page d'une ressource arrivait avec les
  réservations d'une autre ; signalé le 2026-12-03). Une page lue pour une
  seule ressource n'est acceptée que si ses propres liens de navigation
  portent ce filtre-là ; sinon elle est écartée et aucun nom n'est donné.
  Quand les noms manquent, l'infobulle se termine par un diagnostic chiffré.
  Contexte de MBN (signalé le 2026-12-14) : la session ne garde que le
  contexte du dernier écran servi, et lire un planning remplace celui du
  cahier de textes ; un formulaire de la page (choix du cahier, envoyé en
  POST) reçoit alors « Erreur de contexte », alors que les liens refont leur
  contexte. Toute lecture en arrière-plan passe donc par `lirePage`, et la
  file se termine par `retablirContexte` : l'écran affiché est redemandé
  (onglet de vue actif `a.js-cdt-view-link.active`, à défaut l'adresse de la
  page, toujours `PROC=CDT_AFFICHAGE&ACTION=AFFICHER`, jamais depuis le cache
  du navigateur). Redemander l'écran n'a pas suffi : le contexte porte sans
  doute un code propre à chaque page servie. Les champs cachés et l'adresse
  d'envoi des formulaires de la page prennent donc les valeurs de la page
  reçue (`reprendre`), seulement là où MBN ne les a pas changés depuis
  l'arrivée sur la page ; rien n'est envoyé. Bilan sur la grille,
  `data-mbn-contexte` = `retabli` (rien à reprendre), `maj-N`, `garde-N`
  (valeurs changées par MBN, laissées), `sans-formulaire`, `sans-adresse`
  ou `echec`. Les changements dans le volet d'aperçu (`.window`) ne relancent
  pas de lecture. Tout nouveau script qui lit des pages de MBN en
  arrière-plan doit rétablir de même le contexte de l'écran affiché.
  Chaque séance de la vue semaine porte `data-start-date` et `data-end-date`
  (millisecondes) : c'est la source de ses horaires, les lignes de grille ne
  servant plus que de repli. L'aperçu ouvert par un clic est
  `#cdt-scheduler-scheduler-window` (dans `#cdt-scheduler`), la séance
  choisie porte `scheduler__card--focus` ; la liste des ressources y est
  ajoutée dans `.js-window__header .panel` (`.mbn-resa-apercu`), et reposée
  quand MBN recharge le contenu du volet.
  Sur la carte d'une séance, l'étiquette (`.mbn-resa-seance`) se range à
  droite du titre (corps de carte en grille), jamais sur une ligne à elle :
  la carte d'une séance d'une heure n'a que la place du titre et de la
  matière, et l'étiquette posée dessous était rognée (signalé le
  2026-12-14). Le nom de la ressource s'abrège, puis disparaît pour ne
  laisser que les pastilles.
- Page d'une séance (`seance.js`, demande du 2026-12-03) : MBN liste les
  ressources réservées dans `#windowBookedResources` (bulle placée dans
  `<body>`, lignes `.js-window__body > ul > li`, nom dans `.col--flex-grow`,
  corbeille `ACTION=SUPPRIMER_RESA_RESSOURCE`), ouverte par
  `[data-windowtrigger="windowBookedResources"]`. Les noms sont recopiés en
  étiquettes sous la ligne d'informations (`.mbn-seance-ressources`) ; un clic
  ouvre la bulle de MBN, rien n'est supprimé depuis les étiquettes.
  Quand le nom d'une ressource contient une couleur entre parenthèses
  (« lot 1 (Rouge) »), elle sert de pastille (`mbnCouleurs.couleurNommee`,
  demande du 2026-12-03) : ici, et dans l'aperçu de la vue semaine quand la
  couleur du planning n'est pas sûre. Entre parenthèses seulement.
- Minuteur de classe (demande du 2026-12-03) : compte à rebours, chronomètre
  et alarme, d'abord pour la classe. Il ne lit ni ne modifie MBN.
  - État dans `chrome.storage.local` (`minuteur`, réglages `minuteurReglages`),
    fait d'instants et non de compteurs (`minuteur-commun.js`) : la pastille du
    bandeau (`minuteur.js`, classe `mbn-minuteur` sur `<html>`, réglage
    `minuteur`), la grande page (`minuteur.html`) et l'arrière-plan lisent le
    même état ; les commandes ne font que l'écrire.
  - La sonnerie part de l'arrière-plan (`minuteur-arriere-plan.js`) : un
    réveil `chrome.alarms` par échéance, que Chrome peut retarder, doublé par
    le message `minuteur-verifier` de toute page qui affiche le minuteur. Le
    son est joué par le document invisible `sonnerie.html` (permission
    `offscreen`, motif `AUDIO_PLAYBACK`), seul moyen de sonner sans geste de
    l'utilisateur. Une échéance dépassée de plus de deux minutes (Chrome
    fermé, veille) ne sonne pas.
  - La grande page s'ouvre par `chrome.windows.create` (plein écran ou
    fenêtre à part, message `minuteur-ouvrir`). « Au premier plan » y détache
    l'affichage dans une fenêtre Document Picture-in-Picture, seule façon
    pour une extension d'avoir une fenêtre au-dessus des autres ; il faut un
    clic dans la page, et la page d'origine doit rester ouverte. Les tailles
    de la scène sont en unités de conteneur (`cqw`, `cqh`).
  - `sonneries.js` reprend tel quel le moteur de synthèse et les airs du
    « Plan de classe » du même auteur (MIT) : aucun fichier audio. Ne pas
    retoucher le bloc repris, le recopier quand le plan de classe évolue (la
    session « Plan de classe » sait en fournir un export). Ce dépôt étant
    public, les thèmes de jeux vidéo protégés (Pac-Man, Mario) et les
    génériques d'animés ne sont **pas** repris. « Au fil de l'année »
    (`saison-auto`) tire un air selon la période : chaque période
    particulière a un début et une fin, les fêtes passent par-dessus, et le
    reste de l'année est une période ordinaire. Le plan de classe y tire des
    jeux vidéo rétro ; ici, faute des thèmes protégés, ce sont les sons
    classiques et l'air de Tetris (`_SND_ORDINARY`, à rétablir à chaque
    recopie). Dates, activation, zone scolaire et autres jours sans cours se
    règlent dans le volet (`minuteurReglages.periodes` = `{ starts, ends, off,
    zone, vacances }`). Les vacances viennent du calendrier officiel du
    ministère **embarqué** dans `sonneries.js` (`_VAC_OFFICIAL`, par zone,
    jusqu'à l'été 2028) ; les jours fériés sont calculés. L'extension
    n'interroge pas data.education.gouv.fr (règle « aucune requête vers
    l'extérieur ») : le calendrier se rafraîchit en recopiant l'export du plan
    de classe. Aucune zone n'est choisie par défaut : c'est à l'utilisateur de
    la régler, et sa zone n'est pas écrite dans le dépôt.
- Aperçu PDF (`apercu-pdf.*`) : la visionneuse `.pdf-viewer` de MBN s'ouvre
  dans une fenêtre `.window__content`, parfois directement dans
  `.window__body`, parfois dans un `.panel` intermédiaire (pièce jointe d'un
  article) : toute la chaîne doit être en colonne flexible à hauteur bornée,
  sinon l'aperçu sort de l'écran (signalé le 2026-12-08). Le zoom n'est réglé
  qu'une fois par ouverture, par les boutons de MBN : agrandi pour remplir la
  hauteur, réduit seulement si la page dépasse en largeur.
- La capture décrit les médias (`média[attribut=forme …]`) : nom des attributs,
  hébergement et extension des adresses, nom de la page de service et des
  paramètres, jamais leur valeur (sauf un mot-clé `PROC`, `ACTION`, `TYPE`…
  en majuscules).
- La capture décrit aussi les liens (`lien[forme]`) : hébergement, profondeur,
  page de service, nom des paramètres ; une valeur faite de chiffres et de
  séparateurs (date, heure, numéro) n'apparaît que par son gabarit
  (`99/99/9999`), toute autre par sa longueur.
- La capture donne aussi, pour les champs, boutons et éléments portant
  `data-…` ou `on…`, le nom de ces attributs et le gabarit de leur valeur
  (`attributs[value=A@999]` : lettres → a ou A, chiffres → 9), jamais la
  valeur ; seule une couleur `#rrggbb` est montrée telle quelle.
- Un formulaire est décrit par sa méthode et la forme de son adresse d'envoi
  (`formulaire[post même-site/1(sg)]`). Ses champs sont décrits même cachés
  (`input (caché) type=hidden attributs[name=… value=…]`, en gabarit) : c'est
  là que MBN met le contexte qu'il attend à l'envoi.
- `mise-a-jour.js` écrit dans le dossier de l'extension : il doit toujours
  vérifier que le dossier choisi et l'archive contiennent bien cette extension
  (même `name` dans `manifest.json`), ne rien supprimer, et écrire
  `manifest.json` en dernier. Tout fichier ajouté au dépôt est copié tel quel
  chez les utilisateurs : n'y laisser que ce qui doit l'être.
- Dans `mise-a-jour.js`, toute attente sur un dossier est bornée (`borner`), sauf
  le sélecteur et `requestPermission`, qui attendent l'utilisateur : un dossier
  relu d'IndexedDB peut ne jamais répondre (signalé le 2026-11-23). Ne jamais
  laisser un bouton grisé sans issue. Ne rien copier si le dossier contient déjà
  la version publiée : la copie écraserait un travail en cours.

## Démarche attendue

L'utilisateur envoie une capture et demande d'améliorer l'écran. Il apprécie
qu'on propose de soi-même les modernisations visibles dans la capture
(regroupements, raccourcis d'un clic, mémorisation des choix), sans se limiter au
défaut signalé.
