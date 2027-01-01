// Lightweight crash guard: ensures users never get a silent blank white screen
(function () {
  function showFallback(msg) {
    try {
      var target = document.getElementById('appMain') || document.body;
      if (!target || target.children.length > 0) return;
      var box = document.createElement('div');
      box.style.margin = '24px 16px';
      box.style.padding = '18px';
      box.style.borderRadius = '16px';
      box.style.background = '#0f3d34';
      box.style.color = '#f4e3b2';
      box.style.fontFamily = 'system-ui, sans-serif';
      box.style.textAlign = 'center';
      box.style.lineHeight = '1.7';
      box.textContent = 'جاري إعادة تحميل التطبيق... ' + (msg || '');
      target.appendChild(box);
    } catch (_e) {}
  }

  window.addEventListener('error', function (ev) {
    showFallback(ev && ev.message ? ev.message : '');
  });
  window.addEventListener('unhandledrejection', function () {
    showFallback('');
  });
})();
