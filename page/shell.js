
// ====================================================================================================
// Places and views: one address per view, a back button that works everywhere, a network that starts when
// it is first opened
// ====================================================================================================
const PLACES = {home:['home'], owners:['rank', 'countries', 'empires', 'power'], companies:['markets', 'brands', 'fin', 'compare', 'directory'], explore:['net', 'map', 'paths', 'deals', 'stories', 'fallen'], news:['news']};
const TABS = ['home', 'rank', 'countries', 'empires', 'power', 'markets', 'brands', 'fin', 'compare', 'directory', 'explore', 'net', 'map', 'paths', 'deals', 'stories', 'fallen', 'news', 'method', 'co'];
const TAB_LABEL = {home:'Home', rank:'Biggest owners', countries:'Countries', empires:'Groups', power:'Power and flows', markets:'All companies', brands:'Brands', fin:'Financials', compare:'Compare', directory:'Directory', explore:'Explore', net:'Network', map:'Maps', paths:'Connections', deals:'Deals', stories:'Stories', fallen:'Fallen giants', news:'News', method:'Method and sources'};
// addresses: letters, digits and hyphens only (co-apple, country-IN, network--y-2008--e-tata-sons)
const TOK = {rank:'owners', empires:'groups', markets:'companies', fin:'financials', paths:'connections', map:'maps', net:'network', method:'about'};
const TAB_OF = Object.assign(Object.fromEntries(TABS.filter(t => t !== 'co').map(t => [t, t])), Object.fromEntries(Object.entries(TOK).map(([t, k]) => [k, t])));
const PLACE_OF = {explore:'explore', co:'', method:''}; for (const [p, ts] of Object.entries(PLACES)) ts.forEach(t => { PLACE_OF[t] = p; });
const YEAR_TABS = new Set(['empires', 'power', 'map', 'compare', 'directory']), ONCE = new Set(['home', 'co', 'rank', 'countries', 'brands', 'markets', 'explore', 'news', 'net']), BLEED = new Set(['net', 'map']);
// a heading and one line for the views that grew up inside the network page
const VHEAD = {empires:['Groups', 'Everything a family, state or company controls, as a tree. Slide the year to see an empire grow.'], power:['Power and flows', 'Who gains most from owning others, who sits between them, and which regions own which.'], fin:['Financials', 'Revenue, profit and value, by who stands behind them.'], compare:['Compare', 'Up to four companies, families, funds or states side by side.'], directory:['Directory', 'Every name in the atlas, as of the year shown.'], map:['Maps', 'Where companies sit, and how far their owners reach.'], paths:['Connection finder', 'The shortest chain of ownership, investment or merger links between any two names.'], deals:['Deals', 'Takeovers, mergers and stakes since 1900.'], stories:['Stories', 'Guided tours through the network. Each step moves the year, lights up the companies involved and says what happened.'], fallen:['Fallen giants', 'Banks, airlines, conglomerates and start-ups that ruled their day and then collapsed: what went wrong, what the rescuer wanted and what happened next.'], method:['Method and sources', 'Where the answers come from, and how far to trust them.'], net:['The network', '']};
const tokId = id => id.replace(/_/g, '-'), idOf = t => t.replace(/-/g, '_');
const coTok = n => 'co-' + tokId(n.id);
function viewToken() {
  const t = state.tab, p = [t === 'co' && CO.n ? coTok(CO.n) : t === 'countries' && CT2.cc ? 'country-' + CT2.cc : TOK[t] || t];
  if (state.year !== YMAX && (t === 'net' || YEAR_TABS.has(t))) p.push('y-' + state.year);
  if (t === 'net' && state.selected) p.push('e-' + tokId(state.selected.id));
  if (t === 'empires' && EMP.root) p.push('g-' + tokId(EMP.root.id));
  if (t === 'compare') CMP.ids.forEach(i => p.push('c-' + tokId(i)));
  return p.join('--');
}
function readToken(h) {
  if (!h) return null; const out = {tab:null, co:null, cc:'', sel:null, year:null, root:null, cmp:[]}, get = s => byId.get(s) || byId.get(idOf(s)) || null;
  h.split(/--|\./).forEach(p => { let m;
    if (TAB_OF[p]) out.tab = TAB_OF[p];
    else if ((m = /^co-(.+)$/.exec(p)) && get(m[1])) { out.tab = 'co'; out.co = get(m[1]); }
    else if ((m = /^country-([a-z]{2})$/i.exec(p)) && COUNTRY[m[1].toUpperCase()]) { out.tab = 'countries'; out.cc = m[1].toUpperCase(); }
    else if (m = /^(?:y-)?(\d{4})$/.exec(p)) out.year = +m[1];
    else if ((m = /^e-(.+)$/.exec(p)) && get(m[1])) out.sel = get(m[1]);
    else if ((m = /^g-(.+)$/.exec(p)) && get(m[1])) out.root = get(m[1]);
    else if (m = /^c-(.+)$/.exec(p)) m[1].split('~').forEach(x => { if (get(x) && out.cmp.length < 4) out.cmp.push(get(x).id); });
    else if (get(p)) { out.tab = 'co'; out.co = get(p); } });
  if (!out.tab && out.sel) { out.tab = 'co'; out.co = out.sel; }          // an address from before version 3
  return out.tab ? out : null;
}
// The browser's history carries the views; NAV mirrors it so that "back" also works where the page is not allowed
// to use the history, and in the app.
const NAV = {i:0, stack:[{tok:'home', y:0}], own:false};
function go(tok, opt) {
  const cur = NAV.stack[NAV.i]; if (cur) { cur.y = scrollY; if (state.tab) cur.tok = viewToken(); }
  if (cur && cur.tok === tok) { show(tok, 0); return; }
  NAV.stack.length = NAV.i + 1; NAV.stack.push({tok, y:0}); NAV.i++;
  try { if (cur) history.replaceState({i:NAV.i - 1}, '', '#' + cur.tok); history.pushState({i:NAV.i}, '', '#' + tok); } catch (e) { NAV.own = true; }
  show(tok, 0);
}
function goBack() {
  if (NAV.i <= 0) { if (state.tab === 'home') return false; NAV.stack = [{tok:'home', y:0}]; NAV.i = 0; try { history.replaceState({i:0}, '', '#home'); } catch (e) { /* ignore */ } show('home', 0); return true; }
  if (NAV.own) { NAV.i--; const s = NAV.stack[NAV.i]; show(s.tok, s.y); } else { try { history.back(); } catch (e) { NAV.own = true; return goBack(); } }
  return true;
}
addEventListener('popstate', e => {
  const i = e.state && typeof e.state.i === 'number' ? e.state.i : -1, h = decodeURIComponent((location.hash || '').slice(1));
  if (i >= 0 && NAV.stack[i]) { const cur = NAV.stack[NAV.i]; if (cur) cur.y = cur.y || 0; NAV.i = i; show(NAV.stack[i].tok, NAV.stack[i].y); }
  else { NAV.stack = [{tok:readToken(h) ? h : 'home', y:0}]; NAV.i = 0; show(NAV.stack[0].tok, 0); }
});
// the address follows small changes inside a view (the year, a selected company) without adding a step
let hashT = 0;
function writeHashSoon() { clearTimeout(hashT); hashT = setTimeout(() => { if (state.playing || state.story || !state.tab) return; const t = viewToken(); if (NAV.stack[NAV.i]) NAV.stack[NAV.i].tok = t; try { history.replaceState({i:NAV.i}, '', '#' + t); } catch (e) { /* ignore */ } }, 350); }
function openTab(t) { go(t === 'co' ? coTok(CO.n) : t === 'countries' ? 'countries' : (() => { const was = state.tab; state.tab = t; const k = viewToken(); state.tab = was; return k; })()); }
const openCo = n => { recentAdd(n); go(coTok(n)); };

