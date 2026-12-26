// Lock of the private pages: Inspirations, and the caricature themes marked private
// ("lock" in build/data/categories.json, like Daft). Loaded in their <head> only, after
// assets/google.js. Opens with Karim's Google account, no password; the browser then
// remembers it, for every private page at once. It is a lock on the page: the image files
// themselves stay public for whoever knows their address.
(function () {
  var me = document.currentScript, G = window.KBKGoogle;
  var NAME = (me && me.getAttribute('data-name')) || '', BACK = (me && me.getAttribute('data-back')) || '/';
  var root = document.documentElement;
  if (G && G.owner()) return;
  root.classList.add('cat-locked');

  var css = document.createElement('style');
  css.textContent =
    'html.cat-locked main{display:none!important}' +
    '.cat-gate{max-width:380px;margin:12vh auto;padding:28px 24px;border:1px solid #111;border-radius:14px;background:#fff;text-align:center;font-family:Inter,system-ui,sans-serif}' +
    '.cat-gate h2{margin:0 0 6px;font-size:1.3rem}' +
    '.cat-gate p{margin:0 0 18px;color:#555;font-size:.95rem}' +
    '.cat-gate button{width:100%;padding:12px;border:1px solid #bbb;border-radius:10px;background:#fff;color:#111;font:inherit;font-weight:600;font-size:1rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px}' +
    '.cat-gate .err{color:#b00020;min-height:1.2em;margin:10px 0 0;font-size:.9rem}' +
    '.cat-gate .back{display:inline-block;margin-top:14px;font-size:.9rem;color:#1f7a3f}';
  document.head.appendChild(css);

  var T = {
    en: ['Private page', '« ' + NAME + ' » is reserved for Karim.', 'Continue with Google', '← Back'],
    fr: ['Page privée', '« ' + NAME + ' » est réservée à Karim.', 'Continuer avec Google', '← Retour'],
    ar: ['صفحة خاصة', '«' + NAME + '» مخصصة لكريم.', 'المتابعة باستخدام Google', 'رجوع →']
  };
  function lang() { try { var l = localStorage.getItem('kbk-lang'); if (T[l]) return l; } catch (e) {} return 'en'; }

  function build() {
    var L = lang(), t = T[L], main = document.querySelector('main'), box = document.createElement('div');
    box.className = 'cat-gate notranslate';
    box.setAttribute('translate', 'no');
    if (L === 'ar') box.dir = 'rtl';
    box.innerHTML = '<h2></h2><p></p><button type="button">' + (G ? G.ICON : '') + '<span></span></button><div class="err" aria-live="polite"></div><a class="back"></a>';
    box.querySelector('h2').textContent = '🔒 ' + t[0];
    box.querySelector('p').textContent = t[1];
    box.querySelector('button span').textContent = t[2];
    box.querySelector('.back').textContent = t[3];
    box.querySelector('.back').href = BACK;
    var btn = box.querySelector('button'), err = box.querySelector('.err');
    btn.addEventListener('click', function () {
      if (!G) return location.reload();
      err.textContent = '…'; btn.disabled = true;
      G.signIn(false).then(function () {
        box.remove();
        root.classList.remove('cat-locked');
        // the slideshow measures its frame: let it know the page is visible now
        window.dispatchEvent(new Event('resize'));
        document.dispatchEvent(new Event('kbk-unlocked'));
      }, function (e) { btn.disabled = false; err.textContent = G.text(e, L); });
    });
    (main ? main.parentNode : document.body).insertBefore(box, main || null);
    if (G) G.ready().catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
