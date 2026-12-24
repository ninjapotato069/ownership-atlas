// ====================================================================================================
// Whose hands is it in? One answer per entity, used by every view.
// ====================================================================================================
const HANDS = {wide:'No controlling owner', fam:'Families and founders', state:'States', corp:'Other companies', fund:'Investment funds', joint:'Two owners together', unk:'Not recorded'};
const HAND_ORDER = ['wide', 'fam', 'state', 'corp', 'fund', 'joint', 'unk'];
const HAND_OF = {gov:'state', psu:'state', fam:'fam', fund:'fund'};
const WIDE = new Set(D.wide || []), HOLDS = D.hold && D.hold.h ? D.hold : {m:[], h:{}, d:''}, MORE = D.more || {};
const kindOf = (n, Y) => HAND_OF[typeAt(n, Y || YMAX)] || 'corp';
let ROW = new Map();                                       // entity -> its line on the market list
const WHO = new Map();
// {k: hands, u: ultimate controller, d: the engine's decision, self: an owner rather than a company}
function whoOf(n, Y) {
  Y = Y || YMAX; const memo = Y === YMAX; if (memo && WHO.has(n)) return WHO.get(n);
  const S = ENG.solve(Y), d = S.dec.get(n) || {how:'none'}, me = kindOf(n, Y), row = memo ? ROW.get(n) : null; let r;
  if (ENG.CONTROL[d.how]) { const u = S.ult.get(n) || d.lead.s; r = {k:kindOf(u, Y), u, d}; }
  else if (d.how === 'joint') r = {k:'joint', d};
  else if (me !== 'corp' && !row) r = {k:me, d, self:typeAt(n, Y) !== 'psu'};
  else if (typeAt(n, Y) === 'psu') r = {k:'state', d};
  else if (d.how === 'wide' || WIDE.has(n.id) || HOLDS.h[n.id]) r = {k:'wide', d};
  // Free float above 80%: less than a fifth is held closely, too little for control by the atlas's own rules.
  else if (row && row.ff > 80 && d.how === 'none') r = {k:'wide', d, float:true};
  else r = {k:'unk', d};
  if (memo) WHO.set(n, r);
  return r;
}
// A coloured square wherever a name appears: whose hands it is in, in the year shown.
const handVar = (n, Y) => { const k = whoOf(n, Y).k; return k === 'unk' ? 'transparent;box-shadow:inset 0 0 0 1.5px var(--k-line)' : k === 'joint' ? 'var(--k-fam)' : `var(--k-${k})`; };
// The same colours for bars, dots and bubbles that stand for many companies.
const HK = ['wide', 'fam', 'state', 'corp', 'fund', 'joint', 'unk'];
const handFill = k => k === 'unk' ? 'var(--surface-2)' : `var(--k-${k === 'joint' ? 'fam' : k})`;
const handStyle = k => `fill:${handFill(k)}${k === 'unk' ? ';stroke:var(--k-line);stroke-width:1' : ''}`;
// A tally by hands: {wide: 3, fam: 2, …}; the largest recorded one; and in words.
const tally = (o, k, v) => { o[k] = (o[k] || 0) + v; };
const topHand = o => { let best = 'unk', m = 0; for (const k of HK) if (k !== 'unk' && (o[k] || 0) > m) { m = o[k]; best = k; } return best; };
const HAND_LOW = {wide:'with no controlling owner', fam:'in family or founder hands', state:'in state hands', corp:'owned by other companies', fund:'owned by funds', joint:'with two owners', unk:'not recorded'};
const handSplit = o => HK.filter(k => o[k]).sort((a, b) => (a === 'unk') - (b === 'unk') || o[b] - o[a]).map(k => `${fmtN(o[k])} ${HAND_LOW[k]}`).join(', ');
const sq = k => `<i class="sq ${k === 'unk' ? 'o' : k === 'joint' ? 'j' : 'k-' + k}" aria-hidden="true"></i>`;