let lastPlace = 'home', shownTok = '';
function show(tok, y) {
  const v = readToken(tok) || {tab:'home', cmp:[]}, t = v.tab;
  closeDock(); hideC(); acClose(); if (wrap.classList.contains('full')) setFull(false);
  if (state.playing && t !== 'net') stopPlay();
  if (state.story && t !== 'net') { clearTimeout(storyTimer); state.story = null; renderCaption(); }
  if (t === 'co' && CO.n !== v.co) { CO.n = v.co; CO.allHeld = CO.allDeals = CO.allPeers = false; }
  if (t === 'countries') CT2.cc = v.cc || '';
  if (v.cmp.length) CMP.ids = v.cmp; if (v.root) EMP.root = v.root;
  state.year = v.year ? Math.max(YMIN, Math.min(YMAX, v.year)) : YMAX;   // an address without a year means today
  state.tab = t; shownTok = tok;
  const place = PLACE_OF[t] || ''; if (place) lastPlace = place;
  TABS.forEach(x => { $('#tab-' + x).hidden = x !== t; });
  const sub = place && PLACES[place].length > 1 && t !== 'explore' ? PLACES[place] : null, sn = $('#subnav');
  sn.hidden = !sub;
  if (sub) { sn.innerHTML = sub.map(k => `<button role="tab" data-tab="${k}" aria-selected="${k === t}">${TAB_LABEL[k]}</button>`).join('');
    const b = sn.querySelector('[aria-selected="true"]'); if (b) sn.scrollLeft = Math.max(0, b.offsetLeft - (sn.clientWidth - b.offsetWidth) / 2); }
  $('#yearbar').hidden = !YEAR_TABS.has(t);
  { const h = VHEAD[t], el = $('#vhead'); el.hidden = !h || (t === 'net' && isPhone()); el.classList.toggle('top', !sub); if (h) el.innerHTML = `<h1 class="vt">${h[0]}</h1>${h[1] ? `<p class="vlead">${h[1]}</p>` : ''}`; }
  document.body.classList.toggle('deep', t === 'co' || t === 'method' || (t === 'countries' && !!CT2.cc) || (place === 'explore' && t !== 'explore'));
  $('#page').classList.toggle('bleed', BLEED.has(t));
  $$('#nav [data-place],#bnav [data-place]').forEach(b => b.setAttribute('aria-current', String(b.dataset.place === (place || (t === 'co' ? lastPlace : '')))));
  document.title = (t === 'home' ? '' : (t === 'co' ? nmShort(CO.n) : t === 'countries' && CT2.cc ? COUNTRY[CT2.cc].name : TAB_LABEL[t]) + ' · ') + 'Global Ownership Atlas';
  if (t === 'net') { netStart(); if (v.sel && v.sel !== state.selected) select(v.sel, {center:true}); }
  renderTab(t, true); syncYear();
  scrollTo(0, y || 0);
}
function renderTab(t, first) {
  if (!first && ONCE.has(t)) return;
  if (t === 'home') renderHome();
  else if (t === 'co') renderCo();
  else if (t === 'rank') renderRank();
  else if (t === 'countries') renderCountries();
  else if (t === 'brands') renderBrands();
  else if (t === 'explore') renderExplore();
  else if (t === 'net') { if (!first || NET.on) refresh({quiet:true}); }
  else if (t === 'stories') { if (!rendered.stories) renderStories(); }
  else if (t === 'news') renderNews();
  else if (t === 'paths') { if (!rendered.paths) renderPaths(); }
  else if (t === 'empires') renderEmpires();
  else if (t === 'power') renderPower();
  else if (t === 'compare') renderCompare();
  else if (t === 'deals') renderDeals();
  else if (t === 'fin') renderFin();
  else if (t === 'markets') renderMarkets();
  else if (t === 'map') renderMap();
  else if (t === 'directory') renderDirectory();
  else if (t === 'fallen') { if (!rendered.fallen) renderFallen(); }
  else if (t === 'method') { if (!rendered.method) renderMethod(); }
}
// The views with a year share the network's year and filters.
function syncYear() {
  $('#yb').textContent = state.year; $('#yearR').value = state.year;
  const f = state.filters, on = filterActive(), el = $('#ybF'); el.hidden = !on;
  if (on) el.innerHTML = `Only ${esc([f.ind ? IND[f.ind].toLowerCase() : '', f.region ? REGION[f.region] : '', f.cc ? COUNTRY[f.cc].name : '', f.own.size < 3 ? [...f.own].map(o => CLASS_LABEL[o].toLowerCase()).join(' and ') : ''].filter(Boolean).join(', '))}, as filtered in the network. <button data-act="yf-clear">Show everything</button>`;
}
$('#yearR').addEventListener('input', e => { const v = +e.target.value; stopPlay(); setYear(v); syncYear(); });
$('#yearbar').addEventListener('click', e => { const b = e.target.closest('[data-yr]'); if (b) { stopPlay(); setYear(state.year + +b.dataset.yr); syncYear(); } else if (e.target.closest('[data-act="yf-clear"]')) { state.filters = {ind:'', region:'', cc:'', own:new Set(['private', 'state', 'gov'])}; $$('#ownChips [data-own]').forEach(x => x.setAttribute('aria-pressed', true)); fillSelects(); refresh(); syncYear(); } });
$('#subnav').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) openTab(b.dataset.tab); });
$('#subnav').addEventListener('keydown', e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const a = $$('#subnav [data-tab]'), i = a.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); a[(i + (e.key === 'ArrowRight' ? 1 : a.length - 1)) % a.length].focus(); });
$('#tBack').addEventListener('click', goBack);
// One set of links for every view: a company, a brand, a kind of owner, a story, another view.
document.addEventListener('click', e => {
  const t = e.target.closest('[data-co],[data-brand],[data-hands],[data-to],[data-place],[data-story],[data-act="search"],[data-msym]'); if (!t || t.closest('#side')) return; const d = t.dataset;
  if (d.co) { const n = byId.get(d.co); if (n) { closeDock(); openCo(n); } }
  else if (d.brand) { const b = BRANDS.find(x => x.b === d.brand); if (b && b.n) openCo(b.n); else { BR.q = d.brand; openTab('brands'); } }
  else if (d.hands) { Object.assign(MK, {who:d.hands, cc:d.hcc || '', sec:'', q:'', min:0, all:false}); openTab('markets'); }
  else if (d.to) go(d.to);
  else if (d.place) { closeDock(); const k = {home:'home', owners:'owners', companies:'companies', explore:'explore', news:'news'}[d.place]; if (viewToken() === k) scrollTo({top:0, behavior:smooth()}); else { if (k === 'owners') CT2.cc = ''; go(k); } }
  else if (d.story) startStory(+d.story);
  else if (d.act === 'search') openCmd();
  else if (d.msym && MK.data && state.tab === 'home') mkOpen(d.msym);
});

