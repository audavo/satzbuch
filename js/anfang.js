/* Satzbuch Anfang: läuft als Erstes, noch vor dem Zeichnen der Seite, und unabhängig vom Rest der App.
   1. Darstellung setzen, 2. Fehler sichtbar machen, 3. neue Fassungen holen.
   Steht in einer eigenen Datei, weil index.html keine Befehle in der Seite selbst zulässt (Content-Security-Policy). So kann auch ein eingeschmuggelter Text nichts starten.
   Alte Schreibweise mit Absicht: Auch ein Browser, der die App nicht mehr versteht, soll wenigstens die Fehlermeldung zeigen. */

/* Darstellung vor dem ersten Zeichnen setzen: dunkel (Standard), hell oder wie das Handy. Dazu die Schriftgröße und die Farbe der Muskeln, alles gilt nur auf diesem Gerät */
(function () {
  var t = 'dark';
  try { t = localStorage.getItem('satzbuch.theme') || 'dark'; } catch (e) {}
  if (t !== 'light' && t !== 'auto') t = 'dark';
  document.documentElement.setAttribute('data-theme', t);
  try { var z = localStorage.getItem('satzbuch.schrift'); if (z === 'gross' || z === 'riesig') document.documentElement.setAttribute('data-size', z); if (localStorage.getItem('satzbuch.muskel') === 'rot') document.documentElement.setAttribute('data-muskel', 'rot'); } catch (e) {}
  var dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.getElementById('theme-color').setAttribute('content', dark ? '#11141A' : '#F1F3F6');
})();

/* If something fails, show it on screen with a repair button (clears only the app cache, never your data). */
(function () {
  function repair() {
    var jobs = [];
    try {
      if (window.caches) jobs.push(caches.keys().then(function (k) { return Promise.all(k.map(function (x) { return caches.delete(x); })); }));
      if (navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then(function (r) { return Promise.all(r.map(function (x) { return x.unregister(); })); }));
    } catch (e) {}
    Promise.all(jobs).catch(function () {}).then(function () { location.replace(location.pathname + '?r=' + Date.now()); });
  }
  window.satzRepair = repair;
  var box = null;
  function show(msg) {
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { show(msg); }); return; }
    if (!box) {
      box = document.createElement('div');
      box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:9999;background:#2a1414;color:#ffdcdc;border:1px solid #c0392b;border-radius:12px;padding:12px 14px;font:14px/1.4 -apple-system,system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)';
      box.innerHTML = '<b>Da ist etwas schiefgelaufen</b><div class="err-list" style="margin:6px 0 10px;font-size:12px;opacity:.85;word-break:break-word"></div>' +
        '<button type="button" style="font:inherit;font-weight:600;padding:8px 12px;border-radius:8px;border:0;background:#ffdcdc;color:#2a1414;margin-right:8px">App neu laden</button>' +
        '<button type="button" style="font:inherit;padding:8px 12px;border-radius:8px;border:1px solid #ffdcdc;background:none;color:#ffdcdc">Schließen</button>' +
        '<div style="margin-top:8px;font-size:12px;opacity:.7">Deine Daten bleiben erhalten.</div>';
      var b = box.querySelectorAll('button');
      b[0].onclick = repair;
      b[1].onclick = function () { box.remove(); box = null; };
      document.body.appendChild(box);
    }
    var list = box.querySelector('.err-list');
    if (list.childNodes.length < 3) { var d = document.createElement('div'); d.textContent = msg; list.appendChild(d); }
  }
  window.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && (t.tagName === 'SCRIPT' || t.tagName === 'LINK')) {
      if (t.tagName === 'LINK' && !/styles\.css/.test(t.href || '')) return;
      show('Datei fehlt: ' + String(t.src || t.href).split('/').pop());
      return;
    }
    if (t && t !== window && t.tagName) return; // ein Bild oder Video lädt nicht, zum Beispiel ohne Netz. Darum kümmert sich js/bilder.js
    show((e.message || 'Fehler') + (e.filename ? ' (' + e.filename.split('/').pop() + ':' + e.lineno + ')' : ''));
  }, true);
})();

/* Service Worker: Übernimmt eine neue Fassung, lädt die Seite einmal neu */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  var hadController = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!hadController || reloaded) return;
    reloaded = true;
    setTimeout(function () { location.reload(); }, 700);
  });
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') reg.update().catch(function () {});
      });
    }).catch(function () {});
  });
}
