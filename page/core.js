function startAtlas(D) {
'use strict';
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const YMIN = 1900, YMAX = 2026;

// ---------- vocabularies ----------
const IND = {gov:'Governments, central banks & state funds',org:'International bodies & foundations',inv:'Investment firms',grp:'Conglomerates & families',bank:'Banking',ins:'Insurance',fin:'Fintech, payments & markets',crypto:'Crypto & digital assets',tech:'Technology & internet',semi:'Semiconductors',ai:'AI labs',tel:'Telecom',med:'Media & entertainment',game:'Gaming',sport:'Sports',edu:'Education',oil:'Oil & gas',pwr:'Power & utilities',auto:'Automotive',aero:'Aerospace, defence & space',air:'Airlines & airports',met:'Metals & mining',chem:'Chemicals & fertilisers',ind:'Industrials & machinery',build:'Construction, engineering & cement',infra:'Shipping, rail & logistics',prop:'Real estate',pharma:'Pharma & medtech',health:'Hospitals & health services',food:'Food, drink & agribusiness',cons:'Consumer goods & fashion',ret:'Retail & e-commerce',travel:'Hotels, travel & leisure',prof:'Professional services'};
const IND_SHORT = {gov:'GOVERNMENTS & STATE FUNDS',org:'INTERNATIONAL BODIES',inv:'INVESTMENT FIRMS',grp:'CONGLOMERATES & FAMILIES',bank:'BANKING',ins:'INSURANCE',fin:'FINTECH & MARKETS',crypto:'CRYPTO',tech:'TECH & INTERNET',semi:'SEMICONDUCTORS',ai:'AI LABS',tel:'TELECOM',med:'MEDIA',game:'GAMING',sport:'SPORTS',edu:'EDUCATION',oil:'OIL & GAS',pwr:'POWER',auto:'AUTOMOTIVE',aero:'AEROSPACE & DEFENCE',air:'AIRLINES & AIRPORTS',met:'METALS & MINING',chem:'CHEMICALS',ind:'INDUSTRIALS',build:'CONSTRUCTION',infra:'SHIPPING & LOGISTICS',prop:'REAL ESTATE',pharma:'PHARMA',health:'HEALTH SERVICES',food:'FOOD & AGRI',cons:'CONSUMER & FASHION',ret:'RETAIL & E-COMMERCE',travel:'HOTELS & TRAVEL',prof:'PROFESSIONAL SERVICES'};
const IND_ORDER = ['bank','gov','org','inv','grp','fin','crypto','ins','tech','ai','semi','tel','med','game','sport','edu','ret','cons','food','travel','pharma','health','prof','auto','aero','air','ind','chem','build','met','oil','pwr','infra','prop'];
const REGION = {IN:'India & South Asia',EA:'China & East Asia',SE:'Southeast Asia & Oceania',ME:'Middle East & Africa',EU:'Europe',NA:'North America',LA:'Latin America & Caribbean'};
const REGION_ORDER = ['IN','EU','NA','EA','ME','SE','LA'];
const TYPE_LABEL = {pvt:'Private sector · listed',pvu:'Private sector · unlisted',st:'Startup (VC-backed)',fam:'Family, foundation or co-op',fund:'Investment firm',psu:'Public sector (state-owned)',gov:'Government or sovereign fund'};
const CLASS_OF = {pvt:'private',pvu:'private',st:'private',fam:'private',fund:'private',psu:'state',gov:'gov'};
const CLASS_LABEL = {private:'Private sector',state:'Public sector',gov:'Government & sovereign'};
const KIND = {
  acq:{label:'Acquisition',act:'acquired',pas:'acquired by'},
  mrg:{label:'Merger',act:'absorbed',pas:'merged into'},
  stk:{label:'Stake',act:'took a stake in',pas:'stake held by'},
  inv:{label:'Funding',act:'invested in',pas:'funded by'},
  gov:{label:'State takeover / bailout',act:'nationalised or rescued',pas:'nationalised or rescued by'},
  jv:{label:'Joint venture',act:'joint venture in',pas:'joint venture with'},
  fnd:{label:'Founder / parent',act:'founder or parent of',pas:'founded or owned by'},
  asset:{label:'Bought a business',act:'bought a business from',pas:'sold a business to'}
};
const FATE = {
  'Bankruptcy':{c:'var(--critical)',i:'x'}, 'Fraud collapse':{c:'var(--critical)',i:'!'}, 'Shut down':{c:'var(--serious)',i:'x'},
  'Fire sale':{c:'var(--serious)',i:'down'}, 'Bailout':{c:'var(--warning)',i:'life'}, 'Nationalised':{c:'var(--warning)',i:'life'},
  'Broken up':{c:'var(--neutral)',i:'split'}, 'Failed merger':{c:'var(--neutral)',i:'split'}, 'Taken private':{c:'var(--neutral)',i:'down'}
};

// ---------- formatting ----------
const fmtB = v => { if (v == null || isNaN(v)) return ''; if (v < 1) { const m = v * 1000; return '$' + (m < 10 ? +m.toFixed(1) : Math.round(m)) + 'M'; } if (v >= 1000) return '$' + (v / 1000).toFixed(v >= 10000 ? 1 : 2) + 'T'; return '$' + (v >= 100 ? Math.round(v) : +v.toFixed(1)) + 'B'; };
const fmtN = n => Number(n).toLocaleString('en-US');
const fmtP = p => p == null ? '' : (+p.toFixed(2)) + '%';
// ---------- financial figures (latest) ----------
const FIN = D.fin || {};
const FX_NOW = 95; // ₹ per US$ around 20 Oct 2026, for rough rupee equivalents of dollar figures
const fmtBs = v => v == null || isNaN(v) ? '' : v < 0 ? '−' + fmtB(-v) : fmtB(v);
const fmtCount = x => x == null ? '' : x >= 1e9 ? +(x / 1e9).toFixed(x >= 1e10 ? 0 : 1) + 'B' : x >= 1e6 ? +(x / 1e6).toFixed(x >= 1e8 ? 0 : 1) + 'M' : x >= 1e3 ? Math.round(x / 1e3) + 'K' : String(Math.round(x));
const fmtCr = cr => { const a = Math.abs(cr), s = cr < 0 ? '−' : ''; return a >= 1e5 ? s + '₹' + (+(a / 1e5).toFixed(2)) + ' lakh crore' : s + '₹' + Math.round(a).toLocaleString('en-IN') + ' crore'; };
const usdToCr = b => b * 100 * FX_NOW;
const fmtPct = x => x == null || !isFinite(x) ? '' : (x < 0 ? '−' : '') + Math.abs(x * 100).toFixed(Math.abs(x) < .1 ? 1 : 0) + '%';
const profitOf = f => !f ? null : f.p != null ? f.p : f.n != null ? f.n : null;
const worthOf = f => !f ? null : f.m != null ? f.m : f.v != null ? f.v : f.nw != null ? f.nw : null;
const FIELD_LABEL = {r:'revenue', p:'pre-tax profit', n:'net profit', m:'market value', v:'valuation', e:'employees', a:'assets', aum:'assets managed', nw:'net worth', gdp:'GDP', pop:'population'};

// ---------- data model ----------
const COUNTRY = {};
for (const [cc, c] of Object.entries(D.countries)) COUNTRY[cc] = {cc, name:c[0], region:c[1]};
const nodes = D.nodes.map(a => { const [id,name,cc,ind,type,f,e,tier,desc,triv] = a; return {id,name,cc,ind,types:Array.isArray(type)?type:[[f,type]],f,e,tier,desc,triv,out:[],inn:[]}; });
const byId = new Map(nodes.map(n => [n.id, n]));
const byName = new Map(nodes.map(n => [n.name.toLowerCase(), n]));
// optional 11th field: 1 = start year unknown (Wikidata owners): shown in the current year only, not a deal
const links = D.links.map((a, i) => { const [s,t,y,e,p,k,v,note,flag,vt,u] = a; const L = {i,s:byId.get(s),t:byId.get(t),y,e,p,k,v,note,flag,vt,u:u ? 1 : 0}; L.s.out.push(L); L.t.inn.push(L); return L; });
nodes.forEach(n => { n.deg = n.out.length + n.inn.length; });
// Entities added automatically (listed companies from the daily market list, owners from Wikidata).
const EXT = D.ext || {};
nodes.forEach(n => { n.auto = !!EXT[n.id]; n.fu = !!(EXT[n.id] && EXT[n.id].fu); });
const foundedTxt = n => n.fu ? 'Founding year not recorded' : 'Founded ' + n.f;
function typeAt(n, Y) { let t = n.types[0][1]; for (const [y, ty] of n.types) if (y <= Y) t = ty; return t; }
const classAt = (n, Y) => CLASS_OF[typeAt(n, Y)];
const alive = (n, Y) => n.f <= Y && (!n.e || Y <= n.e);
const ghostAt = (n, Y) => !!n.e && Y > n.e;
const activeAt = (l, Y) => l.y <= Y && (!l.e || Y < l.e);
const isDeal = l => l.k !== 'fnd' && !l.u;
const yTxt = l => l.u ? 'year unknown' : l.y;
const HOLD = new Set(['acq','stk','inv','gov','jv','fnd']);
const CSSV = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
// Canvas colours: filled from the instrument tokens by readTheme(); HTML uses var(--i-*) directly so it follows theme switches.
const iCol = {private:'#5d5d68', state:'#b3241d', gov:'#dd7b6f'};
const hCol = {state:'#b3241d', fam:'#2b50ee', corp:'#0ba38a', fund:'#a87c08', wide:'#c9c9c4', unk:'#9a9a95', joint:'#2b50ee'};
const iVar = cls => `var(--i-${cls === 'state' ? 'state' : cls === 'gov' ? 'gov' : 'private'})`;
const kindVar = (n, Y) => { const k = kindOf(n, Y); return `var(--k-${k})`; };
const absorbedInto = n => { const m = n.inn.find(l => l.k === 'mrg'); return m ? m.s : null; };

// ---------- control engine ----------
// makeEngine (build/engine.js) resolves who controls whom in a year: blocks of affiliated owners, votes versus
// shares, ultimate controllers, groups, look-through stakes and network measures.
const isCompany = n => { const t = typeAt(n, YMAX); if (t === 'gov' || t === 'fund' || n.ind === 'org') return false; if (t === 'fam') { const f = FIN[n.id]; return !!(f && (f.r || f.m || f.v)); } return true; };
const isMultilateral = n => n.ind === 'org' && typeAt(n, YMAX) === 'gov';
const ENG = makeEngine({nodes, alive, activeAt, typeAt, FIN, isCompany});
const HOW = {majority:'Majority control', votes:'Controls the votes', control:'Control, stake not disclosed', largest:'Effective control', joint:'Joint control', wide:'No controlling owner', unknown:'Stakes not disclosed', none:'No recorded owner'};
const HOW_SHORT = {majority:'majority', votes:'controls votes', control:'control', largest:'effective control', joint:'joint', wide:'largest holder', unknown:'undisclosed', none:''};
const groupKind = (n, Y) => { const t = typeAt(n, Y); return t === 'gov' || t === 'psu' ? 'state' : t === 'fam' ? 'fam' : 'corp'; };
const pctTxt = x => x == null ? '' : (x >= 99.95 ? '100' : x >= 10 ? (+x.toFixed(1)).toString() : (+x.toFixed(2)).toString()) + '%';
const effTxt = f => f == null ? '' : pctTxt(f * 100);

// ---------- state ----------
const state = { year:YMAX, playing:false, speed:1, layout:'group', ghosts:false, failed:false, small:false, flow:!REDUCED,
  filters:{ind:'',region:'',cc:'',own:new Set(['private','state','gov'])}, selected:null, hover:null, ego:false,
  story:null, path:null, tab:'stories', sizeBy:'tier', finSort:{k:'r', dir:-1}, finAll:false, mapMetric:'hand', mapFlows:true, mapSel:'', mapView:'world', cityMetric:'n', mapCity:'', mapFoot:'', mapLinks:false, indiaShade:true, indiaSel:'', raceMetric:'value', graveFate:'All', graveSort:'new', dirSort:{k:'rev',dir:-1}, dirAll:false, dealSort:{k:'v',dir:-1} };

// ---------- toolbar ----------
function fillSelects() {
  const Y = state.year;
  const cnt = key => { const m = new Map(); nodes.forEach(n => { if (alive(n, Y)) { const k = key(n); m.set(k, (m.get(k) || 0) + 1); } }); return m; };
  const ci = cnt(n => n.ind), cr = cnt(n => COUNTRY[n.cc].region), cc = cnt(n => n.cc);
  $('#fInd').innerHTML = `<option value="">All industries</option>` + Object.keys(IND).sort((a, b) => IND[a].localeCompare(IND[b])).map(k => `<option value="${k}">${esc(IND[k])} (${ci.get(k) || 0})</option>`).join('');
  $('#fRegion').innerHTML = `<option value="">All regions</option>` + REGION_ORDER.map(k => `<option value="${k}">${esc(REGION[k])} (${cr.get(k) || 0})</option>`).join('');
  $('#fCc').innerHTML = `<option value="">All countries</option>` + Object.values(COUNTRY).sort((a, b) => a.name.localeCompare(b.name)).filter(c => !state.filters.region || c.region === state.filters.region).map(c => `<option value="${c.cc}">${esc(c.name)} (${cc.get(c.cc) || 0})</option>`).join('');
  $('#fInd').value = state.filters.ind; $('#fRegion').value = state.filters.region; $('#fCc').value = state.filters.cc;
}
$('#ownChips').innerHTML = ['private', 'state', 'gov'].map(c => `<button class="chip" data-own="${c}" aria-pressed="true">${CLASS_LABEL[c]}</button>`).join('');
$('#ownChips').addEventListener('click', e => { const b = e.target.closest('[data-own]'); if (!b) return; const o = b.dataset.own, s = state.filters.own;
  if (s.has(o) && s.size === 1) { ['private','state','gov'].forEach(x => s.add(x)); } else if (s.has(o)) s.delete(o); else s.add(o);
  $$('#ownChips [data-own]').forEach(x => x.setAttribute('aria-pressed', s.has(x.dataset.own))); refresh({fit:true}); });
$('#fInd').addEventListener('change', e => { state.filters.ind = e.target.value; refresh({fit:true}); });
$('#fRegion').addEventListener('change', e => { state.filters.region = e.target.value; state.filters.cc = ''; fillSelects(); refresh({fit:true}); });
$('#fCc').addEventListener('change', e => { state.filters.cc = e.target.value; refresh({fit:true}); });
// Phones: filters fold away behind one button so the network sits near the top of the screen.
function setToolbarOpen(open) { $('#toolbar').classList.toggle('open', open); $('#tbToggle').setAttribute('aria-expanded', open); }
$('#tbToggle').addEventListener('click', () => setToolbarOpen(!$('#toolbar').classList.contains('open')));
function renderFilterCount() { const f = state.filters, n = (f.ind ? 1 : 0) + (f.region ? 1 : 0) + (f.cc ? 1 : 0) + (f.own.size < 3 ? 1 : 0); $('#tbToggle').textContent = n ? `Filters · ${n}` : 'Filters'; }
const SIZE_TEXT = {tier:'Dots flow from owner to owned. Size = rough scale.', r:'Size = revenue, last 12 months. Faint dots have no figure.', p:'Size = size of profit or loss; a red ring marks a loss. Faint dots have no figure.', m:'Size = market value (or private valuation / net worth). Faint dots have no figure.', c:'Size = customers or users. Faint dots have no figure.'};
$('#fSize').addEventListener('change', e => { state.sizeBy = e.target.value; computeSizes(); $('#sizeLegend').textContent = SIZE_TEXT[state.sizeBy];
  if (sim) { sim.force('collide').radius(n => R(n) + 1.8); sim.alpha(.6).restart(); } setTimeout(() => fitTo(vis.arr.filter(n => vis.core.has(n)), 30, 600), 450); });
function setLayout(v) { state.layout = v; $$('#layoutSeg button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v)); if (v === 'group') computeGroupKeys(); applyLayout(); }
$('#layoutSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setLayout(b.dataset.v); });
function toggleBtn(id, key) { $(id).addEventListener('click', () => { state[key] = !state[key]; $(id).setAttribute('aria-pressed', state[key]); refresh(); }); }
toggleBtn('#tGhost', 'ghosts'); toggleBtn('#tFailed', 'failed'); toggleBtn('#tSmall', 'small');
$('#tFlow').setAttribute('aria-pressed', state.flow);
$('#tFlow').addEventListener('click', () => { state.flow = !state.flow; $('#tFlow').setAttribute('aria-pressed', state.flow); });
$('#search').addEventListener('change', e => { const v = e.target.value.trim().toLowerCase(), n = (AC.last && AC.last.k === v ? AC.last.n : null) || byName.get(v); if (n) { select(n, {center:true}); e.target.value = ''; } });
$('#search').addEventListener('keydown', e => { if (e.key === 'Enter') { const v = e.target.value.trim().toLowerCase(); const n = byName.get(v) || nodes.find(x => x.name.toLowerCase().includes(v)); if (n) { select(n, {center:true}); e.target.value = ''; } } });
$('#resetAll').addEventListener('click', () => { stopPlay(); exitStory(); state.path = null; state.filters = {ind:'',region:'',cc:'',own:new Set(['private','state','gov'])}; state.ego = false; state.selected = null; state.layout = 'group';
  state.sizeBy = 'tier'; $('#fSize').value = 'tier'; computeSizes(); $('#sizeLegend').textContent = SIZE_TEXT.tier; if (sim) sim.force('collide').radius(n => R(n) + 1.8);
  $$('#ownChips [data-own]').forEach(x => x.setAttribute('aria-pressed', true)); $$('#layoutSeg button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === 'group'));
  fillSelects(); setYear(YMAX, {silent:true}); applyLayout(); refresh(); });

// ---------- visibility ----------
let vis = {show:new Set(), core:new Set(), pairs:[], arr:[]};
function filterActive() { const f = state.filters; return !!(f.ind || f.region || f.cc || f.own.size < 3); }
function passes(n, Y) { const f = state.filters; if (f.ind && n.ind !== f.ind) return false; if (f.region && COUNTRY[n.cc].region !== f.region) return false; if (f.cc && n.cc !== f.cc) return false; if (!f.own.has(classAt(n, Y))) return false; return true; }
function storyFocus() { if (!state.story) return []; const st = D.stories[state.story.i]; return st.steps[state.story.step].focus.map(id => byId.get(id)).filter(Boolean); }
// The network opens with what was mapped by hand, listed companies worth $40 billion or more and whoever controls them.
const BIG = new Map();
function bigEnough(n) { if (BIG.has(n)) return BIG.get(n); const r = ROW.get(n), ok = r ? r.m >= 40 : below(n).some(x => (ROW.get(x) || {m:0}).m >= 40 || !x.auto); BIG.set(n, ok); return ok; }
function computeVisible() {
  const Y = state.year, fa = filterActive();
  // Added companies with no recorded owners or holdings stay out of the network (they are in the directory,
  // search and Markets) unless opened.
  const cand = new Set(); nodes.forEach(n => { if ((alive(n, Y) || (state.ghosts && ghostAt(n, Y))) && (!n.auto || n.deg || n === state.selected) && (state.small || !n.auto || n === state.selected || bigEnough(n))) cand.add(n); });
  const act = links.filter(l => activeAt(l, Y) && cand.has(l.s) && cand.has(l.t) && (l.flag !== 'X' || state.failed));
  const sel = state.selected && cand.has(state.selected) ? state.selected : null;
  let core, shown;
  if (state.ego && sel) {
    core = new Set([sel]); shown = act.filter(l => l.s === sel || l.t === sel); shown.forEach(l => { core.add(l.s); core.add(l.t); });
  } else {
    core = fa ? new Set([...cand].filter(n => passes(n, Y))) : new Set(cand);
    if (sel) core.add(sel);
    storyFocus().forEach(n => { if (cand.has(n)) core.add(n); });
    shown = fa ? act.filter(l => core.has(l.s) || core.has(l.t)) : act;
  }
  const show = new Set(core); shown.forEach(l => { show.add(l.s); show.add(l.t); });
  if (state.path) state.path.nodes.forEach(n => { if (n.f <= Y) { show.add(n); core.add(n); } });
  const pm = new Map();
  for (const l of shown) { const key = l.s.id + '>' + l.t.id; let p = pm.get(key); if (!p) { p = {key, s:l.s, t:l.t, links:[], phase:(hashStr(key) % 1000) / 1000}; pm.set(key, p); } p.links.push(l); }
  for (const p of pm.values()) { p.links.sort((a, b) => a.y - b.y); p.top = p.links[p.links.length - 1]; const st = p.links.filter(l => l.p != null).map(l => l.p); p.stake = st.length ? Math.max(...st) : null; p.k = p.top.k; p.flag = p.top.flag; p.fresh = p.links.some(l => l.y === Y && !l.u); }
  vis = {show, core, pairs:[...pm.values()], arr:[...show]};
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h); }

// ---------- canvas & simulation ----------
const canvas = $('#net'), wrap = $('#cwrap');
let ctx = canvas.getContext('2d'), dpr = 1, cw = 800, ch = 600, tf = {x:400, y:300, k:0.6};
let sim = null, zoom = null, onScreen = true, hl = null, pulses = new Map();
const RAD = [0, 2.6, 3.7, 5.3, 7.6, 10.8];
// Dot radius: the 1–5 scale tier by default, or a square-root scale of a financial figure.
function sizeVal(n) { const f = FIN[n.id]; if (!f || f.w) return 0; const k = state.sizeBy;
  if (k === 'r') return f.r || 0; if (k === 'p') { const p = profitOf(f); return p ? Math.abs(p) : 0; }
  if (k === 'm') return worthOf(f) || 0; if (k === 'c') return f.c ? f.c[0] : 0; return 0; }
function computeSizes() {
  if (state.sizeBy === 'tier') { nodes.forEach(n => { n.rad = RAD[n.tier]; n.noData = false; }); return; }
  const mx = d3.max(nodes, sizeVal) || 1, sc = d3.scaleSqrt().domain([0, mx]).range([0, 19]);
  nodes.forEach(n => { const v = sizeVal(n); n.noData = !(v > 0); n.rad = v > 0 ? Math.max(2.2, sc(v)) : 1.7; });
}
const R = n => n.rad;
const LDIST = {mrg:16, acq:26, fnd:28, gov:34, jv:36, stk:40, inv:46, asset:50};
let centers = new Map();
// Groups layout: the 24 largest control groups each get an island; everything else sits by region.
let GROUP_KEYS = [], GROUP_SET = new Set();
function computeGroupKeys() {
  const Y = state.year;
  GROUP_KEYS = ENG.roots(Y).filter(g => g.members.length >= 2).sort((a, b) => (b.members.length + Math.sqrt(b.rev + b.mv) / 4) - (a.members.length + Math.sqrt(a.rev + a.mv) / 4)).slice(0, 26).map(g => g.root.id);
  GROUP_SET = new Set(GROUP_KEYS);
}
function groupKey(n) {
  if (state.layout === 'region') return COUNTRY[n.cc].region;
  if (state.layout === 'group') { const r = ENG.ultimate(n, state.year); return GROUP_SET.has(r.id) ? r.id : 'o:' + COUNTRY[n.cc].region; }
  return n.ind;
}
const groupLabel = k => k.startsWith('o:') ? 'Others in ' + REGION[k.slice(2)] : (byId.get(k) ? nmShort(byId.get(k)) : k);
function computeCenters() {
  centers = new Map(); if (state.layout === 'free') return;
  const keys = state.layout === 'region' ? REGION_ORDER : state.layout === 'group' ? GROUP_KEYS.concat(REGION_ORDER.map(r => 'o:' + r)) : IND_ORDER;
  const cnt = new Map(); (vis.arr.length ? vis.arr : nodes).forEach(n => { const k = groupKey(n); cnt.set(k, (cnt.get(k) || 0) + 1); });
  const circles = keys.map(k => ({k, r:Math.sqrt(cnt.get(k) || 1) * (state.layout === 'region' ? 19 : state.layout === 'group' ? 15 : 16.5) + (state.layout === 'group' ? 62 : 26)}));
  d3.packSiblings(circles); const enc = d3.packEnclose(circles);
  circles.forEach(c => { c.x -= enc.x; c.y -= enc.y; centers.set(c.k, c); });
}
function placeNew(n) {
  let nb = null;
  for (const l of n.inn.concat(n.out)) { const o = l.s === n ? l.t : l.s; if (o.x != null && vis.show.has(o)) { nb = o; break; } }
  const c = centers.get(groupKey(n));
  if (nb && (!c || groupKey(nb) === groupKey(n))) { n.x = nb.x + (Math.random() - .5) * 24; n.y = nb.y + (Math.random() - .5) * 24; }
  else if (c) { const a = Math.random() * Math.PI * 2, r = Math.random() * c.r * .6; n.x = c.x + Math.cos(a) * r; n.y = c.y + Math.sin(a) * r; }
  else { n.x = (Math.random() - .5) * 300; n.y = (Math.random() - .5) * 300; }
}
function cx(n) { const c = centers.get(groupKey(n)); return c ? c.x : 0; }
function cy(n) { const c = centers.get(groupKey(n)); return c ? c.y : 0; }
function setForces() {
  const grouped = state.layout !== 'free';
  sim.force('link').distance(l => LDIST[l.k] || 34).strength(l => grouped ? (l.cross ? 0.0025 : 0.16) : 0.3);
  sim.force('charge').strength(n => grouped ? -9 - n.tier * 4 : -24 - n.tier * 9).distanceMax(grouped ? 70 : 360);
  sim.force('x').x(cx).strength(grouped ? 0.17 : 0.014);
  sim.force('y').y(cy).strength(grouped ? 0.17 : 0.014);
}
function initSim() {
  sim = d3.forceSimulation().alphaDecay(0.03).velocityDecay(0.38)
    .force('link', d3.forceLink())
    .force('charge', d3.forceManyBody())
    .force('collide', d3.forceCollide(n => R(n) + 1.8).iterations(1))
    .force('x', d3.forceX()).force('y', d3.forceY());
  setForces();
}
function syncSim(reheat) {
  if (!sim) return;
  vis.arr.forEach(n => { if (n.x == null) placeNew(n); });
  sim.nodes(vis.arr);
  sim.force('link').links(vis.pairs.map(p => ({source:p.s, target:p.t, k:p.k, cross:groupKey(p.s) !== groupKey(p.t)})));
  sim.alpha(Math.max(sim.alpha(), reheat == null ? 0.3 : reheat)).restart();
}
function applyLayout() {
  if (!sim) return;
  computeCenters();
  nodes.forEach(n => { const c = centers.get(groupKey(n)); if (c && n.x != null) { /* nudge toward new island */ n.x = n.x * .3 + c.x * .7 + (Math.random() - .5) * 20; n.y = n.y * .3 + c.y * .7 + (Math.random() - .5) * 20; } });
  setForces(); syncSim(1); for (let i = 0; i < 120; i++) sim.tick(); fitTo(vis.arr, 30, 700);
}
function resize() {
  const r = wrap.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2); cw = r.width; ch = r.height;
  canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
}
function fitTo(arr, pad, dur) {
  if (!zoom) return;
  const pts = arr.filter(n => n.x != null); if (!pts.length) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  pts.forEach(n => { const r = R(n); x0 = Math.min(x0, n.x - r); y0 = Math.min(y0, n.y - r); x1 = Math.max(x1, n.x + r); y1 = Math.max(y1, n.y + r); });
  const w = Math.max(x1 - x0, 40), h = Math.max(y1 - y0, 40); pad = pad == null ? 40 : pad;
  let k = Math.min((cw - pad * 2) / w, (ch - pad * 2) / h); k = Math.max(0.08, Math.min(k, pts.length < 6 ? 2.6 : 4));
  fitK = k; pinched = false;   // the resting scale: from here a finger scrolls the page again
  const t = d3.zoomIdentity.translate(cw / 2 - k * (x0 + x1) / 2, ch / 2 - k * (y0 + y1) / 2).scale(k);
  const sel = d3.select(canvas); if (REDUCED || !dur) sel.call(zoom.transform, t); else sel.transition().duration(dur).call(zoom.transform, t);
}
function computeHL() {
  const Y = state.year, f = state.hover || state.selected;
  if (f && vis.show.has(f)) { const ids = new Set([f]), lk = new Set(); vis.pairs.forEach(p => { if (p.s === f || p.t === f) { ids.add(p.s); ids.add(p.t); lk.add(p.key); } });
    if (f === state.selected && alive(f, Y)) { const ch = ENG.chain(f, Y); for (let i = 1; i < ch.length; i++) { ids.add(ch[i]); lk.add(ch[i].id + '>' + ch[i - 1].id); } }
    hl = {ids, lk}; return; }
  if (state.path) { hl = {ids:new Set(state.path.nodes), lk:new Set()}; return; }
  if (state.story) { const ids = new Set(storyFocus().filter(n => vis.show.has(n))); const lk = new Set(); vis.pairs.forEach(p => { if (ids.has(p.s) && ids.has(p.t)) lk.add(p.key); }); hl = {ids, lk}; return; }
  hl = null;
}

// ---------- drawing ----------
const C = {bg:'#fafaf9', ink:'#17171c', ink2:'#a9bab8', muted:'#7a8e90', accent:'#9fd8c9', crit:'#e66767', pend:'#e8c46a', halo:'rgba(11,19,21,.88)', grid:'rgba(159,216,201,.045)', mark:'rgba(231,239,237,.05)', blend:'lighter', body:'Archivo, Arial, sans-serif', display:'Archivo, Arial, sans-serif'};
function readTheme() {
  const cs = getComputedStyle(document.documentElement), v = (n, d) => cs.getPropertyValue(n).trim() || d;
  Object.assign(C, {bg:v('--i-bg', C.bg), ink:v('--i-ink', C.ink), ink2:v('--i-ink-2', C.ink2), muted:v('--i-muted', C.muted), accent:v('--i-accent', C.accent), crit:v('--i-critical', C.crit), pend:v('--i-pend', C.pend),
    halo:v('--i-halo', C.halo), grid:v('--i-grid', C.grid), mark:v('--i-mark', C.mark), blend:v('--i-blend', 'lighter') === 'source-over' ? 'source-over' : 'lighter', body:v('--font-body', C.body), display:v('--font-display', C.display)});
  iCol.private = v('--i-private', iCol.private); iCol.state = v('--i-state', iCol.state); iCol.gov = v('--i-gov', iCol.gov);
  Object.keys(hCol).forEach(k => { hCol[k] = v(k === 'unk' ? '--k-line' : k === 'joint' ? '--k-fam' : '--k-' + k, hCol[k]); });
  if (hCol.wide) hCol.wide = v('--i-line-3', hCol.wide);
  labelW.clear();
}
const labelW = new Map();
// whose hands an entity is in, once per year drawn
let HANDMEMO = {Y:0, m:new Map()};
function handKind(n, Y) { if (HANDMEMO.Y !== Y) HANDMEMO = {Y, m:new Map()}; let k = HANDMEMO.m.get(n); if (!k) { k = alive(n, Y) ? whoOf(n, Y).k : 'unk'; HANDMEMO.m.set(n, k); } return k; }
function glyph(n, x, y, r, col, ghost, k) {
  const t = typeAt(n, state.year); r = Math.max(r, 1.7 / k);       // never smaller than a visible speck
  ctx.beginPath();
  if (t === 'gov') { const s = r * .9; ctx.rect(x - s, y - s, s * 2, s * 2); }
  else if (t === 'fund' || t === 'fam') { const s = r * 1.15; ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath(); }
  else ctx.arc(x, y, r, 0, Math.PI * 2);
  if (ghost) { ctx.strokeStyle = col; ctx.lineWidth = (r * k > 3 ? 1.3 : .8) / k; ctx.stroke(); }
  else { ctx.fillStyle = col; ctx.fill(); if (r * k > 3.4) { ctx.strokeStyle = C.bg; ctx.lineWidth = 1.2 / k; ctx.stroke(); } }
}
function qpt(p, t) { const u = 1 - t; return [u * u * p.s.x + 2 * u * t * p.cx + t * t * p.t.x, u * u * p.s.y + 2 * u * t * p.cy + t * t * p.t.y]; }
function draw(now) {
  const Y = state.year, k = tf.k;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, cw, ch);
  // watermark year
  ctx.fillStyle = C.mark; ctx.font = `800 ${Math.round(Math.min(170, cw * .2))}px ${C.display}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.fillText(String(Y), 14, ch - 16);
  // graticule
  ctx.save(); ctx.translate(tf.x, tf.y); ctx.scale(k, k);
  const g = 120, gx0 = Math.floor((-tf.x / k) / g) * g, gy0 = Math.floor((-tf.y / k) / g) * g, gx1 = (cw - tf.x) / k, gy1 = (ch - tf.y) / k;
  ctx.strokeStyle = C.grid; ctx.lineWidth = 1 / k; ctx.beginPath();
  for (let x = gx0; x < gx1; x += g) { ctx.moveTo(x, gy0); ctx.lineTo(x, gy1); }
  for (let y = gy0; y < gy1; y += g) { ctx.moveTo(gx0, y); ctx.lineTo(gx1, y); }
  ctx.stroke();
  const lw = px => px / k * Math.max(.75, Math.min(k, 1.3));
  // links
  for (const p of vis.pairs) {
    const s = p.s, t = p.t; if (s.x == null || t.x == null) continue;
    const dx = t.x - s.x, dy = t.y - s.y, bend = .13;
    p.cx = (s.x + t.x) / 2 - dy * bend; p.cy = (s.y + t.y) / 2 + dx * bend;
    const inHL = hl ? hl.lk.has(p.key) : false;
    const ghost = ghostAt(s, Y) || ghostAt(t, Y);
    const context = !(vis.core.has(s) && vis.core.has(t));
    const col = hCol[handKind(s, Y)];
    let a, stroke;
    if (p.flag === 'X') { stroke = C.crit; a = hl ? (inHL ? .9 : .05) : .55; }
    else if (hl) { stroke = inHL ? col : C.ink2; a = inHL ? .9 : .035; }
    else { stroke = p.fresh ? col : C.ink2; a = p.fresh ? .55 : (ghost ? .07 : .15); if (context) a *= .7; }
    const w = p.k === 'mrg' ? .8 : .55 + (p.stake != null ? Math.min(p.stake, 100) / 100 * 2.3 : .45);
    ctx.globalAlpha = a; ctx.strokeStyle = stroke; ctx.lineWidth = lw(inHL ? w + .4 : w);
    ctx.setLineDash(p.flag === 'P' ? [5 / k, 4 / k] : p.flag === 'X' ? [2 / k, 3 / k] : []);
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.quadraticCurveTo(p.cx, p.cy, t.x, t.y); ctx.stroke();
    if (inHL) { // arrowhead near the target
      const [ax, ay] = qpt(p, .86), [bx, by] = qpt(p, .8); const ang = Math.atan2(ay - by, ax - bx), hs = 5 / k;
      ctx.setLineDash([]); ctx.fillStyle = stroke; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - hs * Math.cos(ang - .45), ay - hs * Math.sin(ang - .45)); ctx.lineTo(ax - hs * Math.cos(ang + .45), ay - hs * Math.sin(ang + .45)); ctx.closePath(); ctx.fill();
    }
  }
  ctx.setLineDash([]);
  // path overlay (may include links that are not active this year)
  if (state.path) {
    ctx.globalAlpha = .95; ctx.strokeStyle = C.accent; ctx.lineWidth = lw(2.6);
    for (const l of state.path.links) { const s = l.s, t = l.t; if (s.x == null || t.x == null || !vis.show.has(s) || !vis.show.has(t)) continue; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(t.x, t.y); ctx.stroke(); }
  }
  // particles: money moving from owner to owned
  if (state.flow) {
    ctx.globalCompositeOperation = C.blend;
    const tt = REDUCED ? 0 : now;
    for (const p of vis.pairs) {
      if (p.k === 'mrg' || p.flag === 'X' || p.s.x == null || p.cx == null) continue;
      if (ghostAt(p.s, Y) || ghostAt(p.t, Y)) continue;
      const inHL = hl ? hl.lk.has(p.key) : true; if (!inHL) continue;
      const nP = p.stake == null ? 1 : p.stake >= 50 ? 3 : p.stake >= 10 ? 2 : 1;
      const speed = p.fresh ? .00028 : .00016;
      const col = hCol[handKind(p.s, Y)];
      ctx.fillStyle = col; ctx.globalAlpha = hl ? .95 : .75;
      const rr = Math.max(1.1, Math.min(2.2, 1.5 * Math.sqrt(k))) / k;
      for (let i = 0; i < nP; i++) {
        const u = ((tt * speed + p.phase + i / nP) % 1 + 1) % 1; const [x, y] = qpt(p, u);
        ctx.beginPath(); ctx.arc(x, y, p.flag === 'P' ? rr * .8 : rr, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // nodes
  const lossRing = state.sizeBy === 'p';
  for (const n of vis.arr) {
    if (n.x == null) continue;
    const ghost = ghostAt(n, Y), hk = handKind(n, Y), col = hCol[hk];
    let a = ghost ? .5 : 1; if (!vis.core.has(n)) a *= .42; if (hl && !hl.ids.has(n)) a *= .13; if (n.noData) a *= .4;
    ctx.globalAlpha = a; glyph(n, n.x, n.y, R(n), col, ghost || hk === 'unk', k);
    if (lossRing && !n.noData && profitOf(FIN[n.id]) < 0) { ctx.strokeStyle = C.crit; ctx.lineWidth = 2 / k; ctx.beginPath(); ctx.arc(n.x, n.y, R(n) + 1.6 / k, 0, Math.PI * 2); ctx.stroke(); }
  }
  // pulses for this year's events
  if (!REDUCED && pulses.size) {
    const done = [];
    for (const [n, t0] of pulses) {
      const el = (now - t0) / 1600; if (el >= 1 || n.x == null || !vis.show.has(n)) { done.push(n); continue; }
      ctx.globalAlpha = (1 - el) * .9; ctx.strokeStyle = C.accent; ctx.lineWidth = 1.5 / k;
      ctx.beginPath(); ctx.arc(n.x, n.y, R(n) + 3 / k + el * 16 / k, 0, Math.PI * 2); ctx.stroke();
    }
    done.forEach(n => pulses.delete(n));
  }
  // selection & hover rings
  ctx.globalAlpha = 1;
  for (const [n, c] of [[state.selected, C.ink], [state.hover, C.accent]]) {
    if (!n || n.x == null || !vis.show.has(n)) continue;
    ctx.strokeStyle = c; ctx.lineWidth = 2 / k; ctx.beginPath(); ctx.arc(n.x, n.y, R(n) + 3.5 / k, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  // labels in screen space
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1;
  // labels: islands first, the larger ones before the smaller, none on top of another
  const cell = 60, gridH = new Map();
  const hit = (x, y, w, h) => { const c0 = Math.floor(x / cell), c1 = Math.floor((x + w) / cell), r0 = Math.floor(y / cell), r1 = Math.floor((y + h) / cell);
    for (let i = c0; i <= c1; i++) for (let j = r0; j <= r1; j++) { const a = gridH.get(i + ',' + j); if (a) for (const q of a) if (x < q[0] + q[2] && x + w > q[0] && y < q[1] + q[3] && y + h > q[1]) return true; } return false; };
  const add = (x, y, w, h) => { const c0 = Math.floor(x / cell), c1 = Math.floor((x + w) / cell), r0 = Math.floor(y / cell), r1 = Math.floor((y + h) / cell); for (let i = c0; i <= c1; i++) for (let j = r0; j <= r1; j++) { const key = i + ',' + j; (gridH.get(key) || gridH.set(key, []).get(key)).push([x, y, w, h]); } };
  if (state.layout !== 'free' && k < 2.4) {
    const bb = new Map();
    for (const n of vis.arr) { if (n.x == null || !vis.core.has(n)) continue; const g2 = groupKey(n); let b = bb.get(g2); if (!b) { b = {x0:Infinity, x1:-Infinity, y0:Infinity, y1:-Infinity, n:0}; bb.set(g2, b); } b.x0 = Math.min(b.x0, n.x); b.x1 = Math.max(b.x1, n.x); b.y0 = Math.min(b.y0, n.y - R(n)); b.y1 = Math.max(b.y1, n.y + R(n)); b.n++; }
    ctx.font = `650 12.5px ${C.body}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineWidth = 3.5; ctx.strokeStyle = C.halo; ctx.lineJoin = 'round';
    for (const [g2, b] of [...bb].sort((x, y) => y[1].n - x[1].n)) {
      if (b.n < (state.layout === 'group' ? 3 : 2)) continue; const sx = ((b.x0 + b.x1) / 2) * k + tf.x, top = b.y0 * k + tf.y - 7, bot = b.y1 * k + tf.y + 17;
      if (sx < -100 || sx > cw + 100 || bot < 0 || top > ch) continue;
      const other = state.layout === 'group' && g2.startsWith('o:'), txt = state.layout === 'region' ? REGION[g2] : state.layout === 'group' ? groupLabel(g2) : indShort(g2);
      const w = ctx.measureText(txt).width, x = Math.max(w / 2 + 4, Math.min(cw - w / 2 - 4, sx)), y = [top, bot].find(v => !hit(x - w / 2 - 3, v - 13, w + 6, 17)); if (y == null) continue;
      add(x - w / 2 - 3, y - 13, w + 6, 17);
      ctx.globalAlpha = hl ? .4 : 1; ctx.strokeText(txt, x, y); ctx.fillStyle = other ? C.muted : C.ink; ctx.fillText(txt, x, y); ctx.globalAlpha = 1;
    }
  }
  // node labels with simple collision avoidance
  ctx.font = `500 12.5px ${C.body}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const cand = [];
  for (const n of vis.arr) {
    if (n.x == null) continue;
    const inH = hl && hl.ids.has(n);
    const big = state.sizeBy === 'tier' ? n.tier : n.rad >= 11 ? 5 : n.rad >= 6.5 ? 4 : n.rad >= 3.6 ? 3 : 2;
    const show = inH || n === state.selected || (!hl && ((big >= 5 && k >= (state.layout === 'group' ? .62 : .32)) || (big >= 4 && k >= (state.layout === 'group' ? .95 : .62)) || (big >= 3 && k >= 1.25) || k >= 2.1));
    if (!show) continue;
    const sx = n.x * k + tf.x, sy = n.y * k + tf.y; if (sx < -50 || sx > cw + 10 || sy < -10 || sy > ch + 10) continue;
    cand.push({n, sx, sy, pr:(n === state.selected ? 1e6 : 0) + (inH ? 1e5 : 0) + (state.sizeBy === 'tier' ? n.tier * 1000 : n.rad * 400) + n.deg});
  }
  cand.sort((a, b) => b.pr - a.pr);
  let count = 0;
  for (const c of cand) {
    if (count > 220) break;
    let w = labelW.get(c.n.id); if (w == null) { w = ctx.measureText(c.n.name).width; labelW.set(c.n.id, w); }
    const r = R(c.n) * k, x = c.sx + r + 4, y = c.sy - 8;
    if (c.pr < 1e5 && hit(x, y, w, 16)) continue;
    add(x, y, w, 16); count++;
    const ghost = ghostAt(c.n, Y);
    ctx.lineWidth = 3; ctx.strokeStyle = C.halo; ctx.strokeText(c.n.name, x, c.sy);
    ctx.fillStyle = ghost ? C.muted : (c.pr >= 1e5 || !hl ? C.ink : C.ink2); ctx.fillText(c.n.name, x, c.sy);
  }
}
function loop(now) { requestAnimationFrame(loop); if (!onScreen || document.hidden) return; draw(now || 0); }

// ---------- interaction ----------
function nodeAt(mx, my) {
  const wx = (mx - tf.x) / tf.k, wy = (my - tf.y) / tf.k; let best = null, bd = Infinity;
  for (const n of vis.arr) { if (n.x == null) continue; const d = Math.hypot(n.x - wx, n.y - wy) - R(n); if (d < bd) { bd = d; best = n; } }
  return bd <= 7 / tf.k ? best : null;
}
const tip = $('#tip');
function nodeMeta(n, Y) {
  const st = ghostAt(n, Y) ? (absorbedInto(n) ? `Merged into ${absorbedInto(n).name} (${n.e})` : `Ended ${n.e}`) : foundedTxt(n);
  return `${COUNTRY[n.cc].name} · ${IND[n.ind]}<br>${TYPE_LABEL[typeAt(n, Y)]} · ${st}`;
}
function showTip(n, mx, my) {
  if (!n || lastPtr !== 'mouse') { tip.hidden = true; return; }
  const Y = state.year, owners = n.inn.filter(l => activeAt(l, Y) && HOLD.has(l.k)).length, holds = n.out.filter(l => activeAt(l, Y) && HOLD.has(l.k)).length;
  const f = FIN[n.id], pr = profitOf(f), fl = [];
  if (f && !f.w) { if (f.r != null) fl.push('Revenue ' + fmtB(f.r)); if (pr != null) fl.push((pr < 0 ? 'Loss ' : 'Profit ') + fmtB(Math.abs(pr))); const w = worthOf(f); if (w != null) fl.push((f.m != null ? 'Value ' : f.v != null ? 'Valued ' : 'Worth ') + fmtB(w)); if (f.aum != null) fl.push('Manages ' + fmtB(f.aum)); if (f.gdp != null) fl.push('GDP ' + fmtB(f.gdp)); if (f.c) fl.push(fmtCount(f.c[0]) + ' ' + f.c[1].split(' (')[0]); }
  tip.innerHTML = `<b>${esc(n.name)}</b><div class="m">${nodeMeta(n, Y)}</div><div class="m">${holds} holdings · ${owners} owners in ${Y}</div>${fl.length ? `<div class="m" style="color:var(--i-accent)">${esc(fl.join(' · '))}</div>` : ''}`;
  tip.hidden = false; const r = tip.getBoundingClientRect();
  let x = mx + 14, y = my + 14; if (x + r.width > cw - 8) x = mx - r.width - 14; if (y + r.height > ch - 8) y = my - r.height - 14;
  tip.style.left = Math.max(6, x) + 'px'; tip.style.top = Math.max(6, y) + 'px';
}
canvas.addEventListener('mousemove', e => { const r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; const n = nodeAt(mx, my);
  if (n !== state.hover) { state.hover = n; computeHL(); canvas.classList.toggle('hovering', !!n); } showTip(n, mx, my); });
canvas.addEventListener('mouseleave', () => { state.hover = null; computeHL(); showTip(null); canvas.classList.remove('hovering'); });
canvas.addEventListener('click', e => { const r = canvas.getBoundingClientRect(); const n = nodeAt(e.clientX - r.left, e.clientY - r.top); if (n) select(n); else if (state.selected) { state.selected = null; state.ego = false; refresh(); } });
canvas.addEventListener('dblclick', e => { const r = canvas.getBoundingClientRect(); const n = nodeAt(e.clientX - r.left, e.clientY - r.top); if (n) centerOn(n, 2.4); });
function centerOn(n, kk) { if (!zoom || !n || n.x == null) return; pinched = false; const k = kk || Math.max(tf.k, 1.6); const t = d3.zoomIdentity.translate(cw / 2 - n.x * k, ch / 2 - n.y * k).scale(k); const s = d3.select(canvas); if (REDUCED) s.call(zoom.transform, t); else s.transition().duration(650).call(zoom.transform, t); }
function select(n, opt) {
  opt = opt || {}; if (opt.scroll) { openCo(n); return; }                // from anywhere but the network: its own page
  state.selected = n; state.hover = null;
  if (state.path && !state.path.nodes.includes(n)) state.path = null;
  if (n.f > state.year) setYear(Math.max(n.f, Math.min(YMAX, n.e || YMAX)), {silent:true});
  else if (!state.ghosts && ghostAt(n, state.year)) setYear(n.e, {silent:true});
  refresh({keepSide:false});
  if (opt.center) setTimeout(() => centerOn(n), 60);
  // narrow screens open the profile in the side tab, where the reader is; wide ones go to the network beside it
}
$('#zin').addEventListener('click', () => d3.select(canvas).transition().duration(REDUCED ? 0 : 250).call(zoom.scaleBy, 1.4));
$('#zout').addEventListener('click', () => d3.select(canvas).transition().duration(REDUCED ? 0 : 250).call(zoom.scaleBy, 1 / 1.4));
$('#zfit').addEventListener('click', () => fitTo(vis.arr.filter(n => vis.core.has(n)), 30, 600));

// ---------- side panel ----------
const side = $('#side');
// Where an automatically added entity comes from.
function autoNote(n) {
  const x = EXT[n.id]; if (!x) return '';
  const wdOwners = n.inn.some(l => l.note === 'Wikidata'), links = [];
  if (x.q && /^Q\d+$/.test(x.q)) links.push(`<a href="https://www.wikidata.org/wiki/${x.q}" target="_blank" rel="noopener">Wikidata</a>`);
  if (x.w && /^https?:\/\/[^\s"'<>]+$/.test(x.w)) links.push(`<a href="${esc(x.w)}" target="_blank" rel="noopener">Website</a>`);
  const what = x.s ? `Added automatically from the daily list of listed companies (${esc(x.s)}).` : 'Added automatically as an owner recorded on Wikidata.';
  const wdTxt = x.q ? ` ${x.s ? 'Its description' + (wdOwners ? ' and owners come' : ' comes') : 'Its details come'} from Wikidata, which volunteers keep up and which can lag behind.` : x.s ? ' Its owners are not mapped yet.' : '';
  return `<p class="autonote">${what}${wdTxt}${links.length ? ' ' + links.join(' · ') : ''}</p>`;
}
function nameBtn(n, Y) { return `<button class="nm" data-node="${n.id}"><span class="dot" style="--c:${handVar(n, Y)}"></span><span>${esc(n.name)}</span></button>`; }
function dealLine(l, persp) {
  const Y = state.year, kd = KIND[l.k];
  const stake = l.p != null && l.k !== 'mrg' ? ` ${fmtP(l.p)}` : '';
  const fl = l.flag === 'P' ? '<span class="flag p">pending</span>' : l.flag === 'X' ? '<span class="flag x">failed</span>' : '';
  let txt;
  if (!persp || persp === l.s) txt = `${persp ? '' : nameBtn(l.s, Y) + ' '}<span class="vb">${kd.act}${stake ? ' (' + stake.trim() + ')' : ''}</span> ${nameBtn(l.t, Y)}`;
  else txt = `<span class="vb">${kd.pas}</span> ${nameBtn(l.s, Y)}${stake ? ' <span class="vb">(' + stake.trim() + ')</span>' : ''}`;
  return `<li><span class="yr"${l.u ? ' title="Start year unknown"' : ''}>${l.u ? '–' : l.y}</span><span>${txt}${fl}</span><span class="val">${fmtB(l.v)}</span>${l.note ? `<span class="note">${esc(l.note)}</span>` : ''}</li>`;
}
function yearDeals(Y) { return links.filter(l => l.y === Y && isDeal(l) && (l.flag !== 'X' || state.failed)).sort((a, b) => (b.v || 0) - (a.v || 0) || b.t.tier - a.t.tier); }
function switchesIn(Y) { const out = []; nodes.forEach(n => { for (let i = 1; i < n.types.length; i++) if (n.types[i][0] === Y) { const a = CLASS_OF[n.types[i - 1][1]], b = CLASS_OF[n.types[i][1]]; if (a !== b) out.push({n, a, b}); } }); return out; }
function renderSide() {
  const Y = state.year;
  if (state.selected) return renderProfile(state.selected);
  const aliveN = nodes.filter(n => alive(n, Y)).length, actL = new Set(links.filter(l => activeAt(l, Y) && l.flag !== 'X' && alive(l.s, Y) && alive(l.t, Y)).map(l => l.s.id + '>' + l.t.id)).size;
  const ds = yearDeals(Y), val = ds.filter(l => l.flag !== 'X').reduce((s, l) => s + (l.v || 0), 0);
  const born = nodes.filter(n => n.f === Y && !n.fu), fell = nodes.filter(n => n.e === Y), sw = switchesIn(Y);
  const showAll = side.dataset.all === '1';
  side.innerHTML = `<div class="ey">Year at a glance</div><h2 class="num">${Y}</h2>
  <dl class="statgrid"><div><dt>Organisations</dt><dd class="num">${fmtN(aliveN)}</dd></div><div><dt>Live ownership links</dt><dd class="num">${fmtN(actL)}</dd></div><div><dt>Deals this year</dt><dd class="num">${ds.length}</dd></div><div><dt>Disclosed value</dt><dd class="num">${val ? fmtB(val) : '–'}</dd></div></dl>
  <h3>Deals in ${Y}</h3>${ds.length ? `<ul class="deals">${(showAll ? ds : ds.slice(0, 12)).map(l => dealLine(l)).join('')}</ul>${ds.length > 12 ? `<button class="ibtn" data-act="alldeals" style="margin-top:8px">${showAll ? 'Show fewer' : 'Show all ' + ds.length + ' deals'}</button>` : ''}` : `<p>No deals recorded for ${Y} in this dataset. Drag the timeline or press play.</p>`}
  ${born.length ? `<h3>Founded in ${Y}</h3><div class="chipsline">${born.map(n => nameBtn(n, Y)).join(' ')}</div>` : ''}
  ${fell.length ? `<h3>Last year as an independent company</h3><div class="chipsline">${fell.map(n => nameBtn(n, Y)).join(' ')}</div>` : ''}
  ${sw.length ? `<h3>Ownership switches</h3><ul class="rel">${sw.map(s => `<li>${nameBtn(s.n, Y)}<span class="meta">${CLASS_LABEL[s.a]} → ${CLASS_LABEL[s.b]}</span></li>`).join('')}</ul>` : ''}
  <p class="hint">Click any dot to see who owns it, what it owns and its full deal history. Double-click to zoom in.</p>`;
}
function series(n) {
  const outs = n.out.filter(l => l.flag !== 'X'); if (!outs.length) return null;
  const y0 = Math.max(YMIN, Math.min(...outs.map(l => l.y)) - 1), pts = [];
  for (let y = y0; y <= YMAX; y++) {
    const hold = outs.filter(l => HOLD.has(l.k) && activeAt(l, y) && !ghostAt(l.t, y)).length;
    const val = outs.filter(l => isDeal(l) && l.flag !== 'P' && l.y <= y).reduce((s, l) => s + (l.v || 0), 0);
    pts.push({y, hold, val});
  }
  return pts;
}
function spark(pts, key, label, fmt, Y) {
  const W = 320, H = 70, m = {l:2, r:2, t:6, b:4};
  const xs = d3.scaleLinear().domain(d3.extent(pts, d => d.y)).range([m.l, W - m.r]);
  const mx = d3.max(pts, d => d[key]) || 1, ys = d3.scaleLinear().domain([0, mx]).range([H - m.b, m.t]);
  const line = d3.line().x(d => xs(d.y)).y(d => ys(d[key])).curve(key === 'hold' ? d3.curveStepAfter : d3.curveMonotoneX);
  const area = d3.area().x(d => xs(d.y)).y0(H - m.b).y1(d => ys(d[key])).curve(key === 'hold' ? d3.curveStepAfter : d3.curveMonotoneX);
  const cur = pts.find(d => d.y === Y) || pts[pts.length - 1];
  const yx = Y >= pts[0].y ? xs(Math.min(Y, YMAX)) : null;
  return `<div class="spark"><div class="cap"><span>${label}</span><span>${Y >= pts[0].y ? fmt(cur[key]) + ' in ' + Y : ''}</span></div>
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label} over time"><line x1="0" x2="${W}" y1="${H - m.b}" y2="${H - m.b}" style="stroke:var(--i-line-2)"/>
  <path d="${area(pts)}" style="fill:var(--i-accent);fill-opacity:.12"/><path d="${line(pts)}" fill="none" stroke-width="2" style="stroke:var(--i-accent)"/>
  ${yx != null ? `<line x1="${yx}" x2="${yx}" y1="${m.t - 4}" y2="${H - m.b}" stroke-width="1" style="stroke:var(--i-ink)"/><circle cx="${yx}" cy="${ys(cur[key])}" r="4" stroke-width="2" style="fill:var(--i-accent);stroke:var(--i-surface)"/>` : ''}
  <text x="${m.l}" y="${H + 12}" font-size="10" style="fill:var(--i-muted);font-family:var(--font-mono)">${pts[0].y}</text><text x="${W - m.r}" y="${H + 12}" font-size="10" text-anchor="end" style="fill:var(--i-muted);font-family:var(--font-mono)">${YMAX}</text></svg></div>`;
}
// Value today of the listed stakes an owner holds in this atlas: stake % × current market value.
function stakeValue(n) {
  const best = new Map();
  for (const l of n.out) {
    if (!HOLD.has(l.k) || l.flag !== '' || l.p == null || !activeAt(l, YMAX) || ghostAt(l.t, YMAX)) continue;
    const f = FIN[l.t.id]; if (!f || f.m == null) continue;
    const prev = best.get(l.t); if (!prev || l.p > prev.p) best.set(l.t, {t:l.t, p:l.p, v:Math.min(l.p, 100) / 100 * f.m});
  }
  const parts = [...best.values()].sort((a, b) => b.v - a.v);
  return {tot:d3.sum(parts, d => d.v), parts};
}
const SRC_TEXT = {cmc:'companiesmarketcap.com, last 12 months; market value on 20–21 Oct 2026', filing:'company filings', news:'news reports', est:'approximate, compiled from public reporting'};
function finSources(f) {
  const by = {}; for (const [k, s] of Object.entries(f.src || {})) (by[s] = by[s] || []).push(FIELD_LABEL[k]);
  return Object.entries(by).map(([s, ks]) => { const t = ks.join(', '), txt = s === 'cmc' && !ks.includes(FIELD_LABEL.m) ? 'companiesmarketcap.com, last 12 months' : SRC_TEXT[s];
    return t.charAt(0).toUpperCase() + t.slice(1) + ': ' + txt + (s !== 'cmc' && s !== 'live' && f.per ? ' (' + f.per + ')' : '') + '.'; }).join(' ');
}
function finBlock(n) {
  const f = FIN[n.id], sv = stakeValue(n), isIN = n.cc === 'IN', Y = state.year;
  if (!f && !sv.parts.length) return '';
  const cell = (label, main, sub, cls) => `<div${cls ? ` class="${cls}"` : ''}><dt>${label}</dt><dd>${main}${sub ? `<small>${sub}</small>` : ''}</dd></div>`;
  const ap = k => f && f.src && f.src[k] === 'est' ? '≈' : '';
  const inr = f && f.inr;
  const money = (k, v) => inr && inr[k] != null ? [fmtCr(inr[k]), fmtBs(v)] : [ap(k) + fmtBs(v), isIN ? '≈' + fmtCr(usdToCr(v)) : ''];
  let cells = '', parent = '';
  if (f) {
    if (f.w && byId.get(f.w)) parent = `<p class="finnote">Reported inside ${nameBtn(byId.get(f.w), Y)}, which does not break out full accounts for it.</p>`;
    if (f.gdp != null) { cells += cell('GDP', ap('gdp') + fmtB(f.gdp), f.per || ''); if (f.pop) cells += cell('Population', fmtCount(f.pop), '$' + Math.round(f.gdp * 1e9 / f.pop).toLocaleString('en-US') + ' GDP per person'); }
    if (f.aum != null) cells += cell('Assets managed', ap('aum') + fmtB(f.aum), f.per || '');
    if (f.nw != null) cells += cell('Net worth', ap('nw') + fmtB(f.nw), f.per || '');
    if (f.r != null) { const [a, b] = money('r', f.r); cells += cell(esc(f.rl || (f.src.r === 'cmc' ? 'Revenue, last 12 months' : 'Revenue')), a, b); }
    const pr = profitOf(f);
    if (pr != null) {
      const k = f.p != null ? 'p' : 'n', [a, b] = money(k, pr), mg = f.r && !f.rl ? pr / f.r : null;
      const lbl = f.pl || (k === 'p' ? (pr < 0 ? 'Pre-tax loss' : 'Pre-tax profit') : (pr < 0 ? 'Net loss' : 'Net profit'));
      cells += cell(esc(lbl), `<span class="${pr < 0 ? 'neg' : ''}">${pr < 0 ? '<span aria-hidden="true">▼ </span>' : ''}${a}</span>`, [b, mg != null ? fmtPct(mg) + ' margin' : ''].filter(Boolean).join(' · '));
    }
    if (f.m != null) cells += cell('Market value', ap('m') + fmtV(f.m), [f.mk && f.mk.d1 != null ? `<span class="${chgCls(f.mk.d1)}">${fmtChg(f.mk.d1)}</span> in the last session` : '', isIN ? '≈' + fmtCr(usdToCr(f.m)) : '', f.r ? (f.m / f.r).toFixed(1) + '× revenue' : '', f.p > 0 ? Math.round(f.m / f.p) + '× pre-tax profit' : ''].filter(Boolean).join(' · '));
    else if (f.v != null) cells += cell('Private valuation', ap('v') + fmtB(f.v), f.r ? (f.v / f.r).toFixed(1) + '× revenue' : '');
    if (f.a != null) cells += cell(n.ind === 'ins' ? 'Assets under management' : n.ind === 'gov' ? 'Balance sheet' : n.ind === 'org' ? 'Endowment or assets' : 'Total assets', ap('a') + fmtB(f.a), '');
    if (f.e != null) cells += cell('Employees', ap('e') + fmtN(f.e), f.r && !f.rl ? '$' + fmtCount(f.r * 1e9 / f.e) + ' revenue each' : '');
    if (f.c) cells += cell('Customer base', '≈' + fmtCount(f.c[0]), esc(f.c[1]));
    if (f.s) cells += cell('Scale', `<span class="txt">${esc(f.s)}</span>`, '', 'wide');
  }
  if (sv.parts.length) cells += cell('Its listed stakes are worth', fmtB(sv.tot), sv.parts.slice(0, 3).map(d => esc(d.t.name) + ' ' + fmtB(d.v)).join(' · ') + (sv.parts.length > 3 ? ` · +${sv.parts.length - 3} more` : ''), 'wide');
  const note = f && f.note ? `<p class="finnote">${esc(f.note)}</p>` : '';
  const src = f && f.src && Object.keys(f.src).length ? `<p class="finsrc">${esc(finSources(f))}${sv.parts.length ? ' Stake values: stake in this atlas × current market value.' : ''}</p>` : sv.parts.length ? `<p class="finsrc">Stake values: stake in this atlas × current market value.</p>` : '';
  return `<h3>Financials · latest</h3>${parent}${cells ? `<dl class="fin">${cells}</dl>` : ''}${note}${src}`;
}
// Who controls an entity in the selected year, how, and what it heads.
function controlHTML(n) {
  const Y = state.year; if (!alive(n, Y)) return '';
  const S = ENG.solve(Y), d = S.dec.get(n); if (!d) return '';
  const t = typeAt(n, Y), ch = ENG.chain(n, Y), top = ch[ch.length - 1];
  const nb = x => nameBtn(x, Y);
  const pctOf = dd => dd && dd.pct != null ? pctTxt(dd.pct) : '';
  let head = '';
  if (ENG.CONTROL[d.how]) {
    const via = ch.slice(1, -1);
    head = `${ch.length > 2 ? 'Ultimately controlled by' : 'Controlled by'} ${nb(top)}${via.length ? ` <span class="vb">through ${via.map(x => esc(x.name)).join(', ')}</span>` : ''}.`;
  } else if (d.how === 'joint') head = `Jointly controlled by ${nb(d.lead.s)} and ${nb(d.lead2.s)} (${pctTxt(d.pct)} and ${pctTxt(d.pct2)}).`;
  else if (d.how === 'wide') {
    const blk = d.block || [], key = blk.length ? (S.ult.get(blk[0].s) || blk[0].s) : null;
    const via = blk.filter(h => h.s !== key).map(h => esc(h.s.name)), direct = blk.some(h => h.s === key);
    head = `No owner controls it on these rules. ${blk.length > 1 ? `The largest block on record, ${nb(key)}, holds ${pctTxt(d.pct)} through ${via.join(', ')}${direct ? ' and directly' : ''}.` : d.lead ? `The largest holder on record is ${nb(d.lead.s)} with ${pctTxt(d.pct)}.` : ''}`;
  } else if (d.how === 'unknown') head = `Its recorded owners have not disclosed their stakes.`;
  else {
    if (t === 'gov') head = ''; else if (t === 'fam') head = `Family, foundation or partnership: no outside owner.`;
    else if (t === 'psu') head = `State-owned; the state holder is not recorded separately.`;
    else head = isCompany(n) ? `No owner recorded: widely held, or its owners are not in this dataset.` : '';
  }
  let chainH = '';
  if (ch.length > 1) chainH = `<ol class="chainlist">${ch.map((x, i) => { const dx = S.dec.get(x);
    return `<li class="${i === ch.length - 1 ? 'top' : ''}">${nb(x)}<span class="how">${i < ch.length - 1 && dx ? [pctOf(dx), HOW_SHORT[dx.how]].filter(Boolean).join(' · ') : i ? 'ultimate controller' : ''}</span></li>`; }).join('')}</ol>`;
  const eo = [...ENG.effectiveOwners(n, Y)].filter(([o, f]) => f >= .005).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const lt = eo.length && (eo.length > 1 || ch.length > 2) ? `<p class="lookthru">Look-through owners: ${eo.map(([o, f]) => `<b>${esc(o.name)}</b> ${effTxt(f)}`).join(' · ')}</p>` : '';
  let emp = '';
  const g = S.groups.has(n) ? ENG.group(n, Y) : null;
  if (g && g.members.length) {
    const ov = ENG.ownedValue(n, Y);
    emp = `<div class="empbox"><div class="k">The group it heads · ${Y}</div><p>${g.members.length} compan${g.members.length === 1 ? 'y' : 'ies'} in ${g.countries.size} countr${g.countries.size === 1 ? 'y' : 'ies'}${g.rev ? ` · revenue ${fmtB(g.rev)}` : ''}${g.mv ? ` · listed value ${fmtB(g.mv)}` : ''}${ov.total ? ` · stakes worth ${fmtB(ov.total)}` : ''}</p><button class="ibtn" data-act="empire">Open its group tree</button></div>`;
  }
  if (!head && !chainH && !emp) return '';
  return `<h3>Who controls it · ${Y}</h3><div class="ctrlhead"><span class="ctrlbadge"><i style="--c:${ENG.CONTROL[d.how] ? 'var(--i-accent)' : 'var(--i-line-3)'}"></i>${HOW[d.how]}</span></div><p>${head}</p>${chainH}${lt}${emp}`;
}
// Owners over time: one row per owner, a bar for each period it held a stake.
function ganttHTML(n) {
  const ls = n.inn.filter(l => HOLD.has(l.k) && l.flag !== 'X');
  if (!ls.length) return '';
  const by = new Map(); ls.forEach(l => { if (!by.has(l.s)) by.set(l.s, []); by.get(l.s).push(l); });
  let rows = [...by].map(([o, a]) => ({o, segs:a.sort((x, y) => x.y - y.y), y0:Math.min(...a.map(l => l.y)), live:a.some(l => activeAt(l, YMAX))}));
  rows.sort((a, b) => (b.live - a.live) || a.y0 - b.y0);
  const more = rows.length - 10; rows = rows.slice(0, 10).sort((a, b) => a.y0 - b.y0);
  const x0 = Math.max(YMIN, Math.min(n.f, ...rows.map(r => r.y0)) - 1), W = 320, lw = 104, rh = 19, H = rows.length * rh + 16;
  const xs = y => lw + (y - x0) / (YMAX + 1 - x0) * (W - lw - 4);
  let h = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Owners of ${esc(n.name)} over time">`;
  rows.forEach((r, i) => { const y = i * rh + 4, nm = r.o.name.length > 17 ? r.o.name.slice(0, 16) + '…' : r.o.name;
    h += `<text x="${lw - 6}" y="${y + 9}" text-anchor="end" font-size="10.5" style="fill:var(--i-ink-2)">${esc(nm)}<title>${esc(r.o.name)}</title></text>`;
    r.segs.forEach(l => { const a = xs(l.y), b = xs(l.e || YMAX + 1), wdt = Math.max(2, b - a), op = l.p == null ? .55 : .35 + Math.min(l.p, 100) / 100 * .65;
      h += `<rect x="${a.toFixed(1)}" y="${y + 2}" width="${wdt.toFixed(1)}" height="12" rx="2" style="fill:${kindVar(r.o, l.y)};fill-opacity:${op.toFixed(2)}${l.flag === 'P' ? ';stroke:var(--i-pend);stroke-dasharray:3 2' : ''}"><title>${esc(r.o.name)}: ${KIND[l.k].label.toLowerCase()}${l.p != null ? ' ' + fmtP(l.p) : ''}, ${l.u ? 'start year unknown' : l.y + (l.e ? '–' + l.e : ' onward')}${l.flag === 'P' ? ' (pending)' : ''}</title></rect>`;
      if (l.p != null && wdt > 30) h += `<text x="${(a + 4).toFixed(1)}" y="${y + 11.5}" font-size="9.5" style="fill:var(--i-bg);font-family:var(--font-mono)">${pctTxt(l.p)}</text>`; }); });
  const yx = xs(Math.min(state.year, YMAX) + .5);
  h += `<line x1="${yx.toFixed(1)}" x2="${yx.toFixed(1)}" y1="0" y2="${H - 12}" style="stroke:var(--i-ink);stroke-width:1;stroke-dasharray:2 2"/>`;
  h += `<text x="${lw}" y="${H - 1}" font-size="9.5" style="fill:var(--i-muted);font-family:var(--font-mono)">${x0}</text><text x="${W - 4}" y="${H - 1}" text-anchor="end" font-size="9.5" style="fill:var(--i-muted);font-family:var(--font-mono)">${YMAX}</text></svg>`;
  return `<h3>Owners over time</h3><div class="gantt">${h}${more > 0 ? `<div class="cap">+${more} more earlier owners</div>` : ''}</div>`;
}
function renderProfile(n) {
  const Y = state.year, t = typeAt(n, Y), cls = CLASS_OF[t];
  const owners = n.inn.filter(l => activeAt(l, Y) && HOLD.has(l.k) && (l.flag !== 'X')).sort((a, b) => (b.p || 0) - (a.p || 0));
  const holds = n.out.filter(l => activeAt(l, Y) && HOLD.has(l.k) && l.flag !== 'X' && !ghostAt(l.t, Y)).sort((a, b) => (b.p || 0) - (a.p || 0) || b.t.tier - a.t.tier);
  const dealsAll = n.out.concat(n.inn).filter(isDeal).sort((a, b) => b.y - a.y || (b.v || 0) - (a.v || 0));
  const struct = n.out.concat(n.inn).filter(l => !isDeal(l)).sort((a, b) => a.y - b.y);
  const disclosed = n.out.filter(l => isDeal(l) && l.flag === '').reduce((s, l) => s + (l.v || 0), 0);
  let status;
  if (n.f > Y) status = n.fu ? `Shown from ${YMAX} only, as its founding year is not recorded.` : `Not founded yet in ${Y} (founded ${n.f}).`;
  else if (ghostAt(n, Y)) { const into = absorbedInto(n); status = into ? `Merged into ${esc(into.name)} in ${n.e}.` : `Ceased to exist in ${n.e}.`; }
  else if (n.e === Y) status = `${Y} is its last year as a separate company.`;
  const hist = n.types.length > 1 ? n.types.map(([y, ty]) => `${CLASS_LABEL[CLASS_OF[ty]]} ${y}`).join(' → ') : '';
  const pts = series(n), hasHold = !!pts && pts.some(d => d.hold > 0), hasVal = !!pts && pts.some(d => d.val > 0);
  const rel =(arr, persp) => arr.length ? `<ul class="rel">${arr.map(l => { const o = l.s === persp ? l.t : l.s; return `<li>${nameBtn(o, Y)}<span class="meta">${l.p != null ? fmtP(l.p) + ' · ' : ''}${KIND[l.k].label.toLowerCase()} · ${yTxt(l)}${l.flag === 'P' ? ' · pending' : ''}</span></li>`; }).join('')}</ul>` : `<p>None recorded for ${Y}.</p>`;
  side.innerHTML = `<div class="prof-head"><div><div class="ey">${esc(IND[n.ind])}</div><h2>${esc(n.name)}</h2></div><button class="closex" data-act="close" aria-label="Close profile">✕</button></div>
  <p style="font-family:var(--font-serif);font-size:19px;line-height:1.3;color:var(--i-ink);margin:0 0 10px">${Y === YMAX ? verdict(n).replace(/<\/?button[^>]*>/g, '') : ''}</p>
  <div class="pact" style="margin:0 0 12px"><button class="ibtn pri" data-act="page">Open its page</button></div>
  <div class="pchips"><span class="pchip">${n.city && n.city.cc === n.cc ? esc(n.city.name) + ', ' : ''}${esc(COUNTRY[n.cc].name)}</span>${n.city && n.city.cc !== n.cc ? `<span class="pchip">Head office ${esc(n.city.name)}</span>` : ''}<span class="pchip">${esc(TYPE_LABEL[t])}</span><span class="pchip">${foundedTxt(n)}</span>${n.e ? `<span class="pchip">Ended ${n.e}</span>` : ''}</div>
  ${status ? `<p style="color:var(--i-accent)">${status}</p>` : ''}
  <p>${esc(n.desc)}</p>${autoNote(n)}
  ${n.triv ? `<p class="triv"><span>Did you know</span>${esc(n.triv)}</p>` : ''}
  ${hist ? `<p class="mono" style="font-size:11.5px;color:var(--i-muted)">Ownership history: ${esc(hist)}</p>` : ''}
  <dl class="statgrid"><div><dt>Owners in ${Y}</dt><dd>${owners.length}</dd></div><div><dt>Holdings in ${Y}</dt><dd>${holds.length}</dd></div><div><dt>Deals recorded</dt><dd>${dealsAll.length}</dd></div><div><dt>Spent (disclosed)</dt><dd>${disclosed ? fmtB(disclosed) : '–'}</dd></div></dl>
  <div class="pact"><button class="ibtn" data-act="center">Centre on map</button>${n.city ? `<button class="ibtn" data-act="reach">Map its reach</button>` : ''}<button class="ibtn" data-act="ego" aria-pressed="${state.ego}">${state.ego ? 'Show everything' : 'Only its links'}</button><button class="ibtn" data-act="path">Trace a connection</button><button class="ibtn" data-act="compare">${CMP.ids.includes(n.id) ? 'In comparison' : 'Compare'}</button><button class="ibtn" data-act="link">Copy link</button></div>
  ${controlHTML(n)}
  ${finBlock(n)}
  <h3>Owned by in ${Y}</h3>${rel(owners, n)}
  ${ganttHTML(n)}
  <h3>Holdings in ${Y}</h3>${rel(holds, n)}
  ${pts && (hasHold || hasVal) ? `<h3>Empire growth</h3>${hasHold ? spark(pts, 'hold', 'Active holdings', v => v, Y) : ''}${hasHold && hasVal ? '<div style="height:10px"></div>' : ''}${hasVal ? spark(pts, 'val', 'Cumulative disclosed deal value', fmtB, Y) : ''}` : ''}
  <h3>Deal timeline</h3>${dealsAll.length ? `<ul class="deals">${dealsAll.map(l => dealLine(l, n)).join('')}</ul>` : '<p>No deals recorded.</p>'}
  ${struct.length ? `<h3>${struct.some(l => l.u && l.k !== 'fnd') ? 'Founding, parent &amp; undated links' : 'Founding &amp; parent links'}</h3><ul class="deals">${struct.map(l => dealLine(l, n)).join('')}</ul>` : ''}`;
}
side.addEventListener('click', e => {
  const b = e.target.closest('[data-node]'); if (b) { select(byId.get(b.dataset.node), {center:true}); return; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act;
  if (act === 'close') { state.selected = null; state.ego = false; refresh(); }
  else if (act === 'center') centerOn(state.selected, 2.2);
  else if (act === 'ego') { state.ego = !state.ego; refresh({fit:true}); }
  else if (act === 'path') { openTab('paths', true); $('#pfA').value = state.selected.name; $('#pfB').focus(); }
  else if (act === 'reach') { state.mapView = 'cities'; state.mapFoot = state.selected.id; state.mapCity = ''; if (rendered.map) $$('#mapView [data-v]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === 'cities')); openTab('map', true); }
  else if (act === 'alldeals') { side.dataset.all = side.dataset.all === '1' ? '0' : '1'; renderSide(); }
  else if (act === 'empire') { EMP.root = state.selected; openTab('empires', true); }
  else if (act === 'compare') { cmpAdd(state.selected.id); openTab('compare', true); }
  else if (act === 'link') copyLink();
  else if (act === 'page') openCo(state.selected);
});

// ---------- ticker, stats, histogram ----------
function renderTicker() {
  const ds = yearDeals(state.year).filter(l => l.flag !== 'X').slice(0, 5);
  $('#ticker').innerHTML = ds.map(l => `<button data-node="${l.t.id}" title="${esc(l.note || '')}"><b>${esc(l.s.name)}</b> → ${esc(l.t.name)}${l.v ? `<span class="v">${fmtB(l.v)}</span>` : ''}${l.flag === 'P' ? ' <span class="flag p">pending</span>' : ''}</button>`).join('');
}
$('#ticker').addEventListener('click', e => { const b = e.target.closest('[data-node]'); if (b) select(byId.get(b.dataset.node), {center:true}); });
function renderStats() {
  if (!NET.on) return;
  const Y = state.year, shown = vis.arr.filter(n => vis.core.has(n) && !ghostAt(n, Y)).length;
  $('#statsLine').textContent = `${fmtN(shown)} shown · ${fmtN(vis.pairs.length)} links · ${yearDeals(Y).length} deals in ${Y}`;
  $('#yearBig').textContent = Y; $('#year').value = Y;
  $('#yearSub').textContent = state.playing ? 'playing…' : (filterActive() ? 'filtered view' : 'year shown');
}
const dealCounts = new Map(); links.forEach(l => { if (isDeal(l) && l.flag !== 'X') dealCounts.set(l.y, (dealCounts.get(l.y) || 0) + 1); });
function renderHisto() {
  const max = Math.max(...dealCounts.values()), n = YMAX - YMIN + 1, w = 1000 / n;
  let h = '';
  for (let y = YMIN; y <= YMAX; y++) { const c = dealCounts.get(y) || 0; if (!c) continue; const bh = Math.max(2, Math.sqrt(c / max) * 24); h += `<rect x="${((y - YMIN) * w + .5).toFixed(2)}" y="${(26 - bh).toFixed(1)}" width="${Math.max(1, w - 1.2).toFixed(2)}" height="${bh.toFixed(1)}" ${y === state.year ? ' class="on"' : ''}/>`; }
  $('#histo').innerHTML = h;
}

// ---------- year & playback ----------
let playTimer = null, pending = 0;
function setYear(Y, opt) {
  opt = opt || {}; const prev = state.year; state.year = Math.max(YMIN, Math.min(YMAX, Y));
  if (!opt.silent) refresh({reheat:state.playing ? .16 : .3});
  if (state.year !== prev) { const now = performance.now(); links.forEach(l => { if (l.y === state.year && isDeal(l)) { pulses.set(l.t, now); } }); nodes.forEach(n => { if (n.f === state.year && !n.fu && (!n.auto || n.deg)) pulses.set(n, now); }); }
}
function refresh(opt) {
  opt = opt || {};
  if (NET.on) { computeVisible(); syncSim(opt.reheat); computeHL(); renderSide(); renderTicker(); renderHisto(); renderPeek(); renderStats(); }
  renderFilterCount(); dockSync(); syncYear();
  if (opt.fit && NET.on) setTimeout(() => fitTo(vis.arr.filter(n => vis.core.has(n)), 30, 600), 250);
  if (!opt.quiet) scheduleTab();
  writeHashSoon();
}
// Narrow screens: the selected company as a card at the foot of the network; it opens the side tab.
function renderPeek() {
  const peek = $('#peek'), n = state.selected, on = !!n && !state.story;
  peek.hidden = !on; wrap.classList.toggle('has-peek', on); if (!on) { peek.innerHTML = ''; return; }
  peek.innerHTML = `<button class="pk-main" data-act="peek-open" aria-label="Show details for ${esc(n.name)}"><span class="dot" style="--c:${handVar(n, state.year)}"></span><span class="pk-t"><b>${esc(n.name)}</b><small>${esc(COUNTRY[n.cc].name)} · ${esc(IND[n.ind])}</small></span><span class="go">Details ›</span></button><button class="pk-x" data-act="peek-x" aria-label="Clear the selection">✕</button>`;
}
$('#peek').addEventListener('click', e => { if (e.target.closest('[data-act="peek-x"]')) { state.selected = null; state.ego = false; refresh(); } else if (e.target.closest('[data-act="peek-open"]')) openDock('details'); });
// Android back button (app wrapper): close the innermost open thing; false means nothing was open.
window.atlasBack = function () {
  if (PICK.sel) { closePick(); return true; }
  if (!acList.hidden) { acClose(); return true; }
  if (!$('#cmdk').hidden) { closeCmd(); return true; }
  if (DOCK.open) { closeDock(); return true; }
  if (wrap.classList.contains('full')) { setFull(false); return true; }
  if (state.tab === 'net') {
    if (state.story) { exitStory(); return true; }
    if (state.path) { state.path = null; refresh(); return true; }
    if (state.selected) { state.selected = null; state.ego = false; refresh(); return true; }
  }
  const lg = $('#legend'); if (lg && lg.open) { lg.open = false; return true; }
  if (state.tab === 'net' && $('#toolbar').classList.contains('open')) { setToolbarOpen(false); return true; }
  return goBack();
};
function scheduleTab() { if (pending) return; pending = requestAnimationFrame(() => { pending = 0; renderTab(state.tab, false); }); }
$('#year').addEventListener('input', e => { const v = +e.target.value; stopPlay(); setYear(v); }); // read before stopPlay() redraws the slider
const playBtn = $('#play');
const ICON_PLAY = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg>', ICON_PAUSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="4" width="3.5" height="12" fill="currentColor"/><rect x="11.5" y="4" width="3.5" height="12" fill="currentColor"/></svg>';
function startPlay() { if (state.year >= YMAX) setYear(1985, {silent:true}); state.playing = true; playBtn.innerHTML = ICON_PAUSE; playBtn.setAttribute('aria-label', 'Pause'); refresh(); playTimer = setTimeout(step, 900 / state.speed); }
function step() { if (!state.playing) return; if (state.year >= YMAX) { stopPlay(); return; } setYear(state.year + 1); playTimer = setTimeout(step, 1100 / state.speed); }
function stopPlay() { const was = state.playing; state.playing = false; clearTimeout(playTimer); playBtn.innerHTML = ICON_PLAY; playBtn.setAttribute('aria-label', 'Play the timeline'); renderStats(); if (was) writeHashSoon(); }
playBtn.addEventListener('click', () => { if (state.story) exitStory(); state.playing ? stopPlay() : startPlay(); });
$('#speedSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.speed = +b.dataset.v; $$('#speedSeg button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
document.addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return;
  if (e.key === 'ArrowRight' && e.altKey) { stopPlay(); setYear(state.year + 1); }
  if (e.key === 'ArrowLeft' && e.altKey) { stopPlay(); setYear(state.year - 1); }
  if (e.key === 'Escape') { if (state.story) exitStory(); else if (state.selected) { state.selected = null; state.ego = false; refresh(); } }
});

// ---------- tabs ----------
const rendered = {};
// ---------- stories ----------
function renderStories() {
  rendered.stories = true;
  $('#tab-stories').innerHTML = `<div class="stories">${D.stories.map((s, i) => `<article class="card story"><div class="meta">${s.steps.length} steps</div><h3>${esc(s.title)}</h3><p>${esc(s.blurb)}</p><div class="row"><span class="years">${s.steps[0].y}–${s.steps[s.steps.length - 1].y}</span><button class="btn" data-story="${i}">Play story</button></div></article>`).join('')}</div>`;
}
let storyTimer = null;
function startStory(i) { stopPlay(); state.path = null; state.selected = null; state.ego = false; showNet(); state.story = {i, step:0, auto:!REDUCED}; applyStep(); }
function applyStep() {
  const st = D.stories[state.story.i], sp = st.steps[state.story.step];
  setYear(sp.y, {silent:true}); refresh({reheat:.3}); renderCaption();
  setTimeout(() => { const f = storyFocus().filter(n => vis.show.has(n)); if (f.length) fitTo(f, 90, 800); }, 380);
  clearTimeout(storyTimer); if (state.story.auto) storyTimer = setTimeout(() => { if (!state.story) return; if (state.story.step < st.steps.length - 1) { state.story.step++; applyStep(); } else { state.story.auto = false; renderCaption(); } }, 8500);
}
function renderCaption() {
  const c = $('#caption'); if (!state.story) { c.hidden = true; return; }
  const st = D.stories[state.story.i], i = state.story.step, sp = st.steps[i];
  c.hidden = false;
  c.innerHTML = `<div class="cap-h"><span>${esc(st.title)}</span><span>${i + 1} / ${st.steps.length}</span></div><p>${esc(sp.cap)}</p>
  <div class="row"><button class="ibtn" data-s="prev" ${i === 0 ? 'disabled' : ''}>← Back</button><button class="ibtn" data-s="next" ${i === st.steps.length - 1 ? 'disabled' : ''}>Next →</button><button class="ibtn" data-s="auto">${state.story.auto ? 'Pause' : 'Auto-play'}</button><button class="ibtn" data-s="exit">Exit story</button></div>`;
}
$('#caption').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b || !state.story) return; const a = b.dataset.s, st = D.stories[state.story.i];
  if (a === 'exit') return exitStory();
  if (a === 'auto') { state.story.auto = !state.story.auto; if (state.story.auto) applyStep(); else { clearTimeout(storyTimer); renderCaption(); } return; }
  state.story.auto = false; clearTimeout(storyTimer);
  if (a === 'next' && state.story.step < st.steps.length - 1) state.story.step++;
  if (a === 'prev' && state.story.step > 0) state.story.step--;
  applyStep(); });
function exitStory() { if (!state.story) return; clearTimeout(storyTimer); state.story = null; renderCaption(); refresh(); }

// ---------- connection finder ----------
function renderPaths() {
  rendered.paths = true;
  const ex = D.examples.map(([a, b]) => `<button data-a="${a}" data-b="${b}">${esc(byId.get(a).name)} ↔ ${esc(byId.get(b).name)}</button>`).join('');
  $('#tab-paths').innerHTML = `<div class="pfc"><form class="pf" id="pfForm"><label>From<input class="lfield" id="pfA" data-ac="node" placeholder="e.g. Amazon" autocomplete="off"></label>
  <button type="button" class="btn ghost" id="pfSwap" aria-label="Swap">⇄</button>
  <label>To<input class="lfield" id="pfB" data-ac="node" placeholder="e.g. Reliance Industries" autocomplete="off"></label>
  <button class="btn" type="submit">Find connection</button></form>
  <label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-size:13.5px;color:var(--ink-2)"><input type="checkbox" id="pfYear"><span>Only links active in <span id="pfYearV">${state.year}</span>, the year shown in the network</span></label>
  <label style="display:flex;gap:8px;align-items:center;margin-top:6px;font-size:13.5px;color:var(--ink-2)"><input type="checkbox" id="pfOrg"><span>Allow routes through the IMF, World Bank and other lenders that every member state is linked to</span></label>
  <div class="examples" id="pfEx"><span class="eyebrow" style="align-self:center;margin-right:4px">Try</span>${ex}</div>
  <div id="pfOut"></div></div>`;
  $('#pfForm').addEventListener('submit', e => { e.preventDefault(); runPath(); });
  $('#pfSwap').addEventListener('click', () => { const a = $('#pfA').value; $('#pfA').value = $('#pfB').value; $('#pfB').value = a; });
  $('#pfEx').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; $('#pfA').value = byId.get(b.dataset.a).name; $('#pfB').value = byId.get(b.dataset.b).name; runPath(); });
  $('#pfOut').addEventListener('click', e => { const b = e.target.closest('[data-node]'); if (b) select(byId.get(b.dataset.node), {center:true, scroll:true});
    const s = e.target.closest('[data-showpath]'); if (s && state.lastPath) { state.path = state.lastPath; state.selected = null; exitStory(); refresh(); showNet(); setTimeout(() => fitTo(state.path.nodes.filter(n => n.x != null), 80, 700), 300); } });
}
function findNode(v) { v = (v || '').trim().toLowerCase(); if (!v) return null; if (AC.last && AC.last.k === v) return AC.last.n; return byName.get(v) || nodes.find(n => n.name.toLowerCase().startsWith(v)) || nodes.find(n => n.name.toLowerCase().includes(v)); }
function runPath() {
  const A = findNode($('#pfA').value), B = findNode($('#pfB').value), out = $('#pfOut'), Y = state.year, onlyY = $('#pfYear').checked, viaOrg = $('#pfOrg').checked;
  if (!A || !B) { out.innerHTML = `<p class="empty">Pick two names from the list. Start typing and choose a suggestion.</p>`; return; }
  if (A === B) { out.innerHTML = `<p class="empty">Choose two different names.</p>`; return; }
  const ok = l => l.flag !== 'X' && (!onlyY || activeAt(l, Y));
  const prev = new Map([[A, null]]), q = [A];
  while (q.length) { const x = q.shift(); if (x === B) break; for (const l of x.out.concat(x.inn)) { if (!ok(l)) continue; const o = l.s === x ? l.t : l.s; if (!prev.has(o) && (viaOrg || o === B || !isMultilateral(o))) { prev.set(o, {from:x, l}); q.push(o); } } }
  if (!prev.has(B)) { state.lastPath = null; out.innerHTML = `<p class="empty">No chain of recorded links connects ${esc(A.name)} and ${esc(B.name)}${onlyY ? ' in ' + Y + '. Try all years' : ''}.</p>`; return; }
  const chain = []; for (let x = B; x; x = prev.get(x) && prev.get(x).from) { chain.unshift({n:x, via:prev.get(x)}); }
  const ps = chain.map(c => c.n), pl = chain.slice(1).map(c => c.via.l);
  state.lastPath = {nodes:ps, links:pl};
  let h = `<ol class="pathlist">`;
  chain.forEach((c, i) => {
    if (i > 0) { const l = c.via.l, from = c.via.from, fwd = l.s === from; const kd = KIND[l.k];
      h += `<li class="pe"><b>${fwd ? kd.act : kd.pas}</b>${l.p != null && l.k !== 'mrg' ? ' · ' + fmtP(l.p) : ''} · ${yTxt(l)}${l.e && l.k !== 'asset' ? '–' + l.e : ''}${l.v ? ' · ' + fmtB(l.v) : ''}${l.flag === 'P' ? ' · pending' : ''}${l.note ? `<small>${esc(l.note)}</small>` : ''}</li>`; }
    h += `<li class="pn"><span class="odot" style="--c:${handVar(c.n, Y)}"></span><button class="lnk" data-node="${c.n.id}">${esc(c.n.name)}</button><small>${esc(COUNTRY[c.n.cc].name)} · ${esc(IND[c.n.ind])}</small></li>`;
  });
  h += `</ol><div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-showpath="1">Show this chain on the atlas</button><span class="empty" style="padding:6px 0">${ps.length - 1} link${ps.length > 2 ? 's' : ''} apart</span></div>`;
  out.innerHTML = h;
}

// ---------- deals & empires ----------
const ctip = $('#ctip');
// A chart note follows the mouse. Under a finger it sits above the touch, stays inside the screen and leaves on
// the next touch, when the page scrolls, or after a few seconds.
let lastPtr = 'mouse', ctipT = 0;
addEventListener('pointerdown', e => { lastPtr = e.pointerType || 'mouse'; if (lastPtr !== 'mouse' && !ctip.hidden) hideC(); }, {capture:true, passive:true});
addEventListener('pointermove', e => { lastPtr = e.pointerType || 'mouse'; }, {capture:true, passive:true});
function showC(e, html) {
  ctip.innerHTML = html; ctip.hidden = false; clearTimeout(ctipT);
  const r = ctip.getBoundingClientRect(), touch = lastPtr !== 'mouse';
  let x, y;
  if (touch) { x = e.clientX - r.width / 2; y = e.clientY - r.height - 18; if (y < 8) y = e.clientY + 26; ctipT = setTimeout(hideC, 3600); }
  else { x = e.clientX + 12; y = e.clientY + 12; if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 12; if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 12; }
  ctip.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x)) + 'px'; ctip.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, y)) + 'px';
}
function hideC() { clearTimeout(ctipT); ctip.hidden = true; }
addEventListener('scroll', () => { if (!ctip.hidden) hideC(); }, {capture:true, passive:true});
function linkPassesFilter(l) { if (!filterActive()) return true; return passes(l.s, l.y) || passes(l.t, l.y); }
function renderDeals() {
  const Y = state.year, el = $('#tab-deals');
  const dl = links.filter(l => isDeal(l) && l.flag !== 'X' && linkPassesFilter(l));
  const upto = dl.filter(l => l.y <= Y);
  const totalV = upto.filter(l => l.flag === '').reduce((s, l) => s + (l.v || 0), 0);
  const biggest = upto.filter(l => l.v != null).sort((a, b) => b.v - a.v)[0];
  const cross = upto.filter(l => l.s.cc !== l.t.cc).length;
  const stateLed = upto.filter(l => CLASS_OF[typeAt(l.s, l.y)] !== 'private').length;
  if (!el.dataset.init) {
    el.dataset.init = 1;
    el.innerHTML = `<dl class="kpis" id="dKpis"></dl>
    <div class="grid2"><div class="card chart"><h3>Deals per year</h3><p class="sub">Every recorded acquisition, merger, stake, funding round, bailout and asset purchase. Click a bar to jump to that year.</p><div id="cDeals"></div></div>
    <div class="card chart"><h3>Disclosed deal value per year</h3><p class="sub">Sum of announced values in US dollars (nominal). Many deals have no public value.</p><div id="cValue"></div></div></div>
    <div class="card chart" style="margin-top:16px"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start"><div><h3>Biggest buyers</h3><p class="sub" id="raceSub"></p></div>
    <div class="segl" id="raceSeg"><button data-v="value" aria-pressed="true">Money spent</button><button data-v="hold" aria-pressed="false">Active holdings</button></div></div>
    ${keyHTML()}<div id="cRace"></div></div>
    <div class="card" style="margin-top:16px"><div class="cardhead"><div><h3 id="bigH">Biggest deals</h3><p class="sub">Largest disclosed values up to the selected year. Click a name to open it in the atlas.</p></div><button class="btn ghost sm" data-act="dealcsv">CSV of every deal</button></div><div class="tbl-wrap"><table class="dt" id="bigT"></table></div></div>
    <div class="grid2" style="margin-top:16px"><div class="card"><h3>Deals that died</h3><p class="sub">Announced but blocked, abandoned or outbid.</p><div class="tbl-wrap" style="max-height:420px"><table class="dt" id="xT"></table></div></div>
    <div class="card"><h3>Privatisations &amp; nationalisations</h3><p class="sub">When a company moved between private, public-sector and government ownership.</p><div class="tbl-wrap" style="max-height:420px"><table class="dt" id="swT"></table></div></div></div>`;
    $('#raceSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.raceMetric = b.dataset.v; $$('#raceSeg button').forEach(x => x.setAttribute('aria-pressed', x === b)); drawRace(); });
    el.addEventListener('click', e => { const b = e.target.closest('[data-node]'); if (b) select(byId.get(b.dataset.node), {center:true, scroll:true}); const s = e.target.closest('[data-sort]'); if (s) { const k = s.dataset.sort; state.dealSort = {k, dir:state.dealSort.k === k ? -state.dealSort.dir : -1}; drawBig(); }
      if (e.target.closest('[data-act="dealcsv"]')) { const Y = state.year, rows = links.filter(l => isDeal(l) && l.y <= Y && linkPassesFilter(l)).sort((a, b) => b.y - a.y || (b.v || 0) - (a.v || 0));
        saveFile(`deals-to-${Y}.csv`, toCSV([['Year', 'Buyer / investor', 'Target', 'Type', 'Stake %', 'Value US$bn', 'Status', 'Note'], ...rows.map(l => [l.y, l.s.name, l.t.name, KIND[l.k].label, l.p == null ? '' : l.p, l.v == null ? '' : l.v, l.flag === 'P' ? 'pending' : l.flag === 'X' ? 'failed' : 'completed', l.note || ''])]), 'text/csv'); } });
  }
  $('#dKpis').innerHTML = `<div><dt>Deals to ${Y}</dt><dd class="num">${fmtN(upto.length)}<small>${dl.filter(l => l.y === Y).length} in ${Y}</small></dd></div>
  <div><dt>Disclosed value</dt><dd>${fmtB(totalV)}<small>completed deals only</small></dd></div>
  <div><dt>Biggest deal</dt><dd>${biggest ? fmtB(biggest.v) : '–'}<small>${biggest ? esc(biggest.s.name) + ' → ' + esc(biggest.t.name) + ' (' + biggest.y + ')' : ''}</small></dd></div>
  <div><dt>Cross-border</dt><dd>${upto.length ? Math.round(cross / upto.length * 100) : 0}%<small>${upto.length ? Math.round(stateLed / upto.length * 100) : 0}% led by states or state firms</small></dd></div>`;
  const byY = d3.rollup(dl, v => ({n:v.length, v:d3.sum(v.filter(l => l.flag === ''), l => l.v || 0)}), l => l.y);
  const yrs = d3.range(YMIN, YMAX + 1).map(y => ({y, n:(byY.get(y) || {}).n || 0, v:(byY.get(y) || {}).v || 0}));
  barYears('#cDeals', yrs, 'n', v => fmtN(v), (d) => `<b>${d.y}</b><br>${d.n} deals`);
  barYears('#cValue', yrs, 'v', v => fmtB(v), (d) => `<b>${d.y}</b><br>${d.v ? fmtB(d.v) : 'no disclosed value'}`);
  drawRace(); drawBig();
  const xs = links.filter(l => l.flag === 'X').sort((a, b) => b.y - a.y || (b.v || 0) - (a.v || 0));
  $('#xT').innerHTML = `<thead><tr><th>Year</th><th>Bidder → target</th><th class="n">Value</th></tr></thead><tbody>${xs.map(l => `<tr><td class="num">${l.y}</td><td><button class="lnk" data-node="${l.s.id}">${esc(l.s.name)}</button> → <button class="lnk" data-node="${l.t.id}">${esc(l.t.name)}</button><div class="muted">${esc(l.note)}</div></td><td class="n">${fmtB(l.v)}</td></tr>`).join('')}</tbody>`;
  const sw = []; nodes.forEach(n => { for (let i = 1; i < n.types.length; i++) { const a = CLASS_OF[n.types[i - 1][1]], b = CLASS_OF[n.types[i][1]]; if (a !== b && n.types[i][0] <= Y) sw.push({n, y:n.types[i][0], a, b}); } });
  sw.sort((a, b) => b.y - a.y);
  $('#swT').innerHTML = `<thead><tr><th>Year</th><th>Company</th><th>Switch</th></tr></thead><tbody>${sw.map(s => `<tr><td class="num">${s.y}</td><td><button class="lnk" data-node="${s.n.id}">${esc(s.n.name)}</button><div class="muted">${esc(COUNTRY[s.n.cc].name)}</div></td><td>${s.b === 'private' ? 'Privatised' : s.b === 'state' ? 'Nationalised / state-controlled' : 'Became government'}<div class="muted">${CLASS_LABEL[s.a]} → ${CLASS_LABEL[s.b]}</div></td></tr>`).join('')}</tbody>`;
}
function barYears(sel, data, key, fmt, tipFn) {
  if (isPhone()) data = data.filter(d => d.y >= 1975);          // a phone has room for fifty years
  const W = Math.max(300, Math.round(document.querySelector(sel).clientWidth) || 900), H = 230, m = {l:44, r:8, t:10, b:24};
  const x = d3.scaleBand().domain(data.map(d => d.y)).range([m.l, W - m.r]).paddingInner(.18);
  const mx = d3.max(data, d => d[key]) || 1, y = d3.scaleLinear().domain([0, mx]).nice(4).range([H - m.b, m.t]);
  const svg = d3.select(sel).selectAll('svg').data([0]).join('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img');
  svg.attr('aria-label', key === 'n' ? 'Deals per year bar chart' : 'Disclosed value per year bar chart');
  svg.selectAll('g.grid').data([0]).join('g').attr('class', 'grid').selectAll('line').data(y.ticks(4)).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', d => y(d)).attr('y2', d => y(d));
  svg.selectAll('g.ya').data([0]).join('g').attr('class', 'axis ya').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(6).tickFormat(v => key === 'v' ? (v >= 1000 ? '$' + (v / 1000) + 'T' : '$' + v + 'B') : v)).call(g => g.select('.domain').remove());
  svg.selectAll('g.xa').data([0]).join('g').attr('class', 'axis xa').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(data.map(d => d.y).filter(v => v % 10 === 0)).tickSize(0).tickPadding(7));
  svg.selectAll('rect.bar').data(data, d => d.y).join('rect').attr('class', d => 'bar' + (d.y === state.year ? ' on' : ''))
    .attr('x', d => x(d.y)).attr('width', x.bandwidth()).attr('y', d => y(d[key])).attr('height', d => Math.max(0, y(0) - y(d[key])))
    .attr('rx', Math.min(2, x.bandwidth() / 2)).style('cursor', 'pointer')
    .on('mousemove', (e, d) => showC(e, tipFn(d))).on('mouseleave', hideC).on('click', (e, d) => { stopPlay(); setYear(d.y); });
  // hit area for thin bars
  svg.selectAll('rect.hit').data(data, d => d.y).join('rect').attr('class', 'hit').attr('x', d => x(d.y) - 1).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b).attr('fill', 'transparent')
    .on('mousemove', (e, d) => showC(e, tipFn(d))).on('mouseleave', hideC).on('click', (e, d) => { stopPlay(); setYear(d.y); });
}
function drawRace() {
  const Y = state.year, metric = state.raceMetric;
  const owners = new Map();
  links.forEach(l => { if (l.flag === 'X' || !linkPassesFilter(l)) return; const o = l.s;
    if (metric === 'value') { if (isDeal(l) && l.flag === '' && l.y <= Y && l.v) owners.set(o, (owners.get(o) || 0) + l.v); }
    else if (HOLD.has(l.k) && activeAt(l, Y) && !ghostAt(l.t, Y) && alive(o, Y)) owners.set(o, (owners.get(o) || 0) + 1); });
  const data = [...owners].map(([n, v]) => ({n, v})).sort((a, b) => b.v - a.v).slice(0, 12);
  $('#raceSub').textContent = metric === 'value' ? `Top 12 buyers and investors by total disclosed money put into deals up to ${Y}.` : `Top 12 by the number of companies they own stakes in during ${Y}.`;
  const W = Math.max(320, Math.round($('#cRace').clientWidth) || 900), rowH = 30, H = Math.max(1, data.length) * rowH + 8, m = {l:Math.min(210, Math.round(W * .4)), r:66};
  const maxCh = Math.floor((m.l - 14) / 6.6);
  const svg = d3.select('#cRace').selectAll('svg').data([0]).join('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('class', 'race').attr('role', 'img').attr('aria-label', 'Empire race bar chart');
  const x = d3.scaleLinear().domain([0, d3.max(data, d => d.v) || 1]).range([0, W - m.l - m.r]);
  const dur = REDUCED ? 0 : 550;
  const g = svg.selectAll('g.row').data(data, d => d.n.id);
  const ge = g.enter().append('g').attr('class', 'row').attr('transform', (d, i) => `translate(0,${H})`).style('opacity', 0);
  ge.append('text').attr('class', 'nm').attr('y', rowH / 2).attr('dy', '.35em').attr('text-anchor', 'end');
  ge.append('rect').attr('y', 6).attr('height', rowH - 12).attr('rx', 3);
  ge.append('text').attr('class', 'val').attr('y', rowH / 2).attr('dy', '.35em');
  const gm = ge.merge(g);
  gm.transition().duration(dur).attr('transform', (d, i) => `translate(0,${i * rowH})`).style('opacity', 1);
  gm.select('text.nm').attr('x', m.l - 10).text(d => d.n.name.length > maxCh ? d.n.name.slice(0, maxCh - 1) + '…' : d.n.name)
    .each(function (d) { if (!this.getComputedTextLength) return; let s = d.n.name.slice(0, maxCh); while (s.length > 4 && this.getComputedTextLength() > m.l - 14) { s = s.slice(0, -1); this.textContent = s.trimEnd() + '…'; } });
  ge.append('title'); gm.select('title').text(d => d.n.name + ': ' + (metric === 'value' ? fmtB(d.v) : d.v + ' holdings'));
  gm.select('rect').attr('x', m.l);
  gm.select('rect').style('fill', d => handFill(whoOf(d.n, Y).k)).transition().duration(dur).attr('width', d => Math.max(2, x(d.v)));
  gm.select('text.val').text(d => metric === 'value' ? fmtB(d.v) : d.v).transition().duration(dur).attr('x', d => m.l + Math.max(2, x(d.v)) + 6);
  gm.style('cursor', 'pointer').on('click', (e, d) => select(d.n, {center:true, scroll:true}));
  g.exit().transition().duration(dur).style('opacity', 0).remove();
}
function drawBig() {
  const Y = state.year, s = state.dealSort;
  const rows = links.filter(l => isDeal(l) && l.flag !== 'X' && l.v != null && l.y <= Y && linkPassesFilter(l)).sort((a, b) => b.v - a.v).slice(0, 40);
  const key = {v:l => l.v, y:l => l.y, s:l => l.s.name, t:l => l.t.name, k:l => l.k}[s.k] || (l => l.v);
  rows.sort((a, b) => { const A = key(a), B = key(b); return (A > B ? 1 : A < B ? -1 : 0) * s.dir; });
  $('#bigH').textContent = `Biggest deals up to ${Y}`;
  const th = (k, l, cls) => `<th${cls ? ' class="' + cls + '"' : ''}><button data-sort="${k}">${l}${s.k === k ? (s.dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`;
  $('#bigT').innerHTML = `<thead><tr>${th('y', 'Year')}${th('s', 'Buyer / investor')}${th('t', 'Target')}${th('k', 'Type')}<th class="n">Stake</th>${th('v', 'Value', 'n')}</tr></thead><tbody>${rows.map(l => `<tr><td class="num">${l.y}</td><td><button class="lnk" data-node="${l.s.id}">${esc(l.s.name)}</button></td><td><button class="lnk" data-node="${l.t.id}">${esc(l.t.name)}</button><div class="muted">${esc(l.note)}</div></td><td>${KIND[l.k].label}${l.flag === 'P' ? ' <span class="muted">(pending)</span>' : ''}</td><td class="n">${fmtP(l.p)}</td><td class="n">${fmtB(l.v)}</td></tr>`).join('')}</tbody>`;
}

// ---------- empires ----------
// Groups = everything whose ultimate controller is the same family, state, fund or company (see build/engine.js).
const EMP = {metric:'n', kind:'all', root:null};
const EMP_METRICS = [['mv', 'Listed value'], ['own', 'Stakes worth'], ['rev', 'Revenue'], ['n', 'Companies'], ['cc', 'Countries']];
const EMP_KINDS = [['all', 'All'], ['fam', 'Families & founders'], ['state', 'States'], ['corp', 'Companies & funds']];
const EMP_TEXT = {mv:'Combined market value of the listed companies it controls, each counted in full', own:'Its stakes × market value, looking through unlisted holding companies', rev:'Revenue of the companies it controls, each counted once', n:'Companies it controls, directly or through others', cc:'Countries where it controls companies'};
function empireRows(Y) {
  return ENG.roots(Y).filter(g => g.members.length).map(g => ({g, n:g.root, mv:g.mv, own:ENG.ownedValue(g.root, Y).total, rev:g.rev, cnt:g.members.length, cc:g.countries.size, kind:groupKind(g.root, Y)}));
}
const empVal = (r, m) => m === 'mv' ? r.mv : m === 'own' ? r.own : m === 'rev' ? r.rev : m === 'n' ? r.cnt : r.cc;
const empFmt = (v, m) => m === 'n' || m === 'cc' ? fmtN(v) : fmtB(v) || '–';
function renderEmpires() {
  const el = $('#tab-empires'), Y = state.year;
  if (!el.dataset.init) {
    el.dataset.init = 1;
    el.innerHTML = `<p class="sub" style="color:var(--ink-2);margin:0 0 14px;max-width:80ch">Each company is traced up its chain of controlling owners to whoever sits at the top. Control means a majority of the votes, a takeover, or a block large enough to decide: 30%, or 20% for a founder, promoter, joint-venture partner or allied holders.</p>
    <dl class="kpis" id="empKpis"></dl>
    <div class="emp-grid">
      <div class="card"><div class="cardhead"><div><h3 id="empRankH">Biggest groups</h3><p class="sub" id="empRankSub"></p></div><button class="btn ghost sm" data-dl="emp">CSV</button></div>
        <div class="segl" id="empMetric" aria-label="Rank by">${EMP_METRICS.map(([k, l]) => `<button data-m="${k}" aria-pressed="${k === EMP.metric}">${l}</button>`).join('')}</div>
        <div class="gfilters" id="empKind" style="margin:10px 0 6px">${EMP_KINDS.map(([k, l]) => `<button class="fchip" data-k="${k}" aria-pressed="${k === EMP.kind}">${l}</button>`).join('')}</div>
        <ol class="rankbars" id="empRank"></ol></div>
      <div class="card" id="empTreeCard"><div class="cardhead"><div><h3 id="empTreeH">Group tree</h3><p class="sub" id="empTreeSub"></p></div>
        <label class="chk" style="display:flex;gap:6px;align-items:center;font-size:13px;color:var(--ink-2)">Show the group of <input class="lfield" id="empPick" data-ac="node" placeholder="family, state or company" autocomplete="off" style="width:200px"></label></div>
        <div class="ctlrow"><button class="btn ghost sm" data-tree="open">Expand all</button><button class="btn ghost sm" data-tree="close">Collapse</button><button class="btn ghost sm" data-tree="atlas">Show on the atlas</button><button class="btn ghost sm" data-dl="tree">CSV</button></div>
        <div class="treeout" id="empTree"></div>
        <h3 style="margin-top:16px">Stakes outside its control</h3><p class="sub">Effective stakes of 1% or more, through all ownership paths.</p><ul class="minorlist" id="empMinor"></ul></div>
    </div>
    <div class="grid2" style="margin-top:16px">
      <div class="card chart"><h3>Votes versus shares</h3><p class="sub">Dual-class shares and holding structures that give an owner far more votes than its economic stake. Hollow dot: share of the equity; filled dot: share of the votes.</p><div id="empDmb"></div></div>
      <div class="card"><h3>Longest chains of control</h3><p class="sub" id="empChainSub"></p><ol class="chains" id="empChains"></ol></div>
    </div>`;
    $('#empMetric').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; EMP.metric = b.dataset.m; $$('#empMetric [data-m]').forEach(x => x.setAttribute('aria-pressed', x === b)); renderEmpires(); });
    $('#empKind').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; EMP.kind = b.dataset.k; $$('#empKind [data-k]').forEach(x => x.setAttribute('aria-pressed', x === b)); renderEmpires(); });
    $('#empPick').addEventListener('change', e => { const n = findNode(e.target.value); if (n) { EMP.root = topOf(n); e.target.value = ''; renderEmpires(); writeHashSoon(); } });
    el.addEventListener('click', e => {
      const r = e.target.closest('[data-root]'); if (r) { EMP.root = byId.get(r.dataset.root); renderEmpTree(); markEmpRank(); writeHashSoon(); if (innerWidth < 1000) $('#empTreeCard').scrollIntoView({behavior:REDUCED ? 'auto' : 'smooth', block:'start'}); return; }
      const t = e.target.closest('[data-tree]'); if (t) { const a = t.dataset.tree; if (a === 'atlas') { const g = ENG.group(EMP.root, state.year); showGroupOnAtlas(EMP.root, g); } else $$('#empTree details').forEach(d => { d.open = a === 'open'; }); return; }
      const d = e.target.closest('[data-dl]'); if (d) { d.dataset.dl === 'emp' ? dlEmpires() : dlTree(); return; }
      const nb = e.target.closest('[data-node]'); if (nb) { e.preventDefault(); select(byId.get(nb.dataset.node), {center:true, scroll:true}); }
    });
  }
  const rows = empireRows(Y);
  // headline figures: share of tracked company revenue by who ultimately controls it
  const S = ENG.solve(Y), hR = {}; let tot = 0;
  S.live.forEach(n => { if (!isCompany(n) || consolidatedInto(n)) return; const r = ENG.revenue(n); if (!r) return; tot += r; tally(hR, whoOf(n, Y).k, r); });
  const st = hR.state || 0, fam = hR.fam || 0, wide = hR.wide || 0;
  const big = rows.slice().sort((a, b) => b.mv - a.mv)[0];
  $('#empKpis').innerHTML = `<div><dt>Control groups in ${Y}</dt><dd>${fmtN(rows.length)}<small>${fmtN(rows.filter(r => r.cnt >= 5).length)} control five or more companies</small></dd></div>
  <div><dt>Largest by listed value</dt><dd>${big ? fmtB(big.mv) : '–'}<small>${big ? esc(big.n.name) : ''}</small></dd></div>
  <div><dt>In state hands</dt><dd>${tot ? Math.round(st / tot * 100) + '%' : '–'}<small>of the revenue tracked here</small></dd></div>
  <div><dt>In family or founder hands</dt><dd>${tot ? Math.round(fam / tot * 100) + '%' : '–'}<small>${tot ? Math.round(wide / tot * 100) + '% has no controlling owner' : ''}</small></dd></div>`;
  const m = EMP.metric, list = rows.filter(r => EMP.kind === 'all' || r.kind === EMP.kind).filter(r => empVal(r, m) > 0).sort((a, b) => empVal(b, m) - empVal(a, m) || b.cnt - a.cnt).slice(0, 25);
  EMP.list = list;
  $('#empRankH').textContent = `Biggest groups in ${Y}`;
  $('#empRankSub').textContent = EMP_TEXT[m] + '. Click one to open its tree.';
  const mx = list.length ? empVal(list[0], m) : 1;
  $('#empRank').innerHTML = list.length ? list.map((r, i) => `<li><button data-root="${r.n.id}" aria-pressed="${EMP.root === r.n}"><span class="rk">${i + 1}</span><span class="nm2"><span class="odot" style="--c:${handVar(r.n, Y)}"></span><span>${esc(r.n.name)}</span></span><span class="v">${empFmt(empVal(r, m), m)}</span><span class="bar"><i style="width:${(empVal(r, m) / mx * 100).toFixed(1)}%;--c:${handVar(r.n, Y)}"></i></span><small>${r.cnt} compan${r.cnt === 1 ? 'y' : 'ies'} · ${r.cc} countr${r.cc === 1 ? 'y' : 'ies'} · ${esc(COUNTRY[r.n.cc].name)}</small></button></li>`).join('') : '<li class="empty">No groups in this view.</li>';
  if (!EMP.root || !alive(EMP.root, Y) || !S.groups.has(topOf(EMP.root))) EMP.root = list[0] ? list[0].n : null;
  else EMP.root = topOf(EMP.root);
  renderEmpTree(); drawDumbbell(); drawChains();
}
// The top of whatever group n belongs to (n itself if it controls others and nobody controls it).
function topOf(n) { const r = ENG.ultimate(n, state.year); return r; }
function markEmpRank() { $$('#empRank [data-root]').forEach(b => b.setAttribute('aria-pressed', EMP.root && b.dataset.root === EMP.root.id)); }
function renderEmpTree() {
  const Y = state.year, root = EMP.root, box = $('#empTree');
  if (!root) { box.innerHTML = '<p class="empty">Pick a group.</p>'; $('#empMinor').innerHTML = ''; return; }
  const S = ENG.solve(Y), g = ENG.group(root, Y), eff = ENG.effectiveFrom(root, Y), ov = ENG.ownedValue(root, Y);
  const kids = new Map(); g.members.forEach(n => { const p = S.ctrl.get(n); if (!kids.has(p)) kids.set(p, []); kids.get(p).push(n); });
  const weight = n => ENG.revenue(n) + (ENG.price(n) || 0) * .3 + n.tier * .01;
  kids.forEach(a => a.sort((x, y) => weight(y) - weight(x) || x.name.localeCompare(y.name)));
  $('#empTreeH').textContent = root.name;
  $('#empTreeSub').innerHTML = `${esc(TYPE_LABEL[typeAt(root, Y)])} · ${esc(COUNTRY[root.cc].name)}. Controls ${g.members.length} compan${g.members.length === 1 ? 'y' : 'ies'} in ${g.countries.size} countr${g.countries.size === 1 ? 'y' : 'ies'} and ${g.industries.size} industr${g.industries.size === 1 ? 'y' : 'ies'}, up to ${g.depth} level${g.depth === 1 ? '' : 's'} down${g.rev ? `; revenue ${fmtB(g.rev)}` : ''}${g.mv ? `; listed value ${fmtB(g.mv)}` : ''}${ov.total ? `; its stakes are worth ${fmtB(ov.total)}` : ''}.`;
  let count = 0; const openTo = g.members.length <= 60 ? 2 : 1;
  const node = (n, depth) => {
    const d = S.dec.get(n), ks = kids.get(n) || [], f = FIN[n.id], e = eff.get(n); count++;
    const meta = n === root ? '' : [d && d.pct != null ? pctTxt(d.pct) : '', d ? HOW_SHORT[d.how] : '', e != null && d && Math.abs(e * 100 - (d.pct || 0)) > .5 ? 'effective ' + effTxt(e) : ''].filter(Boolean).join(' · ');
    const fig = f && !f.w ? [f.r ? 'revenue ' + fmtB(f.r) : '', f.m != null ? 'value ' + fmtB(f.m) : f.v != null ? 'valued ' + fmtB(f.v) : ''].filter(Boolean).join(' · ') : f && f.w ? 'reported inside its parent' : '';
    const row = `<span class="tw" aria-hidden="true">▸</span><span class="nmw"><button class="lnk" data-node="${n.id}"><span class="odot" style="--c:${handVar(n, Y)}"></span>${esc(n.name)}</button>${n.cc !== root.cc ? `<span class="badge">${esc(COUNTRY[n.cc].name)}</span>` : ''}${d && d.how === 'votes' ? '<span class="badge acc">votes</span>' : ''}</span><span class="meta2">${meta}</span><span class="sub2">${esc(IND[n.ind])}${fig ? ' · ' + fig : ''}${ks.length ? ` · controls ${ks.length}` : ''}</span>`;
    if (!ks.length) return `<li class="leaf"><div class="row">${row}</div></li>`;
    return `<li><details${depth < openTo ? ' open' : ''}><summary class="row">${row}</summary><ul>${ks.map(k => node(k, depth + 1)).join('')}</ul></details></li>`;
  };
  box.innerHTML = `<ul class="tree">${node(root, 0)}</ul>${g.joint.length ? `<p class="sub" style="margin:10px 0 0">Joint control with another group: ${g.joint.map(n => `<button class="lnk" data-node="${n.id}">${esc(n.name)}</button>`).join(', ')}.</p>` : ''}`;
  const inG = new Set([root, ...g.members]);
  const minor = [...eff].filter(([t, f]) => !inG.has(t) && f >= .01).map(([t, f]) => ({t, f, v:(ENG.price(t) || 0) * f})).sort((a, b) => b.v - a.v || b.f - a.f).slice(0, 18);
  $('#empMinor').innerHTML = minor.length ? minor.map(x => `<li><button class="lnk" data-node="${x.t.id}">${esc(x.t.name)}</button><span>${effTxt(x.f)}${x.v ? ' · ' + fmtB(x.v) : ''}</span></li>`).join('') : '<li class="empty" style="border:0">None recorded.</li>';
  markEmpRank();
}
function showGroupOnAtlas(root, g) {
  stopPlay(); exitStory(); state.path = {nodes:[root, ...g.members], links:g.members.map(n => { const p = ENG.solve(state.year).ctrl.get(n); return n.inn.find(l => l.s === p && activeAt(l, state.year)); }).filter(Boolean)};
  state.selected = null; refresh(); showNet();
  setTimeout(() => fitTo(state.path.nodes.filter(n => n.x != null && vis.show.has(n)), 60, 700), 300);
}
// Dumbbell: equity stake against voting power.
function drawDumbbell() {
  const box = $('#empDmb'), Y = state.year;
  const rows = []; const seen = new Set();
  links.forEach(l => { if (typeof l.vt !== 'number' || l.p == null || !activeAt(l, Y) || l.flag || l.vt - l.p < 5 || seen.has(l.s.id + l.t.id)) return; seen.add(l.s.id + l.t.id); rows.push(l); });
  rows.sort((a, b) => (b.vt - b.p) - (a.vt - a.p));
  if (!rows.length) { box.innerHTML = '<p class="empty">None recorded for this year.</p>'; return; }
  const W = Math.max(320, Math.round(box.clientWidth) || 560), narrow = W < 520, ml = narrow ? 8 : Math.min(250, W * .42), rh = narrow ? 44 : 30, H = rows.length * rh + 26, x = d3.scaleLinear().domain([0, 100]).range([narrow ? 8 : ml, W - 46]);
  const fit = (t, px) => { const n = Math.floor(px / 6.6); return t.length > n ? t.slice(0, Math.max(4, n - 1)) + '…' : t; };
  let h = `<svg class="dmb" viewBox="0 0 ${W} ${H}" role="img" aria-label="Equity stake against voting power for ${rows.length} owners">`;
  [0, 25, 50, 75, 100].forEach(t => { h += `<line x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 20}" style="stroke:var(--line);stroke-width:1${t === 50 ? ';stroke:var(--line-strong);stroke-dasharray:3 3' : ''}"/><text class="sm" x="${x(t)}" y="${H - 6}" text-anchor="middle">${t}%</text>`; });
  rows.forEach((l, i) => { const y = i * rh + (narrow ? 28 : 15), a = x(l.p), b = x(l.vt), lab = `${l.s.name} → ${l.t.name}`;
    h += narrow ? `<text class="lab" x="${x(0)}" y="${y - 12}">${esc(fit(lab, W - 20))}<title>${esc(lab)}</title></text>` : `<text class="lab" x="${ml - 12}" y="${y}" dy=".35em" text-anchor="end">${esc(fit(lab, ml - 16))}<title>${esc(lab)}</title></text>`;
    h += `<line x1="${a}" x2="${b}" y1="${y}" y2="${y}" style="stroke:var(--ink-2);stroke-width:2"/><circle cx="${a}" cy="${y}" r="5" style="fill:var(--surface);stroke:var(--ink-2);stroke-width:2"><title>${esc(lab)}: ${pctTxt(l.p)} of the equity</title></circle><circle cx="${b}" cy="${y}" r="6" style="fill:var(--accent);stroke:var(--surface);stroke-width:1.5"><title>${esc(lab)}: ${pctTxt(l.vt)} of the votes</title></circle><text class="v" x="${b + 9}" y="${y}" dy=".35em">${pctTxt(l.vt)}</text>`; });
  box.innerHTML = h + '</svg>';
}
function drawChains() {
  const Y = state.year, S = ENG.solve(Y);
  const arr = S.live.filter(n => isCompany(n)).map(n => ({n, ch:ENG.chain(n, Y)})).filter(x => x.ch.length >= 4).sort((a, b) => b.ch.length - a.ch.length || (ENG.revenue(b.n) - ENG.revenue(a.n))).slice(0, 9);
  $('#empChainSub').textContent = `Companies at the bottom of the deepest control chains in ${Y}, read from the company up to its ultimate controller.`;
  $('#empChains').innerHTML = arr.length ? arr.map(x => `<li>${x.ch.map(n => `<button class="lnk" data-node="${n.id}">${esc(n.name)}</button>`).join('<span class="arr">←</span>')}</li>`).join('') : '<li class="empty">No chains of four or more in this year.</li>';
}
function dlEmpires() {
  const Y = state.year, rows = empireRows(Y).sort((a, b) => b.mv - a.mv);
  saveFile(`ownership-groups-${Y}.csv`, toCSV([['Group head', 'Type', 'Country', 'Companies controlled', 'Countries', 'Listed value US$bn', 'Stakes worth US$bn', 'Revenue US$bn'], ...rows.map(r => [r.n.name, TYPE_LABEL[typeAt(r.n, Y)], COUNTRY[r.n.cc].name, r.cnt, r.cc, r2(r.mv), r2(r.own), r2(r.rev)])]), 'text/csv');
}
function dlTree() {
  const Y = state.year, root = EMP.root; if (!root) return;
  const S = ENG.solve(Y), g = ENG.group(root, Y), eff = ENG.effectiveFrom(root, Y);
  const rows = [root, ...g.members].map(n => { const d = S.dec.get(n), p = S.ctrl.get(n), f = FIN[n.id] || {};
    return [n.name, COUNTRY[n.cc].name, IND[n.ind], n === root ? '' : p ? p.name : '', d && n !== root ? HOW[d.how] : 'Group head', d && d.pct != null && n !== root ? r2(d.pct) : '', n === root ? '' : eff.has(n) ? r2(eff.get(n) * 100) : '', f.r != null && !f.w ? r2(f.r) : '', f.m != null ? r2(f.m) : ''];
  });
  saveFile(`group-${root.id}-${Y}.csv`, toCSV([['Name', 'Country', 'Industry', 'Controlled by', 'How', 'Controlling stake %', `Effective stake of ${root.name} %`, 'Revenue US$bn', 'Market value US$bn'], ...rows]), 'text/csv');
}

// ---------- power & flows ----------
const PWR = {chordBy:'n', reg:'IN', econBy:'r', alvBy:'n', alvSel:null};
const REG_SHORT = {IN:'India', EU:'Europe', NA:'North America', EA:'China & East Asia', ME:'Middle East & Africa', SE:'SE Asia & Oceania', LA:'Latin America'};
const REG_TINY = {IN:'India', EU:'Europe', NA:'N. America', EA:'E. Asia', ME:'M. East & Africa', SE:'SE Asia & Oc.', LA:'Lat. America'};
function renderPower() {
  const el = $('#tab-power'), Y = state.year;
  if (!el.dataset.init) {
    el.dataset.init = 1;
    el.innerHTML = `<p class="sub" style="color:var(--ink-2);margin:0 0 14px;max-width:80ch">The network as a whole: who gains most from owning others, who links otherwise separate parts of it, where capital crosses borders and industries, and who ends up controlling each country's companies. Everything follows the timeline year and uses the links active in it.</p>
    <div class="lbgrid" id="pwLB" style="margin-top:0"></div>
    <div class="grid2" style="margin-top:16px">
      <div class="card chart"><div class="cardhead"><div><h3>Cross-border ownership</h3><p class="sub" id="chSub"></p></div><div class="segl" id="chBy"><button data-v="n" aria-pressed="true">Holdings</button><button data-v="v" aria-pressed="false">Stake value</button></div></div>
        <div class="regchips gfilters" id="chReg"></div><div id="chord"></div>
        <div class="mlegend"><span><i class="swatch" style="background:var(--tie-out)"></i>The selected region owns more there</span><span><i class="swatch" style="background:var(--tie-in)"></i>That region owns more in the selected one</span></div>
        <div class="scrollx"><table class="tablemini" id="chTable"></table></div>
        <div class="dlrow"><button class="btn ghost sm" data-png="chord">Save image</button></div></div>
      <div class="card chart"><div class="cardhead"><div><h3>Who controls each economy</h3><p class="sub" id="ecSub"></p></div><div class="segl" id="ecBy"><button data-v="r" aria-pressed="true">Revenue</button><button data-v="n" aria-pressed="false">Companies</button></div></div>
        <div class="mlegend" id="ecLeg"></div><div id="econ"></div><div class="dlrow"><button class="btn ghost sm" data-png="econ">Save image</button><button class="btn ghost sm" data-dl="econ">CSV</button></div></div>
    </div>
    <div class="card chart" style="margin-top:16px"><div class="cardhead"><div><h3>Which industries own which</h3><p class="sub" id="alvSub"></p></div><div class="segl" id="alvBy"><button data-v="n" aria-pressed="true">Holdings</button><button data-v="v" aria-pressed="false">Deal value</button></div></div>
      <div class="scrollx"><div id="alv"></div></div><div class="dlrow"><button class="btn ghost sm" data-png="alv">Save image</button></div></div>`;
    const seg = (id, key, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; PWR[key] = b.dataset.v; $$(id + ' [data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); fn(); });
    seg('#chBy', 'chordBy', drawChord); seg('#ecBy', 'econBy', drawEcon); seg('#alvBy', 'alvBy', () => { PWR.alvSel = null; drawAlluvial(); });
    $('#chReg').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; PWR.reg = PWR.reg === b.dataset.r ? '' : b.dataset.r; drawChord(); });
    el.addEventListener('click', e => {
      const p = e.target.closest('[data-png]'); if (p) { const svg = $('#' + p.dataset.png + ' svg'); if (svg) svgToPng(svg, `${p.dataset.png === 'chord' ? 'cross-border-ownership' : p.dataset.png === 'econ' ? 'who-controls-each-economy' : 'industry-ownership-flows'}-${state.year}.png`); return; }
      const d = e.target.closest('[data-dl]'); if (d && d.dataset.dl === 'econ') { dlEcon(); return; }
      const nb = e.target.closest('[data-node]'); if (nb) { select(byId.get(nb.dataset.node), {center:true, scroll:true}); return; }
      const cc = e.target.closest('[data-cc]'); if (cc) { state.filters.cc = cc.dataset.cc; state.filters.region = ''; fillSelects(); refresh({fit:true}); showNet(); }
    });
  }
  drawPowerLists(); drawChord(); drawEcon(); drawAlluvial();
}
function drawPowerLists() {
  const Y = state.year, P = ENG.power(Y), B = ENG.brokers(Y), H = ENG.holdings(Y);
  const hold = [...H.hold].map(([n, a]) => ({n, c:a.length, cc:new Set(a.map(h => h.t.cc)).size})).sort((a, b) => b.c - a.c || b.cc - a.cc).slice(0, 12);
  const li = (n, v, sm, w) => `<li><button class="lnk" data-node="${n.id}">${esc(n.name)}</button><span class="v">${v}</span><small>${sm}</small><span class="bari"><i style="width:${Math.max(2, w).toFixed(1)}%"></i></span></li>`;
  $('#pwLB').innerHTML = `<div class="card lb"><h3>Network power</h3><p class="sub">An owner's own size plus a share of the power of everything it owns, in proportion to its stakes. Index: top = 100.</p><ol>${P.arr.slice(0, 12).map(x => li(x.n, x.idx.toFixed(1), `${esc(COUNTRY[x.n.cc].name)} · ${x.own > 0 && (x.s - x.own) / x.s < .995 ? Math.round((x.s - x.own) / x.s * 100) + '% from what it owns' : 'nearly all from what it owns'}`, x.idx)).join('')}</ol></div>
  <div class="card lb"><h3>Brokers</h3><p class="sub">Those that sit on the most shortest routes between others: remove them and the network falls apart fastest.</p><ol>${B.arr.slice(0, 12).map(x => li(x.n, x.idx.toFixed(1), `${esc(COUNTRY[x.n.cc].name)} · ${x.deg} direct link${x.deg === 1 ? '' : 's'}`, x.idx)).join('')}</ol></div>
  <div class="card lb"><h3>Most holdings</h3><p class="sub">Owners with the most companies in their portfolio in ${Y}, and how many countries those span.</p><ol>${hold.map(x => li(x.n, x.c, `${x.cc} countr${x.cc === 1 ? 'y' : 'ies'} · ${esc(TYPE_LABEL[typeAt(x.n, Y)])}`, x.c / hold[0].c * 100)).join('')}</ol></div>`;
}
// Region-to-region ownership matrix for active cross-border holdings.
function crossMatrix(Y, by) {
  const R = REGION_ORDER, ix = new Map(R.map((r, i) => [r, i])), m = R.map(() => R.map(() => 0)), inner = R.map(() => 0);
  ENG.holdings(Y).own.forEach(hs => hs.forEach(h => {
    if (h.s.cc === h.t.cc) return;
    const v = by === 'n' ? 1 : (h.p != null && ENG.price(h.t) != null ? h.p / 100 * ENG.price(h.t) : 0); if (!v) return;
    const a = ix.get(COUNTRY[h.s.cc].region), b = ix.get(COUNTRY[h.t.cc].region);
    if (a === b) inner[a] += v; else m[a][b] += v;
  }));
  return {R, m, inner};
}
function drawChord() {
  const box = $('#chord'), Y = state.year, by = PWR.chordBy, {R, m, inner} = crossMatrix(Y, by);
  const fmt = v => by === 'n' ? fmtN(Math.round(v)) : fmtB(v) || '$0';
  $('#chSub').textContent = by === 'n' ? `Active holdings in ${Y} where owner and owned sit in different regions. Pick a region to see where its money goes and where its owners come from.` : `Stakes in listed companies across regions in ${Y}, valued at today's market prices.`;
  $('#chReg').innerHTML = R.map(r => `<button class="fchip" data-r="${r}" aria-pressed="${PWR.reg === r}">${REG_SHORT[r]}</button>`).join('');
  const W = Math.max(300, Math.min(560, Math.round(box.clientWidth) || 520)), narrow = W < 420, H = W, rO = W / 2 - (narrow ? 66 : 84), rI = rO - 12;
  const LAB2 = {IN:['India'], EU:['Europe'], NA:['North', 'America'], EA:['China &', 'East Asia'], ME:['Middle East', '& Africa'], SE:['SE Asia &', 'Oceania'], LA:['Latin', 'America']};
  const chords = d3.chord().padAngle(.04).sortSubgroups(d3.descending)(m);
  const arc = d3.arc().innerRadius(rI).outerRadius(rO), rib = d3.ribbon().radius(rI - 1);
  const sel = PWR.reg ? R.indexOf(PWR.reg) : -1;
  const totOut = m.map(r => d3.sum(r)), totIn = R.map((_, j) => d3.sum(m, r => r[j]));
  let h = `<svg class="chord" viewBox="${-W / 2} ${-H / 2} ${W} ${H}" role="img" aria-label="Chord diagram of cross-border ownership between seven regions; the table below lists the figures"><g>`;
  chords.forEach(c => { const s = c.source.index, t = c.target.index; // d3.chord: source.value = m[s][t] (s owns in t)
    let fill = 'var(--ink-2)', op = sel < 0 ? .28 : .05;
    if (sel >= 0 && (s === sel || t === sel)) { const outOfSel = s === sel ? c.source.value : c.target.value, intoSel = s === sel ? c.target.value : c.source.value; fill = outOfSel >= intoSel ? 'var(--tie-out)' : 'var(--tie-in)'; op = .78; }
    h += `<path class="rib" d="${rib(c)}" data-s="${s}" data-t="${t}" style="fill:${fill};fill-opacity:${op}"></path>`; });
  h += '</g><g>';
  chords.groups.forEach(gp => { const i = gp.index, a = (gp.startAngle + gp.endAngle) / 2, on = i === sel;
    h += `<path class="arc" d="${arc(gp)}" data-g="${i}" style="fill:${on ? 'var(--accent)' : 'var(--ink-2)'}"><title>${REG_SHORT[R[i]]}: owns ${fmt(totOut[i])} abroad in other regions, owned from other regions ${fmt(totIn[i])}</title></path>`;
    const lr = rO + 8, x = Math.sin(a) * lr + (Math.sin(a) >= 0 ? 2 : -2), y = -Math.cos(a) * lr, anc = Math.sin(a) >= 0 ? 'start' : 'end', ln = LAB2[R[i]], lh = 13;
    const y0 = y + (Math.cos(a) > .4 ? -(ln.length - 1) * lh : Math.cos(a) < -.4 ? 4 : -(ln.length - 1) * lh / 2);
    h += `<text text-anchor="${anc}" style="font-weight:${on ? 700 : 500}">${ln.map((t, j) => `<tspan x="${x.toFixed(1)}" ${j ? `dy="${lh}"` : `y="${y0.toFixed(1)}" dy=".35em"`}>${esc(t)}</tspan>`).join('')}</text>`; });
  box.innerHTML = h + '</g></svg>';
  const svg = box.querySelector('svg');
  svg.addEventListener('mousemove', e => { const r = e.target.closest('.rib'), g = e.target.closest('.arc');
    if (r) { const s = +r.dataset.s, t = +r.dataset.t; showC(e, `<b>${REG_SHORT[R[s]]} ↔ ${REG_SHORT[R[t]]}</b><br>${REG_SHORT[R[s]]} owns ${fmt(m[s][t])} in ${REG_SHORT[R[t]]}<br>${REG_SHORT[R[t]]} owns ${fmt(m[t][s])} in ${REG_SHORT[R[s]]}`); }
    else if (g) { const i = +g.dataset.g; showC(e, `<b>${REG_SHORT[R[i]]}</b><br>Owns abroad: ${fmt(totOut[i])}<br>Owned from abroad: ${fmt(totIn[i])}<br>Within the region, across borders: ${fmt(inner[i])}`); } else hideC(); });
  svg.addEventListener('mouseleave', hideC);
  svg.addEventListener('click', e => { const g = e.target.closest('.arc'); if (g) { const r = R[+g.dataset.g]; PWR.reg = PWR.reg === r ? '' : r; drawChord(); } });
  $('#chTable').innerHTML = `<thead><tr><th>Region</th><th class="n">Owns in other regions</th><th class="n">Owned from other regions</th><th class="n">Across borders within it</th></tr></thead><tbody>${R.map((r, i) => `<tr><td>${REG_SHORT[r]}</td><td class="n">${fmt(totOut[i])}</td><td class="n">${fmt(totIn[i])}</td><td class="n">${fmt(inner[i])}</td></tr>`).join('')}</tbody>`;
}
const EC_LAB = {fam:'Families and founders', state:'States', corp:'Other companies', fund:'Investment funds'};
const EC_SEG = [['wide', 'No controlling owner', false], ...['fam', 'state', 'corp', 'fund'].flatMap(k => [[k + '-dom', EC_LAB[k] + ', domestic', false], [k + '-for', EC_LAB[k] + ', foreign', true]]), ['unk', 'Not recorded', false]];
const ecKey = (n, Y) => { const w = whoOf(n, Y), k = w.k === 'joint' ? 'corp' : w.k; return k === 'wide' || k === 'unk' ? k : k + (w.u && w.u.cc !== n.cc ? '-for' : '-dom'); };
function econData(Y, by) {
  const per = new Map();
  ENG.solve(Y).live.forEach(n => { if (!isCompany(n)) return; const w = by === 'r' ? (consolidatedInto(n) ? 0 : ENG.revenue(n)) : 1; if (!w) return;
    let o = per.get(n.cc); if (!o) { o = {cc:n.cc, tot:0, n:0, seg:{}, top:{}}; per.set(n.cc, o); }
    const c = ecKey(n, Y); o.tot += w; o.n++; o.seg[c] = (o.seg[c] || 0) + w;
    if (!o.top[c] || ENG.revenue(n) > ENG.revenue(o.top[c])) o.top[c] = n; });
  return [...per.values()].filter(o => o.n >= 6).sort((a, b) => b.tot - a.tot).slice(0, 18);
}
function drawEcon() {
  const box = $('#econ'), Y = state.year, by = PWR.econBy, rows = econData(Y, by);
  $('#ecSub').textContent = `Companies in each country by who ultimately controls them in ${Y}, ${by === 'r' ? 'weighted by revenue (each group counted once)' : 'by number of companies'}. The 18 countries with the most ${by === 'r' ? 'revenue' : 'companies'} in this dataset. Click a country to filter the atlas.`;
  $('#ecLeg').innerHTML = ['wide', 'fam', 'state', 'corp', 'fund', 'unk'].map(k => `<span>${sq(k)}${HANDS[k]}</span>`).join('') + '<span><i class="swatch" style="background:repeating-linear-gradient(45deg,var(--ink-2) 0 2px,transparent 2px 5px)"></i>Striped: the owner is from abroad</span>';
  const W = Math.max(320, Math.round(box.clientWidth) || 560), ml = W < 460 ? 92 : 118, rh = 24, H = rows.length * rh + 6, x = d3.scaleLinear().domain([0, 1]).range([ml, W - 8]);
  let h = `<svg class="econ" viewBox="0 0 ${W} ${H}" role="img" aria-label="Share of each country's companies by type of ultimate controller"><defs>${hatchDefs()}</defs>`;
  rows.forEach((o, i) => { const y = i * rh; let x0 = 0;
    h += `<text x="${ml - 8}" y="${y + rh / 2}" dy=".35em" text-anchor="end">${esc(COUNTRY[o.cc].name)}</text>`;
    EC_SEG.forEach(([k, l, hat]) => { const v = o.seg[k] || 0, kk = k.split('-')[0]; if (!v) return; const f = v / o.tot, a = x(x0), b = x(x0 + f);
      h += `<rect class="seg" data-cc="${o.cc}" data-k="${k}" x="${a.toFixed(1)}" y="${y + 4}" width="${Math.max(.5, b - a).toFixed(1)}" height="${rh - 8}" style="${hat ? `fill:url(#ec-h-${kk})` : handStyle(kk)}"></rect>`;
      if (b - a > 34) h += `<text class="pct" x="${(a + 4).toFixed(1)}" y="${y + rh / 2}" dy=".35em" style="fill:${kk === 'wide' || kk === 'unk' || hat ? 'var(--ink)' : '#fff'}">${Math.round(f * 100)}%</text>`;
      x0 += f; }); });
  box.innerHTML = h + '</svg>';
  const byCc = new Map(rows.map(o => [o.cc, o])), svg = box.querySelector('svg');
  svg.addEventListener('mousemove', e => { const r = e.target.closest('rect.seg'); if (!r) { hideC(); return; } const o = byCc.get(r.dataset.cc), k = r.dataset.k, seg = EC_SEG.find(s => s[0] === k), t = o.top[k];
    showC(e, `<b>${esc(COUNTRY[o.cc].name)}</b><br>${seg[1]}: ${Math.round(o.seg[k] / o.tot * 100)}%${by === 'r' ? ` (${fmtB(o.seg[k])})` : ` (${o.seg[k]} companies)`}${t ? `<br>Largest: ${esc(t.name)}${ENG.ultimate(t, Y) !== t ? ' ← ' + esc(ENG.ultimate(t, Y).name) : ''}` : ''}`); });
  svg.addEventListener('mouseleave', hideC);
}
function hatchDefs() { return ['fam', 'state', 'corp', 'fund'].map(k => [k, `var(--k-${k})`]).map(([k, c]) => `<pattern id="ec-h-${k}" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)"><rect width="5" height="5" style="fill:${c};fill-opacity:.28"/><rect width="2.2" height="5" style="fill:${c}"/></pattern>`).join(''); }
function dlEcon() {
  const Y = state.year, rows = econData(Y, PWR.econBy);
  saveFile(`who-controls-each-economy-${Y}.csv`, toCSV([['Country', PWR.econBy === 'r' ? 'Revenue tracked US$bn' : 'Companies', ...EC_SEG.map(s => s[1] + ' %')], ...rows.map(o => [COUNTRY[o.cc].name, PWR.econBy === 'r' ? r2(o.tot) : o.tot, ...EC_SEG.map(s => r2((o.seg[s[0]] || 0) / o.tot * 100))])]), 'text/csv');
}
// Alluvial: owner industry (left) to owned industry (right).
const indShort = k => { const t = IND_SHORT[k] || IND[k] || k; return (t.charAt(0) + t.slice(1).toLowerCase()).replace(/\bai\b/, 'AI'); };
function drawAlluvial() {
  const box = $('#alv'), Y = state.year, by = PWR.alvBy, flows = new Map();
  if (by === 'n') ENG.holdings(Y).own.forEach(hs => hs.forEach(h => { const k = h.s.ind + '>' + h.t.ind; flows.set(k, (flows.get(k) || 0) + 1); }));
  else links.forEach(l => { if (!isDeal(l) || l.flag || !l.v || l.y > Y) return; const k = l.s.ind + '>' + l.t.ind; flows.set(k, (flows.get(k) || 0) + l.v); });
  const tl = new Map(), tr = new Map(); flows.forEach((v, k) => { const [a, b] = k.split('>'); tl.set(a, (tl.get(a) || 0) + v); tr.set(b, (tr.get(b) || 0) + v); });
  const keep = (m, n) => { const top = [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]); return new Set(top); };
  const KL = keep(tl, 10), KR = keep(tr, 10), lk = i => KL.has(i) ? i : '_o', rk = i => KR.has(i) ? i : '_o';
  const agg = new Map(); flows.forEach((v, k) => { const [a, b] = k.split('>'), kk = lk(a) + '>' + rk(b); agg.set(kk, (agg.get(kk) || 0) + v); });
  const L = new Map(), Rr = new Map(); agg.forEach((v, k) => { const [a, b] = k.split('>'); L.set(a, (L.get(a) || 0) + v); Rr.set(b, (Rr.get(b) || 0) + v); });
  const order = m => [...m].sort((a, b) => (a[0] === '_o') - (b[0] === '_o') || b[1] - a[1]).map(x => x[0]);
  const lo = order(L), ro = order(Rr), tot = d3.sum([...L.values()]) || 1;
  const fmt = v => by === 'n' ? fmtN(Math.round(v)) : fmtB(v);
  const lab = k => k === '_o' ? 'Other industries' : indShort(k);
  $('#alvSub').textContent = by === 'n' ? `Active holdings in ${Y}, from the owner's industry (left) to the owned company's industry (right); the ten biggest on each side. Hover or tap an industry to follow it.` : `Disclosed deal value up to ${Y}, from the buyer's industry (left) to the target's (right).`;
  const longest = Math.max(...lo.concat(ro).map(key => (lab(key) + ' ' + fmt((L.get(key) || Rr.get(key) || 0))).length)), lw = Math.round(longest * 6.6 + 24);
  const W = Math.max(Math.round(box.parentNode.clientWidth) || 900, 2 * lw + 240); box.style.minWidth = W + 'px';
  const gap = 6, nw = 10, minH = 14, k = 24 * Math.max(lo.length, ro.length) / tot;
  const pos = (ord, m) => { let y = 10; const p = new Map(); ord.forEach(key => { const fh = m.get(key) * k, h = Math.max(minH, fh); p.set(key, {y, h, off:(h - fh) / 2}); y += h + gap; }); return {p, y}; };
  const QL = pos(lo, L), QR = pos(ro, Rr), PL = QL.p, PR = QR.p, H = Math.max(QL.y, QR.y) + 20, x0 = lw, x1 = W - lw;
  const sel = PWR.alvSel;
  let h = `<svg class="alv" viewBox="0 0 ${W} ${H}" role="img" aria-label="Flows of ownership between industries; hover an industry for details">`;
  const fl = [...agg].map(([kk, v]) => { const [a, b] = kk.split('>'); return {a, b, v}; }).sort((p, q) => lo.indexOf(p.a) - lo.indexOf(q.a) || ro.indexOf(p.b) - ro.indexOf(q.b));
  fl.forEach(f => { const A = PL.get(f.a), B = PR.get(f.b), th = f.v * k, ya = A.y + A.off + th / 2, yb = B.y + B.off + th / 2; A.off += th; B.off += th;
    const on = sel && (sel === 'L:' + f.a || sel === 'R:' + f.b), mx = (x0 + nw + x1) / 2;
    h += `<path class="fl" data-a="${f.a}" data-b="${f.b}" data-v="${f.v}" d="M${x0 + nw},${ya.toFixed(1)}C${mx},${ya.toFixed(1)} ${mx},${yb.toFixed(1)} ${x1},${yb.toFixed(1)}" style="stroke:${on ? 'var(--accent)' : 'var(--ink-2)'};stroke-width:${Math.max(1, th).toFixed(1)};stroke-opacity:${sel ? (on ? .62 : .07) : .2}"></path>`; });
  lo.forEach(key => { const p = PL.get(key), on = sel === 'L:' + key;
    h += `<rect class="nd" data-side="L" data-k="${key}" x="${x0}" y="${p.y.toFixed(1)}" width="${nw}" height="${Math.max(1, p.h).toFixed(1)}" style="fill:${on ? 'var(--accent)' : 'var(--ink)'}"></rect><text x="${x0 - 8}" y="${(p.y + p.h / 2).toFixed(1)}" dy=".35em" text-anchor="end" style="font-weight:${on ? 700 : 500}">${esc(lab(key))} <tspan class="val">${fmt(L.get(key))}</tspan></text>`; });
  ro.forEach(key => { const p = PR.get(key), on = sel === 'R:' + key;
    h += `<rect class="nd" data-side="R" data-k="${key}" x="${x1}" y="${p.y.toFixed(1)}" width="${nw}" height="${Math.max(1, p.h).toFixed(1)}" style="fill:${on ? 'var(--accent)' : 'var(--ink)'}"></rect><text x="${x1 + nw + 8}" y="${(p.y + p.h / 2).toFixed(1)}" dy=".35em" style="font-weight:${on ? 700 : 500}">${esc(lab(key))} <tspan class="val">${fmt(Rr.get(key))}</tspan></text>`; });
  h += `<text class="val" x="${x0 + nw / 2}" y="${H - 4}" text-anchor="middle">OWNER</text><text class="val" x="${x1 + nw / 2}" y="${H - 4}" text-anchor="middle">OWNED</text>`;
  box.innerHTML = h + '</svg>';
  const svg = box.querySelector('svg');
  const pick = e => { const r = e.target.closest('rect.nd'); return r ? r.dataset.side + ':' + r.dataset.k : null; };
  const apply = sel2 => { PWR.alvSel = sel2;
    svg.querySelectorAll('path.fl').forEach(p => { const on = sel2 && (sel2 === 'L:' + p.dataset.a || sel2 === 'R:' + p.dataset.b); p.style.stroke = on ? 'var(--accent)' : 'var(--ink-2)'; p.style.strokeOpacity = sel2 ? (on ? .62 : .07) : .2; });
    svg.querySelectorAll('rect.nd').forEach(r => { r.style.fill = sel2 === r.dataset.side + ':' + r.dataset.k ? 'var(--accent)' : 'var(--ink)'; }); };
  const hover = matchMedia('(hover:hover)').matches;
  svg.addEventListener('mousemove', e => { const p = e.target.closest('path.fl'); if (p) { showC(e, `<b>${esc(lab(p.dataset.a))} → ${esc(lab(p.dataset.b))}</b><br>${fmt(+p.dataset.v)}${by === 'n' ? ' holdings' : ' in deals'}`); return; }
    const k2 = pick(e); if (k2) { const [s2, k3] = k2.split(':'); showC(e, `<b>${esc(lab(k3))}</b><br>${s2 === 'L' ? 'As owner' : 'As owned'}: ${fmt((s2 === 'L' ? L : Rr).get(k3))}`); if (hover && PWR.alvSel !== k2) apply(k2); return; } hideC(); });
  svg.addEventListener('mouseleave', () => { hideC(); if (hover && PWR.alvSel) apply(null); });
  svg.addEventListener('click', e => { const k2 = pick(e); apply(k2 && PWR.alvSel !== k2 ? k2 : null); });
}

// ---------- compare ----------
const CMP = {ids:['tata_trusts', 'ambani_fam', 'adani_fam']};
function cmpAdd(id) { if (!byId.has(id)) return; if (!CMP.ids.includes(id)) { CMP.ids.push(id); if (CMP.ids.length > 4) CMP.ids.shift(); } if (state.tab === 'compare') renderCompare(); writeHashSoon(); }
function renderCompare() {
  const el = $('#tab-compare'), Y = state.year;
  if (!el.dataset.init) {
    el.dataset.init = 1;
    el.innerHTML = `<div class="cmpc"><div class="cmp-pick" id="cmpPick"></div>
      <form id="cmpForm" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><input class="lfield" id="cmpQ" data-ac="node" data-ac-go placeholder="Add a company or owner" autocomplete="off" style="flex:1 1 200px;max-width:360px;min-width:0"><button class="btn" type="submit">Add</button>
      <span class="examples" style="margin:0" id="cmpEx"><span class="eyebrow" style="align-self:center;margin-right:2px">Try</span><button type="button" data-set="tcs,infosys,hcltech,wipro">Indian IT</button><button type="button" data-set="gov_cn,gov_in,gov_sa,gov_us">States</button><button type="button" data-set="walton,ambani_fam,arnault,page_brin">Families</button><button type="button" data-set="lic,sbi,bajaj_life,hdfclife">Indian insurers &amp; SBI</button></span></form>
      <div class="scrollx" style="margin-top:14px"><table class="dt cmptable" id="cmpT"></table></div><p style="margin:12px 0 0"><button type="button" class="btn ghost sm" data-dl="cmp">Download as CSV</button></p></div>
      <div class="card chart" style="margin-top:16px"><h3>Holdings over time</h3><p class="sub">Companies held in each year, on the same scale.</p><div class="smgrid" id="cmpHold"></div></div>
      <div class="card chart" style="margin-top:16px"><h3>Money spent on deals</h3><p class="sub">Cumulative disclosed deal value, on the same scale.</p><div class="smgrid" id="cmpVal"></div></div>
      <div class="card" style="margin-top:16px"><h3>What they share</h3><p class="sub" id="cmpShareSub"></p><div id="cmpShare"></div></div>`;
    $('#cmpForm').addEventListener('submit', e => { e.preventDefault(); const n = findNode($('#cmpQ').value); if (n) { cmpAdd(n.id); $('#cmpQ').value = ''; renderCompare(); } });
    el.addEventListener('click', e => {
      const x = e.target.closest('[data-rm]'); if (x) { CMP.ids = CMP.ids.filter(i => i !== x.dataset.rm); renderCompare(); writeHashSoon(); return; }
      const st = e.target.closest('[data-set]'); if (st) { CMP.ids = st.dataset.set.split(',').filter(i => byId.has(i)); renderCompare(); writeHashSoon(); return; }
      const d = e.target.closest('[data-dl="cmp"]'); if (d) { dlCompare(); return; }
      const nb = e.target.closest('[data-node]'); if (nb) select(byId.get(nb.dataset.node), {center:true, scroll:true});
    });
  }
  const ns = CMP.ids.map(i => byId.get(i)).filter(Boolean);
  $('#cmpPick').innerHTML = ns.length ? ns.map(n => `<span class="cmp-chip"><span class="odot" style="--c:${handVar(n, Y)}"></span><span>${esc(n.name)}</span><button data-rm="${n.id}" aria-label="Remove ${esc(n.name)}">✕</button></span>`).join('') : '<span class="empty">Add something to compare.</span>';
  if (!ns.length) { $('#cmpT').innerHTML = ''; $('#cmpHold').innerHTML = ''; $('#cmpVal').innerHTML = ''; $('#cmpShare').innerHTML = ''; return; }
  const rows = cmpRows(ns, Y).filter(r => r.slice(1).some(v => v !== '' && v != null));
  $('#cmpT').innerHTML = `<thead><tr><th></th>${ns.map(n => `<th><button class="lnk" data-node="${n.id}" style="text-transform:none;letter-spacing:0;font-size:13.5px;font-family:var(--font-body)">${esc(n.name)}</button></th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><td class="lbl">${r[0]}</td>${r.slice(1).map(v => `<td>${v == null || v === '' ? '<span class="muted">–</span>' : v}</td>`).join('')}</tr>`).join('')}</tbody>`;
  const ser = ns.map(n => ({n, pts:series(n)}));
  const yMaxH = d3.max(ser, s => s.pts ? d3.max(s.pts, d => d.hold) : 0) || 1, yMaxV = d3.max(ser, s => s.pts ? d3.max(s.pts, d => d.val) : 0) || 1;
  $('#cmpHold').innerHTML = ser.map(s => `<div><h4>${esc(s.n.name)}</h4>${s.pts ? miniLine(s.pts, 'hold', yMaxH, v => fmtN(v), Y) : '<p class="empty">No holdings recorded.</p>'}</div>`).join('');
  $('#cmpVal').innerHTML = ser.map(s => `<div><h4>${esc(s.n.name)}</h4>${s.pts && d3.max(s.pts, d => d.val) > 0 ? miniLine(s.pts, 'val', yMaxV, fmtB, Y) : '<p class="empty">No disclosed deals.</p>'}</div>`).join('');
  // shared owners and holdings
  const H = ENG.holdings(Y), ownersOf = n => new Set((H.own.get(n) || []).map(h => h.s)), holdsOf = n => new Set((H.hold.get(n) || []).map(h => h.t));
  const shared = (fn) => { const cnt = new Map(); ns.forEach(n => fn(n).forEach(x => cnt.set(x, (cnt.get(x) || 0) + 1))); return [...cnt].filter(([x, c]) => c >= 2 && !ns.includes(x)).sort((a, b) => b[1] - a[1]).slice(0, 14); };
  const so = shared(ownersOf), sh = shared(holdsOf);
  $('#cmpShareSub').textContent = `Owners and holdings that two or more of them have in common in ${Y}.`;
  const lst = (arr, f) => arr.length ? `<ul class="minorlist">${arr.map(([x, c]) => `<li><button class="lnk" data-node="${x.id}">${esc(x.name)}</button><span>${f(x)}</span></li>`).join('')}</ul>` : '<p class="empty">None.</p>';
  $('#cmpShare').innerHTML = `<h3 style="font-size:15px;margin-top:4px">Common owners</h3>${lst(so, x => ns.filter(n => ownersOf(n).has(x)).map(n => esc(n.name.split(' ')[0])).join(' · '))}<h3 style="font-size:15px;margin-top:12px">Common holdings</h3>${lst(sh, x => ns.filter(n => holdsOf(n).has(x)).map(n => esc(n.name.split(' ')[0])).join(' · '))}`;
}
function controlLabel(n, Y) {
  const d = ENG.solve(Y).dec.get(n); if (!d) return alive(n, Y) ? '' : 'Not active in ' + Y;
  if (d.how !== 'none') return HOW[d.how];
  const t = typeAt(n, Y);
  return t === 'gov' ? 'Sovereign' : t === 'fam' ? 'Family or foundation; no outside owner' : t === 'psu' ? 'State-owned' : t === 'fund' ? 'Owned by its partners' : 'No recorded owner';
}
function cmpRows(ns, Y) {
  const S = ENG.solve(Y), P = ENG.power(Y), B = ENG.brokers(Y), H = ENG.holdings(Y);
  const f = n => FIN[n.id] || {};
  const top = n => { const r = ENG.ultimate(n, Y); return r === n ? '' : `<button class="lnk" data-node="${r.id}">${esc(r.name)}</button>`; };
  const g = n => S.groups.has(n) ? ENG.group(n, Y) : null;
  const deals = n => n.out.filter(l => isDeal(l) && l.flag !== 'X' && l.y <= Y);
  const big = n => deals(n).filter(l => l.v).sort((a, b) => b.v - a.v)[0];
  return [
    ['Type', ...ns.map(n => esc(TYPE_LABEL[typeAt(n, Y)]))],
    ['Country', ...ns.map(n => esc(COUNTRY[n.cc].name))],
    ['Industry', ...ns.map(n => esc(IND[n.ind]))],
    ['Founded', ...ns.map(n => (n.fu ? '–' : n.f) + (n.e ? ` (ended ${n.e})` : ''))],
    ['Control', ...ns.map(n => controlLabel(n, Y))],
    ['Ultimate controller', ...ns.map(top)],
    ['Owners', ...ns.map(n => (H.own.get(n) || []).length)],
    ['Holdings', ...ns.map(n => (H.hold.get(n) || []).length)],
    ['Companies it controls', ...ns.map(n => { const x = g(n); return x ? `${x.members.length} in ${x.countries.size} countr${x.countries.size === 1 ? 'y' : 'ies'}` : ''; })],
    ['Group revenue', ...ns.map(n => { const x = g(n); return x && x.rev ? fmtB(x.rev) : ''; })],
    ['Listed value it controls', ...ns.map(n => { const x = g(n); return x && x.mv ? fmtB(x.mv) : ''; })],
    ['Its stakes are worth', ...ns.map(n => { const v = ENG.ownedValue(n, Y).total; return v ? fmtB(v) : ''; })],
    ['Revenue', ...ns.map(n => f(n).r && !f(n).w ? fmtB(f(n).r) : '')],
    ['Profit or loss', ...ns.map(n => { const p = profitOf(f(n)); return p != null && !f(n).w ? (p < 0 ? '<span class="neg">▼ ' + fmtB(-p) + '</span>' : fmtB(p)) : ''; })],
    ['Market value', ...ns.map(n => f(n).m != null ? fmtB(f(n).m) : f(n).v != null ? fmtB(f(n).v) + ' <span class="muted">private</span>' : '')],
    ['Network power', ...ns.map(n => { const x = P.rank.get(n); return x ? `#${x.rank} · ${x.idx.toFixed(1)}` : ''; })],
    ['Broker rank', ...ns.map(n => { const x = B.rank.get(n); return x && x.b > 0 ? `#${x.rank}` : ''; })],
    ['Deals done', ...ns.map(n => deals(n).length || '')],
    ['Disclosed spending', ...ns.map(n => { const v = d3.sum(deals(n).filter(l => l.flag === ''), l => l.v || 0); return v ? fmtB(v) : ''; })],
    ['Biggest deal', ...ns.map(n => { const l = big(n); return l ? `${esc(l.t.name)} · ${fmtB(l.v)} (${l.y})` : ''; })],
  ];
}
function miniLine(pts, key, mx, fmt, Y) {
  const W = 260, Hh = 64, xs = d3.scaleLinear().domain([pts[0].y, YMAX]).range([2, W - 2]), ys = d3.scaleLinear().domain([0, mx]).range([Hh - 4, 4]);
  const line = d3.line().x(d => xs(d.y)).y(d => ys(d[key])).curve(key === 'hold' ? d3.curveStepAfter : d3.curveMonotoneX);
  const area = d3.area().x(d => xs(d.y)).y0(Hh - 4).y1(d => ys(d[key])).curve(key === 'hold' ? d3.curveStepAfter : d3.curveMonotoneX);
  const cur = pts.find(d => d.y === Y) || pts[pts.length - 1];
  return `<svg viewBox="0 0 ${W} ${Hh + 14}" role="img" aria-label="${key === 'hold' ? 'Holdings' : 'Cumulative spending'} over time"><line x1="0" x2="${W}" y1="${Hh - 4}" y2="${Hh - 4}" style="stroke:var(--line-strong)"/><path d="${area(pts)}" style="fill:var(--accent);fill-opacity:.12"/><path d="${line(pts)}" style="fill:none;stroke:var(--accent);stroke-width:2"/>${Y >= pts[0].y ? `<circle cx="${xs(Math.min(Y, YMAX))}" cy="${ys(cur[key])}" r="3.5" style="fill:var(--accent);stroke:var(--surface);stroke-width:1.5"/>` : ''}<text x="2" y="${Hh + 11}" style="fill:var(--muted);font:10px var(--font-mono)">${pts[0].y}</text><text x="${W - 2}" y="${Hh + 11}" text-anchor="end" style="fill:var(--muted);font:10px var(--font-mono)">${Y >= pts[0].y ? fmt(cur[key]) + ' in ' + Y : YMAX}</text></svg>`;
}
function dlCompare() {
  const Y = state.year, ns = CMP.ids.map(i => byId.get(i)).filter(Boolean); if (!ns.length) return;
  const strip = v => String(v == null ? '' : v).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  saveFile(`compare-${Y}.csv`, toCSV([['', ...ns.map(n => n.name)], ...cmpRows(ns, Y).map(r => r.map(strip))]), 'text/csv');
}

// ---------- maps ----------
// Geometry ships as TopoJSON (Natural Earth 1:10m, India's official boundaries) and is projected here.
// Headquarters: D.cities [key, name, cc, lat, lon, metro anchor, Indian state]; D.hq[i] = city index of node i.
const CITY = {};
D.cities.forEach(c => { CITY[c[0]] = {k:c[0], name:c[1], cc:c[2], lat:c[3], lon:c[4], m:c[5] || c[0], st:c[6] || ''}; });
nodes.forEach((n, i) => { const c = D.hq[i]; n.city = c >= 0 ? CITY[D.cities[c][0]] : null; });
const metroName = k => (D.metroNames && D.metroNames[k]) || (CITY[k] ? CITY[k].name : k);
const METRO_SHORT = {sanfrancisco:'San Francisco', washington:'Washington', dallas:'Dallas', minneapolis:'Minneapolis'};
const metroLabel = k => METRO_SHORT[k] || metroName(k);
const metroMembers = k => Object.values(CITY).filter(c => c.m === k && c.k !== k).map(c => c.name);
// Ownership for the maps: stakes, takeovers, funding and joint ventures with a known stake (a partnership such as
// SAIC with Volkswagen, recorded without a stake, is not ownership of the partner).
const OWNS = l => HOLD.has(l.k) && !(l.k === 'jv' && l.p == null);
const cv = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const mixC = (a, b, t) => d3.interpolateLab(cv(a), cv(b))(t);      // a colour between two of the theme's, t of the way

function topoFeatures(topo, name) {
  const T = topo.transform, sx = T.scale[0], sy = T.scale[1], tx = T.translate[0], ty = T.translate[1];
  const arcs = topo.__arcs || (topo.__arcs = topo.arcs.map(a => { let x = 0, y = 0; return a.map(p => { x += p[0]; y += p[1]; return [x * sx + tx, y * sy + ty]; }); }));
  const ring = r => { const pts = []; r.forEach((i, k) => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; for (let j = k ? 1 : 0; j < a.length; j++) pts.push(a[j]); }); while (pts.length < 4) pts.push(pts[0]); return pts; };
  const poly = p => p.map(ring);
  return topo.objects[name].geometries.filter(g => g.type === 'Polygon' || g.type === 'MultiPolygon')
    .map(g => ({type:'Feature', properties:g.properties || {}, geometry:{type:g.type, coordinates:g.type === 'Polygon' ? poly(g.arcs) : g.arcs.map(poly)}}));
}
// Arcs used by exactly `times` polygons of an object: 2 = shared borders, 1 = the outer edge.
function topoMesh(topo, name, times) {
  topoFeatures(topo, name); const arcs = topo.__arcs, cnt = new Map();
  const walk = a => Array.isArray(a) ? a.forEach(walk) : cnt.set(a < 0 ? ~a : a, (cnt.get(a < 0 ? ~a : a) || 0) + 1);
  topo.objects[name].geometries.forEach(g => walk(g.arcs || []));
  const lines = []; cnt.forEach((c, i) => { if (times === 1 ? c === 1 : c >= 2) lines.push(arcs[i]); });
  return {type:'MultiLineString', coordinates:lines};
}
const MAP = {w:960};
function worldGeo() {
  if (MAP.world) return MAP.world;
  const obj = Object.keys(D.geo.world.objects)[0], feats = topoFeatures(D.geo.world, obj), S = {type:'Sphere'};
  const proj = d3.geoNaturalEarth1().fitWidth(MAP.w - 8, S), b0 = d3.geoPath(proj).bounds(S), h = Math.ceil(b0[1][1] - b0[0][1]) + 8;
  proj.fitExtent([[4, 4], [MAP.w - 4, h - 4]], S);
  const path = d3.geoPath(proj);
  const countries = feats.map(f => { const cc = COUNTRY[f.properties.cc] ? f.properties.cc : ''; return {cc, name:f.properties.name || '', f, d:path(f), area:path.area(f)}; });
  const ccArea = {}; countries.forEach(c => { if (c.cc) ccArea[c.cc] = (ccArea[c.cc] || 0) + c.area; });
  const pts = {}; for (const cc of Object.keys(COUNTRY)) { const c = D.countries[cc], p = proj([c[3], c[4]]); pts[cc] = [p[0], p[1], !(ccArea[cc] > 6)]; }
  const cityPt = {}; for (const k in CITY) cityPt[k] = proj([CITY[k].lon, CITY[k].lat]);
  return MAP.world = {proj, path, h, countries, pts, cityPt, feats, sphere:path(S), grat:path(d3.geoGraticule10()), borders:path(topoMesh(D.geo.world, obj, 2))};
}
function indiaGeo() {
  if (MAP.india) return MAP.india;
  const st = topoFeatures(D.geo.india, 'states'), nb = topoFeatures(D.geo.india, 'neighbours'), W = 800, H = 880;
  const proj = d3.geoConicConformal().parallels([12, 28]).rotate([-80, 0]).fitExtent([[14, 14], [W - 14, H - 14]], {type:'FeatureCollection', features:st});
  const path = d3.geoPath(proj).digits(1);
  const states = st.map(f => ({st:f.properties.st, name:f.properties.name, d:path(f), c:path.centroid(f)}));
  const names = {}; states.forEach(s => { names[s.st] = s.name; });
  const cityPt = {}; for (const k in CITY) if (CITY[k].cc === 'IN') cityPt[k] = proj([CITY[k].lon, CITY[k].lat]);
  return MAP.india = {W, H, proj, path, states, names, nb:nb.map(f => ({name:f.properties.name, d:path(f)})), cityPt,
    inner:path(topoMesh(D.geo.india, 'states', 2)), outline:path(topoMesh(D.geo.india, 'states', 1))};
}

// ---------- aggregates ----------
const CITY_METRIC = {n:['Organisations', v => fmtN(v)], r:['Revenue', v => fmtB(v)], mv:['Market value', v => fmtB(v)]};
// Entities headquartered in each city (level 'city') or metro area (level 'metro'), for the year and atlas filters.
function cityAgg(Y, level, onlyIndia) {
  const m = new Map();
  for (const n of nodes) {
    if (!n.city || !alive(n, Y) || !passes(n, Y) || (onlyIndia && n.city.cc !== 'IN')) continue;
    const key = level === 'metro' ? n.city.m : n.city.k;
    let a = m.get(key); if (!a) { a = {key, n:0, r:0, mv:0, who:{n:{}, r:{}, mv:{}}, list:[]}; m.set(key, a); }
    const k = whoOf(n, Y).k; a.n++; tally(a.who.n, k, 1); a.list.push(n);
    const f = FIN[n.id]; if (f && !f.w && !consolidatedInto(n)) { if (f.r > 0) { a.r += f.r; tally(a.who.r, k, f.r); } if (f.m > 0) { a.mv += f.m; tally(a.who.mv, k, f.m); } }
  }
  return m;
}
// Active ownership links between cities (owner city -> owned city), skipping links inside one city.
function cityLinks(Y, level, keep) {
  const m = new Map(), fa = filterActive();
  for (const l of links) {
    if (!OWNS(l) || l.flag === 'X' || !activeAt(l, Y) || !alive(l.s, Y) || !alive(l.t, Y) || !l.s.city || !l.t.city) continue;
    if (fa && !(passes(l.s, Y) || passes(l.t, Y))) continue;
    if (keep && !keep(l)) continue;
    const a = level === 'metro' ? l.s.city.m : l.s.city.k, b = level === 'metro' ? l.t.city.m : l.t.city.k;
    if (a === b) continue;
    const key = a + '>' + b; let e = m.get(key); if (!e) { e = {a, b, n:0, who:{}, ls:[]}; m.set(key, e); }
    e.n++; tally(e.who, whoOf(l.s, Y).k, 1); e.ls.push(l);
  }
  return [...m.values()];
}
// A company's reach: what it holds directly, plus what the companies it controls (majority stakes, acquisitions,
// subsidiaries it founded, state takeovers) hold in turn, up to five levels down.
function reachOf(root, Y) {
  const live = l => OWNS(l) && l.flag !== 'X' && activeAt(l, Y) && alive(l.t, Y);
  const ctrl = new Map([[root, 0]]), q = [root];
  while (q.length) { const x = q.shift(), d = ctrl.get(x); if (d >= 5) continue;
    for (const l of x.out) if (live(l) && !ctrl.has(l.t) && (l.k === 'acq' || l.k === 'fnd' || l.k === 'gov' || (l.p != null && l.p >= 50))) { ctrl.set(l.t, d + 1); q.push(l.t); } }
  const held = new Map();
  for (const m of ctrl.keys()) for (const l of m.out) if (live(l) && l.t !== root && (!held.has(l.t) || m === root)) held.set(l.t, {via:m, l});
  return {ctrl, held};
}
function reachLinks(root, R) {
  const m = new Map(), add = (a, b, out, direct) => { if (!a || !b || a === b) return; const key = a + '>' + b + (out ? 'o' : 'i'); let e = m.get(key);
    if (!e) { e = {a, b, n:0, out, direct:false}; m.set(key, e); } e.n++; if (direct) e.direct = true; };
  const home = root.city ? root.city.m : '';
  R.held.forEach((h, t) => { if (t.city) add(home || (h.via.city && h.via.city.m), t.city.m, true, h.via === root); });
  root.inn.forEach(l => { if (OWNS(l) && l.flag !== 'X' && activeAt(l, state.year) && alive(l.s, state.year) && l.s.city) add(l.s.city.m, home, false, true); });
  return [...m.values()];
}
const aggVal = (a, k) => a ? a[k] || 0 : 0;
function bubR(maxR) { return (v, mx) => v > 0 ? Math.max(2.4, Math.sqrt(v / (mx || 1)) * maxR) : 0; }
function arcD(A, B, bend) { const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, k = d * (bend == null ? .22 : bend);
  const cx = (A[0] + B[0]) / 2 + dy / d * k, cy = (A[1] + B[1]) / 2 - dx / d * k; return `M${A[0].toFixed(1)},${A[1].toFixed(1)}Q${cx.toFixed(1)},${cy.toFixed(1)} ${B[0].toFixed(1)},${B[1].toFixed(1)}`; }
function entChips(list, Y, max) {
  const top = list.slice().sort((a, b) => (FIN[b.id] && FIN[b.id].r || 0) - (FIN[a.id] && FIN[a.id].r || 0) || b.tier - a.tier || a.name.localeCompare(b.name));
  return `<div class="ents">${top.slice(0, max).map(n => `<button data-node="${n.id}"><span class="odot" style="--c:${handVar(n, Y)}"></span>${esc(n.name)}</button>`).join('')}${top.length > max ? `<span class="muted" style="align-self:center;font-size:12.5px">+${top.length - max} more</span>` : ''}</div>`;
}

// ---------- zoom for the SVG maps ----------
// Pinch or Ctrl/⌘ + scroll zooms; one-finger drags scroll the page until the map is zoomed in.
function svgZoom(svgEl, gEl, w, h, maxK, onZoom) {
  const svg = d3.select(svgEl); let k = 1;
  const z = d3.zoom().scaleExtent([1, maxK]).translateExtent([[0, 0], [w, h]]).extent([[0, 0], [w, h]])
    .wheelDelta(e => -e.deltaY * (e.deltaMode === 1 ? .05 : e.deltaMode ? 1 : .002) * (e.ctrlKey && Math.abs(e.deltaY) < 40 ? 10 : 1)) // trackpad pinch fast, mouse wheel gentle
    .filter(e => e.type === 'wheel' ? (e.ctrlKey || e.metaKey) : e.type === 'touchstart' ? (e.touches.length > 1 || k > 1.02) : !e.button)
    .on('zoom', e => { k = e.transform.k; gEl.setAttribute('transform', e.transform); svgEl.classList.toggle('zoomed', k > 1.02); onZoom(e.transform); });
  svg.call(z).on('dblclick.zoom', null);
  return {by:f => svg.transition().duration(REDUCED ? 0 : 250).call(z.scaleBy, f), reset:() => svg.transition().duration(REDUCED ? 0 : 300).call(z.transform, d3.zoomIdentity),
    to:(x, y, kk) => svg.transition().duration(REDUCED ? 0 : 500).call(z.transform, d3.zoomIdentity.translate(w / 2 - x * kk, h / 2 - y * kk).scale(kk)), t:() => d3.zoomTransform(svgEl)};
}
// Screen pixels per SVG unit (the viewBox is scaled to the box width).
function svgScale(el) { const m = el && el.getScreenCTM && el.getScreenCTM(); return m && m.a > 0 ? m.a : 1; }
// Bubble radius in SVG units: grows with the square root of map scale × zoom, never below 2.5 screen pixels.
const rUser = (r, s, k) => Math.max(r / Math.sqrt(s * k), 2.5 / (s * k));
// Greedy label placement in screen space (right of the bubble, else left); items sorted by priority.
function placeLabels(gEl, items, t, w, h, max, s) {
  const boxes = [], px = 1 / s; let out = '';
  for (const it of items) {
    if (boxes.length >= max) break;
    const x = it.x * t.k + t.x, y = it.y * t.k + t.y, r = rUser(it.r, s, t.k) * t.k, tw = (it.text.length * (it.small ? 5.9 : 6.5) + 4) * px, bh = 15 * px;
    if (x < 0 || x > w || y < 0 || y > h) continue;
    let placed = null;
    for (const side of [1, -1]) {
      const lx = side > 0 ? x + r + 3 * px : x - r - 3 * px, bx = side > 0 ? lx : lx - tw, b = [bx, y - bh / 2, tw, bh];
      if (bx < 2 * px || bx + tw > w - 2 * px) continue;
      if (boxes.some(q => b[0] < q[0] + q[2] && b[0] + b[2] > q[0] && b[1] < q[1] + q[3] && b[1] + b[3] > q[1])) continue;
      placed = {b, lx, anchor:side > 0 ? 'start' : 'end'}; break;
    }
    if (!placed) continue;
    boxes.push(placed.b); out += `<text class="lab${it.small ? ' small' : ''}" x="${placed.lx.toFixed(1)}" y="${y.toFixed(1)}" dy=".35em" text-anchor="${placed.anchor}" style="font-size:${((it.small ? 10.5 : 11) * px).toFixed(2)}px;stroke-width:${(3 * px).toFixed(2)}px">${esc(it.text)}</text>`;
  }
  gEl.innerHTML = out;
}

// ---------- the Maps tab ----------
const MAP_VIEWS = [['world', 'Countries'], ['cities', 'Cities'], ['india', 'India'], ['globe', 'Globe']];
const WORLD_METRICS = [['hand', 'Whose hands'], ['hq', 'Organisations'], ['rev', 'Revenue'], ['mcap', 'Market value'], ['share', 'State-owned share'], ['buy', 'Deals as buyer'], ['sell', 'Deals as target'], ['in', 'Foreign money in']];
const MONEY_MAP = new Set(['in', 'rev', 'mcap']);
function mapUnit() { return {hq:'organisations', buy:'deals as buyer', sell:'deals as target', in:'foreign money in', rev:'combined revenue', mcap:'combined market value', share:'state-controlled'}[state.mapMetric]; }
function renderMap() {
  const el = $('#tab-map');
  if (!rendered.map) {
    rendered.map = true;
    el.innerHTML = `<div class="card mapcard"><div class="maphead"><div><h3 id="mapH">Maps</h3><p class="sub" id="mapSub"></p></div>
      <div class="segl" id="mapView" aria-label="Map view">${MAP_VIEWS.map(([v, l]) => `<button data-v="${v}" aria-pressed="${v === state.mapView}">${l}</button>`).join('')}</div></div>
      <div class="mapctl" id="mapCtl"></div>
      <div class="mapbody" id="mapBody">
        <div class="mapwrap" id="mvWorld" hidden><div class="mapzoom"><button data-z="in" aria-label="Zoom in">+</button><button data-z="out" aria-label="Zoom out">−</button><button data-z="reset" aria-label="Reset zoom" title="Reset zoom">⤢</button></div><span class="maphint">Pinch or Ctrl + scroll to zoom</span></div>
        <div class="mapwrap" id="mvIndia" hidden><div class="mapzoom"><button data-z="in" aria-label="Zoom in">+</button><button data-z="out" aria-label="Zoom out">−</button><button data-z="reset" aria-label="Reset zoom" title="Reset zoom">⤢</button></div><span class="maphint">Pinch or Ctrl + scroll to zoom</span></div>
        <div class="mapwrap" id="mvGlobe" hidden><canvas id="globe" role="img" aria-label="Globe of headquarters cities and the ownership links between them. Drag to turn it; the table below lists the cities."></canvas><div class="mapzoom"><button data-z="in" aria-label="Zoom in">+</button><button data-z="out" aria-label="Zoom out">−</button><button data-z="reset" aria-label="Reset view" title="Centre on India">⤢</button></div><span class="maphint">Drag to turn the globe</span></div>
        <div class="mapside" id="mapSide"><div class="mlegend" id="mapLeg"></div><div id="mapSel"></div></div>
      </div></div>
      <div class="card" style="margin-top:16px"><h3 id="rankH"></h3><p class="sub" id="rankSub"></p><div id="mapRank"></div></div>`;
    $('#mapView').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; state.mapView = b.dataset.v; $$('#mapView [data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); hideC(); renderMap(); });
    $('#mapCtl').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; const k = b.dataset.m;
      if (state.mapView === 'world') state.mapMetric = k; else state.cityMetric = k; renderMap(); });
    $('#mapCtl').addEventListener('change', e => { const t = e.target;
      if (t.id === 'mFlows') state.mapFlows = t.checked; if (t.id === 'mLinks') state.mapLinks = t.checked; if (t.id === 'mShade') state.indiaShade = t.checked;
      if (t.id === 'mSpin') { GL.spin = t.checked; globeKick(); }
      if (t.id === 'mInd') { state.filters.ind = t.value; fillSelects(); refresh({fit:true}); return; }
      if (t.id === 'mFoot') { const n = findNode(t.value); state.mapFoot = n ? n.id : ''; state.mapCity = ''; t.value = n ? n.name : ''; }
      renderMap(); });
    el.addEventListener('click', e => {
      const z = e.target.closest('[data-z]'); if (z) { const zm = state.mapView === 'india' ? MAP.izoom : state.mapView === 'globe' ? null : MAP.wzoom; const a = z.dataset.z;
        if (zm) { if (a === 'in') zm.by(1.6); else if (a === 'out') zm.by(1 / 1.6); else zm.reset(); } else globeZoom(a); return; }
      const nb = e.target.closest('[data-node]'); if (nb) { select(byId.get(nb.dataset.node), {center:true, scroll:true}); return; }
      const a = e.target.closest('[data-act]'); if (a) return mapAct(a.dataset.act, a.dataset);
      const c = e.target.closest('[data-cc]'); if (c && state.mapView === 'world') { state.mapSel = state.mapSel === c.dataset.cc ? '' : c.dataset.cc; renderMap(); return; }
      const ci = e.target.closest('[data-city]'); if (ci) { pickCity(ci.dataset.city); return; }
      const s = e.target.closest('[data-st]'); if (s && state.mapView === 'india') { state.indiaSel = state.indiaSel === 'st:' + s.dataset.st ? '' : 'st:' + s.dataset.st; renderMap(); } });
    el.addEventListener('mousemove', mapHover); el.addEventListener('mouseleave', hideC);
  }
  const v = state.mapView;
  $('#mvWorld').hidden = !(v === 'world' || v === 'cities'); $('#mvIndia').hidden = v !== 'india'; $('#mvGlobe').hidden = v !== 'globe';
  $('#mapBody').classList.toggle('two', v === 'india');
  if (v !== 'globe') globeStop();
  renderMapCtl();
  if (v === 'world') renderWorldCountries(); else if (v === 'cities') renderWorldCities(); else if (v === 'india') renderIndia(); else renderGlobe();
}
function pickCity(k) {
  if (state.mapView === 'india') state.indiaSel = state.indiaSel === 'c:' + k ? '' : 'c:' + k;
  else { state.mapCity = state.mapCity === k ? '' : k; state.mapFoot = ''; }
  renderMap();
}
function mapAct(act, ds) {
  if (act === 'net') { state.filters.cc = state.mapSel; state.filters.region = ''; fillSelects(); refresh({fit:true}); showNet(); }
  else if (act === 'clr') { state.mapSel = ''; state.mapCity = ''; state.mapFoot = ''; state.indiaSel = ''; const f = $('#mFoot'); if (f) f.value = ''; renderMap(); }
  else if (act === 'cc') { state.mapView = 'world'; state.mapSel = ds.cc; $$('#mapView [data-v]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === 'world')); renderMap(); }
  else if (act === 'city') { pickCity(ds.city); }
  else if (act === 'st') { state.indiaSel = 'st:' + ds.st; renderMap(); }
  else if (act === 'zoomto' && MAP.wzoom) { const p = worldGeo().cityPt[ds.city]; if (p) MAP.wzoom.to(p[0], p[1], 4); }
}
function renderMapCtl() {
  const v = state.mapView, ind = `<label class="chk">Industry <select class="lfield" id="mInd">${'<option value="">All industries</option>' + Object.keys(IND).sort((a, b) => IND[a].localeCompare(IND[b])).map(k => `<option value="${k}"${state.filters.ind === k ? ' selected' : ''}>${esc(IND[k])}</option>`).join('')}</select></label>`;
  const seg = (opts, cur) => `<div class="segl">${opts.map(([k, l]) => `<button data-m="${k}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>`;
  const cm = seg(Object.entries(CITY_METRIC).map(([k, x]) => [k, x[0]]), state.cityMetric);
  let h = '';
  if (v === 'world') h = seg(WORLD_METRICS, state.mapMetric) + (state.mapMetric === 'hand' ? '' : `<label class="chk"><input type="checkbox" id="mFlows"${state.mapFlows ? ' checked' : ''}> Deal corridors</label>` + ind);
  else if (v === 'cities') h = cm + `<label class="chk"><input type="checkbox" id="mLinks"${state.mapLinks ? ' checked' : ''}> Ownership links</label>` + ind +
    `<label class="chk">Reach of <input class="lfield" id="mFoot" data-ac="node" placeholder="any company or fund" autocomplete="off" style="width:210px" value="${state.mapFoot ? esc(byId.get(state.mapFoot).name) : ''}"></label>`;
  else if (v === 'india') h = cm + `<label class="chk"><input type="checkbox" id="mShade"${state.indiaShade ? ' checked' : ''}> Shade states</label>` + ind;
  else h = cm + `<label class="chk"><input type="checkbox" id="mLinks"${state.mapLinks ? ' checked' : ''}> Ownership links</label><label class="chk"><input type="checkbox" id="mSpin"${GL.spin ? ' checked' : ''}> Spin</label>` + ind;
  const ctl = $('#mapCtl'); if (ctl.dataset.v !== v + '|' + h.length + '|' + state.filters.ind) { ctl.innerHTML = h; ctl.dataset.v = v + '|' + h.length + '|' + state.filters.ind; }
  else { $$('#mapCtl [data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === (v === 'world' ? state.mapMetric : state.cityMetric))); }
}
function mapHover(e) {
  const v = state.mapView, Y = state.year;
  if (v === 'globe') return;
  const c = e.target.closest('[data-cc]'), ci = e.target.closest('[data-city]'), s = e.target.closest('[data-st]');
  if (ci) { const a = (MAP.lastAgg || new Map()).get(ci.dataset.city); if (!a) { hideC(); return; }
    const nm = v === 'india' ? CITY[a.key].name : metroName(a.key);
    showC(e, `<b>${esc(nm)}</b><br>${a.n} organisation${a.n === 1 ? '' : 's'}: ${handSplit(a.who.n)}${a.r ? '<br>Revenue ' + fmtB(a.r) : ''}${a.mv ? ' · value ' + fmtB(a.mv) : ''}`); return; }
  if (s && v === 'india') { const a = (MAP.lastStates || new Map()).get(s.dataset.st), nm = indiaGeo().names[s.dataset.st] || s.dataset.st;
    showC(e, `<b>${esc(nm)}</b><br>${a ? `${a.n} organisation${a.n === 1 ? '' : 's'}${a.r ? ' · revenue ' + fmtB(a.r) : ''}` : 'No headquarters in this dataset'}`); return; }
  if (c && v === 'world') { const cc = c.dataset.cc, val = state.mapVals && state.mapVals.get(cc);
    let txt; if (state.mapMetric === 'hand') { const x = state.mapHand.get(cc); txt = x ? x.text : 'No listed company worth $3 billion or more'; }
    else if (state.mapMetric === 'share') { const x = state.mapShare.get(cc); txt = x ? (x.tot < 3 ? `${x.tot} organisation${x.tot === 1 ? '' : 's'}: too few to rate` : `${Math.round(x.st / x.tot * 100)}% state-controlled (${x.st} of ${x.tot})`) : 'Nothing recorded'; }
    else txt = `${MONEY_MAP.has(state.mapMetric) ? fmtB(val || 0) || '$0' : fmtN(val || 0)} ${mapUnit()}`;
    showC(e, `<b>${esc(COUNTRY[cc].name)}</b><br>${txt}`); return; }
  hideC();
}

// ---------- countries ----------
function ensureWorldSvg() {
  const box = $('#mvWorld'); if (box.querySelector('svg')) return;
  const G = worldGeo();
  let s = `<svg id="wSvg" viewBox="0 0 ${MAP.w} ${G.h}" role="img" aria-label="World map; the table below lists the same figures"><g id="wZ"><path class="sphere" d="${G.sphere}"/><path class="grat" d="${G.grat}"/><g id="wLand">`;
  for (const c of G.countries) s += `<path class="land${c.cc ? ' has' : ''}"${c.cc ? ` data-cc="${c.cc}"` : ''} d="${c.d}"/>`;
  s += `</g><path class="borders" d="${G.borders}"/><g id="wFlows"></g><g id="wArcs"></g><g id="wMarks"></g><g id="wBub"></g></g><g id="wLab"></g></svg>`;
  box.insertAdjacentHTML('afterbegin', s);
  MAP.wzoom = svgZoom($('#wSvg'), $('#wZ'), MAP.w, G.h, 12, t => { MAP.wT = t; scaleWorld(t); });
  MAP.wT = d3.zoomIdentity;
  new ResizeObserver(() => scaleWorld(MAP.wT || d3.zoomIdentity)).observe(box);
}
// Keep bubbles and markers a readable size as the map zooms; relabel in screen space.
function scaleWorld(t) {
  const k = t.k, s = svgScale($('#wSvg'));
  $$('#wBub circle, #wMarks circle').forEach(c => c.setAttribute('r', rUser(+c.dataset.r, s, k).toFixed(2)));
  if (MAP.wLabels) { cancelAnimationFrame(MAP.wLabRaf); MAP.wLabRaf = requestAnimationFrame(() => placeLabels($('#wLab'), MAP.wLabels, t, MAP.w, worldGeo().h, Math.round((10 + k * 6) * Math.min(1.4, Math.max(.45, s))), s)); }
  else $('#wLab').innerHTML = '';
}
// Four classes (0–25–50–75–100%), so no class sits on a grey that could be mistaken for "no data".
function shareColors() { const mix = d3.interpolateLab(cv('--surface'), cv('--k-state')); return [mix(.14), mix(.4), mix(.7), mix(1)]; }
// Whose hands the listed companies of each country are in: by value today, by number of companies in earlier years.
function countryHands(Y) {
  const out = new Map(), put = (cc, who, tot, unit, n) => { const k = topHand(who), sh = (who[k] || 0) / tot; out.set(cc, {k, sh, who, tot, n, text:HK.filter(x => who[x] / tot >= .005).sort((a, b) => (a === 'unk') - (b === 'unk') || who[b] - who[a]).map(x => `${Math.round(who[x] / tot * 100)}% ${HAND_LOW[x]}`).join('<br>') + `<br><span class="muted">${unit}</span>`}); };
  if (Y === YMAX && MK.data) ctyStats().forEach(c => { const w = {}; c.mix.forEach(m => tally(w, m.k, m.p)); put(c.cc, w, c.v, `${fmtN(c.rows.length)} listed compan${c.rows.length === 1 ? 'y' : 'ies'} worth ${fmtV(c.v)}`, c.rows.length); });
  else { const by = new Map(); nodes.forEach(n => { if (!alive(n, Y) || !isCompany(n)) return; const o = by.get(n.cc) || {w:{}, n:0}; tally(o.w, whoOf(n, Y).k, 1); o.n++; by.set(n.cc, o); });
    by.forEach((o, cc) => { if (o.n >= 3) put(cc, o.w, o.n, `${o.n} companies in the atlas in ${Y}`, o.n); }); }
  return out;
}
function renderWorldCountries() {
  ensureWorldSvg(); $('#wSvg').classList.remove('cities');
  const Y = state.year, G = worldGeo(), metric = state.mapMetric, vals = new Map(), share = new Map();
  const deals = links.filter(l => isDeal(l) && l.flag !== 'X' && l.y <= Y && linkPassesFilter(l));
  if (metric === 'hq' || metric === 'share') nodes.forEach(n => { if (!alive(n, Y) || !passes(n, Y)) return; vals.set(n.cc, (vals.get(n.cc) || 0) + 1);
    const x = share.get(n.cc) || {st:0, tot:0}; x.tot++; if (classAt(n, Y) !== 'private') x.st++; share.set(n.cc, x); });
  if (metric === 'buy') deals.forEach(l => vals.set(l.s.cc, (vals.get(l.s.cc) || 0) + 1));
  if (metric === 'sell') deals.forEach(l => vals.set(l.t.cc, (vals.get(l.t.cc) || 0) + 1));
  if (metric === 'in') deals.forEach(l => { if (l.s.cc !== l.t.cc && l.flag === '' && l.v) vals.set(l.t.cc, (vals.get(l.t.cc) || 0) + l.v); });
  if (metric === 'rev' || metric === 'mcap') nodes.forEach(n => { if (!alive(n, YMAX) || !passes(n, YMAX)) return; const f = FIN[n.id]; if (!f || f.w || consolidatedInto(n)) return; const v = metric === 'rev' ? f.r : f.m; if (v > 0) vals.set(n.cc, (vals.get(n.cc) || 0) + v); });
  state.mapVals = vals; state.mapShare = share;
  const mx = d3.max([...vals.values()]) || 1, bin = v => !v ? 0 : Math.min(5, 1 + Math.floor(Math.sqrt(v / mx) * 5 - 1e-9));
  const SC = metric === 'share' ? shareColors() : null, HM = state.mapHand = metric === 'hand' ? countryHands(Y) : null;
  const fillOf = cc => { if (HM) { const x = HM.get(cc); return !x || x.k === 'unk' ? 'var(--land-none)' : x.sh >= .5 ? handFill(x.k) : mixC('--bg', x.k === 'joint' ? '--k-fam' : '--k-' + x.k, .55); } if (SC) { const x = share.get(cc); if (!x || x.tot < 3) return 'var(--land)'; return SC[Math.min(3, Math.floor(x.st / x.tot * 4))]; } return `var(--bin${bin(vals.get(cc) || 0)})`; };
  const sel = state.mapSel, ties = sel ? countryTies(sel, Y) : null;
  $$('#wLand path').forEach(p => { const cc = p.dataset.cc; p.style.fill = cc ? fillOf(cc) : ''; p.classList.toggle('sel', !!cc && cc === sel);
    p.classList.toggle('tie-o', !!(ties && cc && ties.out.has(cc))); p.classList.toggle('tie-i', !!(ties && cc && !ties.out.has(cc) && ties.inn.has(cc))); });
  $('#wMarks').innerHTML = Object.entries(G.pts).filter(([cc, p]) => p[2]).map(([cc, p]) => { const r = 3.5 + (SC || HM ? 1.5 : bin(vals.get(cc) || 0)); return `<circle class="mk" data-cc="${cc}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" data-r="${r}" r="${r}" style="fill:${SC || HM ? fillOf(cc) : `var(--bin${Math.max(1, bin(vals.get(cc) || 0))})`}"/>`; }).join('');
  $('#wBub').innerHTML = ''; MAP.wLabels = null; $('#wLab').innerHTML = '';
  // deal corridors, or the selected country's ownership ties
  const cor = new Map();
  deals.forEach(l => { if (l.s.cc === l.t.cc) return; const key = l.s.cc + '>' + l.t.cc; const c = cor.get(key) || {a:l.s.cc, b:l.t.cc, v:0, n:0}; c.n++; if (l.flag === '' && l.v) c.v += l.v; cor.set(key, c); });
  const top = [...cor.values()].sort((a, b) => b.v - a.v || b.n - a.n);
  if (ties) {
    const P = G.pts, A = P[sel], mxn = Math.max(1, ...[...ties.out.values(), ...ties.inn.values()].map(x => x.length));
    const arc = (cc, ls, dir) => { const B = P[cc]; if (!B) return ''; const w = 1.2 + Math.sqrt(ls.length / mxn) * 5; const d = dir === 'o' ? arcD(A, B, .2) : arcD(B, A, .2);
      return `<path class="arc" d="${d}" style="stroke:var(--tie-${dir === 'o' ? 'out' : 'in'});stroke-width:${w.toFixed(1)}px;opacity:.85"/>`; };
    $('#wFlows').innerHTML = ''; $('#wArcs').innerHTML = [...ties.inn].map(([cc, ls]) => arc(cc, ls, 'i')).join('') + [...ties.out].map(([cc, ls]) => arc(cc, ls, 'o')).join('');
  } else {
    $('#wArcs').innerHTML = '';
    const fl = top.filter(c => c.v > 0).slice(0, 22), fmx = d3.max(fl, c => c.v) || 1, P = G.pts;
    $('#wFlows').innerHTML = state.mapFlows && !HM ? fl.map(c => { const A = P[c.a], B = P[c.b]; return `<path class="flow" d="${arcD(A, B, .25)}" style="stroke-width:${(1 + Math.sqrt(c.v / fmx) * 7).toFixed(1)}px"><title>${esc(COUNTRY[c.a].name)} → ${esc(COUNTRY[c.b].name)}: ${fmtB(c.v)} across ${c.n} deals</title></path>`; }).join('') : '';
  }
  scaleWorld(MAP.wT || d3.zoomIdentity);
  const labels = {hand:['Who controls each country’s companies', Y === YMAX && MK.data ? `The kind of owner that controls the most listed value. Paler: less than half of it.` : `The kind of owner that controls the most companies in ${Y}, by number. Paler: less than half of them.`], hq:['Where the organisations are', `Organisations headquartered in each country in ${Y}.`], buy:['Deals made', `Deals where a company from the country was the buyer or investor, up to ${Y}.`], sell:['Deals received', `Deals where a company from the country was the target, up to ${Y}.`], in:['Foreign money in', `Disclosed value of cross-border deals into each country, up to ${Y}.`], rev:['Revenue of companies based here', 'Combined latest revenue of companies headquartered in each country, each group counted once.'], mcap:['Market value of companies based here', `Combined market value of listed companies headquartered in each country${MK.data ? ` (prices as of ${mkWhen()})` : ', 20 Oct 2026'}.`], share:['State-owned share', `Share of each country's organisations in ${Y} that are state companies, governments or sovereign funds. Countries with fewer than three are left grey.`]};
  $('#mapH').textContent = labels[metric][0]; $('#mapSub').textContent = labels[metric][1] + (filterActive() ? ' Atlas filters applied.' : '') + ' Pick a country to see who owns it and what it owns abroad.';
  const f = v => MONEY_MAP.has(metric) ? fmtB(v) : Math.round(v);
  if (HM) $('#mapLeg').innerHTML = ['wide', 'fam', 'state', 'corp', 'fund'].filter(k => [...HM.values()].some(x => x.k === k)).map(k => `<span>${sq(k)}${HANDS[k]}</span>`).join('') + '<span><span class="sw" style="background:var(--land-none);box-shadow:inset 0 0 0 1px var(--line-strong);width:12px;height:12px"></span>No listed company worth $3 billion</span>'.replace('No listed company worth $3 billion', Y === YMAX && MK.data ? 'No listed company worth $3 billion' : 'Too few companies recorded');
  else if (SC) $('#mapLeg').innerHTML = `<span>State-controlled share:</span>${SC.map((c, i) => `<span class="sw" style="background:${c}"></span><span>${['0–25%', '25–50%', '50–75%', '75–100%'][i]}</span>`).join('')}<span class="sw" style="background:var(--land);margin-left:10px;outline:1px solid var(--line-strong)"></span><span>fewer than 3</span>`;
  else $('#mapLeg').innerHTML = `<span>None</span><span class="sw" style="background:var(--bin0)"></span>` + [1, 2, 3, 4, 5].map(b => `<span class="sw" style="background:var(--bin${b})"></span><span>${f(Math.pow(b / 5, 2) * mx)}</span>`).join('');
  if (ties) $('#mapLeg').innerHTML += `<span style="margin-left:12px"><i class="ln" style="--c:var(--tie-out)"></i> owns stakes there</span><span><i class="ln" style="--c:var(--tie-in)"></i> owned from there</span>`;
  else if (state.mapFlows && !HM) $('#mapLeg').innerHTML += `<span style="margin-left:12px">Arcs: biggest cross-border deal corridors (width = value)</span>`;
  // selection panel and table
  if (sel) {
    const hq = nodes.filter(n => n.cc === sel && alive(n, Y) && passes(n, Y)), b = deals.filter(l => l.s.cc === sel).length, t = deals.filter(l => l.t.cc === sel).length;
    const inV = deals.filter(l => l.t.cc === sel && l.s.cc !== sel && l.flag === '').reduce((s, l) => s + (l.v || 0), 0), outV = deals.filter(l => l.s.cc === sel && l.t.cc !== sel && l.flag === '').reduce((s, l) => s + (l.v || 0), 0);
    const list = (m, lab) => m.size ? `<p class="stats" style="margin:8px 0 0"><b>${lab}</b> ${[...m].sort((a, b) => b[1].length - a[1].length).slice(0, 8).map(([cc, ls]) => `<button class="lnk" data-act="cc" data-cc="${cc}">${esc(COUNTRY[cc].name)}</button> ${ls.length}`).join(' · ')}${m.size > 8 ? ` · +${m.size - 8} more` : ''}</p>` : '';
    $('#mapSel').innerHTML = `<div class="msel"><h4>${esc(COUNTRY[sel].name)}</h4>${ctyStats().some(c => c.cc === sel) && Y === YMAX ? ctyRow(ctyStats().find(c => c.cc === sel)).replace(/<span class="nm3">[^<]*<\/span>/, '<span class="nm3">Listed value</span>') : ''}<div class="stats">${fmtN(hq.length)} organisations. ${b} deals as buyer and ${t} as target; ${fmtB(inV) || '$0'} of foreign money in, ${fmtB(outV) || '$0'} out.</div>
      ${list(ties.out, 'Owns stakes in:')}${list(ties.inn, 'Owned from:')}${entChips(hq, Y, 14)}
      <div class="acts"><button class="btn" data-to="country-${sel}">Who owns ${esc(ctyIn(sel))}</button><button class="btn ghost" data-act="net">In the network</button><button class="btn ghost" data-act="clr">Clear</button></div></div>`;
    const part = new Set([...ties.out.keys(), ...ties.inn.keys()]), rows = [...part].map(cc => ({cc, o:(ties.out.get(cc) || []), i:(ties.inn.get(cc) || [])})).sort((a, b) => (b.o.length + b.i.length) - (a.o.length + a.i.length));
    $('#rankH').textContent = `${COUNTRY[sel].name}'s ownership ties in ${Y}`; $('#rankSub').textContent = 'Active stakes, acquisitions, investments and joint ventures that cross the border, by partner country.';
    const nm = ls => ls.slice(0, 3).map(l => esc(l.s.cc === sel ? l.t.name : l.s.name)).join(', ') + (ls.length > 3 ? ` +${ls.length - 3}` : '');
    $('#mapRank').innerHTML = `<div class="tbl-wrap" style="max-height:440px"><table class="dt"><thead><tr><th>Country</th><th class="n">Owns there</th><th>Examples</th><th class="n">Owned from there</th><th>Examples</th></tr></thead><tbody>${rows.map(r => `<tr><td><button class="lnk" data-act="cc" data-cc="${r.cc}">${esc(COUNTRY[r.cc].name)}</button></td><td class="n">${r.o.length || ''}</td><td class="muted">${nm(r.o)}</td><td class="n">${r.i.length || ''}</td><td class="muted">${nm(r.i)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No cross-border ties recorded for this year.</td></tr>'}</tbody></table></div>`;
  } else if (HM && Y === YMAX && MK.data) {
    $('#mapSel').innerHTML = '';
    $('#rankH').textContent = 'Country by country'; $('#rankSub').textContent = 'By listed value. Pick a country for its owners.';
    $('#mapRank').innerHTML = ctyStats().slice(0, 30).map(ctyRow).join('') + '<p style="margin:10px 0 0"><button class="more" data-to="countries">Every country</button></p>';
  } else {
    $('#mapSel').innerHTML = '';
    $('#rankH').textContent = 'Top cross-border corridors'; $('#rankSub').textContent = `Country pairs ranked by disclosed cross-border deal value up to ${Y}.`;
    $('#mapRank').innerHTML = `<div class="tbl-wrap" style="max-height:440px"><table class="dt"><thead><tr><th>From (buyer)</th><th>To (target)</th><th class="n">Deals</th><th class="n">Disclosed value</th></tr></thead><tbody>${top.slice(0, 30).map(c => `<tr><td><button class="lnk" data-act="cc" data-cc="${c.a}">${esc(COUNTRY[c.a].name)}</button></td><td><button class="lnk" data-act="cc" data-cc="${c.b}">${esc(COUNTRY[c.b].name)}</button></td><td class="n">${c.n}</td><td class="n">${fmtB(c.v) || '–'}</td></tr>`).join('')}</tbody></table></div>`;
  }
}
function countryTies(sel, Y) {
  const out = new Map(), inn = new Map(), fa = filterActive(), push = (m, k, l) => { (m.get(k) || m.set(k, []).get(k)).push(l); };
  for (const l of links) {
    if (!OWNS(l) || l.flag === 'X' || !activeAt(l, Y) || !alive(l.s, Y) || !alive(l.t, Y) || l.s.cc === l.t.cc) continue;
    if (fa && !(passes(l.s, Y) || passes(l.t, Y))) continue;
    if (l.s.cc === sel) push(out, l.t.cc, l); else if (l.t.cc === sel) push(inn, l.s.cc, l);
  }
  return {out, inn};
}

// ---------- cities (world) ----------
function renderWorldCities() {
  ensureWorldSvg(); $('#wSvg').classList.add('cities');
  const Y = state.year, G = worldGeo(), mk = state.cityMetric, agg = cityAgg(Y, 'metro'); MAP.lastAgg = agg;
  $$('#wLand path').forEach(p => { p.style.fill = ''; p.classList.remove('sel', 'tie-o', 'tie-i'); });
  $('#wMarks').innerHTML = ''; $('#wFlows').innerHTML = '';
  const arr = [...agg.values()].filter(a => aggVal(a, mk) > 0).sort((a, b) => aggVal(b, mk) - aggVal(a, mk));
  const mx = arr.length ? aggVal(arr[0], mk) : 1, R = bubR(mk === 'n' ? 20 : 24);
  // focus: a picked city, or a company's reach
  const foot = state.mapFoot ? byId.get(state.mapFoot) : null, selK = foot ? (foot.city ? foot.city.m : '') : state.mapCity;
  let focusLinks = null;
  if (foot) { MAP.reach = reachOf(foot, Y); focusLinks = reachLinks(foot, MAP.reach); }
  else if (selK) focusLinks = cityLinks(Y, 'metro', l => l.s.city.m === selK || l.t.city.m === selK);
  const partners = new Set(); if (focusLinks) focusLinks.forEach(e => { partners.add(e.a); partners.add(e.b); });
  // arcs
  let arcs = '';
  if (state.mapLinks && !focusLinks) {
    const all = cityLinks(Y, 'metro').sort((a, b) => a.n - b.n), amx = d3.max(all, e => e.n) || 1;
    arcs = all.map(e => { const A = G.cityPt[e.a], B = G.cityPt[e.b]; return `<path class="arc" d="${arcD(A, B, .2)}" style="stroke:${handFill(topHand(e.who))};stroke-width:${(.6 + Math.sqrt(e.n / amx) * 3.4).toFixed(2)}px;opacity:.32"/>`; }).join('');
  }
  if (focusLinks) {
    const amx = d3.max(focusLinks, e => e.n) || 1;
    arcs = focusLinks.map(e => { const A = G.cityPt[e.a], B = G.cityPt[e.b], out = foot ? e.out : e.a === selK;
      return `<path class="arc" d="${arcD(A, B, .2)}" style="stroke:var(--tie-${out ? 'out' : 'in'});stroke-width:${(1.2 + Math.sqrt(e.n / amx) * 3.6).toFixed(2)}px;opacity:${foot && out && !e.direct ? .55 : .85}${foot && out && !e.direct ? ';stroke-dasharray:5 4' : ''}"/>`; }).join('');
  }
  $('#wArcs').innerHTML = arcs;
  $('#wBub').innerHTML = arr.map(a => { const p = G.cityPt[a.key], r = R(aggVal(a, mk), mx), dim = (selK || foot) && a.key !== selK && !partners.has(a.key);
    return `<circle class="bub${a.key === selK ? ' sel' : ''}${dim ? ' dim' : ''}" data-city="${a.key}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" data-r="${r.toFixed(2)}" r="${r.toFixed(2)}" style="${handStyle(topHand(a.who[mk]))}"/>`; }).join('');
  // a picked city or reach target that has no bubble of its own (filtered out) still gets a ring
  if (selK && !agg.has(selK) && G.cityPt[selK]) $('#wBub').insertAdjacentHTML('beforeend', `<circle class="bub sel" data-city="${selK}" cx="${G.cityPt[selK][0].toFixed(1)}" cy="${G.cityPt[selK][1].toFixed(1)}" data-r="4" r="4" style="fill:var(--surface)"/>`);
  MAP.wLabels = arr.slice(0, 80).map(a => ({x:G.cityPt[a.key][0], y:G.cityPt[a.key][1], r:R(aggVal(a, mk), mx), text:metroLabel(a.key), small:!!(selK || foot) && a.key !== selK && !partners.has(a.key)}))
    .sort((a, b) => (a.small - b.small) || b.r - a.r);
  scaleWorld(MAP.wT || d3.zoomIdentity);
  const [ml, mf] = CITY_METRIC[mk];
  $('#mapH').textContent = foot ? `Where ${foot.name} reaches` : 'Headquarters cities';
  $('#mapSub').textContent = foot ? `Cities where ${foot.name} holds stakes, directly or through companies it controls, and where its owners sit, in ${Y}.` : `${ml} by headquarters city in ${Y}${mk === 'n' ? '' : ' (latest figures)'}; nearby suburbs are grouped into one metro area.${filterActive() ? ' Atlas filters applied.' : ''} Colour shows whose hands ${mk === 'n' ? 'most of them are' : 'most of it is'} in. Click a city for its companies and links.`;
  cityLegend(mk, mx, R, !!(selK || foot) || state.mapLinks, !!(selK || foot), !!foot);
  cityPanel(selK, foot, focusLinks, agg, Y);
  cityRank(agg, Y, mk, 'metro');
}
function cityLegend(mk, mx, R, withArcs, focus, reach) {
  const steps = [mx, mx / 4, mx / 16].map(v => mk === 'n' ? Math.max(1, Math.round(v)) : v);
  $('#mapLeg').innerHTML = `${['wide', 'fam', 'state', 'corp', 'fund'].map(k => `<span><i class="dot" style="--c:var(--k-${k})"></i> ${HANDS[k]}</span>`).join('')}<span style="margin-left:10px">Bubbles: ${steps.map(v => (mk === 'n' ? fmtN(v) : fmtB(v))).join(', ')}${mk === 'n' ? ' organisations' : ''}</span>` +
    (focus ? `<span style="margin-left:10px"><i class="ln" style="--c:var(--tie-out)"></i> owns stakes there</span>${reach ? `<span><i class="ln" style="--c:var(--tie-out);border-top-style:dashed"></i> through companies it controls</span>` : ''}<span><i class="ln" style="--c:var(--tie-in)"></i> owned from there</span>` : withArcs ? `<span style="margin-left:10px">Lines: ownership links between cities, coloured by owner</span>` : '');
}
function cityPanel(selK, foot, focusLinks, agg, Y) {
  if (foot) {
    const R = MAP.reach || reachOf(foot, Y), held = [...R.held.keys()], ins = foot.inn.filter(l => OWNS(l) && l.flag !== 'X' && activeAt(l, Y) && alive(l.s, Y)).map(l => l.s);
    const direct = held.filter(t => R.held.get(t).via === foot).length;
    const byCity = list => { const m = new Map(); list.forEach(o => { const k = o.city ? o.city.m : '—'; (m.get(k) || m.set(k, []).get(k)).push(o); }); return [...m].sort((a, b) => b[1].length - a[1].length); };
    const block = (rows, lab) => rows.length ? `<p class="stats" style="margin:8px 0 2px"><b>${lab}</b></p>${rows.slice(0, 10).map(([k, ns]) => `<p class="stats" style="margin:2px 0">${k === '—' ? 'No single HQ' : `<button class="lnk" data-act="city" data-city="${k}">${esc(metroName(k))}</button>`}: ${ns.slice(0, 6).map(n => `<button class="lnk" data-node="${n.id}" style="font-weight:500">${esc(n.name)}</button>`).join(', ')}${ns.length > 6 ? ` +${ns.length - 6}` : ''}</p>`).join('')}` : '';
    $('#mapSel').innerHTML = `<div class="msel"><h4>${esc(foot.name)}</h4><div class="stats">Headquarters: ${foot.city ? esc(foot.city.name) : 'none'} · ${held.length} holdings in ${Y} (${direct} direct${held.length > direct ? `, ${held.length - direct} through companies it controls` : ''}) · ${ins.length} owner${ins.length === 1 ? '' : 's'}</div>${block(byCity(held), 'Holdings by city')}${block(byCity(ins), 'Owners by city')}<div class="acts"><button class="btn" data-node="${foot.id}">Open in the atlas</button><button class="btn ghost" data-act="clr">Clear</button></div></div>`;
    return;
  }
  if (!selK) { $('#mapSel').innerHTML = ''; return; }
  const a = agg.get(selK), mem = metroMembers(selK);
  const outC = new Map(), inC = new Map(); (focusLinks || []).forEach(e => { if (e.a === selK) outC.set(e.b, e.n); else inC.set(e.a, e.n); });
  const lst = (m, lab) => m.size ? `<p class="stats" style="margin:8px 0 0"><b>${lab}</b> ${[...m].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, n]) => `<button class="lnk" data-act="city" data-city="${k}">${esc(metroName(k))}</button> ${n}`).join(' · ')}${m.size > 8 ? ` · +${m.size - 8} more` : ''}</p>` : '';
  $('#mapSel').innerHTML = `<div class="msel"><h4>${esc(metroName(selK))}</h4><div class="stats">${a ? `${a.n} organisations: ${handSplit(a.who.n)}${a.r ? ' · revenue ' + fmtB(a.r) : ''}${a.mv ? ' · market value ' + fmtB(a.mv) : ''}` : 'Nothing matches the current filters'}${mem.length ? `<br><span class="muted">Includes ${esc(mem.slice(0, 5).join(', '))}${mem.length > 5 ? ` and ${mem.length - 5} more` : ''}</span>` : ''}</div>
    ${lst(outC, 'Owns stakes in:')}${lst(inC, 'Owned from:')}${a ? entChips(a.list, Y, 18) : ''}
    <div class="acts">${state.mapView === 'cities' ? `<button class="btn" data-act="zoomto" data-city="${selK}">Zoom in</button>` : ''}<button class="btn ghost" data-act="clr">Clear</button></div></div>`;
}
function cityRank(agg, Y, mk, level) {
  const arr = [...agg.values()].sort((a, b) => aggVal(b, mk) - aggVal(a, mk) || b.n - a.n).slice(0, 30);
  $('#rankH').textContent = level === 'metro' ? 'Leading headquarters cities' : 'Leading Indian cities';
  $('#rankSub').textContent = `Ranked by ${CITY_METRIC[mk][0].toLowerCase()} in ${Y}. Revenue and market value are the latest figures, each group counted once.`;
  $('#mapRank').innerHTML = `<div class="tbl-wrap" style="max-height:520px"><table class="dt"><thead><tr><th>City</th><th>Country</th><th class="n">Organisations</th><th class="n">Revenue</th><th class="n">Market value</th><th>Largest</th></tr></thead><tbody>${arr.map(a => {
    const nm = level === 'metro' ? metroName(a.key) : CITY[a.key].name, cc = CITY[a.key].cc, big = a.list.slice().sort((x, y) => (FIN[y.id] && FIN[y.id].r || 0) - (FIN[x.id] && FIN[x.id].r || 0) || y.tier - x.tier).slice(0, 3);
    return `<tr><td><button class="lnk" data-act="city" data-city="${a.key}">${esc(nm)}</button></td><td>${esc(COUNTRY[cc] ? COUNTRY[cc].name : cc)}</td><td class="n">${a.n}</td><td class="n">${fmtB(a.r) || ''}</td><td class="n">${fmtB(a.mv) || ''}</td><td class="muted">${big.map(n => esc(n.name)).join(', ')}</td></tr>`; }).join('')}</tbody></table></div>`;
}

// ---------- India ----------
function ensureIndiaSvg() {
  const box = $('#mvIndia'); if (box.querySelector('svg')) return;
  const G = indiaGeo();
  let s = `<svg id="iSvg" viewBox="0 0 ${G.W} ${G.H}" role="img" aria-label="Map of India by state and city; the table below lists the same figures"><g id="iZ"><rect width="${G.W}" height="${G.H}" class="sphere"/>`;
  for (const n of G.nb) s += `<path class="nb" d="${n.d}"/>`;
  for (const st of G.states) s += `<path class="st" data-st="${st.st}" d="${st.d}"/>`;
  s += `<path class="borders" d="${G.inner}"/><path class="outline" d="${G.outline}"/><g id="iArcs"></g><g id="iBub"></g></g><g id="iLab"></g></svg>`;
  box.insertAdjacentHTML('afterbegin', s);
  MAP.izoom = svgZoom($('#iSvg'), $('#iZ'), G.W, G.H, 10, t => { MAP.iT = t; scaleIndia(t); });
  MAP.iT = d3.zoomIdentity;
  new ResizeObserver(() => scaleIndia(MAP.iT || d3.zoomIdentity)).observe(box);
}
function scaleIndia(t) {
  const s = svgScale($('#iSvg')); $$('#iBub circle').forEach(c => c.setAttribute('r', rUser(+c.dataset.r, s, t.k).toFixed(2)));
  if (MAP.iLabels) { cancelAnimationFrame(MAP.iLabRaf); MAP.iLabRaf = requestAnimationFrame(() => placeLabels($('#iLab'), MAP.iLabels, t, indiaGeo().W, indiaGeo().H, Math.round((12 + t.k * 8) * Math.min(1.3, Math.max(.6, s))), s)); }
}
// states are shaded lightly, so that the coloured cities stay readable on them
const stShade = b => mixC('--land', '--ink', [0, .05, .12, .2, .29, .38][b]);
function renderIndia() {
  ensureIndiaSvg();
  const Y = state.year, G = indiaGeo(), mk = state.cityMetric, agg = cityAgg(Y, 'city', true); MAP.lastAgg = agg;
  const sts = new Map(); agg.forEach(a => { const st = CITY[a.key].st; let x = sts.get(st); if (!x) { x = {st, n:0, r:0, mv:0, who:{n:{}, r:{}, mv:{}}, list:[], cities:[]}; sts.set(st, x); }
    x.n += a.n; x.r += a.r; x.mv += a.mv; for (const m2 of ['n', 'r', 'mv']) for (const k in a.who[m2]) tally(x.who[m2], k, a.who[m2][k]); x.list.push(...a.list); x.cities.push(a); });
  MAP.lastStates = sts;
  const smx = d3.max([...sts.values()], x => aggVal(x, mk)) || 1, sbin = v => !v ? 0 : Math.min(5, 1 + Math.floor(Math.sqrt(v / smx) * 5 - 1e-9));
  const sel = state.indiaSel || '', selSt = sel.startsWith('st:') ? sel.slice(3) : '', selC = sel.startsWith('c:') ? sel.slice(2) : '';
  $$('#iSvg .st').forEach(p => { const st = p.dataset.st; p.style.fill = state.indiaShade ? stShade(sbin(aggVal(sts.get(st), mk))) : ''; p.classList.toggle('sel', st === selSt); });
  const arr = [...agg.values()].filter(a => aggVal(a, mk) > 0).sort((a, b) => aggVal(b, mk) - aggVal(a, mk)), mx = arr.length ? aggVal(arr[0], mk) : 1, R = bubR(mk === 'n' ? 30 : 34);
  const focus = selC ? cityLinks(Y, 'city', l => (l.s.city.k === selC || l.t.city.k === selC) && l.s.city.cc === 'IN' && l.t.city.cc === 'IN') : null;
  const partners = new Set(); if (focus) focus.forEach(e => { partners.add(e.a); partners.add(e.b); });
  $('#iArcs').innerHTML = focus ? focus.map(e => { const A = G.cityPt[e.a], B = G.cityPt[e.b]; if (!A || !B) return ''; return `<path class="arc" d="${arcD(A, B, .25)}" style="stroke:var(--tie-${e.a === selC ? 'out' : 'in'});stroke-width:${(1.4 + Math.sqrt(e.n) * 1.2).toFixed(1)}px;opacity:.85"/>`; }).join('') : '';
  $('#iBub').innerHTML = arr.map(a => { const p = G.cityPt[a.key], r = R(aggVal(a, mk), mx), dim = selC && a.key !== selC && !partners.has(a.key) || selSt && CITY[a.key].st !== selSt;
    return `<circle class="bub${a.key === selC ? ' sel' : ''}${dim ? ' dim' : ''}" data-city="${a.key}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" data-r="${r.toFixed(2)}" r="${r.toFixed(2)}" style="${handStyle(topHand(a.who[mk]))}"/>`; }).join('');
  MAP.iLabels = arr.map(a => ({x:G.cityPt[a.key][0], y:G.cityPt[a.key][1], r:R(aggVal(a, mk), mx), text:CITY[a.key].name, small:aggVal(a, mk) < mx * .04})).sort((a, b) => a.small - b.small || b.r - a.r);
  scaleIndia(MAP.iT || d3.zoomIdentity);
  const [ml] = CITY_METRIC[mk];
  $('#mapH').textContent = 'India: where the companies are';
  $('#mapSub').textContent = `${ml} based in India by city in ${Y}${mk === 'n' ? '' : ' (latest figures)'}${state.indiaShade ? ', with states shaded by the same measure' : ''}.${filterActive() ? ' Atlas filters applied.' : ''} India is drawn with its official boundaries. Click a city or state.`;
  cityLegend(mk, mx, R, false, !!selC);
  if (state.indiaShade) $('#mapLeg').innerHTML += `<span style="margin-left:10px">States:</span>` + [1, 2, 3, 4, 5].map(b => `<span class="sw" style="background:${stShade(b)}"></span>`).join('');
  // panel
  if (selC) {
    const a = agg.get(selC), outC = new Map(), inC = new Map(); (focus || []).forEach(e => { if (e.a === selC) outC.set(e.b, e.n); else inC.set(e.a, e.n); });
    const abroad = nodes.filter(n => n.city && n.city.k === selC && alive(n, Y)).flatMap(n => n.inn.filter(l => OWNS(l) && l.flag !== 'X' && activeAt(l, Y) && l.s.cc !== 'IN' && alive(l.s, Y)));
    const lst = (m, lab) => m.size ? `<p class="stats" style="margin:8px 0 0"><b>${lab}</b> ${[...m].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, n]) => `<button class="lnk" data-act="city" data-city="${k}">${esc(CITY[k].name)}</button> ${n}`).join(' · ')}</p>` : '';
    const fo = [...new Set(abroad.map(l => l.s))];
    $('#mapSel').innerHTML = `<div class="msel"><h4>${esc(CITY[selC].name)} <span class="muted" style="font-size:13px;font-weight:500">${esc(G.names[CITY[selC].st] || '')}</span></h4><div class="stats">${a ? `${a.n} organisations: ${handSplit(a.who.n)}${a.r ? ' · revenue ' + fmtB(a.r) : ''}${a.mv ? ' · market value ' + fmtB(a.mv) : ''}` : 'Nothing matches the current filters'}</div>
      ${lst(outC, 'Owns stakes in:')}${lst(inC, 'Owned from:')}${fo.length ? `<p class="stats" style="margin:8px 0 0"><b>Foreign owners here:</b> ${fo.slice(0, 8).map(n => `<button class="lnk" data-node="${n.id}" style="font-weight:500">${esc(n.name)}</button>`).join(', ')}${fo.length > 8 ? ` +${fo.length - 8}` : ''}</p>` : ''}
      ${a ? entChips(a.list, Y, 24) : ''}<div class="acts"><button class="btn ghost" data-act="clr">Clear</button></div></div>`;
  } else if (selSt) {
    const x = sts.get(selSt);
    $('#mapSel').innerHTML = `<div class="msel"><h4>${esc(G.names[selSt] || selSt)}</h4><div class="stats">${x ? `${x.n} organisations in ${x.cities.length} cit${x.cities.length === 1 ? 'y' : 'ies'} · ${handSplit(x.who.n)}${x.r ? ' · revenue ' + fmtB(x.r) : ''}` : 'No headquarters in this dataset'}</div>
      ${x ? `<p class="stats" style="margin:8px 0 0">${x.cities.sort((p, q) => q.n - p.n).map(c => `<button class="lnk" data-act="city" data-city="${c.key}">${esc(CITY[c.key].name)}</button> ${c.n}`).join(' · ')}</p>${entChips(x.list, Y, 24)}` : ''}<div class="acts"><button class="btn ghost" data-act="clr">Clear</button></div></div>`;
  } else $('#mapSel').innerHTML = `<p class="stats muted" style="margin:10px 0 0">${fmtN([...agg.values()].reduce((s, a) => s + a.n, 0))} Indian organisations in ${agg.size} cities. Delhi NCR is split into Delhi, Gurugram, Noida and their neighbours; zoom in to separate them.</p>`;
  // tables: cities and states
  const cRows = [...agg.values()].sort((a, b) => aggVal(b, mk) - aggVal(a, mk) || b.n - a.n).slice(0, 25), sRows = [...sts.values()].sort((a, b) => aggVal(b, mk) - aggVal(a, mk) || b.n - a.n);
  $('#rankH').textContent = 'Indian cities and states'; $('#rankSub').textContent = `Ranked by ${ml.toLowerCase()} in ${Y}. Revenue and market value are the latest figures, each group counted once.`;
  const big = l => l.slice().sort((x, y) => (FIN[y.id] && FIN[y.id].r || 0) - (FIN[x.id] && FIN[x.id].r || 0) || y.tier - x.tier).slice(0, 3).map(n => esc(n.name)).join(', ');
  $('#mapRank').innerHTML = `<div class="ranks"><div class="tbl-wrap" style="max-height:520px"><table class="dt"><thead><tr><th>City</th><th class="n">Organisations</th><th class="n">Revenue</th><th>Largest</th></tr></thead><tbody>${cRows.map(a => `<tr><td><button class="lnk" data-act="city" data-city="${a.key}">${esc(CITY[a.key].name)}</button><div class="muted">${esc(G.names[CITY[a.key].st] || '')}</div></td><td class="n">${a.n}</td><td class="n">${fmtB(a.r) || ''}</td><td class="muted">${big(a.list)}</td></tr>`).join('')}</tbody></table></div>
    <div class="tbl-wrap" style="max-height:520px"><table class="dt"><thead><tr><th>State or territory</th><th class="n">Organisations</th><th class="n">Revenue</th><th class="n">Market value</th></tr></thead><tbody>${sRows.map(x => `<tr><td><button class="lnk" data-act="st" data-st="${x.st}">${esc(G.names[x.st] || x.st)}</button></td><td class="n">${x.n}</td><td class="n">${fmtB(x.r) || ''}</td><td class="n">${fmtB(x.mv) || ''}</td></tr>`).join('')}</tbody></table></div></div>`;
}

// ---------- globe ----------
const GL = {rot:[-78, -18, 0], k:1, spin:!REDUCED, drag:null, raf:0, last:0, pause:0, hover:null, w:0, h:0, dpr:1, ready:false, onScreen:true};
function globeSetup() {
  if (GL.ready) return; GL.ready = true;
  const cvs = $('#globe'); GL.cv = cvs; GL.ctx = cvs.getContext('2d');
  GL.proj = d3.geoOrthographic().clipAngle(90).precision(1.2);
  GL.feats = topoFeatures(D.geo.world, Object.keys(D.geo.world.objects)[0]);
  GL.land = {type:'FeatureCollection', features:GL.feats}; GL.borders = topoMesh(D.geo.world, Object.keys(D.geo.world.objects)[0], 2); GL.grat = d3.geoGraticule10();
  new ResizeObserver(() => { globeSize(); globeDraw(); }).observe($('#mvGlobe'));
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { GL.onScreen = es[0].isIntersecting; if (GL.onScreen) globeKick(); }).observe(cvs);
  cvs.addEventListener('pointerdown', e => { GL.drag = {x:e.clientX, y:e.clientY, r:GL.rot.slice(), moved:0, id:e.pointerId}; cvs.classList.add('drag'); });
  cvs.addEventListener('pointermove', e => {
    if (GL.drag && e.pointerId === GL.drag.id) { const dx = e.clientX - GL.drag.x, dy = e.clientY - GL.drag.y, s = 0.32 / GL.k; GL.drag.moved = Math.max(GL.drag.moved, Math.hypot(dx, dy));
      if (GL.drag.moved > 3 && !GL.drag.cap) { try { cvs.setPointerCapture(e.pointerId); } catch (err) {} GL.drag.cap = true; }
      GL.rot = [GL.drag.r[0] + dx * s, e.pointerType === 'touch' ? GL.drag.r[1] : Math.max(-75, Math.min(75, GL.drag.r[1] - dy * s)), 0]; GL.pause = performance.now() + 4000; hideC(); globeRequest(); return; }
    const hit = globeHit(e); if (hit !== GL.hover) { GL.hover = hit; globeRequest(); }
    if (hit) { const a = GL.agg.get(hit); showC(e, `<b>${esc(metroName(hit))}</b><br>${a.n} organisation${a.n === 1 ? '' : 's'}: ${handSplit(a.who.n)}${a.r ? '<br>Revenue ' + fmtB(a.r) : ''}${a.mv ? ' · value ' + fmtB(a.mv) : ''}`); } else hideC(); });
  const end = e => { if (!GL.drag) return; const click = GL.drag.moved < 5; GL.drag = null; cvs.classList.remove('drag'); if (click) { const hit = globeHit(e); if (hit) pickCity(hit); else if (state.mapCity) { state.mapCity = ''; renderMap(); } } };
  cvs.addEventListener('pointerup', end); cvs.addEventListener('pointercancel', () => { GL.drag = null; cvs.classList.remove('drag'); });
  cvs.addEventListener('pointerleave', () => { if (GL.hover) { GL.hover = null; globeDraw(); } hideC(); });
  cvs.addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); GL.k = Math.max(1, Math.min(5, GL.k * (e.deltaY < 0 ? 1.12 : 1 / 1.12))); globeSize(); globeDraw(); }, {passive:false});
}
function globeSize() {
  const box = $('#mvGlobe'), w = Math.max(280, box.clientWidth || 600), h = Math.round(Math.min(w * .82, 640)), dpr = Math.min(window.devicePixelRatio || 1, 2);
  GL.w = w; GL.h = h; GL.dpr = dpr; GL.cv.width = Math.round(w * dpr); GL.cv.height = Math.round(h * dpr); GL.cv.style.height = h + 'px';
  GL.proj.translate([w / 2, h / 2]).scale((Math.min(w, h) / 2 - 10) * GL.k);
}
function globeZoom(a) { if (a === 'in') GL.k = Math.min(5, GL.k * 1.35); else if (a === 'out') GL.k = Math.max(1, GL.k / 1.35); else { GL.k = 1; GL.rot = [-78, -18, 0]; } GL.pause = performance.now() + 3000; globeSize(); globeDraw(); }
function globeHit(e) {
  if (!GL.pts) return null; const r = GL.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = Infinity;
  for (const p of GL.pts) { const d = Math.hypot(p.x - x, p.y - y) - p.r; if (d < bd) { bd = d; best = p; } }
  return bd <= 6 ? best.key : null;
}
function renderGlobe() {
  globeSetup(); globeSize();
  const Y = state.year, mk = state.cityMetric; GL.agg = cityAgg(Y, 'metro'); MAP.lastAgg = GL.agg;
  const arr = [...GL.agg.values()].filter(a => aggVal(a, mk) > 0).sort((a, b) => aggVal(b, mk) - aggVal(a, mk)), mx = arr.length ? aggVal(arr[0], mk) : 1, R = bubR(mk === 'n' ? 19 : 22);
  GL.bubs = arr.map(a => ({key:a.key, ll:[CITY[a.key].lon, CITY[a.key].lat], r:R(aggVal(a, mk), mx), k:topHand(a.who[mk]), name:metroLabel(a.key)}));
  const selK = state.mapCity;
  GL.links = state.mapLinks || selK ? cityLinks(Y, 'metro', selK ? (l => l.s.city.m === selK || l.t.city.m === selK) : null) : [];
  GL.lmx = d3.max(GL.links, e => e.n) || 1;
  $('#mapH').textContent = 'The ownership globe';
  $('#mapSub').textContent = `${CITY_METRIC[mk][0]} by headquarters city in ${Y}${state.mapLinks || selK ? ', with the ownership links between cities' : ''}.${filterActive() ? ' Atlas filters applied.' : ''} Drag to turn the globe; click a city for its companies.`;
  cityLegend(mk, mx, R, state.mapLinks, !!selK);
  cityPanel(selK, null, selK ? GL.links : null, GL.agg, Y);
  cityRank(GL.agg, Y, mk, 'metro');
  if (selK && selK !== GL.lastSel) globeTurnTo(CITY[selK]);
  GL.lastSel = selK;
  GL.col = {sea:cv('--sea'), land:cv('--land'), line:cv('--land-line'), grat:cv('--grat'), ink:cv('--ink'), ink2:cv('--ink-2'), surf:cv('--surface'), out:cv('--tie-out'), inn:cv('--tie-in'), font:cv('--font-body'), kl:cv('--k-line'), unk:cv('--surface-2'), joint:cv('--k-fam')}; for (const k of ['wide', 'fam', 'state', 'corp', 'fund']) GL.col[k] = cv('--k-' + k);
  globeDraw(); globeKick();
}
// Turn the globe so a picked city faces the reader.
function globeTurnTo(c) {
  if (!c) return; const r0 = GL.rot.slice(); let l1 = -c.lon; while (l1 - r0[0] > 180) l1 -= 360; while (l1 - r0[0] < -180) l1 += 360;
  const r1 = [l1, Math.max(-60, Math.min(60, -c.lat * .8)), 0], it = d3.interpolate(r0, r1), t0 = performance.now(), dur = REDUCED ? 0 : 750;
  GL.pause = t0 + dur + 4000;
  const step = now => { const k = dur ? Math.min(1, (now - t0) / dur) : 1; GL.rot = it(d3.easeCubicInOut(k)); globeDraw(); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function globeRequest() { if (!GL.req) GL.req = requestAnimationFrame(() => { GL.req = 0; globeDraw(); }); }
function globeKick() { if (!GL.raf && GL.spin && GL.onScreen && state.mapView === 'globe' && state.tab === 'map') { GL.last = performance.now(); GL.raf = requestAnimationFrame(globeTick); } }
function globeStop() { if (GL.raf) cancelAnimationFrame(GL.raf); GL.raf = 0; }
function globeTick(now) {
  GL.raf = 0; if (!GL.spin || state.mapView !== 'globe' || state.tab !== 'map' || document.hidden || !GL.onScreen) return;
  // ~30 frames a second is smooth enough for a slow spin and halves the work on phones
  if (now - GL.last >= 32) { const dt = Math.min(96, now - GL.last); GL.last = now;
    if (!GL.drag && !GL.hover && now > GL.pause) { GL.rot = [GL.rot[0] + dt * .006, GL.rot[1], 0]; globeDraw(); } }
  GL.raf = requestAnimationFrame(globeTick);
}
function globeDraw() {
  if (!GL.ready || !GL.bubs || !GL.col) return;
  const c = GL.ctx, P = GL.proj.rotate(GL.rot), path = d3.geoPath(P, c), C2 = GL.col, selK = state.mapCity, center = [-GL.rot[0], -GL.rot[1]];
  c.setTransform(GL.dpr, 0, 0, GL.dpr, 0, 0); c.clearRect(0, 0, GL.w, GL.h);
  c.beginPath(); path({type:'Sphere'}); c.fillStyle = C2.sea; c.fill();
  c.beginPath(); path(GL.grat); c.strokeStyle = C2.grat; c.lineWidth = .6; c.stroke();
  c.beginPath(); path(GL.land); c.fillStyle = C2.land; c.fill();
  c.beginPath(); path(GL.borders); c.strokeStyle = C2.line; c.lineWidth = .6; c.stroke();
  c.beginPath(); path({type:'Sphere'}); c.strokeStyle = C2.ink2; c.globalAlpha = .35; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1;
  // ownership links as great circles
  for (const e of GL.links) {
    const A = CITY[e.a], B = CITY[e.b]; c.beginPath(); path({type:'LineString', coordinates:[[A.lon, A.lat], [B.lon, B.lat]]});
    c.strokeStyle = selK ? (e.a === selK ? C2.out : C2.inn) : C2[topHand(e.who)]; c.globalAlpha = selK ? .9 : .4; c.lineWidth = (selK ? 1.3 : .6) + Math.sqrt(e.n / GL.lmx) * (selK ? 3.2 : 2.6); c.stroke();
  }
  c.globalAlpha = 1;
  // bubbles on the visible side
  const partners = new Set(); if (selK) GL.links.forEach(e => { partners.add(e.a); partners.add(e.b); });
  GL.pts = [];
  for (const b of GL.bubs) {
    if (d3.geoDistance(b.ll, center) > Math.PI / 2 - .02) continue;
    const [x, y] = P(b.ll), r = b.r * Math.sqrt(GL.k), dim = selK && b.key !== selK && !partners.has(b.key);
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.globalAlpha = dim ? .2 : .85; c.fillStyle = C2[b.k]; c.fill(); c.globalAlpha = 1;
    c.lineWidth = b.key === selK || b.key === GL.hover ? 2 : 1; c.strokeStyle = b.key === selK || b.key === GL.hover ? C2.ink : b.k === 'unk' ? C2.kl : C2.surf; c.stroke();
    GL.pts.push({key:b.key, x, y, r, name:b.name, big:b.r, dim});
  }
  // labels, biggest first, no overlaps
  c.font = `600 11px ${C2.font}`; c.textBaseline = 'middle'; const boxes = [];
  for (const p of GL.pts.slice().sort((a, b) => (a.dim - b.dim) || b.big - a.big)) {
    if (boxes.length > 22) break; const tw = c.measureText(p.name).width, lx = p.x + p.r + 3, b = [lx, p.y - 8, tw, 16];
    if (lx + tw > GL.w - 4 || boxes.some(q => b[0] < q[0] + q[2] && b[0] + b[2] > q[0] && b[1] < q[1] + q[3] && b[1] + b[3] > q[1])) continue;
    boxes.push(b); c.lineWidth = 3; c.strokeStyle = C2.sea; c.globalAlpha = p.dim ? .5 : 1; c.strokeText(p.name, lx, p.y); c.fillStyle = C2.ink; c.fillText(p.name, lx, p.y); c.globalAlpha = 1;
  }
}

// ---------- financials tab ----------
// Parent whose figures already include this entity (reported inside it, or majority-owned by a parent with consolidated revenue).
function consolidatedInto(n) {
  const f = FIN[n.id]; if (f && f.w) return byId.get(f.w) || null;
  for (const l of n.inn) {
    if (!HOLD.has(l.k) || l.flag !== '' || l.p == null || l.p < 50 || !activeAt(l, YMAX)) continue;
    const pf = FIN[l.s.id]; if (pf && pf.r != null && !pf.sa) return l.s;
  }
  return null;
}
const FIN_PRESETS = [['Everything', {}], ['India', {cc:'IN'}], ['Indian banks', {cc:'IN', ind:'bank'}], ['State companies', {own:['state']}], ['Banking', {ind:'bank'}], ['Insurance', {ind:'ins'}], ['Oil & gas', {ind:'oil'}], ['Technology', {ind:'tech'}], ['AI labs', {ind:'ai'}], ['Automotive', {ind:'auto'}]];
function applyPreset(p) {
  state.filters = {ind:p.ind || '', region:'', cc:p.cc || '', own:new Set(p.own || ['private', 'state', 'gov'])};
  $$('#ownChips [data-own]').forEach(x => x.setAttribute('aria-pressed', state.filters.own.has(x.dataset.own))); fillSelects(); refresh({fit:true});
}
const hasOps = f => f && ['r', 'p', 'n', 'm', 'v', 'e'].some(k => f[k] != null) || (f && f.c);
function finRows() { return nodes.filter(n => alive(n, YMAX) && hasOps(FIN[n.id]) && (!filterActive() || passes(n, YMAX))); }
const whoNow = n => whoOf(n, YMAX).k;
function renderFin() {
  const el = $('#tab-fin');
  if (!el.dataset.init) {
    el.dataset.init = 1;
    const leg = keyHTML();
    el.innerHTML = `<div class="gfilters" id="finPre"><span class="eyebrow" style="margin-right:4px">Quick views</span>${FIN_PRESETS.map((p, i) => `<button class="fchip" data-pre="${i}">${esc(p[0])}</button>`).join('')}</div>
    <p class="sub" id="finIntro" style="margin:-4px 0 12px"></p>
    <dl class="kpis" id="finKpis"></dl>
    <div class="grid2"><div class="card chart"><h3>Size against profitability</h3><p class="sub">Each dot is a company: revenue across (log scale), profit margin up. A bigger dot means a higher market value. Click a dot to open the company.</p>${leg}<div id="finSc"></div></div>
    <div class="card chart"><h3>Whose hands each industry is in</h3><p class="sub">Combined latest revenue, split by who controls the company. Subsidiaries already counted in a parent are left out.</p>${leg}<div id="finInd"></div></div></div>
    <div class="lbgrid" id="finLB"></div>
    <div class="card" style="margin-top:16px"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-end"><div><h3>Scorecard</h3><p class="sub" id="finTSub"></p></div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input class="lfield" id="finQ" type="search" placeholder="Find a company" aria-label="Filter the scorecard" style="width:min(300px,100%)"><button class="btn ghost sm" data-act="fincsv">CSV</button></div></div>
    <div class="tbl-wrap" style="max-height:640px"><table class="dt" id="finT"></table></div><div id="finMore" style="margin-top:10px"></div></div>`;
    $('#finPre').addEventListener('click', e => { const b = e.target.closest('[data-pre]'); if (b) applyPreset(FIN_PRESETS[+b.dataset.pre][1]); });
    $('#finQ').addEventListener('input', () => { state.finAll = false; drawFinTable(); });
    el.addEventListener('click', e => {
      const s = e.target.closest('[data-fsort]'); if (s) { const k = s.dataset.fsort; state.finSort = {k, dir:state.finSort.k === k ? -state.finSort.dir : (k === 'name' || k === 'cc' || k === 'own' ? 1 : -1)}; drawFinTable(); return; }
      if (e.target.closest('[data-act="finmore"]')) { state.finAll = true; drawFinTable(); return; }
      if (e.target.closest('[data-act="fincsv"]')) { dlFin(); return; }
      const r = e.target.closest('[data-node]'); if (r) select(byId.get(r.dataset.node), {center:true, scroll:true});
    });
  }
  const rows = finRows(), base = rows.filter(n => !consolidatedInto(n));
  const S = fn => d3.sum(base, n => { const v = fn(FIN[n.id]); return v == null || isNaN(v) ? 0 : v; });
  const totR = S(f => f.r), totP = S(profitOf), totM = S(f => f.m), hR = {}; base.forEach(n => { if (FIN[n.id].r > 0) tally(hR, whoNow(n), FIN[n.id].r); });
  const pc = k => totR ? Math.round((hR[k] || 0) / totR * 100) : 0;
  const losers = rows.filter(n => profitOf(FIN[n.id]) < 0).length;
  $('#finIntro').textContent = `${fmtN(rows.length)} companies with figures${filterActive() ? ' (atlas filters applied; pick “Everything” to clear)' : ''}. Latest available year in US dollars; the timeline year does not apply here. Figures marked ≈ are approximate.`;
  $('#finKpis').innerHTML = `<div><dt>Combined revenue</dt><dd>${fmtB(totR) || '–'}<small>each group counted once</small></dd></div>
  <div><dt>Combined profit or loss</dt><dd class="${totP < 0 ? 'neg' : ''}">${fmtBs(totP) || '–'}<small>${losers} making a loss</small></dd></div>
  <div><dt>Combined market value</dt><dd>${fmtB(totM) || '–'}<small>${MK.data ? `listed companies; prices as of ${esc(mkWhen())}` : 'listed companies, 20–21 Oct 2026'}</small></dd></div>
  <div><dt>In state hands</dt><dd>${totR ? pc('state') + '%' : '–'}<small>${totR ? `of revenue; families and founders ${pc('fam')}%` : ''}</small></dd></div>`;
  $$('#finPre [data-pre]').forEach(b => { const p = FIN_PRESETS[+b.dataset.pre][1], f = state.filters, own = p.own || ['private', 'state', 'gov'];
    b.setAttribute('aria-pressed', (p.ind || '') === f.ind && (p.cc || '') === f.cc && !f.region && own.length === f.own.size && own.every(o => f.own.has(o))); });
  drawFinScatter(rows); drawFinInd(base); drawFinLB(rows); drawFinTable();
}
function drawFinScatter(rows) {
  const box = $('#finSc'); if (!box) return;
  const pts = rows.map(n => { const f = FIN[n.id], p = profitOf(f); return f.r > 0 && p != null && !f.rl ? {n, f, r:f.r, p, mg:p / f.r, v:worthOf(f), k:whoNow(n)} : null; }).filter(Boolean).sort((a, b) => b.r - a.r).slice(0, 1500);
  if (pts.length < 2) { box.innerHTML = '<p class="empty">Not enough companies with both revenue and profit in this view.</p>'; return; }
  const W = Math.max(320, Math.round(box.clientWidth) || 600), H = Math.round(Math.min(420, Math.max(300, W * .62))), m = {l:48, r:14, t:12, b:36};
  const x = d3.scaleLog().domain([d3.min(pts, d => d.r) * .8, d3.max(pts, d => d.r) * 1.25]).range([m.l, W - m.r]);
  const lo = Math.max(-.6, Math.min(-.1, d3.min(pts, d => d.mg))), hi = Math.min(.8, Math.max(.3, d3.max(pts, d => d.mg)));
  const y = d3.scaleLinear().domain([lo, hi]).nice().range([H - m.b, m.t]).clamp(true);
  const sz = d3.scaleSqrt().domain([0, d3.max(pts, d => d.v || 0) || 1]).range([2.6, Math.max(10, W / 45)]);
  const xt = [0.01, 0.1, 1, 10, 100, 1000].filter(v => v >= x.domain()[0] && v <= x.domain()[1]);
  const xl = v => v >= 1000 ? '$' + v / 1000 + 'T' : v >= 1 ? '$' + v + 'B' : '$' + v * 1000 + 'M';
  const [ylo, yhi] = y.domain(), off = d => d.mg < ylo || d.mg > yhi;
  const cands = [...pts.filter(d => d.n === state.selected), ...pts.filter(off).sort((a, b) => (b.v || 0) - (a.v || 0)), ...pts.slice().sort((a, b) => b.r - a.r).slice(0, W < 500 ? 7 : 14)];
  pts.sort((a, b) => (b.v || 0) - (a.v || 0));
  let s = `<svg class="fsc" viewBox="0 0 ${W} ${H}" role="img" aria-label="Scatter chart of revenue against profit margin"><g class="grid">`;
  for (const t of y.ticks(6)) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}"/>`;
  for (const t of xt) s += `<line y1="${m.t}" y2="${H - m.b}" x1="${x(t)}" x2="${x(t)}"/>`;
  s += `</g><g class="axis">${y.ticks(6).map(t => `<text x="${m.l - 6}" y="${y(t)}" dy=".32em" text-anchor="end">${Math.round(t * 100)}%</text>`).join('')}${xt.map(t => `<text x="${x(t)}" y="${H - m.b + 16}" text-anchor="middle">${xl(t)}</text>`).join('')}
  <text x="${W - m.r}" y="${H - 4}" text-anchor="end">Revenue →</text></g>`;
  s += `<line class="zero" x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}"/>`;
  for (const d of pts) { const r = d.v ? sz(d.v) : 3.2;
    s += `<circle class="pt" data-node="${d.n.id}" cx="${x(d.r).toFixed(1)}" cy="${y(d.mg).toFixed(1)}" r="${r.toFixed(1)}" style="${d.k === 'unk' ? 'fill:var(--bg);stroke:var(--k-line);stroke-width:1.2' : `fill:${handFill(d.k)};fill-opacity:.88;stroke:var(--surface);stroke-width:1.5`}"${d.n === state.selected ? ' class="pt sel"' : ''}></circle>`; }
  // labels: greedy placement, skipping any that would overlap one already placed
  const placed = [], seen = new Set(), fits = (x0, y0, w, h) => !placed.some(b => x0 < b[0] + b[2] && x0 + w > b[0] && y0 < b[1] + b[3] && y0 + h > b[1]);
  for (const d of cands) { if (seen.has(d.n)) continue; seen.add(d.n);
    const r = d.v ? sz(d.v) : 3.2, tx = x(d.r), ty = y(d.mg), nm = d.n.name.length > 22 ? d.n.name.slice(0, 21) + '…' : d.n.name, txt = nm + (off(d) ? ` (${fmtPct(d.mg)})` : ''), w = txt.length * 6.1 + 2, h = 13;
    for (const right of tx < W * .7 ? [true, false] : [false, true]) { const x0 = right ? tx + r + 4 : tx - r - 4 - w; if (x0 < m.l || x0 + w > W - 2) continue; if (!fits(x0, ty - 7, w, h)) continue;
      placed.push([x0, ty - 7, w, h]); s += `<text class="lbl" x="${(right ? x0 : x0 + w).toFixed(1)}" y="${ty.toFixed(1)}" dy=".32em" text-anchor="${right ? 'start' : 'end'}">${esc(txt)}</text>`; break; } }
  s += `<text class="axcap" x="${m.l + 4}" y="${y(hi) + 12}">Profit margin</text></svg>`;
  box.innerHTML = s;
  const byN = new Map(pts.map(d => [d.n.id, d]));
  box.querySelector('svg').addEventListener('mousemove', e => { const c = e.target.closest('circle.pt'); if (!c) { hideC(); return; } const d = byN.get(c.dataset.node);
    showC(e, `<b>${esc(d.n.name)}</b><br>${esc(COUNTRY[d.n.cc].name)} · ${esc(HANDS[d.k])}<br>Revenue ${fmtB(d.r)} · ${d.p < 0 ? 'loss' : 'profit'} ${fmtB(Math.abs(d.p))}<br>Margin ${fmtPct(d.mg)}${d.v ? ` · ${d.f.m != null ? 'value' : 'valued at'} ${fmtB(d.v)}` : ''}`); });
  box.querySelector('svg').addEventListener('mouseleave', hideC);
}
function drawFinInd(base) {
  const box = $('#finInd'); if (!box) return;
  const by = new Map();
  for (const n of base) { const f = FIN[n.id]; if (!(f.r > 0)) continue; const o = by.get(n.ind) || {ind:n.ind, who:{}, tot:0}; tally(o.who, whoNow(n), f.r); o.tot += f.r; by.set(n.ind, o); }
  const data = [...by.values()].sort((a, b) => b.tot - a.tot);
  if (!data.length) { box.innerHTML = '<p class="empty">No revenue figures in this view.</p>'; return; }
  const W = Math.max(320, Math.round(box.clientWidth) || 600), rowH = 26, H = data.length * rowH + 8, ml = Math.min(190, Math.round(W * .4)), mr = 62, maxCh = Math.floor((ml - 8) / 6.4), short = s => s.length > maxCh ? s.slice(0, maxCh - 1).trimEnd() + '…' : s;
  const x = d3.scaleLinear().domain([0, d3.max(data, d => d.tot)]).range([0, W - ml - mr]);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Revenue by industry, split by ownership">`;
  data.forEach((d, i) => { let x0 = ml; const yy = i * rowH;
    s += `<text class="ilbl" x="${ml - 8}" y="${yy + rowH / 2}" dy=".35em" text-anchor="end">${esc(short(IND[d.ind]))}</text>`;
    for (const c of HK) { if (!d.who[c]) continue; const w = Math.max(1, x(d.who[c]) - 2);
      s += `<rect class="seg" data-ind="${d.ind}" data-c="${c}" x="${x0.toFixed(1)}" y="${yy + 6}" width="${w.toFixed(1)}" height="${rowH - 12}" style="${handStyle(c)}"></rect>`; x0 += x(d.who[c]); }
    s += `<text class="ival" x="${(x0 + 6).toFixed(1)}" y="${yy + rowH / 2}" dy=".35em">${fmtB(d.tot)}</text>`; });
  box.innerHTML = s + '</svg>';
  const byI = new Map(data.map(d => [d.ind, d]));
  box.querySelector('svg').addEventListener('mousemove', e => { const r = e.target.closest('rect.seg'); if (!r) { hideC(); return; } const d = byI.get(r.dataset.ind), c = r.dataset.c;
    showC(e, `<b>${esc(IND[d.ind])}</b><br>${esc(HANDS[c])}: ${fmtB(d.who[c])} (${Math.round(d.who[c] / d.tot * 100)}%)<br>Industry total ${fmtB(d.tot)}`); });
  box.querySelector('svg').addEventListener('mouseleave', hideC);
}
function drawFinLB(rows) {
  const box = $('#finLB'); if (!box) return;
  const F = n => FIN[n.id], cc = n => esc(COUNTRY[n.cc].name);
  const owners = nodes.filter(n => alive(n, YMAX) && (!filterActive() || passes(n, YMAX))).map(n => ({n, sv:stakeValue(n)})).filter(d => d.sv.tot > 0).sort((a, b) => b.sv.tot - a.sv.tot).slice(0, 10);
  const lists = [
    ['Most profitable', 'Pre-tax profit where available, otherwise net.', rows.filter(n => profitOf(F(n)) > 0 && !F(n).w).sort((a, b) => profitOf(F(b)) - profitOf(F(a))).slice(0, 10).map(n => [n, fmtB(profitOf(F(n))), cc(n)])],
    ['Biggest losses', 'Including one-off write-downs.', rows.filter(n => profitOf(F(n)) < 0).sort((a, b) => profitOf(F(a)) - profitOf(F(b))).slice(0, 10).map(n => [n, '<span class="neg">▼ ' + fmtB(-profitOf(F(n))) + '</span>', cc(n)])],
    ['Most valuable', 'Market value; private valuations marked.', rows.filter(n => worthOf(F(n)) != null && (F(n).m != null || F(n).v != null) && !F(n).w).sort((a, b) => worthOf(F(b)) - worthOf(F(a))).slice(0, 10).map(n => [n, fmtB(worthOf(F(n))), cc(n) + (F(n).m == null ? ' · private valuation' : '')])],
    ['Largest customer bases', 'Customers, users or subscribers as each company counts them.', rows.filter(n => F(n).c).sort((a, b) => F(b).c[0] - F(a).c[0]).slice(0, 10).map(n => [n, fmtCount(F(n).c[0]), esc(F(n).c[1])])],
    ['Biggest listed portfolios', 'Stakes recorded in this atlas × today\'s market value.', owners.map(d => [d.n, fmtB(d.sv.tot), d.sv.parts.slice(0, 2).map(p => esc(p.t.name)).join(', ') + (d.sv.parts.length > 2 ? ` +${d.sv.parts.length - 2}` : '')])],
    ['Revenue per employee', 'Companies with at least 5,000 staff.', rows.filter(n => F(n).r > 0 && F(n).e >= 5000 && !F(n).rl).sort((a, b) => F(b).r / F(b).e - F(a).r / F(a).e).slice(0, 10).map(n => [n, '$' + fmtCount(F(n).r * 1e9 / F(n).e), cc(n)])],
  ];
  box.innerHTML = lists.map(([h, sub, items]) => `<div class="card lb"><h3>${h}</h3><p class="sub">${sub}</p>${items.length ? `<ol>${items.map(([n, v, sm]) => `<li><button class="lnk" data-node="${n.id}">${esc(n.name)}</button><span class="v">${v}</span><small>${sm}</small></li>`).join('')}</ol>` : '<p class="empty">None in this view.</p>'}</div>`).join('');
}
function dlFin() {
  const q = ($('#finQ').value || '').trim().toLowerCase(), F = n => FIN[n.id];
  const rows = finRows().filter(n => !q || (n.name + ' ' + COUNTRY[n.cc].name + ' ' + IND[n.ind]).toLowerCase().includes(q)).sort((a, b) => (F(b).r || 0) - (F(a).r || 0));
  saveFile('financial-scorecard.csv', toCSV([['Company', 'Country', 'Industry', 'Whose hands', 'Controlled by', 'Revenue US$bn', 'Pre-tax profit US$bn', 'Net profit US$bn', 'Market value US$bn', 'Private valuation US$bn', 'Employees', 'Customers', 'Period', 'Reported inside'],
    ...rows.map(n => { const f = F(n), par = consolidatedInto(n); return [n.name, COUNTRY[n.cc].name, IND[n.ind], HANDS[whoNow(n)], (whoOf(n, YMAX).u || {}).name || '', f.r == null ? '' : f.r, f.p == null ? '' : f.p, f.n == null ? '' : f.n, f.m == null ? '' : f.m, f.v == null ? '' : f.v, f.e == null ? '' : f.e, f.c ? f.c[0] : '', f.per || 'last 12 months', f.w && par ? par.name : '']; })]), 'text/csv');
}
function drawFinTable() {
  const q = ($('#finQ').value || '').trim().toLowerCase(), F = n => FIN[n.id];
  let rows = finRows().filter(n => !q || (n.name + ' ' + COUNTRY[n.cc].name + ' ' + IND[n.ind]).toLowerCase().includes(q));
  const mg = n => { const f = F(n), p = profitOf(f); return f.r > 0 && p != null && !f.rl ? p / f.r : null; };
  const ps = n => { const f = F(n), w = f.m != null ? f.m : f.v; return f.r > 0 && w != null ? w / f.r : null; };
  const key = {name:n => n.name.toLowerCase(), cc:n => COUNTRY[n.cc].name, own:n => HK.indexOf(whoNow(n)), r:n => F(n).r, p:n => profitOf(F(n)), mg, m:n => F(n).m != null ? F(n).m : F(n).v, ps, e:n => F(n).e, c:n => F(n).c ? F(n).c[0] : null}[state.finSort.k];
  const dir = state.finSort.dir;
  rows.sort((a, b) => { const A = key(a), B = key(b); if (A == null && B == null) return 0; if (A == null) return 1; if (B == null) return -1; return (A > B ? 1 : A < B ? -1 : 0) * dir; });
  const s = state.finSort, th = (k, l, cls) => `<th${cls ? ' class="' + cls + '"' : ''}><button data-fsort="${k}">${l}${s.k === k ? (s.dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`;
  const ap = (n, k) => F(n).src && F(n).src[k] === 'est' ? '≈' : '';
  const limit = state.finAll ? rows.length : 150;
  $('#finTSub').textContent = `${fmtN(rows.length)} companies. US dollars, latest year. Click a column to sort, a row to open the company in the atlas.`;
  $('#finT').innerHTML = `<thead><tr>${th('name', 'Company')}${th('cc', 'Country')}${th('own', 'Whose hands')}${th('r', 'Revenue', 'n')}${th('p', 'Profit / loss', 'n')}${th('mg', 'Margin', 'n')}${th('m', 'Value', 'n')}${th('ps', 'Value ÷ revenue', 'n')}${th('e', 'Employees', 'n')}${th('c', 'Customers', 'n')}</tr></thead><tbody>${rows.slice(0, limit).map(n => {
    const f = F(n), p = profitOf(f), m = mg(n), v = f.m != null ? f.m : f.v, par = consolidatedInto(n);
    return `<tr class="click" data-node="${n.id}"><td><span class="odot" style="--c:${handVar(n, YMAX)}"></span><b>${esc(n.name)}</b>${f.w && par ? `<div class="muted">inside ${esc(par.name)}</div>` : ''}</td><td>${esc(COUNTRY[n.cc].name)}</td><td>${esc((whoOf(n, YMAX).u && nmShort(whoOf(n, YMAX).u)) || HANDS[whoNow(n)])}</td>
    <td class="n">${f.r != null ? ap(n, 'r') + fmtB(f.r) : ''}</td><td class="n${p < 0 ? ' neg' : ''}">${p != null ? (p < 0 ? '▼ ' : '') + ap(n, f.p != null ? 'p' : 'n') + fmtB(Math.abs(p)) : ''}</td><td class="n${m < 0 ? ' neg' : ''}">${m != null ? fmtPct(m) : ''}</td>
    <td class="n">${v != null ? ap(n, f.m != null ? 'm' : 'v') + fmtB(v) + (f.m == null ? '<span class="muted"> pvt</span>' : '') : ''}</td><td class="n">${ps(n) != null ? ps(n).toFixed(1) + '×' : ''}</td><td class="n">${f.e != null ? fmtN(f.e) : ''}</td><td class="n">${f.c ? fmtCount(f.c[0]) : ''}</td></tr>`; }).join('')}</tbody>`;
  $('#finMore').innerHTML = rows.length > limit ? `<button class="btn ghost" data-act="finmore">Show all ${fmtN(rows.length)}</button>` : '';
}

// ---------- markets: every listed company worth US$10B or more ----------
// A daily list (TradingView screener, values in US dollars) kept on the atlas-data branch of the iron_mirror
// repository. The page carries a snapshot; the Android app downloads the newest file each day and serves it as
// live/companies.json. Atlas companies linked to a listing take their market value from the list.
const APP = window.AtlasApp && typeof window.AtlasApp.liveInfo === 'function' ? window.AtlasApp : null;
const SITE_URL = 'https://ninjapotato069.github.io/ownership-atlas/';
const MK = {data:null, info:null, bootBuilt:'', q:'', cc:'', sec:'', atlas:'', who:'', min:0, sort:{k:'m', dir:-1}, all:false, open:null, busy:false};
// "Owners mapped": mapped by hand (widely held companies included), or an owner was found for an added company.
const mkMapped = r => !!(r.node && (!r.node.auto || r.node.inn.some(l => HOLD.has(l.k) && l.flag !== 'X')));
function parseMarkets(j) {
  if (!j || j.v !== 1 || !Array.isArray(j.cols) || !Array.isArray(j.rows)) return null;
  const ix = {}; j.cols.forEach((c, i) => { ix[c] = i; });
  if (['s', 'n', 'cc', 'm'].some(c => ix[c] == null)) return null;
  const num = v => typeof v === 'number' && isFinite(v) ? v : null;
  const lab = (arr, v) => typeof v === 'number' ? (Array.isArray(arr) && typeof arr[v] === 'string' ? arr[v] : '') : typeof v === 'string' ? v : '';
  const rows = [];
  for (const r of j.rows) {
    if (!Array.isArray(r)) continue;
    const get = c => ix[c] == null ? null : r[ix[c]];
    const m = num(get('m')), name = get('n'), sym = get('s');
    if (m == null || m <= 0 || typeof name !== 'string' || typeof sym !== 'string') continue;
    const a = get('a'), rev = num(get('rev')), ni = num(get('ni'));
    rows.push({s:sym, n:name, cc:typeof get('cc') === 'string' ? get('cc') : '', sec:lab(j.sectors, get('sec')), ind:lab(j.industries, get('ind')),
      m:m / 1000, px:num(get('px')), d1:num(get('d1')), w1:num(get('w1')), m1:num(get('m1')), ytd:num(get('ytd')), y1:num(get('y1')),
      rev:rev == null ? null : rev / 1000, ni:ni == null ? null : ni / 1000, emp:num(get('emp')), ff:num(get('ff')), nsh:num(get('nsh')), node:typeof a === 'string' && a ? byId.get(a) || null : null});
  }
  if (rows.length < 100) return null;
  rows.sort((a, b) => b.m - a.m); rows.forEach((r, i) => { r.rank = i + 1; r.k = fold(r.n + ' ' + r.s); });
  const t = Date.parse(j.asOf);
  return {asOf:isFinite(t) ? new Date(t) : null, source:typeof j.source === 'string' ? j.source : '', countries:j.countries && typeof j.countries === 'object' ? j.countries : {}, rows, live:false,
    threshold:typeof j.threshold === 'number' ? j.threshold / 1e9 : 10};
}
const mkDay = d => d ? d.toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'}) : '';
// When the market list was taken: "Mon 16 Nov, 16:07" in the viewer's time; at weekends, "Fri 13 Nov close".
// The trading day runs from the Sydney open (about 23:00 UTC) to the New York close, as in pipeline/news.py.
const asOfText = () => {
  const s = (MK.data && MK.data.asOf) || (D.markets && D.markets.asOf) || D.builtAt || '', d = new Date(s);
  if (!s || isNaN(d)) return D.asOf || '';
  const t = new Date(d.getTime() + 36e5); let back = 0;
  while (t.getUTCDay() === 0 || t.getUTCDay() === 6) { t.setUTCDate(t.getUTCDate() - 1); back++; }
  const WD = 'Sun Mon Tue Wed Thu Fri Sat'.split(' '), MO = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), p2 = n => String(n).padStart(2, '0');
  return back ? `${WD[t.getUTCDay()]} ${t.getUTCDate()} ${MO[t.getUTCMonth()]} close`
    : `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}, ${p2(d.getHours())}:${p2(d.getMinutes())}`;
};
const mkWhen = asOfText;
const mkCountry = cc => COUNTRY[cc] ? COUNTRY[cc].name : MK.data && typeof MK.data.countries[cc] === 'string' ? MK.data.countries[cc] : cc;
const fmtV = v => v == null ? '' : v >= 1000 ? '$' + (v / 1000).toFixed(v >= 10000 ? 1 : 2) + 'T' : fmtB(v);
const fmtChg = x => x == null ? '' : (x > 0 ? '▲ ' : x < 0 ? '▼ ' : '') + Math.abs(x).toFixed(Math.abs(x) < 10 ? 1 : 0) + '%';
const chgCls = x => x < 0 ? 'neg' : '';
// Market values from the list replace the atlas's own for linked companies; gaps in revenue, profit and staff are
// filled from it too. The originals are kept so a newer list can be applied cleanly.
const FIN_ORIG = new Map();
function applyMarketValues() {
  FIN_ORIG.forEach((orig, id) => { if (orig) FIN[id] = orig; else delete FIN[id]; });
  FIN_ORIG.clear();
  if (MK.data) for (const r of MK.data.rows) {
    const n = r.node, old = FIN[n ? n.id : ''];
    if (!n || (old && old.w) || FIN_ORIG.has(n.id)) continue;
    FIN_ORIG.set(n.id, old || null);
    const f = Object.assign({}, old || {}), src = Object.assign({}, (old && old.src) || {});
    f.m = r.m; src.m = 'live';
    if (f.r == null && r.rev > 0) { f.r = r.rev; src.r = 'live'; }
    if (f.p == null && f.n == null && r.ni != null) { f.n = r.ni; src.n = 'live'; }
    if (f.e == null && r.emp > 0) { f.e = r.emp; src.e = 'live'; }
    f.src = src; f.mk = r; FIN[n.id] = f;
  }
  SRC_TEXT.live = `${MK.data && MK.data.source || 'TradingView screener'}, prices as of ${mkWhen()} (refreshed several times a day)`;
  ENG.reset(); forgetAnswers(); TOPS = null; CTY = null;
}
function mkOwner(n) {
  const S = ENG.solve(YMAX), d = S.dec.get(n); if (!d) return '';
  if (ENG.CONTROL[d.how]) { const u = S.ult.get(n); return u && u !== n ? u.name : ''; }
  return d.how === 'joint' ? 'Joint control' : d.how === 'wide' ? 'Widely held' : '';
}
function mkRows(anyHands) {
  const q = fold(MK.q.trim()), qw = q.split(/\s+/).filter(Boolean);
  return MK.data.rows.filter(r => r.m >= MK.min && (!MK.cc || r.cc === MK.cc) && (!MK.sec || r.sec === MK.sec) && (anyHands || !MK.who || (r.node ? whoOf(r.node).k : 'unk') === MK.who) && (!qw.length || qw.every(w => r.k.includes(w))));
}
function fillMkSelects() {
  const rows = MK.data.rows, byC = d3.rollups(rows, v => d3.sum(v, r => r.m), r => r.cc).sort((a, b) => b[1] - a[1]);
  $('#mkCC2').innerHTML = `<option value="">All countries</option>` + byC.map(([c, v]) => `<option value="${esc(c)}">${esc(mkCountry(c))} (${rows.filter(r => r.cc === c).length})</option>`).join('');
  const secs = [...new Set(rows.map(r => r.sec).filter(Boolean))].sort();
  $('#mkSec2').innerHTML = `<option value="">All sectors</option>` + secs.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
  $('#mkCC2').value = MK.cc; $('#mkSec2').value = MK.sec; $('#mkMin').value = String(MK.min); if ($('#mkQ').value !== MK.q) $('#mkQ').value = MK.q;
}
// ---------- news: the day's biggest moves in value with headlines, deal news, market news (7 days) ----------
const NW = {day:'', kind:'all', q:'', more:new Set()};
const nwDays = () => (D.news && Array.isArray(D.news.days) ? D.news.days : []).filter(d => d && d.d);
const nwDate = (d, long) => { const t = new Date(d + 'T12:00:00Z'); return isNaN(t) ? d : t.toLocaleDateString('en-GB', long ? {weekday:'long', day:'numeric', month:'long', timeZone:'UTC'} : {weekday:'short', day:'numeric', month:'short', timeZone:'UTC'}); };
function nwWhen(at) {
  const t = Date.parse(at || ''); if (isNaN(t)) return '';
  const h = (Date.now() - t) / 3600000;
  if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min ago';
  if (h < 24) return Math.round(h) + ' h ago';
  return new Date(t).toLocaleString('en-GB', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
}
const nwLink = it => `<a href="${esc(it.u)}" target="_blank" rel="noopener noreferrer">${esc(it.t)}</a><small>${esc(it.src || '')}${it.src && it.at ? ' · ' : ''}${esc(nwWhen(it.at))}</small>`;
const nwMatch = (txt, q) => !q || String(txt || '').toLowerCase().includes(q);
function mkOpen(sym) {
  const r = MK.data.rows.find(x => x.s === sym); if (!r) return;
  if (r.node) { openCo(r.node); return; }
  Object.assign(MK, {q:r.n, cc:'', sec:'', who:'', min:0, all:false}); if (state.tab === 'markets') renderMarkets(); else openTab('markets');
}
function dlMarkets() {
  const rows = mkRows().sort((a, b) => b.m - a.m), v = x => x == null ? '' : x;
  saveFile('listed-companies.csv', toCSV([['Rank', 'Company', 'Symbol', 'Country', 'Sector', 'Industry', 'Market value US$bn', 'Price US$', 'Day %', '1 month %', 'This year %', '1 year %', 'Revenue US$bn', 'Net income US$bn', 'Employees', 'Free float %', 'Shareholders', 'Atlas id', 'In whose hands', 'Controlled by'],
    ...rows.map(r => [r.rank, r.node ? r.node.name : r.n, r.s, mkCountry(r.cc), r.sec, r.ind, +r.m.toFixed(2), v(r.px), v(r.d1), v(r.m1), v(r.ytd), v(r.y1), r.rev == null ? '' : +r.rev.toFixed(2), r.ni == null ? '' : +r.ni.toFixed(2), v(r.emp), v(r.ff), v(r.nsh), r.node ? r.node.id : '', r.node ? HANDS[whoOf(r.node).k] : '', r.node && whoOf(r.node).u ? whoOf(r.node).u.name : ''])]), 'text/csv');
}
// App: the daily download (done by the app, outside the page) and app updates.
function mkReadInfo() { try { const i = APP ? JSON.parse(APP.liveInfo()) : null; return i && typeof i === 'object' ? i : null; } catch (e) { return null; } }
const mkTime = ms => ms ? new Date(ms).toLocaleString('en-GB', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'}) : '';
// when the market list was taken (a rebuild without a new list keeps the older time)
const dataDay = () => asOfText();
function appUpdate(info) {
  return info && info.latestCode > info.appCode && /^https:\/\/(github\.com\/[\w.-]+\/[\w.-]+\/releases\/|ninjapotato069\.github\.io\/ownership-atlas\/)/.test(info.apk || '') ? info : null;
}
function mkStatus() {
  const pill = $('#mkPill'); if (!pill) return;
  const info = MK.info;
  if (!APP) {   // the published site rebuilds several times a day; a copy elsewhere points to it
    pill.className = 'mkpill on';
    pill.innerHTML = /(^|\.)github\.io$/.test(location.hostname) ? `<i></i>Data of ${esc(dataDay())} · refreshed several times a day`
      : `<i></i>Data of ${esc(dataDay())} · <a href="${SITE_URL}" target="_blank" rel="noopener">newest version</a>`;
    return;
  }
  const ok = info && !info.error;
  pill.className = 'mkpill ' + (ok ? 'on' : 'warn');
  pill.innerHTML = `<i></i>${D.fromApp ? 'Downloaded' : 'Built in'} · data of ${esc(dataDay())}`;
  const box = $('#mkLive'); box.hidden = false;
  const up = appUpdate(info);
  box.innerHTML = `<div class="row"><h3>Updates</h3><button class="btn sm" data-act="mksync"${MK.busy ? ' disabled' : ''}>${MK.busy ? 'Checking…' : 'Check now'}</button></div>
  <p>The app checks for a newer atlas when it opens or comes back to the screen, and about once a day in the background: today's market values and news, companies that crossed $3 billion, and owners found since.${info && info.pageUpdates ? ' New features and fixes arrive the same way, without reinstalling.' : ''}${info && info.lastTry ? ` Last checked ${esc(mkTime(info.lastTry))}.` : ''}</p>
  ${info && info.error ? `<p class="err">${esc(info.error)}</p>` : ''}
  ${up ? (up.canInstall && up.apkReady ? `<p><b>Version ${esc(up.latestName || '')} of the app is ready.</b> <button class="btn sm" data-act="install">Install</button></p>` : `<p><b>Version ${esc(up.latestName || '')} of the app is out.</b> <a href="${esc(up.apk)}" target="_blank" rel="noopener">Download it</a> and open the file to update; your settings stay.</p>`) : ''}`;
}
// A quiet check when the app opens or comes back to the screen (the site is rebuilt several times a day).
const QUIET = {at: 0};
function quietSync() {
  if (!APP || !APP.syncNow || MK.busy || document.hidden) return;
  const i = mkReadInfo(); if (!i || Date.now() - (i.lastTry || 0) < 20 * 60e3) return;
  QUIET.at = Date.now(); try { APP.syncNow(); } catch (e) { QUIET.at = 0; }
}
function mkSyncNow() { if (!APP || !APP.syncNow || MK.busy) return; QUIET.at = 0; MK.busy = true; mkStatus(); try { APP.syncNow(); } catch (e) { MK.busy = false; mkStatus(); } }
// Called by the app after each download attempt, with the same object liveInfo() returns.
window.atlasLive = function (info) {
  MK.busy = false;
  try { MK.info = typeof info === 'string' ? JSON.parse(info) : info; } catch (e) { MK.info = mkReadInfo(); }
  const i = MK.info || {};
  // Offer a reload only for a download made since the page started (a file the page could not use stays ignored).
  const newData = i.hasData && typeof i.dataBuiltAt === 'string' && i.dataBuiltAt > (D.builtAt || '') && i.dataBuiltAt !== MK.bootBuilt;
  const asked = i.manual && !(QUIET.at && Date.now() - QUIET.at < 180e3); QUIET.at = 0;
  if (i.pageUpdated || newData) updateReady(i.pageUpdated ? 'page' : 'data');
  else if (asked && i.error) toast(esc(i.error), 7000, {kind:'warn', key:'sync'});
  else if (asked) toast('The atlas is up to date.', 3200, {kind:'ok', key:'sync'});
  appUpdateNote(i);
  if (state.tab === 'markets') mkStatus();
  dockSync();
};
// ---------- directory ----------
function renderDirectory() {
  const el = $('#tab-directory'), Y = state.year;
  if (!el.dataset.init) {
    el.dataset.init = 1;
    el.innerHTML = `<div class="dirc"><p class="sub" id="dirSub"></p>
    <div class="filt"><input class="lfield" id="dirQ" type="search" placeholder="Name, country or industry" aria-label="Filter the directory"><select class="lfield" id="dirSrc" aria-label="Which names"><option value="">All names</option><option value="hand">Mapped by hand</option><option value="auto">Added automatically</option><option value="owned">Added, with owners found</option></select><button class="btn ghost" data-act="dircsv">CSV</button></div>
    <div class="tbl-wrap" style="max-height:640px"><table class="dt" id="dirT"></table></div><div id="dirMore" style="margin-top:10px"></div></div>`;
    $('#dirQ').addEventListener('input', () => { state.dirAll = false; renderDirectory(); });
    $('#dirSrc').addEventListener('change', () => { state.dirAll = false; renderDirectory(); });
    el.addEventListener('click', e => { const s = e.target.closest('[data-dsort]'); if (s) { const k = s.dataset.dsort; state.dirSort = {k, dir:state.dirSort.k === k ? -state.dirSort.dir : 1}; renderDirectory(); return; }
      const m = e.target.closest('[data-act="more"]'); if (m) { state.dirAll = true; renderDirectory(); return; }
      if (e.target.closest('[data-act="dircsv"]')) { dlDirectory(); return; }
      const r = e.target.closest('tr[data-node]'); if (r) select(byId.get(r.dataset.node), {center:true, scroll:true}); });
  }
  const q = ($('#dirQ').value || '').trim().toLowerCase();
  const src = $('#dirSrc').value, srcOk = n => !src || (src === 'hand' ? !n.auto : src === 'auto' ? n.auto : n.auto && n.inn.length > 0);
  let rows = nodes.filter(n => srcOk(n) && (!filterActive() || passes(n, Y)) && (!q || (n.name + ' ' + COUNTRY[n.cc].name + ' ' + IND[n.ind]).toLowerCase().includes(q)));
  const status = n => n.f > Y ? (n.fu ? 'Not shown before ' + YMAX : 'Not yet founded') : ghostAt(n, Y) ? (absorbedInto(n) ? 'Merged ' + n.e : 'Ended ' + n.e) : n.e === Y ? 'Ends ' + Y : 'Active';
  const owners = n => n.inn.filter(l => activeAt(l, Y) && HOLD.has(l.k) && l.flag !== 'X').sort((a, b) => (b.p || 0) - (a.p || 0));
  const hcount = n => n.out.filter(l => activeAt(l, Y) && HOLD.has(l.k) && l.flag !== 'X' && !ghostAt(l.t, Y)).length;
  const s = state.dirSort, key = {name:n => n.name.toLowerCase(), ind:n => IND[n.ind], cc:n => COUNTRY[n.cc].name, own:n => TYPE_LABEL[typeAt(n, Y)], f:n => n.f, st:n => status(n), h:n => hcount(n), rev:n => FIN[n.id] && FIN[n.id].r != null ? FIN[n.id].r : -1}[s.k];
  rows.sort((a, b) => { const A = key(a), B = key(b); return (A > B ? 1 : A < B ? -1 : 0) * s.dir; });
  $('#dirSub').textContent = `${fmtN(rows.length)} of ${fmtN(nodes.length)} shown${filterActive() ? ' (atlas filters applied)' : ''}. Ownership and status as of ${Y}. Click a row to open it in the atlas.`;
  const limit = state.dirAll ? rows.length : 150;
  const th = (k, l, cls) => `<th${cls ? ' class="' + cls + '"' : ''}><button data-dsort="${k}">${l}${s.k === k ? (s.dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`;
  $('#dirT').innerHTML = `<thead><tr>${th('name', 'Name')}${th('ind', 'Industry')}${th('cc', 'Country')}${th('own', 'Ownership')}${th('f', 'Founded', 'n')}${th('st', 'Status')}<th>Main owners</th>${th('h', 'Holdings', 'n')}${th('rev', 'Revenue', 'n')}</tr></thead><tbody>${rows.slice(0, limit).map(n => { const o = owners(n).slice(0, 2); const t = typeAt(n, Y);
    return `<tr class="click" data-node="${n.id}"><td><span class="odot" style="--c:${handVar(n, Y)}"></span><b>${esc(n.name)}</b><div class="muted">${esc(n.desc)}</div></td><td>${esc(IND[n.ind])}</td><td>${esc(COUNTRY[n.cc].name)}</td><td>${esc(TYPE_LABEL[t])}</td><td class="n">${n.fu ? '–' : n.f}</td><td>${status(n)}</td><td class="muted">${o.map(l => esc(l.s.name) + (l.p != null ? ' (' + fmtP(l.p) + ')' : '')).join(', ') || '–'}</td><td class="n">${hcount(n) || ''}</td><td class="n">${FIN[n.id] && FIN[n.id].r != null && !FIN[n.id].w ? fmtB(FIN[n.id].r) : ''}</td></tr>`; }).join('')}</tbody>`;
  $('#dirMore').innerHTML = rows.length > limit ? `<button class="btn ghost" data-act="more">Show all ${fmtN(rows.length)}</button>` : '';
}

function dlDirectory() {
  const Y = state.year, q = ($('#dirQ').value || '').trim().toLowerCase(), S = ENG.solve(Y);
  const rows = nodes.filter(n => (!filterActive() || passes(n, Y)) && (!q || (n.name + ' ' + COUNTRY[n.cc].name + ' ' + IND[n.ind]).toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name));
  saveFile(`directory-${Y}.csv`, toCSV([['Name', 'Id', 'Country', 'Region', 'Industry', `Ownership type (${Y})`, 'Founded', 'Ended', `Control (${Y})`, 'Controlled by', 'Ultimate controller', 'Revenue US$bn', 'Market value US$bn', 'Description'],
    ...rows.map(n => { const d = S.dec.get(n), c = S.ctrl.get(n), u = ENG.ultimate(n, Y), f = FIN[n.id] || {};
      return [n.name, n.id, COUNTRY[n.cc].name, REGION[COUNTRY[n.cc].region], IND[n.ind], TYPE_LABEL[typeAt(n, Y)], n.fu ? '' : n.f, n.e || '', d ? HOW[d.how] : (alive(n, Y) ? '' : 'Not active'), c ? c.name : '', u && u !== n ? u.name : '', f.r != null && !f.w ? f.r : '', f.m != null ? f.m : '', n.desc]; })]), 'text/csv');
}
// The whole dataset as two tables.
function dlDataset(which) {
  if (which === 'nodes') saveFile('ownership-atlas-names.csv', toCSV([['id', 'name', 'country', 'industry', 'ownership history', 'founded', 'ended', 'scale tier', 'headquarters', 'description', 'trivia'], ...nodes.map(n => [n.id, n.name, COUNTRY[n.cc].name, IND[n.ind], n.types.map(([y, t]) => y + ' ' + TYPE_LABEL[t]).join('; '), n.f, n.e || '', n.tier, n.city ? n.city.name : '', n.desc, n.triv || ''])]), 'text/csv');
  else saveFile('ownership-atlas-links.csv', toCSV([['owner id', 'owner', 'owned id', 'owned', 'kind', 'from', 'until', 'stake %', 'votes %', 'value US$bn', 'status', 'note'], ...links.map(l => [l.s.id, l.s.name, l.t.id, l.t.name, KIND[l.k].label, l.u ? '' : l.y, l.e || '', l.p == null ? '' : l.p, l.vt == null ? '' : l.vt === 'C' ? 'controls' : l.vt, l.v == null ? '' : l.v, l.flag === 'P' ? 'pending' : l.flag === 'X' ? 'failed' : 'completed', l.note || ''])]), 'text/csv');
}

// ---------- fallen giants ----------
const FATE_ICON = {x:'<path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', '!':'<path d="M6 2v5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="6" cy="9.6" r="1.2" fill="currentColor"/>', down:'<path d="M6 2v7M3 6.5L6 9.5 9 6.5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>', life:'<circle cx="6" cy="6" r="4" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="6" cy="6" r="1.4" fill="currentColor"/>', split:'<path d="M6 2v3M6 5L3 10M6 5l3 5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>'};
function renderFallen() {
  rendered.fallen = true;
  const el = $('#tab-fallen');
  const fates = ['All', ...Object.keys(FATE)].filter(f => f === 'All' || D.graveyard.some(g => g[6] === f));
  el.innerHTML = `<div class="gfilters" id="gF">${fates.map(f => `<button class="fchip" data-f="${esc(f)}" aria-pressed="${f === state.graveFate}">${esc(f)}<span class="c">${f === 'All' ? D.graveyard.length : D.graveyard.filter(g => g[6] === f).length}</span></button>`).join('')}
  <span class="spacer" style="flex:1"></span><select class="lfield" id="gSort" aria-label="Sort"><option value="new">Most recent first</option><option value="old">Oldest first</option><option value="in">India first</option></select></div><div class="graves" id="gList"></div>`;
  $('#gF').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; state.graveFate = b.dataset.f; $$('#gF [data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); drawGraves(); });
  $('#gSort').addEventListener('change', e => { state.graveSort = e.target.value; drawGraves(); });
  $('#gList').addEventListener('click', e => { if (e.target.closest('[data-act="grall"]')) { state.graveAll = true; drawGraves(); return; } const b = e.target.closest('[data-grave]'); if (!b) return; const n = byId.get(b.dataset.grave); const yr = +b.dataset.y; stopPlay(); exitStory(); state.selected = n; setYear(Math.max(n.f, Math.min(yr, YMAX)), {silent:true}); refresh(); showNet(); setTimeout(() => centerOn(n, 1.8), 300); });
  drawGraves();
}
function drawGraves() {
  let g = D.graveyard.filter(x => state.graveFate === 'All' || x[6] === state.graveFate);
  g = g.slice().sort((a, b) => state.graveSort === 'old' ? a[5] - b[5] : state.graveSort === 'in' ? ((b[2] === 'IN') - (a[2] === 'IN')) || b[5] - a[5] : b[5] - a[5]);
  const gAll = g.length; if (!state.graveAll) g = g.slice(0, 12);
  $('#gList').innerHTML = g.map(x => { const [id, name, cc, ind, born, fell, fate, peak, why, intent, triv] = x; const F = FATE[fate] || FATE['Broken up'];
    return `<article class="card grave"><div class="top"><div><h3>${esc(name)}</h3><div class="yrs">${born}–${fell} · ${esc(COUNTRY[cc].name)} · ${esc(IND[ind])}</div></div><span class="fate" style="--fc:${F.c}"><svg class="ic" viewBox="0 0 12 12" aria-hidden="true">${FATE_ICON[F.i]}</svg>${esc(fate)}</span></div>
    <dl><div><dt>At its peak</dt><dd>${esc(peak)}</dd></div><div><dt>Why it fell</dt><dd>${esc(why)}</dd></div><div><dt>What happened next</dt><dd>${esc(intent)}</dd></div></dl>
    ${triv ? `<p class="tv">${esc(triv)}</p>` : ''}${id ? `<div><button class="btn ghost" data-grave="${id}" data-y="${fell}">See it in the atlas, ${fell}</button></div>` : ''}</article>`; }).join('') + (gAll > g.length ? `<button class="morebtn" data-act="grall" style="grid-column:1/-1">Show all ${gAll}</button>` : '');
}

// ---------- method ----------
function renderMethod() {
  rendered.method = true;
  $('#tab-method').innerHTML = `<div class="notes">
  <section><h3>What this is</h3><p>An atlas of who owns and controls the world’s companies: ${fmtN(nodes.length)} organisations in ${new Set(nodes.map(n => n.cc)).size} countries, joined by ${fmtN(links.length)} ownership links from 1900 to today. It holds every listed company worth $3 billion or more, the large unlisted and state-owned ones, and the families, founders, states and funds behind them. India is covered in more depth: its banks, insurers, public sector companies and business groups are nearly all here.</p></section>
  <section><h3>How far to trust an answer</h3><p>Owners come from four places, in this order:</p><ul><li>Links mapped by hand with their dates and sources, mostly for the largest companies and for India.</li><li>Owners of ${fmtN(new Set(links.filter(l => l.note === 'Company filings, approximate').map(l => l.t)).size)} more companies, compiled between October and December 2026 from what companies and exchanges have published. These stakes are rounded and were not checked one by one against a filing.</li><li>Holders and parent companies recorded on Wikidata.</li><li>The reported free float, in 15 countries where it is a fair guide, among them the United States, Japan, the United Kingdom and Canada. Above 80%, less than a fifth of a company is held closely, too little for control by the rules below, so the atlas says that nobody seems to control it. Checked against companies with a known answer, that was right for 85 to 100% of them in these countries. In mainland China it was right for 28%, so it is not used there.</li></ul><p>Stakes change every day. Use the atlas to find the owner, and a filing before you rely on the number. ${MK.data ? `${fmtN(MK.data.rows.filter(r => !r.node || whoOf(r.node).k === 'unk').length)} of the ${fmtN(MK.data.rows.length)} listed companies have no recorded owner yet; most are smaller.` : ''}</p></section>
  <section><h3>One hundred shares</h3><p>Every company is drawn as a hundred squares, one for each percent of its shares. On the home page the hundred stand for the value of all listed companies together. A stake takes the colour of whoever controls the holder in the end, so a stake held by a company that a family controls is a family’s. Fund managers keep the funds’ colour, because they hold shares for the investors in their funds.</p></section>
  <section><h3>The colours</h3><ul><li><b>Red</b>: a state, through a government, a state company or a sovereign fund.</li><li><b>Blue</b>: a family, a founder or a foundation.</li><li><b>Green</b>: another company that nobody controls in turn.</li><li><b>Ochre</b>: an investment fund.</li><li><b>Grey</b>: no controlling owner. <b>An empty square</b>: not recorded.</li></ul><p>Every chart, map and list uses the same colours. They were checked for colour-blind readers.</p></section>
  <section><h3>Fund managers</h3><p>The holdings of Vanguard, BlackRock, State Street and Fidelity in ${fmtN(Object.keys(HOLDS.h).length)} of the largest companies come from their quarterly reports to the US regulator (Form 13F) for 30 September 2026, and those of Norway’s sovereign fund from its list for 30 June 2026.</p></section>
  <section><h3>Brands</h3><p>${fmtN(BRANDS.length)} brands are listed under the company that owns them, from general knowledge up to October 2026. Some are licensed or split by region: KitKat is Nestlé’s except in the United States, where Hershey makes it.</p></section>
  <section><h3>How to read a link</h3><ul><li>A link always points from owner to owned, and dots flow in that direction.</li><li><b>Acquisition</b>: control (usually 50% or more). <b>Merger</b>: the target stopped existing separately. <b>Stake</b>: a strategic or minority holding. <b>Funding</b>: a venture or growth round. <b>State takeover / bailout</b>: nationalisation, rescue capital or conservatorship. <b>Joint venture</b>, <b>Founder / parent</b> and <b>Bought a business</b> (an asset or division purchase, shown only in its year).</li><li>Line thickness follows the stake percentage where known.</li></ul></section>
  <section><h3>Assumptions</h3><ul><li>Years are completion years. Announced-but-pending deals (for example Nvidia–Hugging Face, Union Pacific–Norfolk Southern, the IDBI Bank sale) appear as dashed links from their announcement year.</li><li>Stakes are as at the deal or the latest public figure noted in the deal text; holdings change constantly, so treat them as approximate.</li><li>Values are headline values in nominal US dollars at the time; INR figures are kept in the notes. Many deals have no disclosed value, so dollar totals understate the real flows.</li><li>"Scale" (node size) is a rough 1–5 tier based on market value or assets, used only for legibility.</li><li>Merged companies can stay in the network as hollow outlines after they disappear, so you can see who absorbed whom: switch on "Absorbed &amp; defunct". "Smaller companies" adds those worth less than $40 billion.</li></ul></section>
  <section><h3>Financial figures</h3><ul><li><b>Revenue</b> is turnover for the latest available year. For listed companies it is the last 12 months, and <b>profit or loss</b> is pre-tax, both from companiesmarketcap.com on 20–21 October 2026. Pre-tax profit compares fairly across tax regimes; one-off gains and write-downs are included, and the biggest are noted (Vodafone Idea's AGR relief, Nissan's losses).</li><li>Unlisted and state-owned companies use their latest annual report or news coverage of it (mostly FY2025-26 for India); the period is shown with each figure. Figures marked ≈ are approximate, compiled from public reporting.</li><li><b>Market value</b> is on 20–21 October 2026; start-ups show their last private valuation. Banks' revenue is total income; insurers' is premium income where marked.</li><li>Loss-making listed companies come from the bottom of the same ranking (the biggest losses); smaller losses can be missing, which flatters the totals slightly.</li><li><b>Customers</b> are as each company counts them (customers, subscribers, users or accounts), so they are not strictly comparable.</li><li><b>Listed stakes</b> value an owner's holdings recorded in this atlas at today's market prices. Totals count each group once: subsidiaries consolidated by a parent in the dataset are left out.</li><li>Rupee figures: annual flows at ₹88.5 per dollar (FY2025-26 average); today's values at about ₹95 per dollar.</li></ul></section>
  <section><h3>Automatic updates</h3><p>The atlas rebuilds itself several times a day from its public repository, <a href="https://github.com/ninjapotato069/ownership-atlas" target="_blank" rel="noopener">github.com/ninjapotato069/ownership-atlas</a>. After the Asian, European and US closes, GitHub Actions reads TradingView's stock screener market by market (prices delayed, values in US dollars). It keeps one line per company, dropping second listings, preference shares and depositary receipts, and adds every listed company worth $3 billion or more that the hand-built map lacks. It then looks each one up on Wikidata for its founding year, description and owners, and publishes the new atlas at <a href="https://ninjapotato069.github.io/ownership-atlas/" target="_blank" rel="noopener">ninjapotato069.github.io/ownership-atlas</a>. The Android app checks for it whenever it is opened.</p>
  <p>${fmtN(nodes.filter(n => n.auto).length)} companies came in this way: ${fmtN(nodes.filter(n => n.auto && EXT[n.id].s).length)} listed companies and ${fmtN(nodes.filter(n => n.auto && !EXT[n.id].s).length)} of their owners, with ${fmtN(links.filter(l => l.note === 'Wikidata').length)} ownership links. Owners come from Wikidata's parent-organisation statements and from holders with a stated stake of 10% or more, or a state. A link with a start date counts as a deal of that year; one without is shown in the current year only, marked "year unknown". Volunteers keep Wikidata up and it can lag behind, so these links are labelled "Wikidata". The ${fmtN(nodes.filter(n => !n.auto).length)} names mapped by hand, and their links, always take precedence.</p>
  <p>A company joins at $3 billion and leaves after 30 days below $1.5 billion. Where Wikidata has no founding year, the field is left blank and the company appears on the timeline only in the current year. Companies with no owners or holdings found stay out of the network picture; they are in search, the company list and the directory. For companies in the list, market value, and missing revenue, profit and staff numbers, come from the screener.</p></section>
  <section><h3>Coverage limits</h3><p>No dataset can hold every company in the world. Every listed company worth $3 billion or more is now included automatically (see Automatic updates), but the owners of ${MK.data ? fmtN(MK.data.rows.filter(r => !r.node || whoOf(r.node).k === 'unk').length) : 'many'} mostly smaller ones are not recorded. Checked on 21 October 2026, the hand-built part includes every company in the global top 200 by market value and the top 100 by revenue on companiesmarketcap.com (leaving out StoneX and Bullish, whose revenue is gross trading turnover, and Christian Dior SE, a holding company for LVMH), all of India's 100 most valuable listed companies, the largest unlisted private and state-owned giants, and the leaders of every industry listed in the filters (from chemicals, airlines and hospitals to sports, education and crypto), along with central banks, pension funds, development banks and foundations. Below that it is selective: expect gaps among mid-sized companies, co-operative banks beyond the two largest, and financial figures for many unlisted state companies and smaller Indian banks and insurers.</p></section>
  <section><h3>Recent events checked for this edition</h3><ul>
  <li><a href="https://www.chronicleindia.in/current-affairs/18314-ccea-approves-sale-of-6072-stake-in-idbi-bank" target="_blank" rel="noopener">IDBI Bank sale to Fairfax approved (Oct 2026)</a></li>
  <li><a href="https://www.wdbo.com/news/trending/paramount-warner-bros-deal-closes-two-companies-become-skydance/AKSMLY5JSZCT3ENELQBLRZMG5Q/" target="_blank" rel="noopener">Paramount–Warner Bros. Discovery closes as Skydance</a></li>
  <li><a href="https://en.wikipedia.org/wiki/Initial_public_offering_of_SpaceX" target="_blank" rel="noopener">SpaceX IPO (June 2026)</a> and <a href="https://menastartupdigest.com/?p=48251" target="_blank" rel="noopener">Cursor acquisition</a></li>
  <li><a href="https://mediaoffice.ae/en/news/2026/jun/18-06/emirates-nbd-and-rbl-bank-announce-the-successful-completion-of-the-landmark-strategic-investment" target="_blank" rel="noopener">Emirates NBD completes 60% of RBL Bank</a></li>
  <li><a href="https://www.business-standard.com/markets/news/smbc-completes-20-percent-acquisition-yes-bank-top-shareholder-stake-125091800652_1.html" target="_blank" rel="noopener">SMBC completes 20% of Yes Bank</a></li>
  <li><a href="https://nsearchives.nseindia.com/corporate/walimbelk_12032026111949_BFSAllianzTransactionCompletion12March2025.pdf" target="_blank" rel="noopener">Allianz's full exit from Bajaj Life Insurance and Bajaj General (Mar 2026)</a>; <a href="https://bsmedia.business-standard.com/_media/bs/data/announcements/bse/08012026/f8bf721d-53ab-40f6-8c57-6f170590d86f.pdf" target="_blank" rel="noopener">23% tranche split (Jan 2026)</a>; <a href="https://filingreader.com/news-wire/mumbai/2025-10-07/bajaj-finserv-buys-allianz-stake-renames-insurance-subsidiaries" target="_blank" rel="noopener">renaming (Oct 2025)</a></li>
  <li><a href="https://www.mexc.com/news/1005530" target="_blank" rel="noopener">OpenAI cap table and $852B round</a>; <a href="https://w.media/anthropic-valuation-touches-us-965-billion-surpassing-openai/" target="_blank" rel="noopener">Anthropic's $965B Series H</a></li>
  <li><a href="https://www.clearygottlieb.com/news-and-insights/news-listing/google-completes-32-billion-acquisition-of-wiz" target="_blank" rel="noopener">Google completes Wiz</a>; <a href="https://betanews.com/article/nvidia-confirms-plans-to-acquire-ai-firm-hugging-face/" target="_blank" rel="noopener">Nvidia to buy Hugging Face</a></li>
  <li><a href="https://axios.com/2026/01/23/tiktok-deal-trump-app-ban" target="_blank" rel="noopener">TikTok US joint venture closes</a>; <a href="https://thewrap.com/industry-news/deals-ma/electronic-arts-goes-private-55-billion-buyout-closes" target="_blank" rel="noopener">EA goes private</a></li>
  <li><a href="https://www.hsbc.com/investors/hsbc-proposal-to-privatise-hang-seng-bank" target="_blank" rel="noopener">HSBC privatises Hang Seng Bank</a>; <a href="https://www.ansa.it/amp/english/news/business/2026/07/08/unicredit-says-it-owns-47.59-of-commerzbank-after-takeover-offer_d2e5438e-9d3a-4d30-ae0e-316186a6ed2c.html" target="_blank" rel="noopener">UniCredit at 47.6% of Commerzbank</a></li>
  <li>Added 21 Oct 2026: <a href="https://companiesmarketcap.com/" target="_blank" rel="noopener">global market-value</a>, <a href="https://companiesmarketcap.com/largest-companies-by-revenue/" target="_blank" rel="noopener">revenue</a> and <a href="https://companiesmarketcap.com/india/largest-companies-in-india-by-market-cap/" target="_blank" rel="noopener">India</a> rankings; <a href="https://www.theblock.co/post/391075/stripe-valuation-jumps-to-159-billion-on-back-of-tender-offer" target="_blank" rel="noopener">Stripe at $159B</a>; <a href="https://thenextweb.com/news/databricks-closes-5-billion-round-at-190-billion-valuation" target="_blank" rel="noopener">Databricks at $190B</a>; <a href="https://www.newcastleherald.com.au/story/9341492/fast-fashion-company-shein-shares-slide-in-hk-debut/" target="_blank" rel="noopener">Shein's Hong Kong listing</a>; <a href="https://gruppe.schwarz/en/who-we-are/fiscal-year-2025" target="_blank" rel="noopener">Schwarz Group 2025</a>; <a href="https://www.ttnews.com/articles/cargill-fiscal-2025-revenue" target="_blank" rel="noopener">Cargill FY2025</a>; <a href="https://www.cpapracticeadvisor.com/2025/10/01/deloitte-tops-70-billion-in-global-revenue/170024/" target="_blank" rel="noopener">Deloitte</a>, <a href="https://www.cpapracticeadvisor.com/2025/10/28/pwc-reports-global-revenue-of-56-9-billion-in-2025/171838/" target="_blank" rel="noopener">PwC</a>, <a href="https://www.ey.com/en_gl/newsroom/2025/10/ey-announces-global-revenue-of-us-53-2b-for-fiscal-year-2025" target="_blank" rel="noopener">EY</a> and <a href="https://www.cpapracticeadvisor.com/2025/12/17/kpmg-sees-global-revenue-rise-to-39-8-billion-in-2025/175177/" target="_blank" rel="noopener">KPMG</a> revenue; <a href="https://oga-prod.angelone.in/news/stocks/ltimindtree-renamed-as-ltm-limited-following-receipt-of-fresh-certificate-of-incorporation" target="_blank" rel="noopener">LTIMindtree renamed LTM</a></li>
  <li>Second batch, 21 Oct 2026: <a href="https://ianslive.in/consortium-led-by-aditya-birla-group-acquires-rcb-for-rs-16660-crore-ld--20260324234708" target="_blank" rel="noopener">RCB sold to an Aditya Birla-led group</a>; <a href="https://www.uniindia.com/torrent-group-completes-acquiring-majority-stake-in-ipl-franchise-gujarat-titans/business-economy/news/3415876.html" target="_blank" rel="noopener">Torrent takes 67% of Gujarat Titans</a>; <a href="https://www.capgemini.com/news/press-releases/capgemini-completes-the-acquisition-of-wns-and-creates-a-global-leader-in-agentic-ai-powered-intelligent-operations/" target="_blank" rel="noopener">Capgemini completes WNS</a>; <a href="https://www.business-standard.com/markets/news/meesho-ipo-listing-brings-windfall-gain-shares-debut-with-46-premium-125121000217_1.html" target="_blank" rel="noopener">Meesho lists</a>; <a href="https://www.businesstoday.in/amp/latest/corporate/story/haldirams-hits-10-billion-valuation-as-ihc-alpha-wave-join-temasek-in-back-to-back-deals-470046-2025-03-31" target="_blank" rel="noopener">Temasek and IHC buy into Haldiram's</a>; <a href="https://www.theblock.co/post/374683/coinbase-invests-coindcx" target="_blank" rel="noopener">Coinbase invests in CoinDCX</a>; <a href="https://www.sdxcentral.com/news/bharti-completes-acquisition-of-245-percent-stake-in-bt/" target="_blank" rel="noopener">Bharti completes 24.5% of BT</a>; <a href="https://skift.com/2025/07/22/makemytrip-raises-3-1-billion-to-shrink-trip-com-groups-stake/" target="_blank" rel="noopener">MakeMyTrip shrinks Trip.com's stake</a>; <a href="https://www.ch-aviation.com/news/120603-etihad-airways-ownership-shifts-to-adq-sovereign-wealth-fund" target="_blank" rel="noopener">Etihad moves to ADQ</a></li>
  <li>Maps, 22 Oct 2026: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth boundaries</a>; headquarters checks such as <a href="https://coloradosun.com/2026/02/17/palantir-leaving-denver-moving-miami/" target="_blank" rel="noopener">Palantir's move to Miami</a>, <a href="https://en.wikipedia.org/wiki/Paramount_Skydance" target="_blank" rel="noopener">Paramount Skydance</a> and <a href="https://en.wikipedia.org/wiki/TikTok_USDS" target="_blank" rel="noopener">TikTok USDS</a></li>
  <li>Financials: <a href="https://companiesmarketcap.com/largest-companies-by-revenue/" target="_blank" rel="noopener">companiesmarketcap.com rankings</a>; <a href="https://www.bajajfinserv.in/finserv-digital-annual-report-fy26/fy-2026-the-numbers-that-defined-the-year.html" target="_blank" rel="noopener">Bajaj Finserv FY26 annual report</a>; <a href="https://www.ril.com/sites/default/files/2026-04/24042026_Media_Release_RIL_Q4_FY2025-26_Financial_and_Operational_Performance.pdf" target="_blank" rel="noopener">Reliance FY26 results (Jio, Retail, JioStar)</a>; <a href="https://indiantelevision.com/iworld/vodafone-idea-swings-to-fy26-profit-after-agr-relief-boost/" target="_blank" rel="noopener">Vodafone Idea FY26</a>; <a href="https://www.tribuneindia.com/news/business/tata-sons-fy26-profit-rises-21-8-to-rs-31961-crore-revenue-up-9/" target="_blank" rel="noopener">Tata Sons FY26</a>; <a href="https://morungexpress.com/air-india-air-india-express-fy26-net-loss-more-than-doubles-to-rs-22238-crore" target="_blank" rel="noopener">Air India FY26</a>; <a href="https://telecomtalk.info/bsnl-losses-widen-in-q4-fy26-things/1008487/" target="_blank" rel="noopener">BSNL FY26</a></li>
  <li><a href="https://www.webpronews.com/openais-billion-dollar-losses-mount-as-revenue-hits-25-billion-run-rate/" target="_blank" rel="noopener">OpenAI 2025</a>; <a href="https://axios.com/2026/08/17/anthropic-revenue-run-rate-ipo-openai" target="_blank" rel="noopener">Anthropic run rate</a>; <a href="https://sacra.com/c/bytedance" target="_blank" rel="noopener">ByteDance</a>; <a href="https://www.scmp.com/tech/big-tech/article/3348558/huaweis-profit-rises-86-2025-overall-performance-remains-steady" target="_blank" rel="noopener">Huawei 2025</a>; <a href="https://www.freemalaysiatoday.com/category/nation/2026/02/27/petronass-profit-drops-18-to-rm45-4bil-for-fy2025" target="_blank" rel="noopener">Petronas FY2025</a>; <a href="https://www.webull.com/news/15264502575490048" target="_blank" rel="noopener">Fortune China 500 (State Grid)</a>; <a href="https://www.forbes.com.au/news/billionaires/the-top-10-richest-people-in-the-world-october-2025/" target="_blank" rel="noopener">Forbes richest (Oct 2026)</a></li>
  <li>Markets edition, 24 Oct 2026: <a href="https://www.tradingview.com/screener/" target="_blank" rel="noopener">TradingView stock screener</a> (every listed company worth $10B or more, collected daily by GitHub Actions; cross-checked against <a href="https://companiesmarketcap.com/" target="_blank" rel="noopener">companiesmarketcap.com</a>); <a href="https://bsmedia.business-standard.com/_media/bs/data/announcements/bse/08012026/f8bf721d-53ab-40f6-8c57-6f170590d86f.pdf" target="_blank" rel="noopener">Bajaj Finserv filing on the Allianz stake purchase</a> and <a href="https://www.tipranks.com/news/company-announcements/bajaj-holdings-increases-stake-as-allianz-exits-bajaj-insurance-jvs" target="_blank" rel="noopener">BHIL's stake after Allianz's exit</a></li>
  <li>Control edition, 22 Oct 2026: <a href="https://investor.maersk.com/stock/major-shareholders" target="_blank" rel="noopener">Maersk major shareholders</a>; <a href="https://www.vodafone.com/news/newsroom/corporate-and-financial/vodafone-completes-safaricom-transaction" target="_blank" rel="noopener">Vodacom takes 55% of Safaricom</a>; <a href="https://www.itiger.com/news/2658096609" target="_blank" rel="noopener">Kioxia's shareholders</a>; <a href="https://www.businesstoday.in/amp/markets/stocks/story/adani-exits-awl-agri-for-rs-10874-crore-wilmar-becomes-majority-owner-with-64-stake-485161-2025-07-17" target="_blank" rel="noopener">Wilmar takes 64% of AWL</a>; <a href="https://motherson.com/storage/shareholding-structure/2024-25/Shareholding_pattern_31Dec2024.pdf" target="_blank" rel="noopener">Motherson shareholding</a>; <a href="https://filingreader.com/news-wire/mumbai/2025-09-01/gangwal-family-trust-rakesh-gangwal-reduce-interglobe-aviation-stake" target="_blank" rel="noopener">Gangwal's IndiGo sell-down</a>; <a href="https://ianslive.in/rekha-jhunjhunwala-transfers-Star-Health-shares-to-promoter-LLP-in-succession-linked-move-shares-slip--20260724151557" target="_blank" rel="noopener">Jhunjhunwala family and Star Health</a>; <a href="https://www.indiainfoline.com/company/niva-bupa-health-insurance-company-ltd/share-holding" target="_blank" rel="noopener">Niva Bupa shareholding</a>; <a href="https://news.ventureintelligence.com/private-equity/low-cost-airline-akasa-raises-$135-m-from-premji-invest,-ranjan-pai,-jhunjhunwala-family" target="_blank" rel="noopener">Akasa Air's 2025 round</a>; <a href="https://www.storyboard18.com/how-it-works/edtech-unicorn-physicswallah-ipo-propels-founders-to-billionaire-status-83775.htm" target="_blank" rel="noopener">PhysicsWallah founders</a>; <a href="https://www.modaes.com/global/companies/hampm-persson-family-continues-to-buy-back-shares-and-now-holds-657-of-the-groups-share-capital" target="_blank" rel="noopener">Persson family at 65.7% of H&amp;M</a>; <a href="https://www.revenuememo.com/p/who-owns-dell" target="_blank" rel="noopener">Dell's owners</a>; <a href="https://www.naspers.com/about/control-structure" target="_blank" rel="noopener">Naspers control structure</a>; <a href="https://en.wikipedia.org/wiki/Wallenberg_Foundations" target="_blank" rel="noopener">Wallenberg Foundations</a>; <a href="https://www.crnasia.com/news-network/2026/palo-alto-networks-completes-25b-acquisition-of-cyberark-for-identity-security-push" target="_blank" rel="noopener">Palo Alto completes CyberArk</a>; <a href="https://www.powermag.com/constellation-completes-acquisition-of-calpine-groups-have-55-gw-of-generation-capacity" target="_blank" rel="noopener">Constellation completes Calpine</a>; <a href="https://campaignlive.com/article/omnicom-completes-acquisition-ipg-creating-worlds-largest-ad-holding-company/1941216" target="_blank" rel="noopener">Omnicom completes IPG</a>; <a href="https://skillings.net/anglo-teck-emerges-finalizing-the-53b-anglo-american-teck-merger/" target="_blank" rel="noopener">Anglo American–Teck timetable</a></li>
  <li><a href="https://filingreader.com/news-wire/mumbai/2026-05-21/adani-power-completes-acquisition-of-jaiprakash-associates-power-assets" target="_blank" rel="noopener">Adani completes Jaiprakash Associates</a>; <a href="https://www.angelone.in/news/ipos/key-details-on-expected-price-and-listing-date-for-jio-platforms-ipo" target="_blank" rel="noopener">Jio Platforms IPO dates</a></li>
  </ul></section>
  <section><h3>Maps</h3><ul><li><b>Countries</b> shows whose hands most of each country's listed value is in, or shades it by organisations, revenue, market value, state-owned share or deals. Click a country to see where its companies own stakes abroad and which countries own stakes in it.</li><li><b>Cities</b>, <b>India</b> and the <b>Globe</b> place everyone at their headquarters city: the operational head office where it differs from the registered office (Axis Bank in Mumbai rather than Ahmedabad, Hyundai Motor India in Gurugram rather than Kancheepuram). Governments sit in their capital, families where their business is run and sports teams in their home city. Three entries have no single head office and are left off the city maps: Coinbase (remote-first), Stargate and the regional rural banks.</li><li>On the world maps, nearby suburbs are grouped into metro areas (Gurugram and Noida into Delhi NCR, Menlo Park and Palo Alto into the San Francisco Bay Area). The India map keeps them separate.</li><li>Boundaries are Natural Earth 1:10m data (public domain) in its India view, so Jammu &amp; Kashmir and Ladakh follow India's official boundary.</li><li>Maps follow the timeline year and the atlas filters. Revenue and market value are always the latest figures.</li></ul></section>
  <section><h3>Who controls whom</h3><p>Every company is traced up its chain of controlling owners for the year on the timeline. The rules, applied to completed deals only:</p><ul><li>Owners are grouped into blocks by who controls them, so Samsung Life and Samsung C&amp;T count as one Lee-family block.</li><li>A block with more than 50% of the votes has <b>majority control</b>. A takeover or state rescue with an undisclosed stake counts as <b>control</b>.</li><li>Otherwise the largest block has <b>effective control</b> at 30% of the votes, or 20% for a founder, promoter or joint-venture partner or a block of affiliated holders, unless a second block that also qualifies is within five points, or both are founders, promoters or partners (<b>joint control</b>, as at Titan, co-promoted by Tata and the Tamil Nadu state company TIDCO). Venture funding alone never counts.</li><li>Everything else has <b>no controlling owner</b>; the largest holder is still shown.</li><li>Where dual-class shares or holding structures give an owner more votes than shares, both are recorded (the Ford family: about 2% of the equity, 40% of the votes). "Controls the votes" marks owners known to control without a published figure.</li></ul><p>A <b>group</b> is an ultimate controller and everything below it. Group revenue counts each company once; <b>listed value</b> adds up the market values of the listed companies it controls, in full, the usual way group market value is reported; <b>stakes worth</b> multiplies each stake by market value, looking through unlisted holding companies and stopping at listed ones, whose prices already include their own holdings. <b>Effective stakes</b> multiply stakes along every ownership path, up to eight levels. Thresholds are a convention: real control also comes from board seats, shareholder agreements, golden shares and loans, which the atlas does not model.</p></section>
  <section><h3>Power and flows</h3><ul><li><b>Network power</b>: an owner's own size (the square root of revenue plus a quarter of market value, or a small amount by scale tier when there are no figures) plus 85% of the power of what it owns, in proportion to its stakes. Undisclosed controlling stakes count as half, other undisclosed stakes as 2%.</li><li><b>Brokers</b>: betweenness centrality (Brandes' algorithm) on the network of links active in the year, ignoring direction.</li><li><b>Cross-border ownership</b>: active holdings whose owner and owned company sit in different regions; stake value is stake × today's market value.</li><li><b>Who controls each economy</b>: each country's companies by the type and home of their ultimate controller, weighted by revenue (each group counted once) or by number.</li><li><b>Industry flows</b>: active holdings, or disclosed deal value to date, from the owner's industry to the owned company's.</li></ul></section>
  <section><h3>Search, links and downloads</h3><ul><li>Ctrl + K (⌘ K on a Mac) or / opens search: a company, brand, owner, country, story or command. A year opens the network in that year.</li><li>Every view has an address you can bookmark, such as #co-tata-motors, #country-IN or #groups--y-2008. "Copy link" builds it.</li><li>Alt + ← or → steps the year. Esc closes what is open.</li><li>Tables download as CSV and charts and the network as PNG images. On claude.ai you confirm each download; in the Android app the share sheet opens.</li></ul><div class="dlrow"><button class="btn sm" data-dlset="nodes">Download all ${fmtN(nodes.length)} names (CSV)</button><button class="btn ghost sm" data-dlset="links">Download all ${fmtN(links.length)} links (CSV)</button></div></section>
  </div>`;
  $('#tab-method').addEventListener('click', e => { const b = e.target.closest('[data-dlset]'); if (b) dlDataset(b.dataset.dlset); });
}

// ---------- themes ----------
// The choice is stored per browser; "Auto" follows the device (in the Android app, the system dark-mode setting).
const THEMES = [
  {id:'auto', name:'Auto', note:'Follows your device', sw:['#edf1ef', '#0a1011', '#13453f', '#2a78d6', '#eb6834', '#1baf7a']},
  {id:'light', name:'Day', note:'Light page, dark network', sw:['#edf1ef', '#0b1315', '#13453f', '#2a78d6', '#eb6834', '#1baf7a']},
  {id:'dark', name:'Night', note:'Dark throughout', sw:['#111a1c', '#0b1315', '#9fd8c9', '#3987e5', '#d95926', '#199e70']},
  {id:'paper', name:'Paper', note:'Newsprint and serif headlines', sw:['#f3eee4', '#fffdf8', '#8f2d1f', '#2b62a8', '#e0701e', '#1f9a6c']},
  {id:'vintage', name:'Vintage', note:'Old atlas: parchment and sea blue', sw:['#ece0c6', '#1f1a14', '#7a3b1d', '#3a85d4', '#d96c22', '#259a63']},
  {id:'terminal', name:'Terminal', note:'Amber on black, monospace', sw:['#0c0c0c', '#050505', '#ffb000', '#1f9be0', '#e0479e', '#22a861']},
  {id:'blueprint', name:'Blueprint', note:'Navy drafting table', sw:['#0e2c52', '#08203d', '#e8f1ff', '#3b8fd8', '#e06c26', '#1f9e6c']},
  {id:'contrast', name:'High contrast', note:'Strongest text and lines', sw:['#ffffff', '#000000', '#000000', '#0b62d6', '#e0601a', '#00875a']}
];
const THEME_BY = Object.fromEntries(THEMES.map(t => [t.id, t]));
let sysTheme = (/[?&]theme=(dark|light)\b/.exec(location.search) || [])[1] || null;
const darkMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
function savedTheme() { try { const t = localStorage.getItem('atlas-theme'); return THEME_BY[t] ? t : 'auto'; } catch (e) { return 'auto'; } }
function effectiveTheme() { const t = savedTheme(); return t !== 'auto' ? t : sysTheme || (darkMQ && darkMQ.matches ? 'dark' : 'light'); }
const swStyle = sw => `--a:${sw[0]};--b:${sw[1]};--c:${sw[2]};--p:${sw[3]};--s:${sw[4]};--g:${sw[5]}`;
function setTheme(choice, save) {
  const r = document.documentElement;
  if (choice === 'auto') { if (sysTheme) r.setAttribute('data-theme', sysTheme); else r.removeAttribute('data-theme'); }
  else r.setAttribute('data-theme', choice);
  if (save) { try { if (choice === 'auto') localStorage.removeItem('atlas-theme'); else localStorage.setItem('atlas-theme', choice); } catch (e) {} }
  themeChanged();
}
function themeChanged() {
  readTheme(); renderHisto();
  if (state.tab === 'map' && rendered.map) renderMap();
  tellApp();
}
// Android wrapper: match the status and navigation bars to the page.
function tellApp() {
  try {
    if (!window.AtlasApp || !AtlasApp.setBars) return;
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    if (!/^#[0-9a-f]{6}$/i.test(bg)) return;
    const n = parseInt(bg.slice(1), 16), lum = (.2126 * (n >> 16) + .7152 * ((n >> 8) & 255) + .0722 * (n & 255)) / 255;
    AtlasApp.setBars(bg, lum > .5);
  } catch (e) {}
}
window.__atlasTheme = function (t) { if (t !== 'dark' && t !== 'light') return; sysTheme = t; if (savedTheme() === 'auto') setTheme('auto'); };
if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener('change', () => { if (savedTheme() === 'auto' && !sysTheme) themeChanged(); });
// ---------- links, files and the command palette ----------
// ---------- notices ----------
// One stack above the bottom bar. A plain message leaves after a few seconds; one with something to do stays
// until it is used or closed. A notice with a key replaces the earlier one with the same key.
const notesEl = $('#notes'), NOTES = new Map(); let noteSeq = 0;
const NOTE_ICON = {info:'i', ok:'✓', warn:'!', err:'!'};
function note(o) {
  const key = o.key || 'n' + (++noteSeq), kind = NOTE_ICON[o.kind] ? o.kind : 'info';
  closeNote(key, true);
  const el = document.createElement('div');
  el.className = 'ntc ' + kind + (o.sticky ? ' sticky' : ''); el.dataset.key = key; el.setAttribute('role', kind === 'err' ? 'alert' : 'status');
  el.innerHTML = `<span class="ntc-i" aria-hidden="true">${NOTE_ICON[kind]}</span><div class="ntc-b">${o.html}</div><button class="ntc-x" data-act="note-x" aria-label="Dismiss">✕</button>`;
  notesEl.appendChild(el);
  const rec = {el, t:0, onclose:o.onclose || null}; NOTES.set(key, rec);
  if (!o.sticky) rec.t = setTimeout(() => closeNote(key), o.ms || 4200);
  // three at most: the oldest message that needs no answer makes room
  if (NOTES.size > 3) { const old = [...NOTES.keys()].find(k => k !== key && !NOTES.get(k).el.classList.contains('sticky')); if (old) closeNote(old, true); }
  return key;
}
function closeNote(key, now, byUser) {
  const r = NOTES.get(key); if (!r) return; clearTimeout(r.t); NOTES.delete(key);
  if (byUser && r.onclose) { try { r.onclose(); } catch (e) { /* ignore */ } }
  if (now || REDUCED) r.el.remove(); else { r.el.classList.add('out'); setTimeout(() => r.el.remove(), 180); }
}
function toast(html, ms, o) { return note(Object.assign({html:/<\w/.test(html) ? html : `<span>${html}</span>`, ms}, o || {})); }
notesEl.addEventListener('click', e => { const x = e.target.closest('[data-act="note-x"]'); if (x) closeNote(x.closest('.ntc').dataset.key, false, true); });
// a sideways swipe throws a notice away
notesEl.addEventListener('pointerdown', e => {
  const n = e.target.closest('.ntc'); if (!n || e.pointerType === 'mouse' || e.target.closest('button,a,input')) return;
  const x0 = e.clientX; let dx = 0;
  const mv = ev => { dx = ev.clientX - x0; if (Math.abs(dx) > 8) { n.style.transform = `translateX(${dx}px)`; n.style.opacity = String(Math.max(.25, 1 - Math.abs(dx) / 240)); } };
  const up = () => { n.removeEventListener('pointermove', mv); n.removeEventListener('pointerup', up); n.removeEventListener('pointercancel', up);
    if (Math.abs(dx) > 84) closeNote(n.dataset.key, false, true); else { n.style.transform = ''; n.style.opacity = ''; } };
  n.addEventListener('pointermove', mv); n.addEventListener('pointerup', up); n.addEventListener('pointercancel', up);
});
function viewURL() {
  let base = location.href.split('#')[0];
  try { if (window.top !== window && document.referrer && /^https:\/\//.test(document.referrer)) base = document.referrer.split('#')[0]; } catch (e) {}
  return base + '#' + viewToken();
}
function copyLink() {
  const url = viewURL();
  const fallback = () => { const k = toast(`<span>Copy this link:</span><input readonly value="${esc(url)}" aria-label="Link to this view">`, 15000, {key:'link'}); const r = NOTES.get(k), i = r && r.el.querySelector('input'); if (i) { i.focus(); i.select(); } };
  try { navigator.clipboard.writeText(url).then(() => toast('Link to this view copied.', 3000, {kind:'ok', key:'link'}), fallback); } catch (e) { fallback(); }
}
// Files: the Android app saves through its bridge, claude.ai asks the viewer to confirm a download, and a saved
// copy of the page uses an ordinary download link.
const r2 = x => x == null || isNaN(x) ? '' : Math.round(x * 100) / 100;
function toCSV(rows) { return '﻿' + rows.map(r => r.map(v => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n'); }
function blobToB64(b) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(b); }); }
async function saveFile(name, data, mime) {
  const blob = data instanceof Blob ? data : new Blob([data], {type:mime + (/^text/.test(mime) ? ';charset=utf-8' : '')});
  try { if (window.AtlasApp && AtlasApp.saveFile) { AtlasApp.saveFile(name, mime, await blobToB64(blob)); return; } } catch (e) {}
  try {
    if (window.claude && typeof claude.use === 'function') {
      const dl = await claude.use('downloads');
      if (dl) { try { await dl.save({filename:name, data:blob}); toast('Saved ' + esc(name)); } catch (err) { const c = err && err.code; if (c !== 'declined') toast(c === 'rate_limited' ? 'A save is already waiting for your answer.' : 'Saving files is not available here.'); } return; }
    }
  } catch (e) {}
  try { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); toast('Downloading ' + esc(name)); }
  catch (e) { toast('Saving files is not available here.'); }
}
// SVG chart to PNG: inline the computed styles (CSS variables do not survive serialisation), paint the page background.
function svgToPng(svg, name) {
  const vb = svg.viewBox && svg.viewBox.baseVal, w = vb && vb.width || svg.clientWidth, h = vb && vb.height || svg.clientHeight, sc = 2;
  const clone = svg.cloneNode(true), src = [svg, ...svg.querySelectorAll('*')], dst = [clone, ...clone.querySelectorAll('*')];
  const P = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'opacity', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'paint-order', 'stroke-linejoin', 'stroke-linecap', 'visibility'];
  src.forEach((el, i) => { const cs = getComputedStyle(el); dst[i].setAttribute('style', P.map(p => p + ':' + cs.getPropertyValue(p)).join(';')); });
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); clone.setAttribute('width', w); clone.setAttribute('height', h);
  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect'), x0 = vb ? vb.x : 0, y0 = vb ? vb.y : 0;
  bg.setAttribute('x', x0); bg.setAttribute('y', y0); bg.setAttribute('width', w); bg.setAttribute('height', h); bg.setAttribute('style', 'fill:' + (getComputedStyle(svg.closest('.card,.mapwrap') || document.body).backgroundColor || '#fff'));
  clone.insertBefore(bg, clone.firstChild);
  const img = new Image();
  img.onload = () => { const c = document.createElement('canvas'); c.width = Math.round(w * sc); c.height = Math.round(h * sc); const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b && saveFile(name, b, 'image/png'), 'image/png'); };
  img.onerror = () => toast('Could not draw this chart as an image.');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
}
function saveNetworkPng() {
  const pad = 46, c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height + Math.round(pad * dpr);
  const x = c.getContext('2d'); x.fillStyle = C.bg; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = C.ink; x.font = `700 ${Math.round(16 * dpr)}px ${C.display}`; x.textBaseline = 'middle';
  const f = state.filters, bits = [f.ind ? IND[f.ind] : '', f.region ? REGION[f.region] : '', f.cc ? COUNTRY[f.cc].name : '', state.selected ? state.selected.name : ''].filter(Boolean);
  x.fillText(`Global Ownership Atlas · ${state.year}${bits.length ? ' · ' + bits.join(' · ') : ''}`, 14 * dpr, pad * dpr / 2);
  x.drawImage(canvas, 0, Math.round(pad * dpr));
  c.toBlob(b => b && saveFile(`ownership-network-${state.year}.png`, b, 'image/png'), 'image/png');
}
$('#zpng').addEventListener('click', saveNetworkPng);

// Command palette (Ctrl/⌘ + K or /): jump to anything, run commands, type a year.
const CMDK = {items:[], sel:0, prevFocus:null};
const fold = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const SEARCH = nodes.map(n => ({n, k:fold(n.name), w:fold(n.name).split(/[^a-z0-9]+/).filter(Boolean)}));
function scoreName(e, q, qw) {
  if (e.k === q) return 1000; if (e.k.startsWith(q)) return 800 - e.k.length;
  if (qw.every(t => e.w.some(w => w.startsWith(t)))) return 600 - e.k.length;
  if (e.k.includes(q)) return 400 - e.k.length;
  return -1;
}
// The letters in order, with gaps: a last resort for a slip of the finger ("relaince"), not mixed into real matches.
function looseScore(e, q) { let i = 0, first = -1; for (const ch of q) { i = e.k.indexOf(ch, i); if (i < 0) return -1; if (first < 0) first = i; i++; } return i - first > q.length * 2 ? -1 : 100 - e.k.length - (i - first); }
function searchNodes(qRaw, limit) {
  const q = fold(String(qRaw || '').trim()); if (!q) return [];
  const qw = q.split(/\s+/).filter(Boolean); let hits = [];
  for (const e of SEARCH) { const sc = scoreName(e, q, qw); if (sc >= 0) hits.push({e, s:sc}); }
  if (!hits.length && q.length >= 4) for (const e of SEARCH) { const sc = looseScore(e, q); if (sc >= 0) hits.push({e, s:sc}); }
  hits.sort((a, b) => b.s - a.s || b.e.n.tier - a.e.n.tier || (a.e.n.auto ? 1 : 0) - (b.e.n.auto ? 1 : 0) || b.e.n.deg - a.e.n.deg);
  return hits.slice(0, limit || 8).map(x => x.e.n);
}
function openCmd() { if (!$('#cmdk').hidden) return; CMDK.prevFocus = document.activeElement; $('#cmdk').hidden = false; $('#cmdQ').value = ''; CMDK.items = cmdSearch(''); CMDK.sel = 0; cmdRender(); $('#cmdQ').focus(); }
function closeCmd(restore) { if ($('#cmdk').hidden) return; $('#cmdk').hidden = true; if (restore !== false && CMDK.prevFocus && CMDK.prevFocus.focus) try { CMDK.prevFocus.focus(); } catch (e) {} }
function cmdRun(i) { const it = CMDK.items[i]; if (!it) return; closeCmd(false); setTimeout(() => it.run(), 0); }
$('#cmdBtn').addEventListener('click', openCmd);
$('#cmdKbd').textContent = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘ K' : 'Ctrl K';
$('#cmdQ').addEventListener('input', e => { CMDK.items = cmdSearch(e.target.value); CMDK.sel = 0; cmdRender(); });
$('#cmdQ').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); CMDK.sel = Math.min(CMDK.items.length - 1, CMDK.sel + 1); cmdRender(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); CMDK.sel = Math.max(0, CMDK.sel - 1); cmdRender(); }
  else if (e.key === 'Enter') { e.preventDefault(); cmdRun(CMDK.sel); }
  else if (e.key === 'Escape') { e.preventDefault(); closeCmd(); }
  else if (e.key === 'Tab') e.preventDefault();
});
$('#cmdList').addEventListener('mousemove', e => { const o = e.target.closest('[data-i]'); if (o && +o.dataset.i !== CMDK.sel) { CMDK.sel = +o.dataset.i; $$('#cmdList [role=option]').forEach(x => x.setAttribute('aria-selected', x === o)); } });
$('#cmdList').addEventListener('click', e => { const o = e.target.closest('[data-i]'); if (o) cmdRun(+o.dataset.i); });
$('#cmdk').addEventListener('click', e => { if (e.target.id === 'cmdk') closeCmd(); });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); $('#cmdk').hidden ? openCmd() : closeCmd(); return; }
  if (e.key === '/' && !e.target.matches('input,select,textarea') && $('#cmdk').hidden) { e.preventDefault(); openCmd(); }
});

// ====================================================================================================
// Ergonomics: the side tab, the bottom bar, pickers and suggestions drawn by the page, touch, updates
// ====================================================================================================
const UI_VERSION = '3.0';
const WHATS_NEW = [
  'The answer first: every company and owner has a page that opens with one sentence, who controls it, and its shares drawn as a hundred squares.',
  'An answer for 96% of the world’s listed value: the families, founders, states, companies and funds in control, and the companies that nobody controls.',
  'Search knows 1,900 brands. Type Maggi, Jaguar or WhatsApp to see who is behind them.',
  'Colour means one thing everywhere, maps and charts included: whose hands a company is in.',
  'Rankings of the biggest owners, and a page for every country: who controls its companies, and what its owners control abroad.',
  'Follow a company with the star and it stays on the home page with its owner, its price and its news.',
  'Five places at the bottom of the screen: Home, Owners, Companies, Explore and News. The network, maps, stories and every earlier view are inside them.',
  'The back button now goes back.'
];
const mq = q => (window.matchMedia ? matchMedia(q) : {matches:false});
const onMQ = (m, fn) => { if (m.addEventListener) m.addEventListener('change', fn); else if (m.addListener) m.addListener(fn); };
const narrowMQ = mq('(max-width:1000px)'), phoneMQ = mq('(max-width:760px)');
const isNarrow = () => !!narrowMQ.matches, isPhone = () => !!phoneMQ.matches;
const smooth = () => (REDUCED ? 'auto' : 'smooth');
// ---------- the side tab ----------
// A drawer from the right edge. On narrow screens it holds the profile of the selected company (wide screens show
// that beside the network), plus "Today" (status, updates, the day's moves and deals) and "Menu" (every section,
// tools, themes).
const DOCK = {open:false, pane:'today', prev:null};
const dock = $('#dock'), dockTab = $('#dockTab'), dockBody = $('#dockBody');
function placeSide() {
  const pane = $('#dockDetails'), stage = $('.stage');
  if (isNarrow()) { if (side.parentNode !== pane) pane.appendChild(side); }
  else { if (side.parentNode !== stage) stage.appendChild(side); if (DOCK.pane === 'details') DOCK.pane = 'today'; }
  $('#dockSeg [data-p="details"]').hidden = !isNarrow();
  dockShow(); dockSync();
}
function dockShow() {
  $$('#dockSeg [data-p]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.p === DOCK.pane)));
  $('#dockDetails').hidden = DOCK.pane !== 'details'; $('#dockToday').hidden = DOCK.pane !== 'today'; $('#dockMenu').hidden = DOCK.pane !== 'menu';
  if (!DOCK.open) return;
  if (DOCK.pane === 'today') renderDockToday(); else if (DOCK.pane === 'menu') renderDockMenu();
}
function openDock(pane) {
  if (!pane) pane = isNarrow() && state.selected ? 'details' : 'today';
  if (pane === 'details' && !isNarrow()) pane = 'today';
  DOCK.pane = pane;
  if (!DOCK.open) {
    DOCK.prev = document.activeElement; DOCK.open = true;
    dock.classList.add('open'); $('#dockScrim').classList.add('open'); document.body.classList.add('dock-open'); dockTab.setAttribute('aria-expanded', 'true');
    const pg = $('.page'); if (pg && 'inert' in pg) pg.inert = true;
    hideC(); showTip(null); acClose();
  }
  dockShow(); dockBody.scrollTop = 0;
  try { dock.focus({preventScroll:true}); } catch (e) { /* ignore */ }
}
function closeDock() {
  if (!DOCK.open) return;
  DOCK.open = false; dock.classList.remove('open'); $('#dockScrim').classList.remove('open'); document.body.classList.remove('dock-open'); dockTab.setAttribute('aria-expanded', 'false');
  const pg = $('.page'); if (pg && 'inert' in pg) pg.inert = false;
  const p = DOCK.prev; DOCK.prev = null; if (p && p.focus && document.contains(p)) { try { p.focus({preventScroll:true}); } catch (e) { /* ignore */ } }
}
function dockSync() {
  const upd = !!UPD.pending || !!appUpdate(MK.info);
  $('#dockDot').hidden = !(upd || (isNarrow() && !!state.selected));
  const d2 = $('#dockBtnDot'); if (d2) d2.hidden = !upd;
  if (DOCK.open) { if (DOCK.pane === 'today') renderDockToday(); else if (DOCK.pane === 'menu') renderDockMenu(); }
}
const APP_NAMES = {8:'1.7', 9:'1.8', 10:'1.9', 11:'2.0'};
const appName = i => (i ? String(i.appName || APP_NAMES[i.appCode] || '') : '');
function renderDockToday() {
  const el = $('#dockToday'), info = MK.info, mk = MK.data, up = appUpdate(info);
  const meta = ['Version ' + UI_VERSION];
  if (APP) { const an = appName(info); if (an) meta.push('app ' + an); if (info && info.lastTry) meta.push('checked ' + mkTime(info.lastTry)); }
  let h = `<div class="ey">Today</div><h2>Data of ${esc(dataDay())}</h2><p class="dmeta">${esc(meta.join(' · '))}</p>`;
  if (UPD.pending) h += `<div class="dupd"><p><b>${UPD.pending === 'page' ? 'A new version of the atlas is ready.' : 'Today’s data is ready.'}</b><small>It also switches by itself the next time you open the app.</small></p><button class="ibtn pri" data-act="reload">Update now</button></div>`;
  if (up) h += up.canInstall && up.apkReady
    ? `<div class="dupd"><p><b>App ${esc(up.latestName || '')} is ready to install.</b><small>Android asks you to confirm. Your settings stay.</small></p><button class="ibtn pri" data-act="install">Install</button></div>`
    : `<div class="dupd"><p><b>App ${esc(up.latestName || '')} is out.</b><small>Download it and open the file to install. Your settings stay.</small></p><a class="ibtn pri" href="${esc(up.apk)}" target="_blank" rel="noopener">Download</a></div>`;
  if (APP) h += `${info && info.error ? `<p style="color:var(--i-critical)">${esc(info.error)}</p>` : ''}<div class="pact"><button class="ibtn" data-act="dock-sync"${MK.busy ? ' disabled' : ''}>${MK.busy ? 'Checking…' : 'Check for updates'}</button></div>`;
  else h += `<p>${/(^|\.)github\.io$/.test(location.hostname) ? 'Refreshed after the Asian, European and US closes, and at weekends for news.' : `This copy is a snapshot. The <a href="${SITE_URL}" target="_blank" rel="noopener" style="color:var(--i-accent)">published atlas</a> is refreshed every weekday.`}</p>`;
  if (mk) {
    const rows = mk.rows, withD = rows.filter(r => r.d1 != null), day = withD.length ? d3.sum(withD, r => r.m * r.d1) / d3.sum(withD, r => r.m) : null;
    h += `<h3>Listed companies · ${esc(mkWhen())}</h3><dl class="statgrid"><div><dt>Combined value</dt><dd>${fmtV(d3.sum(rows, r => r.m))}</dd></div><div><dt>On the day</dt><dd class="${chgCls(day)}">${day == null ? '–' : fmtChg(day)}</dd></div><div><dt>Rose</dt><dd>${fmtN(withD.filter(r => r.d1 > 0).length)}</dd></div><div><dt>Fell</dt><dd>${fmtN(withD.filter(r => r.d1 < 0).length)}</dd></div></dl>`;
  }
  const day0 = nwDays()[0];
  if (day0) {
    const moves = Array.isArray(day0.moves) ? day0.moves : [], items = Array.isArray(day0.items) ? day0.items : [];
    const row = r => `<li>${r.a && byId.has(r.a) ? `<button class="nm" data-node="${esc(r.a)}"><span>${esc(r.n)}</span></button>` : `<button class="nm" data-msym="${esc(r.s)}"><span>${esc(r.n)}</span></button>`}<span class="meta${r.dv < 0 ? ' neg' : ''}">${r.dv < 0 ? '−' : '+'}${fmtB(Math.abs(r.dv) / 1000)} · ${fmtChg(r.d1)}</span></li>`;
    const top = moves.filter(r => r.dv > 0).slice(0, 3).concat(moves.filter(r => r.dv < 0).slice(0, 3));
    if (top.length) h += `<h3>Biggest moves in value · ${esc(nwDate(day0.d))}</h3><ul class="rel">${top.map(row).join('')}</ul>`;
    const deals = items.filter(i => i.k === 'deal').slice(0, 3);
    if (deals.length) h += `<h3>Deals in the news</h3><ul class="dnews">${deals.map(i => `<li><a href="${esc(i.u)}" target="_blank" rel="noopener noreferrer">${esc(i.t)}</a><small>${esc(i.src || '')}${i.src && i.at ? ' · ' : ''}${esc(nwWhen(i.at))}</small></li>`).join('')}</ul>`;
  }
  h += `<div class="pact"><button class="ibtn" data-go="news">All news</button><button class="ibtn" data-go="markets">Markets</button></div>`;
  el.innerHTML = h;
}
function renderDockMenu() {
  const el = $('#dockMenu'), cur = savedTheme(), was = el.querySelector('details') && el.querySelector('details').open;
  const grp = [['Owners', PLACES.owners], ['Companies', PLACES.companies], ['Explore', PLACES.explore], ['More', ['home', 'news', 'method']]];
  el.innerHTML = `${grp.map(([g, ks], i) => `<h3${i ? '' : ' style="margin-top:0"'}>${g}</h3><div class="dgrid">${ks.map(k => `<button class="ibtn" data-go="${k}"${k === state.tab ? ' aria-current="true"' : ''}>${esc(TAB_LABEL[k])}</button>`).join('')}</div>`).join('')}
  <h3>Tools</h3><div class="dgrid"><button class="ibtn" data-tool="search">Search</button><button class="ibtn" data-tool="link">Copy a link to this view</button><button class="ibtn" data-tool="full">Network full screen</button><button class="ibtn" data-tool="png">Save the network image</button><button class="ibtn" data-tool="data">Download the data</button><button class="ibtn" data-tool="reset">Reset filters and view</button></div>
  <h3 id="dockThemes">Colours</h3><div class="dthemes" role="radiogroup" aria-label="Colour theme">${THEMES.map(t => `<button role="radio" aria-checked="${t.id === cur}" data-theme-id="${t.id}"><span class="tsw" style="${swStyle(t.sw)}" aria-hidden="true"></span><span>${esc(t.name)}</span></button>`).join('')}</div>
  <h3>About</h3><p>Version ${UI_VERSION}${APP && appName(MK.info) ? ' · app ' + esc(appName(MK.info)) : ''} · data of ${esc(dataDay())}.</p>
  <details id="dockNew"${was ? ' open' : ''}><summary>New in version ${UI_VERSION}</summary><ul>${WHATS_NEW.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
}
function dockTool(k) {
  if (k === 'link') { copyLink(); return; }
  closeDock();
  if (k === 'search') openCmd();
  else if (k === 'png') { showNet(); setTimeout(saveNetworkPng, 300); }
  else if (k === 'full') { showNet(); setTimeout(() => setFull(true), 60); }
  else if (k === 'data') dlDataset('nodes');
  else if (k === 'reset') { showNet(); $('#resetAll').click(); }
}
dockTab.addEventListener('click', () => openDock());
{ const b = $('#dockBtn'); if (b) b.addEventListener('click', () => openDock('menu')); }
$('#dockScrim').addEventListener('click', closeDock);
dock.addEventListener('click', e => {
  const t = e.target;
  const p = t.closest('#dockSeg [data-p]'); if (p) { DOCK.pane = p.dataset.p; dockShow(); dockBody.scrollTop = 0; return; }
  if (t.closest('#dockX')) { closeDock(); return; }
  if (t.closest('#side')) {   // the profile handles its own buttons; here only what the drawer adds
    const a = t.closest('[data-act]');
    if (a && (a.dataset.act === 'center' || a.dataset.act === 'ego')) { closeDock(); showNet(); }
    else if (t.closest('[data-node]')) dockBody.scrollTop = 0;
    return;
  }
  const go = t.closest('[data-go]'); if (go) { closeDock(); goTo(go.dataset.go); return; }
  const tool = t.closest('[data-tool]'); if (tool) { dockTool(tool.dataset.tool); return; }
  const th = t.closest('[data-theme-id]'); if (th) { setTheme(th.dataset.themeId, true); renderDockMenu(); return; }
  const a = t.closest('[data-act]'); if (a) { if (a.dataset.act === 'dock-sync') { mkSyncNow(); renderDockToday(); } return; }   // "reload" and "install" are handled for the whole page
  const nb = t.closest('[data-node]'); if (nb) { const n = byId.get(nb.dataset.node); if (n) { if (!isNarrow()) closeDock(); select(n, {center:true, scroll:true}); } return; }
  const ms = t.closest('[data-msym]'); if (ms && MK.data) { closeDock(); openTab('markets', true); mkOpen(ms.dataset.msym); }
});
// a swipe to the right closes the drawer
{ let sw = null;
  dock.addEventListener('touchstart', e => { sw = e.touches.length === 1 ? {x:e.touches[0].clientX, y:e.touches[0].clientY, on:false} : null; }, {passive:true});
  dock.addEventListener('touchmove', e => { if (!sw) return; const dx = e.touches[0].clientX - sw.x, dy = e.touches[0].clientY - sw.y;
    if (!sw.on) { if (dx > 16 && dx > Math.abs(dy) * 1.7) sw.on = true; else if (Math.abs(dy) > 16 || dx < -16) { sw = null; return; } else return; }
    dock.style.transition = 'none'; dock.style.transform = `translateX(${Math.max(0, dx)}px)`; }, {passive:true});
  const end = e => { if (!sw) return; const on = sw.on, dx = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX - sw.x : 0; sw = null; dock.style.transition = ''; dock.style.transform = ''; if (on && dx > 90) closeDock(); };
  dock.addEventListener('touchend', end); dock.addEventListener('touchcancel', end); }

// ---------- the bottom bar (phones) ----------
// the bar steps aside while the keyboard is up
const TEXTY = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([readonly]),textarea';
document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches(TEXTY)) document.body.classList.add('kb'); });
document.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!a || !a.matches || !a.matches(TEXTY)) document.body.classList.remove('kb'); }, 80));

// ---------- the network under a finger ----------
// Swiping over the network scrolls the page. It takes one-finger drags only once it has been pinched in (or is
// full screen); two fingers always zoom and move it.
let fitK = 0, pinched = false, netTouch = null, netHintT = 0;
const netEngaged = () => wrap.classList.contains('full') || (pinched && fitK > 0 && tf.k > fitK * 1.06);
function netEngage() { canvas.classList.toggle('eng', netEngaged()); }
function zoomFilter(e) { if (e.type === 'touchstart') return e.touches.length > 1 || netEngaged(); return (!e.ctrlKey || e.type === 'wheel') && !e.button; }
function zoomed(e) {
  tf = e.transform; const se = e.sourceEvent;
  if (se && se.touches && se.touches.length > 1) pinched = true;
  if (pinched && fitK > 0 && tf.k <= fitK * 1.06) pinched = false;
  netEngage();
}
canvas.addEventListener('touchstart', e => { netTouch = e.touches.length === 1 ? {x:e.touches[0].clientX, y:e.touches[0].clientY} : null; }, {passive:true});
canvas.addEventListener('touchmove', e => {
  if (!netTouch || e.touches.length !== 1 || netEngaged()) return;
  const dx = e.touches[0].clientX - netTouch.x, dy = e.touches[0].clientY - netTouch.y;
  if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.3) { netTouch = null; const h = $('#netHint'); h.textContent = 'Pinch to zoom, then drag to move. Two fingers move it too.'; h.hidden = false; clearTimeout(netHintT); netHintT = setTimeout(() => { h.hidden = true; }, 2800); }
}, {passive:true});
function setFull(on) {
  on = !!on; if (wrap.classList.contains('full') === on) return;
  wrap.classList.toggle('full', on); document.body.classList.toggle('netfull', on);
  const b = $('#zfull'); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Leave full screen' : 'Network full screen'); b.title = on ? 'Leave full screen' : 'Full screen';
  if (on) { hideC(); showTip(null); }
  netEngage();
  setTimeout(() => { resize(); fitTo(vis.arr.filter(n => vis.core.has(n)), 30, 0);  }, 80);
}
$('#zfull').addEventListener('click', () => setFull(!wrap.classList.contains('full')));

// ---------- pickers: every <select> opens a list drawn by the page ----------
// The field itself stays a real <select> (so everything that reads its value or listens for "change" works as
// before); only the list is replaced: a sheet from the bottom on phones, a list under the field elsewhere.
const PICK = {sel:null, all:[], items:[], act:0, type:'', typeT:0};
const pick = $('#pick'), pickBox = $('.pickbox', pick), pickList = $('#pickList'), pickQ = $('#pickQ');
function pickTitle(sel) {
  const a = sel.getAttribute('aria-label'); if (a) return a;
  const lab = sel.closest('label'); if (lab) { const t = [...lab.childNodes].filter(x => x.nodeType === 3).map(x => x.textContent.trim()).join(' ').trim(); if (t) return t; }
  return 'Choose';
}
function pickRender() {
  const cur = PICK.sel.value;
  pickList.innerHTML = PICK.items.length ? PICK.items.map((o, i) => `<div role="option" id="pk-o${i}" data-i="${i}" class="${i === PICK.act ? 'act' : ''}" aria-selected="${o.v === cur}"><span class="ck" aria-hidden="true">${o.v === cur ? '✓' : ''}</span><span>${esc(o.t)}</span></div>`).join('') : '<div class="none">Nothing matches.</div>';
  const a = $('#pk-o' + PICK.act); if (a) a.scrollIntoView({block:'nearest'});
}
function pickFilter(q) {
  const k = fold(q.trim()); PICK.items = k ? PICK.all.filter(o => o.k.includes(k)) : PICK.all.slice();
  const cur = PICK.sel.value; PICK.act = Math.max(0, PICK.items.findIndex(o => o.v === cur)); pickRender();
}
function pickPlace() {
  const sheet = isPhone(); pick.classList.toggle('sheet', sheet); pick.classList.toggle('pop', !sheet);
  pickBox.style.cssText = ''; if (sheet) return;
  const r = PICK.sel.getBoundingClientRect(), w = Math.min(innerWidth - 16, Math.max(r.width, 250)), below = innerHeight - r.bottom - 12, above = r.top - 12, up = below < 230 && above > below;
  pickBox.style.width = w + 'px'; pickBox.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; pickBox.style.maxHeight = Math.max(160, Math.min(430, up ? above : below)) + 'px';
  if (up) pickBox.style.bottom = (innerHeight - r.top + 4) + 'px'; else pickBox.style.top = (r.bottom + 4) + 'px';
}
function openPick(sel) {
  if (PICK.sel === sel) return; if (PICK.sel) closePick(false);
  hideC(); acClose();
  PICK.sel = sel; PICK.type = '';
  PICK.all = [...sel.options].filter(o => !o.disabled).map(o => ({v:o.value, t:o.textContent.trim(), k:fold(o.textContent)}));
  $('#pickT').textContent = pickTitle(sel);
  pickQ.hidden = PICK.all.length <= 10; pickQ.value = '';
  pick.hidden = false; pickPlace(); pickFilter('');
  sel.setAttribute('aria-expanded', 'true');
  try { (!pickQ.hidden && !isPhone() ? pickQ : pickBox).focus({preventScroll:true}); } catch (e) { /* ignore */ }
  const a = $('#pk-o' + PICK.act); if (a) a.scrollIntoView({block:'center'});
}
function closePick(restore) {
  const sel = PICK.sel; if (!sel) return; PICK.sel = null; pick.hidden = true; sel.removeAttribute('aria-expanded');
  if (restore !== false && document.contains(sel)) { try { sel.focus({preventScroll:true}); } catch (e) { /* ignore */ } }
}
function pickChoose(i) {
  const o = PICK.items[i], sel = PICK.sel; if (!o || !sel) return;
  const changed = sel.value !== o.v; closePick();
  if (changed) { sel.value = o.v; sel.dispatchEvent(new Event('input', {bubbles:true})); sel.dispatchEvent(new Event('change', {bubbles:true})); }
}
const selOf = t => { const s = t && t.closest ? t.closest('select') : null; return s && !s.disabled && !s.multiple ? s : null; };
document.addEventListener('mousedown', e => { const s = selOf(e.target); if (!s || e.button) return; e.preventDefault(); openPick(s); }, true);
{ let pt = null;
  document.addEventListener('touchstart', e => { const s = selOf(e.target); pt = s && e.touches.length === 1 ? {s, x:e.touches[0].clientX, y:e.touches[0].clientY} : null; }, {capture:true, passive:true});
  document.addEventListener('touchend', e => { const p = pt; pt = null; if (!p) return; const t = e.changedTouches[0]; if (!t || Math.hypot(t.clientX - p.x, t.clientY - p.y) > 14) return; if (e.cancelable) e.preventDefault(); openPick(p.s); }, {capture:true, passive:false}); }
document.addEventListener('keydown', e => { const s = e.target; if (!s || s.tagName !== 'SELECT' || s.disabled || s.multiple) return;
  if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'F4') { e.preventDefault(); openPick(s); } }, true);
pick.addEventListener('click', e => { const o = e.target.closest('[data-i]'); if (o) { pickChoose(+o.dataset.i); return; } if (e.target === pick || e.target.closest('[data-act="pick-x"]')) closePick(); });
pickQ.addEventListener('input', () => pickFilter(pickQ.value));
pick.addEventListener('keydown', e => {
  const n = PICK.items.length;
  if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); closePick(); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) { PICK.act = Math.max(0, Math.min(n - 1, PICK.act + (e.key === 'ArrowDown' ? 1 : -1))); pickRender(); } }
  else if (e.key === 'Home' || e.key === 'End' || e.key === 'PageDown' || e.key === 'PageUp') { if (e.target === pickQ && (e.key === 'Home' || e.key === 'End')) return; e.preventDefault(); if (n) { PICK.act = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : Math.max(0, Math.min(n - 1, PICK.act + (e.key === 'PageDown' ? 8 : -8))); pickRender(); } }
  else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); pickChoose(PICK.act); }
  else if (pickQ.hidden && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {   // short lists: type the first letters
    clearTimeout(PICK.typeT); PICK.type += e.key; PICK.typeT = setTimeout(() => { PICK.type = ''; }, 700);
    const k = fold(PICK.type), i = PICK.items.findIndex(o => o.k.startsWith(k)); if (i >= 0) { PICK.act = i; pickRender(); }
  }
});
pickList.addEventListener('mousemove', e => { if (lastPtr !== 'mouse') return; const o = e.target.closest('[data-i]'); if (!o || +o.dataset.i === PICK.act) return; PICK.act = +o.dataset.i; $$('[role=option]', pickList).forEach(x => x.classList.toggle('act', x === o)); });
addEventListener('scroll', e => { if (PICK.sel && !isPhone() && !(e.target && e.target.nodeType === 1 && pick.contains(e.target))) closePick(false); }, {passive:true, capture:true});
addEventListener('resize', () => { if (PICK.sel) pickPlace(); });

// ---------- suggestions under a name field (in place of the browser's own list) ----------
const AC = {inp:null, items:[], act:0, lock:false, last:null};
const acList = $('#acList');
function acPlace() {
  const inp = AC.inp; if (!inp || acList.hidden) return;
  const r = inp.getBoundingClientRect(), vv = window.visualViewport, top0 = vv ? vv.offsetTop : 0, vh = vv ? vv.height + vv.offsetTop : innerHeight, vw = innerWidth;
  if (r.bottom < top0 || r.top > vh) { acClose(); return; }
  const w = Math.min(vw - 16, Math.max(r.width, 280)), below = vh - r.bottom - 10, above = r.top - top0 - 10, up = below < 150 && above > below;
  acList.style.width = w + 'px'; acList.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + 'px'; acList.style.maxHeight = Math.max(100, Math.min(340, up ? above : below)) + 'px';
  if (up) { acList.style.top = ''; acList.style.bottom = (innerHeight - r.top + 4) + 'px'; } else { acList.style.bottom = ''; acList.style.top = (r.bottom + 4) + 'px'; }
}
function acRender() {
  const inp = AC.inp; if (!inp) return;
  if (!AC.items.length) { acClose(); return; }
  acList.innerHTML = AC.items.map((n, i) => `<div role="option" id="ac-o${i}" data-i="${i}" class="${i === AC.act ? 'act' : ''}" aria-selected="${i === AC.act}"><span class="odot" style="--c:${handVar(n, state.year)}"></span><span class="t"><b>${esc(n.name)}</b><small>${esc(COUNTRY[n.cc].name)} · ${esc(IND[n.ind])}</small></span></div>`).join('');
  acList.hidden = false; inp.setAttribute('aria-expanded', 'true'); inp.setAttribute('aria-activedescendant', 'ac-o' + AC.act); acPlace();
  const cur = $('#ac-o' + AC.act); if (cur) cur.scrollIntoView({block:'nearest'});
}
function acAttach(inp) {
  if (AC.inp === inp) return; acClose(); AC.inp = inp;
  inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-controls', 'acList'); inp.setAttribute('aria-expanded', 'false');
}
function acUpdate() { if (!AC.inp) return; AC.items = searchNodes(AC.inp.value, 8); AC.act = 0; acRender(); }
function acClose() { acList.hidden = true; if (AC.inp) { AC.inp.setAttribute('aria-expanded', 'false'); AC.inp.removeAttribute('aria-activedescendant'); } }
function acChoose(i) {
  const n = AC.items[i], inp = AC.inp; if (!n || !inp) return;
  AC.last = {k:n.name.trim().toLowerCase(), n}; AC.lock = true; inp.value = n.name; acClose();
  try { inp.dispatchEvent(new Event('input', {bubbles:true})); inp.dispatchEvent(new Event('change', {bubbles:true})); } finally { AC.lock = false; }
  if (inp.hasAttribute('data-ac-go') && inp.form) { if (inp.form.requestSubmit) inp.form.requestSubmit(); else inp.form.dispatchEvent(new Event('submit', {bubbles:true, cancelable:true})); }
  if (lastPtr !== 'mouse' && document.activeElement === inp) inp.blur();   // put the keyboard away
}
const acOf = t => (t && t.matches && t.matches('input[data-ac]') ? t : null);
document.addEventListener('focusin', e => { const t = acOf(e.target); if (t) { acAttach(t); if (t.value.trim()) acUpdate(); } });
document.addEventListener('input', e => { const t = acOf(e.target); if (!t || AC.lock) return; acAttach(t); acUpdate(); });
document.addEventListener('keydown', e => {
  if (!AC.inp || e.target !== AC.inp || acList.hidden) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); AC.act = Math.max(0, Math.min(AC.items.length - 1, AC.act + (e.key === 'ArrowDown' ? 1 : -1))); acRender(); }
  else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); acChoose(AC.act); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); acClose(); }
}, true);
document.addEventListener('focusout', e => { if (e.target === AC.inp) setTimeout(() => { if (document.activeElement !== AC.inp) acClose(); }, 140); });
acList.addEventListener('mousedown', e => e.preventDefault());   // the typing cursor stays in the field
acList.addEventListener('click', e => { const o = e.target.closest('[data-i]'); if (o) acChoose(+o.dataset.i); });
addEventListener('scroll', e => { if (!acList.hidden && !(e.target && e.target.nodeType === 1 && acList.contains(e.target))) acPlace(); }, {passive:true, capture:true});
addEventListener('resize', () => { if (!acList.hidden) acPlace(); });
if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (!acList.hidden) acPlace(); });

// ---------- new versions ----------
// The app downloads newer data and newer versions of this page by itself. They are switched in at once when
// the app has just been opened and nothing was touched, otherwise the next time it comes back to the screen;
// a notice offers to switch now. A new app (rare) is fetched by the app too and installed with one tap.
const UPD = {pending:'', t0:performance.now(), touched:false};
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(t => addEventListener(t, () => { UPD.touched = true; }, {capture:true, passive:true}));
const ssGet = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
const ssSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } };
function applyUpdate() { ssSet('atlas-updated', JSON.stringify({kind:UPD.pending || 'data', at:Date.now(), y:Math.round(scrollY)})); location.reload(); }
function updateReady(kind) {
  UPD.pending = UPD.pending === 'page' ? 'page' : kind;
  const fresh = !UPD.touched && performance.now() - UPD.t0 < 30000 && Date.now() - (+ssGet('atlas-auto-at') || 0) > 60000 && !state.story && !state.playing;
  if (fresh) { ssSet('atlas-auto-at', String(Date.now())); applyUpdate(); return; }
  note({key:'update', kind:'ok', sticky:true, html:`<span>${UPD.pending === 'page' ? 'A new version of the atlas is ready.' : 'Today’s data is ready.'}</span><button class="btn sm" data-act="reload">Update now</button>`});
  dockSync();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) return; UPD.t0 = performance.now(); UPD.touched = false; if (UPD.pending) applyUpdate(); else setTimeout(quietSync, 1500); });
function appUpdateNote(info) {
  const up = appUpdate(info); if (!up) { closeNote('appupdate', true); return; }
  let d = null; try { d = JSON.parse(localStorage.getItem('atlas-app-later') || 'null'); } catch (e) { d = null; }
  if (d && d.code === up.latestCode && Date.now() - d.at < 3 * 86400000) return;
  const nm = esc(up.latestName || '');
  note({key:'appupdate', kind:'info', sticky:true,
    html:up.canInstall && up.apkReady ? `<span>App ${nm} is ready to install.</span><button class="btn sm" data-act="install">Install</button>` : `<span>App ${nm} is out.</span><a class="btn sm" href="${esc(up.apk)}" target="_blank" rel="noopener">Download</a>`,
    onclose:() => { try { localStorage.setItem('atlas-app-later', JSON.stringify({code:up.latestCode, at:Date.now()})); } catch (e) { /* ignore */ } }});
}
function afterUpdate() {   // once, when the page starts
  let j = null; try { j = JSON.parse(ssGet('atlas-updated') || 'null'); sessionStorage.removeItem('atlas-updated'); } catch (e) { j = null; }
  let seen = ''; try { seen = localStorage.getItem('atlas-ui-seen') || ''; localStorage.setItem('atlas-ui-seen', UI_VERSION); } catch (e) { seen = UI_VERSION; }
  const recent = j && Date.now() - j.at < 120000;
  if (recent && j.y > 0) setTimeout(() => scrollTo(0, j.y), 120);
  const newUi = seen ? seen !== UI_VERSION : !!(MK.info && MK.info.pageLive);
  if (newUi) note({key:'whatsnew', kind:'ok', ms:12000, html:`<span>Updated to version ${UI_VERSION}.</span><button class="btn sm" data-act="whatsnew">What’s new</button>`});
  else if (recent) note({kind:'ok', ms:3600, html:`<span>Updated. Data of ${esc(dataDay())}.</span>`});
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return; const act = a.dataset.act;
  if (act === 'reload') applyUpdate();
  else if (act === 'install') { try { if (APP && APP.installUpdate) APP.installUpdate(); } catch (err) { /* the Download link remains */ } }
  else if (act === 'whatsnew') { closeNote('whatsnew', true); openDock('menu'); const d = $('#dockNew'); if (d) { d.open = true; d.scrollIntoView({block:'start'}); } }
});
// Esc closes the innermost thing first
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || PICK.sel || !acList.hidden || !$('#cmdk').hidden) return;
  if (DOCK.open) { e.preventDefault(); e.stopPropagation(); closeDock(); }
  else if (wrap.classList.contains('full')) { e.preventDefault(); e.stopPropagation(); setFull(false); }
}, true);
$('#cmdX').addEventListener('click', () => closeCmd());
onMQ(narrowMQ, () => { placeSide(); if (state.tab === 'markets') drawMkTable(); });
onMQ(phoneMQ, () => { if (PICK.sel) pickPlace(); });

