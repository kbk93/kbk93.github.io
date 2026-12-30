// Time map (/learn/time-map/): the words. No border is stored here: the maps are read
// live by assets/timemap.js from the open project historical-basemaps (André Ourednik).
window.TIMEMAP = {
// Map years, with the story of the moment in three languages: year | EN | FR | AR
years: `
-10000|The last Ice Age is ending. People everywhere live by hunting, fishing and gathering; in the Levant, some begin to settle and harvest wild cereals.|La dernière glaciation s'achève. Partout, on vit de chasse, de pêche et de cueillette ; au Levant, certains commencent à se fixer et à récolter des céréales sauvages.|ينتهي العصر الجليدي الأخير. يعيش الناس في كل مكان على الصيد وجمع الثمار، وفي بلاد الشام يبدأ بعضهم بالاستقرار وحصاد الحبوب البرية.
-8000|Farming takes hold in the Fertile Crescent: wheat, barley, sheep and goats. Jericho already has a wall and a stone tower.|L'agriculture s'installe dans le Croissant fertile : blé, orge, moutons, chèvres. Jéricho a déjà un mur et une tour de pierre.|تترسخ الزراعة في الهلال الخصيب: القمح والشعير والأغنام والماعز. ولأريحا سور وبرج من الحجر.
-4000|Sumer's first towns grow in southern Mesopotamia, with Uruk soon the largest. Villages line the Nile, and copper is being worked.|Les premières villes de Sumer grandissent au sud de la Mésopotamie ; Uruk sera bientôt la plus grande. Des villages bordent le Nil et l'on travaille le cuivre.|تنمو أولى مدن سومر في جنوب بلاد الرافدين، وستصبح أوروك أكبرها. تنتشر القرى على ضفاف النيل ويُصنع النحاس.
-3000|Writing has appeared in Sumer and in Egypt, which has just been united under its first pharaohs. The Bronze Age begins in the Near East.|L'écriture est née à Sumer et en Égypte, tout juste unifiée sous ses premiers pharaons. L'âge du bronze commence au Proche-Orient.|ظهرت الكتابة في سومر وفي مصر التي توحدت حديثًا تحت حكم فراعنتها الأوائل. يبدأ العصر البرونزي في الشرق الأدنى.
-2000|The pyramids of Giza are already five centuries old. Egypt enters its Middle Kingdom, Crete builds its palaces, and the great cities of the Indus are close to decline.|Les pyramides de Gizeh ont déjà cinq siècles. L'Égypte entre dans son Moyen Empire, la Crète bâtit ses palais et les grandes villes de l'Indus approchent de leur déclin.|مضى على أهرام الجيزة خمسة قرون. تدخل مصر عصر الدولة الوسطى، وتبني كريت قصورها، وتقترب مدن السند الكبرى من الأفول.
-1500|Egypt's New Kingdom pushes into Nubia and the Levant. The Hittites hold Anatolia, the Shang rule along the Yellow River, and the Mycenaeans rise in Greece.|Le Nouvel Empire égyptien s'étend en Nubie et au Levant. Les Hittites tiennent l'Anatolie, les Shang règnent sur le fleuve Jaune et les Mycéniens montent en Grèce.|تتوسع الدولة الحديثة المصرية في النوبة والشام. يسيطر الحيثيون على الأناضول، ويحكم الشانغ ضفاف النهر الأصفر، ويصعد الميسينيون في اليونان.
-1000|The great Bronze Age powers have fallen and iron is spreading. Phoenicians sail the Mediterranean with their alphabet; the Zhou have replaced the Shang in China.|Les grandes puissances du bronze sont tombées et le fer se répand. Les Phéniciens sillonnent la Méditerranée avec leur alphabet ; en Chine, les Zhou ont remplacé les Shang.|سقطت قوى العصر البرونزي الكبرى وانتشر الحديد. يجوب الفينيقيون المتوسط ومعهم أبجديتهم، وفي الصين حلّ الجو محل الشانغ.
-700|Assyria is the great power of the Near East. Carthage, founded by Tyre according to tradition in 814 BC, is growing; Greek cities plant colonies from Sicily to the Black Sea.|L'Assyrie domine le Proche-Orient. Carthage, fondée par Tyr en 814 av. J.-C. selon la tradition, grandit ; les cités grecques essaiment de la Sicile à la mer Noire.|آشور هي القوة الكبرى في الشرق الأدنى. تنمو قرطاج التي أسستها صور سنة 814 ق.م حسب الرواية، وتنشئ المدن اليونانية مستعمرات من صقلية إلى البحر الأسود.
-500|The Achaemenid Persian Empire runs from the Indus to the Nile. Carthage rules the western Mediterranean trade, Rome has just become a republic, and the Buddha and Confucius belong to this age.|L'Empire perse achéménide va de l'Indus au Nil. Carthage tient le commerce de la Méditerranée occidentale, Rome vient de devenir une république ; c'est l'époque de Bouddha et de Confucius.|تمتد الإمبراطورية الفارسية الأخمينية من السند إلى النيل. تتحكم قرطاج في تجارة غرب المتوسط، وصارت روما جمهورية حديثًا، وهو عصر بوذا وكونفوشيوس.
-400|Athens has lost the Peloponnesian War to Sparta; Socrates dies in 399 BC. Carthage fights the Greeks for Sicily, and China enters the Warring States period.|Athènes a perdu la guerre du Péloponnèse contre Sparte ; Socrate meurt en 399 av. J.-C. Carthage dispute la Sicile aux Grecs et la Chine vit l'époque des Royaumes combattants.|خسرت أثينا حرب البيلوبونيز أمام إسبرطة، ويموت سقراط سنة 399 ق.م. تتنازع قرطاج واليونانيون صقلية، وتعيش الصين عصر الممالك المتحاربة.
-323|Alexander the Great dies in Babylon at 32, master of lands from Greece to the Indus. His generals are about to tear the empire apart.|Alexandre le Grand meurt à Babylone à 32 ans, maître des terres allant de la Grèce à l'Indus. Ses généraux vont se déchirer son empire.|يموت الإسكندر الأكبر في بابل وعمره 32 سنة، وملكه يمتد من اليونان إلى السند. وسيتقاسم قادته إمبراطوريته بالحرب.
-300|Alexander's generals have become kings: Ptolemy in Egypt, Seleucus in Asia. In India, Chandragupta has founded the Maurya Empire. Alexandria is becoming a capital of learning.|Les généraux d'Alexandre sont devenus rois : Ptolémée en Égypte, Séleucos en Asie. En Inde, Chandragupta a fondé l'Empire maurya. Alexandrie devient une capitale du savoir.|صار قادة الإسكندر ملوكًا: بطليموس في مصر وسلوقس في آسيا. وفي الهند أسس تشاندراغوبتا الإمبراطورية الماورية. وتصبح الإسكندرية عاصمة للعلم.
-200|Hannibal has just been beaten at Zama (202 BC): Carthage keeps its city but loses its empire to Rome. In China the Han have followed the Qin, builders of the first unified empire.|Hannibal vient d'être battu à Zama (202 av. J.-C.) : Carthage garde sa ville mais perd son empire face à Rome. En Chine, les Han ont succédé aux Qin, premiers unificateurs de l'empire.|هُزم حنبعل في زاما (202 ق.م): احتفظت قرطاج بمدينتها وخسرت إمبراطوريتها لصالح روما. وفي الصين خلف الهان أسرةَ تشين التي وحّدت الإمبراطورية أول مرة.
-100|Carthage was destroyed in 146 BC and its land is the Roman province of Africa. The Silk Road links Han China to Parthia and the Mediterranean.|Carthage a été détruite en 146 av. J.-C. et ses terres forment la province romaine d'Afrique. La route de la soie relie la Chine des Han aux Parthes et à la Méditerranée.|دُمرت قرطاج سنة 146 ق.م وصارت أرضها ولاية إفريقية الرومانية. ويربط طريق الحرير صين الهان بالفرثيين وبالبحر المتوسط.
-1|Augustus is the first Roman emperor and the Mediterranean is a Roman lake. Carthage has been rebuilt as a Roman city. Parthia holds Iran and Mesopotamia.|Auguste est le premier empereur romain et la Méditerranée est un lac romain. Carthage a été rebâtie en ville romaine. Les Parthes tiennent l'Iran et la Mésopotamie.|أغسطس أول أباطرة روما، والبحر المتوسط بحيرة رومانية. أعيد بناء قرطاج مدينةً رومانية، ويحكم الفرثيون إيران وبلاد الرافدين.
100|Under Trajan, Rome nears its greatest extent. In China, paper is about to spread (Cai Lun, 105). The Kushans link India to Central Asia, and Teotihuacan raises its pyramids.|Sous Trajan, Rome approche de son étendue maximale. En Chine, le papier va se répandre (Cai Lun, 105). Les Kouchans relient l'Inde à l'Asie centrale et Teotihuacan élève ses pyramides.|في عهد تراجان تقترب روما من أقصى اتساعها. وفي الصين يوشك الورق على الانتشار (تساي لون، 105). يصل الكوشان الهند بآسيا الوسطى، وتبني تيوتيهواكان أهرامها.
200|Septimius Severus, born in Leptis Magna, rules Rome, and Roman Africa is rich: the amphitheatre of El Jem follows a few decades later. In China the Han dynasty is collapsing.|Septime Sévère, né à Leptis Magna, règne sur Rome et l'Afrique romaine est prospère : l'amphithéâtre d'El Jem suivra quelques décennies plus tard. En Chine, les Han s'effondrent.|يحكم روما سبتيموس سيفيروس المولود في لبدة الكبرى، وإفريقية الرومانية مزدهرة: سيُبنى مسرح الجم بعد عقود قليلة. وفي الصين تنهار أسرة هان.
300|Diocletian has split the Roman Empire between four rulers. Ghana is taking shape in West Africa, Axum is a trading power on the Red Sea, and the Sasanians rule Iran.|Dioclétien a partagé l'Empire romain entre quatre souverains. Le Ghana se forme en Afrique de l'Ouest, Axoum commerce sur la mer Rouge et les Sassanides règnent sur l'Iran.|قسّم دقلديانوس الإمبراطورية الرومانية بين أربعة حكام. تتشكل مملكة غانا في غرب إفريقيا، وأكسوم قوة تجارية على البحر الأحمر، ويحكم الساسانيون إيران.
400|The Roman Empire is now two, West and East. Pressure from the Huns pushes peoples towards its borders. In North Africa, Augustine is bishop of Hippo; in India, the Guptas shine.|L'Empire romain est désormais double, Occident et Orient. La poussée des Huns jette des peuples vers ses frontières. En Afrique du Nord, Augustin est évêque d'Hippone ; en Inde, les Gupta rayonnent.|صارت الإمبراطورية الرومانية اثنتين، غربية وشرقية. يدفع ضغط الهون شعوبًا نحو حدودها. وفي شمال إفريقيا أوغسطين أسقف هيبون، وفي الهند يزدهر حكم الغوبتا.
500|The Western Roman Empire fell in 476. The Vandals rule from Carthage, the Ostrogoths in Italy, the Franks in Gaul. Constantinople carries on as Rome in the East.|L'Empire romain d'Occident est tombé en 476. Les Vandales règnent depuis Carthage, les Ostrogoths en Italie, les Francs en Gaule. Constantinople continue Rome en Orient.|سقطت الإمبراطورية الرومانية الغربية سنة 476. يحكم الوندال من قرطاج، والقوط الشرقيون في إيطاليا، والفرنجة في بلاد الغال. وتواصل القسطنطينية روما في الشرق.
600|Byzantium and Sasanian Persia are wearing each other out. In Mecca, the Prophet Muhammad ﷺ is about thirty; the first revelation comes around 610. The Sui have reunited China.|Byzance et la Perse sassanide s'épuisent l'une l'autre. À La Mecque, le Prophète Muhammad ﷺ a une trentaine d'années ; la première révélation vient vers 610. Les Sui ont réunifié la Chine.|تستنزف بيزنطة وفارس الساسانية بعضهما بعضًا. وفي مكة يبلغ النبي محمد ﷺ نحو الثلاثين، وينزل أول الوحي نحو سنة 610. وقد وحّدت أسرة سوي الصين من جديد.
700|From Damascus, the Umayyads rule from Ifriqiya to Central Asia. Kairouan was founded in 670 and Carthage taken in 698; al-Andalus follows in 711. The Dome of the Rock was completed around 691.|Depuis Damas, les Omeyyades règnent de l'Ifriqiya à l'Asie centrale. Kairouan a été fondée en 670 et Carthage prise en 698 ; al-Andalus suit en 711. Le dôme du Rocher a été achevé vers 691.|من دمشق يحكم الأمويون من إفريقية إلى آسيا الوسطى. أُسست القيروان سنة 670 وفُتحت قرطاج سنة 698، ثم الأندلس سنة 711. واكتملت قبة الصخرة نحو سنة 691.
800|Harun al-Rashid reigns in Baghdad, among the largest cities on Earth, and Charlemagne is crowned in Rome. The Aghlabids receive Ifriqiya and rule it from Kairouan.|Haroun al-Rachid règne à Bagdad, l'une des plus grandes villes du monde, et Charlemagne est couronné à Rome. Les Aghlabides reçoivent l'Ifriqiya et la gouvernent depuis Kairouan.|يحكم هارون الرشيد في بغداد، إحدى أكبر مدن العالم، ويُتوَّج شارلمان في روما. يتولى الأغالبة إفريقية ويحكمونها من القيروان.
900|Aghlabid Ifriqiya holds Sicily, but the Fatimids will take its place in 909 and build Mahdia. The Carolingian Empire has broken up, and the great Maya cities of the south lie empty.|L'Ifriqiya aghlabide tient la Sicile, mais les Fatimides prendront sa place en 909 et bâtiront Mahdia. L'Empire carolingien s'est défait et les grandes cités mayas du sud se sont vidées.|تملك إفريقية الأغلبية صقلية، لكن الفاطميين سيحلون محلها سنة 909 ويبنون المهدية. تفككت الإمبراطورية الكارولنجية وخلت مدن المايا الكبرى في الجنوب.
1000|Cairo, founded by the Fatimids in 969, rivals Baghdad and Córdoba. The Zirids govern Ifriqiya for them. Ibn al-Haytham and Ibn Sina are at work; Song China is the richest country of its day.|Le Caire, fondé par les Fatimides en 969, rivalise avec Bagdad et Cordoue. Les Zirides gouvernent l'Ifriqiya en leur nom. Ibn al-Haytham et Ibn Sina sont à l'œuvre ; la Chine des Song est le pays le plus riche de son temps.|تنافس القاهرة، التي أسسها الفاطميون سنة 969، بغدادَ وقرطبة. يحكم الزيريون إفريقية باسمهم. إنه زمن ابن الهيثم وابن سينا، والصين في عهد سونغ أغنى بلاد عصرها.
1100|The First Crusade has taken Jerusalem (1099). The Almoravids hold Morocco and al-Andalus, the Seljuks most of the eastern Muslim lands. The Zirids of Mahdia now stand on their own.|La première croisade a pris Jérusalem (1099). Les Almoravides tiennent le Maroc et al-Andalus, les Seldjoukides l'essentiel de l'Orient musulman. Les Zirides de Mahdia sont désormais indépendants.|استولت الحملة الصليبية الأولى على القدس (1099). يحكم المرابطون المغرب والأندلس، والسلاجقة معظم المشرق الإسلامي. وصار زيريو المهدية مستقلين.
1200|Salah ad-Din took back Jerusalem in 1187; his Ayyubid family rules Egypt and Syria. The Almohads hold the Maghreb, Tunis included. In 1206 Temüjin becomes Genghis Khan.|Salah ad-Din a repris Jérusalem en 1187 ; sa famille, les Ayyoubides, règne sur l'Égypte et la Syrie. Les Almohades tiennent le Maghreb, Tunis comprise. En 1206, Temüjin devient Gengis Khan.|استعاد صلاح الدين القدس سنة 1187، وتحكم أسرته الأيوبية مصر والشام. يسيطر الموحدون على المغرب بما فيه تونس. وفي سنة 1206 يصبح تيموجين جنكيز خان.
1300|The Mongols, who sacked Baghdad in 1258, rule from China to Iran in separate khanates. The Mamluks stopped them at Ayn Jalut (1260). Tunis is the Hafsid capital, a city of scholars and trade.|Les Mongols, qui ont saccagé Bagdad en 1258, règnent de la Chine à l'Iran en khanats séparés. Les Mamelouks les ont arrêtés à Ayn Jalout (1260). Tunis est la capitale hafside, ville de savants et de commerce.|يحكم المغول، الذين خربوا بغداد سنة 1258، من الصين إلى إيران في خانيات منفصلة. أوقفهم المماليك في عين جالوت (1260). وتونس عاصمة الحفصيين ومدينة علم وتجارة.
1400|Timur is raiding from Delhi to Damascus, where he meets Ibn Khaldun, born in Tunis, in 1401. The Black Death has killed a large share of Europe and the Middle East. The Ming rule China.|Tamerlan ravage de Delhi à Damas, où il rencontre en 1401 Ibn Khaldoun, né à Tunis. La peste noire a tué une grande part de l'Europe et du Moyen-Orient. Les Ming règnent sur la Chine.|يغزو تيمورلنك من دلهي إلى دمشق، حيث يلتقي سنة 1401 ابن خلدون المولود في تونس. قتل الطاعون الأسود نسبة كبيرة من سكان أوروبا والشرق الأوسط. وتحكم أسرة مينغ الصين.
1500|The Ottomans have held Constantinople since 1453. Granada fell in 1492, the year Columbus reached the Caribbean; many Andalusians flee to the Maghreb. The Inca and Aztec empires are at their height.|Les Ottomans tiennent Constantinople depuis 1453. Grenade est tombée en 1492, l'année où Colomb atteint les Caraïbes ; beaucoup d'Andalous se réfugient au Maghreb. Incas et Aztèques sont à leur apogée.|القسطنطينية بيد العثمانيين منذ 1453. سقطت غرناطة سنة 1492، سنة وصول كولومبوس إلى الكاريبي، ولجأ كثير من الأندلسيين إلى المغرب. والإنكا والأزتك في أوجهما.
1530|Suleiman the Magnificent rules the Ottoman Empire. The Hafsids still hold Tunis, which Ottomans and Spaniards will fight over from 1534. Spain has destroyed the Aztec Empire; the Mughals have settled in Delhi.|Soliman le Magnifique règne sur l'Empire ottoman. Les Hafsides tiennent encore Tunis, que Ottomans et Espagnols se disputeront dès 1534. L'Espagne a détruit l'Empire aztèque ; les Moghols se sont installés à Delhi.|يحكم سليمان القانوني الدولة العثمانية. ما زال الحفصيون في تونس التي سيتنازع عليها العثمانيون والإسبان منذ 1534. دمرت إسبانيا إمبراطورية الأزتك، واستقر المغول في دلهي.
1600|Tunis has been Ottoman since 1574. Akbar rules the Mughal Empire, Shah Abbas makes Isfahan his capital, and the English East India Company is founded. The Atlantic slave trade is growing.|Tunis est ottomane depuis 1574. Akbar règne sur l'Empire moghol, Chah Abbas fait d'Ispahan sa capitale et la Compagnie anglaise des Indes est fondée. La traite atlantique s'amplifie.|تونس عثمانية منذ 1574. يحكم أكبر سلطنة المغول، ويجعل الشاه عباس أصفهان عاصمته، وتتأسس شركة الهند الشرقية الإنجليزية. وتتوسع تجارة الرقيق عبر الأطلسي.
1650|The Muradid beys govern Tunis, whose countryside and crafts were renewed by Moriscos expelled from Spain in 1609. The Taj Mahal is nearly finished; the Manchus have taken Beijing.|Les beys mouradites gouvernent Tunis, dont les campagnes et l'artisanat ont été renouvelés par les Morisques expulsés d'Espagne en 1609. Le Taj Mahal est presque achevé ; les Mandchous ont pris Pékin.|يحكم البايات المراديون تونس، وقد جدد الموريسكيون المطرودون من إسبانيا سنة 1609 ريفها وحرفها. يوشك تاج محل على الاكتمال، واستولى المانشو على بكين.
1700|After failing before Vienna in 1683, the Ottomans give up Hungary. Aurangzeb brings the Mughal Empire to its widest. In West Africa, the Asante are building a powerful kingdom.|Après l'échec devant Vienne en 1683, les Ottomans cèdent la Hongrie. Aurangzeb porte l'Empire moghol à sa plus grande étendue. En Afrique de l'Ouest, les Ashanti bâtissent un royaume puissant.|بعد الفشل أمام فيينا سنة 1683 يتخلى العثمانيون عن المجر. يبلغ أورنكزيب بسلطنة المغول أقصى اتساعها. وفي غرب إفريقيا يبني الأشانتي مملكة قوية.
1715|Hussein Ben Ali founded the Husainid dynasty in Tunis in 1705: it will reign until 1957. Louis XIV dies in France, and the War of the Spanish Succession has just ended.|Hussein Ben Ali a fondé la dynastie husseinite à Tunis en 1705 : elle régnera jusqu'en 1957. Louis XIV meurt en France et la guerre de Succession d'Espagne vient de finir.|أسس حسين بن علي الدولة الحسينية في تونس سنة 1705، وستحكم حتى 1957. يموت لويس الرابع عشر في فرنسا، وانتهت حرب الخلافة الإسبانية للتو.
1783|Britain recognises the independence of the United States. Hammouda Pasha has just begun a prosperous reign in Tunis. In India the Marathas and the East India Company are the main rivals.|La Grande-Bretagne reconnaît l'indépendance des États-Unis. Hammouda Pacha vient de commencer un règne prospère à Tunis. En Inde, Marathes et Compagnie des Indes sont les grands rivaux.|تعترف بريطانيا باستقلال الولايات المتحدة. بدأ حمودة باشا حكمًا مزدهرًا في تونس. وفي الهند يتنافس المراثا وشركة الهند الشرقية.
1800|Bonaparte has taken power in France after his Egyptian campaign. Haiti's enslaved people have freed themselves and will declare independence in 1804. Steam is changing British industry.|Bonaparte a pris le pouvoir en France après sa campagne d'Égypte. Les esclaves d'Haïti se sont libérés et proclameront l'indépendance en 1804. La vapeur transforme l'industrie britannique.|تولى بونابرت الحكم في فرنسا بعد حملته على مصر. حرر المستعبدون في هايتي أنفسهم وسيعلنون الاستقلال سنة 1804. ويغيّر البخار الصناعة البريطانية.
1815|Napoleon is beaten at Waterloo and the Congress of Vienna redraws Europe. Spanish America is fighting for independence. Muhammad Ali is transforming Egypt.|Napoléon est battu à Waterloo et le congrès de Vienne redessine l'Europe. L'Amérique espagnole se bat pour son indépendance. Méhémet Ali transforme l'Égypte.|يُهزم نابليون في واترلو ويعيد مؤتمر فيينا رسم أوروبا. تقاتل أمريكا الإسبانية من أجل استقلالها. ويغيّر محمد علي مصر.
1880|Tunisia, the first Arab country with a constitution (1861), is one year away from the French protectorate. Germany and Italy are now unified. The scramble for Africa is about to begin.|La Tunisie, premier pays arabe doté d'une constitution (1861), est à un an du protectorat français. L'Allemagne et l'Italie sont unifiées. Le partage de l'Afrique va commencer.|تونس، أول بلد عربي له دستور (1861)، على بعد سنة من الحماية الفرنسية. توحدت ألمانيا وإيطاليا، ويوشك تقاسم إفريقيا أن يبدأ.
1900|European empires cover most of Africa and much of Asia. Ethiopia stays independent after beating Italy at Adwa (1896). The Boxer uprising shakes China.|Les empires européens couvrent presque toute l'Afrique et une grande partie de l'Asie. L'Éthiopie reste indépendante après sa victoire d'Adoua sur l'Italie (1896). La révolte des Boxers secoue la Chine.|تغطي الإمبراطوريات الأوروبية معظم إفريقيا وجزءًا كبيرًا من آسيا. بقيت إثيوبيا مستقلة بعد هزيمتها إيطاليا في عدوة (1896). وتهز ثورة الملاكمين الصين.
1914|The First World War breaks out in August. Tens of thousands of Tunisians, Algerians and Moroccans will be sent to the front. China has been a republic since 1912.|La Première Guerre mondiale éclate en août. Des dizaines de milliers de Tunisiens, d'Algériens et de Marocains seront envoyés au front. La Chine est une république depuis 1912.|تندلع الحرب العالمية الأولى في أغسطس. سيُرسَل عشرات الآلاف من التونسيين والجزائريين والمغاربة إلى الجبهة. والصين جمهورية منذ 1912.
1920|The Ottoman, Austro-Hungarian and Russian empires are gone; France and Britain share out the Arab provinces as mandates. The Destour party is founded in Tunis.|Les empires ottoman, austro-hongrois et russe ont disparu ; la France et la Grande-Bretagne se partagent les provinces arabes en mandats. Le parti du Destour est fondé à Tunis.|انتهت الإمبراطوريات العثمانية والنمساوية المجرية والروسية، وتتقاسم فرنسا وبريطانيا الولايات العربية انتدابًا. ويتأسس الحزب الدستوري في تونس.
1930|The Great Depression spreads around the world. Gandhi walks to the sea in the Salt March. Turkey has been a republic since 1923.|La Grande Dépression gagne le monde entier. Gandhi marche jusqu'à la mer contre l'impôt sur le sel. La Turquie est une république depuis 1923.|ينتشر الكساد الكبير في العالم. يسير غاندي إلى البحر احتجاجًا على ضريبة الملح. وتركيا جمهورية منذ 1923.
1938|Germany annexes Austria; Japan is at war in China. In Tunis, on 9 April, police fire on demonstrators calling for a parliament: Tunisia remembers it as Martyrs' Day.|L'Allemagne annexe l'Autriche ; le Japon est en guerre en Chine. À Tunis, le 9 avril, la police tire sur des manifestants qui réclament un parlement : c'est la fête des Martyrs.|تضم ألمانيا النمسا، واليابان في حرب مع الصين. وفي تونس، يوم 9 أفريل، تطلق الشرطة النار على متظاهرين يطالبون ببرلمان: إنه عيد الشهداء.
1945|The Second World War ends, with some 60 million dead or more. The United Nations and the Arab League are born. The colonies are asking for their freedom.|La Seconde Guerre mondiale s'achève, avec quelque 60 millions de morts ou plus. L'ONU et la Ligue arabe naissent. Les colonies réclament leur liberté.|تنتهي الحرب العالمية الثانية بنحو 60 مليون قتيل أو أكثر. تولد الأمم المتحدة وجامعة الدول العربية، وتطالب المستعمرات بحريتها.
1960|Seventeen African countries become independent this year; Tunisia and Morocco have been since 1956, and Algeria is still at war with France. The Cold War divides the world.|Dix-sept pays africains deviennent indépendants cette année ; la Tunisie et le Maroc le sont depuis 1956, l'Algérie est encore en guerre contre la France. La guerre froide divise le monde.|ينال سبعة عشر بلدًا إفريقيًا استقلاله هذه السنة. تونس والمغرب مستقلان منذ 1956، والجزائر ما زالت في حرب مع فرنسا. وتقسم الحرب الباردة العالم.
1994|The Soviet Union broke up in 1991 and fifteen states replaced it. South Africa elects Nelson Mandela. Rwanda suffers a genocide.|L'Union soviétique s'est disloquée en 1991 et quinze États l'ont remplacée. L'Afrique du Sud élit Nelson Mandela. Le Rwanda subit un génocide.|تفكك الاتحاد السوفيتي سنة 1991 وحلت محله خمس عشرة دولة. تنتخب جنوب إفريقيا نيلسون مانديلا، وتشهد رواندا إبادة جماعية.
2010|On 17 December, Mohamed Bouazizi sets himself alight in Sidi Bouzid: the Tunisian revolution begins, and other Arab countries follow. This is the last map.|Le 17 décembre, Mohamed Bouazizi s'immole à Sidi Bouzid : la révolution tunisienne commence, et d'autres pays arabes suivent. C'est la dernière carte.|يوم 17 ديسمبر يضرم محمد البوعزيزي النار في نفسه بسيدي بوزيد: تبدأ الثورة التونسية وتتبعها بلدان عربية أخرى. هذه آخر خريطة.`,

// Mistakes of the source maps, put right: year | name on the map | right name | [west,south,east,north]
// With a box, only that part is renamed; "" = left out.
fixes: [
[-2000,'Thai','Neolithic China'],[-1500,'Zhoa','Shang'],[-1000,'Zhoa','Zhou states'],[-700,'Zhoa','Zhou states'],
[-1500,'Kingdom of David and Solomon','Canaan'],[-700,'Kingdom of David and Solomon','Levantine kingdoms'],
[-100,'Mauryan Empire','Shunga Empire'],[-100,'Kushan Empire','Yuezhi'],
[1100,'Fatimid Caliphate','Zirids and Hammadids',[-5,20,11.6,38]],[1100,'Duchy of Benevento','Norman Sicily'],
[1200,'Fatimid Caliphate','Almohad Caliphate',[-5,20,15,38]],[1200,'Fatimid Caliphate','Ayyubid Sultanate'],[1200,'Duchy of Benevento','Norman Sicily'],
[1200,'Buwayhid Emirates','Abbasid Caliphate',[36,24,47,43]],[1200,'Buwayhid Emirates','Khwarazmian dynasty'],[1200,'Buyid dynasty','Khwarazmian dynasty'],
[1300,'Hafsid Caliphate','Zayyanid Caliphate',[-3,30,4,38]],[1400,'Hafsid Caliphate','Zayyanid Caliphate',[-3,30,4,38]],
[1400,'Great Khanate','Joseon',[124.6,33,131,41.6]],[1400,'Great Khanate','Northern Yuan',[80,42,142,60]],[1400,'Great Khanate','Ming Chinese Empire'],
[1400,'Seljuk Caliphate','Anatolian beyliks'],[1400,'Shogun Japan (Kamakura)','Ashikaga Japan'],[1500,'Korea','Joseon'],
[1530,'Ottoman Empire','Hafsid Caliphate',[7.5,33.6,11.4,38]],[1880,'Ottoman Empire','Tunis',[7.5,32.2,11.5,38]],
[1914,'Manchu Empire','Republic of China'],[1914,'Bulgaria','Ottoman Empire',[26.2,40,29.3,41.9]],
[1914,'Armenia','Russian Empire'],[1914,'Azerbaijan','Russian Empire'],[1914,'Georgia','Russian Empire'],
[1920,'White Russia','Soviet Russia'],[1920,'USSR','Soviet Russia'],[1930,'White Russia','USSR'],[1930,'Far Eastern SSR','USSR'],
[1920,'Hejaz','Yemen',[42.6,12,46.5,17]],[1930,'Hejaz','Yemen',[42.6,12,46.5,17]],[1930,'Hejaz','Arabia (Nejd)'],[1930,'Hail','Arabia (Nejd)'],
[1938,'Hejaz','Yemen',[42.6,12,46.5,17]],[1938,'Hejaz',''],[1938,'Hail','Saudi Arabia'],[1938,"Emirate of Bin Shal'an",'Saudi Arabia'],
[1938,'Israel',''],[1945,'Israel','Mandatory Palestine (GB)'],[1945,'Zaire','Belgian Congo'],[1945,'Congo','Congo (France)'],
[1960,'Zaire','Congo-Léopoldville'],
// Name chosen by Karim for his site
[1960,'Israel','Occupied Palestine'],[1994,'Israel','Occupied Palestine'],[2010,'Israel','Occupied Palestine']],
// Who ruled a territory when the source does not say it
under: `
1880|United Kingdom|Cape Colony;Ceylon;British Guiana;Natal;Lagos;Fiji;Canada;New South Wales (UK);Queensland (UK);South Australia (UK);Victoria (UK);Western Australia (UK);Northern Territory (UK);Malta
1880|Ottoman Empire|Tunis
1880|France|French Guiana;Gabon;Guadeloupe
1880|Netherlands|Dutch Guiana
1880|Spain|Philippines
1900|France|Tunisia;Algeria;Madagascar;Imerina;Ivory Coast;Senegal;French Guiana;Gabon;Guadeloupe;Congo;Dahomey
1900|United Kingdom|Egypt;India;Ceylon;British Guiana;Cape Colony;Natal;Lagos;Gambia;Sierra Leone;Fiji;Malta;Canada;Uganda;Buganda;Bunyoro;Barotse;Basutoland
1900|Portugal|Angola;Portuguese East Africa;Portuguese Guinea
1900|Netherlands|Dutch Guiana
1900|United States|Philippines
1914|France|Tunisia;Morocco;French Guiana;Guadeloupe;Martinique
1914|United Kingdom|Ceylon;Malaya;Sierra Leone;Gambia, The;Uganda;Guyana;Belize;Barbados;Fiji;Brunei;Malta;Kuwait
1914|Netherlands|Netherlands Indies;Suriname
1914|United States|Philippines;Puerto Rico
1914|Denmark|Iceland
1920,1930|France|Tunisia;Algeria;Morocco;Annam;Cochin China;French Indo-China;French Guiana;Guadeloupe;Martinique;Madagascar (France);Togo
1920,1930|United Kingdom|Botswana;Brunei;Ceylon;Fiji;Gambia, The;Ghana;Guyana;Jamaica;Kenya;Lesotho;Malawi;Malaysia;Nigeria;Sierra Leone;Sudan;Swaziland;Tanzania, United Republic of;Uganda;Zambia;Zimbabwe;Belize;Barbados;Trinidad
1920,1930|Portugal|Angola;Mozambique;Guinea-Bissau
1920,1930|Italy|Eritrea
1920,1930|Netherlands|Dutch East Indies;Suriname
1920,1930|Belgium|Burundi
1920,1930|United States|Philippines;Puerto Rico
1920,1930|Australia|Papua New Guinea
1938|France|Tunisia;Laos;Cambodia;French Guiana;Guadeloupe;Martinique;French Somaliland;Togo
1938|United Kingdom|India;Ceylon;Sudan;Malawi;Gambia, The;Guyana;Jamaica;Belize;Barbados;Bahamas;Fiji;Trinidad;Brunei
1938|Italy|Libya
1938|Portugal|Guinea-Bissau
1938|Belgium|Burundi
1938|Netherlands|Suriname
1938|United States|Puerto Rico
1945|France|Benin;Burkina Faso;Cameroon;Central African Republic;Congo;Congo (France);Djibouti;Gabon;Togo;French Guiana
1945|United Kingdom|India;Pakistan;Bangladesh;Sri Lanka;Jordan;Malaysia;Mandatory Palestine (GB);Burma;Guyana;Barbados;Belize;Fiji;Bahamas;Brunei;Kuwait;Qatar;United Arab Emirates;Trinidad
1945|Belgium|Burundi;Rwanda;Belgian Congo
1945|South Africa|Namibia
1945|United States|Philippines;Puerto Rico
1945|Netherlands|Suriname
1945|Australia|Papua New Guinea
1960|France|Algeria;Djibouti;French Guiana
1960|United Kingdom|Kenya;Uganda;Tanzania, United Republic of;Zambia;Zimbabwe;Malawi;Botswana;Lesotho;Swaziland;Gambia, The;Sierra Leone;Guyana;Belize;Jamaica;Trinidad;Bahamas;Kuwait;Qatar;United Arab Emirates;Brunei;Fiji
1960|Portugal|Angola;Mozambique;Guinea-Bissau
1960|Belgium|Rwanda;Burundi
1960|South Africa|Namibia
1960|Australia|Papua New Guinea
1960|Netherlands|Suriname
1960|China|Tibet
1960|Ethiopia|Eritrea
1960|United States|Puerto Rico
1960|Jordan|West Bank
1960|Egypt|Gaza Strip
1994,2010|France|French Guiana;Guadeloupe;Martinique
1994,2010|Denmark|Greenland`,
// Absent from the source maps: outlines from Natural Earth (public domain)
adds: {
gaza: [[34.48,31.58],[34.51,31.56],[34.53,31.52],[34.5,31.49],[34.37,31.39],[34.35,31.36],[34.35,31.31],[34.32,31.26],[34.26,31.22],[34.23,31.26],[34.2,31.31],[34.28,31.38],[34.37,31.47],[34.48,31.58]],
bank: [[35.56,32.38],[35.56,32.15],[35.53,32.08],[35.54,31.94],[35.56,31.77],[35.5,31.69],[35.46,31.49],[35.39,31.49],[35.22,31.38],[35.04,31.36],[34.88,31.36],[34.93,31.49],[34.95,31.61],[35.06,31.68],[35.13,31.73],[35.21,31.78],[35.11,31.82],[34.95,31.82],[34.99,31.91],[34.98,32.03],[34.95,32.18],[35.01,32.27],[35.03,32.37],[35.09,32.48],[35.22,32.54],[35.39,32.49],[35.48,32.4],[35.56,32.38]]
},

// Names: as on the maps (;) = EN | FR | AR | Wikipedia article in English (empty: same as EN)
names: `
Neolithic Farmers=Neolithic farmers|Premiers agriculteurs|المزارعون الأوائل|Neolithic
Hunters-gatherers=Hunter-gatherers|Chasseurs-cueilleurs|صيادون وجامعو ثمار|Hunter-gatherer
Levantine Corridor (Neolithic Farmers)=First farmers of the Levant|Premiers agriculteurs du Levant|أوائل مزارعي الشام|Pre-Pottery Neolithic
Highland Mesolithic Hunter-Foragers;Alluvial Lowland Mesolithic Hunter-Foragers;Coastal and Woodland Mesolithic Hunter-Foragers;Steppe Mesolithic Hunter-Foragers=Mesolithic hunter-gatherers|Chasseurs-cueilleurs du Mésolithique|صيادو العصر الحجري الوسيط|Mesolithic
Aboriginal tribes;Australian aboriginal hunter-gatherers=Aboriginal Australians|Aborigènes d'Australie|سكان أستراليا الأصليون|Aboriginal Australians
Aboriginal Tasmanians;Tasmanian hunter-gatherers=Aboriginal Tasmanians|Aborigènes de Tasmanie|سكان تسمانيا الأصليون|Aboriginal Tasmanians
Austronesians=Austronesians|Austronésiens|الأسترونيزيون|Austronesian peoples
Jōmon;Late Jomon culture=Jōmon culture|Culture Jōmon|حضارة جومون|Jōmon period
Khoisan=Khoisan|Khoïsan|الخويسان|Khoisan
Okhotsk culture=Okhotsk culture|Culture d'Okhotsk|ثقافة أوخوتسك|
Bantu;Bantu peoples=Bantu peoples|Bantous|شعوب البانتو|Bantu peoples
Ainu;Ainus=Ainu|Aïnous|الأينو|Ainu people
Dravidians=Dravidians|Dravidiens|الدرافيديون|Dravidian peoples
Elam=Elam|Élam|عيلام|
Hurrian Kingdoms=Hurrian kingdoms|Royaumes hourrites|الممالك الحورية|Hurrians
Norte Chico=Caral (Norte Chico)|Caral (Norte Chico)|كارال (نورتي تشيكو)|Caral–Supe civilization
Valdivia=Valdivia culture|Culture de Valdivia|ثقافة فالديفيا|
Dapenkeng culture;Dakapeng culture=Dapenkeng culture|Culture de Dapenkeng|ثقافة دابنكنغ|
Cycladic=Cycladic culture|Civilisation des Cyclades|الحضارة الكيكلادية|Cycladic culture
Egypt=Egypt|Égypte|مصر|
Indus valley civilization=Indus Valley Civilisation|Civilisation de l'Indus|حضارة وادي السند|Indus Valley Civilisation
Kerma=Kerma|Kerma|كرمة|Kerma culture
Minoan=Minoans|Minoens|المينويون|Minoan civilization
Semites=Semitic peoples|Peuples sémitiques|الشعوب السامية|Ancient Semitic-speaking peoples
Ur=Sumer|Sumer|سومر|
city-states=City-states of Mesopotamia|Cités-États de Mésopotamie|دويلات بلاد الرافدين|History of Mesopotamia
Namazga=Namazga culture|Culture de Namazga|ثقافة نمازكاه|Namazga-Tepe
Afanasevo=Afanasievo culture|Culture d'Afanasievo|ثقافة أفاناسييفو|
Yamnaya culture=Yamnaya culture|Culture Yamna|ثقافة اليامنايا|
Andronovo=Andronovo culture|Culture d'Andronovo|ثقافة أندرونوفو|
Sintashta=Sintashta culture|Culture de Sintashta|ثقافة سينتاشتا|
Catacomb culture=Catacomb culture|Culture des catacombes|ثقافة السراديب|
Beaker=Bell Beaker culture|Culture campaniforme|ثقافة الأقداح الجرسية|
Únětice=Únětice culture|Culture d'Únětice|ثقافة أونيتيتسه|
Oxus=Oxus civilisation|Civilisation de l'Oxus|حضارة أوكسوس|Bactria–Margiana Archaeological Complex
Anatolian tribes=Peoples of Anatolia|Peuples d'Anatolie|شعوب الأناضول|Anatolian peoples
Canaan=Canaan|Canaan|كنعان|
Hittites=Hittites|Hittites|الحيثيون|
Neolithic China=Neolithic China (Longshan)|Chine néolithique (Longshan)|الصين في العصر الحجري الحديث (لونغشان)|Longshan culture
Xia=Xia dynasty|Dynastie Xia|أسرة شيا|
Shang=Shang dynasty|Dynastie Shang|أسرة شانغ|
Zhou states=Zhou dynasty|Dynastie Zhou|أسرة جو|
Wu=Wu|Wu|وو|Wu (state)
Sinic=Chinese peoples|Peuples chinois|الشعوب الصينية|Huaxia
Koreans;Paleo-Koreans=Early Koreans|Premiers Coréens|الكوريون الأوائل|Mumun pottery period
Saharan pastoral nomads;Saharan Nomadic Tribes=Saharan nomads|Nomades du Sahara|رحّل الصحراء|History of the Sahara
Finno-Ugric taiga hunter-gatherers=Finno-Ugric peoples|Peuples finno-ougriens|الشعوب الفنلندية الأوغرية|Finno-Ugric peoples
Paleo-Siberian hunter-gatherers=Paleo-Siberian peoples|Peuples paléo-sibériens|شعوب سيبيريا القديمة|Paleosiberian languages
Austro-Asiatic rice cultures=Austroasiatic rice farmers|Riziculteurs austroasiatiques|مزارعو الأرز الأستروآسيويون|Austroasiatic languages
Tibeto-Burmanese=Tibeto-Burman peoples|Peuples tibéto-birmans|الشعوب التبتية البورمية|Sino-Tibetan languages
Arctic marine mammal hunters=Arctic hunters|Chasseurs de l'Arctique|صيادو القطب الشمالي|Arctic small tool tradition
Archaic Amerindian hunter-gatherers;Eastern North American hunter-gatherers;Plain bison hunters;Desert hunter-gatherers;Subarctic forest hunter-gatherers;Plateau fichers and hunter gatherers;North American Pacific foraging, hunting and fishing peoples=First peoples of North America|Premiers peuples d'Amérique du Nord|شعوب أمريكا الشمالية الأولى|Pre-Columbian era
Mesoamerican hunter-gatherers and maïze farmers;Maize farmers=Maize farmers|Cultivateurs de maïs|مزارعو الذرة|Mesoamerica
Amazon hunter-gatherers;Manioc farmers;Savanna hunter-gatherers=Peoples of the Amazon|Peuples d'Amazonie|شعوب الأمازون|Indigenous peoples in Brazil
Andean hunter-gatherers;Andean states and chiefdoms=Peoples of the Andes|Peuples des Andes|شعوب الأنديز|Andean civilizations
Pampas cultures=Peoples of the Pampas|Peuples de la Pampa|شعوب البامبا|Pampas
Patagonian shellfish and marine mammal hunters=Peoples of Patagonia|Peuples de Patagonie|شعوب باتاغونيا|Patagonia
Caribbean hunter-gatherers=Peoples of the Caribbean|Peuples des Caraïbes|شعوب الكاريبي|Indigenous peoples of the Caribbean
Shellfish gatherers=Coastal gatherers|Cueilleurs des côtes|جامعو أصداف السواحل|Hunter-gatherer
Papuan neolithic farmers;Papuans;Papuan=Papuans|Papous|البابويون|Indigenous people of New Guinea
West African cereal farmers=West African farmers|Agriculteurs d'Afrique de l'Ouest|مزارعو غرب إفريقيا|History of West Africa
Ethiopian highland farmers;Ethiopian Highland Peoples=Peoples of the Ethiopian highlands|Peuples des hauts plateaux éthiopiens|شعوب الهضبة الإثيوبية|Ethiopian Highlands
Iron Age megalith cultures;Iron Age chieftainships=Megalith builders of South India|Cultures mégalithiques d'Inde du Sud|ثقافات الميغاليث في جنوب الهند|Iron Age in India
Arabian pastoral nomads;Arabs;Bedouins=Arabs|Arabes|العرب|
Arameans=Arameans|Araméens|الآراميون|
state societies and Aramaean kingdoms=States of the Zagros and Levant|États du Zagros et du Levant|دول زاغروس والشام|Kassites
Assyria=Assyria|Assyrie|آشور|
Babylonia=Babylonia|Babylonie|بابل|
Berbers;Berber Tribes=Berbers (Amazigh)|Berbères (Amazighs)|الأمازيغ|Berbers
Mauri=Mauri (Berbers)|Maures (Berbères)|المور (أمازيغ)|Mauri
Celtiberians=Celtiberians|Celtibères|الكلتيبيريون|
Chorrera=Chorrera culture|Culture Chorrera|ثقافة تشوريرا|
Cimerians=Cimmerians|Cimmériens|الكيميريون|
Greek city-states;Greek colonies=Greek city-states|Cités grecques|المدن اليونانية|Polis
Guanches=Guanches|Guanches|الغوانش|
Illyrians=Illyrians|Illyriens|الإيليريون|
Iranian pastoralists=Iranian peoples|Peuples iraniens|الشعوب الإيرانية|Iranian peoples
Proto-Altaic pastoralists=Steppe herders|Pasteurs des steppes|رعاة السهوب|Eurasian nomads
Karasuk culture=Karasuk culture|Culture de Karassouk|ثقافة كاراسوك|
Kingdom of David and Solomon=Kingdom of David and Solomon|Royaume de David et Salomon|مملكة داود وسليمان|Kingdom of Israel (united monarchy)
Levantine kingdoms=Kingdoms of the Levant|Royaumes du Levant|ممالك الشام|History of the ancient Levant
Kush=Kush|Koush|كوش|Kingdom of Kush
Meroe=Meroë (Kush)|Méroé (Koush)|مروي (كوش)|Meroë
N. European Bronze Age cultures=Nordic Bronze Age|Âge du bronze nordique|العصر البرونزي الشمالي|Nordic Bronze Age
Olmec=Olmecs|Olmèques|الأولمك|
Phrygians=Phrygians|Phrygiens|الفريجيون|
Saami;Sámi;Samis;Sami=Sámi|Samis|السامي|Sámi peoples
Saba=Saba (Sheba)|Saba|سبأ|Sabaeans
Hadramaut=Hadramaut|Hadramaout|حضرموت|Hadhramaut
Qataban=Qataban|Qataban|قتبان|
Maan=Ma'in|Ma'in|معين|Ma'in
Thrace=Thrace|Thrace|تراقيا|Thracians
Tibetans;Proto-Tibetan cultures=Tibetans|Tibétains|التبتيون|Tibetan people
Urartu=Urartu|Ourartou|أورارتو|
Urnfield cultures=Urnfield culture|Culture des champs d'urnes|ثقافة حقول الجرار|Urnfield culture
Vedic Aryans=Vedic India|Inde védique|الهند الفيدية|Vedic period
Burmese=Burmese peoples|Peuples birmans|الشعوب البورمية|Bamar people
Chavin=Chavín|Chavín|تشافين|Chavín culture
La Tène culture=La Tène culture|Culture de La Tène|ثقافة لا تين|
Hallstatt culture=Hallstatt culture|Culture de Hallstatt|ثقافة هالشتات|
Lusatian culture=Lusatian culture|Culture lusacienne|ثقافة لوساتيا|
Celts;Celtic kingdoms=Celts|Celtes|الكلت|
Proto-Scythian culture;Scythians;Saces;Saka Kingdom=Scythians|Scythes|السكيثيون|
Sarmates=Sarmatians|Sarmates|السارماتيون|
Achaemenid Empire=Achaemenid Empire|Empire perse achéménide|الإمبراطورية الأخمينية|
Carthaginian Empire;Carthage=Carthage|Carthage|قرطاج|Ancient Carthage
Etrurians=Etruscans|Étrusques|الإتروسكان|Etruscan civilization
Rome;Roman Republic=Roman Republic|République romaine|الجمهورية الرومانية|
Roman Empire=Roman Empire|Empire romain|الإمبراطورية الرومانية|
Rome (Constantinus)=Roman Empire (Constantius)|Empire romain (Constance)|الإمبراطورية الرومانية (قسطنطيوس)|Tetrarchy
Rome (Maximian)=Roman Empire (Maximian)|Empire romain (Maximien)|الإمبراطورية الرومانية (ماكسيميان)|Tetrarchy
Rome (Galerius)=Roman Empire (Galerius)|Empire romain (Galère)|الإمبراطورية الرومانية (غاليريوس)|Tetrarchy
Rome (Diocletianus)=Roman Empire (Diocletian)|Empire romain (Dioclétien)|الإمبراطورية الرومانية (دقلديانوس)|Tetrarchy
Hindu kingdoms;Hindu kingdoms and republics;Hindu states;minor Hindu kingdoms;minor Hindu and Buddhist states;minor Hindu and Buddhist kingdoms=Kingdoms of India|Royaumes de l'Inde|ممالك الهند|History of India
Magadha=Magadha|Magadha|ماغادا|
Simhala;Sinhalese kingdom;Sinhalese kingdoms=Sinhalese kingdom|Royaume cinghalais|المملكة السنهالية|Sinhalese monarchy
Blemmyes;Beja people;Bega=Beja|Bedjas|البجا|Beja people
Adena Culture=Adena culture|Culture Adena|ثقافة أدينا|
Hopewell Culture=Hopewell tradition|Tradition Hopewell|ثقافة هوبويل|
Donghu tribes=Donghu|Donghu|دونغهو|Donghu people
Germanic tribes=Germanic peoples|Peuples germaniques|الشعوب الجرمانية|Germanic peoples
Gojoseon=Gojoseon|Gojoseon|غوجوسون|
Paracas=Paracas culture|Culture Paracas|ثقافة باراكاس|
Xiongnu;Southern Xiongnu=Xiongnu|Xiongnu|شيونغنو|
Yayoi=Yayoi culture|Culture Yayoi|ثقافة يايوي|Yayoi period
Zapotec;Monte Albán;Zapotec Empire=Zapotecs|Zapotèques|الزابوتيك|Zapotec civilization
Zhangzhung Kingdom=Zhangzhung|Zhang Zhung|تشانغ تشونغ|
Armenia=Armenia|Arménie|أرمينيا|
Bosporan Kingdom;Bosporian Kingdom=Bosporan Kingdom|Royaume du Bosphore|مملكة البوسفور|
Cappadocia=Cappadocia|Cappadoce|كبادوكيا|
Colchis=Colchis|Colchide|كولخيس|
Empire of Alexander=Empire of Alexander|Empire d'Alexandre|إمبراطورية الإسكندر|Macedonia (ancient kingdom)
Maya chiefdoms and states;Maya states;Maya city-states;Mayas=Maya|Mayas|المايا|Maya civilization
Qin=Qin|Qin|تشين|Qin (state)
Yue=Yue|Yue|يوي|Baiyue
Teotihuacan=Teotihuacan|Teotihuacan|تيوتيهواكان|
Kingdom of Antigonus=Kingdom of Antigonus|Royaume d'Antigone|مملكة أنتيغونوس|Antigonus I Monophthalmus
Kingdom of Kassander=Kingdom of Cassander|Royaume de Cassandre|مملكة كاساندر|Cassander
Kingdom of Lysimachus=Kingdom of Lysimachus|Royaume de Lysimaque|مملكة ليسيماخوس|Lysimachus
Mauryan Empire=Maurya Empire|Empire maurya|الإمبراطورية الماورية|
Shunga Empire=Shunga Empire|Empire Shunga|إمبراطورية شونغا|
Nabatean Kingdom=Nabataean Kingdom|Royaume nabatéen|مملكة الأنباط|
Ptolemaic Kingdom=Ptolemaic Kingdom|Égypte lagide (Ptolémées)|المملكة البطلمية|
Seleucid Kingdom=Seleucid Empire|Empire séleucide|الإمبراطورية السلوقية|
Bactria=Greco-Bactrian Kingdom|Royaume gréco-bactrien|المملكة الإغريقية البخترية|
Han Empire;Han=Han dynasty|Dynastie Han|أسرة هان|
Kingdom of Gala;Numidia=Numidia|Numidie|نوميديا|
Kingdom of Syphax=Numidia (Syphax)|Numidie (Syphax)|نوميديا (سيفاقس)|Syphax
Mauretania=Mauretania|Maurétanie|موريطنية|
Macedon and Hellenic League=Macedon|Macédoine|مقدونيا|Macedonia (ancient kingdom)
Min-Yue=Minyue|Minyue|مين يوي|
Nan-Yue=Nanyue|Nanyue|نانيوي|
Parthia;Parthian Empire=Parthian Empire|Empire parthe|الإمبراطورية الفرثية|
Suren Kingdom=Indo-Parthian Kingdom|Royaume indo-parthe|المملكة الهندية الفرثية|
Pergamon=Pergamon|Pergame|بيرغامون|Kingdom of Pergamon
Turcik tribes=Turkic peoples|Peuples turcs|الشعوب التركية|Turkic peoples
Tungus;Tungusic Tribes=Tungusic peoples|Peuples toungouses|الشعوب التونغوسية|Tungusic peoples
Yuezhi=Yuezhi|Yuezhi|يويجي|
Malays;Malay;Malaysian Islamic states=Malay states|États malais|الدول الملايوية|Malays (ethnic group)
Mon-Khmer=Mon and Khmer|Môns et Khmers|المون والخمير|Mon people
Dacians;Dacia=Dacians|Daces|الداقيون|Dacians
Kushan Empire;Kushan Principalities=Kushan Empire|Empire kouchan|الإمبراطورية الكوشانية|
Nazca=Nazca|Nazca|نازكا|Nazca culture
Moche=Moche|Moche|موتشي|Moche culture
Axum=Axum|Axoum|أكسوم|Kingdom of Aksum
Himyarite Kingdom=Himyar|Himyar|حمير|Himyar
Judea=Judaea|Judée|يهودا|Judaea (Roman province)
Odrysian Kingdom=Odrysian Kingdom|Royaume odryse|المملكة الأودريسية|Odrysian kingdom
Kalinga=Kalinga|Kalinga|كالينغا|Kalinga (region)
Satavahanihara=Satavahana Empire|Empire Satavahana|إمبراطورية ساتافاهانا|Satavahana dynasty
Koguryo=Goguryeo|Koguryo|غوغوريو|
Paekche=Baekje|Paekche|بايكتشي|
Silla;Silia=Silla|Silla|سيلا|
Gaya=Gaya|Kaya|غايا|Gaya confederacy
Alans;Caucasian Alans=Alans|Alains|الآلان|
Yueban=Yueban|Yueban|يويبان|
Chola;Cholas;Chola Empire=Chola|Chola|تشولا|Chola Empire
Empire of Ghana=Ghana Empire|Empire du Ghana|إمبراطورية غانة|
Gupta Empire=Gupta Empire|Empire gupta|إمبراطورية غوبتا|
Jin;Jin Empire=Jin dynasty|Dynastie Jin|أسرة جين|Jin dynasty (266–420)
Han Zhao=Han-Zhao|Han-Zhao|هان جاو|Han-Zhao
Sixteen Kingdoms=Sixteen Kingdoms|Seize Royaumes|الممالك الست عشرة|
Toba Wei=Northern Wei|Wei du Nord|وي الشمالية|
Eastern Roman Empire=Eastern Roman Empire|Empire romain d'Orient|الإمبراطورية الرومانية الشرقية|Byzantine Empire
Western Roman Empire=Western Roman Empire|Empire romain d'Occident|الإمبراطورية الرومانية الغربية|
Byzantine Empire=Byzantine Empire|Empire byzantin|الإمبراطورية البيزنطية|
Hunnic Empire;Huns=Huns|Huns|الهون|
Persia=Persia|Perse|فارس|History of Iran
Sasanian Empire=Sasanian Empire|Empire sassanide|الإمبراطورية الساسانية|
Sasanian dependencies=Yemen (under the Sasanians)|Yémen (sous les Sassanides)|اليمن (تحت الساسانيين)|Sasanian Yemen
Mazun=Mazun (Oman)|Mazun (Oman)|مزون (عمان)|History of Oman
Ruanruan=Rouran|Ruanruan|روران|Rouran Khaganate
Franks;Frankish Kingdom;Neustria=Franks|Francs|الفرنجة|Francia
Visigoths;Visigothic Kingdom=Visigoths|Wisigoths|القوط الغربيون|Visigothic Kingdom
Ostrogoths=Ostrogoths|Ostrogoths|القوط الشرقيون|
Vandals=Vandal Kingdom|Royaume vandale|مملكة الوندال|
Burgundians=Burgundians|Burgondes|البورغنديون|
Anglo-Saxons=Anglo-Saxons|Anglo-Saxons|الأنغلوساكسون|
Suebi=Suebi|Suèves|السويبيون|Kingdom of the Suebi
Champa;Champa City States=Champa|Champa|تشامبا|
Funan=Funan|Fou-nan|فونان|
Chen-La=Chenla|Chenla|تشنلا|
Makkura=Makuria|Makurie|المقرة|
Alwa=Alodia (Alwa)|Alodie (Alwa)|علوة|Alodia
Nobatia=Nobatia|Nobatie|نوباتيا|
Pallavas;Pallava state;Pallava=Pallava|Pallava|بالافا|Pallava dynasty
Pandyas;Pandya state=Pandya|Pandya|بانديا|Pandya dynasty
Cheras=Chera|Chera|تشيرا|Chera dynasty
Chalukyas;Chalukya Empire;Western Chalukyas=Chalukya|Chalukya|تشالوكيا|Chalukya dynasty
Vakataka=Vakataka|Vakataka|فاكاتاكا|Vakataka dynasty
Yamato=Yamato (Japan)|Yamato (Japon)|ياماتو (اليابان)|Yamato period
Avars=Avars|Avars|الآفار|Pannonian Avars
Bulgars;Volga Bulgars;Danube Bulgars=Bulgars|Bulgares|البلغار|
Bulgar Khanate=Bulgaria|Bulgarie|بلغاريا|History of Bulgaria
Khazars=Khazars|Khazars|الخزر|
Slavs;Proto-Slavs;Slavonic tribes;Slavic tribes=Slavs|Slaves|السلاف|Early Slavs
Göktürks=Göktürks|Göktürks|الكوك تورك|First Turkic Khaganate
Western Gokturk Khaganate=Western Turkic Khaganate|Khaganat turc occidental|الخاقانية التركية الغربية|
Sui Empire=Sui dynasty|Dynastie Sui|أسرة سوي|
Tang Empire=Tang dynasty|Dynastie Tang|أسرة تانغ|
Tufan Empire;Tibetan Empire=Tibetan Empire|Empire du Tibet|الإمبراطورية التبتية|
Huari Empire=Wari Empire|Empire huari|إمبراطورية واري|
Tiahuanaco Empire=Tiwanaku|Tiwanaku|تيواناكو|
Lombard principalities;Lombard duchies=Lombards|Lombards|اللومبارد|
Kanauj=Kannauj|Kannauj|قنوج|
Chauhans=Chauhan (Rajputs)|Chauhan (Rajputs)|تشوهان (راجبوت)|Chahamanas of Shakambhari
Hejaz=Hejaz|Hedjaz|الحجاز|
Dvaravati=Dvaravati|Dvaravati|دفارافاتي|
Mataram=Mataram|Mataram|ماتارام|Mataram kingdom
minor states under Indian influence=Indianised states|États indianisés|ممالك متأثرة بالهند|Greater India
Umayyad Caliphate=Umayyad Caliphate|Califat omeyyade|الدولة الأموية|
Aures=Aurès|Aurès|الأوراس|Kingdom of the Aurès
Barghawata=Barghawata|Berghouata|برغواطة|
Magyars=Magyars|Magyars|المجر|Hungarians
Karluks=Karluks|Karlouks|القارلوق|
Uyghurs=Uyghurs|Ouïghours|الأويغور|Uyghur Khaganate
Nan-Zhao;Nan Chao=Nanzhao|Nanzhao|نانتشاو|
Palas=Pala Empire|Empire Pala|إمبراطورية بالا|
Kwarezm=Khwarazm|Khwarezm|خوارزم|
Abbasid Caliphate=Abbasid Caliphate|Califat abbasside|الدولة العباسية|
Aghlabid Emirate=Aghlabids (Ifriqiya)|Aghlabides (Ifriqiya)|الأغالبة (إفريقية)|Aghlabid dynasty
Idrisid Caliphate=Idrisids|Idrissides|الأدارسة|Idrisid dynasty
Emirate of Córdoba=Emirate of Córdoba|Émirat de Cordoue|إمارة قرطبة|
Caliphate of Córdoba=Caliphate of Córdoba|Califat de Cordoue|خلافة قرطبة|
Emirate of Sicily=Emirate of Sicily|Émirat de Sicile|إمارة صقلية|
Asturias=Asturias|Asturies|أستورياس|Kingdom of Asturias
Carolingian Empire=Carolingian Empire|Empire carolingien|الإمبراطورية الكارولنجية|
West Francia=West Francia|Francie occidentale|فرنجة الغربية|
East Francia=East Francia|Francie orientale|فرنجة الشرقية|
Great Moravia=Great Moravia|Grande-Moravie|مورافيا الكبرى|
Japan=Japan|Japon|اليابان|
Imperial Japan (Fujiwara)=Heian Japan|Japon de Heian|اليابان في عصر هييان|Heian period
Shogun Japan (Kamakura)=Kamakura Japan|Japon de Kamakura|اليابان في عصر كاماكورا|Kamakura shogunate
Ashikaga Japan=Ashikaga Japan (Muromachi)|Japon des Ashikaga (Muromachi)|اليابان في عهد أشيكاغا|Ashikaga shogunate
Japan (Warring States)=Japan (Warring States)|Japon (provinces en guerre)|اليابان (الأقاليم المتحاربة)|Sengoku period
Tokugawa shogunate=Tokugawa Japan (Edo)|Japon des Tokugawa (Edo)|اليابان في عهد توكوغاوا|Tokugawa shogunate
Imperial Japan;Empire of Japan=Empire of Japan|Empire du Japon|إمبراطورية اليابان|
Kanem;Kanem-Bornu=Kanem-Bornu|Kanem-Bornou|كانم برنو|Kanem–Bornu Empire
Northmen;Norsemen=Norsemen|Vikings (Scandinaves)|النورمان (الفايكنغ)|Norsemen
Swedes;Swedes and Goths=Swedes|Suédois|السويديون|Swedes (tribe)
Danes=Danes|Danois|الدنماركيون|Danes (tribe)
Papal States=Papal States|États pontificaux|الدولة البابوية|
Gurjara Pratihara;Pratiharas=Gurjara-Pratihara|Gurjara-Pratihara|غورجارا براتيهارا|Gurjara-Pratihara dynasty
Rashtrakuta state;Rashtrakuta=Rashtrakuta|Rashtrakuta|راشتراكوتا|Rashtrakuta dynasty
Rus' Khaganate=Rus' Khaganate|Khaganat de Rus'|خاقانية الروس|
Kyivan Rus;Kievan Rus=Kyivan Rus'|Rus' de Kiev|كييف روس|Kievan Rus'
Srivijaya Empire=Srivijaya|Sriwijaya|سريفيجايا|
Toltec Empire=Toltecs|Toltèques|التولتك|Toltec
Mesoamerican city-states and chiefdoms=Mesoamerican city-states|Cités-États de Mésoamérique|دويلات أمريكا الوسطى|Mesoamerica
Thule=Thule culture|Culture de Thulé|ثقافة ثول|Thule people
Dorset;Paleo-Inuit=Paleo-Inuit (Dorset)|Paléo-Inuits (Dorset)|الإنويت القدماء (دورست)|Dorset culture
Balhae;Parhae=Balhae|Balhae|بالهاي|
Khitans;Liao=Liao (Khitans)|Liao (Khitans)|لياو (الخيطان)|Liao dynasty
Khmer Empire=Khmer Empire|Empire khmer|إمبراطورية الخمير|
Pagan;Kingdom of Pagan;Bagan=Pagan|Pagan|باغان|Pagan kingdom
Oghuz Turks;Oghuz=Oghuz Turks|Turcs oghouzes|الأتراك الأوغوز|
Pechenegs;Peshemegs=Pechenegs|Petchénègues|البجناك|
Saffarids=Saffarids|Saffarides|الصفاريون|Saffarid dynasty
Samanid Empire=Samanids|Samanides|السامانيون|Samanid Empire
Tuaregs;Touareg;Tuareg Nomadic Tribes=Tuareg|Touaregs|الطوارق|Tuareg people
Fatimid Caliphate=Fatimid Caliphate|Califat fatimide|الدولة الفاطمية|
Zirids and Hammadids=Zirids and Hammadids|Zirides et Hammadides|الزيريون والحماديون|Zirid dynasty
Almoravid dynasty=Almoravids|Almoravides|المرابطون|Almoravid dynasty
Almohad Caliphate=Almohads|Almohades|الموحدون|Almohad Caliphate
Ayyubid Sultanate=Ayyubids|Ayyoubides|الأيوبيون|Ayyubid Sultanate
Buwayhid Emirates;Buyid Emirate=Buyids|Bouyides|البويهيون|Buyid dynasty
Ghaznavid Emirate=Ghaznavids|Ghaznévides|الغزنويون|Ghaznavids
Seljuk Empire=Seljuk Empire|Empire seldjoukide|الدولة السلجوقية|
Seljuk Caliphate=Sultanate of Rum|Sultanat de Roum|سلطنة سلاجقة الروم|
Anatolian beyliks;Beylik of Aydin=Anatolian beyliks|Beylicats d'Anatolie|إمارات الأناضول|Anatolian beyliks
Karkhanids=Karakhanids|Qarakhanides|القراخانيون|Kara-Khanid Khanate
Kara Khitai Khaganate=Qara Khitai|Kara-Khitans|القراخطائيون|
Khwarazmian dynasty=Khwarazmian Empire|Empire khwarezmien|الدولة الخوارزمية|
Kimek-Kipchak khaganate=Kimek–Kipchak|Kimeks et Kiptchaks|الكيماك والقبجاق|Kimek–Kipchak confederation
Cuman-Kipchak confederation;Cuman Khanates=Cumans and Kipchaks|Coumans et Kiptchaks|الكومان والقبجاق|Cumans
Holy Roman Empire=Holy Roman Empire|Saint-Empire romain germanique|الإمبراطورية الرومانية المقدسة|
Kingdom of France=France|France|فرنسا|Kingdom of France
Norman Sicily=Norman Sicily|Sicile normande|صقلية النورمانية|Kingdom of Sicily
Duchy of Benevento=Benevento|Bénévent|بينيفنتو|Duchy of Benevento
England;England and Ireland;English territory=England|Angleterre|إنجلترا|Kingdom of England
Angevin Empire=Angevin Empire|Empire Plantagenêt|الإمبراطورية الأنجوية|
Scotland;Scots;Picts=Scotland|Écosse|اسكتلندا|History of Scotland
Castilla;Castile;Castille=Castile|Castille|قشتالة|Crown of Castile
Aragón=Aragon|Aragon|أراغون|Crown of Aragon
Navarre=Navarre|Navarre|نافارا|Kingdom of Navarre
León=León|León|ليون|Kingdom of León
Granada=Granada|Grenade|غرناطة|Emirate of Granada
Venice=Venice|Venise|البندقية|Republic of Venice
Sicily=Sicily|Sicile|صقلية|Kingdom of Sicily
Naples=Naples|Naples|نابولي|Kingdom of Naples
Denmark-Norway=Denmark–Norway|Danemark-Norvège|الدنمارك والنرويج|Denmark–Norway
Kalmar Union=Kalmar Union|Union de Kalmar|اتحاد كالمار|
Icelandic Commonwealth=Icelandic Commonwealth|État libre islandais|الكومنولث الآيسلندي|
Chimú Empire;Chimú=Chimú|Chimú|تشيمو|Chimor
Song Empire=Song dynasty|Dynastie Song|أسرة سونغ|
Xixia=Western Xia|Xia occidentaux|شيا الغربية|
Đại Việt;Annam=Đại Việt (Annam)|Đại Việt (Annam)|داي فيت (أنام)|Đại Việt
Goryeo;Korea=Korea|Corée|كوريا|History of Korea
Joseon=Joseon (Korea)|Joseon (Corée)|جوسون (كوريا)|Joseon
East Java;Kediri=East Java|Java oriental|جاوة الشرقية|Kediri kingdom
Great Zimbabwe=Great Zimbabwe|Grand Zimbabwe|زيمبابوي العظمى|
Islamic city-states=Swahili city-states|Cités-États swahilies|المدن السواحلية|Swahili coast
Malagasy;Vazimba;Merina Kingdom;Imerina=Merina (Madagascar)|Merina (Madagascar)|ميرينا (مدغشقر)|Merina Kingdom
Takrur;Tekrur=Takrur|Tekrour|التكرور|Takrur
Rajput kingdoms;Rajputs;Rajputana;Rajastan;Rajput Clans and Small States=Rajput states|États rajputs|دول الراجبوت|Rajputs
Polynesians=Polynesians|Polynésiens|البولينيزيون|Polynesians
Tuʻi Tonga Empire=Tuʻi Tonga Empire|Empire Tuʻi Tonga|إمبراطورية تونغا|Tuʻi Tonga Empire
Tibet=Tibet|Tibet|التبت|
Mongols;Mongol Empire=Mongols|Mongols|المغول|Mongol Empire
Great Khanate=Yuan dynasty (Mongols)|Dynastie Yuan (Mongols)|أسرة يوان (المغول)|Yuan dynasty
Northern Yuan=Northern Yuan (Mongols)|Yuan du Nord (Mongols)|يوان الشمالية (المغول)|Northern Yuan
Chagatai Khanate=Chagatai Khanate|Khanat de Djaghataï|خانية جغطاي|
Ilkhanate=Ilkhanate|Ilkhanat|الإلخانية|
Khanate of the Golden Horde;Golden Horde=Golden Horde|Horde d'or|القبيلة الذهبية|
Blue Horde=Blue Horde|Horde bleue|القبيلة الزرقاء|Golden Horde
White Horde=White Horde|Horde blanche|القبيلة البيضاء|Golden Horde
Sultanate of Delhi=Delhi Sultanate|Sultanat de Delhi|سلطنة دلهي|
Hafsid Caliphate=Hafsids (Ifriqiya)|Hafsides (Ifriqiya)|الحفصيون (إفريقية)|Hafsid dynasty
Abdelouadides;Zayyanid Caliphate=Zayyanids (Tlemcen)|Zianides (Tlemcen)|الزيانيون (تلمسان)|Kingdom of Tlemcen
Merinides=Marinids|Mérinides|المرينيون|Marinid Sultanate
Wattasid Caliphate;Watassid Morocco=Wattasids (Morocco)|Wattassides (Maroc)|الوطاسيون (المغرب)|Wattasid dynasty
Mamluke Sultanate=Mamluk Sultanate|Sultanat mamelouk|دولة المماليك|
Ifat=Ifat|Ifat|إيفات|Sultanate of Ifat
Adal=Adal|Adal|عدل|Adal Sultanate
Shoa=Shewa|Choa|شوا|Shewa
Ethiopia;Abyssinia=Ethiopia|Éthiopie|إثيوبيا|
Mali=Mali|Mali|مالي|
Songhai=Songhai Empire|Empire songhaï|إمبراطورية سنغاي|
Mossi States=Mossi kingdoms|Royaumes mossis|ممالك الموسي|Mossi Kingdoms
Hausa States=Hausa city-states|Cités haoussas|ممالك الهوسا|Hausa Kingdoms
Oyo=Oyo Empire|Empire d'Oyo|إمبراطورية أويو|
Benin=Benin|Bénin|بنين|
Congo=Kongo|Kongo|الكونغو|Kingdom of Kongo
Mwenemutapa=Mutapa|Monomotapa|موتابا|Mutapa Empire
Funj=Funj Sultanate|Sultanat de Sennar (Funj)|سلطنة الفونج|
Lithuania=Lithuania|Lituanie|ليتوانيا|
Poland-Lithuania;Polish–Lithuanian Commonwealth=Poland–Lithuania|Pologne-Lituanie|بولندا وليتوانيا|Polish–Lithuanian Commonwealth
Teutonic Knights=Teutonic Order|Ordre teutonique|فرسان التيوتون|State of the Teutonic Order
Novgorod=Novgorod|Novgorod|نوفغورود|Novgorod Republic
Grand Duchy of Moscow=Moscow|Moscovie|موسكو|Principality of Moscow
Tsardom of Muscovy=Tsardom of Russia|Tsarat de Russie|القيصرية الروسية|Tsardom of Russia
Russian Empire=Russian Empire|Empire russe|الإمبراطورية الروسية|
Trebizond=Trebizond|Trébizonde|طرابزون|Empire of Trebizond
Shirvan=Shirvan|Chirvan|شروان|
Kingdom of Georgia;Georgian Kingdom=Georgia|Géorgie|جورجيا|Kingdom of Georgia
Sukhothai;Kingdom of Sukhotai=Sukhothai|Sukhothaï|سوخوتاي|Sukhothai Kingdom
Ayutthaya=Ayutthaya (Siam)|Ayutthaya (Siam)|أيوثايا (سيام)|Ayutthaya Kingdom
Aceh=Aceh|Aceh|آتشيه|Aceh Sultanate
Maori;Māori;Maoris=Māori|Maoris|الماوري|Māori people
Morocco=Morocco|Maroc|المغرب|
Ottoman Empire;Ottoman Sultanate=Ottoman Empire|Empire ottoman|الدولة العثمانية|
Timurid Empire;Timurid Emirates=Timurid Empire|Empire timouride|الدولة التيمورية|
Emirate of the White Sheep Turks=Aq Qoyunlu|Aq Qoyunlu|آق قويونلو|
Aztec Empire=Aztec Empire|Empire aztèque|إمبراطورية الأزتك|
Inca Empire=Inca Empire|Empire inca|إمبراطورية الإنكا|
Ming Chinese Empire=Ming dynasty|Dynastie Ming|أسرة مينغ|
Post-Ming Warlords=Southern Ming and rebels|Ming du Sud et insurgés|مينغ الجنوبية والمتمردون|Southern Ming
Vijayanagara=Vijayanagara|Vijayanagara|فيجاياناغارا|Vijayanagara Empire
Bengal=Bengal|Bengale|البنغال|
Crimean Khanate=Crimean Khanate|Khanat de Crimée|خانية القرم|
Khanate of Sibir=Khanate of Sibir|Khanat de Sibir|خانية سيبير|
Kazan Khanate=Khanate of Kazan|Khanat de Kazan|خانية قازان|
Astrakhan Khanate=Astrakhan Khanate|Khanat d'Astrakhan|خانية أستراخان|
Nogai Horde=Nogai Horde|Horde Nogaï|قبيلة النوغاي|
Quazaq Khanate=Kazakh Khanate|Khanat kazakh|الخانية القازاقية|
Bukara Khanate;Bokhara Khanate=Bukhara|Boukhara|بخارى|Khanate of Bukhara
Khiva Khanate=Khiva|Khiva|خيوة|Khanate of Khiva
central Asian khanates;Turan=Khanates of Central Asia|Khanats d'Asie centrale|خانيات آسيا الوسطى|History of Central Asia
Oirat Confederation=Oirats|Oïrats|الأويرات|Four Oirat
Swiss Confederation=Swiss Confederation|Confédération suisse|الاتحاد السويسري|Old Swiss Confederacy
Burmese kingdoms;Ava;Pegu=Burmese kingdoms|Royaumes birmans|الممالك البورمية|History of Myanmar
Malacca=Malacca|Malacca|ملقا|Malacca Sultanate
Imperial Hungary;Kingdom of Hungary=Hungary|Hongrie|المجر|Kingdom of Hungary
Spain=Spain|Espagne|إسبانيا|
Viceroyalty of New Spain=New Spain|Nouvelle-Espagne|إسبانيا الجديدة|New Spain
Viceroyalty of Peru=Viceroyalty of Peru|Vice-royauté du Pérou|نيابة ملك بيرو|
Viceroyalty of New Granada=New Granada|Nouvelle-Grenade|غرناطة الجديدة|Viceroyalty of New Granada
Viceroyalty of the Río de la Plata=Río de la Plata|Río de la Plata|ريو دي لا بلاتا|Viceroyalty of the Río de la Plata
United Provinces of the Río de la Plata=United Provinces of the Río de la Plata|Provinces-Unies du Río de la Plata|المقاطعات المتحدة لريو دي لا بلاتا|
Viceroyalty of Brazil;Portuguese Brazil=Portuguese Brazil|Brésil portugais|البرازيل البرتغالية|Colonial Brazil
Kingdom of Brazil=Empire of Brazil|Empire du Brésil|إمبراطورية البرازيل|
Dutch Brazil=Dutch Brazil|Brésil néerlandais|البرازيل الهولندية|
Mughal Empire=Mughal Empire|Empire moghol|سلطنة مغول الهند|
Safavid Empire=Safavid Iran|Iran safavide|الدولة الصفوية|
Prussia;Brandenburg=Prussia|Prusse|بروسيا|Kingdom of Prussia
Habsburg Netherlands=Habsburg Netherlands|Pays-Bas des Habsbourg|هولندا الهابسبورغية|
Austrian Empire=Austria (Habsburgs)|Autriche (Habsbourg)|النمسا (آل هابسبورغ)|Habsburg monarchy
Austria Hungary;Austro-Hungarian Empire=Austria-Hungary|Autriche-Hongrie|النمسا والمجر|
Dutch East Indies;Netherlands Indies=Dutch East Indies|Indes néerlandaises|جزر الهند الشرقية الهولندية|
Manchu Empire;Qing Empire=Qing dynasty (China)|Dynastie Qing (Chine)|أسرة تشينغ (الصين)|Qing dynasty
Maratha;Mahratta states;Maratha Confederacy=Marathas|Marathes|المراثا|Maratha Empire
Asante=Asante|Ashanti|أشانتي|Ashanti Empire
Dahomey=Dahomey|Dahomey|داهومي|
Segu=Ségou (Bamana)|Ségou (Bambara)|سيغو (بامبارا)|Bamana Empire
Darfur=Darfur|Darfour|دارفور|Sultanate of Darfur
Wadai;Wadai Empire=Wadai|Ouaddaï|وداي|Wadai Sultanate
Bagirmi=Bagirmi|Baguirmi|باقرمي|Sultanate of Bagirmi
Fulani Empire;Sokoto Caliphate=Sokoto Caliphate|Califat de Sokoto|خلافة سوكوتو|
Tukular Caliphate=Toucouleur Empire|Empire toucouleur|إمبراطورية التكرور|
Algiers=Regency of Algiers|Régence d'Alger|إيالة الجزائر|
Tunis=Beylik of Tunis|Régence de Tunis (beylicat)|إيالة تونس|Beylik of Tunis
Tripolitania=Tripoli|Régence de Tripoli|إيالة طرابلس|Ottoman Tripolitania
Zanzibar;Sultanate of Zanzibar=Zanzibar|Zanzibar|زنجبار|Sultanate of Zanzibar
Oman;Muscat;Mascat;Maskat=Oman|Oman|عمان|
Yemen=Yemen|Yémen|اليمن|
Nejd;Arabia (Nejd)=Nejd|Nejd|نجد|Najd
Arabia=Arabia|Arabie|الجزيرة العربية|Arabian Peninsula
Hail=Ha'il|Haïl|حائل|Emirate of Jabal Shammar
Emirate of Bin Shal'an=Ruwallah (Bin Shaalan)|Ruwallah (Ben Chaalan)|إمارة ابن شعلان|Ruwallah
Cape Colony=Cape Colony|Colonie du Cap|مستعمرة الكاب|
Rupert's Land=Rupert's Land|Terre de Rupert|أرض روبرت|
Quebec=Quebec|Québec|كيبك|Province of Quebec (1763–1791)
British American colonies=Thirteen Colonies|Treize Colonies|المستعمرات الثلاث عشرة|
Luisiana=Louisiana|Louisiane|لويزيانا|Louisiana (New Spain)
Florida;Florida (Spain)=Spanish Florida|Floride espagnole|فلوريدا الإسبانية|
United States of America;United States=United States|États-Unis|الولايات المتحدة|
United Kingdom;United Kingdom of Great Britain and Ireland=United Kingdom|Royaume-Uni|المملكة المتحدة|
Kingdom of the Two Sicilies=Two Sicilies|Deux-Siciles|الصقليتان|Kingdom of the Two Sicilies
Rattanakosin Kingdom;Siam=Siam|Siam|سيام|Rattanakosin Kingdom
British East India Company=East India Company|Compagnie britannique des Indes|شركة الهند الشرقية البريطانية|East India Company
British Raj=British India|Inde britannique|الهند البريطانية|British Raj
Sikhs;Lahore=Sikhs|Sikhs|السيخ|Sikh Confederacy
Sweden–Norway=Sweden–Norway|Suède-Norvège|السويد والنرويج|Union between Sweden and Norway
Zulu;Zululand=Zulu Kingdom|Royaume zoulou|مملكة الزولو|
Transvaal=Transvaal|Transvaal|ترانسفال|South African Republic
Orange Free State=Orange Free State|État libre d'Orange|دولة أورانج الحرة|
Italy;Kingdom of Italy=Italy|Italie|إيطاليا|
Germany;German Empire=Germany|Allemagne|ألمانيا|
French Indochina;French Indo-China=French Indochina|Indochine française|الهند الصينية الفرنسية|
First Samori Empire;Second Samori Empire;Wassoulou Empire=Wassoulou (Samori Touré)|Wassoulou (Samory Touré)|واسولو (ساموري توري)|Wassoulou Empire
Anglo-Egyptian Sudan=Anglo-Egyptian Sudan|Soudan anglo-égyptien|السودان الإنجليزي المصري|
Belgian Congo;Zaire (Belgium)=Belgian Congo|Congo belge|الكونغو البلجيكية|
Congo-Léopoldville=Congo (Léopoldville)|Congo (Léopoldville)|الكونغو (ليوبولدفيل)|Republic of the Congo (Léopoldville)
Zaire=Zaire / DR Congo|Zaïre / RD Congo|زائير / الكونغو الديمقراطية|Democratic Republic of the Congo
Congo (France)=French Congo|Congo français|الكونغو الفرنسية|French Congo
French Equatorial Africa=French Equatorial Africa|Afrique-Équatoriale française|إفريقيا الاستوائية الفرنسية|
French West Africa=French West Africa|Afrique-Occidentale française|إفريقيا الغربية الفرنسية|
British East Africa=British East Africa|Afrique orientale britannique|شرق إفريقيا البريطاني|East Africa Protectorate
British Somaliland=British Somaliland|Somalie britannique|الصومال البريطاني|
Italian Somaliland=Italian Somaliland|Somalie italienne|الصومال الإيطالي|
German E. Africa (Tanganyika)=German East Africa|Afrique orientale allemande|شرق إفريقيا الألماني|
German South-West Africa=German South West Africa|Sud-Ouest africain allemand|جنوب غرب إفريقيا الألماني|
Kamerun=Kamerun|Kamerun|الكاميرون الألماني|
Togoland=Togoland|Togoland|توغولاند|
Gold Coast=Gold Coast|Côte-de-l'Or|ساحل الذهب|Gold Coast (British colony)
Rhodesia;Southern Rhodesia;Northern Rhodesia=Rhodesia|Rhodésie|روديسيا|Rhodesia (region)
Portuguese East Africa;Mozambique (Portugal)=Portuguese Mozambique|Mozambique portugais|موزمبيق البرتغالية|Portuguese Mozambique
Spanish Sahara;Rio De Oro=Spanish Sahara|Sahara espagnol|الصحراء الإسبانية|
Spanish Guinea=Spanish Guinea|Guinée espagnole|غينيا الإسبانية|
Spanish Morocco=Spanish Morocco|Maroc espagnol|المغرب الإسباني|Spanish protectorate in Morocco
Dominion of Newfoundland=Newfoundland|Terre-Neuve|نيوفاوندلاند|Dominion of Newfoundland
Grand Duchy of Finland=Grand Duchy of Finland|Grand-duché de Finlande|دوقية فنلندا الكبرى|
Republic of China=Republic of China|République de Chine|جمهورية الصين|Republic of China (1912–1949)
Chinese Warlords;Chinese warlords=China (Republic and warlords)|Chine (République et seigneurs de la guerre)|الصين (الجمهورية وأمراء الحرب)|Warlord Era
Xinjiang=Xinjiang|Xinjiang|شينجيانغ|
Manchuria=Manchuria|Mandchourie|منشوريا|
Soviet Russia=Soviet Russia|Russie soviétique|روسيا السوفيتية|Russian Soviet Federative Socialist Republic
Far Eastern SSR=Far Eastern Republic|République d'Extrême-Orient|جمهورية الشرق الأقصى|
USSR=Soviet Union|URSS|الاتحاد السوفيتي|Soviet Union
Czechoslovakia=Czechoslovakia|Tchécoslovaquie|تشيكوسلوفاكيا|
Yugoslavia=Yugoslavia|Yougoslavie|يوغوسلافيا|
East Germany=East Germany|Allemagne de l'Est|ألمانيا الشرقية|
West Germany=West Germany|Allemagne de l'Ouest|ألمانيا الغربية|
Germany (Soviet);Germany (UK);Germany (USA);Germany (France)=Germany (Allied zones)|Allemagne (zones alliées)|ألمانيا (مناطق الحلفاء)|Allied-occupied Germany
Japan (USA)=Japan (occupied)|Japon (occupé)|اليابان (محتلة)|Occupation of Japan
Korea (USA)=Southern Korea (US zone)|Corée du Sud (zone américaine)|جنوب كوريا (المنطقة الأمريكية)|United States Army Military Government in Korea
Korea (USSR)=Northern Korea (Soviet zone)|Corée du Nord (zone soviétique)|شمال كوريا (المنطقة السوفيتية)|Soviet Civil Administration
Mandatory Palestine (GB)=Mandatory Palestine|Palestine mandataire|فلسطين الانتدابية|Mandatory Palestine
Syria (France)=French Mandate of Syria|Syrie (mandat français)|سوريا (الانتداب الفرنسي)|Mandate for Syria and the Lebanon
Mesopotamia (GB)=Iraq (British mandate)|Irak (mandat britannique)|العراق (الانتداب البريطاني)|Mandatory Iraq
Occupied Palestine=Occupied Palestine|Palestine occupée|فلسطين المحتلة|Palestine (region)
Palestinian territories=Palestinian territories|Territoires palestiniens|الأراضي الفلسطينية|Palestine
West Bank=West Bank|Cisjordanie|الضفة الغربية|
Gaza Strip=Gaza Strip|Bande de Gaza|قطاع غزة|
Trucial Oman;British Protectorate=Trucial States|États de la Trêve|الإمارات المتصالحة|Trucial States
Muscat and Oman=Muscat and Oman|Mascate et Oman|مسقط وعمان|Muscat and Oman
Algeria (FR);Algeria (France)=French Algeria|Algérie française|الجزائر الفرنسية|French Algeria
Morocco (France)=French Morocco|Maroc (protectorat français)|المغرب (الحماية الفرنسية)|French protectorate in Morocco
Libya (IT)=Italian Libya|Libye italienne|ليبيا الإيطالية|Italian Libya
Tripolitana (UK Lybia)=Tripolitania (British)|Tripolitaine (britannique)|طرابلس الغرب (بريطانية)|British Military Administration (Libya)
Cyraneica (UK Lybia)=Cyrenaica (British)|Cyrénaïque (britannique)|برقة (بريطانية)|British Military Administration (Libya)
Fezzan (Frech Lybia)=Fezzan (French)|Fezzan (français)|فزان (فرنسية)|Fezzan
Ethiopia (Italy)=Ethiopia (Italian occupation)|Éthiopie (occupation italienne)|إثيوبيا (الاحتلال الإيطالي)|Italian East Africa
Madagascar (France)=French Madagascar|Madagascar (colonie française)|مدغشقر الفرنسية|French Madagascar
Angola (Portugal)=Portuguese Angola|Angola portugais|أنغولا البرتغالية|Portuguese Angola
Yemen (UK)=Aden (British)|Aden (britannique)|عدن (بريطانية)|Aden Protectorate
Union of South Africa=Union of South Africa|Union sud-africaine|اتحاد جنوب إفريقيا|
Tonkin=Tonkin|Tonkin|تونكين|
Cochin China=Cochinchina|Cochinchine|كوشينشينا|Cochinchina
Navaho;Navajo=Navajo|Navajos|نافاجو|Navajo
Cree=Cree|Cris|الكري|
Sioux;Teton=Lakota (Sioux)|Lakotas (Sioux)|لاكوتا (سو)|Lakota people
Iroquois=Iroquois|Iroquois|الإيروكوا|
Cherokee=Cherokee|Cherokees|شيروكي|
Comanche=Comanche|Comanches|كومانشي|
Apache;Chiricahua;Mescalero=Apache|Apaches|أباتشي|
Cheyenne=Cheyenne|Cheyennes|شايان|
Shoshoni=Shoshone|Shoshones|شوشون|
Athabaskan;Athabascan=Athabaskans (Dene)|Athapascans (Dénés)|الأثاباسكان (ديني)|Athabaskan peoples
Innu;Naskapi Innu;Montagnais Innu=Innu|Innus|الإينو|Innu
Inupiaq=Iñupiat|Iñupiat|إنوبيات|Iñupiat
Taino;Arawaks=Taíno and Arawak|Taïnos et Arawaks|التاينو والأراواك|Taíno
Mapuche=Mapuche|Mapuches|مابوتشي|
Huron=Huron (Wendat)|Hurons (Wendats)|هورون|Wyandot people
Crow=Crow|Crows|كرو|Crow people
Delaware=Lenape (Delaware)|Lenapes (Delaware)|لينابي|Lenape
Natchez=Natchez|Natchez|ناتشيز|Natchez people
Oromo=Oromo|Oromos|الأورومو|Oromo people
Luba=Luba|Luba|لوبا|Kingdom of Luba
Lunda=Lunda|Lunda|لوندا|Lunda Empire
Akan=Akan|Akans|الأكان|Akan people
Chukchi=Chukchi|Tchouktches|التشوكشي|Chukchi people
Koryaks=Koryaks|Koriaks|الكورياك|
Raška;Serbia=Serbia|Serbie|صربيا|
minor states=Pontus and small kingdoms|Pont et petits royaumes|بنطس وممالك صغيرة|Kingdom of Pontus
Britany;Armorica;Broërec=Brittany|Bretagne|بريتاني|Duchy of Brittany
Burgandy=Burgundy (Arles)|Bourgogne (Arles)|بورغونيا (آرل)|Kingdom of Burgundy
Comté de Toulouse=Toulouse|Toulouse|تولوز|County of Toulouse
Savoy=Savoy|Savoie|سافوا|Duchy of Savoy
Genoa=Genoa|Gênes|جنوة|Republic of Genoa
Milan=Milan|Milan|ميلانو|Duchy of Milan
Tuscany=Tuscany|Toscane|توسكانا|Grand Duchy of Tuscany
Sardinia=Sardinia|Sardaigne|سردينيا|History of Sardinia
Corsica=Corsica|Corse|كورسيكا|History of Corsica
Principality of Wallachia=Wallachia|Valachie|الأفلاق|Wallachia
Other Rus Principalities=Rus' principalities|Principautés de Rus'|إمارات الروس|Kievan Rus'
Principality of Novgorod=Novgorod|Novgorod|نوفغورود|Novgorod Republic
Principality of Vladimir-Suzdal=Vladimir-Suzdal|Vladimir-Souzdal|فلاديمير سوزدال|Vladimir-Suzdal
Ibadites=Ibadis (Mzab)|Ibadites (Mzab)|الإباضية (مزاب)|M'zab
Anasazi=Ancestral Puebloans|Anciens Pueblos|البويبلو القدماء|Ancestral Puebloans
Tupis=Tupi|Tupis|التوبي|Tupi people
Beothuk;Boethuk=Beothuk|Béothuks|البيوثوك|Beothuk
Arakan=Arakan|Arakan|أراكان|Kingdom of Mrauk U
Buganda=Buganda|Buganda|بوغندا|
Kong Empire;Kong=Kong Empire|Empire de Kong|إمبراطورية كونغ|Kong Empire
Rozwi=Rozvi Empire|Empire rozvi|إمبراطورية روزفي|Rozvi Empire`,

// Countries of today: the browser itself knows their name in the three languages (ISO code)
iso: 'Afghanistan AF,Albania AL,Algeria DZ,Andorra AD,Angola AO,Argentina AR,Australia AU,Austria AT,Azerbaijan AZ,Bahamas BS,Bangladesh BD,Barbados BB,Belgium BE,Belize BZ,Bhutan BT,Bolivia BO,Bosnia and Herzegovina BA,Bosnia-Herzegovina BA,Bosnia BA,Botswana BW,Brazil BR,Brunei BN,Bulgaria BG,Burkina Faso BF,Burma MM,Burundi BI,Byelarus BY,Cambodia KH,Cameroon CM,Canada CA,Central African Republic CF,Ceylon LK,Chad TD,Chile CL,China CN,Colombia CO,Costa Rica CR,Croatia HR,Croatian kingdom HR,Cuba CU,Cyprus CY,Czech Republic CZ,Denmark DK,Djibouti DJ,Dominica DM,Dominican Republic DO,Ecuador EC,El Salvador SV,Equatorial Guinea GQ,Eritrea ER,Estonia EE,Fiji FJ,Finland FI,France FR,French Guiana GF,Gabon GA,Gambia GM,Gambia, The GM,Georgia GE,Ghana GH,Greece GR,Greenland GL,Guadeloupe GP,Guatemala GT,Guinea GN,Guinea-Bissau GW,Guyana GY,Haiti HT,Honduras HN,Hungary HU,Iceland IS,India IN,Indonesia ID,Iran IR,Iraq IQ,Ireland IE,Irlanda IE,Ivory Coast CI,Jamaica JM,Jordan JO,Kazakhstan KZ,Kenya KE,Korea, Democratic People\'s Republic of KP,Korea, Republic of KR,Kuwait KW,Kyrgyzstan KG,Laos LA,Latvia LV,Lebanon LB,Lesotho LS,Liberia LR,Libya LY,Luxembourg LU,Macedonia MK,Madagascar MG,Malawi MW,Malaysia MY,Malta MT,Martinique MQ,Mauritania MR,Mexico MX,Moldova MD,Mongolia MN,Montenegro ME,Mozambique MZ,Namibia NA,Nepal NP,Netherlands NL,New Zealand NZ,Nicaragua NI,Niger NE,Nigeria NG,Norway NO,Kingdom of Norway NO,Pakistan PK,Panama PA,Papua New Guinea PG,Paraguay PY,Peru PE,Philippines PH,Poland PL,Portugal PT,Puerto Rico PR,Qatar QA,Republic of Turkey TR,Romania RO,Russia RU,Rwanda RW,Samoa WS,Saudi Arabia SA,Senegal SN,Sierra Leone SL,Slovakia SK,Slovenia SI,Somalia SO,South Africa ZA,Sri Lanka LK,Sudan SD,Suriname SR,Swaziland SZ,Sweden SE,Switzerland CH,Syria SY,Taiwan TW,Tajikistan TJ,Tanzania, United Republic of TZ,Thailand TH,Togo TG,Trinidad TT,Tunisia TN,Turkey TR,Turkmenistan TM,Uganda UG,Ukraine UA,United Arab Emirates AE,Uruguay UY,Uzbekistan UZ,Venezuela VE,Vietnam VN,Western Sahara EH,Zambia ZM,Zimbabwe ZW'
};
