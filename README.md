# Ben Khalifa's

Site statique de Karim Ben Khalifa.

Le site est généré par `python3 build/build.py` à partir de `build/data/`.

## Manage (/manage/) : le studio du site

`/manage/` est la page privée où Karim fait tout le site sans passer par Claude
(`/admin/` y renvoie). Invisible : liée nulle part, `noindex`, ignorée par le
bandeau défilant, et inutile sans la clé GitHub et le mot de passe. Même
connexion que l'ancien `/admin/` (clé chiffrée sur le téléphone).

- Publier / Modifier : voir plus bas (`manage/index.html`, `manage/manage.js`).
- Site (`manage/studio.js`) : ouvrir n'importe quelle page, toucher un texte ou une
  image et le changer (textes en EN / FR / AR quand ils existent dans les trois
  langues, sur cette page ou sur toutes) ; menu et structure (ordre des thèmes,
  sections déplacées, retirées, remises) ; noms, phrases et ordre des catégories ;
  reconstruction complète.
- Design : couleurs, polices, taille du texte, arrondis, cadres des titres, CSS en
  plus, avec aperçu en direct (`assets/custom.css`).
- Fichiers : chaque fichier du dépôt : lire, modifier, envoyer, remplacer,
  renommer, supprimer (dossiers compris). JSON vérifié avant l'envoi.
- Historique : les 40 derniers changements ; annuler l'un d'eux, ou remettre tout le
  site comme il était à un moment donné.
- Réglages : mot de passe de Manage, clé GitHub.

Ce qui est changé dans Manage est gardé en données que lit `build/build.py`, donc
rien n'est perdu quand le site est reconstruit :
`build/data/texts.json` (textes réécrits : paires ancien → nouveau, `"*"` pour toutes
les pages), `build/data/site.json` (ordre des thèmes, sections par thème, sections
retirées), `build/data/categories.json`, `assets/custom.css`.
`build/build.py` écrit aussi `build/data/structure.json` pour l'écran Structure.

« Reconstruire » fait tourner `build/build.py` dans le navigateur (Pyodide, chargé
depuis cdn.jsdelivr.net la première fois, environ 10 Mo), puis envoie en un seul
commit uniquement les fichiers qui ont changé, et supprime les pages des sections
retirées. Le résultat est exactement celui du script lancé à la main.

### L'appli AB (depuis le 26 déc. 2026)

`/manage/` est une appli installable (Chrome › Installer), pour Karim seul : même mot de passe,
même clé GitHub chiffrée sur le téléphone. Les outils décrits ci-dessus n'ont pas changé ; autour :
- `manage/app.css` : toute l'allure (tout en `rem`, A− / A+, en haut de chaque écran, change la taille) ;
- `manage/app.js` : accueil (recherche dans tout ce qui est en ligne, dernières publications,
  brouillon, état du site), bouton « + », onglet Plus, bouton retour d'Android, installation,
  raccourcis (`?go=images|article|video|man`), suivi « en ligne » après chaque commit
  (liste publique des GitHub Actions, sans clé), aide à l'écriture ;
- `manage/sw.js` : ouverture hors ligne, et « Partager › AB » (images, lien YouTube, texte).
  **Changer `V` et les numéros `?v=` dans `sw.js` et `index.html` à chaque modification de ces fichiers.**

Aide à l'écriture : IA gratuites d'OVHcloud, sans clé ni compte (comme Talk now ; 1000 caractères
par demande). L'article est alors signé « AI · Ideator: Karim Ben Khalifa ». Champ `by` de
`posts.json` : `ai`, `me` (Karim), ou absent (signature d'avant) ; même règle dans
`BYLINE_BY` (`build/build.py`) et `BYS` (`manage/manage.js`).

## Ouverture animée de l'accueil (4 s)

`assets/intro.js` choisit et joue, sans intervention : le vendredi, une mosquée, une autre
chaque semaine (100 en tout, cycle compté depuis le vendredi 1er janvier 2027) ; les autres
jours, une des 100 ouvertures, tirée d'un paquet mélangé propre à chaque appareil. Tout est
gravé au trait par `assets/intro-more.js` (canvas, aucune image) : 1-18 Piranèse, 19-35 cartes
anciennes, 36-52 Art nouveau, 53-69 Art déco, 70-85 contemporain, 86-100 foules vues d'en haut.
Revoir : `/?intro=1` à `/?intro=100`,
`/?intro=friday-1` à `/?intro=friday-100`.

## Images

Toutes les images du site sont dans ce dépôt (`uploads/`, logo dans `assets/logo.jpg` et `logo-128.jpg`). Les 208 anciennes, restées
sur benkhalifas.wordpress.com, ont été copiées ici le 30 déc. 2026 : le site ne dépend plus de WordPress.

## Publier depuis le téléphone

La page privée `/manage/` (ex-`/admin/`) (non liée au menu, non indexée) permet d'ajouter des
images dans Arts ou dans un thème de caricatures. Elle redimensionne l'image sur
le téléphone, puis envoie en un seul commit : l'image et sa miniature dans
`uploads/`, `build/data/galleries.json` et les pages de galerie mises à jour.
Elle s'ouvre avec une clé GitHub (fine-grained, accès « Contents : Read and
write » sur ce dépôt uniquement), gardée chiffrée sur le téléphone avec un mot
de passe.

Arts est rangé en collections (Palestine 🇵🇸, Orient & miniatures, Patterns & tiles,
Mediterranean, Cubism, Dada & pop, Retro posters, Classics revisited, Abstract,
Sketches, Miscellaneous), chacune avec sa page `/arts/<slug>/`, listées dans `ARTS_COLLECTIONS` de
`build/build.py`. La page Arts ne montre que les cartes des collections. Dans
`/admin/`, choisir une collection ajoute l'image dans sa page et met à jour sa
carte sur la page Arts.

## Notes sous les images (Caricatures, Arts, Inspirations)