// ---------- the network starts when it is first opened ----------
const NET = {on:false};
function netStart() {
  if (NET.on) return; NET.on = true;
  if (!window.d3) { wrap.insertAdjacentHTML('beforeend', '<div class="nolib">The drawing library did not load, so the live network is unavailable. Everything else works.</div>'); return; }
  computeSizes(); if (state.layout === 'group') computeGroupKeys(); computeVisible(); computeCenters(); resize();
  zoom = d3.zoom().scaleExtent([0.15, 9]).filter(zoomFilter).on('zoom', zoomed);
  d3.select(canvas).call(zoom).on('dblclick.zoom', null);
  // warm-up before the first frame: fewer steps for a larger network (the layout keeps settling on screen)
  const warm = Math.max(110, Math.min(260, Math.round(260 * 1200 / Math.max(1, vis.arr.length))));
  initSim(); syncSim(1); sim.stop(); for (let i = 0; i < warm; i++) sim.tick(); sim.alpha(warm < 260 ? .12 : .05).restart();
  fitTo(vis.arr, 24, 0);
  new ResizeObserver(() => { if (wrap.clientWidth) resize(); }).observe(wrap);
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { onScreen = es[0].isIntersecting; }).observe(wrap);
  requestAnimationFrame(loop);
}
function showNet() { if (state.tab !== 'net') openTab('net'); else $('#instrument').scrollIntoView({behavior:smooth(), block:'start'}); }
function goTo(k) {
  if (k === 'net') showNet(); else if (k === 'search') openCmd(); else if (k === 'more') openDock('menu'); else if (TAB_LABEL[k]) openTab(k);
}

