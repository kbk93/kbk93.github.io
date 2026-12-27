// دعاء (/alhamdulillah/duas/…): the « نسخ » button copies the Arabic of a dua, its meaning
// when the page is read in English or French, and the source.
(function () {
  var DONE = { en: 'Copied ✓', fr: 'Copié ✓', ar: 'تم النسخ ✓' };
  function old(t) {
    var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.dua-copy');
    if (!b || b.disabled) return;
    var d = b.closest('.dua'), l = b.getAttribute('lang') || 'ar', a = d.querySelector('.dua-foot a');
    var t = [d.querySelector('.dua-ar').textContent, d.querySelector('.dua-tr').textContent, a.textContent].filter(Boolean).join('\n');
    function ok() {
      b.disabled = true; b.textContent = DONE[l] || DONE.en;
      setTimeout(function () { b.disabled = false; b.textContent = b.getAttribute('data-t-' + (b.getAttribute('lang') || l)); }, 1600);
    }
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, function () { old(t); ok(); }); else { old(t); ok(); }
  });
})();
