# Ben Khalifa's

Site statique de Karim Ben Khalifa.

Le site est généré par `python3 build/build.py` à partir de `build/data/`.

## Publier depuis le téléphone

La page privée `/admin/` (non liée au menu, non indexée) permet d'ajouter des
images dans Arts ou dans un thème de caricatures. Elle redimensionne l'image sur
le téléphone, puis envoie en un seul commit : l'image et sa miniature dans
`uploads/`, `build/data/galleries.json` et les pages de galerie mises à jour.
Elle s'ouvre avec une clé GitHub (fine-grained, accès « Contents : Read and
write » sur ce dépôt uniquement), gardée chiffrée sur le téléphone avec un mot
de passe.

Arts est rangé en collections (Palestine 🇵🇸, Orient & miniatures, Patterns & tiles,
Mediterranean, Cubism, Dada & pop, Retro posters, Classics revisited, Abstract,
Sketches), chacune avec sa page `/arts/<slug>/`, listées dans `ARTS_COLLECTIONS` de
`build/build.py`. La page Arts ne montre que les cartes des collections. Dans
`/admin/`, choisir une collection ajoute l'image dans sa page et met à jour sa
carte sur la page Arts.

## Articles (Blog et و الحمد لله)

Dans `/admin/`, l'onglet « Article » publie un article dans le Blog ou dans la
page و الحمد لله (`/alhamdulillah/`). Le texte s'écrit simplement : ligne vide
pour un nouveau paragraphe, `## ` pour un titre de partie, `> ` pour une
citation ou un verset, `- ` pour une liste, `**gras**`, `*italique*`,
`[texte](https://lien)`. L'arabe s'affiche de droite à gauche tout seul.