// ---------- recently opened, on this device ----------
const RECENT = {ids:(() => { try { const a = JSON.parse(localStorage.getItem('atlas-recent') || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch (e) { return []; } })()};
function recentAdd(n) { RECENT.ids = [n.id].concat(RECENT.ids.filter(x => x !== n.id)).slice(0, 12); try { localStorage.setItem('atlas-recent', JSON.stringify(RECENT.ids)); } catch (e) { /* ignore */ } }

// ---------- search: companies, owners, brands, countries, and everything the page can do ----------
const cItem = n => ({g:'Companies and owners', t:n.name, ent:n, run:() => openCo(n)});
const bItem = x => ({g:'Brands', t:x.b, br:x, run:() => { if (x.n) openCo(x.n); else { BR.q = x.b; openTab('brands'); } }});
const pItem = (g, t, tok, ico) => ({g, t, ico:ico || '→', run:() => go(tok)});
function cmdCommands() {
  const c = TABS.filter(t => t !== 'co').map(t => ({g:'Go to', t:TAB_LABEL[t], kw:TAB_LABEL[t] + ' ' + t, ico:'→', run:() => openTab(t)}));
  c.push({g:'Go to', t:'Side tab: today, settings and updates', kw:'side tab drawer today status update version menu settings theme', ico:'→', run:() => openDock('menu')});
  c.push({g:'Network', t:'Network full screen', kw:'full screen fullscreen expand network', ico:'⛶', run:() => { showNet(); setTimeout(() => setFull(true), 60); }});
  c.push({g:'Network', t:state.playing ? 'Pause the timeline' : 'Play the timeline from 1985', kw:'play pause animate timeline', ico:'▶', run:() => { showNet(); state.playing ? stopPlay() : startPlay(); }});
  [['ind', 'industries'], ['region', 'regions'], ['free', 'connections'], ['group', 'groups']].forEach(([v, l]) => c.push({g:'Network', t:'Arrange the network by ' + l, kw:'layout arrange cluster ' + l, ico:'◎', run:() => { showNet(); setLayout(v); }}));
  c.push({g:'Network', t:(state.failed ? 'Hide' : 'Show') + ' failed deals', kw:'failed blocked deals toggle', ico:'×', run:() => { showNet(); $('#tFailed').click(); }});
  c.push({g:'Network', t:(state.ghosts ? 'Hide' : 'Show') + ' absorbed and defunct companies', kw:'ghost defunct merged toggle', ico:'○', run:() => { showNet(); $('#tGhost').click(); }});
  c.push({g:'Network', t:'Reset the network’s filters and view', kw:'reset clear', ico:'↺', run:() => { showNet(); $('#resetAll').click(); }});
  c.push({g:'Share', t:'Copy a link to this view', kw:'share link url copy bookmark', ico:'⧉', run:copyLink});
  c.push({g:'Share', t:'Save the network as an image', kw:'png image export screenshot download', ico:'⇩', run:() => { showNet(); setTimeout(saveNetworkPng, 300); }});
  c.push({g:'Share', t:'Download every name (CSV)', kw:'csv data download export entities links', ico:'⇩', run:() => dlDataset('nodes')});
  THEMES.forEach(t => c.push({g:'Colours', t:'Colours: ' + t.name, kw:'theme colour color dark light night day ' + t.name + ' ' + t.note, ico:'◐', run:() => setTheme(t.id, true)}));
  D.stories.forEach((s, i) => c.push({g:'Stories', t:s.title, kw:'story tour ' + s.title + ' ' + s.blurb, ico:'❯', run:() => startStory(i)}));
  Object.keys(IND).forEach(k => c.push({g:'Network', t:'Show only ' + IND[k].toLowerCase(), kw:'industry filter network ' + IND[k], ico:'#', run:() => { state.filters.ind = k; fillSelects(); showNet(); refresh({fit:true}); }}));
  return c;
}
function cmdSearch(qRaw) {
  const q = fold(qRaw.trim()), qw = q.split(/\s+/).filter(Boolean), out = [];
  if (!q) {
    const rec = RECENT.ids.map(i => byId.get(i)).filter(Boolean).slice(0, 5); rec.forEach(n => out.push(Object.assign(cItem(n), {g:'Opened lately'})));
    askList().forEach(x => out.push(Object.assign(x.brand ? bItem(BRANDS.find(b => b.b === x.brand)) : cItem(byId.get(x.co)), {g:'Try'})));
    [['rank', 'owners'], ['countries', 'countries'], ['markets', 'companies'], ['brands', 'brands'], ['net', 'network'], ['stories', 'stories']].forEach(([t, k]) => out.push(pItem('Go to', TAB_LABEL[t], k)));
    return out;
  }
  if (/^\d{4}$/.test(q) && +q >= YMIN && +q <= YMAX) out.push({g:'Year', t:`The network in ${q}`, ico:'→', run:() => { stopPlay(); showNet(); setYear(+q); }});
  const size = n => (ROW.has(n) ? 22 * Math.log10(1 + ROW.get(n).m) + 20 : n.tier * 11) + (whoOf(n).self && below(n).length ? 30 : 0) + n.name.length * .7;
  let ents = SEARCH.map(e => ({e, s:scoreName(e, q, qw)})).filter(x => x.s >= 0).sort((a, b) => (b.s + size(b.e.n)) - (a.s + size(a.e.n))).slice(0, 8);
  const words = k => k.split(/[^a-z0-9]+/), brs = BRANDS.map(x => ({x, s:x.k === q ? 1100 : x.k.startsWith(q) ? 700 - x.k.length : qw.every(t => words(x.k).some(w => w.startsWith(t))) ? 480 - x.k.length : -1})).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 6);
  if (!ents.length && !brs.length && q.length >= 4) ents = SEARCH.map(e => ({e, s:looseScore(e, q)})).filter(x => x.s >= 0).sort((a, b) => b.s - a.s || b.e.n.tier - a.e.n.tier).slice(0, 6);
  const cts = q.length > 1 ? Object.values(COUNTRY).filter(c => fold(c.name).startsWith(q) || fold(c.name).split(/[^a-z]+/).some(w => w.startsWith(q) && q.length > 2)).slice(0, 3) : [];
  const put = {e:() => ents.forEach(x => out.push(cItem(x.e.n))), b:() => brs.forEach(x => out.push(bItem(x.x))), c:() => cts.forEach(c => out.push(pItem('Countries', c.name, 'country-' + c.cc, c.cc)))};
  const best = (a, i) => a.length ? i : -1, sE = ents.length ? ents[0].s : -1, sB = best(brs, brs.length ? brs[0].s : -1), sC = cts.length && q.length > 2 && fold(cts[0].name).startsWith(q) ? 1200 : -1;
  if (sC > 0) put.c(); if (sB > sE) { put.b(); put.e(); } else { put.e(); put.b(); } if (sC <= 0) put.c();
  cmdCommands().map(c => ({c, s:(() => { const k = fold(c.t + ' ' + c.kw); return qw.every(t => k.includes(t)) ? (fold(c.t).startsWith(q) ? 2 : 1) : 0; })()})).filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 8).forEach(x => out.push(x.c));
  return out;
}
function cmdRender() {
  const list = $('#cmdList'), items = CMDK.items;
  if (!items.length) { list.innerHTML = '<div class="none">Nothing matches. Try a company, a brand, a family or a country.</div>'; $('#cmdQ').removeAttribute('aria-activedescendant'); return; }
  let h = '', g = '';
  items.forEach((it, i) => { if (it.g !== g) { g = it.g; h += `<div class="grp" role="presentation">${esc(g)}</div>`; }
    const n = it.ent, r = n && ROW.get(n), pic = n ? avHTML(n) : it.br ? `<span class="ico">${sq(brandHands(it.br))}</span>` : `<span class="ico">${esc(it.ico || '→')}</span>`;
    h += `<div role="option" id="cmd-o${i}" data-i="${i}" aria-selected="${i === CMDK.sel}">${pic}<span class="t">${n || it.br ? '<b>' + esc(it.t) + '</b>' : esc(it.t)}${n ? `<small>${whoOf(n).self ? `<span>${esc(ownerWord(n))}, ${esc(COUNTRY[n.cc].name)}</span>` : whoLine(n)}</small>` : it.br ? `<small><span>belongs to ${brandWho(it.br)}</span></small>` : ''}</span>${r ? `<span class="meta">${fmtV(r.m)}</span>` : ''}</div>`; });
  list.innerHTML = h; $('#cmdQ').setAttribute('aria-activedescendant', 'cmd-o' + CMDK.sel);
  const cur = $('#cmd-o' + CMDK.sel); if (cur && CMDK.sel) cur.scrollIntoView({block:'nearest'});
}
$('#cmdBtn2').addEventListener('click', openCmd);

