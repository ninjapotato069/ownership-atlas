// In the Android app, a newer copy of the data that the app downloaded replaces the one built into the page.
(function boot() {
  const app = window.AtlasApp && typeof window.AtlasApp.liveInfo === 'function' ? window.AtlasApp : null;
  let info = null; try { info = app ? JSON.parse(app.liveInfo()) : null; } catch (e) { info = null; }
  // The app (1.8 and later) checks that a page it downloaded starts; one that fails is set aside.
  const failed = e => { try { if (app && typeof app.pageFailed === 'function') app.pageFailed(String((e && e.message) || e).slice(0, 300)); } catch (x) { /* ignore */ } };
  const go = d => {
    try { startAtlas(d); } catch (e) { failed(e); throw e; }
    try { if (app && typeof app.pageReady === 'function') app.pageReady(String(d.builtAt || '')); } catch (e) { /* older app */ }
  };
  if (DATA === null) {   // the app's page: its data sits next to it (the newer of the built-in and the downloaded copy)
    fetch('data.json', {cache:'no-store'}).then(r => r.ok ? r.json() : Promise.reject(new Error('data.json ' + r.status))).then(d => {
      if (!d || !Array.isArray(d.nodes)) throw new Error('data.json is not an atlas');
      d.fromApp = !!(info && info.hasData && info.dataBuiltAt === d.builtAt);
      go(d);
    }).catch(e => { failed(e); document.body.insertAdjacentHTML('afterbegin', '<p style="padding:24px;font:15px system-ui">The atlas could not load its data. Close and reopen the app.</p>'); });
    return;
  }
  if (!info || !info.hasData) { go(DATA); return; }
  fetch('live/data.json', {cache:'no-store'}).then(r => r.ok ? r.json() : null).catch(() => null).then(d => {
    const ok = !!d && d.schema === DATA.schema && typeof d.builtAt === 'string' && d.builtAt > DATA.builtAt && Array.isArray(d.nodes) && d.nodes.length > 1000;
    if (ok) d.fromApp = true;
    go(ok ? d : DATA);
  });
})();