Les articles sont dans `build/data/posts.json` (champ `section` : `blog` ou
`deen`), leur texte dans `build/data/posts/<slug>.html` (et `.md` pour ceux
écrits depuis l'admin). `build/build.py` écrit aussi `build/data/shell.json`,
le modèle de page que l'admin remplit pour créer un article sans lancer Python.

Le Blog est rangé en catégories (Social, History, IT, Politics, Financial, Misc), listées
dans `BLOG_CATS` de `build/build.py`, chacune avec sa page `/articles/<slug>/`. La
page Blog ne montre que les cartes des catégories, avec une courte légende. Chaque
article de blog a un champ `category` dans `posts.json`, et l'admin demande la
catégorie. En haut des articles de blog : « Claude · Ideator: Karim Ben Khalifa ».

## Traduction (EN / FR / AR)

Les boutons EN, FR et عربي dans l'en-tête viennent du widget gratuit GTranslate,
ajouté par `assets/site.js` sur toutes les pages. La traduction est automatique
et se fait dans le navigateur du visiteur : rien n'est stocké dans le dépôt, et
les nouveaux articles sont traduits sans rien faire.
La langue d'origine de chaque page est devinée par `assets/site.js` : arabe si
le texte principal est surtout en arabe (articles de و الحمد لله), sinon anglais.

Textes écrits à la main dans les trois langues : le menu, le pied de page et les
textes fixes de و الحمد لله (page d'accueil en arabe, cartes, pages مقالات et
تفسير القرآن, liens en haut et en bas des articles). Ils portent les attributs
`data-t-en`, `data-t-fr`, `data-t-ar` (fonction `tr()` de `build/build.py`) et
changent tout de suite au toucher d'un bouton, sans attendre GTranslate, qui les
ignore (`translate="no"`). Le texte des articles, lui, reste traduit par GTranslate.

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

La bannière de `/random/` montre les heures de Tunis, Paris et New York (liste `CLOCKS` de `build/build.py`), calculées par `assets/clocks.js` avec l'horloge de l'appareil du visiteur et les fuseaux IANA (heure d'été comprise). Le cadran passe en sombre la nuit.

## Vidéos (YouTube)

La page `/videos/` montre une carte par vidéo YouTube (miniature, titre lien vers
YouTube, date), de la plus récente à la plus ancienne. Toucher la miniature lance
la vidéo sur place (lecteur youtube-nocookie, ajouté par `assets/site.js`). Les
Shorts s'affichent en vertical.

Les vidéos sont dans `build/data/videos.json` (`id`, `title`, `short`, `date`).
Dans `/admin/`, l'onglet « Vidéo » : coller le lien, le titre YouTube se remplit
tout seul (via noembed.com) quand c'est possible, puis publier. L'admin ajoute la
vidéo en tête de `videos.json` et sa carte en haut de `videos/index.html`.

## JUMP! (jump scares)

La page `/jump/` lance des jump scares plein écran pour adultes. Après un avertissement
(cris, flashs, 18 ans et plus) et le bouton « Enter if you dare » (le navigateur exige ce
toucher pour le son et le plein écran), une première frayeur arrive 7 à 15 secondes plus
tard, puis une nouvelle à un moment imprévisible dans chaque tranche de 2 minutes.
Avant chaque frayeur : montée de tension (drone grave, battements de cœur, lumière qui
vacille, silhouette dans le noir), un court silence, puis le visage plein écran avec le cri.
Entre deux : chuchotements, grincements, fausses alertes.

Rien n'est téléchargé ni stocké : `assets/jump.js` dessine tout sur un canvas (7 lieux :
couloir, fenêtre, escalier, forêt, porte, télé, cave ; 6 créatures : pale, skull, eyes,
grin, hollow, crawler ; couleurs, cadrage et effets tirés au hasard) et fabrique les sons
avec Web Audio. Chaque frayeur est donc nouvelle, sans GitHub ni Claude. Vibration sur
Android. Sortie : bouton ✕, touche Échap, ou retour (qui quitte le plein écran).
Pour ajouter un lieu ou une créature : listes `ENVS` / `MONSTERS` et leurs fonctions.

## Talk now (chat avec une IA)

La page `/talk-now/` permet de discuter gratuitement avec une IA via Puter.js (pas de clé, pas de serveur, rien n'est stocké sur le site). Chaque nouvelle conversation passe à l'IA suivante de la liste `MODELS` dans `assets/talk.js` (GPT, Claude, Gemini, Llama) ; si une IA plante, la page change d'IA toute seule. Le visiteur se connecte à Puter avant de discuter (anti-robots), avec en plus des limites (800 caractères, 3 s entre deux messages, 30 messages par conversation) et un champ piège. Karim reçoit deux sortes d'e-mails (karim@benkhalifa.tn, copie Gmail, via FormSubmit) : un quand quelqu'un se connecte au chat, et un par conversation avec le texte complet, tel quel, envoyé quand elle se termine (nouvelle conversation, IA en panne, limite atteinte, ou page fermée). Pas de résumé. Protections (toutes dans le navigateur, il n'y a pas de serveur) : connexion Puter après un vrai geste humain sur la page, navigateurs automatisés refusés, champ piège, limites (800 caractères, 4 s entre deux messages, 30 messages par conversation, 10 conversations, 120 messages et 15 e-mails par jour et par navigateur), filtre anti-spam (trop de liens, même message répété, touches tapées au hasard), et consignes à l'IA contre arnaques et demandes de données. Les tentatives bloquées apparaissent dans l'e-mail (« alertes »). Rien n'est stocké dans le dépôt. La page est générée par `build/build.py` ; `talk-now.html` à la racine redirige vers `/talk-now/`.

## Bandeau défilant (style chaîne d'info)

Sous l'en-tête de chaque page, un bandeau fait défiler en boucle (55 pixels par seconde) : la date et l'heure de Tunisie, qui reviennent toutes les trois infos, les nouveautés du site (articles, vidéos et images ajoutés depuis moins de 3 semaines, 8 au plus) et des titres d'actualité (Al Jazeera, BBC, The Verge, mêmes relais et même cache que News). Tout est fait par `assets/ticker.js` dans le navigateur du visiteur, à partir de `build/data/posts.json`, `videos.json` et `galleries.json` : les nouveautés publiées depuis `/admin/` y apparaissent toutes seules (la date des images est lue dans leur nom de fichier). Rien n'est stocké en plus, aucune GitHub Action. Bouton pause à droite (le choix est gardé dans le navigateur), pause aussi au survol de la souris. Le script est chargé par `assets/site.js`. Les mots fixes (DIRECT, Nouveau sur le site, Actualités…) et l'horloge sont écrits par le script dans la langue choisie (EN / FR / عربي, lue dans `kbk-lang`) et protégés du traducteur ; les titres, eux, sont traduits par GTranslate. En arabe, le bandeau se lit et défile de droite à gauche.

## Bandeau des adhkar

Sous le bandeau défilant, un second bandeau affiche un dhikr à la fois (liste `ADHKAR` de `assets/adhkar.js` : arabe, anglais, français). Chacun reste 7 secondes, avec un fondu rapide entre deux. En EN ou FR, le sens s'affiche sous l'arabe ; en arabe, seul le dhikr est montré. Les traductions sont écrites dans le script (pas de traducteur automatique), donc elles changent tout de suite quand on touche EN / FR / عربي. Le point de départ change à chaque visite. Script chargé par `assets/site.js`, rien de stocké.

## تفسير القرآن (/alhamdulillah/tafsir/)

On choisit une sourate dans la liste, ses versets s'affichent l'un sous l'autre avec
leur numéro. Toucher un verset le met en rouge et l'ouvre (plusieurs versets peuvent être ouverts en même temps) : sens en anglais ou en
français (selon la langue choisie), puis les tafsirs en onglets : al-Muyassar,
al-Jalalayn, al-Baghawi, al-Waseet, al-Qurtubi, Tanwir al-Miqbas (arabe,
api.alquran.cloud) et Ibn Kathir abrégé (anglais, api.quran.com). Le dernier onglet
demande une courte explication à une IA (Puter.js, connexion Puter gratuite),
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

## Taille du texte (toutes les pages)

En bas à gauche de chaque page, deux petits boutons discrets A− et A+ agrandissent ou
réduisent le contenu de la page (7 niveaux, de 85 % à 150 %), comme le zoom du
navigateur : textes, images et jeux restent proportionnés, l'en-tête ne bouge pas.
Fait par `assets/site.js` ; le choix est gardé dans le navigateur du visiteur
(`kbk-zoom`), rien n'est stocké sur le site.
