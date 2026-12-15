// Password lock for a private category page (a caricature theme marked private
// in build/data/categories.json). Loaded in the <head> of that page only, with
// the category, its name and a salted PBKDF2 hash of the password in data-*
// attributes, written by build/build.py. Karim sets the password himself in
// /manage/ (Publier › Images, box « Page privée »); the password itself is never
// stored anywhere. Once unlocked, the browser remembers it ("kbk-lock-<slug>")
// until the password is changed.
(function () {
  var me = document.currentScript;
  if (!me) return;
  var SLUG = me.getAttribute('data-cat') || '';
  var NAME = me.getAttribute('data-name') || '';
  var SALT = me.getAttribute('data-salt') || '';
  var HASH = me.getAttribute('data-hash') || '';
  var KEY = 'kbk-lock-' + SLUG;
  var root = document.documentElement;

  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  if (HASH && stored() === HASH) return;
  root.classList.add('cat-locked');

  var css = document.createElement('style');
  css.textContent =
    'html.cat-locked main{display:none!important}' +
    '.cat-gate{max-width:380px;margin:12vh auto;padding:28px 24px;border:1px solid #111;border-radius:14px;background:#fff;text-align:center;font-family:Inter,system-ui,sans-serif}' +
    '.cat-gate h2{margin:0 0 6px;font-size:1.3rem}' +
    '.cat-gate p{margin:0 0 18px;color:#555;font-size:.95rem}' +
    '.cat-gate input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #bbb;border-radius:10px;font-size:1rem;margin-bottom:12px}' +
    '.cat-gate button{width:100%;padding:12px;border:0;border-radius:10px;background:#1f7a3f;color:#fff;font-size:1rem;cursor:pointer}' +
    '.cat-gate .err{color:#b00020;min-height:1.2em;margin:10px 0 0;font-size:.9rem}' +
    '.cat-gate .back{display:inline-block;margin-top:14px;font-size:.9rem;color:#1f7a3f}';
  document.head.appendChild(css);

  var T = {
    en: ['Private page', '« ' + NAME + ' » is password protected.', 'Password', 'Enter', 'Wrong password.', '← Caricatures'],
    fr: ['Page privée', '« ' + NAME + ' » est protégée par un mot de passe.', 'Mot de passe', 'Entrer', 'Mot de passe incorrect.', '← Caricatures'],
    ar: ['صفحة خاصة', '«' + NAME + '» محمية بكلمة سر.', 'كلمة السر', 'دخول', 'كلمة السر غير صحيحة.', 'كاريكاتير →']
  };
  function lang() { try { var l = localStorage.getItem('kbk-lang'); if (T[l]) return l; } catch (e) {} return 'en'; }

  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function derive(pw) {
    if (!SALT) return Promise.resolve('');
    var salt = new Uint8Array(SALT.match(/../g).map(function (h) { return parseInt(h, 16); }));
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits'])
      .then(function (k) {
        return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: 150000, hash: 'SHA-256' }, k, 256);
      }).then(hex);
  }

  function build() {
    var t = T[lang()];
    var main = document.querySelector('main');
    var box = document.createElement('form');
    box.className = 'cat-gate notranslate';
    box.setAttribute('translate', 'no');
    if (lang() === 'ar') box.dir = 'rtl';
    box.innerHTML = '<h2></h2><p></p><input type="password" autocomplete="current-password" required>' +
      '<button type="submit"></button><div class="err" aria-live="polite"></div><a class="back" href="/caricatures/"></a>';
    box.querySelector('h2').textContent = '🔒 ' + t[0];
    box.querySelector('p').textContent = t[1];
    var input = box.querySelector('input');
    input.placeholder = t[2];
    input.setAttribute('aria-label', t[2]);
    box.querySelector('button').textContent = t[3];
    box.querySelector('.back').textContent = t[5];
    var err = box.querySelector('.err');
    box.addEventListener('submit', function (ev) {
      ev.preventDefault();
      err.textContent = '…';
      derive(input.value).then(function (h) {
        if (HASH && h === HASH) {
          try { localStorage.setItem(KEY, HASH); } catch (e) {}
          box.remove();
          root.classList.remove('cat-locked');
          // the slideshow measures its frame: let it know the page is visible now
          window.dispatchEvent(new Event('resize'));
          document.dispatchEvent(new Event('kbk-unlocked'));
        } else {
          err.textContent = t[4];
          input.select();
        }
      });
    });
    (main ? main.parentNode : document.body).insertBefore(box, main || null);
    input.focus();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
