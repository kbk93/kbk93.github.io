// TV pages (/tv/...). Two parts, each running only on its own page:
//  1. Live pages: buttons that switch the YouTube live player to another source.
//  2. Walk & Listen: a YouTube playlist player (the walk) plus a local radio
//     station on top, with switches for the music and for the street sound.
// Everything runs in the visitor's browser. Nothing is stored in the repo.

// 1. Live pages --------------------------------------------------------------
(function () {
  var frame = document.getElementById('tv-frame');
  var box = document.querySelector('.tv-sources');
  if (!frame || !box) return;
  var link = document.getElementById('tv-yt');
  var btns = Array.prototype.slice.call(box.querySelectorAll('button'));
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-channel');
      frame.src = 'https://www.youtube-nocookie.com/embed/live_stream?channel=' + encodeURIComponent(id) + '&rel=0&playsinline=1';
      if (link) link.href = 'https://www.youtube.com/channel/' + encodeURIComponent(id) + '/live';
      btns.forEach(function (o) {
        var on = o === b;
        o.setAttribute('aria-pressed', on ? 'true' : 'false');
        o.classList.toggle('outline', !on);
      });
    });
  });
})();

// 2. Walk & Listen -----------------------------------------------------------
(function () {
  var root = document.getElementById('walk');
  if (!root) return;

  var chips = Array.prototype.slice.call(root.querySelectorAll('.walk-cities button'));
  var stage = document.getElementById('walk-stage');
  var musicBtn = document.getElementById('walk-music');
  var streetBtn = document.getElementById('walk-street');
  var nextBtn = document.getElementById('walk-next');
  var stationEl = document.getElementById('walk-station');
  var byEl = document.getElementById('walk-by');

  var musicOn = true;    // the radio plays unless the visitor switches it off
  var streetOn = false;  // the walk's own sound starts muted
  var current = null;    // the chip of the city being shown
  var player = null;
  var playerReady = false;

  // --- YouTube player -------------------------------------------------------
  var apiState = 0; // 0 not asked, 1 loading, 2 ready
  var apiWaiting = [];
  function withYT(cb) {
    if (apiState === 2) return cb();
    apiWaiting.push(cb);
    if (apiState === 1) return;
    apiState = 1;
    var old = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      apiState = 2;
      if (typeof old === 'function') old();
      apiWaiting.splice(0).forEach(function (f) { f(); });
    };
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = function () {
      stage.innerHTML = '<p class="walk-hint">The YouTube player could not load. Check your connection and try again.</p>';
      apiState = 0;
    };
    document.head.appendChild(s);
  }

  function applyStreet() {
    if (!player || !playerReady) return;
    try { streetOn ? player.unMute() : player.mute(); } catch (e) {}
  }

  function showCity(chip) {
    var list = chip.getAttribute('data-list');
    stage.innerHTML = '<div id="walk-yt"></div>';
    playerReady = false;
    player = null;
    withYT(function () {
      player = new YT.Player('walk-yt', {
        host: 'https://www.youtube-nocookie.com',
        width: '100%', height: '100%',
        playerVars: { listType: 'playlist', list: list, autoplay: 1, mute: streetOn ? 0 : 1, playsinline: 1, rel: 0 },
        events: {
          onReady: function (ev) { playerReady = true; applyStreet(); try { ev.target.playVideo(); } catch (e) {} },
          onError: function () {
            try { player.nextVideo(); } catch (e) {}
          }
        }
      });
    });
  }

  // --- Radio ----------------------------------------------------------------
  var SERVERS = ['https://de1.api.radio-browser.info', 'https://de2.api.radio-browser.info', 'https://fi1.api.radio-browser.info', 'https://at1.api.radio-browser.info'];
  var cache = {};
  var audio = new Audio();
  audio.preload = 'none';
  var stations = [];
  var stationIndex = -1;
  var tries = 0;
  var radioToken = 0; // lets a late answer be dropped when the visitor has moved on

  function say(t) { stationEl.textContent = t; }

  function fetchStations(cc, done) {
    if (cache[cc]) return done(cache[cc]);
    var path = '/json/stations/search?countrycode=' + encodeURIComponent(cc) +
      '&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=40';
    var i = 0;
    (function tryNext() {
      if (i >= SERVERS.length) return done([]);
      var url = SERVERS[i++] + path;
      fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (list) {
          var ok = list.filter(function (s) {
            return s.url_resolved && s.url_resolved.indexOf('https:') === 0 && /mp3|aac/i.test(s.codec || '');
          }).slice(0, 15);
          cache[cc] = ok;
          done(ok);
        })
        .catch(tryNext);
    })();
  }

  function playStation(i) {
    if (!stations.length) { say('No radio station found for this country.'); return; }
    stationIndex = ((i % stations.length) + stations.length) % stations.length;
    var s = stations[stationIndex];
    audio.src = s.url_resolved;
    say('Radio: ' + s.name.trim());
    var p = audio.play();
    if (p && p.catch) p.catch(function () { failStation(); });
  }

  function failStation() {
    if (!musicOn) return;
    if (++tries > 5) { say('The radio stations do not answer right now. Try "Next station" later.'); return; }
    say('That station does not answer, trying another one…');
    playStation(stationIndex + 1);
  }
  audio.addEventListener('error', failStation);
  audio.addEventListener('playing', function () { tries = 0; });

  function startRadio(fresh) {
    if (!musicOn || !current) return;
    var codes = current.getAttribute('data-cc').split(',');
    var cc = codes[Math.floor(Math.random() * codes.length)];
    var token = ++radioToken;
    tries = 0;
    say('Looking for a radio station…');
    fetchStations(cc, function (list) {
      if (token !== radioToken || !musicOn) return;
      stations = list;
      playStation(fresh === false ? stationIndex + 1 : Math.floor(Math.random() * Math.min(list.length, 8)));
    });
  }

  function stopRadio() {
    radioToken++;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    say('Music is off.');
  }

  // --- Buttons --------------------------------------------------------------
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      current = chip;
      chips.forEach(function (o) {
        var on = o === chip;
        o.setAttribute('aria-pressed', on ? 'true' : 'false');
        o.classList.toggle('outline', !on);
      });
      byEl.textContent = 'Walks by ' + chip.getAttribute('data-by') + ' on YouTube.';
      showCity(chip);
      if (musicOn) startRadio(true);
    });
  });

  musicBtn.addEventListener('click', function () {
    musicOn = !musicOn;
    musicBtn.setAttribute('aria-pressed', musicOn ? 'true' : 'false');
    musicBtn.textContent = 'Music: ' + (musicOn ? 'on' : 'off');
    musicBtn.classList.toggle('outline', !musicOn);
    if (musicOn) {
      if (current) startRadio(true); else say('Pick a city to hear its radio.');
    } else {
      stopRadio();
    }
  });

  streetBtn.addEventListener('click', function () {
    streetOn = !streetOn;
    streetBtn.setAttribute('aria-pressed', streetOn ? 'true' : 'false');
    streetBtn.textContent = 'Street sound: ' + (streetOn ? 'on' : 'off');
    streetBtn.classList.toggle('outline', !streetOn);
    applyStreet();
  });

  nextBtn.addEventListener('click', function () {
    if (!current) { say('Pick a city first.'); return; }
    if (!musicOn) {
      musicOn = true;
      musicBtn.setAttribute('aria-pressed', 'true');
      musicBtn.textContent = 'Music: on';
      musicBtn.classList.remove('outline');
      startRadio(true);
      return;
    }
    tries = 0;
    if (stations.length) playStation(stationIndex + 1); else startRadio(true);
  });
})();
