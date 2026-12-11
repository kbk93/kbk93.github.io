// Password lock for /arts/inspirations/ (loaded in <head> of those pages only).
// The page stays hidden until the right password is typed. Only a salted
// PBKDF2 hash of the password is here, never the password itself.
// Once unlocked, the browser remembers it (localStorage "kbk-insp").
(function () {
  var SALT = '27530f7be8bd405a4b27a350609329ad';
  var HASH = 'a45913eeb9c8b8bfe0119af9438b968858e48bf2355b41a137036e271aad9e79';
  var KEY = 'kbk-insp';
  var root = document.documentElement;

  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  if (stored() === HASH) return;
  root.classList.add('insp-locked');

  var css = document.createElement('style');
  css.textContent =
    'html.insp-locked main{display:none!important}' +
    '.insp-gate{max-width:380px;margin:12vh auto;padding:28px 24px;border:1px solid #111;border-radius:14px;background:#fff;text-align:center;font-family:Inter,system-ui,sans-serif}' +
    '.insp-gate h2{margin:0 0 6px;font-size:1.3rem}' +
    '.insp-gate p{margin:0 0 18px;color:#555;font-size:.95rem}' +
    '.insp-gate input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #bbb;border-radius:10px;font-size:1rem;margin-bottom:12px}' +
    '.insp-gate button{width:100%;padding:12px;border:0;border-radius:10px;background:#1f7a3f;color:#fff;font-size:1rem;cursor:pointer}' +
    '.insp-gate .err{color:#b00020;min-height:1.2em;margin:10px 0 0;font-size:.9rem}';
  document.head.appendChild(css);

  var T = {
    en: ['Private page', 'Inspirations is password protected.', 'Password', 'Enter', 'Wrong password.'],
    fr: ['Page privée', 'Inspirations est protégée par un mot de passe.', 'Mot de passe', 'Entrer', 'Mot de passe incorrect.'],
    ar: ['صفحة خاصة', 'صفحة «إلهام» محمية بكلمة سر.', 'كلمة السر', 'دخول', 'كلمة السر غير صحيحة.']
  };
  function lang() { try { var l = localStorage.getItem('kbk-lang'); if (T[l]) return l; } catch (e) {} return 'en'; }

  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function derive(pw) {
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
    box.className = 'insp-gate notranslate';
    box.setAttribute('translate', 'no');
    if (lang() === 'ar') box.dir = 'rtl';
    box.innerHTML = '<h2></h2><p></p><input type="password" autocomplete="current-password" required>' +
      '<button type="submit"></button><div class="err" aria-live="polite"></div>';
    box.querySelector('h2').textContent = '🔒 ' + t[0];
    box.querySelector('p').textContent = t[1];
    var input = box.querySelector('input');
    input.placeholder = t[2];
    input.setAttribute('aria-label', t[2]);
    box.querySelector('button').textContent = t[3];
    var err = box.querySelector('.err');
    box.addEventListener('submit', function (ev) {
      ev.preventDefault();
      err.textContent = '…';
      derive(input.value).then(function (h) {
        if (h === HASH) {
          try { localStorage.setItem(KEY, HASH); } catch (e) {}
          box.remove();
          root.classList.remove('insp-locked');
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
