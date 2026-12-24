// Curated owners of listed companies (data/owners/*.txt), companies known to be widely held, and the largest fund
// managers' holdings (data/holders_*.txt). See data/owners/README.md for the format.
const fs = require('fs');
const path = require('path');

const lines = f => fs.readFileSync(f, 'utf8').split('\n').map(l => l.replace(/\s+#.*$/, '').trim()).filter(l => l && l[0] !== '#');

// Adds the curated owners to the atlas (nodes and links) and returns which companies they cover.
function curatedOwners({dir, ids, nodesRaw, links, ext, amap, countries, stateOf, YNOW}) {
  const errors = [], bySym = new Map(), covered = new Set(), made = new Set();
  for (const [id, x] of Object.entries(ext)) if (x.s) bySym.set(x.s, id);
  const symId = s => (amap[s] && ids.has(amap[s]) ? amap[s] : bySym.get(s)) || null;
  const pairs = new Set(links.map(l => l[0] + '>' + l[1]));
  const files = fs.readdirSync(dir).filter(f => /\.txt$/.test(f) && f !== 'wide.txt').sort();
  // new owners first, so that a line may use an owner that a later line defines
  const defs = new Map();
  const NEW = /([a-z][a-z0-9_]*)\{([^;}]+);\s*([A-Z]{2})(?:;\s*(fam|fund|gov|pvu|psu))?\}/g;
  for (const f of files) for (const l of lines(path.join(dir, f))) for (const m of l.matchAll(NEW)) {
    if (defs.has(m[1])) errors.push(f + ': owner defined twice: ' + m[1]);
    if (ids.has(m[1])) errors.push(f + ': owner id already in the atlas: ' + m[1]);
    if (!countries[m[3]]) errors.push(f + ': unknown country ' + m[3]);
    defs.set(m[1], {name: m[2].trim(), cc: m[3], type: m[4] || 'fam'});
  }
  const IND = {fam: 'grp', fund: 'inv', gov: 'gov', pvu: 'grp', psu: 'grp'};
  const byName = q => { const want = q.slice(1, -1), hit = nodesRaw.filter(n => n[1] === want && !n[6]); return hit.length ? (hit.find(n => ext[n[0]] && !ext[n[0]].s) || hit[0])[0] : null; };
  const ownerId = tok => {
    if (tok[0] === '"') return byName(tok);
    if (tok[0] === '=') return symId(tok.slice(1));
    if (tok[0] === '%') return stateOf(tok.slice(1), null);
    if (ids.has(tok)) return tok;
    const d = defs.get(tok);
    if (!d) return undefined;
    const node = [tok, d.name, d.cc, IND[d.type], d.type, YNOW, 0, 1, '', ''];
    nodesRaw.push(node); ids.set(tok, node); ext[tok] = {fu: 1, k: 'c'}; made.add(tok);
    return tok;
  };
  let added = 0; const missing = [], unused = [];
  // named: false = lines about listings; true = lines about entities named in quotes (run once Wikidata's are in)
  const run = named => { for (const f of files) for (const l of lines(path.join(dir, f))) {
    const m = /^([A-Z]+:[^:\s]+|"[^"]+"):\s*(.*)$/.exec(l);
    if (!m) { if (!named) errors.push(f + ': cannot read "' + l.slice(0, 80) + '"'); continue; }
    if ((m[1][0] === '"') !== named) continue;
    const t = named ? byName(m[1]) : symId(m[1]);
    if (!t) { missing.push(m[1]); continue; }                     // not on the market list (any more)
    if (named) for (let i = links.length - 1; i >= 0; i--) if (links[i][1] === t && links[i][7] === 'Wikidata') { pairs.delete(links[i][0] + '>' + t); links.splice(i, 1); }   // a line written here replaces what Wikidata says
    for (const part of m[2].split(/,\s*(?![^{]*\})(?=[=%a-z"])/)) {
      const o = /^(=[A-Z]+:[^\s{]+|%[A-Z]{2}|"[^"]+"|[a-z][a-z0-9_]*)(?:\{[^}]*\})?\s*(.*)$/.exec(part.trim());
      const st = o && /^(-|\d+(?:\.\d+)?)?(?:\/(\d+(?:\.\d+)?))?([fC]*)$/.exec(o[2].trim());
      if (!o || !st) { errors.push(f + ': cannot read "' + part + '" in ' + m[1]); continue; }
      const s = ownerId(o[1]);
      if (s === undefined) { errors.push(f + ': unknown owner ' + o[1] + ' in ' + m[1]); continue; }
      if (s === null) { unused.push(o[1] + ' of ' + m[1]); continue; }             // that listing is not on the list
      if (s === t) { errors.push(f + ': ' + m[1] + ' owns itself'); continue; }
      covered.add(t);
      if (pairs.has(s + '>' + t) || pairs.has(t + '>' + s)) continue;               // the hand-built link wins
      const p = st[1] && st[1] !== '-' ? +st[1] : null, vt = /C/.test(st[3]) ? 'C' : st[2] ? +st[2] : null;
      if (ids.get(s)[6] || ids.get(t)[6]) continue;
      links.push([s, t, YNOW, 0, p, /f/.test(st[3]) ? 'fnd' : 'stk', null, 'Company filings, approximate', '', vt, 1]);
      pairs.add(s + '>' + t); added++;
    }
  }
  if (errors.length) { console.error('data/owners:\n  ' + errors.join('\n  ')); process.exit(1); } };
  run(false);
  const late = () => { const a = added, m = missing.length; for (const l of links) pairs.add(l[0] + '>' + l[1]); run(true); console.log(`owners of parent companies: ${added - a} links` + (missing.length > m ? `; not in the atlas: ${missing.slice(m).join(' ')}` : '')); };
  console.log(`curated owners: ${added} links for ${covered.size} companies, ${made.size} new owners` +
    (missing.length ? `; not on the market list: ${missing.join(' ')}` : '') + (unused.length ? `; owner not on the list: ${unused.join(', ')}` : ''));
  return {covered, late};
}

// Companies known to have no controlling owner.
function widelyHeld({file, ids, ext, amap, markets}) {
  const bySym = new Map(), us = new Map(), out = new Set(), miss = [];
  for (const [id, x] of Object.entries(ext)) if (x.s) bySym.set(x.s, id);
  const symId = s => (amap[s] && ids.has(amap[s]) ? amap[s] : bySym.get(s)) || null;
  if (markets) { const si = markets.cols.indexOf('s'); for (const r of markets.rows) { const [e, k] = r[si].split(':'); if (/^(?:NYSE|NASDAQ|AMEX|CBOE)$/.test(e)) us.set(k, r[si]); } }
  for (const l of lines(file)) {
    const list = l.startsWith('US:') && l[3] === ' ' ? l.slice(3).trim().split(/\s+/).map(k => us.get(k) || 'NYSE:' + k) : l.split(/\s+/);
    for (const s of list) { const id = symId(s); if (id) out.add(id); else miss.push(s); }
  }
  console.log(`widely held: ${out.size} companies` + (miss.length ? `; not on the market list: ${miss.join(' ')}` : ''));
  return out;
}

// Shares held by the largest fund managers -> percentage of each company. {d, m:[manager ids], h:{company:[pct|0,...]}}
function managerHoldings({file, nbim, ids, ext, amap, markets}) {
  if (!markets) return null;
  const c = Object.fromEntries(markets.cols.map((k, i) => [k, i])), us = new Map();
  for (const r of markets.rows) { const [e, k] = r[c.s].split(':'); if (/^(?:NYSE|NASDAQ|AMEX|CBOE)$/.test(e)) us.set(k.replace('.', ''), r); }
  const by = {}; let cur = null;
  for (const l of lines(file)) { if (l[0] === '@') { cur = by[l.slice(1).split('|')[0].trim()] = {}; continue; } const a = l.split(/\s+/); for (let i = 0; i + 1 < a.length; i += 2) cur[a[i]] = +a[i + 1]; }
  const sum = (o, k) => !o ? 0 : k === 'GOOGL' ? (o.GOOGL && o.GOOG ? o.GOOGL + o.GOOG : 0) : o[k] || 0;
  const M = [['vanguard', k => { const a = sum(by.vanguard1, k), b = sum(by.vanguard2, k); return a && b ? a + b : 0; }], ['blackrock', k => sum(by.blackrock, k)],
    ['statestreet', k => sum(by.statestreet, k)], ['fidelity', k => sum(by.fidelity, k)]];
  const h = {}, bad = [], ticks = new Set(Object.values(by).flatMap(o => Object.keys(o)));
  for (const k of ticks) {
    if (k === 'GOOG') continue;
    const r = us.get(k === 'BRKB' ? 'BRKA' : k); if (!r) continue;
    const id = r[c.a]; if (!id || !ids.has(id) || !(r[c.px] > 0)) continue;
    const shares = r[c.m] / (k === 'BRKB' ? r[c.px] / 1500 : r[c.px]);                 // millions, in class B terms for Berkshire
    const pct = M.map(([, f]) => Math.round(f(k) / shares * 1000) / 10);
    // index funds hold 4-13% (Vanguard, BlackRock) of an ordinary company: far less means the share count has changed since (a split)
    const top = Math.max(pct[0], pct[1]), closely = links => links;
    if (top > 16 || (pct[1] > 0 && pct[1] < 1.5 && !/^(?:SPCX|WMT|SHOP)$/.test(k))) { bad.push(k + ' ' + pct.join('/')); continue; }
    if (pct.some(x => x > 0)) h[id] = pct;
  }
  const ms = M.map(m => m[0]);
  if (nbim) { ms.push('nbim'); for (const id in h) h[id].push(0); for (const [id, p] of Object.entries(nbim)) if (ids.has(id)) (h[id] || (h[id] = [0, 0, 0, 0, 0]))[4] = p; }
  console.log(`fund managers: ${Object.keys(h).length} companies` + (bad.length ? `; left out (share count changed?): ${bad.join(', ')}` : ''));
  return {d: '2026-09-30', m: ms, h};
}

module.exports = {curatedOwners, widelyHeld, managerHoldings};