// ---------- names in sentences ----------
const SHORT = {nbim:'Norway’s sovereign fund'}, IND1 = {grp:'Conglomerate', inv:'Investment firm', gov:'Government body', org:'International body'};
const nmShort = n => { if (SHORT[n.id]) return SHORT[n.id]; const s = n.name.replace(/\s*\([^()]*\)\s*$/, ''); return s.length > 2 ? s : n.name; };
const artOf = n => { const s = nmShort(n), t = typeAt(n, YMAX);
  return s !== 'State Street' && !/['’]s /.test(s) && (/^(Government|Kingdom|King|State|Emirate|Republic|Socialist Republic|Province|Family|Heirs|City|Cities|Canton)\b/.test(s) || / (famil(y|ies)|brothers|Foundations?|State|Federation|Confederation|Treasury|Government|provinces and cities|(control|family) trust)$/.test(s) || (/ (Group|Fund|Authority|Trust)$/.test(s) && t !== 'pvt' && t !== 'fund') || (/ (Fund|Authority)$/.test(s))) ? 'the ' : ''; };
const lowFirst = s => /^(Family|Heirs) of/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
const isPl = n => { const s = nmShort(n); return / (founders|co-founders|brothers|heirs|Trusts|Foundations|families|partners|banks|municipalities|provinces and cities)$/.test(s) || /^Heirs of|^(City|Cities|Canton)\b.* and /.test(s) || (typeAt(n, YMAX) === 'fam' && / (and|&) /.test(s) && !/& (Sons|Co|Engagement)\b/.test(s)); };
const vb = (n, one, many) => isPl(n) ? many : one;
const capS = s => s.charAt(0).toUpperCase() + s.slice(1);
const goN = (n, txt) => `<button data-co="${n.id}">${esc(txt || lowFirst(nmShort(n)))}</button>`;
const refN = (n, cap) => { const a = artOf(n); return (cap && a ? capS(a) : a) + goN(n, cap && !a ? nmShort(n) : null); };
const listAnd = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const pc1 = p => p == null ? '' : p >= 99.95 ? '100' : p >= 10 ? String(Math.round(p)) : p >= .95 ? String(+p.toFixed(1)) : p.toFixed(1);
const OWNER_WORD = {state:'State', fam:'Family or founder', fund:'Investment fund', corp:'Company'};
const ownerWord = n => { const k = kindOf(n), s = n.name; return k === 'fam' ? /foundation|trusts?\b|stiftung|fundaç|heritage/i.test(s) ? 'Foundation' : /famil|brothers|heirs/i.test(s) ? 'Family' : 'Founder' : k === 'state' && n.ind === 'org' ? 'International body' : OWNER_WORD[k]; };
// "Walton family", "Nobody controls it", ... for lists
function whoTxt(n) {
  const w = whoOf(n);
  if (w.self) return ownerWord(n);
  if (w.u) return nmShort(w.u);
  if (w.k === 'joint') return `${nmShort(w.d.lead.s)} and ${nmShort(w.d.lead2.s)}`;
  if (w.k === 'wide') return 'No controlling owner';
  if (w.k === 'state') return 'State-owned';
  const row = ROW.get(n); return row && row.ff != null && row.ff < 50 ? 'Closely held, owner not recorded' : 'Owner not recorded';
}
const whoLine = n => `${sq(whoOf(n).k)}<span>${esc(whoTxt(n))}</span>`;

// ---------- one hundred shares ----------
// Whole shares that add up to 100 (largest remainders first).
function hundred(parts) {
  const tot = d3.sum(parts, p => p.p); if (!(tot > 0)) return parts.map(() => 0);
  const x = parts.map(p => p.p / tot * 100), f = x.map(Math.floor); let left = 100 - d3.sum(f);
  x.map((v, i) => [v - f[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { f[i]++; left--; } });
  return f;
}
function gridHTML(parts, label) {
  const c = hundred(parts); let h = '';
  parts.forEach((p, i) => { const cls = p.k === 'unk' ? 'o' : p.k === 'joint' ? 'j' : 'k-' + p.k; h += `<i class="${cls}" data-g="${i}" title="${esc(p.name)}"></i>`.repeat(c[i]); });
  return `<div class="shares" role="img" aria-label="${esc(label)}">${h}</div>`;
}
const sbarHTML = parts => `<span class="sbar" aria-hidden="true">${(() => { const t = d3.sum(parts, p => p.p) || 1, g = parts.filter(p => p.p / t > .002); return g.map(p => `<i class="${p.k === 'unk' ? 'o' : p.k === 'joint' ? 'j' : 'k-' + p.k}" style="width:calc(${(p.p / t * 100).toFixed(2)}% - 2px)"></i>`).join(''); })()}</span>`;
// The ring around a company's initials: the same hundred shares, bent round.
const ringOf = k => k === 'unk' ? 'var(--k-line)' : k === 'joint' ? 'var(--k-corp)' : `var(--k-${k})`;
const RINGS = new Map();
function ringCSS(n) {
  if (RINGS.has(n)) return RINGS.get(n);
  const w = whoOf(n); let css;
  if (w.self) css = ringOf(w.k);
  else { const sl = slicesOf(n), t = d3.sum(sl, s => s.p) || 1; let a = 0; css = 'conic-gradient(' + sl.map(s => { const b = a + s.p / t * 100, r = `${s.k === 'unk' ? 'var(--line-strong)' : ringOf(s.k)} ${a.toFixed(1)}% ${b.toFixed(1)}%`; a = b; return r; }).join(',') + ')'; }
  RINGS.set(n, css); return css;
}
const INIT_SKIP = /^(the|of|and|&|for|de|la|le|sa|ag|plc|inc|ltd|co|corp|limited|group|holdings?)$/i;
const initials = s => { const w = s.replace(/\([^)]*\)/g, ' ').split(/[\s\-–/.,]+/).filter(x => x && !INIT_SKIP.test(x)); const a = w[0] || s, b = w[1] || ''; return (/^[A-Z0-9&]{2,3}$/.test(a) ? a : a.charAt(0) + (b ? b.charAt(0) : a.charAt(1) || '')).toUpperCase(); };
const avHTML = (n, big) => `<span class="av${big ? ' big' : ''}" style="--r:${ringCSS(n)}" aria-hidden="true"><i>${esc(initials(n.name))}</i></span>`;
// A company's shares: recorded holders, the big fund managers, and the rest.
const SLICES = new Map();
function slicesOf(n) {
  if (SLICES.has(n)) return SLICES.get(n);
  const S = ENG.solve(YMAX), w = whoOf(n), row = ROW.get(n), own = (ENG.holdings(YMAX).own.get(n) || []).filter(h => h.s !== n);
  let out = own.filter(h => h.p > 0).sort((a, b) => b.p - a.p).map(h => { const u = S.ult.get(h.s) || h.s; return {n:h.s, name:nmShort(h.s), p:h.p, k:kindOf(u), via:u !== h.s ? u : null, vt:h.vt}; });
  // Control without a published stake: for a listed company, what does not trade freely is a fair estimate of it.
  const lead = w.u && w.d.lead ? w.d.lead.s : null;
  if (lead && !out.some(s => s.n === lead)) {
    const others = d3.sum(out, s => s.p), parent = w.d.lead.l && w.d.lead.l.note === 'Wikidata', est = row ? (parent && row.ff != null && row.ff < 95 ? Math.max(0, 100 - row.ff - others) : 0) : Math.max(0, 100 - others);
    out.unshift({n:lead, name:nmShort(lead), p:est, k:kindOf(S.ult.get(lead) || lead), via:w.u !== lead ? w.u : null, nd:!row || est < 1, est:!!row && est >= 1});
  }
  const strat = d3.sum(out, s => s.p);
  (HOLDS.h[n.id] || []).forEach((p, i) => { const o = byId.get(HOLDS.m[i]); if (p > 0 && o && !out.some(s => s.n === o)) out.push({n:o, name:nmShort(o), p, k:kindOf(S.ult.get(o) || o) === 'state' ? 'state' : 'fund', fm:true}); });
  { const blk = w.d.block ? new Set(w.d.block.map(h => h.s)) : new Set(); out.sort((a, b) => (w.u ? blk.has(b.n) - blk.has(a.n) : 0) || b.p - a.p); }
  let sum = d3.sum(out, s => s.p);
  if (sum > 100) { out.forEach(s => { s.sp = s.p; s.p *= 100 / sum; }); sum = 100; }
  const rest = 100 - sum;
  if (rest > .4) {
    const hidden = row && row.ff != null ? Math.min(rest, Math.max(0, 100 - row.ff - strat)) : 0;
    if (w.k === 'unk' && !(row && row.ff != null)) out.push({name:'Holders not recorded', p:rest, k:'unk'});
    else {
      if (rest - (hidden >= 3 ? hidden : 0) > .2) out.push({name:row || w.k === 'wide' ? 'Other shareholders' : 'Other holders, not recorded', p:rest - (hidden >= 3 ? hidden : 0), k:row || w.k === 'wide' ? 'wide' : 'unk'});
      if (hidden >= 3) out.push({name:'Held closely, holder not recorded', p:hidden, k:'unk'});
    }
  }
  SLICES.set(n, out); return out;
}
function legendHTML(parts, n) {
  const m = ROW.get(n) ? ROW.get(n).m : null, max = 7, more = parts.length > max ? parts.length - max + 1 : 0, show = more ? parts.slice(0, max - 1).concat(parts.slice(max - 1).filter(p => !p.n)) : parts;
  return `<ul class="sleg">${show.map(p => { const i = parts.indexOf(p), sub = p.nd ? 'controls it, stake not recorded' : p.est ? 'estimated from the free float' : p.fm ? p.k === 'fund' ? 'for its funds’ investors' : 'state-owned fund' : p.via ? 'controlled by ' + lowFirst(nmShort(p.via)) : '';
    const body = `${sq(p.k)}<b>${p.nd ? '–' : (p.est ? '≈' : '') + pc1(p.sp || p.p)}</b><span class="t">${esc(p.name)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="v">${m && !p.nd ? fmtV(m * p.p / 100) : ''}</span>`;
    return `<li>${p.n ? `<button data-co="${p.n.id}" data-g="${i}">${body}</button>` : `<span class="r" data-g="${i}">${body}</span>`}</li>`; }).join('')}</ul>${more ? `<p class="quiet" style="margin:8px 0 0">and ${more} smaller holders</p>` : ''}`;
}
// Pointing at a line of the legend lights up its shares.
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('.sleg [data-g]'); const box = e.target.closest('.world,.split'); if (!box) return;
  const g = box.querySelector('.shares'); if (!g) return; g.classList.toggle('hi', !!b); if (b) g.querySelectorAll('i').forEach(x => x.classList.toggle('on', x.dataset.g === b.dataset.g)); });

// ---------- the answer in a sentence ----------
// The largest holder is only called that when no larger one can be missing from the records: both of the index managers
// that top most American lists are there, or the stake is bigger than theirs ever are.
function topHolder(n) {
  const top = slicesOf(n).filter(s => s.n).sort((a, b) => b.p - a.p)[0]; if (!top || top.p < 1) return null;
  const h = HOLDS.h[n.id], both = !!h && ['vanguard', 'blackrock'].every(m => h[HOLDS.m.indexOf(m)] > 0);
  return {n:top.n, p:top.p, sure:both || (!top.fm && top.p >= (n.cc === 'US' ? 15 : 10)), fm:!!top.fm};
}
// Names that end in a full stop ("SK Inc.") do not need a second one.
const verdict = n => verdictText(n).replace(/\.((?:<\/[a-z]+>)*)\./g, '.$1');
function verdictText(n) {
  const Y = YMAX, w = whoOf(n), d = w.d, me = refN(n), Me = refN(n, true), row = ROW.get(n);
  if (n.e && n.e <= Y && !alive(n, Y)) { const into = absorbedInto(n); return into ? `${esc(nmShort(n))} no longer exists. It became part of ${refN(into)} in ${n.e}.` : `${esc(nmShort(n))} ended in ${n.e}.`; }
  if (w.self) {
    const g = grpOf(n);
    if (g.listed.length) return `${Me.replace(/<\/?button[^>]*>/g, '')} ${vb(n, 'controls', 'control')} ${g.listed.length === 1 ? refN(g.listed[0]) + (ROW.get(g.listed[0]) ? `, worth ${fmtV(ROW.get(g.listed[0]).m)}` : '') : `<b>${fmtN(g.listed.length)} listed companies</b> worth ${fmtV(g.value)}`}.`;
    const fm = HOLDS.m.indexOf(n.id); if (fm >= 0) { const hs = fmHoldings(n); return `${esc(nmShort(n))} holds a slice of almost every large company and controls almost none: ${fmtV(d3.sum(hs, h => h.v))} in ${fmtN(hs.length)} of the biggest.`; }
    const hs = heldBy(n); return hs.length ? `${capS(artOf(n))}${esc(nmShort(n))} ${vb(n, 'holds', 'hold')} stakes in ${hs.length === 1 ? refN(hs[0].t) : `${fmtN(hs.length)} companies`}, without controlling a listed one.` : `${capS(artOf(n))}${esc(nmShort(n))}: no holdings are recorded.`;
  }
  const twin = [w.u, d && d.lead && d.lead.s].some(x => x && x !== n && nmShort(x) === nmShort(n)), own = `<b>${esc(twin ? n.name : nmShort(n))}</b>`;
  if (w.u) {
    const ch = ENG.chain(n, Y), via = ch.slice(1, -1).filter(x => x !== w.u), u = refN(w.u, true), c = vb(w.u, 'controls', 'control');
    if (d.how === 'majority' && !via.length) { const l = d.block.length === 1 ? d.lead : null, sh = l ? l.p : d3.sum(d.block, h => h.p || 0);
      return sh > 99.4 ? `${u} ${vb(w.u, 'owns', 'own')} all of ${own}.` : l && typeof l.vt === 'number' ? `${u} ${c} ${own} with ${sh ? `${pc1(sh)}% of the shares and ` : ''}${pc1(l.vt)}% of the votes.` : `${u} ${c} ${own} with ${pc1(sh)}% of the shares.`; }
    if (d.how === 'largest' && !via.length) return `${u} ${vb(w.u, 'has', 'have')} effective control of ${own} with ${d.lead.p ? `${pc1(d3.sum(d.block, h => h.p || 0))}% of the shares${typeof d.lead.vt === 'number' ? ` and ${pc1(d.lead.vt)}% of the votes` : ''}` : 'the largest block of votes'}.`;
    if (d.how === 'votes' && !via.length) { const mine = d3.sum(slicesOf(n).filter(x => x.n && !x.fm && (x.n === w.u || x.via === w.u)), x => x.p);
      return mine > (d.lead.p || 0) + .5 ? `${u} ${c} ${own} with ${pc1(mine)}% of the shares, counting what ${isPl(w.u) || / famil/.test(w.u.name) ? 'their' : 'its'} companies hold.` : `${u} ${c} ${own} with ${d.lead.p ? `${pc1(d.lead.p)}% of the shares` : ''}${d.lead.p > 50 ? '' : `${d.lead.p ? ' and ' : ''}enough votes to decide`}.`; }
    if (via.length) return `${u} ${c} ${own}, through ${listAnd(via.slice(0, 3).reverse().map(x => refN(x)))}.`;
    const e = slicesOf(n).find(x => x.est); return `${u} ${c} ${own}${e ? ` with about ${Math.round(e.p)}% of the shares` : ''}.${e ? '' : ' The size of the stake is not recorded.'}`;
  }
  if (w.k === 'joint') return `${refN(d.lead.s, true)} and ${refN(d.lead2.s)} control ${own} together, with ${pc1(d.pct)}% and ${pc1(d.pct2)}% of the ${[d.lead, d.lead2].some(l => typeof l.vt === 'number') ? 'votes' : 'shares'}.`;
  if (w.k === 'state') return `The state controls ${own}. The size of its stake is not recorded.`;
  if (w.k === 'wide') {
    if (w.float) return `Nobody seems to control ${own}: ${Math.round(row.ff)}% of its shares trade freely.`;
    const t = topHolder(n);
    return `Nobody controls ${own}.${t && t.sure ? ` Its largest holder, ${refN(t.n)}, has ${pc1(t.p)}%.` : t && !t.fm ? ` ${refN(t.n, true)} ${vb(t.n, 'has', 'have')} ${pc1(t.p)}%.` : ' Its shares are spread over many holders.'}`;
  }
  if (d.how === 'unknown') return `${own} has private owners whose stakes are not public.`;
  if (row && row.ff != null && row.ff < 50) return `Somebody very likely controls ${own}: only ${Math.round(row.ff)}% of its shares trade freely. The owner is not recorded yet.`;
  if (row && row.ff != null) return `No controlling owner is recorded for ${own}. ${Math.round(row.ff)}% of its shares trade freely.`;
  return `The atlas has no recorded owner for ${own} yet.`;
}
// Everything an owner or a company controls, directly or further down, and what it holds directly.
let KIDS = null;
function below(n) {
  if (!KIDS) { KIDS = new Map(); const S = ENG.solve(YMAX); nodes.forEach(x => { if (!alive(x, YMAX)) return; const d = S.dec.get(x); if (!d || !ENG.CONTROL[d.how]) return; const c = ENG.chain(x, YMAX); if (c.length > 1) (KIDS.get(c[1]) || KIDS.set(c[1], []).get(c[1])).push(x); }); }
  const out = [], seen = new Set([n]), q = [n]; while (q.length) for (const k of KIDS.get(q.shift()) || []) if (!seen.has(k)) { seen.add(k); out.push(k); q.push(k); }
  return out;
}
const GRPS = new Map();
function grpOf(n) {
  if (GRPS.has(n)) return GRPS.get(n);
  const all = below(n), listed = all.filter(x => ROW.has(x)).sort((a, b) => ROW.get(b).m - ROW.get(a).m);
  const r = {all, listed, value:d3.sum(listed, x => ROW.get(x).m), ccs:new Set(all.map(x => x.cc))}; GRPS.set(n, r); return r;
}
const heldBy = n => (ENG.holdings(YMAX).hold.get(n) || []).filter(h => h.t !== n && !ghostAt(h.t, YMAX));
function fmHoldings(n) {
  const i = HOLDS.m.indexOf(n.id); if (i < 0) return [];
  const out = []; for (const [id, a] of Object.entries(HOLDS.h)) { const t = byId.get(id), r = t && ROW.get(t); if (a[i] > 0 && r) out.push({t, p:a[i], v:a[i] / 100 * r.m}); }
  return out.sort((a, b) => b.v - a.v);
}
// How the listed value of a set of companies divides between kinds of controller.
function mixOf(rows) {
  const v = {}; HAND_ORDER.forEach(k => { v[k] = {k, p:0, n:0, name:HANDS[k]}; });
  rows.forEach(r => { const k = r.node ? whoOf(r.node).k : 'unk'; v[k].p += r.m; v[k].n++; });
  return HAND_ORDER.map(k => v[k]).filter(x => x.n);
}
function forgetAnswers() { WHO.clear(); SLICES.clear(); RINGS.clear(); GRPS.clear(); KIDS = null; BIG.clear(); ROW = new Map(); if (MK.data) MK.data.rows.forEach(r => { if (r.node && !ROW.has(r.node)) ROW.set(r.node, r); }); }

// ---------- rows used by several views ----------
const chgHTML = x => x == null ? '' : `<span class="${x > 0 ? 'up' : x < 0 ? 'down' : ''}">${fmtChg(x)}</span>`;
function coRow(n, o) {
  o = o || {}; const r = ROW.get(n), f = FIN[n.id], val = r ? fmtV(r.m) : f && f.v != null ? fmtB(f.v) : '';
  return `<li><button class="rw" data-co="${n.id}">${avHTML(n)}<span><span class="n">${esc(n.name)}</span><span class="s">${o.sub != null ? `<span>${o.sub}</span>` : whoLine(n)}</span></span><span class="x">${o.x != null ? o.x : val}<small>${o.x2 != null ? o.x2 : r ? chgHTML(r.d1) : ''}</small></span></button></li>`;
}
function ownerRow(n, o) {
  o = o || {}; const g = grpOf(n), big = g.listed.slice(0, 2).map(nmShort).join(', ');
  return `<li><button class="rw" data-co="${n.id}">${o.rank ? `<span class="rk">${o.rank}</span>` : sq(kindOf(n))}<span><span class="n">${esc(nmShort(n))}</span><span class="s">${sq(kindOf(n))}<span>${esc(big)}${g.listed.length > 2 ? ` and ${fmtN(g.listed.length - 2)} more` : ''}</span></span></span><span class="x">${fmtV(g.value)}<small>${fmtN(g.listed.length)} listed</small></span>${o.max ? `<span class="bar"><i class="k-${kindOf(n)}" style="width:${Math.max(.6, g.value / o.max * 100).toFixed(1)}%"></i></span>` : ''}</button></li>`;
}
// Every controller of listed companies, largest first.
let TOPS = null;
function tops() { if (!TOPS) TOPS = [...ENG.solve(YMAX).groups.keys()].filter(n => !whoOf(n).u && grpOf(n).listed.length).sort((a, b) => grpOf(b).value - grpOf(a).value); return TOPS; }

// ---------- brands ----------
const BRANDS = []; (D.brands || []).forEach(([id, text, list]) => { const n = id ? byId.get(id) : null; list.forEach(b => BRANDS.push({b, n, text, k:fold(b)})); });
const brandsOf = n => BRANDS.filter(x => x.n === n).map(x => x.b);
function brandWho(x) { return x.n ? esc(nmShort(x.n)) : esc(x.text); }
function brandHands(x) { return x.n ? (whoOf(x.n).self ? kindOf(x.n) : whoOf(x.n).k) : /famil|founder|\(.*[A-Z][a-z]+ [A-Z]/.test(x.text) ? 'fam' : 'unk'; }

// ====================================================================================================
// Home
// ====================================================================================================
const HOME_ASK = [['Maggi', 'b'], ['Jaguar', 'b'], ['WhatsApp', 'b'], ['reliance', 'c'], ['volvo_cars', 'c'], ['tiktok_us', 'c'], ['Pampers', 'b'], ['apple', 'c'], ['Hotstar', 'b'], ['ferrari', 'c'], ['Old Spice', 'b'], ['aramco', 'c'], ['Royal Enfield', 'b'], ['nestle', 'c'], ['Instagram', 'b'], ['starbucks', 'c']];
const HOME_BRANDS = ['Maggi', 'Jaguar', 'WhatsApp', 'Dove', 'Kwality Wall\'s', 'Mini', 'Bentley', 'KitKat', 'Fevicol', 'Hotmail', 'Dettol', 'Gucci', 'Red Bull', 'Horlicks', 'Lamborghini', 'YouTube', 'Croma', 'Twitch', 'Aashirvaad', 'Costa Coffee', 'Nutella', 'LinkedIn', 'Harpic', 'Rolls-Royce Motor Cars', 'Beats', 'Pepsodent', 'Vaseline', 'Old Spice', 'MTV', 'Ray-Ban', 'Volvo Cars', 'Saffola', 'Lay\'s', 'Zara', 'Boost', 'Tide', 'Whisper', 'Cadbury', 'Vicks', 'Bisleri', 'Oreo', 'Tropicana', 'Burger King', 'Pixar', 'Minecraft', 'Fitbit', 'Waze', 'Audible', 'Whole Foods Market', 'Nespresso', 'Ariel', 'Smirnoff', 'Heineken', 'Rolex', 'Tinder', 'Booking.com', 'Skoda', 'Ducati', 'Marvel', 'ESPN'];
const daySeed = () => { const s = String(D.builtAt || D.asOf || '').slice(0, 10); let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const pickDay = (a, n, salt) => { const s = daySeed() + (salt || 0), out = [], b = a.slice(); for (let i = 0; i < n && b.length; i++) out.push(b.splice((s * (i + 7) + i * 13) % b.length, 1)[0]); return out; };
function askList() {
  const all = HOME_ASK.map(([x, t]) => t === 'b' ? BRANDS.find(b => b.b === x) && {t:x, brand:x} : byId.get(x) && {t:nmShort(byId.get(x)), co:x}).filter(Boolean);
  const br = all.filter(x => x.brand), co = all.filter(x => x.co); return pickDay(br, 3).concat(pickDay(co, 2, 5));
}
function worldHTML() {
  const mix = mixOf(MK.data.rows), c = hundred(mix), tot = d3.sum(mix, m => m.p);
  const lab = {wide:'no controlling owner', fam:'families and founders', state:'states', corp:'other companies', fund:'investment funds', joint:'two owners together', unk:'not recorded yet'};
  return `<div class="world">${gridHTML(mix, 'The world’s listed companies as 100 shares: ' + mix.map((m, i) => c[i] + ' ' + lab[m.k]).join(', '))}
  <ul class="sleg">${mix.filter((m, i) => c[i] > 0).map(m => `<li><button data-hands="${m.k}" data-g="${mix.indexOf(m)}">${sq(m.k)}<b>${c[mix.indexOf(m)]}</b><span class="t">${esc(lab[m.k].charAt(0).toUpperCase() + lab[m.k].slice(1))}</span><span class="v">${fmtV(m.p)}</span></button></li>`).join('')}</ul>
  <p class="cap"><b>If the ${fmtN(MK.data.rows.length)} listed companies in the atlas were 100 shares</b>, this is who would control them. Together they are worth ${fmtV(tot)}. ${esc(capS(mkWhen()))}.</p></div>`;
}
function dayLine() {
  const rows = MK.data.rows.filter(r => r.d1 != null && r.d1 > -99), was = r => r.m / (1 + r.d1 / 100), dv = d3.sum(rows, r => r.m - was(r)), pc = dv / d3.sum(rows, was) * 100;
  if (Math.abs(pc) < .05) return 'Listed companies ended about where they started.';
  return `Listed companies ${dv > 0 ? 'gained' : 'lost'} ${fmtV(Math.abs(dv))}, or ${Math.abs(pc).toFixed(1)}%. ${fmtN(rows.filter(r => r.d1 > 0).length)} rose and ${fmtN(rows.filter(r => r.d1 < 0).length)} fell.`;
}
const moveRow = r => { const n = r.a ? byId.get(r.a) : null; return `<li>${n ? `<button class="rw" data-co="${n.id}">${avHTML(n)}` : `<button class="rw" data-msym="${esc(r.s)}"><span class="av"><i>${esc(initials(r.n))}</i></span>`}<span><span class="n">${esc(n ? nmShort(n) : r.n)}</span><span class="s">${n ? whoLine(n) : esc(mkCountry(r.cc))}</span></span><span class="x"><span class="${r.dv < 0 ? 'down' : 'up'}">${r.dv < 0 ? '−' : '+'}${fmtB(Math.abs(r.dv) / 1000)}</span><small>${chgHTML(r.d1)}</small></span></button></li>`; };
const newsLi = i => `<li><a class="hl" href="${esc(i.u)}" target="_blank" rel="noopener noreferrer">${esc(i.t)}<small>${esc(i.src || '')}${i.src && i.at ? ', ' : ''}${esc(nwWhen(i.at))}</small></a></li>`;
const head = (t, small, more) => `<div class="sh"><h2>${t}${small ? `<small${String(small).length < 8 ? ' class="in"' : ''}>${small}</small>` : ''}</h2>${more || ''}</div>`;
const moreBtn = (to, t) => `<button class="more" data-to="${to}">${t}</button>`;
// Headlines about companies changing hands, leaving out orders for aircraft, share prices and the like.
function dealNews() {
  const yes = /\b(acquires?|acquired|to acquire|acquisition|takeover|merger|merges?|stake|buyout|to buy|buys|to sell|sells|sale of|bid for|divest\w*|spin[- ]?off|joint venture)\b/i, no = /\b(boeing|airbus|aircraft|jets?|787|737|a3[2-5]0|shares? (?:up|down|rise|fall)|stock|price target|lawsuit|analyst|dividend|buyback|property|building)\b/i, seen = new Set();
  return nwDays().flatMap((d, i) => (d.items || []).filter(x => x.k === 'deal').map(x => ({x, s:(yes.test(x.t) ? 2 : 0) - (no.test(x.t) ? 3 : 0) + ((x.e || []).length > 1 ? 1 : 0) - i * .6}))).sort((a, b) => b.s - a.s).map(o => o.x).filter(x => { const k = (x.e || [x.t]).slice().sort().join(); if (seen.has(k)) return false; seen.add(k); return true; });
}
function renderHome() {
  const el = $('#tab-home'), day0 = nwDays()[0], T = tops().slice(0, 8), mx = T.length ? grpOf(T[0]).value : 1;
  if (!MK.data) { el.innerHTML = '<p class="empty">The market list is missing from this copy of the atlas.</p>'; return; }
  const mv = day0 && Array.isArray(day0.moves) ? day0.moves : [], up = mv.filter(r => r.dv > 0).slice(0, 4), dn = mv.filter(r => r.dv < 0).slice(0, 4);
  const deals = day0 ? dealNews().slice(0, 4) : [];
  const bq = pickDay(HOME_BRANDS.map(b => BRANDS.find(x => x.b === b)).filter(Boolean), 6, 3);
  const cs = ctyStats().slice(0, 8), st = pickDay(D.stories.map((s, i) => ({s, i})), 3, 1);
  el.innerHTML = `<div class="hero"><div><h1>Who owns the world’s companies?</h1>
    <button class="hsearch" data-act="search" aria-haspopup="dialog"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.8"/><path d="M13 13l4.6 4.6"/></svg><span>Company, brand or owner</span></button>
    <div class="htry"><span style="padding:8px 0">Try</span>${askList().map(x => x.brand ? `<button data-brand="${esc(x.brand)}">${esc(x.t)}</button>` : `<button data-co="${x.co}">${esc(x.t)}</button>`).join('')}</div></div>
    ${worldHTML()}</div>
  <div id="homeList">${myListHTML()}</div>
  ${head('Today', esc(mkWhen()), moreBtn('news', 'All news'))}
  <p class="says">${dayLine()}</p>
  <div class="cols" style="margin-top:8px"><div><ul class="rows">${up.map(moveRow).join('')}</ul></div><div><ul class="rows">${dn.map(moveRow).join('')}</ul></div></div>
  ${deals.length ? head('Changing hands', 'in the news', moreBtn('deals', 'All deals since 1900')) + `<div class="cols">${[deals.slice(0, 2), deals.slice(2)].map(a => `<ul class="mv">${a.map(newsLi).join('')}</ul>`).join('')}</div>` : ''}
  ${head('The biggest owners', 'by listed value they control', moreBtn('owners', 'All owners'))}
  <ul class="rows">${T.map((n, i) => ownerRow(n, {rank:i + 1, max:mx})).join('')}</ul>
  ${head('Who is behind the brand?', '', moreBtn('brands', `All ${fmtN(BRANDS.length)} brands`))}
  <ul class="bquiz">${bq.map(x => `<li><button data-brand="${esc(x.b)}"><b>${esc(x.b)}</b><span>${sq(brandHands(x))}${brandWho(x)}</span></button></li>`).join('')}</ul>
  ${head('Country by country', 'who controls the listed value', moreBtn('countries', 'All countries'))}
  ${keyHTML()}${cs.map(ctyRow).join('')}
  ${head('Stories', '', moreBtn('stories', `All ${D.stories.length} stories`))}
  <ul class="tiles">${st.map(({s, i}) => `<li><button class="tile" data-story="${i}" style="grid-template-columns:minmax(0,1fr)"><b>${esc(s.title)}</b><span>${esc(s.blurb)}</span></button></li>`).join('')}</ul>`;
}
const keyHTML = () => `<p class="keyrow">${['wide', 'fam', 'state', 'corp', 'fund', 'unk'].map(k => `<span>${sq(k)}${HANDS[k]}</span>`).join('')}</p>`;

// ---------- my list: companies kept on this device ----------
const FAV = {ids:(() => { try { const a = JSON.parse(localStorage.getItem('atlas-list') || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch (e) { return []; } })()};
const isFav = n => FAV.ids.includes(n.id);
function setFav(n, on) {
  FAV.ids = FAV.ids.filter(x => x !== n.id); if (on) FAV.ids.unshift(n.id);
  try { localStorage.setItem('atlas-list', JSON.stringify(FAV.ids.slice(0, 200))); } catch (e) { toast('This browser does not let the page remember your list.', 4000, {kind:'warn'}); }
  const h = $('#homeList'); if (h) h.innerHTML = myListHTML();
}
let ENT_NEWS = null;
function newsOf(n) {
  if (!ENT_NEWS) { ENT_NEWS = new Map(); const add = (id, i) => { if (!byId.has(id)) return; const a = ENT_NEWS.get(id) || []; if (!a.some(x => x.u === i.u)) a.push(i); ENT_NEWS.set(id, a); };
    nwDays().forEach(d => { const bySym = new Map((d.moves || []).map(r => [r.s, r.a])); (d.items || []).forEach(i => { (i.e || []).forEach(id => add(id, i)); if (i.s && bySym.get(i.s)) add(bySym.get(i.s), i); }); }); }
  return ENT_NEWS.get(n.id) || [];
}
function myListHTML() {
  const ns = FAV.ids.map(i => byId.get(i)).filter(Boolean); if (!ns.length) return '';
  const nw = ns.flatMap(n => newsOf(n).slice(0, 1).map(i => ({n, i}))).slice(0, 3);
  return `${head('My list', `${ns.length} followed`)}<ul class="rows">${ns.slice(0, 12).map(n => coRow(n)).join('')}</ul>${nw.length ? `<ul class="mv">${nw.map(x => newsLi(x.i)).join('')}</ul>` : ''}`;
}

// ====================================================================================================
// One company or owner
// ====================================================================================================
const CO = {n:null, allHeld:false, allDeals:false, allPeers:false};
const dd2 = (l, v) => v ? `<dt>${l}</dt><dd>${v}</dd>` : '';
const factDD = (l, v, s) => v ? `<div><dt>${l}</dt><dd>${v}${s ? `<small>${s}</small>` : ''}</dd></div>` : '';
function dealLi(l, n) {
  const o = l.s === n ? l.t : l.s, kd = KIND[l.k], out = l.s === n, st = l.p != null && l.k !== 'mrg' ? ` (${fmtP(l.p)})` : '';
  return `<li><span class="y">${l.u ? '' : l.y}</span><span>${capS(out ? kd.act : kd.pas)} <button data-co="${o.id}">${esc(nmShort(o))}</button>${st}${l.flag === 'P' ? '<span class="tag">not closed yet</span>' : l.flag === 'X' ? '<span class="tag">called off</span>' : ''}</span><span class="v">${fmtB(l.v)}</span>${l.note && l.note !== 'Wikidata' ? `<span class="m">${esc(l.note)}</span>` : ''}</li>`;
}
// One line per owner, a bar for each period it held a stake.
function ownersOverTime(n) {
  const ls = n.inn.filter(l => HOLD.has(l.k) && l.flag !== 'X'); if (!ls.some(l => l.e || !l.u) || (!ls.some(l => l.e) && ls.length < 3)) return '';
  const by = d3.group(ls, l => l.s), rows = [...by].map(([o, a]) => ({o, a:a.sort((x, y) => x.y - y.y), y0:d3.min(a, l => l.y), live:a.some(l => activeAt(l, YMAX))})).sort((a, b) => a.y0 - b.y0 || (d3.max(b.a, l => l.p) || 0) - (d3.max(a.a, l => l.p) || 0));
  const cut = rows.length > 14 ? rows.slice().sort((a, b) => (d3.max(b.a, l => l.p) || 0) - (d3.max(a.a, l => l.p) || 0)).slice(0, 14).sort((a, b) => a.y0 - b.y0) : rows;
  const y0 = d3.min(cut, r => r.y0), span = Math.max(4, YMAX + 1 - y0), at = y => Math.max(0, Math.min(100, (y - y0) / span * 100));
  const step = span > 70 ? 25 : span > 34 ? 10 : span > 14 ? 5 : 2, ticks = d3.range(Math.ceil(y0 / step) * step, YMAX + 1, step).filter(y => at(y) < 93);
  return head('Owners over time') + `<div class="ot">${cut.map(r => `<div class="otr"><button class="otn" data-co="${r.o.id}">${esc(nmShort(r.o))}</button><div class="ott">${r.a.map(l => { const a = at(l.y), b = at(l.e || YMAX + 1); return `<i class="k-${kindOf(r.o, l.y)}${l.flag === 'P' ? ' pend' : ''}" style="left:${a.toFixed(2)}%;width:max(3px,${(b - a).toFixed(2)}%)" title="${esc(`${r.o.name}: ${l.p != null ? fmtP(l.p) + ', ' : ''}${l.u ? 'start year unknown' : l.y + (l.e ? '–' + l.e : ' to today')}`)}">${l.p != null && b - a > 13 ? `<span>${pc1(l.p)}%</span>` : ''}</i>`; }).join('')}</div></div>`).join('')}<div class="otr otx"><span></span><div class="ott">${ticks.map(y => `<span style="left:${at(y).toFixed(2)}%">${y}</span>`).join('')}</div></div></div>${rows.length > cut.length ? `<p class="quiet">and ${rows.length - cut.length} with smaller stakes</p>` : ''}`;
}
function renderCo() {
  const n = CO.n, el = $('#tab-co'); if (!n) return;
  const Y = YMAX, w = whoOf(n), row = ROW.get(n), f = FIN[n.id] || null, live = alive(n, Y), more = MORE[n.id] || {}, sl = live && !w.self ? slicesOf(n) : [], S = ENG.solve(Y);
  const where = [n.city && n.city.cc === n.cc ? n.city.name + ', ' + COUNTRY[n.cc].name : COUNTRY[n.cc].name].join('');
  const sub = [w.self ? ownerWord(n) : IND1[n.ind] || IND[n.ind], where, row ? 'world no. ' + fmtN(row.rank) + ' by value' : ''].filter(Boolean).join(' · ');
  const g = grpOf(n), held = heldBy(n), fm = fmHoldings(n), bs = brandsOf(n);
  // the picture beside the answer
  let pic = '';
  if (sl.length) {
    const vt = sl.filter(s => typeof s.vt === 'number'), vs = d3.sum(vt, s => s.vt);
    const names = sl.map(s => `${pc1(s.p)}% ${s.name}`).join(', ');
    pic = `<div class="split">${gridHTML(sl, `The shares of ${nmShort(n)} out of 100: ${names}`)}${legendHTML(sl, n)}
    ${vt.length ? `<div class="votes"><div class="lbl"><span>Votes</span><span>${esc(vt.map(s => `${s.name} ${pc1(s.vt)}%`).join(', '))}</span></div>${sbarHTML(vt.map(s => ({k:s.k, p:s.vt})).concat([{k:'wide', p:Math.max(0, 100 - vs)}]))}</div>` : ''}
    <p class="cap">${sl.some(s => s.fm && s.n.id !== 'nbim') ? 'Fund managers’ shares on 30 September 2026 (SEC filings). ' : ''}${sl.some(s => s.fm && s.n.id === 'nbim') ? 'Norway’s fund on 30 June 2026. ' : ''}${sl.some(s => s.n && !s.fm && !s.nd && !s.est) ? (sl.some(s => s.fm) ? 'Other stakes' : 'Stakes') + ' from company filings, rounded. ' : ''}${row && row.ff != null && (!sl.some(s => s.n) || sl.some(s => s.est)) ? (sl.some(s => s.n && !s.est) ? 'The rest from' : 'From') + ' the free float that exchanges report.' : ''}</p></div>`;
  } else if (g.listed.length || fm.length || held.length) {
    const top = g.listed.length ? g.listed.slice(0, 5).map(t => coRow(t, {sub:esc(stakeWord(n, t))})) : fm.length ? fm.slice(0, 5).map(h => coRow(h.t, {sub:`${pc1(h.p)}% held`, x:fmtV(h.v), x2:'its slice'})) : held.slice(0, 5).map(h => coRow(h.t, {sub:h.p != null ? pc1(h.p) + '% held' : 'stake not disclosed'}));
    pic = `<ul class="rows">${top.join('')}</ul>`;
  }
  const pend = n.inn.filter(l => l.flag === 'P' && activeAt(l, Y))[0];
  const facts = [
    row ? factDD('Market value', fmtV(row.m), `${row.d1 ? chgHTML(row.d1) : 'flat'} on the day${row.y1 != null ? `, ${chgHTML(row.y1)} in a year` : ''}`) : f && f.v != null ? factDD('Private valuation', fmtB(f.v), '') : '',
    f && f.gdp != null ? factDD('Economy (GDP)', fmtB(f.gdp), f.pop ? fmtCount(f.pop) + ' people' : '') : '',
    f && f.aum != null ? factDD('Assets managed', fmtB(f.aum), esc(f.per || '')) : '',
    f && f.nw != null ? factDD('Net worth', fmtB(f.nw), esc(f.per || '')) : '',
    f && f.r != null ? factDD('Revenue', (f.src && f.src.r === 'est' ? '≈' : '') + fmtB(f.r), n.cc === 'IN' ? fmtCr(f.inr && f.inr.r != null ? f.inr.r : usdToCr(f.r)) : f.rl ? esc(f.rl) : '') : '',
    f && profitOf(f) != null ? factDD(profitOf(f) < 0 ? 'Loss' : 'Profit', `<span class="${profitOf(f) < 0 ? 'down' : ''}">${fmtB(Math.abs(profitOf(f)))}</span>`, f.r > 0 && !f.rl ? fmtPct(Math.abs(profitOf(f)) / f.r) + ' of revenue' : '') : '',
    f && f.e != null ? factDD('People employed', fmtCount(f.e), '') : '',
    !w.self && g.all.length ? factDD('Companies it controls', fmtN(g.all.length), g.listed.length ? `${fmtN(g.listed.length)} listed` : '') : '',
    w.self && g.all.length ? factDD('Companies it controls', fmtN(g.all.length), `in ${fmtN(g.ccs.size)} ${g.ccs.size === 1 ? 'country' : 'countries'}`) : '',
    w.self && g.listed.length ? factDD('Their listed value', fmtV(g.value), '') : ''
  ].join('');
  const ch = live ? ENG.chain(n, Y) : [n];
  const chain = ch.length > 1 ? head('Chain of control') + `<ol class="chainv">${ch.slice().reverse().map((x, i, a) => { const dx = S.dec.get(x), last = i === a.length - 1; return `<li class="${last ? 'me' : 'k-' + (i ? whoOf(x).k : kindOf(x))}">${last ? `<b>${esc(nmShort(x))}</b>` : `<button data-co="${x.id}">${esc(nmShort(x))}</button>`}<small>${i ? (dx && dx.pct != null ? pc1(dx.pct) + '%' + (dx.block && dx.block.some(h => typeof h.vt === 'number') ? ' of the votes' : '') + ' held by ' : 'controlled by ') + esc(nmShort(a[i - 1])) + (dx && dx.pct != null ? '' : ', stake not disclosed') : ownerWord(x) + ' at the top'}</small></li>`; }).join('')}</ol>` : '';
  const shown = w.self && !sl.length ? 5 : 0, list = (g.listed.length ? g.listed.concat(g.all.filter(x => !ROW.has(x)).sort((a, b) => b.tier - a.tier)) : []).slice(shown);
  const direct = held.filter(h => !g.all.includes(h.t)).sort((a, b) => ((ROW.get(b.t) || {m:0}).m * (b.p || 0)) - ((ROW.get(a.t) || {m:0}).m * (a.p || 0)));
  const lim = CO.allHeld ? 1e9 : 8;
  const ctrlH = list.length ? head(w.self ? (shown ? 'More companies it controls' : 'What it controls') : 'What it controls', fmtN(g.all.length)) + `<ul class="rows">${list.slice(0, lim).map(t => coRow(t, {sub:esc(stakeWord(n, t))})).join('')}</ul>${list.length > lim ? `<button class="morebtn" data-act="co-held">Show all ${fmtN(list.length)}</button>` : ''}` : '';
  const dirH = !fm.length && direct.length && !(w.self && !g.listed.length && direct.length <= 5) ? head('Stakes without control', fmtN(direct.length)) + `<ul class="rows">${direct.slice(0, CO.allHeld ? 1e9 : 6).map(h => coRow(h.t, Object.assign({sub:h.p != null ? `${pc1(h.p)}% held` : 'stake not disclosed'}, h.p != null && ROW.has(h.t) ? {x:fmtV(h.p / 100 * ROW.get(h.t).m), x2:'its stake'} : {}))).join('')}</ul>${direct.length > 6 && !CO.allHeld ? `<button class="morebtn" data-act="co-held">Show all ${fmtN(direct.length)}</button>` : ''}` : '';
  const fmH = fm.length > 5 ? head('Its largest slices', `of ${fmtN(fm.length)} companies, 30 Sept 2026`) + `<ul class="rows">${fm.slice(5, CO.allHeld ? 1e9 : 15).map(h => coRow(h.t, {sub:`${pc1(h.p)}% held`, x:fmtV(h.v), x2:'its slice'})).join('')}</ul>${fm.length > 15 && !CO.allHeld ? `<button class="morebtn" data-act="co-held">Show all ${fmtN(fm.length)}</button>` : ''}` : '';
  const subs = (more.s || []).filter(x => typeof x === 'string' || !g.all.some(t => t.id === x[1]));
  const brandH = bs.length ? head('Brands') + `<ul class="brandl">${bs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  const subH = subs.length ? dd2('Businesses', subs.slice(0, CO.allHeld ? 99 : 10).map(x => typeof x === 'string' ? esc(x) : `<button data-co="${x[1]}">${esc(x[0])}</button>`).join(', ') + ' <span class="quiet">(as linked on Wikidata, some may be past)</span>') : '';
  const peers = w.u ? grpOf(w.u).listed.filter(x => x !== n && !g.all.includes(x)) : [];
  const peerH = peers.length ? head(`Also ${whoOf(n).k === 'state' ? 'run by' : 'controlled by'} ${esc(artOf(w.u) + lowFirst(nmShort(w.u)))}`, fmtN(peers.length)) + `<ul class="rows">${peers.slice(0, CO.allPeers ? 1e9 : 5).map(t => coRow(t, {sub:esc(IND[t.ind])})).join('')}</ul>${peers.length > 5 && !CO.allPeers ? `<button class="morebtn" data-act="co-peers">Show all ${fmtN(peers.length)}</button>` : ''}` : '';
  const nw = newsOf(n).slice(0, 5), newsH = nw.length ? head('In the news', 'last 7 days') + `<ul class="mv">${nw.map(newsLi).join('')}</ul>` : '';
  const ds = n.out.concat(n.inn).filter(l => isDeal(l)).sort((a, b) => b.y - a.y || (b.v || 0) - (a.v || 0)), fd = n.out.concat(n.inn).filter(l => l.k === 'fnd' && !l.u && l.note).sort((a, b) => a.y - b.y);
  const all = ds.concat(fd), dealsH = all.length ? head('History', `${fmtN(all.length)} event${all.length === 1 ? '' : 's'}`) + `<ul class="tl">${all.slice(0, CO.allDeals ? 1e9 : 8).map(l => dealLi(l, n)).join('')}</ul>${all.length > 8 && !CO.allDeals ? `<button class="morebtn" data-act="co-deals">Show all ${fmtN(all.length)}</button>` : ''}` : '';
  const x = EXT[n.id] || {}, dd = dd2;
  const details = `<dl class="dl2">${dd('Type', esc(TYPE_LABEL[typeAt(n, Y)]))}${dd('Industry', esc(IND[n.ind]))}${dd('Country', `<button data-to="country-${n.cc}">${esc(COUNTRY[n.cc].name)}</button>`)}${dd('Head office', n.city ? esc(n.city.name) : '')}${dd('Founded', n.fu ? '' : String(n.f))}${dd('Founders', more.f ? esc(listAnd(more.f)) : '')}${dd('Listed as', row ? esc(row.s.replace(':', ' ')) : '')}${dd('Sector', row ? esc(row.sec) : '')}${dd('Free float', row && row.ff != null ? Math.round(row.ff) + '%' : '')}${dd('Shareholders', row && row.nsh ? fmtN(row.nsh) : '')}${dd('Smaller holders', more.h ? more.h.map(h => `${esc(h[0])} ${pc1(h[1])}%${h[2] ? ` <span class="quiet">(${h[2]})</span>` : ''}`).join('<br>') : '')}${subH}${dd('Website', x.w && /^https?:\/\/[^\s"'<>]+$/.test(x.w) ? `<a href="${esc(x.w)}" target="_blank" rel="noopener">${esc(x.w.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>` : '')}</dl>`;
  const wd = x.q && /^Q\d+$/.test(x.q) ? ` <a href="https://www.wikidata.org/wiki/${x.q}" target="_blank" rel="noopener">Wikidata page</a>.` : '';
  const src = `<p class="srcn">${n.inn.some(l => l.note === 'Company filings, approximate' && activeAt(l, Y)) ? 'Owners compiled from company filings up to October 2026; stakes are rounded and can be out of date. ' : ''}${n.inn.some(l => l.note === 'Wikidata') ? 'Owners from Wikidata, which volunteers keep up. ' : ''}${f && finSources(f) ? esc(finSources(f)) : ''}${wd}</p>`;
  el.innerHTML = `<button class="coback" data-act="back">‹ Back</button>
  <header class="cohead">${avHTML(n, true)}<div><h1>${esc(n.name)}</h1><p>${esc(sub)}</p></div>
    <div class="coact"><button class="star" data-act="fav" aria-pressed="${isFav(n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.8 1-5.9L3.5 9.8l5.9-.8z"/></svg><span>${isFav(n) ? 'Following' : 'Follow'}</span></button></div></header>
  <section class="verdict"><div class="vtxt"><p class="say">${verdict(n)}</p>${pend ? `<p class="says">${refN(pend.s, true)} has agreed to buy it${pend.v ? ` for ${fmtB(pend.v)}` : ''}. The deal has not closed yet.</p>` : ''}${n.desc ? `<p class="vdesc">${esc(n.desc)}</p>` : ''}
    <div class="acts"><button class="chp" data-act="co-net">In the network</button><button class="chp" data-act="co-path">Find a connection</button><button class="chp" data-act="co-cmp">Compare</button>${n.city ? '<button class="chp" data-act="co-map">On the map</button>' : ''}<button class="chp" data-act="co-link">Copy link</button></div></div>
    <div class="vpic">${pic}</div></section>
  ${facts ? `<dl class="facts">${facts}</dl>` : ''}
  <div class="cobody"><div>${ctrlH}${dirH}${fmH}${brandH}${newsH}${dealsH}${ownersOverTime(n)}</div>
  <aside>${chain}${peerH}${head('Details')}${details}${n.triv ? head('Did you know') + `<p class="says">${esc(n.triv)}</p>` : ''}${src}</aside></div>`;
}
// "51% held", "through Jio Platforms", ... : how an owner comes to control a company
function stakeWord(o, t) {
  const ch = ENG.chain(t, YMAX), d = ENG.solve(YMAX).dec.get(t), i = ch.indexOf(o);
  if (i === 1 || (d && d.lead && d.lead.s === o)) { const b = d && d.block ? d.block.filter(h => h.s === o) : [], h = b[0]; return h && h.p != null ? `${pc1(h.p)}% held${typeof h.vt === 'number' ? `, ${pc1(h.vt)}% of votes` : ''}` : h && h.vt === 'C' ? 'controls the votes' : 'stake not disclosed'; }
  return i > 1 ? 'through ' + nmShort(ch[1]) : IND[t.ind];
}
$('#tab-co').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a || !CO.n) return; const n = CO.n, k = a.dataset.act, y = scrollY;
  if (k === 'back') goBack();
  else if (k === 'fav') { setFav(n, !isFav(n)); a.setAttribute('aria-pressed', isFav(n)); a.querySelector('span').textContent = isFav(n) ? 'Following' : 'Follow'; toast(isFav(n) ? `${esc(nmShort(n))} is on your list on the home page.` : `${esc(nmShort(n))} left your list.`, 2600, {key:'fav', kind:'ok'}); }
  else if (k === 'co-held') { CO.allHeld = true; renderCo(); scrollTo(0, y); }
  else if (k === 'co-deals') { CO.allDeals = true; renderCo(); scrollTo(0, y); }
  else if (k === 'co-peers') { CO.allPeers = true; renderCo(); scrollTo(0, y); }
  else if (k === 'co-net') { openTab('net'); setTimeout(() => select(n, {center:true}), 60); }
  else if (k === 'co-path') { openTab('paths'); $('#pfA').value = n.name; $('#pfB').focus(); }
  else if (k === 'co-cmp') {   // on its own the first time, beside its two largest peers
    if (!CMP.used) { CMP.used = true; const peers = w => [...ROW.keys()].filter(x => x !== n && w(x)).sort((a, b) => ROW.get(b).m - ROW.get(a).m).slice(0, 2); CMP.ids = [n.id].concat((ROW.has(n) ? peers(x => x.ind === n.ind && x.cc === n.cc) : tops().filter(x => x !== n && kindOf(x) === kindOf(n) && (kindOf(n) !== 'fam' || x.cc === n.cc)).slice(0, 2)).map(x => x.id)); } else cmpAdd(n.id);
    openTab('compare'); }
  else if (k === 'co-map') { state.selected = n; state.mapView = 'cities'; state.mapFoot = n.id; state.mapCity = ''; openTab('map'); }
  else if (k === 'co-link') copyLink();
});

// ====================================================================================================
// Owners: the ranking, and country by country
// ====================================================================================================
const RK = {k:'', by:'v', q:'', all:false};
function renderRank() {
  const el = $('#tab-rank');
  if (!el.dataset.init) {
    el.dataset.init = 1;
    el.innerHTML = `<h1 class="vt">The owners</h1><p class="vlead" id="rkLead"></p>
    <div class="chips scroll" id="rkK">${[['', 'All'], ['state', 'States'], ['fam', 'Families and founders'], ['corp', 'Companies'], ['fund', 'Investment funds']].map(([k, l]) => `<button class="chp" data-rk="${k}" aria-pressed="${k === RK.k}">${k ? sq(k) : ''}${l}</button>`).join('')}</div>
    <div class="filt" style="margin-top:14px"><input class="lfield" id="rkQ" type="search" placeholder="Find an owner" aria-label="Find an owner"><select class="lfield" id="rkBy" aria-label="Rank by"><option value="v">By listed value</option><option value="n">By number of companies</option><option value="c">By number of countries</option></select></div>
    <ul class="rows" id="rkL"></ul><div id="rkM"></div><div id="rkF"></div>`;
    $('#rkK').addEventListener('click', e => { const b = e.target.closest('[data-rk]'); if (!b) return; RK.k = b.dataset.rk; RK.all = false; $$('#rkK [data-rk]').forEach(x => x.setAttribute('aria-pressed', x === b)); drawRank(); });
    $('#rkQ').addEventListener('input', e => { RK.q = e.target.value; drawRank(); });
    $('#rkBy').addEventListener('change', e => { RK.by = e.target.value; drawRank(); });
    $('#rkM').addEventListener('click', e => { if (e.target.closest('[data-act="rkall"]')) { RK.all = true; drawRank(); } });
    const F = HOLDS.m.map(i => byId.get(i)).filter(Boolean).map(n => ({n, h:fmHoldings(n)})).filter(x => x.h.length).sort((a, b) => d3.sum(b.h, h => h.v) - d3.sum(a.h, h => h.v));
    if (F.length) $('#rkF').innerHTML = head('Large holders that control almost nothing') + `<p class="quiet" style="max-width:66ch;margin:0 0 6px">The big fund managers own a slice of nearly every large company on behalf of millions of savers. The totals cover ${fmtN(Object.keys(HOLDS.h).length)} of the largest companies, from their filings for 30 September 2026${byId.has('nbim') ? ' (Norway’s fund: 30 June)' : ''}.</p><ul class="rows">${F.map(x => `<li><button class="rw" data-co="${x.n.id}">${sq('fund')}<span><span class="n">${esc(nmShort(x.n))}</span><span class="s"><span>${esc(x.h.slice(0, 3).map(h => `${pc1(h.p)}% of ${nmShort(h.t)}`).join(', '))}</span></span></span><span class="x">${fmtV(d3.sum(x.h, h => h.v))}<small>${fmtN(x.h.length)} companies</small></span></button></li>`).join('')}</ul>`;
  }
  drawRank();
}
function drawRank() {
  const all = tops(), q = fold(RK.q.trim()), val = n => RK.by === 'n' ? grpOf(n).listed.length : RK.by === 'c' ? new Set(grpOf(n).listed.map(x => x.cc)).size : grpOf(n).value;
  const list = all.filter(n => (!RK.k || kindOf(n) === RK.k) && (!q || fold(n.name).includes(q))).sort((a, b) => val(b) - val(a) || grpOf(b).value - grpOf(a).value), mx = list.length ? val(list[0]) : 1, lim = RK.all ? list.length : 50;
  $('#rkLead').textContent = `${fmtN(all.length)} states, families, companies and funds control ${fmtN(d3.sum(all, n => grpOf(n).listed.length))} of the ${fmtN(MK.data ? MK.data.rows.length : 0)} largest listed companies. Each company counts once, for the owner at the top of its chain.`;
  $('#rkL').innerHTML = list.slice(0, lim).map((n, i) => ownerRow(n, {rank:i + 1, max:mx}).replace(/style="width:[\d.]+%"/, `style="width:${Math.max(.6, val(n) / mx * 100).toFixed(1)}%"`)).join('') || '<li class="empty">No owner matches.</li>';
  $('#rkM').innerHTML = list.length > lim ? `<button class="morebtn" data-act="rkall">Show all ${fmtN(list.length)}</button>` : '';
}
let CTY = null;
function ctyStats() {
  if (CTY) return CTY; const m = new Map();
  (MK.data ? MK.data.rows : []).forEach(r => { if (!m.has(r.cc)) m.set(r.cc, []); m.get(r.cc).push(r); });
  CTY = [...m].filter(([cc]) => COUNTRY[cc]).map(([cc, rows]) => ({cc, rows, v:d3.sum(rows, r => r.m), mix:mixOf(rows)})).sort((a, b) => b.v - a.v); return CTY;
}
const ctyRow = c => `<button class="ctyr" data-to="country-${c.cc}"><span class="nm3">${esc(COUNTRY[c.cc].name)}</span>${sbarHTML(c.mix)}<span class="v">${fmtV(c.v)}</span></button>`;
const CT2 = {cc:'', sort:'v'};
const ctyIn = cc => { const n = COUNTRY[cc].name; return (/^(United|Netherlands|Philippines|Bahamas|Gambia|Czech Republic|Dominican Republic|Cayman|British Virgin|Marshall|Isle of Man)/.test(n) ? 'the ' : '') + n; };
function renderCountries() {
  const el = $('#tab-countries');
  if (CT2.cc) return renderCountry(el);
  const cs = ctyStats(), sh = (c, k) => { const x = c.mix.find(m => m.k === k); return x ? x.p / c.v : 0; };
  const list = cs.slice().sort((a, b) => CT2.sort === 'v' ? b.v - a.v : sh(b, CT2.sort) - sh(a, CT2.sort)).filter(c => CT2.sort === 'v' || c.rows.length >= 5);
  el.innerHTML = `<h1 class="vt">Country by country</h1><p class="vlead">Who controls the listed companies based in each country, by value. Pick a country for its owners.</p>
  <div class="chips scroll" id="ctS">${[['v', 'By total value'], ['state', 'Most state control'], ['fam', 'Most family control'], ['wide', 'Most widely held'], ['corp', 'Most company control']].map(([k, l]) => `<button class="chp" data-cs="${k}" aria-pressed="${k === CT2.sort}">${l}</button>`).join('')}</div>
  <div style="margin-top:16px">${keyHTML()}${list.map(ctyRow).join('')}</div>`;
  $('#ctS').addEventListener('click', e => { const b = e.target.closest('[data-cs]'); if (b) { CT2.sort = b.dataset.cs; renderCountries(); } });
}
function renderCountry(el) {
  const cc = CT2.cc, c = ctyStats().find(x => x.cc === cc), nm = COUNTRY[cc].name;
  if (!c) { el.innerHTML = `<button class="coback" data-to="countries">‹ All countries</button><h1 class="vt" style="margin-top:18px">${esc(nm)}</h1><p class="vlead">No listed company worth $3 billion or more is based here. The directory lists the ${fmtN(nodes.filter(n => n.cc === cc).length)} organisations the atlas holds.</p>`; return; }
  const by = new Map(); c.rows.forEach(r => { const w = r.node && whoOf(r.node); if (w && w.u) { const a = by.get(w.u) || []; a.push(r); by.set(w.u, a); } });
  const own = [...by].map(([n, rows]) => ({n, rows, v:d3.sum(rows, r => r.m)})).sort((a, b) => b.v - a.v), mx = own.length ? own[0].v : 1;
  const forV = d3.sum(own.filter(o => o.n.cc !== cc), o => o.v), out = []; tops().filter(n => n.cc === cc).forEach(n => grpOf(n).listed.filter(t => t.cc !== cc).forEach(t => out.push({n, t, m:ROW.get(t).m}))); out.sort((a, b) => b.m - a.m);
  const pm = c.mix.map((m, i) => ({m, s:hundred(c.mix)[i]})).filter(x => x.m.k !== 'unk').sort((a, b) => b.s - a.s), big = c.rows.slice().sort((a, b) => b.m - a.m), W = {wide:'nobody controls', fam:'families and founders control', state:'the state controls', corp:'other companies control', fund:'investment funds control', joint:'two owners share'};
  const lab = {wide:'No controlling owner', fam:'Families and founders', state:'States', corp:'Other companies', fund:'Investment funds', joint:'Two owners together', unk:'Not recorded yet'}, hs = hundred(c.mix);
  el.innerHTML = `<button class="coback" data-to="countries">‹ All countries</button>
  <section class="verdict" style="border-top:0;padding-top:22px"><div class="vtxt"><h1 class="vt">${esc(capS(ctyIn(cc)))}</h1><p class="say">In every hundred dollars of listed value, ${pm.slice(0, 3).map((x, i) => `${W[x.m.k]} <b>${x.s}</b>`).reduce((a, b, i, arr) => a + (i ? i === arr.length - 1 ? ' and ' : ', ' : '') + b, '')}.</p>
  <p class="vdesc">${fmtN(c.rows.length)} listed companies worth ${fmtV(c.v)}. ${forV / c.v > .005 ? `Owners from abroad control ${Math.round(forV / c.v * 100) || 'under 1'}% of that value.` : 'Hardly any of that value is controlled from abroad.'}</p>
  <div class="acts"><button class="chp" data-act="ct-map">On the map</button><button class="chp" data-act="ct-list">All its companies</button><button class="chp" data-act="ct-net">In the network</button></div></div>
  <div class="split">${gridHTML(c.mix, `${nm}: ` + c.mix.map((m, i) => hs[i] + ' ' + lab[m.k]).join(', '))}<ul class="sleg">${c.mix.map((m, i) => `<li><button data-hands="${m.k}" data-hcc="${cc}" data-g="${i}">${sq(m.k)}<b>${hs[i] || '<1'}</b><span class="t">${lab[m.k]}<small>${fmtN(m.n)} compan${m.n === 1 ? 'y' : 'ies'}</small></span><span class="v">${fmtV(m.p)}</span></button></li>`).join('')}</ul></div></section>
  <div class="cobody"><div>${head('Largest owners here', 'by listed value they control')}<ul class="rows">${own.slice(0, 15).map((o, i) => `<li><button class="rw" data-co="${o.n.id}"><span class="rk">${i + 1}</span><span><span class="n">${esc(nmShort(o.n))}</span><span class="s">${sq(kindOf(o.n))}<span>${esc(o.rows.slice().sort((a, b) => b.m - a.m).slice(0, 2).map(r => nmShort(r.node)).join(', '))}${o.rows.length > 2 ? ` and ${o.rows.length - 2} more` : ''}${o.n.cc !== cc ? ` · from ${esc(ctyIn(o.n.cc))}` : ''}</span></span></span><span class="x">${fmtV(o.v)}<small>${o.rows.length} listed</small></span><span class="bar"><i class="k-${kindOf(o.n)}" style="width:${Math.max(.6, o.v / mx * 100).toFixed(1)}%"></i></span></button></li>`).join('') || '<li class="empty">No controlling owner is recorded here.</li>'}</ul>
  ${out.length ? head('Controlled from here, based elsewhere', fmtN(out.length)) + `<ul class="rows">${out.slice(0, 10).map(o => coRow(o.t, {sub:`${esc(COUNTRY[o.t.cc].name)}, ${esc(nmShort(o.n))}`})).join('')}</ul>` : ''}</div>
  <aside>${head('Largest companies')}<ul class="rows">${big.slice(0, 12).map(r => r.node ? coRow(r.node) : '').join('')}</ul></aside></div>`;
}
$('#tab-countries').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a || !CT2.cc) return; const cc = CT2.cc;
  if (a.dataset.act === 'ct-map') { state.mapView = 'world'; state.mapMetric = 'hand'; state.mapSel = cc; openTab('map'); $$('#mapView [data-v]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === 'world')); }
  else if (a.dataset.act === 'ct-list') { MK.cc = cc; MK.who = ''; MK.sec = ''; MK.q = ''; MK.min = 0; MK.all = false; openTab('markets'); }
  else if (a.dataset.act === 'ct-net') { state.filters.cc = cc; state.filters.region = ''; state.selected = null; openTab('net'); fillSelects(); refresh({fit:true}); }
});

// ====================================================================================================
// Companies and brands
// ====================================================================================================
const BR = {q:'', all:false};
function renderBrands() {
  const el = $('#tab-brands');
  if (!el.dataset.init) {
    el.dataset.init = 1;
    el.innerHTML = `<h1 class="vt">Who is behind the brand?</h1><p class="vlead">${fmtN(BRANDS.length)} names you know from shops, screens and streets, under the companies and people that own them.</p>
    <div class="filt"><input class="lfield" id="brQ" type="search" placeholder="Brand or owner" aria-label="Find a brand or an owner"></div><ul class="brs" id="brL"></ul><div id="brM"></div>`;
    $('#brQ').addEventListener('input', e => { BR.q = e.target.value; BR.all = false; drawBrands(); });
    $('#brM').addEventListener('click', e => { if (e.target.closest('[data-act="brall"]')) { BR.all = true; drawBrands(); } });
  }
  if ($('#brQ').value !== BR.q) $('#brQ').value = BR.q;
  drawBrands();
}
function drawBrands() {
  const q = fold(BR.q.trim()), G = (D.brands || []).map(([id, text, list]) => { const n = id ? byId.get(id) : null, name = n ? nmShort(n) : text; return {n, text, name, list, v:n ? (ROW.get(n) ? ROW.get(n).m : FIN[n.id] && FIN[n.id].r) || 0 : 0}; })
    .map(g => q && !fold(g.name).includes(q) ? Object.assign(g, {hit:g.list.filter(b => fold(b).includes(q))}) : g).filter(g => !g.hit || g.hit.length).sort((a, b) => (b.hit ? 1 : 0) - (a.hit ? 1 : 0) || b.v - a.v), lim = BR.all ? G.length : 60;
  $('#brL').innerHTML = G.slice(0, lim).map(g => { const w = g.n && whoOf(g.n), k = brandHands({n:g.n, text:g.text});
    return `<li>${g.n ? `<button class="o" data-co="${g.n.id}">${sq(k)}${esc(g.name)}</button>` : `<span class="o">${sq(k)}${esc(g.name)}</span>`}<small>${g.n ? esc(w.self ? ownerWord(g.n) : w.u ? 'Controlled by ' + lowFirst(nmShort(w.u)) : whoTxt(g.n)) : 'Not in the network yet'}</small><p>${g.list.map(b => q && fold(b).includes(q) ? `<mark>${esc(b)}</mark>` : esc(b)).join(', ')}</p></li>`; }).join('') || '<li class="empty">No brand matches. Try the company’s name in Search.</li>';
  $('#brM').innerHTML = G.length > lim ? `<button class="morebtn" data-act="brall">Show all ${fmtN(G.length)} owners</button>` : '';
}
// The market list: every listed company, with the hands it is in.
const MK_COLS = [['n', 'Company'], ['who', 'Controlled by'], ['cc', 'Country'], ['sec', 'Sector'], ['m', 'Value', 1], ['d1', 'Day', 1], ['m1', 'Month', 1], ['ytd', 'This year', 1], ['rev', 'Revenue', 1], ['ff', 'Free float', 1]];
function renderMarkets() {
  const el = $('#tab-markets');
  if (!MK.data) { el.innerHTML = '<p class="empty">The list of listed companies is not included in this copy of the atlas.</p>'; return; }
  if (!el.dataset.init) {
    el.dataset.init = 1;
    el.innerHTML = `<h1 class="vt">The companies</h1><p class="vlead" id="mkIntro"></p><div class="mklive" id="mkLive" hidden></div>
    <div class="chips scroll" id="mkWho"></div>
    <div class="filt" style="margin-top:14px"><input class="lfield" id="mkQ" type="search" placeholder="Company or symbol" aria-label="Find a company or symbol"><select class="lfield" id="mkCC2" aria-label="Country"></select><select class="lfield" id="mkSec2" aria-label="Sector"></select><select class="lfield" id="mkMin" aria-label="Minimum market value"><option value="0">Any value</option><option value="10">$10B or more</option><option value="50">$50B or more</option><option value="100">$100B or more</option></select><select class="lfield" id="mkSort" aria-label="Sort by"><option value="m">Largest first</option><option value="up">Biggest gains on the day</option><option value="dn">Biggest falls on the day</option><option value="yup">Best this year</option><option value="ydn">Worst this year</option><option value="n">By name</option></select></div>
    <div class="sumline" id="mkSum"></div><div id="mkT"></div><div id="mkMore"></div>
    ${head('Who controls each sector', 'by listed value')}${keyHTML()}<div id="mkSec"></div>
    ${head('Moves')}<div class="lbgrid mkmovers" id="mkMovers"></div>`;
    $('#mkQ').addEventListener('input', e => { MK.q = e.target.value; MK.all = false; drawMkTable(); });
    $('#mkCC2').addEventListener('change', e => { MK.cc = e.target.value; MK.all = false; drawMkTable(); });
    $('#mkSec2').addEventListener('change', e => { MK.sec = e.target.value; MK.all = false; drawMkTable(); });
    $('#mkMin').addEventListener('change', e => { MK.min = +e.target.value || 0; MK.all = false; drawMkTable(); });
    $('#mkSort').addEventListener('change', e => { MK.sort = {m:{k:'m', dir:-1}, up:{k:'d1', dir:-1}, dn:{k:'d1', dir:1}, yup:{k:'ytd', dir:-1}, ydn:{k:'ytd', dir:1}, n:{k:'n', dir:1}}[e.target.value]; MK.all = false; drawMkTable(); });
    el.addEventListener('click', e => {
      const w = e.target.closest('[data-mwho]'); if (w) { MK.who = w.dataset.mwho; MK.all = false; drawMkTable(); return; }
      const s = e.target.closest('[data-msort]'); if (s) { const k = s.dataset.msort; MK.sort = {k, dir:MK.sort.k === k ? -MK.sort.dir : (k === 'n' || k === 'cc' || k === 'sec' || k === 'who' ? 1 : -1)}; drawMkTable(); return; }
      if (e.target.closest('[data-act="mkmore"]')) { MK.all = true; drawMkTable(); return; }
      if (e.target.closest('[data-act="mkcsv"]')) { dlMarkets(); return; }
      if (e.target.closest('[data-act="mksync"]')) { mkSyncNow(); return; }
      if (e.target.closest('[data-act="mkclear"]')) { Object.assign(MK, {q:'', cc:'', sec:'', who:'', min:0, all:false}); fillMkSelects(); drawMkTable(); return; }
      const b = e.target.closest('[data-msec]'); if (b) { MK.sec = MK.sec === b.dataset.msec ? '' : b.dataset.msec; MK.all = false; fillMkSelects(); drawMkTable(); $('#mkWho').scrollIntoView({behavior:smooth(), block:'start'}); return; }
      const t = e.target.closest('[data-msym]'); if (t) mkOpen(t.dataset.msym);
    });
  }
  const rows = MK.data.rows;
  $('#mkIntro').innerHTML = `Every listed company worth $${+MK.data.threshold.toFixed(1)} billion or more: ${fmtN(rows.length)} of them, worth ${fmtV(d3.sum(rows, r => r.m))} at prices of ${esc(mkWhen())}. The square shows whose hands each one is in.`;
  mkStatus(); fillMkSelects();
  const ss = d3.rollups(rows, a => a, r => r.sec || 'Other').map(([s, a]) => ({s, v:d3.sum(a, r => r.m), mix:mixOf(a)})).sort((a, b) => b.v - a.v);
  $('#mkSec').innerHTML = ss.map(x => `<button class="ctyr" data-msec="${esc(x.s)}"><span class="nm3">${esc(x.s)}</span>${sbarHTML(x.mix)}<span class="v">${fmtV(x.v)}</span></button>`).join('');
  drawMkMovers(); drawMkTable();
}
function drawMkTable() {
  const rows = mkRows(), s = MK.sort, key = {n:r => (r.node ? r.node.name : r.n).toLowerCase(), who:r => r.node ? HAND_ORDER.indexOf(whoOf(r.node).k) * 1e3 + (whoOf(r.node).u ? 0 : 1) : 9e9, cc:r => mkCountry(r.cc), sec:r => r.sec || '~', m:r => r.m, d1:r => r.d1, m1:r => r.m1, ytd:r => r.ytd, rev:r => r.rev, ff:r => r.ff}[s.k] || (r => r.m);
  rows.sort((a, b) => { const A = key(a), B = key(b); if (A == null && B == null) return 0; if (A == null) return 1; if (B == null) return -1; return (A > B ? 1 : A < B ? -1 : b.m - a.m > 0 ? s.dir : -s.dir) * s.dir; });
  const limit = MK.all ? rows.length : 60, tot = d3.sum(rows, r => r.m), filt = MK.q || MK.cc || MK.sec || MK.who || MK.min, base = mkRows(true), cnt = mixOf(base);
  $('#mkWho').innerHTML = `<button class="chp" data-mwho="" aria-pressed="${!MK.who}">Any hands</button>` + cnt.map(m => `<button class="chp" data-mwho="${m.k}" aria-pressed="${MK.who === m.k}">${sq(m.k)}${esc(HANDS[m.k])} <span class="c">${fmtN(m.n)}</span></button>`).join('');
  $('#mkSum').innerHTML = `<p><b>${fmtN(rows.length)}</b> ${rows.length === 1 ? 'company' : 'companies'} worth <b>${fmtV(tot) || '$0'}</b>${MK.cc ? ' in ' + esc(COUNTRY[MK.cc] ? ctyIn(MK.cc) : mkCountry(MK.cc)) : ''}${MK.sec ? ', ' + esc(MK.sec.toLowerCase()) : ''} <span class="quiet">${filt ? '<button data-act="mkclear">Clear filters</button> or ' : ''}<button data-act="mkcsv">${filt ? 'download' : 'Download'} as CSV</button></span></p>${rows.length ? sbarHTML(mixOf(rows)) : ''}`;
  const cut = rows.slice(0, limit), nm = r => r.node ? r.node.name : r.n;
  $('#mkT').innerHTML = !rows.length ? '<p class="empty">No company matches these filters.</p>' : isNarrow()
    ? `<ul class="rows">${cut.map(r => r.node ? coRow(r.node, s.k === 'ytd' ? {x2:chgHTML(r.ytd)} : null) : `<li><button class="rw" data-msym="${esc(r.s)}"><span class="av"><i>${esc(initials(r.n))}</i></span><span><span class="n">${esc(r.n)}</span><span class="s">${esc(mkCountry(r.cc))}</span></span><span class="x">${fmtV(r.m)}<small>${chgHTML(r.d1)}</small></span></button></li>`).join('')}</ul>`
    : `<table class="ct"><thead><tr><th class="n">#</th>${MK_COLS.map(([k, l, num]) => `<th${num ? ' class="n"' : ''}><button data-msort="${k}">${l}${s.k === k ? (s.dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('')}</tr></thead><tbody>${cut.map(r => `<tr class="click" data-msym="${esc(r.s)}"><td class="n m">${r.rank}</td><td><span class="cn">${r.node ? avHTML(r.node) : ''}<span><b>${esc(nm(r))}</b><small>${esc(r.s.split(':')[1] || r.s)}</small></span></span></td><td><span class="who">${r.node ? whoLine(r.node) : ''}</span></td><td class="m">${esc(mkCountry(r.cc))}</td><td class="m">${esc(r.sec)}</td><td class="n"><b>${fmtV(r.m)}</b></td><td class="n">${chgHTML(r.d1)}</td><td class="n">${chgHTML(r.m1)}</td><td class="n">${chgHTML(r.ytd)}</td><td class="n m">${r.rev != null ? fmtB(r.rev) : ''}</td><td class="n m">${r.ff != null ? Math.round(r.ff) + '%' : ''}</td></tr>`).join('')}</tbody></table>`;
  $('#mkMore').innerHTML = rows.length > limit ? `<button class="morebtn" data-act="mkmore">Show all ${fmtN(rows.length)}</button>` : '';
}
function drawMkMovers() {
  const rows = MK.data.rows, top = (k, dir) => rows.filter(r => r[k] != null).sort((a, b) => (b[k] - a[k]) * dir).slice(0, 5);
  $('#mkMovers').innerHTML = [['Biggest gains on the day', 'd1', 1], ['Biggest falls on the day', 'd1', -1], ['Best this year', 'ytd', 1], ['Worst this year', 'ytd', -1]].map(([h, k, dir]) => `<div class="card"><h3>${h}</h3><ul class="rows">${top(k, dir).map(r => r.node ? coRow(r.node, {x:chgHTML(r[k]), x2:fmtV(r.m)}) : '').join('')}</ul></div>`).join('');
}

// ====================================================================================================
// Explore: the way in to the network, maps, connections, deals, stories
// ====================================================================================================
const TILE_ICON = {
  net:'<circle cx="12" cy="14" r="4.5"/><circle cx="35" cy="12" r="3.5" class="fl"/><circle cx="24" cy="34" r="5"/><circle cx="39" cy="32" r="2.6" class="fl"/><path d="M16.4 13.6l15.2-1.2M14 18l7.2 11.6M33.4 15.2l-6.8 14.6M29 33.6l7.4-1.2"/>',
  map:'<circle cx="23" cy="23" r="16"/><path d="M7 23h32M23 7c5 4.6 7.4 9.8 7.4 16S28 34.400 23 39c-5-4.600-7.400-9.800-7.400-16S18 11.600 23 7z"/><circle cx="31" cy="18" r="2.6" class="fl"/>',
  paths:'<circle cx="9" cy="33" r="4"/><circle cx="37" cy="13" r="4" class="fl"/><circle cx="20" cy="17" r="2.6"/><circle cx="28" cy="29" r="2.6"/><path d="M11.200 29.600l7.400-10.200M22 18.800l4.600 8.200M30 27l5-10.600"/>',
  deals:'<path d="M8 38V22M17 38V28M26 38V14M35 38V8M5 38h36"/>',
  stories:'<path d="M8 10h22a4 4 0 0 1 4 4v22H12a4 4 0 0 1-4-4zM34 16h4v18a2 2 0 0 1-2 2M14 18h13M14 24h13M14 30h7"/>',
  fallen:'<path d="M9 38h28M12 38V20l11-8v26M23 18l10 5M33 38l3-12M28 38V26"/>',
  power:'<path d="M23 23L23 7M23 23l14 8M23 23L9 31"/><circle cx="23" cy="23" r="16"/><circle cx="23" cy="23" r="3.400" class="fl"/>',
  compare:'<path d="M10 38V16h9v22M27 38V8h9v30M6 38h34"/>'};
function renderExplore() {
  const T = [['net', 'The network', `Owners and companies joined by ${fmtN(links.length)} links. Play it from 1900 to today.`], ['map', 'Maps', 'Countries, cities and a globe: where companies sit and how far their owners reach.'], ['paths', 'Connection finder', 'Two names, and the shortest chain of owners between them.'], ['deals', 'Deals', `${fmtN(links.filter(l => isDeal(l) && l.flag !== 'X').length)} takeovers, mergers and stakes, year by year.`], ['stories', 'Stories', `${D.stories.length} guided tours, from the Standard Oil break-up to the AI rounds.`], ['fallen', 'Fallen giants', `${D.graveyard.length} famous names that failed, and why.`], ['power', 'Power and flows', 'Who sits at the crossroads, and which regions own which.'], ['compare', 'Compare', 'Up to four companies or owners side by side.']];
  $('#tab-explore').innerHTML = `<h1 class="vt" style="padding-top:36px">Explore</h1><p class="vlead">The same facts from other angles.</p><ul class="tiles">${T.map(([k, t, s]) => `<li><button class="tile" data-to="${TOK[k] || k}"><svg viewBox="0 0 46 46" aria-hidden="true">${TILE_ICON[k]}</svg><b>${t}</b><span>${esc(s)}</span></button></li>`).join('')}</ul>`;
}

// ====================================================================================================
// News: what changed hands, the day's biggest moves with their headlines, the markets; seven days
// ====================================================================================================
function renderNews() {
  const el = $('#tab-news'), days = nwDays();
  if (!days.length) { el.innerHTML = '<h1 class="vt" style="padding-top:36px">News</h1><p class="empty">News appears here after the next refresh.</p>'; return; }
  if (!el.dataset.init) {
    el.dataset.init = 1;
    el.innerHTML = `<h1 class="vt" style="padding-top:36px">News</h1><p class="vlead" id="nwLead"></p>
    <div class="chips scroll" id="nwDay"></div>
    <div class="filt" style="margin-top:12px"><input class="lfield" id="nwQ" type="search" placeholder="Company or word, in all seven days" aria-label="Find in the news"><select class="lfield" id="nwK" aria-label="Show"><option value="all">Everything</option><option value="deal">Changing hands</option><option value="move">Biggest moves</option><option value="market">Markets</option></select></div><div id="nwBody"></div>`;
    $('#nwQ').addEventListener('input', e => { NW.q = e.target.value.trim().toLowerCase(); NW.more.clear(); drawNews(); });
    $('#nwK').addEventListener('change', e => { NW.kind = e.target.value; NW.more.clear(); drawNews(); });
    el.addEventListener('click', e => { const d = e.target.closest('[data-d]'); if (d) { NW.day = d.dataset.d; NW.more.clear(); if (NW.q) { NW.q = ''; $('#nwQ').value = ''; } drawNews(); return; }
      const m = e.target.closest('[data-more]'); if (m) { NW.more.add(m.dataset.more); drawNews(); return; }
      const s = e.target.closest('[data-msym]'); if (s && MK.data) mkOpen(s.dataset.msym); });
  }
  const up = Date.parse(D.news.updated || '');
  $('#nwLead').textContent = `Deals, the biggest moves in market value and the headlines behind them, collected several times a day${isNaN(up) ? '' : ', last on ' + new Date(up).toLocaleString('en-GB', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'})}. Headlines open the original article.`;
  if (!days.some(d => d.d === NW.day)) NW.day = days[0].d;
  drawNews();
}
function drawNews() {
  const days = nwDays(), q = NW.q, show = k => NW.kind === 'all' || NW.kind === k, pick = q ? days : days.filter(d => d.d === NW.day);
  $('#nwDay').innerHTML = days.map(d => `<button class="chp" data-d="${esc(d.d)}" aria-pressed="${!q && NW.day === d.d}">${esc(nwDate(d.d))}</button>`).join('');
  const ents = it => (it.e || []).filter(id => byId.has(id)), txt = it => it.t + ' ' + ents(it).map(id => byId.get(id).name).join(' ');
  const li = i => `<li><a class="hl" href="${esc(i.u)}" target="_blank" rel="noopener noreferrer">${esc(i.t)}<small>${esc(i.src || '')}${i.src && i.at ? ', ' : ''}${esc(nwWhen(i.at))}</small></a>${ents(i).length ? `<div class="nwe">${ents(i).slice(0, 4).map(id => `<button data-co="${esc(id)}">${sq(whoOf(byId.get(id)).k)}${esc(nmShort(byId.get(id)))}</button>`).join('')}</div>` : ''}</li>`;
  const sect = (key, t, small, arr, one, lim, two) => { if (!arr.length) return ''; const n = NW.more.has(key) ? arr.length : lim, a = arr.slice(0, n), h = Math.ceil(a.length / 2);
    return head(t, small) + (two ? `<div class="cols"><ul class="mv">${a.slice(0, h).map(one).join('')}</ul><ul class="mv">${a.slice(h).map(one).join('')}</ul></div>` : `<ul class="rows nwr">${a.map(one).join('')}</ul>`) + (arr.length > n ? `<button class="morebtn" data-more="${key}">Show all ${fmtN(arr.length)}</button>` : ''); };
  let any = false;
  const html = pick.map(day => {
    const items = Array.isArray(day.items) ? day.items : [], moves = Array.isArray(day.moves) ? day.moves : [], hl = s => items.filter(i => i.k === 'move' && i.s === s);
    const mv = moves.filter(r => nwMatch(r.n + ' ' + (byId.has(r.a) ? byId.get(r.a).name : ''), q) || hl(r.s).some(i => nwMatch(i.t, q)));
    const row = r => moveRow(r).replace(/<\/li>$/, hl(r.s).length ? `<div class="nwh">${hl(r.s).slice(0, 2).map(i => `<a class="hl" href="${esc(i.u)}" target="_blank" rel="noopener noreferrer">${esc(i.t)}<small>${esc(i.src || '')}${i.src && i.at ? ', ' : ''}${esc(nwWhen(i.at))}</small></a>`).join('')}</div></li>` : '</li>');
    const K = day.d, deals = items.filter(i => i.k === 'deal' && nwMatch(txt(i), q)), mk = items.filter(i => i.k === 'market' && nwMatch(txt(i), q));
    const rank = i => (/\b(acquires?|to acquire|acquisition|takeover|merger|stake|buyout|to buy|to sell|sale of|bid for|spin[- ]?off)\b/i.test(i.t) ? 0 : 1) + (/\b(boeing|airbus|aircraft|jets?|stock|shares? (?:up|down))\b/i.test(i.t) ? 2 : 0);
    const parts = [show('deal') ? sect(K + 'd', 'Changing hands', '', deals.slice().sort((a, b) => rank(a) - rank(b)), li, q ? 20 : 8, true) : '',
      show('move') ? `<div class="cols">${[['g', 'Biggest gains in value', mv.filter(r => r.dv > 0)], ['f', 'Biggest falls in value', mv.filter(r => r.dv < 0)]].map(([k, t, a]) => `<div>${sect(K + k, t, '', a, row, 5)}</div>`).join('')}</div>` : '',
      show('market') ? sect(K + 'm', 'Markets', '', mk, li, 6, true) : ''].join('');
    if (!/<li>/.test(parts)) return ''; any = true;
    return (q ? `<h2 class="nwday">${esc(nwDate(day.d, true))}</h2>` : '') + parts;
  }).join('');
  $('#nwBody').innerHTML = any ? html : `<p class="empty">Nothing matches${q ? ` “${esc(NW.q)}”` : ''} in these days.</p>`;
}
