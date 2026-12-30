// Calculs de stock : fonctions pures, sans accès à la page ni à la base.
(function (root) {
  const JOUR = 864e5;
  const Z = { 80: .842, 85: 1.036, 90: 1.282, 95: 1.645, 97: 1.881, 98: 2.054, 99: 2.326, 99.5: 2.576 };
  const CONF = { svcA: 98, svcB: 95, svcC: 90, coutCde: 15, possession: 20, delai: 7, ecart: 1, revue: 0, cptA: 30, cptB: 90, cptC: 180 };
  const FEN = 90; // jours d'historique utilisés
  const jour = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / JOUR); };
  const net = x => Math.round(x * 1000) / 1000;
  // Le comptage fait foi : il fixe le stock, et annuler ensuite un mouvement plus ancien ne le change plus.
  // k : pièces sorties en plus de ce que le stock affichait. Le stock s’arrête à 0, l’article reste à recompter.
  const applique = (s, m) => net(m.t === 'I' && isFinite(m.n) ? m.n : s + m.q + (m.k || 0));
  const parDate = (a, b) => a.d - b.d || (a.id < b.id ? -1 : 1);
  // Assez de recul pour calculer un seuil : 3 jours de sortie en 28 jours, ou 5 si l’article est suivi depuis moins longtemps.
  const assez = (n, sorties) => n >= 28 ? sorties >= 3 : n >= 7 && sorties >= 5;
  const val = (...a) => a.find(x => typeof x === 'number' && isFinite(x));

  function calcule({ items, fours, cdes, mvts, conf }, now = Date.now()) {
    const C = { ...CONF, ...conf }, auj = jour(now), R = {};
    const annules = new Set(mvts.filter(m => m.t === 'X').map(m => m.a));
    const vifs = mvts.filter(m => m.t !== 'X' && !annules.has(m.id)).sort(parDate);
    for (const id in items) R[id] = { id, stock: 0, pmp: items[id].prix || 0, debut: null, compte: null, derSortie: null, parJour: {}, encours: 0, retard: false, resa: 0, verif: null };
    const recu = {};
    let comptes = 0, justes = 0;
    for (const m of vifs) {
      const r = R[m.i]; if (!r) continue;
      if (m.t === 'E' && m.q > 0 && m.p > 0) { const s = Math.max(r.stock, 0); r.pmp = (s * r.pmp + m.q * m.p) / (s + m.q); }
      r.stock = applique(r.stock, m);
      if (m.k > 0) r.verif = m; else if (m.t === 'I') r.verif = null;
      const j = jour(m.d);
      if (r.debut === null) r.debut = j;
      if (m.t === 'I') { r.compte = j; if (auj - j < FEN) { comptes++; if (!m.q) justes++; } }
      if (m.r === 'initial') r.compte = j;
      if (m.r === 'resa' && m.d >= (items[m.i].resD || 0)) r.resa = net(r.resa - m.q);
      if (m.t === 'S' && (m.r === 'conso' || m.r === 'resa')) { r.parJour[j] = (r.parJour[j] || 0) - m.q; r.derSortie = j; }
      // Un retour de chantier n’a pas été consommé : il se retire des dernières sorties.
      if (m.t === 'E' && m.r === 'retour') { let q = m.q; for (const x of Object.keys(r.parJour).map(Number).sort((a, b) => b - a)) { const p = Math.min(q, r.parJour[x]); r.parJour[x] = net(r.parJour[x] - p); q = net(q - p); if (!q) break; } }
      if (m.o) { const k = m.o + '|' + m.i; recu[k] = net((recu[k] || 0) + m.q); }
    }
    const O = {};
    for (const id in cdes) {
      const c = cdes[id]; let reste = 0, total = 0, unRecu = false;
      const lignes = Object.entries(c.lignes || {}).filter(([, l]) => l.q > 0).map(([i, l]) => {
        const rc = recu[id + '|' + i] || 0, rs = Math.max(0, net(l.q - rc));
        if (rc > 0) unRecu = true; reste += rs; total += l.q * (l.p || 0);
        return { i, q: l.q, p: l.p || 0, recu: rc, reste: rs };
      });
      let st = c.statut;
      if (st === 'envoyee') st = lignes.length && !reste ? 'recue' : unRecu ? 'partielle' : 'envoyee';
      const ouverte = st === 'envoyee' || st === 'partielle';
      const retard = ouverte && c.prevue && jour(c.prevue) < auj;
      if (ouverte) for (const l of lignes) if (R[l.i]) { R[l.i].encours = net(R[l.i].encours + l.reste); if (retard && l.reste) R[l.i].retard = true; }
      O[id] = { id, st, lignes, total, ouverte, retard };
    }
    // 1. demande moyenne et variabilité
    for (const id in R) {
      const r = R[id], it = items[id];
      const n = r.debut === null ? 0 : Math.min(FEN, auj - r.debut + 1);
      let somme = 0, sorties = 0; const q = [];
      for (let k = 0; k < n; k++) { const x = r.parJour[auj - k] || 0; q.push(x); somme += x; if (x > 0) sorties++; }
      const est = it.consoMois > 0 ? it.consoMois / 30 : null;
      if (assez(n, sorties) && (n >= 28 || est === null)) {
        r.d = somme / n; r.source = 'historique';
        r.sd = Math.sqrt(q.reduce((a, x) => a + (x - r.d) ** 2, 0) / (n - 1));
      } else if (est !== null) { r.d = est; r.sd = est * .5; r.source = 'estimation'; }
      else { r.d = 0; r.sd = 0; r.source = null; }
      r.jours = n; r.sorties = sorties; r.valeur = Math.max(r.stock, 0) * r.pmp; r.annuel = r.d * 365 * r.pmp;
    }
    // 2. classes ABC (seuils 80 % et 95 % du cumul) : valeur consommée par an ; valeur en stock tant que moins de
    //    la moitié des articles ont une demande connue ; nombre de jours de sortie si moins de la moitié ont un prix
    const actifs = Object.values(R).filter(r => !items[r.id].archive), parConso = actifs.filter(r => r.d > 0).length * 2 >= actifs.length, base = actifs.filter(r => r.pmp > 0).length * 2 < actifs.length ? 'sorties' : parConso ? 'conso' : 'stock', poids = r => base === 'sorties' ? r.sorties : base === 'conso' ? r.annuel : r.valeur, tot = actifs.reduce((a, r) => a + poids(r), 0);
    let cumul = 0;
    for (const r of [...actifs].sort((a, b) => poids(b) - poids(a) || (a.id < b.id ? -1 : 1))) {
      r.abc = !poids(r) ? 'C' : cumul < .8 * tot ? 'A' : cumul < .95 * tot ? 'B' : 'C'; cumul += poids(r);
    }
    // 3. seuils, quantité à commander, état
    for (const id in R) {
      const r = R[id], it = items[id], f = fours[it.four] || {};
      r.abc = r.abc || 'C';
      r.L = val(it.delai, f.delai, C.delai); r.eL = val(it.ecart, f.ecart, C.ecart);
      r.svc = val(it.svc, C['svc' + r.abc]); r.z = Z[r.svc] ?? 1.645; r.rv = C.revue;
      const exp = r.L + r.rv, lot = it.lot > 0 ? it.lot : 1;
      if (it.mode === 'manuel') {
        r.ss = it.ss || 0; r.rop = Math.max(it.mini || 0, r.ss); r.cible = Math.max(it.maxi || 0, r.rop); r.regle = true;
      } else if (r.d > 0) {
        r.ss = Math.ceil(net(r.z * Math.sqrt(exp * r.sd ** 2 + r.d ** 2 * r.eL ** 2)));
        // Une sortie fait souvent passer d’un coup sous le point de commande : on ajoute ce dépassement moyen, E[x²] ÷ 2E[x].
        r.dep = (r.sd ** 2 + r.d ** 2) / (2 * r.d);
        r.rop = Math.ceil(net(r.d * exp + r.ss + r.dep));
        r.qec = r.pmp > 0 && C.possession > 0 ? Math.max(1, Math.round(Math.sqrt(2 * r.d * 365 * C.coutCde / (r.pmp * C.possession / 100)))) : Math.ceil(r.d * 30);
        r.cible = r.rop + r.qec; r.regle = true;
      } else { r.ss = r.rop = r.cible = 0; r.regle = false; }
      r.reserve = Math.max(0, net((it.reserve || 0) - r.resa));
      r.pos = net(r.stock + r.encours - r.reserve);
      r.acmd = r.regle && r.cible > 0 && r.pos <= r.rop ? net(Math.max(1, Math.ceil(net((r.cible - r.pos) / lot))) * lot) : 0;
      // sans seuils, seul un manque certain est proposé : réservé supérieur au disponible
      r.manque = Math.max(0, net(r.reserve - Math.max(r.stock, 0) - r.encours));
      if (!r.regle && r.manque) r.acmd = net(Math.ceil(net(r.manque / lot)) * lot);
      r.couv = r.d > 0 ? Math.max(0, r.stock) / r.d : null;
      r.dormant = r.stock > 0 && r.derSortie === null && it.dachat && now - it.dachat > 730 * JOUR ? true : r.stock > 0 && r.debut !== null && auj - r.debut >= FEN && (r.derSortie === null || auj - r.derSortie >= FEN);
      r.etat = r.stock < 0 ? 'negatif' : r.stock === 0 ? 'rupture' : !r.regle ? (r.acmd ? 'commander' : r.dormant ? 'dormant' : 'regler') : r.stock <= r.ss ? 'critique' : r.acmd ? 'commander'
        : r.dormant ? 'dormant' : r.cible > 0 && r.stock > r.cible * 1.5 ? 'surstock' : 'ok';
      r.acompter = r.debut !== null && auj - (r.compte ?? r.debut) >= C['cpt' + r.abc];
    }
    return { R, O, conf: C, annules, base, exact: comptes ? justes / comptes : null, comptes };
  }
  // Ce qui mérite de prévenir quelqu’un : plus rien d’un article qui sert, ou commande à passer d’après la consommation.
  const alerte = r => r.stock <= 0 && (r.derSortie !== null || r.regle) ? 'rupture' : r.stock > 0 && (r.etat === 'critique' || r.acmd > 0) ? 'bientot' : null;
  // Lignes à recopier dans l’ERP. Une saisie déjà partie n’y revient jamais ; annulée après son départ, elle part en sens inverse.
  // faits : exports déjà créés { d: dernière saisie connue, du, au, t: genres }. jourDe donne le jour « 2026-12-30 » d’une date.
  const genreErp = m => m.t === 'I' ? 'I' : ['import', 'zero', 'initial'].includes(m.r) ? '' : m.r === 'retour' ? 'R' : m.t;
  const dansErp = (e, g, d, j) => e.t.includes(g) && d <= e.d && j >= e.du && j <= e.au;
  function erp(mvts, faits, { du, au, t }, jourDe) {
    const L = [], ann = new Map(); let deja = 0, avant = 0; for (const m of mvts) if (m.t === 'X') ann.set(m.a, m);
    for (const m of mvts) {
      if (m.t === 'X' || !m.q) continue; const g = genreErp(m); if (!g || !t.includes(g)) continue;
      const x = ann.get(m.id), j = jourDe(m.d), parti = faits.some(e => dansErp(e, g, m.d, j) && !(x && x.d <= e.d));
      if (!x) { if (parti) { if (j >= du && j <= au) deja++; } else if (j >= du && j <= au) L.push({ i: m.i, q: m.q, d: m.d }); else if (j < du) avant++; }
      else if (parti) { const k = jourDe(x.d); if (!faits.some(e => dansErp(e, g, x.d, k))) { if (k >= du && k <= au) L.push({ i: m.i, q: -m.q, d: x.d, retour: true }); else if (k < du) avant++; } }
    }
    return { L: L.sort((a, b) => a.d - b.d), deja, avant };
  }
  const api = { erp, calcule, alerte, applique, parDate, jour, net, Z, CONF, FEN, JOUR };
  root.Calc = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