Image ouverte en grand : la légende de Karim, puis une petite note (500 caractères au plus) sous l'image
sur téléphone, à côté sur ordinateur (`.lb-note`, `assets/site.js`). Rien à faire : à chaque publication, la GitHub Action
`.github/workflows/caricature-notes.yml` lance `build/caricature_notes.py`. Deux IA gratuites
(OVHcloud, sans clé ni compte, comme Talk now) se relaient : l'une lit l'image, l'autre écrit la note manquante.
Toutes les images sont concernées, Daft et Intimate compris (depuis le 31 déc. 2026), sauf un thème fermé par un mot de passe.
La même note est dans la vue rapprochée du Museum. Les notes déjà dans `galleries.json` ont été écrites par Claude.
Elles vont dans `notes.json`, sur la branche `caricature-notes` (un seul commit, remplacé à chaque fois : rien ne s'accumule,
le site n'est pas reconstruit). Un passage toutes les 6 heures rattrape ce qui a manqué.
Note corrigée dans Manage › Modifier › Images : champ `note` de `galleries.json`, prioritaire et jamais réécrit
(vide = automatique, « - » = pas de note). Ton et règles des notes : `WRITE` (caricatures) et `WRITE_ART` (Arts, Inspirations) dans le script.

## Inspirations (dans Arts)

`/arts/inspirations/` regroupe des images trouvées en ligne, qui ne sont pas de
Karim (ni générées par IA à partir de ses idées), en quatre catégories : Misc,
Social, Artsy et IT, chacune avec sa page `/arts/inspirations/<slug>/`, listées
dans `INSPIRATIONS` de `build/build.py`. Leurs galeries s'appellent
`insp-<slug>` dans `galleries.json` (pour ne pas se mélanger avec les thèmes de
caricatures Misc, Social et IT). Chaque page rappelle que les droits restent à
leurs auteurs, et le pied de page le précise aussi. Dans `/manage/`, les
catégories « Inspirations · … » publient ces images (texte alt : « Inspiration
found online, not by Karim Ben Khalifa »), et « Modifier / Supprimer » les range
dans un groupe à part.

Inspirations est ouverte à tous, sans mot de passe (décision de Karim, 26 déc. 2026). Ces pages
restent en `noindex`, et le bandeau défilant ne les annonce pas.

## Thèmes de caricatures privés (mot de passe)

**Aujourd'hui aucune page du site n'a de mot de passe, sauf Manage (et l'appli Affaires).**
Daft porte `"lock": {"open": true}` : page ouverte à tous, mais discrète (ni bandeau,
ni stats, ni moteurs de recherche). Mot de passe de Manage sur un nouveau téléphone : seul son
hash est dans `manage/index.html` (`PASS`).

Un thème de caricatures peut être privé : dans `build/data/categories.json`, son
entrée porte `"lock": {"salt": …, "hash": …}` (hash PBKDF2 salé du mot de passe,
jamais le mot de passe lui-même). Karim le choisit dans `/manage/`, Publier ›
Images : quand un thème de caricatures est choisi, la boîte « 🔒 Page privée »
enregistre ou change le mot de passe, ou rend la page publique ; puis tout le site
est reconstruit (`KBKStudio.rebuild`). `"lock"` avec un hash vide = page fermée à
tous tant qu'aucun mot de passe n'est choisi.

Pour un thème privé, `build/build.py` :
- ajoute dans le `<head>` de sa page `assets/catlock.js` (avec `data-cat`,
  `data-name`, `data-salt`, `data-hash`) et `noindex` ; la page reste cachée tant
  que le bon mot de passe n'est pas tapé, puis le navigateur s'en souvient
  (`kbk-lock-<slug>`) jusqu'au prochain changement de mot de passe ;
- met un cadenas (« 🔒 Daft », « Private ») sur sa carte de la page Caricatures au
  lieu de sa dernière image (`regenGal` de `manage/manage.js` fait pareil) ;
- place sous le texte d'intro de sa page le même défilement 16:9 que l'accueil
  (`assets/latest.js` avec `data-gallery="<slug>"`), avec toutes ses caricatures
  et elles seules, lancé après le déverrouillage.

Ses images ne sont ni dans le défilement de l'accueil, ni dans le bandeau défilant
(`assets/latest.js`, `assets/ticker.js`). Même limite qu'Inspirations : verrou
côté navigateur, les fichiers images restent publics pour qui connaît leur adresse.

## Back then (dans Détente)

`/fun/back-then/` ouvre tout le site dans un ancien système, au choix : Windows 95, 98, XP, Vista,
8.1, 10, Linux, iOS 6, iOS 27, iPadOS 27 (`assets/backthen.js`, `assets/backthen.css`). Rien à entretenir : les sections sont
lues dans `structure.json` et `categories.json`, les vraies pages s'ouvrent dans les fenêtres, habillées
à la mode de l'époque par une feuille de style ajoutée dans le navigateur (`SKIN`) ; leurs fichiers ne
changent pas. Aucune image ni aucun son stocké : tout est dessiné en code. Lien direct :
`/fun/back-then/#xp` (95, 98, xp, vista, 81, 10, lin, ios, ios27, ipad).

## Decades (dans Détente)

`/fun/decades/` : le site entier redessiné comme en 1920 (programme de théâtre Art déco), 1960 (affiche suisse) ou 1990
(page perso en tableaux) (`assets/decades.js`, `decades.css`). Rien à entretenir : thèmes et phrases lus sur l'accueil,
sections dans `structure.json`, images dans `galleries.json`, articles dans `posts.json`, le tout dans le navigateur du
visiteur. Les sections ouvrent les vraies pages, habillées par `SKIN` ; leurs fichiers ne changent pas. Aucune image
stockée : ornements en code, polices de Google Fonts. Lien direct : `/fun/decades/#1920`, ou avec une page : `#1960/articles/`.
Pas montrés sur ces accueils : Inspirations, Junk, Intimate et les thèmes à cadenas.

## Museum (dans Arts)

`/arts/museum/` : une salle par collection d'Arts, chaque œuvre encadrée avec son cartel (titre, style, année, thème), et
`/arts/museum/press/`, la salle de presse : chaque caricature en coupure de journal, avec sa note comme article
(`assets/museum.js`, `museum.css`). Rien à entretenir : la page lit `categories.json` et `galleries.json` dans le navigateur
du visiteur, donc une image publiée, déplacée ou supprimée, une collection ou un thème créé dans Manage y sont aussitôt.
Aucune image en plus sur GitHub. Un thème fermé par un mot de passe n'y est pas.
Couleur des murs, cadres, et listes des styles et des thèmes en trois langues : `build/data/museum.json` (une nouvelle
collection reçoit une couleur et un cadre toute seule). `pieces` : cartels déjà faits. Style et thème de chaque œuvre : `.github/workflows/museum-labels.yml`
lance `build/museum_labels.py` à chaque publication ; une IA gratuite (OVHcloud) choisit dans ces listes, résultat dans
`labels.json`, branche `museum-labels` (un seul commit, remplacé). Corrigés dans Manage › Modifier › Images : champs `style` et
`theme` de `galleries.json`, prioritaires. En attendant : ceux de la salle.
**Titres** : toute image d'Arts ou caricature publiée sans titre en reçoit un court, tout seul, par le même robot
(`titles.json`, même branche ; thèmes privés exclus). Un titre écrit dans Manage gagne toujours. Les anciennes ont
reçu le leur dans `galleries.json` le 29 déc. 2026. Lien direct : `/arts/museum/#cubism`,
`/arts/museum/press/#funny`. Bouton « Plan » transparent, toujours visible en bas à droite : retour au plan des salles.

## Revue de presse (dans Read)

`/read/press-review/` (`assets/press-review.js`, `press-review.css`) : 3 articles illustrés par rubrique (tech, AI,
rigueur financière, islam, actualités, Palestine, arts graphiques, architecture ; plus de Tunisie depuis le 1er janv. 2027), puis les
5 dernières caricatures du quotidien Al-Quds Al-Arabi (catégorie 38722, environ une par jour), entières, dessinateur cité. Grand texte. Rien n'est généré, rien n'est stocké, rien à entretenir : le navigateur du visiteur
lit les flux publics des sites de presse (WordPress `wp-json`, ou RSS), en direct, sinon par un relais gratuit. Les images
restent chez les sites ; wsrv.nl (gratuit) les réduit au passage, sinon elles viennent du site lui-même. Une image qui
manque : l'article suivant prend la place. Source et lien sous chaque article. Texte d'attente tapé lettre par lettre, barre
générale et une barre par article (vrai pourcentage). Ajouter une source : une ligne dans `TOPICS`. La page vérifie seule
qu'elle est à jour. Elle a remplacé Draw It (dessins générés, abandonné le 29 déc. 2026) ; les anciennes adresses dans Détente y renvoient.

## Learn (/learn/)

Thème créé le 30 déc. 2026 : Time map (venue de Read ; `/read/time-map/` y renvoie, année comprise) et Teaching (venue de
Services, même adresse). Une page de plus : la déplacer dans Manage › Site › Menu et structure, ou créer une page dans Learn.

## Time map (dans Learn)

`/learn/time-map/` : une carte du monde de 10 000 av. J.-C. à 2010 (`assets/timemap.js`, `timemap-data.js`,
`timemap.css`). Rien à entretenir et aucune carte stockée ici : les frontières sont lues en direct dans le projet
libre historical-basemaps (André Ourednik, GPL-3.0), à une version figée (`SHA`), les articles sur Wikipédia dans
la langue choisie. Le navigateur du visiteur garde les cartes déjà vues. `timemap-data.js` contient les mots :
une petite histoire par carte, les noms en trois langues, et les erreurs de la source corrigées (`fixes`, `under`).
Lien direct : `/learn/time-map/#1200` ou `#-500`.

## Your psychology (dans Learn)

`/learn/your-psychology/` : 8 questionnaires de 10 questions (`assets/psychology.js`, `psychology.css`), textes en trois langues
et résultats dans `assets/psychology-data.js`. Ajouter un questionnaire = ajouter un bloc dans ce fichier (5 questions vers chaque
pôle) ; la page et la fleur suivent. Note de 0 à 100 entre deux pôles, calculée dans le navigateur, sans IA. Ni compte ni Google (décision de Karim,
1er janv. 2027) : les réponses restent dans le navigateur (`kbk-psy-v1`). Lien direct : `/learn/your-psychology/#energy`.

## Ordre des catégories

Sur les pages Caricatures, Artworks, Inspirations et Articles, la catégorie qui a le
post le plus récent vient en premier, les vides en dernier (`by_latest` de
`build/build.py`, `sortHubs` de `manage/manage.js`, même règle). L'ordre est refait à
chaque publication, déplacement ou suppression. La date d'une image est lue dans son
nom de fichier ; à égalité, l'ordre de `categories.json` décide. Une image déplacée
dans une autre catégorie se range à sa date. Même chose
partout ailleurs : cartes de l'accueil (et liste des sections sur chaque carte), pages des
thèmes, و الحمد لله, pays de Literature, boutons « More … ». Une page sans posts (jeu, outil,
roman) compte à sa date d'ajout, dans `build/data/added.json` : **y ajouter une ligne quand on
crée une section** (les pages libres et les posts faits dans Manage ont leur date tout seuls :
`added`, `at`). Le menu garde l'ordre choisi dans Manage. Code : `dates` dans
`build/build.py`, `allDates` et `sortSections` dans `manage/manage.js`.

## Modifier / Supprimer (depuis le téléphone)

Dans `/manage/`, le bouton « Modifier / Supprimer » (code dans `manage/manage.js`)
change ce qui est déjà en ligne, rangé en trois onglets :

- Images : choisir le thème ou la collection, puis toucher une image pour changer
  son titre et sa légende, la remplacer, changer sa place, la déplacer dans une
  autre catégorie ou la supprimer. « Sélectionner plusieurs » déplace ou supprime
  plusieurs images d'un coup.
- Articles : changer la catégorie (ou passer entre Articles et و الحمد لله), le titre,
  le résumé, l'image de couverture et le texte (texte simple pour les articles écrits
  depuis l'admin, correction directe dans la page pour les autres), ou supprimer.
- Vidéos : changer le titre, Short ou non, la place, ou retirer la vidéo du site.

Chaque action fait un seul commit. Les fichiers de `build/data/` sont modifiés et
les pages concernées réécrites avec le même balisage que `build/build.py` (cartes,
compteurs, listes), donc relancer le script ne change rien. Les images supprimées
ou remplacées qui ne servent plus nulle part sont retirées de `uploads/`.

## Nouvelles catégories et pages (depuis le téléphone)

Toutes les catégories (thèmes de caricatures, collections d'Arts, catégories
d'Inspirations et d'Articles) et les pages libres sont dans
`build/data/categories.json`, que lisent `build/build.py`, `/admin/`,
`manage/manage.js`, `assets/latest.js` et `assets/ticker.js`.

Dans `/manage/`, Publier › « Nouveau » crée une catégorie ou une page en un seul
commit (message « Ajout : … », pour que le bandeau défilant l'annonce) : la page
de la catégorie (modèles `cat:*` de `build/data/shell.json`), sa carte sur la page
parente, les compteurs, les boutons « More … » des pages sœurs, et l'entrée vide
dans `galleries.json`. Vide, elle s’affiche en dernier ; dans `categories.json`, elle se place juste avant Misc /
Miscellaneous quand celle-ci est la dernière. Les tuiles « + » dans Images et la
puce « + Nouvelle catégorie » dans Article mènent au même formulaire, puis
reviennent à la publication avec la nouvelle catégorie déjà choisie.

Une page libre a un titre, une phrase pour sa carte, une image facultative et un
texte (même mise en forme que les articles). Elle vit à `/<thème>/<slug>/`
(Arts, Read, Learn, Fun ou Services), avec sa carte dans la page du thème et son nom sur
la carte du thème à l'accueil. Texte : `build/data/pages/<slug>.html` (et `.md`).

Modifier › « Catégories » supprime une catégorie vide, et modifie ou supprime
une page libre.

## Articles (Blog et و الحمد لله)

Dans `/manage/`, l'onglet « Article » publie un article dans le Blog ou dans la
page و الحمد لله (`/alhamdulillah/`). Le texte s'écrit simplement : ligne vide
pour un nouveau paragraphe, `## ` pour un titre de partie, `> ` pour une
citation ou un verset, `- ` pour une liste, `**gras**`, `*italique*`,
`[texte](https://lien)`. L'arabe s'affiche de droite à gauche tout seul.

Les articles sont dans `build/data/posts.json` (champ `section` : `blog` ou
`deen`), leur texte dans `build/data/posts/<slug>.html` (et `.md` pour ceux
écrits depuis l'admin). `build/build.py` écrit aussi `build/data/shell.json`,
le modèle de page que l'admin remplit pour créer un article sans lancer Python.

Le Blog est rangé en catégories (Social, History, IT, Politics, Financial, Islam, Misc), listées
dans `BLOG_CATS` de `build/build.py`, chacune avec sa page `/articles/<slug>/`. La
page Blog ne montre que les cartes des catégories, avec une courte légende. Chaque
article de blog a un champ `category` dans `posts.json`, et l'admin demande la
catégorie. En haut des articles de blog : « Claude · Ideator: Karim Ben Khalifa ».

## Traduction (EN / FR / AR)

Moteur maison, `assets/i18n.js` (il a remplacé le widget GTranslate, lent et incomplet). Toucher EN, FR ou
عربي change toute la page tout de suite, sans la recharger. Chaque texte est cherché dans cet ordre :

1. `UI` en haut de `assets/i18n.js` : titres, boutons et phrases courtes écrits à la main dans les trois
   langues (corriger une traduction = ajouter ou modifier une ligne ici) ; les nombres et les dates y sont gérés ;
2. les dictionnaires préparés d'avance par un robot gratuit après chaque publication, puis deux fois par jour
   (`.github/workflows/translations.yml`, `build/translate_site.py`), sur la branche `translations` : un seul
   commit, remplacé à chaque fois, rien ne s'accumule. Seuls les textes nouveaux sont demandés ;
3. pour ce qui est plus récent que le robot (actualités en direct, jeux) : Google Traduction, dans le navigateur.

Rien à faire pour un nouvel article ou une nouvelle image. Ne jamais remettre GTranslate ni un autre widget.
Pour tout retraduire : `VERSION` + 1 dans `build/translate_site.py`.
Laissés tels quels : `translate="no"`, `.notranslate`, et les citations arabes d'une page anglaise ou française.
Le menu et les textes de و الحمد لله portent `data-t-en`, `data-t-fr`, `data-t-ar` (fonction `tr()` de `build/build.py`).
Les boutons gardent l'attribut `data-gt-lang`, écouté par les autres scripts.

## News (actualités en direct)

La page `/news/` montre une carte par domaine (Politics, Tech, Misc), chacune avec
sa page `/news/<domaine>/`. Chaque page affiche un bloc de titres par site
d'information, rempli par `assets/news.js` dans le navigateur du visiteur (flux RSS
ou Atom lu via un relais gratuit : allorigins, puis corsproxy, puis rss2json qui
n'en donne que 10). Rien n'est stocké dans le dépôt, aucune GitHub Action.

- Politics : Al Mayadeen (arabe, via Google News), Al Jazeera, BBC News
- Tech : TechCrunch, The Verge, Ars Technica
- Misc : NASA, Smithsonian Magazine, Atlas Obscura

Les domaines et leurs flux sont dans `NEWS` de `build/build.py` : pour ajouter ou
changer un flux, modifier cette liste puis relancer le script.

## Random (tirage toutes les 5 minutes)

La page `/random/` propose cinq choses tirées au hasard, affichées directement sur la
page : un jeu en ligne, une vidéo sur la Palestine ou l'islam, une vidéo sur l'IA ou
l'actualité, un titre d'actualité et un article Wikipédia (histoire, islam, culture,
culture générale). Rien de frivole. Le tirage est fait par
`assets/random.js` dans le navigateur du visiteur : le temps est découpé en tranches
de 5 minutes, et le numéro de la tranche sert de graine au tirage. Tout le monde voit
la même chose pendant la tranche, puis ça change tout seul (si le visiteur est en
train de jouer ou de regarder une vidéo, la page attend et affiche un bouton « New
draw ready »). Rien n'est stocké dans le dépôt, aucune GitHub Action, Claude
n'intervient pas.

- Jeux : liste `GAMES` dans `assets/random.js`. Ils se jouent dans un cadre sur la page (bouton plein écran). Ils sont tous hébergés sur GitHub Pages, qui accepte d'être affiché dans un cadre : beaucoup d'autres sites de jeux le refusent, donc vérifier avant d'en ajouter un.
- Vidéos : dernières vidéos des chaînes YouTube (arabe, français, anglais) des listes `PALESTINE_ISLAM` et `AI_NEWS` ; pour les chaînes d'info de la première liste, les vidéos dont le titre parle de Gaza, de la Palestine ou de Jérusalem passent en priorité (flux lus via les mêmes relais que News ; si une chaîne ne répond pas, la suivante est essayée). Lecture sur la page.
- Actualité : un des flux de `NEWS` dans `build/build.py`, avec le titre et le résumé ; l'article complet reste sur le site d'info.
- Article : tiré de la liste `ARTICLES` de `assets/random.js` (Wikipédia anglais, par thème : islam, Palestine, histoire, culture, culture générale), affiché en entier dans un cadre défilant (HTML de l'API publique de Wikipédia, nettoyé : sans scripts, sans références).

Chaque carte a aussi un lien vers la page d'origine. Le navigateur garde les choix de
la tranche en cours (localStorage) pour qu'ils ne changent pas au rechargement.

## Horloges de la page Random

La bannière de `/random/` montre seulement l'heure de Tunis (liste `CLOCKS` de `build/build.py`), calculées par `assets/clocks.js` avec l'horloge de l'appareil du visiteur et les fuseaux IANA (heure d'été comprise). Le cadran passe en sombre la nuit.

## Vidéos (YouTube)

La page `/videos/` montre une carte par thème (image de la dernière vidéo, phrase, nombre),
le thème à la vidéo la plus récente en premier, comme Articles. Chaque thème a sa page
`/videos/<thème>/`, avec une carte par vidéo YouTube (miniature, titre lien vers
YouTube, date). Toucher la miniature lance la vidéo sur place (lecteur
youtube-nocookie, ajouté par `assets/site.js`). Les Shorts s'affichent en vertical.

Les thèmes sont dans `build/data/categories.json` (`videos` : `slug`, `name`, `caption`),
les vidéos dans `build/data/videos.json` (`id`, `title`, `short`, `date`, `at`, `category`).
Sans thème connu, une vidéo va dans le dernier de la liste (Misc).

Dans `/manage/`, l'onglet « Vidéo » : coller le lien, le titre YouTube se remplit
tout seul (via noembed.com) quand c'est possible, choisir le thème, puis publier.
« + Nouveau thème » en crée un. Modifier › Vidéos change le thème d'une vidéo ;
Site › Catégories change les noms et les phrases.

## Talk now (chat avec une IA)

La page `/talk-now/` (dans Services) permet de discuter gratuitement avec une IA via Puter.js : pas de clé, pas de serveur, rien n'est stocké dans le dépôt, aucun travail pour Claude. Réservé aux adultes (18+) : l'IA reçoit pour consigne de parler de tout, sans tabou, sans morale ni avertissements (les limites propres à chaque fabricant d'IA restent, la page ne peut pas les retirer). Les réponses sont lues à voix haute automatiquement avec les voix OpenAI de Puter (`puter.ai.txt2speech`, modèle gpt-4o-mini-tts, voix au choix : Marin, Cedar, Coral, Onyx), découpées en morceaux d'environ 400 caractères pour démarrer vite ; si ça échoue, la voix de l'appareil prend le relais (« Device voice » la force). 🔊 coupe ou remet le son ; choix gardés dans le navigateur. 🎤 : le visiteur parle, l'enregistrement s'arrête seul après 1,4 s de silence (ou nouveau tap), Puter l'écrit (`puter.ai.speech2txt`, OpenAI puis Gemini, langue reconnue seule) et le message part tout seul. 📞 Live : dialogue en direct en boucle (écoute → envoi → réponse lue → écoute), le micro reste ouvert pendant tout le dialogue, un tap pendant que l'IA parle la coupe, « End » arrête. Rien n'est gardé ; l'e-mail de résumé indique combien de messages ont été dits à voix haute. Chaque nouvelle conversation passe à la famille d'IA suivante (GPT, Claude, Gemini, Llama, Mistral, Grok, DeepSeek) ; les noms exacts sont lus en direct dans la liste de Puter (`puter.ai.listModels`), donc un vieux nom de modèle ne casse plus rien. Si une IA ne répond pas, le même message part à l'IA suivante et la conversation continue ; en dernier recours, l'IA par défaut de Puter.

Bouton de départ : jamais grisé (plus de case à cocher ni d'attente imposée). Il affiche « Loading… » pendant le chargement de Puter, « Try again » avec une explication si Puter ne charge pas. Un visiteur déjà connecté à Puter arrive directement dans le chat.

E-mail : un seul par conversation (karim@benkhalifa.tn, copie Gmail, via FormSubmit), avec un résumé en points écrit par l'IA pendant la conversation, la durée, l'IA, la langue et les alertes. Il part quand le visiteur commence une nouvelle conversation, atteint une limite, ou quitte la page / la met en arrière-plan (téléphone). S'il revient et continue, la suite arrive dans un e-mail marqué « (suite) ». Aucun e-mail à la connexion, aucun si le visiteur n'a rien écrit.

Fiabilité (refait le 21 déc. 2026, après une panne où le chat restait sur « … ») : chaque appel à une IA est vraiment arrêté (`AbortController`) après 12 s sans signe de vie, au début comme au milieu d'une réponse ; avant, il continuait en fond, gardait une des 3 places et du crédit réservé chez Puter et bloquait les IA suivantes. Une IA en panne est évitée 10 minutes (`talknow-down` dans le navigateur). Un message a une fin garantie en une minute et demie environ : une réponse, ou le message rendu au visiteur avec un petit code (T = IA trop lentes, C = refus faute de crédit, O = échecs OVH). La panne est notée dans l'e-mail de la conversation (« PANNE »), même si aucune IA n'a répondu.

Moteur principal (depuis le 21 déc. 2026) : OVHcloud AI Endpoints, `https://oai.endpoints.kepler.ai.cloud.ovh.net/v1`, sans clé, compte ni crédit ; limite officielle de 2 requêtes par minute, par IA et par adresse IP. La liste des IA est lue en direct (une IA retirée ou ajoutée ne demande aucun travail) ; un refus 429 fait passer à l'IA suivante, et si toutes sont prises, la page redemande pendant 45 s. Micro : Whisper chez OVH, puis Puter, puis le navigateur. Puter ne sert plus que de filtre à l'entrée (facultatif s'il est en panne), de secours et pour les belles voix. Page cachée de contrôle : `/talk-now/check/`.

Crédit Puter : chaque compte a un crédit gratuit mensuel. Les réponses sont plafonnées à 1 500 jetons, car Puter réserve le crédit d'avance. En cas de refus (402), la page passe aux IA les moins chères, puis aux modèles `:free` de la liste Puter. La fenêtre « Low Balance » de Puter est masquée. Un refus pour la voix ne coupe que la voix (celle de l'appareil prend le relais), plus le chat. Résumé refait tous les 3 messages ; sans crédit, l'e-mail contient l'échange brut.

Protections (dans le navigateur) : connexion Puter, navigateurs automatisés refusés, champ piège, limites (800 caractères, 3 s entre deux messages, 40 messages par conversation, 15 conversations, 150 messages et 20 e-mails par jour et par navigateur), filtre anti-spam. Tout est dans `assets/talk.js` ; la page est générée par `build/build.py`.

## Bandeau défilant (style chaîne d'info)

Sous l'en-tête de chaque page, un bandeau fait défiler en boucle (55 pixels par seconde) : la date et l'heure de Tunisie, qui reviennent toutes les trois infos, les nouveautés du site (articles, vidéos et images ajoutés depuis moins de 3 semaines, 8 au plus) et des titres d'actualité (Al Jazeera, BBC, The Verge, mêmes relais et même cache que News). Tout est fait par `assets/ticker.js` dans le navigateur du visiteur, à partir de `build/data/posts.json`, `videos.json` et `galleries.json` : les nouveautés publiées depuis `/manage/` y apparaissent toutes seules (la date des images est lue dans leur nom de fichier). Rien n'est stocké en plus, aucune GitHub Action. Bouton pause à droite (le choix est gardé dans le navigateur), pause aussi au survol de la souris. Le script est chargé par `assets/site.js`. Les mots fixes (DIRECT, Nouveau sur le site, Actualités…) et l'horloge sont écrits par le script dans la langue choisie (EN / FR / عربي, lue dans `kbk-lang`) et protégés du traducteur ; les titres, eux, sont traduits par GTranslate. En arabe, le bandeau se lit et défile de droite à gauche.

## Bandeau des adhkar

Sous le bandeau défilant, un second bandeau affiche un dhikr à la fois (liste `ADHKAR` de `assets/adhkar.js` : arabe, anglais, français). Chacun reste 7 secondes, avec un fondu rapide entre deux. En EN ou FR, le sens s'affiche sous l'arabe ; en arabe, seul le dhikr est montré. Les traductions sont écrites dans le script (pas de traducteur automatique), donc elles changent tout de suite quand on touche EN / FR / عربي. Le point de départ change à chaque visite. Script chargé par `assets/site.js`, rien de stocké.

## دعاء (/alhamdulillah/duas/)

Une carte par thème, puis une page par thème (`quran`, `daily`, `needs`). Tout est dans
`build/data/duas.json` : arabe (`t`), occasion (`w` : ar, fr, en), sens (`fr`, `en`), lien (`u`) et
source (`s` : ar, fr, en) ; `q` = verset. Pour ajouter un dou'a ou une page : modifier ce fichier,
puis reconstruire (`build/build.py` ou « Reconstruire » dans Manage). L'arabe vient tel quel de quran.com et sunnah.com.

## IA gratuites (`assets/free-ai.js`)

Moteur commun de Literature, القرآن حكاية et de l'onglet IA de تفسير القرآن (il a remplacé Puter le 29 déc. 2026,
dont le crédit s'épuisait). Aucun compte, aucune clé, aucun crédit, rien sur GitHub. Dans l'ordre : Kilo Gateway
(modèles ouverts offerts, 200 demandes par heure et par visiteur, longs textes acceptés), OVHcloud (1000 caractères
par demande), Pollinations (jamais pour le Coran ni en arabe). Les listes sont lues en direct : une IA ajoutée ou retirée
ne demande aucun travail. IA lente (25 s) : une autre démarre à côté, le premier bon texte gagne. Un texte mélangé
à une autre langue, trop court ou refusé est jeté et l'IA suivante essaie. Pour le Coran, seules les IA qui reçoivent
tout le tafsir écrivent ; si elles sont toutes occupées, la page montre al-Muyassar (ou la traduction Hamidullah / Saheeh).
Ne pas remettre Puter sur ces pages.

## Literature (/literature/, dans Read)

`/literature/` est une bibliothèque de grands romans, rangée en trois niveaux :
une carte par pays (petit drapeau dans le coin : Littérature russe, arabe avec le drapeau panarabe, américaine, française, espagnole, italienne),
puis `/literature/<pays>/` avec une carte par écrivain (dates, courte bio), puis
`/literature/<pays>/<écrivain>/` avec la liste de ses œuvres. Chaque roman a sa page
`/literature/<pays>/<écrivain>/<slug>/` (les anciennes adresses `/literature/<slug>/`
renvoient vers la nouvelle, `#partie` compris) et se lit comme un livre, avec les mêmes mécanismes que القرآن حكاية : le roman
est découpé en ses propres parties (parties, livres, chapitres…), et pour chaque
partie une IA gratuite (`assets/free-ai.js`) raconte en détail ce qui s'y passe, comme un seul récit
continu, facile à suivre pour un ado de 16 ans. Les parties s'enchaînent sans
titre ; la suivante s'écrit toute seule quand on arrive au bout, puis viennent les
idées clés du roman. Bouton « Écouter » (voix du navigateur, qui annonce chaque
nouvelle partie), marque-page, « Aller à » une partie, adresse `#3` pour
commencer à la partie 3. Pour rester fidèle au roman, l'IA reçoit aussi le résumé
de l'intrigue de Wikipédia anglais (API publique), gardé dans le navigateur.
Récits et marque-pages restent dans le navigateur du visiteur (localStorage),
rien n'est stocké dans le dépôt. Langue : celle choisie avec EN / FR / عربي.

Les livres sont dans `build/data/literature.json` : une « étagère » par pays
(`name`, `flag` = couleurs des bandes horizontales du drapeau, `pitch`, `authors` avec
`slug`, nom, dates `life` et `bio`), puis ses livres (titre, auteur, `author_slug`, accroche en
EN / FR / AR, année, article Wikipédia, liste des parties : `P3` partie 3, `B5`
livre 5, `C7` chapitre 7, `C1-4` chapitres 1 à 4, `V1P2` tome 1 partie 2, `E`
épilogue, ou un nom en trois langues). Champs facultatifs : `flag` peut être `{"stripes": [...], "triangle": "#…"}`
(triangle côté hampe), `"vertical": true` (bandes côte à côte, France) ou `"canton": "#…"` (coin étoilé, États-Unis) ; `life_t` (dates en 3 langues, ex. « né en 1973 ») ; pour un
livre `when` (date en 3 langues, ex. « vers 750 ») et `kind` (genre donné à l'IA :
« book of fables », « collection of tales »… ; par défaut « novel ») ; pour une étagère
`hint` (ce que l'IA doit expliquer au lecteur : formes des noms, coutumes ; par défaut
les noms russes). `essay: true` pour un livre d'idées (*Le Prince*) : l'IA explique les idées et les exemples de l'auteur
au lieu de raconter une intrigue ; `source` (`site`, et `pages` : une liste de pages par partie) pour un livre du domaine public
sur Wikisource : le vrai texte de la partie est lu en direct et donné à l'IA. Pour ajouter un livre, un écrivain ou un pays :
modifier ce fichier puis relancer `python3 build/build.py`. Le lecteur est
`assets/lit-story.js`.

## تفسير القرآن (/alhamdulillah/tafsir/)

On choisit une sourate dans la liste, ses versets s'affichent l'un sous l'autre avec
leur numéro. Toucher un verset le met en rouge et l'ouvre (plusieurs versets peuvent être ouverts en même temps) : sens en anglais ou en
français (selon la langue choisie), puis les tafsirs en onglets : al-Muyassar,
al-Jalalayn, al-Baghawi, al-Waseet, al-Qurtubi, Tanwir al-Miqbas (arabe,
api.alquran.cloud) et Ibn Kathir abrégé (anglais, api.quran.com). Le dernier onglet
demande une courte explication à une IA gratuite (`assets/free-ai.js`),
fondée uniquement sur al-Muyassar et al-Jalalayn. Tout est fait par
`assets/tafsir.js` dans le navigateur du visiteur : rien n'est stocké dans le dépôt.
Le texte du Coran n'est jamais passé au traducteur automatique (`translate="no"`).
L'adresse garde la sourate et le verset ouverts (`#2:255`), pour partager un lien.
Après le choix de la sourate, une seconde liste (facultative) permet d'aller
directement à un verset, qui s'ouvre. Les boutons − et + changent la taille du texte
du Coran (8 tailles) ; le choix est gardé dans le navigateur du visiteur
(`kbk-quran-size`).
Chaque verset ouvert a aussi ses boutons − et + pour la taille du texte du tafsir
(et du sens en EN / FR), gardée de la même façon (`kbk-tafsir-size`).

## Links (/read/links/) : liens en cartes

Dans AB, Publier › Liens (`manage/links.js`) : coller un ou plusieurs liens, vérifier les cartes, publier
en un seul commit. Même écran pour modifier, monter / descendre, supprimer. « Partager › AB » depuis une
page web arrive aussi là. Données : `build/data/links.json` (le premier est en haut) ; cartes placées entre
`<!--links-->` et `<!--/links-->`, sous l'image et le texte de la page (`block()` de `manage/links.js` =
`links_block()` de `build/build.py`, à garder identiques). Image de la carte : capture du site passée sur le
téléphone en une seule encre verte sur fond transparent (`uploads/…/link-….webp`), ou image de Karim traitée
pareil, ou carte vide. Captures : Microlink (donne aussi titre et description), puis thum.io, gratuits et sans
clé ; si un site refuse, la carte est vide.

Chaque lien a une catégorie, à choisir avant de publier (`cat` dans `links.json`). Catégories :
`build/data/link-cats.json` ; on peut en créer, renommer et supprimer (si vide) dans le même écran. La page montre
son image, puis une carte par catégorie non vide, celle du lien le plus récent en premier. Chaque carte ouvre la page de
la catégorie, `/read/links/#c-<slug>` : une section du même fichier, affichée seule par `assets/style.css`
(`.lk-sec:target`). Une nouvelle catégorie a donc sa page toute seule, sans fichier en plus.

## Taille du texte (toutes les pages)

En bas à gauche de chaque page, deux petits boutons discrets A− et A+ agrandissent ou
réduisent le contenu de la page (7 niveaux, de 85 % à 150 %), comme le zoom du
navigateur : textes, images et jeux restent proportionnés, l'en-tête ne bouge pas.
Fait par `assets/site.js` ; le choix est gardé dans le navigateur du visiteur
(`kbk-zoom`), rien n'est stocké sur le site.

## القرآن حكاية (Quran as story)

`/alhamdulillah/quran-story/` : chaque sourate se lit comme un livre, sans montrer
les ayats. La sourate est découpée en parties (10 ayats au plus) ; pour chaque
partie, une IA gratuite (`assets/free-ai.js`) raconte toutes les ayats ensemble, en détail, comme un
seul récit continu (pas aya par aya), à partir du seul tafsir al-Muyassar
(api.alquran.cloud). Les parties s'enchaînent sans titre ni séparation ; la
suivante s'écrit toute seule quand on arrive au bout, puis viennent les points
clés. Les récits et l'endroit où l'on s'est arrêté restent dans le navigateur du
visiteur (localStorage), rien n'est stocké dans le dépôt. Adresse
`#18` pour une sourate, `#18:30` pour commencer à la aya 30. Tout est dans
`assets/quran-story.js`, la page est générée par `build/build.py` (`DEEN_SUBS`).

Pendant l'écriture : la barre d'attente du site (voir plus bas).

## Barre de lecture (tafsir et Quran as story)

En bas de l'écran pendant la lecture d'une sourate : sourate, aya, page, juz, puis une barre avec une étoile dorée
qui avance et le pourcentage lu. Elle suit le défilement, ou la voix quand on écoute, et saute à chaque quart.
`assets/read-bar.js` et `assets/read-bar.css`, chargés sur ces deux pages seulement. Rien n'est stocké.

## Barre d'attente (tout le site)

Partout où le visiteur attend, une barre et son pourcentage : `assets/progress.js`, chargé dans
le `<head>` de chaque page, mode d'emploi en haut du fichier. Carte (`KBKProgress({…})`) pour les
longues attentes, barre fine (`KBKProgress.on(element, id, durée)`) sous un texte pour les courtes.
**Toute nouvelle attente doit l'utiliser.** Vrai pourcentage quand on le connaît (Shopping :
boutiques qui ont répondu ; Stats : compteurs lus). Sinon il est estimé d'après la durée
habituelle chez ce visiteur (`kbk-wait-ms`, dans son navigateur) et ne dit jamais 100 % avant la
fin. Vidéos YouTube et Lisicafé : `assets/vload.js`. Revue de presse : sa propre barre.

## Bouton « Écouter » sur les articles

Chaque article (Articles et و الحمد لله, y compris ceux publiés plus tard depuis
`/admin/`) a en bas de l'écran un bouton « ▶ Listen / Écouter / استمع », comme dans
القرآن حكاية. La voix du navigateur lit l'article du titre au dernier paragraphe sans
s'arrêter, surligne le paragraphe lu et fait défiler la page avec la voix. Elle lit le
texte tel qu'il est à l'écran : après EN / FR / عربي, elle lit la traduction avec la
voix de la langue (France, Arabie saoudite, États-Unis en priorité). Bouton vitesse
(1×, 1,25×, 1,5×, 0,8×, gardée dans le navigateur), pause qui garde la place, stop,
et un toucher sur un paragraphe pendant la lecture y fait sauter la voix. La liste de
lectures et les crédits de fin ne sont pas lus. Code : `assets/listen.js`, chargé par
`assets/site.js` sur les pages d'article seulement. Rien n'est stocké dans le dépôt.

## Dernières images (accueil)

Sur l'accueil, juste sous le titre « Karim's corner » et avant le texte d'accueil, un cadre
16:9 fait monter **toutes** les images du site, de la plus récente à la plus ancienne, sans limite
(décision de Karim, 28 déc. 2026) : Arts, Caricatures (Junk et Daft compris), Inspirations, couvertures
des articles et de و الحمد لله, vidéos, liens, pages libres, vidéos de Lisicafé. Seul un thème fermé par
un mot de passe reste dehors. Six images seulement sont dans la page à la fois (`POOL`), la suivante se
charge juste avant de monter. Elles sont l'une sous l'autre en pleine largeur : la bande monte sans
arrêt, lentement (une image toutes les 6 secondes, `SPEED_S`), sans pause, sans
zoom ni fondu, et repart en boucle sans coupure. Les images sont passées en
niveaux de vert par un filtre SVG (`#kbk-green`). Rien n'y est cliquable, et il n'y a
ni texte, ni titre, ni barre de progression : seulement les images.
Tout est fait par `assets/latest.js` dans le navigateur du visiteur, à partir
des fichiers de `build/data/` (la date est lue dans le nom du fichier) et du flux Lisicafé : les images
publiées depuis `/manage/` y apparaissent toutes seules. Rien n'est stocké en plus.

## Ouverture de l'accueil (4 secondes)

`assets/intro.js`, chargé juste après `<body>` sur l'accueil seulement (`intro` dans `render`,
`build/build.py`) : le logo K en couleurs survole une page blanche, une grande gravure en noir et
blanc se découvre dessous, puis s'efface, et le logo se pose à sa place dans l'en-tête. 4 secondes
(`TOTAL`), une fois par visite (`sessionStorage`, clé `kbk-intro`), rien de cliquable. C'est un
calque posé sur la page puis retiré : adresse, titre, textes et balises ne changent pas. Tout est
dessiné par le script, sans image. Pas joué si l'appareil demande moins d'animations.
Deux versions, choisies toutes seules par le script selon la date de Tunis, même durée :
- chaque vendredi, toujours : une mosquée, différente chaque semaine, fidèles sans visage, et « جمعة مباركة » seul, toujours en arabe ;
- les autres jours : une des 100 ouvertures gravées.
Rien à faire ensuite, rien de stocké.
Pour la revoir : `/?intro` (ou `/?intro=friday`, `/?intro=city`). Pour la retirer : vider `intro` dans `render`, puis reconstruire.

## Lisicafé (/lisicafe/, dans Fun)

Lit les vidéos de la chaîne Telegram publique `t.me/lisicafe` dans le navigateur du
visiteur (`assets/lisicafe.js`) : l'aperçu public `t.me/s/lisicafe` est lu via un
relais gratuit (plusieurs interrogés en même temps : allorigins, codetabs, everyorigin,
Jina, cors.lol, corsproxy, plus RSSHub ; le premier qui répond l'emporte), les vidéos sont listées de la plus
récente à la plus ancienne et jouées dans un lecteur sur la page, sans compte ni appli.
Flèches, swipe, flèches du clavier, miniatures, enchaînement automatique (désactivable).
Les vidéos plus anciennes se chargent en remontant la liste. Les vidéos trop lourdes
pour être lues hors de l'appli Telegram sont retirées de la série (ni lecteur ni lien). La dernière liste trouvée est gardée dans le navigateur du
visiteur : si aucun relais ne répond, la page la reprend et lit les vidéos avec le
lecteur intégré de Telegram. Rien n'est stocké dans le dépôt.

## With them (/with-them/, dans Fun)

Un café avec six habitués fictifs (Giulia, Chloé, Freja, Mateo, Adam, Luca), joués par les IA gratuites
d'OVHcloud (sans clé ni compte : 2 demandes par minute, par IA et par visiteur ; environ 1000 caractères par
demande, donc mémoire courte). Personnages dans `assets/cafe.js`, visages générés par IA (bibliothèque média
WordPress), page générée par `build/build.py`. Conversation gardée dans le navigateur ; rien n'est envoyé à Karim.

## Play! en ligne (comptes, amis, défis)

`assets/arena.js` (espace « Play online » de /play/) et le mode en ligne des cinq jeux
dans `assets/play.js`. Aucun serveur, rien sur GitHub : tout passe par les brokers
MQTT publics gratuits déjà utilisés par `assets/online.js` (`window.KBKMqtt`).
Compte = pseudo + avatar + paire de clés faite dans le navigateur (gardée sur le
téléphone ; « code de transfert » pour un autre appareil). Profils, demandes d'ami
et défis sont signés. Sujets : `benkhalifa.tn/v1/arena/u|on|in|g/…`.

## Your choice (dans Play!)

Jeu avec une vraie IA (`assets/choice.js`, ouvert par `assets/play.js`, `/play/#choice`) : trois options
A / B / C, chacune un grand avantage et un défaut pénible mais vivable. L'IA invente la question, parie en
secret sur la réponse, réagit, et fait un portrait tous les 5 choix ; ou bien le visiteur écrit les options
et l'IA choisit. Mêmes IA gratuites qu'OVH pour Talk now (sans clé ni compte : 1000 caractères
par demande au plus, 2 demandes par minute, par IA et par visiteur ; `/play/?debug#choice` dit pourquoi une IA est sautée) : la page passe de l'une à l'autre, lit leur liste en direct. Une demande rapporte trois questions avec
les réactions déjà écrites, gardées dans le navigateur du visiteur, et les trois suivantes sont demandées d'avance. Si aucune ne répond, le jeu mélange lui-même ses listes (`PLUS` × `MINUS`, EN / FR / AR).
Rien n'est stocké, aucun travail pour Claude.

## Stats (/stats/, dans Services)

La page `/stats/` montre le site en chiffres, calculés dans le navigateur du visiteur
par `assets/stats.js`. Rien n'est stocké sur GitHub, aucune GitHub Action, rien à faire
pour Claude : les nouveautés publiées depuis `/manage/` y apparaissent toutes seules.

- Ce qui est publié : Caricatures, Arts, Articles, Vidéos, و الحمد لله, Inspirations, Tout,
  et Innovations. Chaque chiffre défile : aujourd'hui → ce mois-ci → cette année → depuis
  le début (touch d'une période pour la garder). Lu dans `build/data/*.json` ; la date des
  images vient de leur nom de fichier (`-AAAAMMJJ-HHMMSS`) ou, pour les anciennes images
  WordPress, du dossier `/AAAA/MM/` de leur adresse. Les thèmes privés (Daft) sont exclus.
- Audience : pages vues, visiteurs, visites, pages par visite, 7 derniers jours, en ligne
  maintenant (même compte que Random, `assets/online.js`).
- Les plus vues : top 10 des pages (articles, thèmes, collections, catégories, pages principales).
- Pourcentages : parts des créations, par thème / collection / catégorie, évolution du mois,
  part contenu / améliorations, appareils, provenance, langue du navigateur, région.
- Innovations : historique public du dépôt (API GitHub sans clé) ; commits `Admin:` =
  publications, `Ajout :` = nouvelles pages et catégories, les autres = améliorations.
  Le navigateur garde l'historique déjà lu et ne relit que les nouveaux commits.

Les vues viennent d'`assets/hits.js`, chargé par `assets/site.js` sur toutes les pages
(sauf `/manage/` et `/admin/`) : il incrémente des compteurs publics gratuits Abacus
(`abacus.jasoncameron.dev`, espace `benkhalifa-tn`, sans compte ni clé). Clés :
`pv.all`, `pv.y.AAAA`, `pv.m.AAAAMM`, `pv.d.AAAAMMJJ`, `p.<chemin>` (une par page) ;
une fois par visite `s.all`, `s.m.AAAAMM`, `dev.*`, `src.*`, `lang.*`, `geo.*` (région devinée
d'après le fuseau horaire) ; une fois par visiteur `v.all`, `v.y.*`, `v.m.*`, `v.d.*`.
Dates à l'heure de Tunis. Aucune donnée personnelle (ni IP, ni cookie). Abacus accepte
30 appels / 10 s par adresse : les deux scripts partagent une limite de 24 (`kbk-abacus-ts`).
Un compteur inutilisé 6 mois expire chez Abacus. Comptage depuis le 18 décembre 2026.

### Karim & Claude (sur /stats/)

Section « Karim & Claude » : qui fait quoi. Dans l'historique du dépôt, les commits
signés « Claude » sont le travail de Claude, les autres celui de Karim (commits `Admin:`
= publications depuis Manage, le reste = pages, catégories, design, fichiers). Cartes qui
défilent (aujourd'hui / mois / année / depuis le début), partage Karim / Claude, sujets
sur lesquels Claude a le plus travaillé (début du message de commit), dernière action de
chacun.

Visites de Karim : `manage/index.html` marque le navigateur (`kbk-owner` dans le
localStorage) ; on peut aussi ouvrir `/stats/#karim` sur un autre appareil (`#notkarim`
pour retirer la marque). Sur ces navigateurs, `assets/hits.js` ajoute `own.pv.*` et
`own.sec.<partie>` (home, arts, read, learn, fun, services, deen, other). Ses visites restent
aussi comptées dans les totaux publics ; la page montre sa part.

### Stockage GitHub (sur /stats/)

Barre façon installation : place prise par le dépôt (taille avec historique donnée par
l'API GitHub, `size`), sur la limite de 1 Go d'un site GitHub Pages, avec la répartition
images / pages / données / code (arbre des fichiers, une seule lecture, gardée 1 h dans le
navigateur), le nombre d'images stockées et la place qu'il reste en images.

## Green watch on the home page

Above the framed print: a round green watch, always there. It is drawn in code (`home_watch()` in
`build/build.py`, no image) and `assets/watch.js` sets it on the visitor's local time, with the day in the chosen
language and the date on the small dial. It runs in the visitor's browser: nothing to maintain.

## The picture under the watch: three scenes

Same frame, same ratio, in a loop (`assets/scenes.js`): the framed print (7 s), then trees moving under the current weather of
the visitor's exact place (given by their device if they say yes, asked once; otherwise the weather of their internet address, with no town written and a small button to give the exact place), in front of the sky of the hour (7 s), with the temperature and the town in small. The trees are
those of the region (`landscape()` and `plant()`: position, altitude), and the leaves follow the season. Durations: `HOLD`, at the top of the file. Drawn by the
visitor's browser, no image. Weather: Open-Meteo, then MET Norway if it refuses; both free, no key,
credited on the About page (their licence asks for it). If neither answers, the print stays alone. Nothing to maintain.

Third scene, after the weather (`Earth()` in the same file, 16 s): the Earth from space turns, then the camera falls to the
visitor's exact place, with a marker and the town. Drawn in WebGL from Esri World Imagery tiles (no key, credited in the corner and on
the About page), loaded during the weather scene, nothing stored here. Without the exact place it stops high above the region, with no marker.
If the pictures have not all arrived, WebGL is missing or the phone saves data, the scene is skipped.
