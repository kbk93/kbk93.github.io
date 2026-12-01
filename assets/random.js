// Random page (/random/): a new draw every 5 minutes, in the visitor's browser.
// The draw number comes from the clock (one number per 5-minute slot), so every
// visitor gets the same picks during a slot, and nobody has to update anything:
// nothing is stored in the repo, nothing runs on GitHub, Claude is not involved.
// Live parts: Wikimedia Commons and the Art Institute of Chicago (images), YouTube channel feeds and news feeds (read through free relays,
// like the News pages) and Wikipedia's public API.
// To change the image themes, the scary lists or the YouTube channels, edit the lists below.
(function () {
  var root = document.getElementById('random');
  if (!root) return;

  var SLOT = 5 * 60 * 1000;

  // Photos: Wikimedia Commons "featured pictures", the best photos chosen by its
  // community, all under free licences. One theme is drawn, then one of its
  // categories, then one photo inside (going down into sub-categories if needed).
  // If a category can't be read, the next one is tried; last resort: a Commons
  // "Picture of the day" from a random date.
  var PHOTO_THEMES = {
    'Architecture': ['Featured pictures of architecture', 'Featured pictures of buildings', 'Featured pictures of architectural elements',
      'Featured pictures of ceilings', 'Featured pictures of religious buildings', 'Featured pictures of churches', 'Featured pictures of mosques'],
    'City': ['Featured pictures of cityscapes', 'Featured pictures of streets', 'Featured pictures of bridges',
      'Featured pictures of night photography', 'Featured pictures of skylines'],
    'Art': ['Featured pictures of sculptures', 'Featured pictures of mosaics', 'Featured pictures of stained glass',
      'Featured pictures of statues', 'Featured pictures of art'],
    'History': ['Featured pictures of castles', 'Featured pictures of fortresses', 'Featured pictures of archaeological sites',
      'Featured pictures of ruins', 'Featured pictures of historical images', 'Featured historical images'],
    'Technology': ['Featured pictures of technology', 'Featured pictures of industry', 'Featured pictures of trains',
      'Featured pictures of aircraft', 'Featured pictures of ships', 'Featured pictures of objects']
  };
  // Artworks (paintings, drawings, prints…): public-domain works of the Art Institute
  // of Chicago, through its free public API. One search word is drawn per draw.
  var ART_QUERIES = ['painting', 'landscape', 'portrait', 'city', 'architecture', 'cathedral', 'mosque', 'calligraphy',
    'Islamic', 'Persian', 'Ottoman', 'Japanese print', 'Hokusai', 'still life', 'sea', 'harbor', 'impressionism',
    'Monet', 'Van Gogh', 'Rembrandt', 'Turner', 'drawing', 'etching', 'Piranesi', 'ruins', 'garden', 'night', 'street'];
  // Scary pictures: old artworks (Goya, danses macabres, devils…), never gore.
  var SCARY_ART = ['skeleton', 'skull', 'death', 'dance of death', 'demon', 'devil', 'ghost', 'witch', 'nightmare',
    'monster', 'hell', 'apocalypse', 'temptation of Saint Anthony', 'Goya', 'Redon', 'vanitas', 'storm at sea', 'shipwreck'];
  // Scary stories: classic tales and legends on Wikipedia. The page turns them into key points by itself.
  var SCARY_STORIES = ["The Monkey's Paw", 'The Tell-Tale Heart', 'The Fall of the House of Usher', 'The Masque of the Red Death',
    'The Pit and the Pendulum', 'The Black Cat (short story)', 'The Signal-Man', 'The Legend of Sleepy Hollow', 'Carmilla',
    'The Turn of the Screw', 'The Yellow Wallpaper', 'The Willows (story)', 'The Upper Berth', 'The Damned Thing',
    "Oh, Whistle, and I'll Come to You, My Lad", 'Lost Hearts', 'Casting the Runes', 'The Haunted and the Haunters',
    'The Picture of Dorian Gray', 'Strange Case of Dr Jekyll and Mr Hyde', 'Frankenstein', 'Dracula', 'The Phantom of the Opera',
    'The Hound of the Baskervilles', 'The Monk', 'The Beetle (novel)', 'The Great God Pan', 'The Horla',
    'Flying Dutchman', 'Mary Celeste', 'Dyatlov Pass incident', 'Bell Witch', 'La Llorona', 'Bloody Mary (folklore)',
    'Ghoul', 'Aisha Qandisha', 'Ifrit', 'Nasnas', 'Baba Yaga', 'Wendigo', 'Banshee', 'Headless Horseman',
    'Dancing plague of 1518', 'Pied Piper of Hamelin', 'Bluebeard', 'Winchester Mystery House', 'Roanoke Colony',
    'Spring-heeled Jack', 'Flannan Isles', 'Black Shuck', 'Kuchisake-onna', 'Yuki-onna', 'Jersey Devil', 'Mothman',
    'Bermuda Triangle', 'Island of the Dolls', 'Poveglia', 'Golem', 'Vampire', 'Werewolf', 'Kraken'];
  var COMMONS = 'https://commons.wikimedia.org';
  function commons(params) {
    return fetch(COMMONS + '/w/api.php?format=json&formatversion=2&origin=*&' + params)
      .then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }

  // YouTube channels (id = channel id), by topic, in Arabic, French and English.
  // kw: news channels: prefer their videos whose title matches these words.
  // If a channel can't be read, the next one is tried.
  var PAL = /gaza|palestin|west bank|jerusalem|al-?aqsa|nakba|cisjordanie|غزة|غزه|فلسطين|الضفة|القدس|الأقصى/i;
  var PALESTINE_ISLAM = [
    { n: 'Middle East Eye', id: 'UCR0fZh5SBxxMNYdg0VzRFkg', kw: PAL },
    { n: 'Al Jazeera Arabic', id: 'UCfiwzLy-8yKzIbsmZTzxDgw', kw: PAL },
    { n: 'Al Jazeera English', id: 'UCNye-wNBqNL5ZzHSJj3l8Bg', kw: PAL },
    { n: 'Yaqeen Institute', id: 'UC3vHW2h22WE-pNi5WJtRIjg' },
    { n: 'OnePath Network', id: 'UCQHRLH8RQIrdGWMhf5heWiA' }
  ];
  var AI_NEWS = [
    { n: 'Two Minute Papers', id: 'UCbfYPyITQ-7l4upoX8nvctg' },
    { n: 'Google DeepMind', id: 'UCP7jMXSY2xbc3KCAE0MHQ-A' },
    { n: 'France 24', id: 'UCCCPCZNChQdGa9EkATeye4g' },
    { n: 'France 24 English', id: 'UCQfwfsi5VrQ8yKZ-UWmAEFg' },
    { n: 'France 24 Arabic', id: 'UCdTyuXgmJkG_O8_75eqej-w' },
    { n: 'Al Jazeera English', id: 'UCNye-wNBqNL5ZzHSJj3l8Bg' }
  ];

  // Wikipedia articles (English titles): only history, Islam, culture and general knowledge.
  // To add one, copy its title from the Wikipedia address (after /wiki/).
  var ARTICLES = {
    'Islam and Islamic history': ['Islamic Golden Age', 'House of Wisdom', 'Al-Khwarizmi', 'Ibn Sina', 'Ibn Khaldun', 'Ibn Battuta',
      'Ibn al-Haytham', 'Al-Biruni', 'Averroes', 'Muhammad al-Idrisi', 'Fatima al-Fihri', 'University of al-Qarawiyyin',
      'Great Mosque of Kairouan', 'Kaaba', 'Masjid al-Haram', "Al-Masjid an-Nabawi", 'Hajj', 'Ramadan', 'Quran', 'Hadith',
      'Five Pillars of Islam', 'Zakat', 'Islamic calendar', 'Rashidun Caliphate', 'Umayyad Caliphate', 'Abbasid Caliphate',
      'Al-Andalus', 'Alhambra', 'Mosque–Cathedral of Córdoba', 'Saladin', 'Ottoman Empire', 'Mansa Musa', 'Islamic architecture',
      'Arabic calligraphy', 'Islamic geometric patterns', 'Astrolabe', 'Aghlabid dynasty', 'Hafsid dynasty', 'Timbuktu'],
    'Palestine and its history': ['History of Palestine', 'Jerusalem', 'Al-Aqsa Mosque', 'Dome of the Rock', 'Nakba', 'Gaza City',
      'Hebron', 'Jaffa', 'Nablus', 'Palestinian cuisine', 'Palestinian costumes'],
    'History': ['Carthage', 'Hannibal', 'Punic Wars', 'History of Tunisia', 'Kairouan', 'Bizerte', 'Dougga', 'Amphitheatre of El Jem',
      'Berbers', 'Phoenicia', 'Roman Empire', 'Byzantine Empire', 'Ancient Egypt', 'Great Pyramid of Giza', 'Library of Alexandria',
      'Mesopotamia', 'Code of Hammurabi', 'Silk Road', 'Mongol Empire', 'Petra', 'Great Wall of China', 'Renaissance', 'Black Death',
      'Printing press', 'Industrial Revolution', 'French Revolution', 'Algerian War'],
    'Culture': ['Arabic', 'Arabic literature', 'One Thousand and One Nights', "Mu'allaqat", 'Al-Mutanabbi', 'Rumi', 'Arabic music',
      'Oud', 'Islamic art', 'Persian carpet', 'Mashrabiya', 'Windcatcher', 'Hassan Fathy', 'Zaha Hadid', 'Gothic architecture'],
    'General knowledge': ['Photosynthesis', 'Black hole', 'DNA', 'Theory of relativity', 'Plate tectonics', 'Water cycle',
      'Solar System', 'Human brain', 'Vaccine', 'Algebra', '0', 'Artificial intelligence', 'Large language model', 'Internet',
      'Alan Turing', 'Marie Curie', 'Penicillin', 'Moon', 'Big Bang', 'Periodic table', 'Climate change', 'Coral reef', 'Sahara']
  };

  // News feeds: same list as the News pages (written into the page by build.py)
  var FEEDS = [];
  try { FEEDS = JSON.parse(root.getAttribute('data-feeds') || '[]'); } catch (e) {}

  var RELAYS = ['https://api.allorigins.win/raw?url=', 'https://corsproxy.io/?url='];
  var JSON_API = 'https://api.rss2json.com/v1/api.json?rss_url=';

  var slot = Math.floor(Date.now() / SLOT);

  // Small seeded random generator: same slot + same salt = same numbers for everyone
  function rng(salt) {
    var a = (slot * 2654435761 + salt * 40503) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(list, r) { return list[Math.floor(r() * list.length)]; }
  // List in a seeded order (first = pick, the rest = fallbacks)
  function order(list, r) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // What a visitor already resolved in this slot is kept, so a reload shows the same picks
  var KEY = 'random:' + slot;
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  function keep(k, v) {
    saved[k] = v;
    try {
      for (var i = localStorage.length - 1; i >= 0; i--) {
        var key = localStorage.key(i);
        if (key && key.indexOf('random:') === 0 && key !== KEY) localStorage.removeItem(key);
      }
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch (e) {}
  }

  function el(tag, cls, text) {
    var x = document.createElement(tag);
    if (cls) x.className = cls;
    if (text) x.textContent = text;
    return x;
  }
  function link(href, text, cls) {
    var a = el('a', cls, text);
    a.href = href; a.target = '_blank'; a.rel = 'noopener';
    return a;
  }
  function body(id) {
    var b = document.querySelector('#' + id + ' .rnd-body');
    b.innerHTML = '';
    return b;
  }
  function strip(t) { return (t || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }

  // Reads a feed through the relays, then rss2json; gives the raw XML text or JSON items
  function getFeed(url) {
    return new Promise(function (ok, ko) {
      function relay(i) {
        if (i >= RELAYS.length) return json();
        fetch(RELAYS[i] + encodeURIComponent(url))
          .then(function (r) { if (!r.ok) throw 0; return r.text(); })
          .then(function (t) { if (t.indexOf('<') < 0) throw 0; ok({ xml: t }); })
          .catch(function () { relay(i + 1); });
      }
      function json() {
        fetch(JSON_API + encodeURIComponent(url))
          .then(function (r) { return r.json(); })
          .then(function (d) { if (d.status !== 'ok' || !d.items.length) throw 0; ok({ items: d.items }); })
          .catch(ko);
      }
      relay(0);
    });
  }

  // ---------- 1. A photo ----------
  var busy = false; // true once a video is playing: the page then won't redraw on its own
  function txt(html) {
    var d = document.createElement('div'); d.innerHTML = html || '';
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function cut(t, n) { return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; }

  // One public-domain artwork for a search word (seeded); gives the same shape as photoInfo
  function artwork(q, r, theme) {
    var page = 1 + Math.floor(r() * 3);
    return fetch('https://api.artic.edu/api/v1/artworks/search?q=' + encodeURIComponent(q) + '&limit=40&page=' + page +
        '&fields=id,title,artist_title,artist_display,date_display,medium_display,image_id,thumbnail,is_public_domain')
      .then(function (res) { if (!res.ok) throw 0; return res.json(); })
      .then(function (d) {
        var list = (d.data || []).filter(function (x) { return x.image_id && x.is_public_domain; });
        if (!list.length) throw 0;
        var x = list[Math.floor(r() * list.length)];
        var base = ((d.config && d.config.iiif_url) || 'https://www.artic.edu/iiif/2') + '/' + x.image_id + '/full/';
        var t = x.thumbnail || {};
        return {
          title: cut(x.title || 'Untitled', 120),
          desc: cut([x.artist_display, x.medium_display].filter(Boolean).join(' · ').replace(/\s+/g, ' '), 320),
          author: cut(x.artist_title || '', 80),
          by: 'By',
          license: 'Public domain',
          theme: theme,
          img: base + '1686,/0/default.jpg',
          small: base + '843,/0/default.jpg',
          w: t.width, h: t.height,
          full: base + '1686,/0/default.jpg',
          page: 'https://www.artic.edu/artworks/' + x.id,
          source: 'Art Institute of Chicago',
          date: x.date_display || ''
        };
      });
  }

  function showPhoto(p, id) {
    var b = body(id || 'rnd-photo');
    var fig = el('figure', 'rnd-photo');
    var a = link(p.page, '', 'rnd-photo-link');
    a.setAttribute('aria-label', 'Open the original page: ' + (p.source || 'Wikimedia Commons'));
    var im = document.createElement('img');
    im.src = p.img; im.alt = p.title; im.loading = 'eager'; im.decoding = 'async';
    if (p.w && p.h) { im.width = p.w; im.height = p.h; }
    if (p.small) im.onerror = function () { if (im.src !== p.small) im.src = p.small; };
    a.appendChild(im);
    fig.appendChild(a);
    b.appendChild(fig);
    b.appendChild(el('h3', null, p.title));
    if (p.desc) b.appendChild(el('p', null, p.desc));
    var credit = [p.theme, p.date, p.author ? (p.by || 'Photo:') + ' ' + p.author : '', p.license].filter(Boolean).join(' · ');
    b.appendChild(el('small', 'rnd-meta', credit + ' · ' + (p.source || 'Wikimedia Commons featured picture')));
    var btns = el('div', 'btns');
    btns.appendChild(link(p.full || p.img, 'Full size ↗', 'btn outline'));
    btns.appendChild(link(p.page, 'Original page ↗', 'btn outline'));
    b.appendChild(btns);
  }

  function photoFail() {
    var b = body('rnd-photo');
    b.appendChild(el('p', null, 'Wikimedia Commons didn\'t answer this time.'));
    var btns = el('div', 'btns');
    btns.appendChild(link(COMMONS + '/wiki/Commons:Featured_pictures', 'See the featured pictures ↗', 'btn outline'));
    b.appendChild(btns);
  }

  // Details of one file: picture sized for the page + caption and credits
  function photoInfo(title, theme) {
    return commons('action=query&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1600&iiextmetadatalanguage=en&titles=' + encodeURIComponent(title))
      .then(function (d) {
        var pg = d.query && d.query.pages && d.query.pages[0];
        var ii = pg && pg.imageinfo && pg.imageinfo[0];
        if (!ii || !/^image\/(jpeg|png|webp)/.test(ii.mime || '')) throw 0;
        var m = ii.extmetadata || {};
        function meta(k) { return m[k] ? txt(m[k].value) : ''; }
        var name = pg.title.replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ');
        var obj = meta('ObjectName');
        return {
          title: cut(obj || name, 120),
          desc: cut(meta('ImageDescription'), 320),
          author: cut(meta('Artist'), 80),
          license: meta('LicenseShortName'),
          theme: theme,
          img: ii.thumburl || ii.url,
          w: ii.thumbwidth, h: ii.thumbheight,
          full: ii.url,
          page: ii.descriptionurl || (COMMONS + '/wiki/' + encodeURIComponent(pg.title))
        };
      });
  }

  // One seeded file inside a category, going down into sub-categories (3 levels max)
  function photoIn(cat, r, depth) {
    return commons('action=query&list=categorymembers&cmtype=file|subcat&cmlimit=500&cmtitle=' + encodeURIComponent('Category:' + cat))
      .then(function (d) {
        var all = (d.query && d.query.categorymembers) || [];
        var files = all.filter(function (x) { return x.ns === 6 && /\.(jpe?g|png|webp)$/i.test(x.title); });
        var subs = all.filter(function (x) { return x.ns === 14; });
        if (!files.length && !subs.length) throw 0;
        // Files and sub-categories weighted alike, so big sub-categories get their chance
        var n = files.length + subs.length;
        var i = Math.floor(r() * n);
        if (i < files.length || depth >= 3 || !subs.length) return (files[i] || files[0] || {}).title || Promise.reject(0);
        return photoIn(subs[i - files.length].title.replace(/^Category:/, ''), r, depth + 1)
          .catch(function () { if (files.length) return files[Math.floor(r() * files.length)].title; throw 0; });
      });
  }

  // Last resort: Commons "Picture of the day" of a random date since 2010
  function potd(r) {
    var start = Date.UTC(2010, 0, 1), end = Date.now() - 864e5;
    var day = new Date(start + Math.floor(r() * (end - start) / 864e5) * 864e5).toISOString().slice(0, 10);
    return commons('action=query&prop=images&imlimit=5&titles=' + encodeURIComponent('Template:Potd/' + day))
      .then(function (d) {
        var pg = d.query && d.query.pages && d.query.pages[0];
        var im = pg && pg.images && pg.images[0];
        if (!im) throw 0;
        return im.title;
      });
  }

  function photo() {
    if (saved.image && saved.image.img) return showPhoto(saved.image);
    var r = rng(1);
    var themes = order(Object.keys(PHOTO_THEMES), r);
    // Up to 4 categories of the drawn theme, then one of each other theme
    var tries = [];
    themes.forEach(function (t, k) {
      order(PHOTO_THEMES[t], r).slice(0, k ? 1 : 4).forEach(function (c) { tries.push({ t: t, c: c }); });
    });
    // About 2 draws out of 5 start with an artwork (painting, drawing, print…)
    var arts = order(ART_QUERIES, r).slice(0, 2).map(function (q) { return { t: 'Artwork', q: q }; });
    tries = r() < 0.4 ? arts.concat(tries) : tries.slice(0, 2).concat(arts, tries.slice(2));
    (function next(i) {
      var step = i < tries.length
        ? (tries[i].q ? artwork(tries[i].q, r, 'Artwork')
          : photoIn(tries[i].c, r, 0).then(function (title) { return photoInfo(title, tries[i].t); }))
        : i === tries.length ? potd(r).then(function (title) { return photoInfo(title, 'Picture of the day'); }) : null;
      if (!step) return photoFail();
      step.then(function (p) { keep('image', p); showPhoto(p); })
        .catch(function () { next(i + 1); });
    })(0);
  }

  // ---------- 2 & 3. Videos ----------
  function videoIds(res) {
    var out = [];
    if (res.xml) {
      var doc = new DOMParser().parseFromString(res.xml, 'text/xml');
      var entries = doc.getElementsByTagName('entry');
      for (var i = 0; i < entries.length; i++) {
        var en = entries[i];
        var linkEl = en.getElementsByTagName('link')[0];
        var href = linkEl ? linkEl.getAttribute('href') || '' : '';
        var m = href.match(/(?:v=|shorts\/)([\w-]{11})/);
        var t = en.getElementsByTagName('title')[0];
        if (m) out.push({ id: m[1], title: t ? t.textContent : '', short: href.indexOf('/shorts/') > -1 });
      }
    } else {
      res.items.forEach(function (it) {
        var m = (it.link || '').match(/(?:v=|shorts\/)([\w-]{11})/);
        if (m) out.push({ id: m[1], title: it.title, short: (it.link || '').indexOf('/shorts/') > -1 });
      });
    }
    return out;
  }

  function showVideo(id, v) {
    var b = body(id);
    var box = el('div', 'video' + (v.short ? ' short' : ''));
    var btn = el('button', 'vplay');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Play: ' + v.title);
    var img = el('img');
    img.src = 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg';
    img.alt = ''; img.loading = 'lazy';
    btn.appendChild(img);
    var ic = el('span', 'play'); ic.setAttribute('aria-hidden', 'true');
    btn.appendChild(ic);
    btn.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.id) + '?autoplay=1&playsinline=1&rel=0';
      f.title = v.title;
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.setAttribute('allowfullscreen', '');
      btn.replaceWith(f);
      busy = true;
    });
    box.appendChild(btn);
    var h = el('h3'); h.dir = 'auto';
    h.appendChild(link('https://www.youtube.com/watch?v=' + v.id, v.title, 'card-title'));
    box.appendChild(h);
    box.appendChild(el('small', null, 'From ' + v.channel + ' on YouTube'));
    b.appendChild(box);
  }

  function videoFail(id, query) {
    var b = body(id);
    b.appendChild(el('p', null, 'YouTube didn\'t answer this time.'));
    var btns = el('div', 'btns');
    btns.appendChild(link('https://www.youtube.com/results?search_query=' + encodeURIComponent(query), 'Search YouTube ↗', 'btn outline'));
    b.appendChild(btns);
  }

  function video(id, channels, salt, query) {
    if (saved[id]) return showVideo(id, saved[id]);
    var r = rng(salt);
    var list = order(channels, r);
    var k = r();
    (function next(i) {
      if (i >= list.length) return videoFail(id, query);
      var ch = list[i];
      getFeed('https://www.youtube.com/feeds/videos.xml?channel_id=' + ch.id)
        .then(function (res) {
          var vids = videoIds(res);
          if (ch.kw) {
            var on = vids.filter(function (x) { return ch.kw.test(x.title); });
            if (on.length) vids = on;
          }
          if (!vids.length) throw 0;
          var v = vids[Math.floor(k * vids.length)];
          v.channel = ch.n;
          keep(id, v);
          showVideo(id, v);
        })
        .catch(function () { next(i + 1); });
    })(0);
  }

  // ---------- 4. Catch up (one headline) ----------
  function showNews(n) {
    var b = body('rnd-news');
    var h = el('h3'); h.dir = 'auto';
    if (n.lang) h.lang = n.lang;
    h.appendChild(link(n.link, n.title, 'card-title'));
    b.appendChild(h);
    var meta = n.source;
    var d = new Date(n.date);
    if (!isNaN(d)) meta += ' · ' + d.toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    b.appendChild(el('small', 'rnd-meta', meta));
    if (n.text) { var t = el('p', 'rnd-summary', n.text); t.dir = 'auto'; b.appendChild(t); }
    var btns = el('div', 'btns');
    btns.appendChild(link(n.link, 'Full story on ' + n.source + ' ↗', 'btn outline'));
    var more = el('a', 'btn outline', 'More news'); more.href = '/news/';
    btns.appendChild(more);
    b.appendChild(btns);
  }

  function news() {
    if (saved.news) return showNews(saved.news);
    var r = rng(4);
    var list = order(FEEDS, r);
    var k = r();
    (function next(i) {
      if (i >= list.length) {
        var b = body('rnd-news');
        b.appendChild(el('p', null, 'The news sites didn\'t answer this time.'));
        var btns = el('div', 'btns'); var a = el('a', 'btn outline', 'Go to News'); a.href = '/news/';
        btns.appendChild(a); b.appendChild(btns);
        return;
      }
      var f = list[i];
      getFeed(f.url).then(function (res) {
        var items = [];
        if (res.xml) {
          var doc = new DOMParser().parseFromString(res.xml, 'text/xml');
          var nodes = doc.querySelectorAll('item');
          if (!nodes.length) nodes = doc.getElementsByTagName('entry');
          Array.prototype.forEach.call(nodes, function (n) {
            function g(tag) { var x = n.getElementsByTagName(tag)[0]; return x ? x.textContent : ''; }
            var href = '';
            var links = n.getElementsByTagName('link');
            for (var j = 0; j < links.length; j++) {
              var rel = links[j].getAttribute('rel');
              if (!rel || rel === 'alternate') { href = links[j].getAttribute('href') || links[j].textContent; break; }
            }
            items.push({ title: strip(g('title')), link: (href || '').trim(), date: g('pubDate') || g('published') || g('updated'), text: strip(g('description') || g('summary') || g('content')) });
          });
        } else {
          items = res.items.map(function (it) { return { title: strip(it.title), link: it.link, date: (it.pubDate || '').replace(' ', 'T') + 'Z', text: strip(it.description) }; });
        }
        items = items.filter(function (it) { return it.title && it.link; });
        if (!items.length) throw 0;
        function ms(it) { var t = new Date(it.date).getTime(); return isNaN(t) ? 0 : t; }
        items.sort(function (a, b) { return ms(b) - ms(a); });
        items = items.slice(0, 10);
        var it = items[Math.floor(k * items.length)];
        if (f.gn) it.title = it.title.replace(/\s+-\s+[^-]+$/, '').trim();
        var text = f.gn ? '' : (it.text || '');
        if (text.length > 360) text = text.slice(0, 340).replace(/\s+\S*$/, '') + '…';
        var n = { title: it.title, link: it.link, date: it.date, source: f.name, lang: f.lang, text: text };
        keep('news', n);
        showNews(n);
      }).catch(function () { next(i + 1); });
    })(0);
  }

  // ---------- 5. Read (Wikipedia, the whole article on this page) ----------
  var WIKI = 'https://en.wikipedia.org';
  var DROP_SECTIONS = /^(references|notes|citations|sources|external links|further reading|see also|bibliography|footnotes|works cited)$/i;

  // Wikipedia's article HTML, cleaned: no scripts, no styles, links open on Wikipedia
  function cleanArticle(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var root = doc.body;
    root.querySelectorAll('script, style, link, meta, iframe, object, embed, form, input, button, noscript, ' +
      '.mw-editsection, sup.reference, .reference, .reflist, .references, .mw-references-wrap, .navbox, .navbox-styles, ' +
      '.metadata, .ambox, .mbox-small, .sistersitebox, .portalbox, .noprint, .mw-empty-elt, .shortdescription')
      .forEach(function (x) { x.remove(); });
    root.querySelectorAll('section').forEach(function (sec) {
      var hd = sec.querySelector('h2');
      if (hd && DROP_SECTIONS.test(hd.textContent.trim())) sec.remove();
    });
    root.querySelectorAll('*').forEach(function (x) {
      Array.prototype.slice.call(x.attributes).forEach(function (a) {
        var n = a.name.toLowerCase();
        if (n.indexOf('on') === 0 || n === 'style' || n === 'srcset' || n === 'id' || n === 'about' || n === 'typeof' || n.indexOf('data-') === 0) x.removeAttribute(a.name);
      });
    });
    root.querySelectorAll('a').forEach(function (a) {
      var h = a.getAttribute('href') || '';
      if (/^\.\//.test(h)) h = WIKI + '/wiki/' + h.slice(2);
      else if (/^\/\//.test(h)) h = 'https:' + h;
      else if (/^\//.test(h)) h = WIKI + h;
      if (!/^https?:/i.test(h)) { a.replaceWith(doc.createTextNode(a.textContent)); return; }
      a.setAttribute('href', h); a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener');
    });
    root.querySelectorAll('img').forEach(function (im) {
      var src = im.getAttribute('src') || '';
      if (/^\/\//.test(src)) src = 'https:' + src;
      if (!/^https:/i.test(src)) { im.remove(); return; }
      im.setAttribute('src', src); im.setAttribute('loading', 'lazy'); im.setAttribute('alt', im.getAttribute('alt') || '');
    });
    return root.innerHTML;
  }

  function showWiki(w, html) {
    var b = body('rnd-read');
    b.appendChild(el('h3', null, w.title));
    b.appendChild(el('small', 'rnd-meta', w.why));
    var art = el('div', 'rnd-article');
    art.lang = 'en';
    art.innerHTML = html;
    b.appendChild(art);
    var btns = el('div', 'btns');
    btns.appendChild(link(w.url, 'Original page on Wikipedia ↗', 'btn outline'));
    b.appendChild(btns);
  }

  function wikiFail() {
    var b = body('rnd-read');
    b.appendChild(el('p', null, 'Wikipedia didn\'t answer this time.'));
    var btns = el('div', 'btns');
    btns.appendChild(link(WIKI + '/wiki/Islamic_Golden_Age', 'Read about the Islamic Golden Age ↗', 'btn outline'));
    b.appendChild(btns);
  }

  function wiki() {
    var all = [];
    Object.keys(ARTICLES).forEach(function (cat) {
      ARTICLES[cat].forEach(function (t) { all.push({ t: t, cat: cat }); });
    });
    var list = order(all, rng(5));
    if (saved.read && saved.read.key) list.unshift({ t: saved.read.key, cat: saved.read.cat });
    (function next(i) {
      if (i >= Math.min(list.length, 6)) return wikiFail();
      var it = list[i];
      var key = it.t.replace(/ /g, '_');
      fetch(WIKI + '/api/rest_v1/page/html/' + encodeURIComponent(key) + '?redirect=true')
        .then(function (r) { if (!r.ok) throw 0; return r.text(); })
        .then(function (html) {
          var w = { key: key, cat: it.cat, title: it.t, url: WIKI + '/wiki/' + encodeURIComponent(key), why: it.cat + ' · from Wikipedia' };
          keep('read', w);
          showWiki(w, cleanArticle(html));
        })
        .catch(function () { next(i + 1); });
    })(0);
  }

  // ---------- After dark: a scary picture and a scary story ----------
  function darkFail(id, text, href, label) {
    var b = body(id);
    b.appendChild(el('p', null, text));
    var btns = el('div', 'btns');
    btns.appendChild(link(href, label, 'btn outline'));
    b.appendChild(btns);
  }

  function scaryImage() {
    if (saved.fearImg && saved.fearImg.img) return showPhoto(saved.fearImg, 'rnd-fear-img');
    var r = rng(6);
    var qs = order(SCARY_ART, r).slice(0, 5);
    (function next(i) {
      if (i >= qs.length) return darkFail('rnd-fear-img', 'The museum didn\'t answer this time.', 'https://www.artic.edu/collection?q=skeleton', 'Look in the collection ↗');
      artwork(qs[i], r, 'Scary picture')
        .then(function (p) { keep('fearImg', p); showPhoto(p, 'rnd-fear-img'); })
        .catch(function () { next(i + 1); });
    })(0);
  }

  // Key points made by the browser: the story's plot (or legend) section of the
  // Wikipedia article, cut into sentences, and up to 7 of them picked across it.
  var STORY_SECTIONS = ['plot', 'synopsis', 'summary', 'story', 'legend', 'folklore', 'incident', 'disappearance', 'events', 'description', 'history'];
  function keyPoints(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('sup, style, script, table, figure, .hatnote, .navbox, .infobox, .mw-empty-elt, .reference').forEach(function (x) { x.remove(); });
    var secs = Array.prototype.slice.call(doc.querySelectorAll('section'));
    var chosen = null;
    STORY_SECTIONS.some(function (k) {
      return secs.some(function (sec) {
        var h = sec.querySelector('h2');
        if (h && h.parentNode === sec && h.textContent.trim().toLowerCase().indexOf(k) === 0) { chosen = sec; return true; }
      });
    });
    var paras = Array.prototype.slice.call((chosen || secs[0] || doc.body).querySelectorAll('p'));
    var text = paras.map(function (x) { return x.textContent; }).join(' ').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
    var sents = (text.match(/[^.!?]+[.!?]+["”’)]?/g) || []).map(function (x) { return x.trim(); })
      .filter(function (x) { return x.length > 40; });
    if (sents.length > 7) {
      var out = [];
      for (var i = 0; i < 7; i++) out.push(sents[Math.round(i * (sents.length - 1) / 6)]);
      sents = out;
    }
    return sents.map(function (x) { return cut(x, 260); });
  }

  function showStory(st) {
    var b = body('rnd-fear-story');
    b.appendChild(el('h3', null, st.title));
    b.appendChild(el('small', 'rnd-meta', 'The story in ' + st.points.length + ' key points'));
    var ul = el('ul', 'rnd-points');
    st.points.forEach(function (x) { ul.appendChild(el('li', null, x)); });
    b.appendChild(ul);
    var btns = el('div', 'btns');
    btns.appendChild(link(st.url, 'The whole story on Wikipedia ↗', 'btn outline'));
    b.appendChild(btns);
  }

  function scaryStory() {
    if (saved.fearStory && saved.fearStory.points) return showStory(saved.fearStory);
    var list = order(SCARY_STORIES, rng(7));
    (function next(i) {
      if (i >= 8) return darkFail('rnd-fear-story', 'Wikipedia didn\'t answer this time.', WIKI + '/wiki/Ghost_story', 'Read about ghost stories ↗');
      var t = list[i], key = t.replace(/ /g, '_');
      fetch(WIKI + '/api/rest_v1/page/html/' + encodeURIComponent(key) + '?redirect=true')
        .then(function (res) { if (!res.ok) throw 0; return res.text(); })
        .then(function (html) {
          var pts = keyPoints(html);
          if (pts.length < 3) throw 0;
          var st = { title: t.replace(/\s*\([^)]*\)$/, ''), points: pts, url: WIKI + '/wiki/' + encodeURIComponent(key) };
          keep('fearStory', st);
          showStory(st);
        })
        .catch(function () { next(i + 1); });
    })(0);
  }

  // ---------- Countdown ----------
  var drawEl = document.getElementById('rnd-draw');
  var leftEl = document.getElementById('rnd-left');
  var atEl = document.getElementById('rnd-at');
  var readyEl = document.getElementById('rnd-ready');
  if (readyEl) readyEl.addEventListener('click', function () { location.reload(); });
  var nextAt = (slot + 1) * SLOT;
  if (drawEl) drawEl.textContent = '#' + slot;
  if (atEl) atEl.textContent = new Date(nextAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  function tick() {
    var s = Math.max(0, Math.round((nextAt - Date.now()) / 1000));
    if (s === 0) {
      if (!busy) { location.reload(); return; }
      if (readyEl) readyEl.hidden = false;
      if (leftEl) leftEl.textContent = 'now';
      return;
    }
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    if (leftEl) leftEl.textContent = (h ? h + ' h ' : '') + m + ' min ' + ('0' + sec).slice(-2) + ' s';
  }
  tick();
  setInterval(tick, 1000);

  photo();
  video('rnd-pal', PALESTINE_ISLAM, 2, 'Palestine');
  video('rnd-ai', AI_NEWS, 3, 'artificial intelligence');
  news();
  wiki();
  scaryImage();
  scaryStory();
})();
