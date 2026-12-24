// data/brands.txt -> [[owner id or 0, owner text, [brand, ...]], ...]. Stops the build when an owner does not resolve.
const fs = require('fs');
const plain = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();

module.exports = function brands({file, ids, nodesRaw, ext, amap, markets, verbose}) {
  const bySym = new Map(), alive = nodesRaw.filter(n => !n[6]), byName = new Map(), val = new Map(), errors = [], out = [], seen = new Map();
  for (const [id, x] of Object.entries(ext)) if (x.s) bySym.set(x.s, id);
  if (markets) { const a = markets.cols.indexOf('a'), m = markets.cols.indexOf('m'); for (const r of markets.rows) val.set(r[a], r[m]); }
  for (const n of alive) { const k = plain(n[1]); if (!byName.has(k)) byName.set(k, []); byName.get(k).push(n); }
  const rank = n => (ext[n[0]] ? 0 : 1e9) + (val.get(n[0]) || 0);
  const named = q => {
    const k = plain(q), exact = byName.get(k);
    if (exact) return exact.sort((a, b) => rank(b) - rank(a))[0][0];
    const pre = alive.filter(n => plain(n[1]).startsWith(k + ' ')).sort((a, b) => rank(b) - rank(a));
    if (pre.length && verbose) console.log(`  brands: "${q}" -> ${pre[0][1]} [${pre[0][0]}]` + (pre.length > 1 ? `   (also ${pre.slice(1, 4).map(n => n[1]).join('; ')})` : ''));
    return pre.length ? pre[0][0] : null;
  };
  fs.readFileSync(file, 'utf8').split('\n').forEach((l, i) => {
    l = l.trim(); if (!l || l[0] === '#') return;
    const at = l.indexOf('|'); if (at < 0) { errors.push(`line ${i + 1}: no "|"`); return; }
    const ref = l.slice(0, at).trim(), list = l.slice(at + 1).split(';').map(s => s.trim()).filter(Boolean);
    let id = 0, text = '';
    if (ref[0] === '~') text = ref.slice(1).trim();
    else if (ref[0] === '"') id = named(ref.slice(1, -1));
    else if (ref[0] === '=') { const s = ref.slice(1); id = (amap[s] && ids.has(amap[s]) ? amap[s] : bySym.get(s)) || null; }
    else id = ids.has(ref) ? ref : null;
    if (id === null) { errors.push(`line ${i + 1}: owner not found: ${ref}`); return; }
    for (const b of list) { const k = plain(b); if (seen.has(k)) errors.push(`line ${i + 1}: "${b}" is listed twice (also under ${seen.get(k)})`); else seen.set(k, ref); }
    out.push([id, text, list]);
  });
  console.log(`brands: ${seen.size} brands of ${out.length} owners`);
  if (errors.length) console.error('data/brands.txt:\n  ' + errors.join('\n  '));
  return {list: out, errors};
};