// ---------- the foot of the page ----------
function renderFoot() {
  $('#foot').innerHTML = `<p>Compiled from company filings, exchanges, regulators, Wikidata and news. Stakes are rounded and can be out of date; check a filing before you rely on one. Market values: ${esc(mkWhen())}.</p>
  <div class="flinks"><button data-to="about">Method and sources</button><button data-act="foot-data">Download the data</button><button data-act="foot-theme">Colours</button><button data-act="foot-new">Version ${UI_VERSION}</button><a href="https://github.com/ninjapotato069/ownership-atlas" target="_blank" rel="noopener">Public repository</a></div>`;
}
$('#foot').addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (!a) return; const k = a.dataset.act;
  if (k === 'foot-data') dlDataset('nodes'); else if (k === 'foot-theme') { openDock('menu'); const t = $('#dockThemes'); if (t) t.scrollIntoView({block:'start'}); } else if (k === 'foot-new') { openDock('menu'); const d = $('#dockNew'); if (d) { d.open = true; d.scrollIntoView({block:'start'}); } } });

// ---------- init ----------
function init() {
  { const t = savedTheme(); if (t === 'auto' && sysTheme) document.documentElement.setAttribute('data-theme', sysTheme); }
  readTheme(); tellApp();
  MK.data = parseMarkets(D.markets); applyMarketValues(); forgetAnswers();
  if (APP) { MK.info = mkReadInfo(); MK.bootBuilt = (MK.info && MK.info.dataBuiltAt) || ''; setTimeout(() => appUpdateNote(MK.info), 2200); setTimeout(quietSync, 6000); setInterval(quietSync, 5 * 60e3); }
  fillSelects(); renderFoot(); placeSide();
  let rzT = 0, lastW = innerWidth; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (innerWidth !== lastW && ['deals', 'fin', 'markets', 'home', 'paths'].includes(state.tab)) renderTab(state.tab, true); lastW = innerWidth; }, 200); });
  const h = decodeURIComponent((location.hash || '').slice(1)), start = readToken(h) ? h : 'home';
  NAV.stack = [{tok:start, y:0}]; NAV.i = 0; try { history.replaceState({i:0}, '', '#' + start); } catch (e) { NAV.own = true; }
  if ('scrollRestoration' in history) { try { history.scrollRestoration = 'manual'; } catch (e) { /* ignore */ } }
  state.tab = ''; show(start, 0); afterUpdate();
  { const t = viewToken(); NAV.stack[0].tok = t; try { history.replaceState({i:0}, '', '#' + t); } catch (e) { /* ignore */ } }   // older addresses become today's
  addEventListener('hashchange', () => { const x = decodeURIComponent((location.hash || '').slice(1)); if (x && x !== viewToken() && x !== (NAV.stack[NAV.i] || {}).tok && readToken(x)) { NAV.stack.length = NAV.i + 1; NAV.stack.push({tok:x, y:0}); NAV.i++; try { history.replaceState({i:NAV.i}, '', '#' + x); } catch (e) { /* ignore */ } show(x, 0); } });
}
init();
