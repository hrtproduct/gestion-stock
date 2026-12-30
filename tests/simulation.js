// Simulation : les seuils calculés par l’application tiennent-ils leurs promesses ? Demande tirée au hasard, graine fixe, données fictives.
const { calcule, JOUR } = require('../public/calc.js');
let g = 7; const alea = () => { g = (g * 1664525 + 1013904223) >>> 0; return g / 2 ** 32; };
const normale = () => Math.sqrt(-2 * Math.log(alea() || 1e-9)) * Math.cos(2 * Math.PI * alea());
const poisson = m => { let k = 0, p = Math.exp(-m), s = p; const u = alea(); while (u > s && k < 1e3) { k++; p *= m / k; s += p; } return k; };
const DEMANDE = { reguliere: () => poisson(6), forte: () => Math.max(0, Math.round(20 + 6 * normale())), intermittente: () => alea() < .15 ? 1 + poisson(3) : 0, rare: () => alea() < .04 ? 1 + poisson(5) : 0 };
const DEBUT = new Date(2026, 0, 1, 12).getTime(), regles = (dem, n, svc = 95) => {
  const L = [{ id: 'e', t: 'E', i: 'a', q: 1e6, d: DEBUT - 1, r: 'initial' }]; for (let j = 0; j < n; j++) { const q = dem(); if (q) L.push({ id: 's' + j, t: 'S', i: 'a', q: -q, d: DEBUT + j * JOUR, r: 'conso' }); }
  return calcule({ items: { a: { nom: 'a', svc, delai: 7, ecart: 1 } }, fours: {}, cdes: {}, mvts: L, conf: {} }, DEBUT + (n - 1) * JOUR).R.a;
};
// Politique de l’application : chaque soir, position ≤ point de commande → commander jusqu’au niveau cible. Délai 7 jours, écart 1.
function simule(dem, r, jours = 20000) {
  let stock = r.cible, demande = 0, servi = 0, cycles = 0, bons = 0, manque = false; const attente = []; let physique = 0;
  for (let j = 0; j < jours; j++) {
    for (let k = attente.length; k--;) if (attente[k].j === j) { stock += attente[k].q; attente.splice(k, 1); cycles++; if (!manque) bons++; manque = false; }
    const q = dem(), pris = Math.min(q, stock); demande += q; servi += pris; stock -= pris; if (pris < q) manque = true; physique += stock;
    const pos = stock + attente.reduce((a, x) => a + x.q, 0); if (pos <= r.rop) attente.push({ j: j + 1 + Math.max(0, Math.round(7 + normale())), q: r.cible - pos });
  }
  return { cycle: bons / cycles, satisfait: servi / demande, moyen: physique / jours };
}
module.exports = { DEMANDE, regles, simule };
if (require.main === module) for (const [nom, dem] of Object.entries(DEMANDE)) for (const n of [7, 28, 90]) {
  const S = []; let sans = 0; for (let k = 0; k < 60; k++) { const r = regles(dem, n); if (r.regle) S.push({ ...simule(dem, r, 4000), cible: r.cible }); else sans++; } const m = f => S.length ? S.reduce((a, x) => a + x[f], 0) / S.length : NaN, p = x => (100 * x).toFixed(1) + ' %';
  console.log(nom.padEnd(14), String(n).padStart(2) + ' j', 'sans seuil', String(sans).padStart(2) + '/60', '| cycles sans rupture', p(m('cycle')), '| demande satisfaite', p(m('satisfait')), '| cible', m('cible').toFixed(0), '(max', Math.max(...S.map(x => x.cible)) + ')');
}
