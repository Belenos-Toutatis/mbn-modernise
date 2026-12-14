# MBN modernisé

Extension Chrome qui corrige et modernise l'affichage de Mon Bureau Numérique
(`monbureaunumerique.fr`), pour un usage enseignant.

Elle agit uniquement dans votre navigateur : elle ne transmet aucune donnée à
l'extérieur. Elle n'enregistre rien dans MBN de sa propre initiative : elle
n'agit sur un formulaire que lorsque vous cliquez sur un de ses raccourcis. Seule
exception, réglable : la connexion. Elle valide d'elle-même le profil choisi la
fois précédente et, si vous lui avez confié vos identifiants, les tape sur la
page de l'académie (voir « Connexion sans clic » ci-dessous).

Sa seule requête automatique vers l'extérieur est la lecture, deux fois par jour,
du numéro de version publié dans ce dépôt, pour vous signaler une mise à jour.
Cette vérification se désactive dans la fenêtre de l'extension. Le
téléchargement d'une nouvelle version n'a lieu que si vous le demandez.

## Ce qu'elle fait

| Écran | Améliorations |
|---|---|
| Messagerie | colonnes alignées sur leurs titres et rééquilibrées, barre d'outils qui tient dans la fenêtre, bandeau du haut sur une seule rangée, liste en pleine hauteur tant qu'aucun message n'est ouvert, fermeture du volet de lecture par Échap ou par un clic sur le message ouvert (volet en bas, ou à droite quand la fenêtre est étroite ; vue par message comme vue par conversation) ; volet à droite et liste large : un message par ligne, avec les titres de colonnes ; barre latérale des dossiers aérée, dossier ouvert mieux marqué, non-lus en pastille ; plus d'infobulle collée sur le message en cours de rédaction ; conversation dépliée repérée par une barre et un fond teinté (volet de lecture à droite ou en bas) |
| Aperçus PDF | fenêtre d'aperçu sur toute la hauteur, élargie en mode portrait, jamais plus haute que l'écran ; page agrandie pour remplir la hauteur, ou réduite si elle dépasse en largeur |
| Cahier de textes, vue agenda | grille étirée à la hauteur de la fenêtre, séances colorées par niveau et par classe (ou par matière dans le cahier d'une seule classe), cahier choisi mémorisé |
| Cahier de textes, page d'une séance | page recentrée, rubriques en cartes ; ressources réservées affichées en clair, une étiquette par ressource (un clic ouvre la bulle de MBN, où se trouve la corbeille) ; en modification : boutons « Annuler » et « Valider » toujours à l'écran, validation par Ctrl+S ou Ctrl+Entrée, éditeur plus haut ; bulle « Ressources réservées » en carte lisible, fermée par Échap ou par un clic à côté |
| Cahier de textes, copie vers d'autres séances | page lisible et recentrée, « tout cocher », clic dans le champ pour choisir la séance, fenêtre de choix agrandie, compteur sur cinq séances |
| Cahier de textes, réservation de ressources | ressources regroupées par type, ajoutées ou retirées d'un clic, filtre |
| Réservation de ressources, liste | lignes compactes, noms affichés en entier, boutons « consulter » et « réserver », familles dépliées mémorisées, tout déplier d'un clic |
| Cahier de textes, vue semaine | vos ressources réservées (tablettes, salles…) rappelées par une étiquette à droite du nom de la classe, sur la séance du même créneau (abrégée aux seules pastilles quand la carte est étroite), relues dans les plannings de réservation que vous avez déjà ouverts ; l'étiquette mène au planning et son infobulle liste chaque matériel ou salle réservé ; la même liste est rappelée dans l'aperçu qui s'ouvre au clic sur une séance |
| Réservation de ressources, planning et formulaire | clic dans toute la case libre, vos réservations cernées d'un liseré (couleur d'origine gardée, plus intense), week-end vide masqué ; date de fin qui suit la date de début, heures choisies sur des molettes à faire défiler, durées toutes faites, Ctrl+S pour valider |
| Minuteur de classe (toutes les pages) | pastille dans le bandeau : compte à rebours (durées d'un clic de 1 à 30 min, ou libre), chronomètre, alarme à une heure précise ; grande page à projeter, en plein écran ou dans une fenêtre à part, détachable dans une petite fenêtre toujours au premier plan ; 48 sonneries synthétisées, dont « Au fil de l'année » qui suit les périodes et les fêtes |
| Cahier de textes, vues en liste | séances en cartes, raccourcis de période, filtre instantané par classe et par texte, critères mémorisés, index par mois |
| Évaluations, relevés de notes, appréciations et conseils de classe, listes | filtres et tri mémorisés, lignes colorées par classe, titres affichés en entier ; heure de diffusion des résultats choisie sur des molettes à faire défiler, calendriers de choix de la date et de la séance plus lisibles, ainsi que la petite fenêtre de choix entre plusieurs séances d'un même jour |
| Évaluations, paramètres et saisie des notes | page recentrée, raccourcis de diffusion des résultats (dont « Après l'évaluation »), énoncé et corrigé reportés à la date des résultats quand celle-ci change (jamais avant), avec raccourcis « = résultats », +1, +2, +3 jours et +1 semaine, barèmes et coefficients d'un clic, boutons « Valider » toujours à l'écran et Ctrl+S ; saisie des notes : grille d'élèves resserrée, élèves sans évaluation repérés, avancement, niveaux de compétence et motifs de non-notation en boutons, Entrée ou flèches pour changer d'élève, répartition des notes ; choix des compétences : fenêtre agrandie, filtre instantané, discipline rouverte par référentiel |
| Articles, édition | volet « Poids des médias » : sur un clic, mesure les images, vidéos, sons, illustration et pièces jointes de l'article et signale ceux à réduire (seuils réglables, image trop large) ; le fichier d'une vidéo et les photos d'une galerie sont cherchés dans l'article enregistré, une galerie étant résumée en une ligne (nombre de photos, poids total, photos trop lourdes) ; un clic sur un média le montre dans la page |
| Relevé de notes d'une classe | tableau à la largeur de son contenu, lignes resserrées, noms en entier, titres de colonnes qui restent en vue, bilan de la classe (moyenne, extrêmes, répartition), jauge sous chaque moyenne |
| Fiche d'un élève | résumé étroit qui reste en vue, contenu des onglets à une largeur de lecture sans déplacer le cadre de la page (l'emploi du temps garde toute la largeur), un cadre par responsable avec libellés et valeurs côte à côte, compteurs de vie scolaire en cartes, pastille de classe colorée, dernier onglet consulté rouvert |
| Appels | feuille d'appel remise dans la page, états colorés, bilan chiffré ; historique avec appels non saisis repérés et raccourcis de période |
| Connexion | profil choisi la fois précédente (enseignant d'une académie, parent, élève…) validé seul après un court délai, avec un bouton « Annuler » qui garde la connexion classique ; jamais juste après une déconnexion. Connexion sans clic, sur option : profil, identifiant, mot de passe et date de naissance saisis une fois dans une seule fenêtre, puis tapés par l'extension sur la page de l'académie. Sans cette option, quand Chrome a rempli identifiant et mot de passe : « Se connecter » mis en avant et prêt pour la touche Entrée, autres moyens de connexion en retrait |
| Partout | menu latéral réduit qui se déplie au survol sans décaler la page, infobulles de survol lisibles, rechargement automatique des pages laissées sans activité (jamais pendant une saisie ni quand un formulaire de modification est ouvert) |

Les couleurs de classe suivent une règle unique : une teinte par niveau
(6e vert, 5e bleu, 4e orange, 3e violet), une nuance par classe.

## Installation

1. Récupérez le dossier, par `git clone` ou en téléchargeant l'archive ZIP du dépôt.
2. Dans Chrome, ouvrez `chrome://extensions`.
3. Activez le « Mode développeur », en haut à droite.
4. Cliquez sur « Charger l'extension non empaquetée » et choisissez le dossier.

## Mise à jour

Une extension installée de cette façon ne se met pas à jour toute seule. Elle vous
prévient en revanche quand une nouvelle version est publiée : une pastille « ↑ »
apparaît sur son icône, et sa fenêtre propose alors deux boutons.

**En un clic** — « Mettre à jour… » ouvre une page de l'extension qui télécharge
la dernière version et la copie dans le dossier de l'extension. La première
fois, Chrome vous demande de désigner ce dossier (celui qui contient
`manifest.json`) ; ensuite il ne redemande que l'autorisation d'y écrire. Il
reste à cliquer sur « Recharger l'extension », puis à recharger les pages MBN.
Si Chrome ne répond plus pour le dossier mémorisé, la page propose de le choisir
de nouveau. Si le dossier contient déjà la dernière version (copie à la main,
`git pull`), elle ne copie rien et propose seulement de recharger l'extension.

**À la main** — « Télécharger le ZIP » récupère
[l'archive du dépôt](https://github.com/Belenos-Toutatis/mbn-modernise/archive/refs/heads/main.zip).

1. Décompressez l'archive par-dessus le dossier de l'extension (ou, si vous l'avez clonée, lancez `git pull`).
2. Dans `chrome://extensions`, cliquez sur la flèche de rechargement de la carte « MBN modernisé », ou sur « Recharger l'extension » dans sa fenêtre.
3. Rechargez les pages MBN ouvertes.

## Réglages

Un clic sur l'icône de l'extension ouvre ses réglages :

- apparence modernisée ;
- couleurs par classe ou par matière ;
- bandeau de la messagerie sur une seule rangée ;
- menu latéral réduit qui se déplie au survol ;
- rechargement automatique et sa durée d'inactivité ;
- connexion rapide, et le profil retenu (que l'on peut oublier) ;
- connexion sans clic : identifiants enregistrés, à modifier ou à oublier ;
- signalement des nouvelles versions.

Chaque réglage se désactive séparément si un écran s'affiche mal.

## Connexion sans clic

Désactivée tant que vous ne l'avez pas configurée : bouton « Configurer… » ou
« Connexion sans clic… » sur l'écran de choix du profil de MBN, ou rubrique
« Connexion » de la fenêtre de l'extension.

- **Où sont vos identifiants ?** Dans votre profil Chrome, sur l'ordinateur où
  vous les avez saisis (au même endroit que les mots de passe enregistrés par
  Chrome), chiffrés (AES-GCM 256). Jamais dans le dossier de l'extension,
  jamais envoyés ailleurs qu'à la page de connexion de l'académie. À saisir sur
  chaque ordinateur.
- **Protection, choisie sur chaque ordinateur.**
  - *Phrase de passe à chaque ouverture de Chrome* (par défaut) : la clé est
    tirée de votre phrase (PBKDF2-SHA-256, 600 000 tours) et n'est jamais
    écrite sur le disque ; une copie du profil Chrome ne suffit pas à
    retrouver votre mot de passe. La phrase est demandée une fois, puis la
    connexion se fait sans clic jusqu'à la fermeture de Chrome. À choisir sur
    un ordinateur de l'établissement, partagé, ou au disque non chiffré.
  - *Sans phrase de passe* : la clé est rangée dans le même profil que les
    données ; seul le chiffrement du disque (BitLocker, « Chiffrement de
    l'appareil ») protège alors d'une copie. Pour un ordinateur personnel au
    disque chiffré et à la session Windows protégée par un code.
  - Dans les deux cas, toute personne qui utilise votre session ouverte (et,
    avec la phrase, Chrome déverrouillé) se connecte à votre place.
- **Vérifier le chiffrement du disque.** Paramètres › Confidentialité et
  sécurité › Chiffrement de l'appareil (ou « Chiffrement de lecteur
  BitLocker ») doit être activé.
- **Garde-fous.** Rien d'automatique juste après une déconnexion. Un écran de
  l'académie n'est jamais rempli deux fois de suite : si la connexion échoue,
  elle est suspendue (pas de blocage du compte par essais répétés) jusqu'à ce
  que vous vérifiiez vos identifiants. Un écran non reconnu n'est pas rempli.
- **Date de naissance.** Demandée de temps en temps par l'académie ; elle est
  tapée telle que vous l'avez enregistrée.

## Signaler un défaut d'affichage sans rien divulguer

La même fenêtre contient un bouton « Capturer cette page ». Il relève la mise en
page de l'onglet affiché (balises, classes, positions, couleurs) **sans aucun
texte de la page** : chaque texte est remplacé par sa longueur. D'un lien, il ne
garde que la forme de l'adresse (nom des paramètres, gabarit `99/99/9999` d'une
date ou d'un numéro), jamais sa valeur ; d'un champ de formulaire, même
caché, seulement le gabarit de son nom et de sa valeur. Le résultat reste
sur votre ordinateur ; relisez-le avant de le transmettre.

## Organisation du code

| Fichiers | Rôle |
|---|---|
| `manifest.json` | déclaration de l'extension |
| `icones/` | icône de l'extension (source SVG et PNG aux quatre tailles) |
| `popup.html`, `popup.js`, `capture.js` | fenêtre de réglages et capture anonymisée |
| `arriere-plan.js` | vérifie deux fois par jour si une version plus récente est publiée |
| `mise-a-jour.html`, `mise-a-jour.js` | page de mise à jour : télécharge l'archive du dépôt et la copie dans le dossier de l'extension |
| `moderne.js` | applique les réglages d'apparence à chaque page |
| `commun.css`, `infobulles.js`, `menu.*`, `rafraichissement.js` | correctifs communs à toutes les pages |
| `couleurs-classes.js` | couleurs par niveau et par classe |
| `periodes.js` | bornes de l'année scolaire pour les périodes préréglées |
| `messagerie.*`, `messagerie-moderne.css` | messagerie |
| `apercu-pdf.*`, `content.js` | aperçus PDF |
| `agenda.*`, `cahier-*.js`, `cahier-liste.css`, `seance.*`, `copier-vers.*`, `ressources.*` | cahier de textes |
| `reservations.*`, `planning-resa.js`, `saisie-resa.js` | réservation de ressources : liste, planning, formulaire |
| `minuteur*.js`, `minuteur*.css`, `minuteur.html` | minuteur de classe : état partagé, pastille et volet dans MBN, grande page, réveil et ouverture de fenêtre en arrière-plan |
| `sonneries.js`, `sonnerie.html`, `sonnerie.js` | sonneries synthétisées (reprises du « Plan de classe ») et document invisible qui les joue |
| `agenda-resa.js` | cahier de textes, vue semaine : vos ressources réservées rappelées sur chaque séance (après lecture des plannings, l'écran affiché est redemandé et ses formulaires reprennent le contexte que MBN vient de recréer) |
| `roue-heure.*`, `heures-anciennes.js` | sélecteur d'heure à molettes, et son branchement sur les champs d'heure des anciennes pages |
| `pont.js` | règle les sélecteurs de date et d'heure de MBN (seul script exécuté dans le contexte de la page) |
| `devoirs.*`, `calendriers.css` | listes des évaluations, des relevés de notes, des appréciations et des conseils de classe ; calendriers de choix d'une date et d'une séance |
| `devoir-edition.*` | paramètres d'une évaluation et saisie des notes |
| `releve.*` | relevé de notes d'une classe |
| `fiche-eleve.*` | fiche d'un élève |
| `appels.*` | appels |
| `article-medias.*` | édition d'un article : poids des médias (l'en-tête d'un fichier d'un autre sous-domaine de MBN est lu par `arriere-plan.js`) |
| `connexion.*`, `connexion-academie.*`, `connexion-saisie.*`, `coffre.js` | connexion : choix du profil sur MBN, page de connexion de l'académie, fenêtre de saisie des identifiants, coffre chiffré (chargé par `arriere-plan.js`) |

## Limites

L'extension dépend de la structure des pages de MBN : une mise à jour du site
peut dérégler un écran. Dans ce cas, désactivez le réglage concerné en attendant
un correctif.

Cette extension est un projet personnel, sans lien avec l'éditeur de MBN.
