/* Nur für den Umstieg auf 2.0: Wird diese Datei geladen, zeigt das iPhone noch die alte
   Startseite aus dem Cache. Dann wird der App-Cache geleert und neu geladen.
   Deine Trainings- und Ernährungsdaten bleiben dabei erhalten. */
(function () {
  var again = false;
  try { again = sessionStorage.getItem('satz-upgrade') === '1'; sessionStorage.setItem('satz-upgrade', '1'); } catch (e) {}
  if (again) {
    document.body.insertAdjacentHTML('beforeend',
      '<div style="position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:24px;background:#101214;color:#fff;font:16px/1.5 -apple-system,system-ui,sans-serif;text-align:center">' +
      '<div><b>Update auf Satzbuch 2.0</b><br>Bitte die App ganz schließen und neu öffnen.</div></div>');
    return;
  }
  var jobs = [];
  try {
    if (window.caches) jobs.push(caches.keys().then(function (k) { return Promise.all(k.map(function (x) { return caches.delete(x); })); }));
    if (navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then(function (r) { return Promise.all(r.map(function (x) { return x.unregister(); })); }));
  } catch (e) {}
  Promise.all(jobs).catch(function () {}).then(function () { location.replace(location.pathname + '?r=' + Date.now()); });
})();
