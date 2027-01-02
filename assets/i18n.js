// EN / FR / عربي: the site's own language engine (replaces the GTranslate widget since December 2026).
//
// Tap a button → the whole page changes at once, without reloading. Where a text comes from, in this order:
//   1. UI below: titles, buttons and short texts written by hand in the three languages;
//   2. the ready-made dictionaries, prepared by a free robot after each publication
//      (.github/workflows/translations.yml → branch "translations", one commit, replaced each time);
//   3. for anything newer than the robot (live headlines, games, a post from a minute ago): Google's free
//      translator, asked in the background, and the answer kept in this browser.
// Originals are kept in memory, so going back to EN is instant too. Content added later by a script is
// caught by a MutationObserver. Left alone: translate="no", .notranslate, data-t-* (written in 3 languages),
// and Arabic quotes inside an English or French page.
(function () {
  'use strict';
  var LANGS = ['en', 'fr', 'ar'];
  var BASE = 'https://raw.githubusercontent.com/kbk93/kbk93.github.io/translations/';
  var SEED = window.__I18N_SEED;             // only set by the robot (build/translate_site.py)
  var root = document.documentElement;
  var main = document.querySelector('main');

  // ---------- 1. Written by hand: [English, French, Arabic]. "#" is any number. A line with
  // English only is a name, the same in every language. ----------
  var UI = [
    // names
    ['Karim Ben Khalifa', 'Karim Ben Khalifa', 'كريم بن خليفة'], ['Karim', 'Karim', 'كريم'], ['Mehdi Ben Khalifa', 'Mehdi Ben Khalifa', 'مهدي بن خليفة'],
    ['Ben Khalifa\'s'], ['KBK Architecture'], ['Lisicafé'], ['TechCrunch'], ['The Verge'], ['Ars Technica'], ['NASA'], ['Smithsonian Magazine'],
    ['Atlas Obscura'], ['BBC News'], ['UNO'], ['Ludo'], ['Revit'], ['SketchUp'], ['AutoCAD'], ['Photoshop'], ['Marin'], ['Cedar'], ['Coral'], ['Onyx'],
    ['Al Jazeera', 'Al Jazeera', 'الجزيرة'], ['Al Mayadeen', 'Al Mayadeen', 'الميادين'], ['Tunis', 'Tunis', 'تونس'], ['Tunisia', 'Tunisie', 'تونس'],
    ['Karim\'s corner', 'Le coin de Karim', 'ركن كريم'],
    // the tarot series in Cubism (2 January 2027): names of the cards, captions
    ['The Magician', 'Le Bateleur', 'الساحر'], ['Tarot I, The Magician. Every card is up in the air, and so is the answer.', 'Tarot I, Le Bateleur. Toutes les cartes sont en l\'air, la réponse aussi.', 'تاروت 1، الساحر. كل الأوراق في الهواء، والجواب معها.'],
    ['The High Priestess', 'La Papesse', 'الكاهنة'], ['Tarot II, The High Priestess. She knows, and she\'ll let you wonder.', 'Tarot II, La Papesse. Elle sait, et elle te laisse chercher.', 'تاروت 2، الكاهنة. هي تعرف، وستتركك تتساءل.'],
    ['The Star', 'L\'Étoile', 'النجمة'], ['Tarot XVII, The Star. Hope, with candles.', 'Tarot XVII, L\'Étoile. L\'espoir, avec des bougies.', 'تاروت 17، النجمة. الأمل، ومعه شموع.'],
    ['The Moon', 'La Lune', 'القمر'], ['Tarot XVIII, The Moon. Nothing is clear, but it\'s nicely lit.', 'Tarot XVIII, La Lune. Rien n\'est clair, mais c\'est bien éclairé.', 'تاروت 18، القمر. لا شيء واضح، لكن الإضاءة جميلة.'],
    ['Wheel of Fortune', 'La Roue de Fortune', 'عجلة الحظ'], ['Tarot X, Wheel of Fortune. It turns, even from the sofa.', 'Tarot X, La Roue de Fortune. Elle tourne, même depuis le canapé.', 'تاروت 10، عجلة الحظ. تدور حتى من فوق الأريكة.'],
    ['The Tower', 'La Maison Dieu', 'البرج'], ['Tarot XVI, The Tower. Lightning expected, high five included.', 'Tarot XVI, La Maison Dieu. Orage prévu, tope-là compris.', 'تاروت 16، البرج. صواعق متوقعة، مع ضربة كف.'],
    ['Judgement', 'Le Jugement', 'الحساب'], ['Tarot XX, Judgement. One card, two critics.', 'Tarot XX, Le Jugement. Une carte, deux critiques.', 'تاروت 20، الحساب. ورقة واحدة وناقدان.'],
    ['The Hanged Man', 'Le Pendu', 'المعلَّق'], ['Tarot XII, The Hanged Man. Same world, other way up.', 'Tarot XII, Le Pendu. Le même monde, à l\'envers.', 'تاروت 12، المعلَّق. العالم نفسه، لكن بالمقلوب.'],
    ['The Lovers', 'L\'Amoureux', 'العاشقان'], ['Tarot VI, The Lovers. Two coffees, one bad card.', 'Tarot VI, L\'Amoureux. Deux cafés, une mauvaise carte.', 'تاروت 6، العاشقان. قهوتان وورقة سيئة.'],
    ['The Devil', 'Le Diable', 'الشيطان'], ['Tarot XV, The Devil. Always happy to shake on it.', 'Tarot XV, Le Diable. Toujours prêt à toper.', 'تاروت 15، الشيطان. جاهز دائمًا لعقد الصفقة.'],
    ['The Fool', 'Le Mat', 'المجنون'], ['Tarot 0, The Fool. The cards are blank. Jump anyway.', 'Tarot 0, Le Mat. Les cartes sont vierges. Saute quand même.', 'تاروت 0، المجنون. الأوراق بيضاء. اقفز على أي حال.'],
    // … and their notes
    ['In the old decks he was a street conjuror with a few cups on a folding table. Here the cards float above her head, which is more than he ever managed. The red one has plenty of advice. He isn\'t the one paying for the reading.', 'Dans les vieux jeux, c\'était un prestidigitateur de rue, avec quelques gobelets sur une table pliante. Ici les cartes flottent au-dessus de sa tête, il n\'a jamais fait aussi bien. Le rouge a plein de conseils à donner. Ce n\'est pas lui qui paie la séance.', 'في الأوراق القديمة كان حاويًا في الشارع، أمامه بضعة أكواب على طاولة قابلة للطي. هنا تطفو الأوراق فوق رأسها، وهذا أكثر مما نجح فيه يومًا. الأحمر عنده نصائح كثيرة، لكنه ليس من يدفع ثمن الجلسة.'],
    ['On the card she sits with a book and keeps quiet about what\'s in it. Here is one thing she could have mentioned: tarot was an ordinary card game for about three centuries before anyone asked it about the future. The grey visitor is making his big entrance for nothing. She hasn\'t even put her cards down.', 'Sur la carte, elle est assise avec un livre et ne dit rien de ce qu\'il contient. Elle aurait pu signaler une chose : pendant environ trois siècles, le tarot a été un simple jeu de cartes, avant qu\'on lui demande l\'avenir. Le visiteur gris soigne son entrée pour rien. Elle n\'a même pas posé ses cartes.', 'على الورقة تجلس ومعها كتاب، ولا تقول شيئًا عمّا فيه. كان بإمكانها أن تذكر أمرًا واحدًا: ظل التاروت لعبة ورق عادية نحو ثلاثة قرون قبل أن يسأله أحد عن المستقبل. الزائر الرمادي يستعرض دخوله بلا فائدة، فهي لم تضع أوراقها حتى.'],
    ['The Star comes right after the Tower, the calm card after the disaster. She\'s holding it up like good exam results, and two small devils are dancing as if they had helped. Three lit candles among that much paper: the only safe prediction here is a fire.', 'L\'Étoile arrive juste après la Maison Dieu : la carte calme après la catastrophe. Elle la brandit comme un bon bulletin, et deux petits diables dansent comme s\'ils avaient aidé. Trois bougies allumées au milieu de tout ce papier : la seule prédiction sûre ici, c\'est l\'incendie.', 'تأتي النجمة بعد البرج مباشرة، الورقة الهادئة بعد الكارثة. ترفعها كأنها نتيجة امتحان جيدة، وشيطانان صغيران يرقصان كأنهما ساعداها. ثلاث شموع مشتعلة وسط كل هذا الورق: التوقع الوحيد المضمون هنا هو الحريق.'],
    ['This is the card of things seen badly at night. Here the moon has moved into a crystal ball, which doesn\'t help. Nine cards on the table, one ball, and a cup on its way in case the first two disagree.', 'C\'est la carte de ce qu\'on voit mal la nuit. Ici la lune s\'est installée dans une boule de cristal, ce qui n\'arrange rien. Neuf cartes sur la table, une boule, et une tasse qui arrive au cas où les deux premières ne seraient pas d\'accord.', 'هذه ورقة الأشياء التي لا نراها جيدًا في الليل. هنا انتقل القمر إلى كرة بلورية، وهذا لا يساعد. تسع أوراق على الطاولة، وكرة، وفنجان في الطريق إن لم تتفق الأوراق مع الكرة.'],
    ['Number ten is the wheel: whoever is at the top goes down, and the other way round. The red one already has his feet in the air, so he knows where he stands. She drew it lying on the sofa, which is a comfortable place to wait for luck to change.', 'Le numéro dix, c\'est la roue : celui qui est en haut descend, et inversement. Le rouge a déjà les pieds en l\'air, il sait à quoi s\'en tenir. Elle l\'a tirée allongée sur le canapé, un endroit confortable pour attendre que la chance tourne.', 'رقم عشرة هو العجلة: من كان في الأعلى ينزل، والعكس. الأحمر قدماه في الهواء أصلًا، فهو يعرف أين يقف. أما هي فسحبتها مستلقية على الأريكة، وهو مكان مريح لانتظار أن يتغير الحظ.'],
    ['Lightning, a roof coming off and two people falling out: nobody hopes to draw this one. These two have lightning all over the wall and are celebrating anyway. The hourglass isn\'t impressed. It has seen high fives before.', 'La foudre, un toit qui saute et deux personnes qui tombent : personne n\'espère tirer celle-là. Ces deux-là ont des éclairs plein le mur et fêtent ça quand même. Le sablier n\'est pas impressionné. Des tope-là, il en a vu d\'autres.', 'صاعقة وسقف يطير وشخصان يسقطان: لا أحد يتمنى أن يسحب هذه الورقة. هذان الاثنان خلفهما البرق على الجدار كله، ومع ذلك يحتفلان. الساعة الرملية غير منبهرة، فقد رأت ضربات كف كثيرة من قبل.'],
    ['He has one card to turn over and two people standing behind him with opinions. Anyone who has drawn a plan with the client looking over their shoulder knows this card by heart. The verdict is usually that it was better before.', 'Il a une carte à retourner et, derrière lui, deux personnes qui ont un avis. Quiconque a dessiné un plan avec le client par-dessus l\'épaule connaît cette carte par cœur. Le verdict, en général : c\'était mieux avant.', 'لديه ورقة واحدة يقلبها، وخلفه اثنان لكل منهما رأي. من رسم يومًا مخططًا والزبون ينظر من فوق كتفه يحفظ هذه الورقة عن ظهر قلب. والحكم في العادة: كان أفضل من قبل.'],
    ['On the card he hangs by one foot and looks perfectly calm about it. The green one has understood the idea and does it on his hands. Upside down is a position like any other, as long as somebody else picks up the cards.', 'Sur la carte, il pend par un pied et n\'a pas l\'air de s\'en faire. Le vert a compris le principe et le fait sur les mains. La tête en bas est une position comme une autre, tant que quelqu\'un d\'autre ramasse les cartes.', 'على الورقة يتدلى من قدم واحدة ويبدو هادئًا تمامًا. الأخضر فهم الفكرة ويطبقها على يديه. الوقوف بالمقلوب وضعية كغيرها، ما دام شخص آخر سيجمع الأوراق.'],
    ['She drew the Devil, he\'s showing a diamond, and the speech bubble says it\'s going well. In the old French decks the lover stands between two women and can\'t decide. Here the only hesitation is about the last biscuit.', 'Elle a tiré le Diable, il montre un carreau, et la bulle dit que tout se passe bien. Dans les vieux tarots français, l\'amoureux est entre deux femmes et n\'arrive pas à choisir. Ici, la seule hésitation concerne le dernier biscuit.', 'هي سحبت الشيطان، وهو يُظهر ورقة ديناري، والفقاعة تقول إن الأمور بخير. في أوراق التاروت الفرنسية القديمة يقف العاشق بين امرأتين ولا يستطيع أن يقرر. هنا التردد الوحيد هو على آخر قطعة بسكويت.'],
    ['On the card he keeps two people on a chain. This one offers a high five, which is cheaper and works better. The coins are on the table, the sand is running, and nobody has read the contract.', 'Sur la carte, il tient deux personnes à la chaîne. Celui-ci propose un tope-là, c\'est moins cher et ça marche mieux. Les pièces sont sur la table, le sable coule, et personne n\'a lu le contrat.', 'على الورقة يُبقي شخصين مقيدين بسلسلة. هذا يعرض ضربة كف، وهي أرخص وأنجح. النقود على الطاولة، والرمل ينزل، ولم يقرأ أحد العقد.'],
    ['He has no number, or zero, depending on the deck, and he walks along looking at the sky. All the cards flying here are blank. It\'s the most honest reading of the series: nobody knows.', 'Il n\'a pas de numéro, ou bien zéro, selon les jeux, et il marche en regardant le ciel. Toutes les cartes qui volent ici sont vierges. C\'est la lecture la plus honnête de la série : personne ne sait.', 'ليس له رقم، أو رقمه صفر، بحسب مجموعة الأوراق، ويمشي وهو ينظر إلى السماء. كل الأوراق التي تطير هنا بيضاء. إنها أصدق قراءة في السلسلة: لا أحد يعلم.'],
    // themes, sections, categories
    ['Arts', 'Arts', 'فنون'], ['Read', 'Lire', 'اقرأ'], ['Learn', 'Apprendre', 'تعلّم'], ['Fun', 'Détente', 'ترفيه'], ['Services', 'Services', 'خدمات'], ['Home', 'Accueil', 'الرئيسية'],
    ['Artworks', 'Œuvres', 'أعمال فنية'], ['Caricatures', 'Caricatures', 'كاريكاتير'], ['Inspirations', 'Inspirations', 'إلهام'], ['Videos', 'Vidéos', 'فيديوهات'], ['My videos', 'Mes vidéos', 'فيديوهاتي'],
    ['Articles', 'Articles', 'مقالات'], ['Literature', 'Littérature', 'أدب'], ['News', 'Actualités', 'أخبار'], ['Links', 'Liens', 'روابط'], ['Time map', 'Carte du temps', 'خريطة الزمن'], ['Your psychology', 'Ta psychologie', 'نفسيتك'],
    ['Museum', 'Museum', 'المتحف'], ['Enter the museum', 'Entrer au musée', 'ادخل المتحف'],
    ['Karim\'s artworks framed and hung in the rooms of a museum, one room per collection, and his caricatures as press clippings.', 'Les œuvres de Karim, encadrées et accrochées dans les salles d\'un musée, une salle par collection, et ses caricatures en coupures de presse.', 'أعمال كريم مؤطّرة ومعلّقة في قاعات متحف، قاعة لكل مجموعة، ورسومه الكاريكاتيرية في قصاصات صحفية.'],
    ['Press review', 'Revue de presse', 'جولة الصحافة'], ['Read the press', 'Lire la presse', 'اقرأ الصحافة'],
    ['The news of the day in pictures, straight from the press: tech, AI, financial rigour, Islam, world news, Palestine, graphic arts, architecture and 5 cartoons.', 'Les nouvelles du jour en images, directement depuis la presse : tech, AI, rigueur financière, islam, actualités, Palestine, arts graphiques, architecture et 5 caricatures.', 'أخبار اليوم بالصور، مباشرة من الصحافة: التقنية والذكاء الاصطناعي والانضباط المالي والإسلام وأخبار العالم وفلسطين وفنون الغرافيك والعمارة و5 رسوم كاريكاتير.'],
    ['With them', 'Avec eux', 'معهم'], ['Play!', 'Jouer !', 'العب!'], ['Play', 'Jouer', 'العب'], ['Random', 'Au hasard', 'عشوائي'], ['Stats', 'Statistiques', 'إحصائيات'],
    ['Talk now', 'Discuter', 'تحدّث الآن'], ['Teaching', 'Cours', 'دروس'], ['Shopping', 'Shopping', 'تسوّق'], ['Websites', 'Sites web', 'مواقع ويب'], ['Web design', 'Création de sites', 'تصميم مواقع'],
    ['About', 'À propos', 'نبذة'], ['Contact', 'Contact', 'اتصل'], ['Architecture', 'Architecture', 'عمارة'], ['Politics', 'Politique', 'سياسة'], ['Funny', 'Drôle', 'طرائف'],
    ['Misc', 'Divers', 'متفرقات'], ['Miscellaneous', 'Divers', 'متفرقات'], ['Social', 'Société', 'مجتمع'], ['IT', 'Informatique', 'معلوماتية'], ['Work', 'Travail', 'عمل'], ['Huh!', 'Hein ?!', 'ماذا؟!'],
    ['Junk', 'Bric-à-brac', 'خردة'], ['Daft', 'Loufoque', 'سخافات'], ['Intimate', 'Intime', 'خاص'], ['Archive', 'Archives', 'أرشيف'], ['History', 'Histoire', 'تاريخ'], ['Financial', 'Finance', 'مال'],
    ['Islam', 'Islam', 'إسلام'], ['Logics', 'Logique', 'منطق'], ['Shorties', 'En bref', 'باختصار'], ['By Karim', 'Par Karim', 'بقلم كريم'], ['Tech', 'Tech', 'تقنية'], ['Artsy', 'Artistique', 'فنّي'], ['Posters', 'Affiches', 'ملصقات'],
    ['Feminine', 'Féminin', 'أنثوي'], ['Palestine 🇵🇸', 'Palestine 🇵🇸', 'فلسطين 🇵🇸'], ['Palestine', 'Palestine', 'فلسطين'], ['Orient & miniatures', 'Orient et miniatures', 'الشرق والمنمنمات'],
    ['Patterns & tiles', 'Motifs et carreaux', 'زخارف وبلاط'], ['Mediterranean', 'Méditerranée', 'المتوسط'], ['Cubism', 'Cubisme', 'تكعيبية'], ['Dada & pop', 'Dada et pop', 'دادا وبوب'],
    ['Retro posters', 'Affiches rétro', 'ملصقات قديمة الطراز'], ['Classics revisited', 'Classiques revisités', 'كلاسيكيات بروح جديدة'], ['Abstract', 'Abstrait', 'تجريد'], ['Sketches', 'Croquis', 'رسوم سريعة'],
    ['Archidiary', 'Archidiary', 'يوميات معماري'], ['Cards', 'Cartes', 'بطاقات'], ['Cards.', 'Des cartes.', 'بطاقات.'], ['Collections', 'Collections', 'مجموعات'],
    // buttons
    ['Open', 'Ouvrir', 'افتح'], ['Open Arts', 'Voir les arts', 'ادخل إلى الفنون'], ['Start reading', 'Commencer à lire', 'ابدأ القراءة'], ['Start learning', 'Commencer à apprendre', 'ابدأ التعلّم'], ['Have fun', 'S\'amuser', 'استمتع'], ['See the services', 'Voir les services', 'شاهد الخدمات'],
    ['See the caricatures', 'Voir les caricatures', 'شاهد الكاريكاتير'], ['See the inspirations', 'Voir les inspirations', 'شاهد الإلهام'], ['See the collections', 'Voir les collections', 'شاهد المجموعات'],
    ['Watch the videos', 'Regarder les vidéos', 'شاهد الفيديوهات'], ['Open the map', 'Ouvrir la carte', 'افتح الخريطة'], ['Read the articles', 'Lire les articles', 'اقرأ المقالات'], ['Open the library', 'Ouvrir la bibliothèque', 'افتح المكتبة'],
    ['Read the news', 'Lire les actualités', 'اقرأ الأخبار'], ['Sit down', 'S\'asseoir', 'تفضّل بالجلوس'], ['Watch', 'Regarder', 'شاهد'], ['Pick a game', 'Choisir un jeu', 'اختر لعبة'], ['Try your luck', 'Tenter sa chance', 'جرّب حظك'],
    ['See the stats', 'Voir les statistiques', 'شاهد الإحصائيات'], ['Start talking', 'Commencer à discuter', 'ابدأ الحديث'], ['Ask for lessons', 'Demander des cours', 'اطلب دروسًا'], ['Find a product', 'Trouver un produit', 'ابحث عن منتج'],
    ['← All categories', '← Toutes les catégories', '← كل الفئات'], ['← All themes', '← Tous les thèmes', '← كل المواضيع'], ['← All collections', '← Toutes les collections', '← كل المجموعات'], ['More caricatures', 'Autres caricatures', 'كاريكاتير آخر'], ['More inspirations', 'Autres inspirations', 'إلهام آخر'],
    ['More news', 'Autres actualités', 'أخبار أخرى'], ['All domains', 'Tous les domaines', 'كل المجالات'], ['Coming soon', 'Bientôt', 'قريبًا'], ['Email Karim', 'Écrire à Karim', 'راسل كريم'], ['Email Mehdi', 'Écrire à Mehdi', 'راسل مهدي'],
    ['Contact Mehdi', 'Contacter Mehdi', 'تواصل مع مهدي'], ['Search', 'Rechercher', 'ابحث'], ['Send', 'Envoyer', 'أرسل'], ['End', 'Terminer', 'إنهاء'], ['New chat', 'Nouvelle discussion', 'محادثة جديدة'], ['📞 Live', '📞 En direct', '📞 مباشر'],
    ['🎙️ Listening…', '🎙️ J\'écoute…', '🎙️ أستمع…'], ['Device voice', 'Voix de l\'appareil', 'صوت الجهاز'], ['Loading…', 'Chargement…', 'جارٍ التحميل…'], ['Loading headlines…', 'Chargement des titres…', 'جارٍ تحميل العناوين…'],
    ['Sign in and start', 'Se connecter et commencer', 'سجّل الدخول وابدأ'], ['Send my request', 'Envoyer ma demande', 'أرسل طلبي'], ['Let them talk', 'Les laisser parler', 'دعهم يتحدثون'], ['New table', 'Nouvelle table', 'طاولة جديدة'],
    ['I\'m # or over, let me in', 'J\'ai {0} ans ou plus, j\'entre', 'عمري {0} سنة أو أكثر، دعني أدخل'], ['Menu', 'Menu', 'القائمة'], ['Close', 'Fermer', 'إغلاق'], ['Previous', 'Précédent', 'السابق'], ['Next', 'Suivant', 'التالي'],
    // video themes
    ['Sketches, odd ideas and absurdities.', 'Des sketchs, des idées bizarres et des absurdités.', 'مشاهد ساخرة وأفكار غريبة وعبث.'],
    ['AI, software and the habits they change.', 'AI, logiciels, et les habitudes qu\'ils changent.', 'الذكاء الاصطناعي والبرامج والعادات التي تغيّرها.'],
    ['Old stories and clichés, told in a minute.', 'De vieilles histoires et des clichés, racontés en une minute.', 'حكايات قديمة وأفكار شائعة، تُروى في دقيقة.'],
    ['Payday, cards and credit, and what they really cost.', 'Le jour de paie, les cartes et le crédit, et ce qu\'ils coûtent vraiment.', 'يوم الراتب والبطاقات والقروض، وكلفتها الحقيقية.'],
    ['Palestine, power and current events.', 'La Palestine, le pouvoir et l\'actualité.', 'فلسطين والسلطة وأحداث الساعة.'],
    ['Everything that doesn\'t fit in one theme.', 'Tout ce qui n\'entre pas dans un seul thème.', 'كل ما لا يندرج تحت موضوع واحد.'],
    ['Karim\'s YouTube videos, generated by AI from his ideas, sorted by theme.', 'Les vidéos YouTube de Karim, générées par IA à partir de ses idées, rangées par thème.', 'فيديوهات كريم على يوتيوب، مولّدة بالذكاء الاصطناعي من أفكاره، مرتّبة حسب الموضوع.'],
    ['Pick one to watch.', 'Choisissez-en un.', 'اختر واحدًا للمشاهدة.'],
    ['Tap a video to play it here, or its title to open it on YouTube.', 'Touchez une vidéo pour la lire ici, ou son titre pour l\'ouvrir sur YouTube.', 'المس أي فيديو لتشغيله هنا، أو عنوانه لفتحه على يوتيوب.'],
    // recurring sentences
    ['AI-generated from Karim\'s ideas, newest first.', 'Générées par IA à partir des idées de Karim, les plus récentes d\'abord.', 'مولّدة بالذكاء الاصطناعي من أفكار كريم، الأحدث أولًا.'],
    ['Newest first.', 'Les plus récentes d\'abord.', 'الأحدث أولًا.'],
    ['Tap any image to open it full screen, then swipe or use the arrows to browse.', 'Touchez une image pour l\'ouvrir en plein écran, puis glissez ou utilisez les flèches.', 'المس أي صورة لفتحها بملء الشاشة، ثم اسحب أو استعمل الأسهم للتصفح.'],
    ['Tap any caricature to open it full screen, then swipe or use the arrows.', 'Touchez une caricature pour l\'ouvrir en plein écran, puis glissez ou utilisez les flèches.', 'المس أي كاريكاتير لفتحه بملء الشاشة، ثم اسحب أو استعمل الأسهم.'],
    ['Very daft, btw.', 'Vraiment loufoque, au passage.', 'سخيفة جدًا، بالمناسبة.'], ['You know...', 'Vous voyez...', 'أنتم تعرفون...'],
    ['Pick one to browse.', 'Choisissez-en une.', 'اختر واحدة لتتصفحها.'], ['Pick one to read.', 'Choisissez-en un.', 'اختر واحدًا لتقرأه.'], ['Pick a theme.', 'Choisissez un thème.', 'اختر موضوعًا.'],
    ['This is Karim Ben Khalifa\'s site: his arts, caricatures, videos and articles, plus a few games and tools.', 'Voici le site de Karim Ben Khalifa : ses créations, ses caricatures, ses vidéos et ses articles, plus quelques jeux et outils.', 'هذا موقع كريم بن خليفة: أعماله الفنية ورسومه الكاريكاتيرية وفيديوهاته ومقالاته، مع بعض الألعاب والأدوات.'],
    ['Karim\'s creations, all generated by AI from his ideas: artworks, caricatures and videos.', 'Les créations de Karim, toutes générées par IA à partir de ses idées : œuvres, caricatures et vidéos.', 'إبداعات كريم، كلها مولّدة بالذكاء الاصطناعي من أفكاره: أعمال فنية وكاريكاتير وفيديوهات.'],
    ['Plus inspirations, images by others found online.', 'Et des inspirations, images d\'autres auteurs trouvées en ligne.', 'إضافة إلى قسم «إلهام»: صور لآخرين عُثر عليها على الإنترنت.'],
    ['Articles written by AI from Karim\'s ideas, great novels told as stories, and live headlines from around the world.', 'Des articles écrits par IA à partir des idées de Karim, de grands romans racontés comme des histoires et les titres de l\'actualité mondiale en direct.', 'مقالات كتبها الذكاء الاصطناعي من أفكار كريم، وروايات عظيمة تُروى كحكايات، وعناوين مباشرة من أنحاء العالم.'],
    ['Writing about our deen, a tafsir of the Quran and the Quran told as a story, as a thank-you to Allah for His mercy.', 'Des écrits sur notre religion, un tafsir du Coran et le Coran raconté comme une histoire, en remerciement à Allah pour Sa miséricorde.', 'كتابات عن ديننا، وتفسير للقرآن، والقرآن حكاية، شكرًا لله على رحمته.'],
    ['A surprise every # minutes, games to play, the Lisicafé videos and a café table to chat at, right on the page.', 'Une surprise toutes les {0} minutes, des jeux, les vidéos de Lisicafé et une table de café pour discuter, directement sur la page.', 'مفاجأة كل {0} دقائق، وألعاب، وفيديوهات Lisicafé، وطاولة مقهى للدردشة، كل ذلك في الصفحة نفسها.'],
    ['Free AI chat, a search across Tunisian online shops, websites built from scratch, and the site\'s live stats.', 'Une discussion gratuite avec une IA, une recherche dans les boutiques en ligne tunisiennes, des sites web créés de zéro et les statistiques du site en direct.', 'دردشة مجانية مع الذكاء الاصطناعي، وبحث في المتاجر التونسية على الإنترنت، ومواقع تُبنى من الصفر، وإحصائيات الموقع المباشرة.'],
    ['Civilisations and empires on one map, from # BC to #.', 'Les civilisations et les empires sur une seule carte, de {0} av. J.-C. à {1}.', 'الحضارات والإمبراطوريات على خريطة واحدة، من {0} ق.م إلى {1}.'],
    ['Pick a year, touch a place, read its history.', 'Choisis une année, touche un lieu, lis son histoire.', 'اختر سنة، والمس مكانًا، واقرأ تاريخه.'],
    ['Online lessons by video call with Karim, an architect: Revit, SketchUp, AutoCAD and Photoshop.', 'Des cours en ligne, par appel vidéo, avec Karim, architecte : Revit, SketchUp, AutoCAD et Photoshop.', 'دروس عبر الإنترنت بمكالمة فيديو مع كريم، المهندس المعماري: Revit وSketchUp وAutoCAD وPhotoshop.'],
    ['The history of the world on one map, questionnaires to know yourself better, and online software lessons with Karim, an architect.', 'L\'histoire du monde sur une seule carte, des questionnaires pour mieux se connaître, et des cours de logiciels en ligne avec Karim, architecte.', 'تاريخ العالم على خريطة واحدة، واستبيانات لتعرف نفسك أكثر، ودروس في البرمجيات عبر الإنترنت مع كريم، المهندس المعماري.'],
    ['Content is in English; the EN / FR / عربي buttons at the top translate the page.', 'Les boutons EN / FR / عربي en haut changent la langue de la page.', 'أزرار EN / FR / عربي في الأعلى تغيّر لغة الصفحة.'],
    // games, lessons, clocks
    ['Chess', 'Échecs', 'شطرنج'], ['Tic-tac-toe', 'Morpion', 'إكس أو'], ['Pool', 'Billard', 'بلياردو'], ['Penalties', 'Tirs au but', 'ركلات الترجيح'], ['Your choice', 'À toi de choisir', 'اختيارك'],
    ['# levels', '{0} niveaux', '{0} مستويات'], ['Easy or unbeatable', 'Facile ou imbattable', 'سهل أو لا يُهزم'], ['Eight-ball', 'Jeu de la 8', 'الكرة الثامنة'], ['Shoot-out', 'Séance de tirs', 'تسديدات'],
    ['# to # computers', '{0} à {1} ordinateurs', 'من {0} إلى {1} حواسيب'], ['# to # players', '{0} à {1} joueurs', 'من {0} إلى {1} لاعبين'], ['With a real AI', 'Avec une vraie IA', 'مع ذكاء اصطناعي حقيقي'],
    ['Play on this phone', 'Jouer sur ce téléphone', 'العب على هذا الهاتف'], ['About these games', 'À propos de ces jeux', 'عن هذه الألعاب'], ['Playing online', 'Jouer en ligne', 'اللعب عبر الإنترنت'],
    ['free, right here', 'gratuit, ici même', 'مجاني، هنا مباشرة'], ['new picks every # minutes', 'nouveau tirage toutes les {0} minutes', 'اختيارات جديدة كل {0} دقائق'],
    ['Your time', 'Votre heure', 'توقيتك'], ['You, right now', 'Vous, en ce moment', 'أنت، الآن'], ['Look', 'Regarder', 'شاهد'], ['An image', 'Une image', 'صورة'], ['Drawing…', 'Tirage…', 'جارٍ السحب…'], ['Catch up', 'S\'informer', 'اطّلع'],
    ['A headline', 'Un titre', 'عنوان'], ['Palestine and Islam', 'Palestine et Islam', 'فلسطين والإسلام'], ['AI and the news', 'IA et actualité', 'الذكاء الاصطناعي والأخبار'], ['After dark', 'À la nuit tombée', 'بعد حلول الظلام'],
    ['Something scary', 'Quelque chose d\'effrayant', 'شيء مخيف'], ['A scary picture', 'Une image effrayante', 'صورة مخيفة'], ['A scary story', 'Une histoire effrayante', 'قصة مخيفة'], ['Look… if you dare', 'Regardez… si vous osez', 'انظر… إن تجرأت'], ['Read… if you dare', 'Lisez… si vous osez', 'اقرأ… إن تجرأت'],
    ['First name *', 'Prénom *', 'الاسم *'], ['Last name *', 'Nom *', 'اللقب *'], ['Email *', 'E-mail *', 'البريد الإلكتروني *'], ['Phone number *', 'Téléphone *', 'رقم الهاتف *'], ['Your level', 'Votre niveau', 'مستواك'],
    ['Beginner', 'Débutant', 'مبتدئ'], ['Some basics', 'Quelques bases', 'بعض الأساسيات'], ['Comfortable, want to go further', 'À l\'aise, envie d\'aller plus loin', 'متمكّن وأريد التقدّم'], ['What I teach', 'Ce que j\'enseigne', 'ماذا أدرّس'], ['How it works', 'Comment ça marche', 'كيف يجري ذلك'],
    ['Online lessons', 'Cours en ligne', 'دروس عبر الإنترنت'], ['Free AI chat', 'Discussion gratuite avec une IA', 'دردشة مجانية مع الذكاء الاصطناعي'], ['Live', 'En direct', 'مباشر'], ['the café', 'le café', 'المقهى'], ['videos', 'vidéos', 'فيديوهات'], ['Short', 'Short', 'Short'],
    ['Your name', 'Votre nom', 'اسمك'], ['Max budget (DT)', 'Budget max (DT)', 'الميزانية القصوى (د.ت)'], ['What are you looking for?', 'Que cherchez-vous ?', 'عمّ تبحث؟'], ['Recent work', 'Réalisations récentes', 'أعمال حديثة'], ['Website creation', 'Création de sites web', 'إنشاء مواقع الويب'],
    ['Main', 'Principal', 'رئيسي'], ['Latest', 'Dernières nouveautés', 'الأحدث'], ['Latest images', 'Dernières images', 'أحدث الصور'], ['New image', 'Nouvelle image', 'صورة جديدة'], ['Optional', 'Facultatif', 'اختياري'], ['optional', 'facultatif', 'اختياري'],
    ['Art, writing and the web', 'Art, écriture et web', 'فن وكتابة وويب'], ['Web Design', 'Création de sites', 'تصميم مواقع'], ['All categories', 'Toutes les catégories', 'كل الفئات'], ['Sources', 'Sources', 'المصادر'], ['Source:', 'Source :', 'المصدر:'], ['To read further', 'Pour aller plus loin', 'للمزيد من القراءة'],
    ['Images found online about Feminine.', 'Images trouvées en ligne sur le féminin.', 'صور من الإنترنت حول الأنوثة.'], ['Just short stuff', 'Des textes courts, c\'est tout', 'نصوص قصيرة فحسب'],
    ['Written by Karim himself, in his own words.', 'Écrit par Karim lui-même, avec ses mots.', 'كتبها كريم بنفسه، وبكلماته.'],
    ['Quick sketches, odd ideas and leftovers.', 'Croquis rapides, idées bizarres et fonds de tiroir.', 'رسوم سريعة وأفكار غريبة وبقايا متفرقة.'], ['The ones that leave you puzzled.', 'Celles qui laissent perplexe.', 'تلك التي تتركك في حيرة.'],
    ['Some excellent architects still draw whole buildings in AutoCAD.', 'D\'excellents architectes dessinent encore des bâtiments entiers sur AutoCAD.', 'لا يزال معماريون ممتازون يرسمون مباني كاملة على أوتوكاد.'],
    ['With all due respect, it is costing them.', 'Avec tout le respect que je leur dois, ça leur coûte cher.', 'مع كامل الاحترام، هذا يكلّفهم غاليًا.'],
    // people of the café
    ['Giulia', 'Giulia', 'جوليا'], ['Chloé', 'Chloé', 'كلوي'], ['Freja', 'Freja', 'فريا'], ['Mateo', 'Mateo', 'ماتيو'], ['Adam', 'Adam', 'آدم'], ['Luca', 'Luca', 'لوكا'],
    // books whose titles have a known translation
    ['The Bamboo Stalk', 'La Tige de bambou', 'ساق البامبو'], ['Broken Wings', 'Les Ailes brisées', 'الأجنحة المتكسرة'], ['Men in the Sun', 'Des hommes dans le soleil', 'رجال في الشمس'], ['Returning to Haifa', 'Retour à Haïfa', 'عائد إلى حيفا'],
    ['Midaq Alley', 'Passage des miracles', 'زقاق المدق'], ['Palace Walk', 'Impasse des deux palais', 'بين القصرين'], ['The Thief and the Dogs', 'Le Voleur et les Chiens', 'اللص والكلاب'], ['Cities of Salt', 'Villes de sel', 'مدن الملح'],
    ['Frankenstein in Baghdad', 'Frankenstein à Bagdad', 'فرانكشتاين في بغداد'], ['Season of Migration to the North', 'Saison de la migration vers le Nord', 'موسم الهجرة إلى الشمال'], ['One Thousand and One Nights', 'Les Mille et Une Nuits', 'ألف ليلة وليلة'],
    ['The Master and Margarita', 'Le Maître et Marguerite', 'المعلم ومارغريتا'], ['Eugene Onegin', 'Eugène Onéguine', 'يفغيني أونيغين'], ['Dead Souls', 'Les Âmes mortes', 'النفوس الميتة'], ['The Idiot', 'L\'Idiot', 'الأبله'], ['The Brothers Karamazov', 'Les Frères Karamazov', 'الإخوة كارامازوف'],
    ['A Hero of Our Time', 'Un héros de notre temps', 'بطل من هذا الزمان'], ['Fathers and Sons', 'Pères et Fils', 'الآباء والبنون'], ['Crime and Punishment', 'Crime et Châtiment', 'الجريمة والعقاب'], ['War and Peace', 'Guerre et Paix', 'الحرب والسلم'],
    ['Ideator: Karim Ben Khalifa', 'Idéateur : Karim Ben Khalifa', 'صاحب الفكرة: كريم بن خليفة'], ['Claude'], ['AI', 'IA', 'ذكاء اصطناعي']
  ];
  // Counts, so that a new image never needs a new translation: [fr one, fr many], [ar 1, 2, 3-10, 11-99, 100+]
  var NOUNS = {
    piece: ['œuvre', 'œuvres', 'عمل واحد', 'عملان', 'أعمال', 'عملًا', 'عمل'],
    caricature: ['caricature', 'caricatures', 'كاريكاتير واحد', 'رسمان كاريكاتيريان', 'رسوم كاريكاتيرية', 'رسمًا كاريكاتيريًا', 'رسم كاريكاتيري'],
    article: ['article', 'articles', 'مقال واحد', 'مقالان', 'مقالات', 'مقالًا', 'مقال'],
    image: ['image', 'images', 'صورة واحدة', 'صورتان', 'صور', 'صورة', 'صورة'],
    video: ['vidéo', 'vidéos', 'فيديو واحد', 'فيديوهان', 'فيديوهات', 'فيديو', 'فيديو'],
    book: ['livre', 'livres', 'كتاب واحد', 'كتابان', 'كتب', 'كتابًا', 'كتاب'],
    collection: ['collection', 'collections', 'مجموعة واحدة', 'مجموعتان', 'مجموعات', 'مجموعة', 'مجموعة'],
    theme: ['thème', 'thèmes', 'موضوع واحد', 'موضوعان', 'مواضيع', 'موضوعًا', 'موضوع'],
    section: ['rubrique', 'rubriques', 'قسم واحد', 'قسمان', 'أقسام', 'قسمًا', 'قسم'],
    domain: ['domaine', 'domaines', 'مجال واحد', 'مجالان', 'مجالات', 'مجالًا', 'مجال'],
    category: ['catégorie', 'catégories', 'فئة واحدة', 'فئتان', 'فئات', 'فئة', 'فئة'],
    headline: ['titre', 'titres', 'خبر واحد', 'خبران', 'أخبار', 'خبرًا', 'خبر']
  };
  var MONTHS = {
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    ar: ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
  };

  // ---------- 2. Buttons and choice ----------
  function saved() {
    try { var v = localStorage.getItem('kbk-lang'); if (LANGS.indexOf(v) > -1) return v; } catch (e) {}
    return null;
  }
  // Own language of the page: Arabic when most of the main text is Arabic, or said by the page
  // itself (<div data-src-lang="fr" hidden>). The live headlines don't count.
  var pageLang = (function () {
    var copy = main ? main.cloneNode(true) : null;
    if (copy) copy.querySelectorAll('.news-feed, script, style').forEach(function (n) { n.remove(); });
    var txt = copy ? copy.textContent : '';
    var forced = main && main.querySelector('[data-src-lang]');
    forced = forced && forced.getAttribute('data-src-lang');
    if (LANGS.indexOf(forced) > -1) return forced;
    return (txt.match(/[\u0600-\u06FF]/g) || []).length > (txt.match(/[A-Za-z\u00C0-\u017F]/g) || []).length ? 'ar' : 'en';
  })();
  root.setAttribute('data-page-lang', pageLang);
  root.lang = pageLang;
  var tl = saved();                          // language asked for; null = never chosen, page left as it is

  // The old translator's cookie would only confuse things
  ['', '; domain=' + location.hostname, '; domain=.' + location.hostname.replace(/^www\./, '')].forEach(function (d) {
    try { document.cookie = 'googtrans=; path=/' + d + '; expires=Thu, 01 Jan 1970 00:00:00 GMT'; } catch (e) {}
  });

  var box = null, header = document.querySelector('.header-inner');
  if (header) {
    box = document.createElement('div');
    box.className = 'lang-switch notranslate';
    box.setAttribute('translate', 'no');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Language');
    [['en', 'EN', 'English'], ['fr', 'FR', 'Français'], ['ar', 'عربي', 'العربية']].forEach(function (b) {
      var a = document.createElement('a');
      a.href = '#'; a.lang = b[0]; a.textContent = b[1]; a.title = b[2];
      a.setAttribute('role', 'button');
      a.setAttribute('data-gt-lang', b[0]);  // other scripts listen to taps on [data-gt-lang]
      box.appendChild(a);
    });
    header.insertBefore(box, header.querySelector('.menu-toggle'));
    box.addEventListener('click', function (e) {
      var a = e.target.closest('[data-gt-lang]');
      if (!a) return;
      e.preventDefault();
      set(a.getAttribute('data-gt-lang'));
    });
  }
  function mark() {
    var on = tl || pageLang;
    if (box) Array.prototype.forEach.call(box.children, function (a) {
      var is = a.getAttribute('data-gt-lang') === on;
      a.classList.toggle('gt-current-lang', is);
      a.setAttribute('aria-pressed', is);
    });
    root.lang = on;
    root.classList.toggle('translated-rtl', on === 'ar' && pageLang !== 'ar');
    root.classList.toggle('translated-ltr', on !== 'ar' && pageLang === 'ar');
  }
  function set(l) {
    if (LANGS.indexOf(l) < 0) return;
    if (mo) onMut(mo.takeRecords());
    try { localStorage.setItem('kbk-lang', l); } catch (e) {}
    tl = l;
    mark();
    loadDict(l);
    applyAll();
  }

  // ---------- 3. Looking a text up ----------
  function hash(s) {                         // cyrb53, 53 bits
    var a = 0xdeadbeef, b = 0x41c6ce57;
    for (var i = 0, c; i < s.length; i++) { c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  var NUM = /<[^>]*>|\d+(?:[.,:]\d+)*/g;
  function nums(s) { return (s.match(NUM) || []).filter(function (x) { return x[0] !== '<'; }); }
  function norm(s) { return s.replace(NUM, function (x) { return x[0] === '<' ? x : '#'; }); }
  function fill(t, ns) { return t.replace(/\{(\d+)\}/g, function (m, i) { return ns[i] != null ? ns[i] : m; }); }
  function clean(s) { return s.replace(/\s+/g, ' ').replace(/\u2019/g, "'").trim(); }
  var hand = Object.create(null);
  UI.forEach(function (r) { hand[r[0]] = r; });
  var LETTER = /[A-Za-z\u00C0-\u024F\u0600-\u06FF]/;
  var AR = /[\u0600-\u06FF]/g;

  function count(n, w) {
    var one = w.toLowerCase().replace(/ies$/, 'y').replace(/s$/, ''), f = NOUNS[one];
    if (!f) return null;
    if (tl === 'en') return n + ' ' + w;
    if (tl === 'fr') return n + ' ' + f[n < 2 ? 0 : 1];
    if (n === 1 || n === 2) return f[n + 1];
    var r = n % 100;
    return n + ' ' + (r >= 3 && r <= 10 ? f[4] : r >= 11 ? f[5] : f[6]);
  }
  function byHand(s) {
    // "· Cards", "← More Social": the sign stays, the words are looked up
    var x = hand[s] ? null : /^([·←→|:]\s?)(\S.*)$/.exec(s), y;
    if (x) return (y = byHand(x[2])) === null ? null : x[1] + y;
    if ((x = /^More (.+)$/.exec(s)) && hand[x[1]] && !hand[s]) return tl === 'en' ? s : tl === 'fr' ? 'Autres articles : ' + hand[x[1]][1] : 'المزيد: ' + hand[x[1]][2];
    var r = hand[s] || hand[norm(s)], m;
    if (r) return tl === 'en' ? s : fill(r[tl === 'fr' ? 1 : 2] || r[0], nums(s));
    if ((m = /^(.+) caricatures$/.exec(s)) && hand[m[1]] && tl !== 'en') return hand.Caricatures[tl === 'fr' ? 1 : 2] + ' · ' + (hand[m[1]][tl === 'fr' ? 1 : 2] || m[1]);
    if ((m = /^(\d+) ([a-z]+)$/.exec(s))) return count(+m[1], m[2]);
    if ((m = /^([A-Z][a-z]+) (\d{1,2}), (\d{4})$/.exec(s))) {
      var i = MONTHS.en.indexOf(m[1]);
      if (i > -1) return tl === 'en' ? s : (tl === 'fr' && m[2] === '1' ? '1er' : m[2]) + ' ' + MONTHS[tl][i] + ' ' + m[3];
    }
    if ((m = /^(\d+) ([a-z]+) so far\.$/.exec(s)) && count(+m[1], m[2])) {
      return tl === 'en' ? s : tl === 'fr' ? count(+m[1], m[2]) + ' pour l\'instant.' : count(+m[1], m[2]) + ' حتى الآن.';
    }
    return null;
  }

  var FR = /(?:^|[\s(«'])(?:(?:le|la|les|des|une|est|et|sur|qui|que|dans|pour|avec|du|au|aux|ce|cette|pas|vous|nous|il|elle|sont)(?=[\s,.!?]|$)|(?:[ldnc]|qu)'(?=[a-zà-ÿ]))/gi;
  var EN = /(?:^|\s)(the|of|and|to|is|in|that|it|for|with|on|you|are|this|was|not|a|by|from|his|its|be|or)(?=[\s,.]|$)/gi;
  function langOf(s) {
    s = s.replace(/<[^>]*>/g, ' ').replace(/\u2019/g, "'");
    var ar = (s.match(AR) || []).length;
    if (ar && ar >= s.replace(/[^A-Za-z\u00C0-\u024F]/g, '').length) return 'ar';
    var f = (s.match(FR) || []).length, n = (s.match(EN) || []).length;
    if (f > n && (f > 2 || (f > 1 && s.length > 24))) return 'fr';
    if (pageLang === 'fr' && f >= n) return 'fr';
    return 'en';
  }

  var dict = { en: {}, fr: {}, ar: {} };     // ready-made translations: key → text
  var live = { en: {}, fr: {}, ar: {} };     // asked by this browser
  var used = {};                             // what this page needed (read by the robot)
  LANGS.forEach(function (l) {
    if (SEED) { dict[l] = SEED[l] || {}; return; }
    try { live[l] = JSON.parse(localStorage.getItem('kbk-i18n-live-' + l)) || {}; } catch (e) {}
  });

  // → translated text, or null when it has to be asked for (then `need` receives it)
  function look(s, el, need) {
    if (!LETTER.test(s) || /^\(?(https?:\/\/|www\.)?[\w-]+(\.[\w-]+)+(\/\S*)?\)?$/.test(s.trim())) return s;   // nothing to say, or an address
    var plain = s.indexOf('<') < 0, c = clean(s), h;
    if (plain && (h = byHand(c)) !== null) return h;
    var from = langOf(s);
    if (from === tl) return s;
    if (from === 'ar' && pageLang !== 'ar' && !(el && el.closest && el.closest('.news-feed, .news-list'))) return s;
    // French on an English page, EN picked: titles are translated, book references are left as they are
    if (tl === 'en' && from === 'fr' && pageLang === 'en' && !(c.length > 24 && el && el.closest && el.closest('h1, h2, h3, .card, .theme, .post-item, .lb'))) return s;
    var exact = hash(c), k = hash(norm(c));
    var t = dict[tl][exact] || live[tl][exact], key = exact;
    if (t == null) { t = dict[tl][k]; if (t == null) t = live[tl][k]; key = k; }
    if (t != null) { used[key] = t; return t === '!' ? '!' : fill(t, nums(c)); }
    if (need) need({ s: c, from: from, exact: exact, key: k });
    return null;
  }
  // Plain text: "A · B · C" piece by piece, known sentences one by one, the rest whole
  function lookText(s, el, need) {
    var parts = /\s[·|]\s/.test(s) && s.length < 160 ? s.split(/(\s[·|]\s)/) : null;
    if (parts) return join(parts, el, need);
    if (byHand(clean(s)) === null) {
      var sent = clean(s).match(/[^.!?…]+[.!?…]+(?:\s|$)|[^.!?…]+$/g) || [];
      if (sent.length > 1 && sent.some(function (x) { return byHand(x.trim()) !== null; })) {
        var out = [], buf = '';
        sent.forEach(function (x) {
          if (byHand(x.trim()) === null) { buf += x; return; }
          if (buf) { out.push(buf.trim(), ' '); buf = ''; }
          out.push(x.trim(), ' ');
        });
        if (buf) out.push(buf.trim());
        return join(out, el, need).trim();
      }
    }
    return look(s, el, need);
  }
  function join(parts, el, need) {           // a piece still missing keeps its original for now
    return parts.map(function (p) { var t = look(p, el, need); return t === null || t === '!' ? p : t; }).join('');
  }

  // ---------- 4. The page ----------
  var SKIP = 'script,style,noscript,svg,code,pre,textarea,iframe,canvas,video,audio,template,math,[translate="no"],.notranslate,[data-t-en],[contenteditable="true"]';
  var INLINE = /^(A|B|STRONG|I|EM|SPAN|U|SUP|SUB|MARK|CITE|Q|TIME|ABBR|S|DEL|INS|FONT|CODE|BDI|BDO|KBD|DFN|VAR)$/;
  var units = new Map();                     // element → its state (a text with links inside, moved as one)
  var texts = new Map();                     // text node → { src, out }
  var attrs = new Map();                     // element → { name: { src, out } }
  var waiting = new Set();                   // nodes and elements waiting for an answer
  var ATTR = ['placeholder', 'title', 'aria-label', 'alt'];

  function skipped(el) { return !el || el.nodeType !== 1 || !!el.closest(SKIP); }
  function hasText(el) {
    for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && LETTER.test(c.data)) return true;
    return false;
  }
  function isUnit(el) {                      // direct text plus inline elements only
    if (!el.firstElementChild || !hasText(el)) return false;
    if (/\s[·|]\s/.test(el.textContent) && el.textContent.length < 160) return false;
    var all = el.getElementsByTagName('*');
    if (all.length > 60) return false;
    for (var i = 0; i < all.length; i++) {
      if (!INLINE.test(all[i].tagName) && !all[i].parentElement.closest(SKIP)) return false;
    }
    return true;
  }
  function walk(n) {
    if (n.nodeType === 3) { if (n.parentElement && !skipped(n.parentElement)) doText(n); return; }
    if (n.nodeType !== 1 || n.matches(SKIP)) return;
    doAttrs(n);
    if (n.tagName === 'OPTION' && !n.hasAttribute('value')) n.setAttribute('value', n.text);
    if (units.has(n) || isUnit(n)) {
      if (doUnit(n)) { Array.prototype.forEach.call(n.querySelectorAll('[title],[aria-label]'), function (x) { if (!skipped(x)) doAttrs(x); }); return; }
    }
    for (var c = n.firstChild, nx; c; c = nx) { nx = c.nextSibling; walk(c); }
  }

  function doText(n) {
    var st = texts.get(n);
    if (!st || n.data !== st.out) st = { src: n.data, out: n.data };   // new, or changed by a script
    if (!LETTER.test(st.src)) { texts.delete(n); return; }
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(st.src), miss = false;
    var t = lookText(m[2], n.parentElement, function (q) { miss = true; ask(q); });
    st.out = t === null || t === '!' || t === m[2] ? st.src : m[1] + t + m[3];
    if (n.data !== st.out) n.data = st.out;
    texts.set(n, st);
    if (miss) waiting.add(n); else waiting.delete(n);
  }
  function doAttrs(el) {
    var st = attrs.get(el), miss = false;
    ATTR.forEach(function (a) {
      if (!el.hasAttribute(a) || (a === 'alt' && !SEED && el.getAttribute(a).length > 300)) return;
      var v = el.getAttribute(a);
      if (!LETTER.test(v)) return;
      st = st || {};
      if (!st[a] || st[a].out !== v) st[a] = { src: v, out: v };
      // descriptions of pictures: only when ready-made, never worth a request
      var t = lookText(st[a].src, el, a === 'alt' ? null : function (q) { miss = true; ask(q); });
      st[a].out = t === null || t === '!' ? st[a].src : t;
      if (v !== st[a].out) el.setAttribute(a, st[a].out);
    });
    if (st) attrs.set(el, st);
    if (miss) waiting.add(el);
  }

  // A text with links or bold inside: sent as one sentence, <a i=N> standing for each element,
  // then the same elements are put back at their new place.
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function unesc(s) {
    return s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos|nbsp);/gi, function (m, e) {
      if (e[0] === '#') return String.fromCodePoint(/x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1));
      return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[e.toLowerCase()];
    });
  }
  function read(el) {
    var recs = [], n = 0;
    function go(x) {
      var r = { el: x, kids: Array.prototype.slice.call(x.childNodes) }, s = '';
      recs.push(r);
      r.kids.forEach(function (c) {
        if (c.nodeType === 3) s += esc(c.data);
        else if (c.nodeType === 1) {
          var i = n++, shut = c.matches(SKIP) || !LETTER.test(c.textContent);
          var rec = shut ? (recs.push({ el: c, shut: true }), esc(c.textContent.trim()) || 'X') : go(c);
          s += '<a i=' + i + '>' + rec + '</a>';
        }
      });
      return s;
    }
    var html = go(el);
    // recs[0] is the element itself; recs[i + 1] is <a i=i> (depth first, same order as numbering)
    return { recs: recs, html: html, order: n };
  }
  function parse(t, st) {                    // → tree, or null if an element was lost on the way
    var top = { i: -1, c: [] }, stack = [top], seen = {}, re = /<a i="?(\d+)"?\s*>|<\/a>|[^<]+|</g, m, cnt = 0;
    while ((m = re.exec(t))) {
      var cur = stack[stack.length - 1];
      if (m[1] != null) {
        var i = +m[1];
        if (i >= st.order || seen[i] || st.up[i] !== cur.i) return null;
        seen[i] = 1; cnt++;
        var nd = { i: i, c: [] }; cur.c.push(nd); stack.push(nd);
      } else if (m[0] === '</a>') { if (stack.length < 2) return null; stack.pop(); }
      else cur.c.push(unesc(m[0]));
    }
    return stack.length === 1 && cnt === st.order ? top : null;
  }
  function revert(st) {
    st.recs.forEach(function (r) {
      if (r.shut) return;
      var now = Array.prototype.slice.call(r.el.childNodes), known = now.every(function (c) { return r.kids.indexOf(c) > -1 || (r.add || []).indexOf(c) > -1; });
      (r.add || []).forEach(function (c) { if (c.parentNode === r.el) r.el.removeChild(c); });
      r.add = [];
      r.kids.forEach(function (c) {
        if (c.nodeType === 3 && st.t.has(c)) { var x = st.t.get(c); if (c.data === x.out && c.data !== x.src) c.data = x.src; }
      });
      if (known && !same(r.el, r.kids)) r.kids.forEach(function (c) { r.el.appendChild(c); });
    });
    st.t = new Map();
  }
  function same(el, list) {
    var c = el.firstChild;
    for (var i = 0; i < list.length; i++, c = c.nextSibling) if (c !== list[i]) return false;
    return !c;
  }
  function put(el, r, node, st) {
    var pool = r.kids.filter(function (c) { return c.nodeType === 3; }), list = [];
    r.add = [];
    node.c.forEach(function (x) {
      if (typeof x === 'string') {
        var n = pool.shift();
        if (!n) { n = document.createTextNode(''); r.add.push(n); }
        st.t.set(n, { src: r.add.indexOf(n) > -1 ? '' : n.data, out: x });
        n.data = x; list.push(n);
      } else {
        var c = st.recs[x.i + 1];
        list.push(c.el);
        if (!c.shut) put(c.el, c, x, st);
      }
    });
    pool.forEach(function (n) { st.t.set(n, { src: n.data, out: '' }); n.data = ''; list.push(n); });
    r.kids.forEach(function (c) { if (c.nodeType !== 3 && c.nodeType !== 1) list.push(c); });
    if (!same(el, list)) list.forEach(function (c) { el.appendChild(c); });
  }
  // true when handled here; false → its texts are translated one by one
  function doUnit(el) {
    var old = units.get(el);
    if (old) revert(old);
    units.delete(el);
    if (!isUnit(el)) return false;
    // its texts may have been translated one by one before
    var tw = document.createTreeWalker(el, 4), n;
    while ((n = tw.nextNode())) { var x = texts.get(n); if (x) { if (n.data === x.out) n.data = x.src; texts.delete(n); waiting.delete(n); } }
    var st = read(el), miss = false;
    st.up = [];
    st.recs.slice(1).forEach(function (r, i) {
      var p = r.el.parentNode; st.up[i] = -1;
      for (var j = 1; j < st.recs.length; j++) if (st.recs[j].el === p) st.up[i] = j - 1;
    });
    st.t = new Map();
    units.set(el, st);
    var src = st.html.trim(), t = look(src, el, function (q) { miss = true; ask(q); });
    if (miss) { waiting.add(el); return true; }
    waiting.delete(el);
    if (t === src) return true;
    var tree = t === '!' ? null : parse(t, st);
    if (!tree) { units.delete(el); return false; }
    put(el, st.recs[0], tree, st);
    return true;
  }

  var wanted = [];                           // extra texts asked by the robot (notes, captions)
  var title = { src: document.title, out: document.title };
  function doTitle() {
    if (document.title !== title.out) title = { src: document.title, out: document.title };
    var p = title.src.split(' – ');
    title.out = p.map(function (x) { return look(x, null, ask) || x; }).join(' – ');
    if (document.title !== title.out) document.title = title.out;
  }
  function applyAll() {
    if (!tl) return;
    used = {}; queue = []; asked = {}; waiting.clear();
    walk(document.body);
    doTitle();
    if (mo) mo.takeRecords();
    flushSoon();
  }
  function applyWaiting() {
    var l = Array.from(waiting);
    waiting.clear();
    l.forEach(function (n) { if (n.isConnected) walk(n); });
    doTitle();
    if (mo) mo.takeRecords();
    flushSoon();
  }

  // Whatever a script adds or changes later
  function onMut(recs) {
    if (!tl || !recs.length) return;
    var set_ = new Set();
    recs.forEach(function (r) {
      var el = r.target.nodeType === 1 ? r.target : r.target.parentElement;
      if (!el || !el.isConnected || skipped(el)) return;
      if (r.type === 'attributes') { var a = attrs.get(el); if (!a || !a[r.attributeName] || a[r.attributeName].out !== el.getAttribute(r.attributeName)) set_.add({ at: el }); return; }
      for (var u = el; u && u !== document.body; u = u.parentElement) if (units.has(u)) { set_.add(u); return; }
      // text landing in an inline element may belong to a sentence around it
      var top = el;
      while (top.parentElement && INLINE.test(top.tagName) && hasText(top.parentElement) && !skipped(top.parentElement)) top = top.parentElement;
      if (top !== el || hasText(el)) { set_.add(top); return; }
      if (r.type === 'childList') r.addedNodes.forEach(function (n) { set_.add(n); }); else set_.add(r.target);
    });
    set_.forEach(function (n) { if (n.at) doAttrs(n.at); else if (n.isConnected) walk(n); });
    texts.forEach(function (v, n) { if (!n.isConnected) texts.delete(n); });
    units.forEach(function (v, n) { if (!n.isConnected) units.delete(n); });
    attrs.forEach(function (v, n) { if (!n.isConnected) attrs.delete(n); });
    mo.takeRecords();
    flushSoon();
  }
  var mo = new MutationObserver(onMut);

  // ---------- 5. Ready-made dictionaries ----------
  // core.<lang>.json: menus, cards, lists, small pages (kept in the browser: shown before any network).
  // p/<page>.<lang>.json: the long text of one page.
  var file = location.pathname.replace(/index\.html$/, '').replace(/^\/|\/$/g, '').replace(/[^\w-]+/g, '_') || 'home';
  var state = {}, holding = 0;
  function add(l, d) { for (var k in d) dict[l][k] = d[k]; }
  function get(path) {
    return fetch(BASE + path).then(function (r) { return r.ok ? r.json() : {}; });
  }
  LANGS.forEach(function (l) {
    if (!SEED) try { add(l, JSON.parse(localStorage.getItem('kbk-i18n-core-' + l)) || {}); } catch (e) {}
  });
  function loadDict(l) {
    if (SEED || state[l] || !window.fetch) return;
    state[l] = 1; holding++;
    var end = function () { if (end) { end = null; holding--; flushSoon(); } };
    setTimeout(function () { if (end) end(); }, 2500);
    var a = get('core.' + l + '.json').then(function (d) {
      if (!Object.keys(d).length) return;
      add(l, d);
      try { localStorage.setItem('kbk-i18n-core-' + l, JSON.stringify(d)); } catch (e) {}
      if (tl === l) applyWaiting();
    });
    var b = get('p/' + file + '.' + l + '.json').then(function (d) { add(l, d); if (tl === l) applyWaiting(); });
    Promise.all([a.catch(function () {}), b.catch(function () {})]).then(function () { if (end) end(); });
  }

  // ---------- 6. Newer than the dictionaries: Google's free translator ----------
  var queue = [], asked = {}, running = 0, fails = 0, timer = 0;
  function ask(q) {
    var id = tl + q.key;
    if (asked[id]) return;
    asked[id] = 1; q.tl = tl; queue.push(q);
  }
  function flushSoon() { if (!timer && queue.length) timer = setTimeout(function () { timer = 0; flush(); }, 20); }
  function flush() {
    if (holding && !SEED) return;
    // the dictionary may have arrived meanwhile
    queue = queue.filter(function (q) { return q.tl === tl && dict[tl][q.key] == null && dict[tl][q.exact] == null; });
    while (queue.length && running < (SEED ? 1 : 3)) {
      var from = queue[0].from, b = [], size = 0;
      queue = queue.filter(function (q) {
        if (q.from !== from || size > 2800 || b.length > 60) return true;
        b.push(q); size += q.s.length; return false;
      });
      send(b, from);
    }
  }
  function form(url, b) {
    var p = b.map(function (q) { return 'q=' + encodeURIComponent(q.s.indexOf('<') < 0 ? esc(q.s) : q.s); }).join('&');
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 15000);
    return fetch(url, { method: 'POST', credentials: 'omit', signal: c.signal, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: p })
      .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        if (!Array.isArray(j)) j = [j];
        j = j.map(function (x) { return Array.isArray(x) ? x[0] : x; });
        if (j.length !== b.length || j.some(function (x) { return typeof x !== 'string'; })) throw new Error('answer');
        return j;
      });
  }
  var ways = [
    function (b, f, l) { return form('https://translate.googleapis.com/translate_a/t?client=gtx&format=html&sl=' + f + '&tl=' + l, b); },
    function (b, f, l) { return form('https://clients5.google.com/translate_a/t?client=dict-chrome-ex&format=html&sl=' + f + '&tl=' + l, b); }
  ];
  function send(b, from) {
    var l = b[0].tl, i = 0;
    running++;
    (function next() { return i < ways.length ? ways[i++](b, from, l).catch(next) : Promise.reject(new Error('no translator')); })().then(function (r) {
      fails = 0;
      b.forEach(function (q, n) { keep(q, r[n], l); });
      running--;
      saveLive(l);
      if (tl === l) applyWaiting();
      flush();
    }, function (e) {
      running--; fails++;
      if (SEED) window.__I18N_ERR = String(e);
      if (fails > 5) return;
      setTimeout(function () { if (tl === l) { queue = queue.concat(b); flush(); } }, SEED ? 20000 * fails : 2000 * fails * fails);
    });
  }
  function keep(q, t, l) {
    var marks = q.s.indexOf('<') > -1, ns = nums(q.s), ok = true;
    t = t.replace(/\s+/g, ' ').trim();
    if (marks) {
      if ((t.match(/<a /g) || []).length !== (q.s.match(/<a /g) || []).length) { live[l][q.key] = '!'; return; }
    } else t = unesc(t);
    t = t.replace(/<\/a> +([,.)])/g, '</a>$1');
    if (l === 'fr') t = t.replace(/([ldnsctjm]|qu)(['\u2019]|&#39;) +(?=<a |[a-zà-ÿ])/gi, '$1$2').replace(/ ([;:!?»])/g, '\u00A0$1').replace(/« /g, '«\u00A0');
    // Numbers become {0}, {1}… so the same sentence with other numbers is already known
    var left = t.replace(NUM, function (x) {
      if (x[0] === '<') return x;
      var i = ns.indexOf(x);
      if (i < 0) { ok = false; return x; }
      ns[i] = null; return '{' + i + '}';
    });
    if (ok && ns.every(function (x) { return x === null; })) live[l][q.key] = left; else live[l][q.exact] = t;
  }
  function saveLive(l) {
    if (SEED) return;
    var s = JSON.stringify(live[l]);
    if (s.length > 400000) {                 // keep the newest half
      var k = Object.keys(live[l]), o = {};
      k.slice(k.length >> 1).forEach(function (x) { o[x] = live[l][x]; });
      s = JSON.stringify(o);
    }
    try { localStorage.setItem('kbk-i18n-live-' + l, s); } catch (e) {}
  }

  // ---------- 7. Go ----------
  mark();
  if (tl) { applyAll(); loadDict(tl); }
  mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
  // Same choice in the other open tabs, and when coming back with the Back button
  function sync() { var l = saved(); if (l && l !== tl) { tl = l; mark(); loadDict(l); applyAll(); } }
  window.addEventListener('storage', function (e) { if (e.key === 'kbk-lang') sync(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) sync(); });
  // The other languages are fetched while the visitor reads: the first tap is instant too
  if (!SEED) window.addEventListener('load', function () {
    setTimeout(function () { LANGS.forEach(function (l) { if (l !== pageLang || pageLang !== 'en') loadDict(l); }); }, 600);
  });

  // For the robot
  window.ABi18n = {
    lang: function () { return tl || pageLang; },
    set: set,
    busy: function () { return running + queue.length + waiting.size; },
    failed: function () { return fails > 5; },
    used: function () { wanted.forEach(function (s) { lookText(s, null, null); }); return used; },
    want: function (list) { if (tl) { wanted = wanted.concat(list.filter(Boolean)); list.forEach(function (s) { if (s) lookText(s, null, ask); }); flushSoon(); } }
  };
})();
