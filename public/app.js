{
const $ = s => document.querySelector(s), J = Calc.JOUR, FEN = Calc.FEN;
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nb = (x, n = 2) => (Number(x) || 0).toLocaleString('fr-FR', { maximumFractionDigits: n });
const eur = x => (Number(x) || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: Math.abs(x) >= 1000 ? 0 : 2 });
const num = s => { const t = String(s ?? '').replace(/[\s\u202f\u00a0€]/g, '').replace(',', '.'); return t === '' || !isFinite(t) ? null : Number(t); };
const uid8 = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('') + Date.now().toString(36);
const dt = t => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const dj = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const isoJ = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const finJ = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, 12).getTime(); };
const plur = (n, a, b) => nb(n) + ' ' + (Math.abs(n) < 2 ? a : b || a + 's');
const mem = { get: (s, k) => { try { return self[s].getItem(k); } catch { return null; } }, set: (s, k, v) => { try { v === null ? self[s].removeItem(k) : self[s].setItem(k, v); } catch {} } };
const pause = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Données ---------- */
const COLL = ['articles', 'fournisseurs', 'commandes', 'journal', 'connexions', 'utilisateurs', 'reglages'];
const REEL = Object.fromEntries(COLL.map(c => [c, {}])); let D = REEL, baseR = null, pret = {}, erreurBase = '', lent = false;
let base = null, demo = false, moi = null, connecte = false, lecture = false, dl = null, userCap = null, profils = {}, enLigne = new Set();
let K = null, mvts = [], sale = true;
const donnees = () => { if (sale) {
  mvts = []; for (const doc of Object.values(D.journal)) for (const [id, m] of Object.entries(doc.m || {})) if (m && isFinite(m.q) && m.i) mvts.push({ ...m, id });
  K = Calc.calcule({ items: D.articles, fours: D.fournisseurs, cdes: D.commandes, mvts, conf: D.reglages.general }); sale = false; } return K; };
const fusion = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? fusion(o[k] || {}, b[k]) : b[k]; return o; };

function baseMemoire() {
  const maj = () => { sale = true; dessine(); };
  return { async set(c, id, v) { D[c] = { ...D[c], [id]: v }; maj(); }, async merge(c, id, v) { D[c] = { ...D[c], [id]: fusion(D[c][id] || {}, v) }; maj(); }, async articles(o) { D.articles = fusion(D.articles, o); maj(); } };
}
function baseReelle(db) {
  // Une écriture à la fois ; nouvelle tentative seulement sur erreur passagère (les écritures sont rejouables sans doublon).
  let file = Promise.resolve();
  const un = f => { const p = file.then(async () => { for (let k = 0; ; k++) try { return await f(); } catch (e) {
    if (k > 4 || !['unavailable', 'resource_exhausted'].includes(e?.code)) throw e; await pause(800 * 2 ** k + Math.random() * 400); } }); file = p.catch(() => {}); return p; };
  const verrou = (n, f) => navigator.locks ? navigator.locks.request('stock-' + n, f).catch(e => { if (e?.name === 'SecurityError') return f(); throw e; }) : f();
  const T = setTimeout(() => { lent = true; dessine(); }, 10000);
  // Les articles sont rangés dans 40 documents, chacun une table id → article : chargement rapide, au-delà de 1 000 articles.
  const lots = {}, lotDe = id => { let h = 0; for (const x of id) h = (h * 31 + x.charCodeAt(0)) >>> 0; return 'lot' + h % 40; };
  for (const c of COLL) db.collection(c).limit(1000).onSnapshot(s => {
    const o = {}; for (const d of s.docs) if (c === 'articles') { lots[d.id] = 1; Object.assign(o, d.data().m); } else o[d.id] = d.data(); REEL[c] = o; if (!demo) sale = true;
    if (!s.metadata.fromCache) pret[c] = true;
    if (COLL.every(x => pret[x])) { clearTimeout(T); lent = false; }
    if (!demo) dessine();
  }, e => { clearTimeout(T); erreurBase = e.code || 'unavailable'; dessine(); });
  const fond = (c, id, v, connu) => verrou(c + id, () => un(async () => { const r = db.doc(c + '/' + id); const s = connu && pret[c] ? { exists: true } : await r.get(); return s.exists ? r.update(v) : r.set(v); }));
  return {
    set: (c, id, v) => un(() => db.doc(c + '/' + id).set(v)),
    merge: (c, id, v) => c === 'articles' ? fond(c, lotDe(id), { m: { [id]: v } }, lots[lotDe(id)]) : fond(c, id, v, REEL[c][id]),
    async articles(o, avance) { const g = {}; for (const id in o) (g[lotDe(id)] ||= {})[id] = o[id]; let n = 0; for (const l in g) { await fond('articles', l, { m: g[l] }, lots[l]); avance?.(n += Object.keys(g[l]).length); } }
  };
}
/* Journaux groupés : un document par appareil et par mois, une entrée par mouvement. */
const appareil = mem.get('localStorage', 'stock.appareil') || (() => { const x = uid8(); mem.set('localStorage', 'stock.appareil', x); return x; })();
async function consigne(coll, entrees, max = 500) {
  const pre = isoJ(Date.now()).slice(0, 7) + '_' + appareil + '_'; let n = 0;
  while (Object.keys(D[coll][pre + n]?.m || {}).length >= max) n++;
  const L = Object.entries(entrees); // au plus 400 entrées par écriture
  for (let k = 0; k < L.length; k += 400) await base.merge(coll, pre + (n + k / 400), { m: Object.fromEntries(L.slice(k, k + 400)) });
}
const ecrisMvts = l => { const o = {}; const ids = l.map(m => { const id = uid8(); o[id] = { d: Date.now(), u: moi.id, ...m }; return id; }); return consigne('journal', o).then(() => ids); };

/* ---------- Libellés ---------- */
const ETAT = { negatif: 'Stock négatif', rupture: 'Rupture', critique: 'Sous la sécurité', commander: 'À commander', surstock: 'Surstock', dormant: 'Dormant', regler: 'Seuils à régler', ok: 'Correct' };
const GRAV = Object.keys(ETAT);
const STC = { brouillon: 'Brouillon', envoyee: 'En attente', partielle: 'Reçue en partie', recue: 'Reçue', soldee: 'Close', annulee: 'Annulée' };
const MOTIF = { conso: 'Utilisation', resa: 'Sortie d’une quantité réservée', import: 'Aligné sur un fichier', zero: 'Stock négatif remis à 0', perte: 'Perte, casse', retourf: 'Retour au fournisseur', achat: 'Livraison', reception: 'Réception de commande', retour: 'Retour en stock', initial: 'Stock initial', compte: 'Inventaire' };
const MOTS = { S: ['conso', 'resa', 'perte', 'retourf'], E: ['achat', 'retour', 'initial'] };
const nomU = id => D.utilisateurs[id]?.nom || 'Utilisateur inconnu';
const nomF = id => D.fournisseurs[id]?.nom || 'Sans fournisseur';
const art = id => D.articles[id] || { nom: 'Article inconnu', unite: '' };
const qu = (q, id) => nb(q) + (art(id).unite ? ' ' + esc(art(id).unite) : '');
const ico = { accueil: '<path d="M12 3v10M12 18v.5M4 21h16"/>', articles: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>', mv: '<path d="M7 4v14M3 14l4 4 4-4M17 20V6M13 10l4-4 4 4"/>', journal: '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>', commandes: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7zM7 19h.01M17 19h.01"/>', plus: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ico[k]}</svg>`;
const actifs = () => Object.keys(D.articles).filter(i => !D.articles[i].archive);
const tri = (a, b) => (art(a).nom || '').localeCompare(art(b).nom || '', 'fr');
const peut = d => demo || !!(d === 'admin' ? self.SOCLE?.admin : self.SOCLE?.admin || self.SOCLE?.droits?.includes(d));
const wr = () => lecture ? ' disabled title="Votre accès est en lecture seule"' : '';

function jauge(r, id) {
  if (!r.regle) return '<span class="jv"></span>';
  const m = Math.max(r.cible, r.stock + r.encours, 1) * 1.04, p = x => Math.max(0, Math.min(100, x / m * 100)).toFixed(1) + '%';
  return `<span class="jg" role="img" aria-label="Stock ${qu(r.stock, id)}, sécurité ${nb(r.ss)}, point de commande ${nb(r.rop)}, niveau cible ${nb(r.cible)}, en commande ${nb(r.encours)}"><i class="z" style="width:${p(r.ss)}"></i><i class="o" style="width:${p(Math.max(0, r.stock) + r.encours)}"></i><i class="f" style="width:${p(r.stock)}"></i>${r.rop ? `<i class="t" style="left:${p(r.rop)}"></i>` : ''}</span>`;
}
const CLE = '<p class="cle"><span style="--c:var(--encre)">En stock</span><span style="--c:var(--clair)">Déjà commandé</span><span style="--c:var(--zone)">Zone de sécurité</span><span style="--c:var(--brique)">Point de commande</span></p>';
const plat = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const texteArt = i => { const a = art(i); return plat([a.nom, a.ref, a.refF, a.lieu, a.cat, a.fab, nomF(a.four)].join(' ')); };
const trouve = (i, q) => { const t = texteArt(i); return plat(q).split(/\s+/).every(w => t.includes(w)); };
// Un numéro lu sur la boîte, même sans « ART000 » : l’article exact passe en premier.
const exact = (i, q) => { const n = plat(art(i).ref || ''); return !!q && (n === plat(q) || (/^\d+$/.test(q) && n.replace(/^\D*0*/, '') === q.replace(/^0+/, ''))); };
const ligneArt = (id, fin) => { const r = K.R[id], a = art(id); return `<li><button class="li art" id="a-${esc(id)}" data-a="fiche" data-id="${esc(id)}"><span class="n">${esc(a.nom)}<small>${esc([a.lieu, a.ref].filter(Boolean).join(' · '))}</small></span>${jauge(r, id)}<span class="d"><span class="q">${qu(r.stock, id)}</span>${r.couv !== null && r.couv < 999 ? `<br><small>${plur(Math.floor(r.couv), 'jour')} devant soi</small>` : ''}</span>${fin || `<span class="et ${r.etat}">${ETAT[r.etat]}</span>`}</button></li>`; };

/* ---------- Panier : gardé sur l’appareil jusqu’à validation ---------- */
let panier = {}, clePanier = '';
const nP = () => Object.keys(panier).length;
const litPanier = () => { clePanier = 'stock.panier.' + moi.id; try { panier = demo ? {} : JSON.parse(mem.get('localStorage', clePanier)) || {}; } catch { panier = {}; } };
const gardePanier = () => { if (!demo) mem.set('localStorage', clePanier, nP() ? JSON.stringify(panier) : null); };
function mets(i, q, t) { const x = panier[i] || {}; if (q === 0) delete panier[i]; else panier[i] = { t: t || x.t || 'S', q, id: uid8(), n: x.n || Date.now() }; gardePanier(); }
const compteur = (i, x) => `<span class="cpt ${x.t}"><b>${x.t === 'S' ? 'Sortie' : 'Entrée'}</b><button type="button" id="m-${esc(i)}" data-a="moins" data-i="${esc(i)}" aria-label="Un de moins">−</button><input id="q-${esc(i)}" data-pq="${esc(i)}" inputmode="decimal" autocomplete="off" aria-label="Quantité, ${esc(art(i).nom)}" value="${nv(x.q)}"><button type="button" id="k-${esc(i)}" data-a="encore" data-i="${esc(i)}" aria-label="Un de plus">+</button></span>`;
const AL = { rupture: 'Rupture', bientot: 'Bientôt en rupture' };

// Écran principal : désignation, adresse, stock, puis Sortie ou Entrée en un geste.
const lignePrise = i => { const r = K.R[i], a = art(i), e = esc(i), al = Calc.alerte(r), x = panier[i]; return `<li class="li pr${x ? ' pris' : ''}"><button class="ouvre" id="a-${e}" data-a="fiche" data-id="${e}"><span class="n">${esc(a.nom)}</span>${a.ref && a.ref !== a.nom ? `<span class="num">N° ${esc(a.ref)}</span>` : ''}</button><span class="adr"><small>Adresse</small>${esc(a.lieu || 'Non indiquée')}</span><span class="sto"><small>En stock</small><span class="q">${qu(r.stock, i)}</span>${al ? `<span class="et ${al}">${AL[al]}</span>` : ''}</span><span class="es">${x ? compteur(i, x) : `<button id="s-${e}" class="so" data-a="prendre" data-t="S" data-i="${e}" aria-label="Sortie de ${esc(a.nom)}"${r.stock > 0 ? wr() : ' disabled title="Plus rien en stock"'}>Sortie</button>${peut('entree') ? `<button id="e-${e}" data-a="prendre" data-t="E" data-i="${e}" aria-label="Entrée de ${esc(a.nom)}"${wr()}>Entrée</button>` : ''}`}</span></li>`; };

/* ---------- Vues : coquille fixe (champs) + corps redessiné ---------- */
const filtre = { tri: 'nom', q: '', al: '', etat: '', four: '', jt: '', ju: '', jq: '', jn: 60 };
const vide = (t, p, b = '') => `<div class="vide"><h2>${t}</h2><p>${p}</p>${b ? `<div class="act">${b}</div>` : ''}</div>`;
const optF = v => `<option value="">Sans fournisseur</option>` + Object.keys(D.fournisseurs).sort((a, b) => nomF(a).localeCompare(nomF(b), 'fr')).map(f => `<option value="${esc(f)}"${f === v ? ' selected' : ''}>${esc(nomF(f))}</option>`).join('');
const VUES = {
  accueil: { nom: 'À traiter', o: 2, si: 'commande', corps() {
    const ids = actifs(); if (!ids.length) return `<h1>Votre stock est vide</h1><br>` + vide('Ajoutez vos premiers articles', 'Un par un, ou d’un coup depuis un fichier Excel. Les alertes et les commandes à passer apparaîtront ici.', `${peut('article') ? `<button class="p" data-a="article"${wr()}>Ajouter un article</button><button data-a="importer"${wr()}>Importer un fichier</button>` : ''}${demo ? '' : '<button class="l" data-a="demo">Voir un exemple rempli</button>'}`);
    const R = K.R, cmd = ids.filter(i => R[i].acmd > 0), par = {};
    for (const i of cmd) (par[art(i).four && D.fournisseurs[art(i).four] ? art(i).four : ''] ||= []).push(i);
    const rup = ids.filter(i => R[i].stock === 0).length, neg = ids.filter(i => R[i].stock < 0), ret = Object.values(K.O).filter(o => o.retard), cpt = ids.filter(i => R[i].acompter);
    const att = ids.filter(i => !R[i].acmd && R[i].encours > 0 && R[i].stock <= R[i].ss), reg = ids.filter(i => !R[i].regle), imm = ids.filter(i => R[i].dormant || R[i].etat === 'surstock');
    const g = i => GRAV.indexOf(R[i].etat);
    const bloc = (t, l, p) => l.length ? `<section><h2>${t}</h2><div class="pan">${p ? `<p class="s">${p}</p>` : ''}<ul>${l.sort((a, b) => g(a) - g(b) || R[b].valeur - R[a].valeur || tri(a, b)).slice(0, 10).map(i => ligneArt(i)).join('')}</ul>${l.length > 10 ? `<p class="s">Et ${nb(l.length - 10)} autres, à retrouver dans Articles avec les filtres.</p>` : ''}</div></section>` : '';
    return `<div class="tete"><div><h1>${cmd.length ? plur(cmd.length, 'article') + ' à commander' : 'Rien à commander aujourd’hui'}</h1></div></div>
<dl class="kpi"><div><dt>Bientôt en rupture</dt><dd>${nb(ids.filter(i => Calc.alerte(R[i]) === 'bientot').length)}</dd></div><div><dt>Articles à zéro</dt><dd>${nb(rup)}</dd></div><div><dt>Livraisons en retard</dt><dd>${nb(ret.length)}</dd></div><div><dt>Exactitude des inventaires</dt><dd>${K.exact === null ? 'À mesurer' : nb(K.exact * 100, 0) + ' %'}</dd></div></dl>
${cmd.length ? `<section>${Object.keys(par).sort((a, b) => Math.min(...par[a].map(g)) - Math.min(...par[b].map(g))).map(f => {
  const br = Object.keys(D.commandes).find(c => D.commandes[c].statut === 'brouillon' && (D.commandes[c].four || '') === f);
  const mt = par[f].reduce((a, i) => a + R[i].acmd * (R[i].pmp || 0), 0);
  return `<div class="pan"><header><h2>${esc(nomF(f))}</h2><button class="p" id="p-${esc(f)}" data-a="preparer" data-f="${esc(f)}"${wr()}>${br ? 'Compléter le brouillon' : 'Préparer la commande'}${mt ? ', ' + eur(mt) : ''}</button></header><ul>${par[f].sort((a, b) => g(a) - g(b) || tri(a, b)).slice(0, 40).map(i => ligneArt(i, `<span><span class="et ${R[i].etat}">${ETAT[R[i].etat]}</span><br><small>Commander ${qu(R[i].acmd, i)}${R[i].manque ? ', réservé ' + nb(R[i].reserve) : ''}${R[i].stock < 0 ? '. Compter d’abord.' : ''}</small></span>`)).join('')}</ul></div>`; }).join('')}${cmd.some(i => R[i].regle) ? CLE : ''}</section>` : ''}
${bloc('Stock négatif', neg, 'Impossible physiquement : une entrée n’a pas été saisie. Ouvrez l’article, puis « Compter ».')}
${ret.length ? `<section><h2>Livraisons en retard</h2><div class="pan"><ul>${ret.map(o => ligneCde(o.id)).join('')}</ul></div></section>` : ''}
${bloc('Stock trop bas, commande déjà passée', att, 'À surveiller : relancez le fournisseur si la livraison tarde.')}
${bloc('À compter', cpt, 'Dernier comptage trop ancien pour leur classe. Ouvrez l’article, puis « Compter ».')}
${reg.length ? `<section><h2>Seuils à régler</h2><div class="pan"><header style="border:0;padding:0"><p style="flex:1 1 300px">${plur(reg.length, 'article')} sans consommation connue. Le calcul démarre tout seul après 7 jours de suivi, dès les premières sorties. Pour aller plus vite, vous pouvez estimer les consommations.</p><button data-a="seuils"${wr()}>Estimer les consommations</button></header></div></section>` : ''}
${bloc('Argent immobilisé : ' + eur(imm.reduce((a, i) => a + R[i].valeur, 0)), imm, 'Aucune sortie depuis 90 jours, aucun achat depuis 2 ans, ou bien plus que le niveau cible.')}`; } },

  articles: { nom: 'Articles', o: 1, coque: () => `<div class="tete"><div><h1>Articles</h1></div>${peut('article') ? `<div class="act adm"><button data-a="importer"${wr()}>Importer un fichier</button><button data-a="exporter">Exporter</button><button data-a="article"${wr()}>Ajouter un article</button></div>` : ''}</div>
<input id="fq" type="search" data-f="q" aria-label="Chercher un article" placeholder="Nom, numéro ou adresse" value="${esc(filtre.q)}"><div id="puces" class="puces" role="group" aria-label="Filtrer"></div><div class="outils adm"${peut('commande') || peut('article') ? '' : ' hidden'}><select id="fe" data-f="etat" aria-label="Filtrer par état"><option value="">Tous les états</option>${GRAV.map(e => `<option value="${e}"${filtre.etat === e ? ' selected' : ''}>${ETAT[e]}</option>`).join('')}<option value="archive"${filtre.etat === 'archive' ? ' selected' : ''}>Archivés</option></select><select id="ff" data-f="four" aria-label="Filtrer par fournisseur"><option value="">Tous les fournisseurs</option>${optF(filtre.four).replace(/^.*?<\/option>/, '')}</select><select id="fo" data-f="tri" aria-label="Trier"><option value="nom">Par désignation</option><option value="lieu"${filtre.tri === 'lieu' ? ' selected' : ''}>Par adresse</option><option value="valeur"${filtre.tri === 'valeur' ? ' selected' : ''}>Par valeur</option></select></div><div id="corps"></div>`,
    corps() {
      const nal = { rupture: 0, bientot: 0 }; for (const i of actifs()) { const x = Calc.alerte(K.R[i]); if (x) nal[x]++; } const pu = [['', 'Tous'], ['bientot', 'Bientôt en rupture ' + nb(nal.bientot)], ['rupture', 'Rupture ' + nb(nal.rupture)]].map(([k, t]) => `<button type="button" data-a="puce" data-k="${k}" aria-pressed="${filtre.al === k}">${t}</button>`).join(''), zp = $('#puces'); if (zp && zp.dataset.h !== pu) { const f = zp.contains(document.activeElement) && document.activeElement.dataset.k; zp.innerHTML = zp.dataset.h = pu; if (f !== false) zp.querySelector(`[data-k="${f}"]`)?.focus(); }
      const q = filtre.q.trim().toLowerCase(), e = filtre.etat, src = e === 'archive' ? Object.keys(D.articles).filter(i => D.articles[i].archive) : actifs();
      if (!Object.keys(D.articles).length) return vide('Aucun article', 'Un article, c’est ce que vous stockez : une référence, une unité, un fournisseur.');
      const l = src.filter(i => (!q || trouve(i, q)) && (!filtre.four || art(i).four === filtre.four) && (!filtre.al || Calc.alerte(K.R[i]) === filtre.al) && (!e || e === 'archive' || K.R[i].etat === e || (e === 'commander' && K.R[i].acmd > 0) || (e === 'dormant' && K.R[i].dormant))).sort((a, b) => (q ? exact(b, q) - exact(a, q) : 0) || (filtre.tri === 'valeur' ? K.R[b].valeur - K.R[a].valeur : filtre.tri === 'lieu' ? (art(a).lieu || '~').localeCompare(art(b).lieu || '~', 'fr', { numeric: true }) || tri(a, b) : tri(a, b)));
      return l.length ? `<div class="pan"><p class="s">${plur(l.length, 'article')}</p><ul>${l.slice(0, 200).map(lignePrise).join('')}</ul>${l.length > 200 ? '<p class="s">200 premiers affichés : précisez la recherche.</p>' : ''}</div>` : filtre.al && !q ? vide(filtre.al === 'rupture' ? 'Aucune rupture' : 'Rien à signaler', 'L’alerte se calcule toute seule d’après les sorties, le délai du fournisseur et le conditionnement. Il faut au moins 7 jours de suivi.') : vide('Aucun article ne correspond', 'Modifiez la recherche ou le filtre.'); } },

  commandes: { nom: 'Commandes', o: 4, si: 'commande', coque: () => `<div class="tete"><div><h1>Commandes</h1></div><div class="act"><button data-a="fournisseurs">Fournisseurs</button><button class="p" data-a="nouvcde"${wr()}>Créer une commande</button></div></div><div id="corps"></div>`,
    corps() {
      const l = Object.keys(K.O).sort((a, b) => (D.commandes[b].d || 0) - (D.commandes[a].d || 0)); if (!l.length) return vide('Aucune commande', 'Depuis « À traiter », préparez une commande en un geste : les quantités sont déjà calculées.');
      const gr = [['À envoyer', o => o.st === 'brouillon'], ['En attente de livraison', o => o.ouverte], ['Terminées', o => !o.ouverte && o.st !== 'brouillon']];
      return gr.map(([t, f]) => { const x = l.filter(i => f(K.O[i])); return x.length ? `<section><h2>${t}</h2><div class="pan"><ul>${x.slice(0, 100).map(ligneCde).join('')}</ul></div></section>` : ''; }).join(''); } },

  journal: { nom: 'Journal', o: 5, coque: () => `<div class="tete"><div><h1>Journal des mouvements</h1></div>${peut('commande') ? '<div class="act"><button data-a="exporterj">Exporter</button></div>' : ''}</div>
<div class="outils"><input id="jq" type="search" data-f="jq" aria-label="Chercher dans le journal" placeholder="Nom ou numéro d’article" value="${esc(filtre.jq)}"><select id="jt" data-f="jt" aria-label="Type"><option value="">Tous les types</option><option value="E">Entrées</option><option value="S">Sorties</option><option value="I">Inventaires</option></select><select id="ju" data-f="ju" aria-label="Personne"><option value="">Tout le monde</option>${Object.keys(D.utilisateurs).map(u => `<option value="${esc(u)}">${esc(nomU(u))}</option>`).join('')}</select></div><div id="corps"></div>`,
    corps() {
      const q = filtre.jq.trim().toLowerCase(), l = mvts.filter(m => m.t !== 'X' && (!filtre.jt || m.t === filtre.jt) && (!filtre.ju || m.u === filtre.ju) && (!q || [art(m.i).nom, art(m.i).ref, m.c].join(' ').toLowerCase().includes(q))).sort((a, b) => b.d - a.d);
      if (!l.length) return vide('Aucun mouvement', mvts.length ? 'Modifiez la recherche ou les filtres.' : 'Chaque entrée, sortie ou inventaire s’inscrira ici, avec la personne et l’heure.');
      return `<div class="pan"><ul>${l.slice(0, filtre.jn).map(m => ligneMvt(m, true)).join('')}</ul>${l.length > filtre.jn ? '<button data-a="plusj">Voir plus</button>' : ''}</div>`; } },

  equipe: { nom: 'Équipe', o: 6, si: 'admin', corps() {
      const u = Object.keys(D.utilisateurs).filter(x => !D.utilisateurs[x].systeme), cx = []; for (const d of Object.values(D.connexions)) for (const c of Object.values(d.m || {})) if (c?.u) cx.push(c); cx.sort((a, b) => b.d - a.d);
      const der = {}, nbm = {}; for (const c of cx) der[c.u] ||= c.d; for (const m of mvts) if (m.t !== 'X' && Date.now() - m.d < 30 * J) nbm[m.u] = (nbm[m.u] || 0) + 1;
      return `<div class="tete"><div><h1>Équipe</h1><p>${enLigne.size ? plur(enLigne.size, 'personne connectée', 'personnes connectées') + ' en ce moment' : ''}</p></div></div>
<section><div class="pan"><ul>${u.sort((a, b) => (der[b] || 0) - (der[a] || 0)).map(i => { const pf = profils[i]?.name, x = D.utilisateurs[i]; return `<li><div class="li us"><span class="n">${esc(nomU(i))}${i === moi.id ? ' (vous)' : ''}<small>${x.systeme ? 'Import automatique, pas une personne' : x.declare ? 'Identité déclarée, compte non vérifié' : x.inactif ? 'Accès coupé' : pf ? esc(pf) : ''}</small></span><span class="s">Dernière connexion<br>${der[i] ? dt(der[i]) : 'inconnue'}</span><span class="s">${plur(nbm[i] || 0, 'mouvement')} sur 30 jours</span><span>${enLigne.has(i) ? '<i class="en"></i>En ligne' : '<small>Hors ligne</small>'}</span></div></li>`; }).join('')}</ul></div></section>
<section><h2>Dernières connexions</h2><div class="pan"><ul>${cx.slice(0, 50).map(c => `<li><div class="li" style="grid-template-columns:minmax(0,1fr) auto"><span class="n">${esc(nomU(c.u))}</span><span class="s">${dt(c.d)}</span></div></li>`).join('') || '<li class="s">Aucune connexion enregistrée.</li>'}</ul></div></section>
<section><h2>Donner ou retirer un accès</h2><div class="pan"><p>Un administrateur crée les comptes et coupe les accès avec le bouton « Comptes », en haut de la page. Chaque personne a son identifiant et son mot de passe.</p></div></section>`; } },

  etude: { nom: 'Étude', o: 7, si: 'admin', corps: () => { const E = ETUDE; return `<div class="etude"><div><h1>Trois livres, sept règles, une application</h1><p>Ce que disent trois ouvrages de référence sur la gestion de stock, et ce que l’application en fait.</p></div>
<div class="livres">${E.livres.map(l => `<article class="livre"><h2>${esc(l.t)}</h2><p class="s">${esc(l.a)}</p><p>${esc(l.r)}</p><ul>${l.p.map(p => `<li>${esc(p)}</li>`).join('')}</ul><p><a href="${l.u}">Présentation du livre</a></p></article>`).join('')}</div>
<section><h2>Les règles appliquées ici</h2><div class="pan">${E.regles.map(([a, b]) => `<div class="regle"><h3>${esc(a)}</h3><p>${esc(b)}</p></div>`).join('')}</div></section>
<section><h2>Les calculs</h2><div class="pan">${E.formules.map(([a, b, c]) => `<div class="regle"><h3>${esc(a)}</h3><div><p class="form">${esc(b)}</p><p class="s">${esc(c)}</p></div></div>`).join('')}</div></section>
<section><h2>Limites à connaître</h2><div class="pan"><ul>${E.limites.map(x => `<li style="padding:8px 0">${esc(x)}</li>`).join('')}</ul></div></section></div>`; } },

  reglages: { nom: 'Réglages', o: 8, si: 'admin', coque: () => { const C = K.conf, sv = k => `<select id="r-${k}" name="${k}">${Object.keys(Calc.Z).map(Number).sort((a, b) => a - b).map(z => `<option${C[k] === z ? ' selected' : ''} value="${z}">${nb(z)} %</option>`).join('')}</select>`, n = k => `<input id="r-${k}" name="${k}" inputmode="decimal" value="${nb(C[k])}" required>`;
      return `<div class="tete"><div><h1>Réglages</h1><p>Valables pour toute l’équipe. Un article peut avoir ses propres valeurs dans sa fiche.</p></div></div><form class="pan" data-s="reglages" style="display:grid;gap:24px">
<fieldset><legend>Taux de service visé</legend><p class="s">Plus il est haut, moins il y a de ruptures, et plus le stock de sécurité coûte.</p><div class="ch"><label>Classe A${sv('svcA')}</label><label>Classe B${sv('svcB')}</label><label>Classe C${sv('svcC')}</label></div></fieldset>
<fieldset><legend>Délais par défaut, en jours</legend><div class="ch"><label>Délai fournisseur${n('delai')}</label><label>Écart habituel du délai${n('ecart')}</label><label>Entre deux commandes<small>0 si vous commandez dès l’alerte</small>${n('revue')}</label></div></fieldset>
<fieldset><legend>Alertes par e-mail</legend><p class="s">Un message groupé part quand un article passe bientôt en rupture, ou en rupture.</p><div class="act"><button type="button" data-a="alertes">Régler les e-mails d’alerte</button></div></fieldset>
<fieldset><legend>Coûts</legend><div class="ch"><label>Passer une commande, en €${n('coutCde')}</label><label>Garder en stock, en % par an${n('possession')}</label></div></fieldset>
<fieldset><legend>Compter chaque article tous les… jours</legend><div class="ch"><label>Classe A${n('cptA')}</label><label>Classe B${n('cptB')}</label><label>Classe C${n('cptC')}</label></div></fieldset>
<p class="err" role="alert"></p><div class="act"><button class="p"${wr()}>Enregistrer les réglages</button></div></form>`; }, corps: null }
};
function ligneMvt(m, avecArt) {
  const an = K.annules.has(m.id), qui = mvts.find(x => x.t === 'X' && x.a === m.id);
  return `<li><div class="li jr"><span class="s">${dt(m.d)}</span><span class="n">${avecArt ? esc(art(m.i).nom) : esc(MOTIF[m.r] || '')}<small>${esc([avecArt && MOTIF[m.r], m.o && D.commandes[m.o]?.num, m.t === 'I' && 'compté ' + nb(m.n), m.c].filter(Boolean).join(' · '))}</small></span><span class="q d"${an ? ' style="text-decoration:line-through"' : ''}>${m.q > 0 ? '+' : ''}${qu(m.q, m.i)}</span><span class="s">${esc(nomU(m.u))}</span>${an ? `<small>Annulé${qui ? ' par ' + esc(nomU(qui.u)) : ''}</small>` : m.u !== moi.id && !peut('inventaire') ? '' : `<button class="l" id="x-${esc(m.id)}" data-a="annuler" data-id="${esc(m.id)}"${wr()}>Annuler</button>`}</div></li>`;
}
function ligneCde(id) { const c = D.commandes[id], o = K.O[id]; return `<li><button class="li cd" id="c-${esc(id)}" data-a="commande" data-id="${esc(id)}"><span class="n">${esc(nomF(c.four))}<small>${esc(c.num)} · ${esc(nomU(c.u))}</small></span><span class="d q">${eur(o.total)}</span><span class="s">${plur(o.lignes.length, 'ligne')}${o.ouverte && c.prevue ? '<br>prévue le ' + dj(c.prevue) : ''}</span><span class="et ${o.retard ? 'retard' : o.st}">${o.retard ? 'En retard' : STC[o.st]}</span></button></li>`; }

/* ---------- Affichage ---------- */
let vueMontee = '', dernier = '';
const permis = k => !VUES[k].si || peut(VUES[k].si);
const vue = () => { const h = location.hash.slice(1); return VUES[h] && permis(h) ? h : actifs().length || !permis('accueil') ? 'articles' : 'accueil'; };
function dessine() {
  dessineBandeau();
  if (!connecte) return;
  if (!demo && !COLL.every(c => pret[c])) { if (!vueMontee) $('#vue').innerHTML = erreurBase ? vide('Les données ne répondent pas', 'Fermez puis rouvrez la page. Rien n’est perdu.') : '<p class="vide">Chargement du stock…</p>'; return; }
  donnees(); const v = vue(), V = VUES[v]; dessineNav(v); dessineBarre();
  if (vueMontee !== v) { $('#vue').innerHTML = V.coque ? V.coque() : '<div id="corps"></div>'; if (v === 'journal') { $('#jt').value = filtre.jt; $('#ju').value = filtre.ju; } vueMontee = v; dernier = ''; scrollTo(0, 0); }
  if (V.corps) { const h = V.corps(), c = $('#corps'); if (h !== dernier) { const f = document.activeElement?.id, dans = c.contains(document.activeElement); c.innerHTML = dernier = h; if (dans && f) document.getElementById(f)?.focus({ preventScroll: true }); } }
  if (v === 'equipe') chargeProfils();
}
function dessineNav(v) {
  const n = actifs().filter(i => K.R[i].acmd > 0).length, L = Object.entries(VUES).filter(([k]) => permis(k)).sort((a, b) => a[1].o - b[1].o), long = L.length > 4;
  const h = L.map(([k, x]) => `<a href="#${k}" class="${long && x.o > 4 ? 'sec' : ''}"${k === v ? ' aria-current="page"' : ''}>${ico[k] ? svg(k) : ''}${x.nom}${k === 'accueil' && n ? ` <b>${n}</b>` : ''}</a>`).join('') + (long ? `<a href="#" class="plus" data-a="menu"${VUES[v].o > 4 ? ' aria-current="page"' : ''}>${svg('plus')}Plus</a>` : '');
  const N = $('#nav'); N.hidden = false; if (N.dataset.h !== h) { N.innerHTML = h; N.dataset.h = h; }
}
function dessineBarre() { const b = $('#barre'), n = nP(); b.hidden = !n; document.body.classList.toggle('avecbarre', !!n); const t = `Voir mon panier : ${plur(n, 'article')}`; if (b.firstElementChild.textContent !== t) b.firstElementChild.textContent = t; }
function dessineBandeau() {
  const b = $('#bandeau'); let h = '';
  if (demo) h = '<span>Exemple avec des données inventées : rien n’est enregistré.</span><button data-a="quitterdemo">Quitter l’exemple</button>';
  else if (erreurBase && connecte) h = '<span>La connexion aux données est coupée. Rouvrez la page avant de saisir.</span>';
  else if (lent && connecte) h = '<span>Le réseau est lent : les quantités affichées peuvent être anciennes.</span>';
  else if (lecture && connecte) h = '<span>Lecture seule : demandez un accès en modification au propriétaire pour enregistrer des mouvements.</span>';
  if (b.dataset.h !== h) { b.innerHTML = h; b.dataset.h = h; } b.hidden = !h;
  $('#moi').textContent = connecte ? moi.nom : '';
}
let lesPf = 0; async function chargeProfils() { if (!userCap || demo || Date.now() - lesPf < 5000) return; lesPf = Date.now(); const p = await userCap.profiles(Object.keys(D.utilisateurs)); profils = p; dessine(); }
let tt; function toast(m, act) { const t = $('#toast'); t.textContent = ''; const s = document.createElement('span'); s.textContent = m; t.append(s); if (act) { const b = document.createElement('button'); b.textContent = act[0]; b.onclick = () => { t.hidePopover(); act[1](); }; t.append(b); } if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); clearTimeout(tt); tt = setTimeout(() => t.matches(':popover-open') && t.hidePopover(), 7000); }
const echec = e => e?.serveur ? e.message : e?.code === 'quota_exceeded' ? 'La base est pleine : rien n’a été enregistré. Exportez puis archivez des données.' : e?.code === 'invalid_argument' ? 'Enregistrement refusé. Votre accès est peut-être en lecture seule : demandez un accès en modification.' : 'Pas enregistré : la connexion a échoué. Votre saisie est toujours là, réessayez.';

/* ---------- Fenêtres ---------- */
let F = null;
const dlg = $('#dlg');
const tet = t => `<div class="dh"><h2 id="dlgt">${t}</h2><button type="button" class="l" data-a="fermer">Fermer</button></div>`;
const ch = (n, l, v = '', a = '', aide = '') => `<label for="f-${n}">${l}${aide ? `<small>${aide}</small>` : ''}<input id="f-${n}" name="${n}" value="${esc(v)}" ${a} autocomplete="off"></label>`;
const nv = x => typeof x === 'number' ? String(x).replace('.', ',') : '';
const DEC = 'inputmode="decimal"';
const FEN_ = {
  menu: () => `<div>${tet('Plus')}<div class="choix">${Object.entries(VUES).filter(([k, x]) => x.o > 4 && permis(k)).map(([k, x]) => `<button data-a="aller" data-v="${k}">${x.nom}</button>`).join('')}${peut('article') ? `<button data-a="article"${wr()}>Ajouter un article</button><button data-a="importer"${wr()}>Importer un fichier</button>` : ''}<button data-a="exporter">Exporter le stock</button></div></div>`,
  panier: () => { const L = Object.keys(panier).filter(i => K.R[i]).sort((a, b) => (art(a).lieu || '~').localeCompare(art(b).lieu || '~', 'fr', { numeric: true })), S = L.filter(i => panier[i].t === 'S'), E = L.filter(i => panier[i].t === 'E'), bloc = (t, l) => l.length ? `<div>${S.length && E.length ? `<h3>${t}</h3>` : ''}${l.map(i => `<div class="lp"><span><strong>${esc(art(i).nom)}</strong><span class="s">Adresse ${esc(art(i).lieu || 'non indiquée')} · ${qu(K.R[i].stock, i)} en stock</span></span>${compteur(i, panier[i])}<button type="button" class="l" data-a="oter" data-i="${esc(i)}" aria-label="Retirer ${esc(art(i).nom)}">Retirer</button></div>`).join('')}</div>` : '';
    return L.length ? `<form data-s="panier" novalidate>${tet('Mon panier')}${bloc('Je sors', S)}${bloc('J’entre', E)}<p class="err" role="alert"></p><div class="pied"><button class="p"${wr()}>${!E.length ? 'Valider la sortie' : !S.length ? 'Valider l’entrée' : 'Valider les sorties et les entrées'}</button></div></form>` : `<div>${tet('Mon panier')}<p>Votre panier est vide. Appuyez sur « Sortie » à côté d’un article pour l’ajouter.</p></div>`; },
  mouvement: a => `<form data-s="mouvement" novalidate>${tet('Enregistrer un mouvement')}
<div class="seg" role="radiogroup" aria-label="Type">${[peut('entree') && ['S', 'Sortie'], peut('entree') && ['E', 'Entrée'], peut('inventaire') && ['I', 'Inventaire']].filter(Boolean).map(([k, t]) => `<label><input type="radio" name="t" id="f-t${k}" value="${k}"${(a.t || (peut('entree') ? 'S' : 'I')) === k ? ' checked' : ''}>${t}</label>`).join('')}</div>
<input type="hidden" name="i" id="f-i" value="${esc(a.i || '')}"><div>${ch('rech', 'Article', a.i ? art(a.i).nom : '', 'type="search" placeholder="Nom, numéro ou adresse"')}<div class="choix" id="choix" hidden></div></div>
<label for="f-q"><span id="lq">Quantité sortie</span><input id="f-q" name="q" ${DEC} autocomplete="off"></label>
<label for="f-r" id="br">Motif<select id="f-r" name="r"></select></label>
<div id="bp">${ch('p', 'Prix d’achat unitaire, en €', '', DEC, 'Facultatif. Met à jour le coût moyen.')}</div>
${ch('c', 'Commentaire', '', 'maxlength="200"', 'Facultatif.')}
<p class="note" id="apercu" aria-live="polite"></p><p class="err" role="alert"></p>
<div class="pied"><button class="p" name="fin" value="1">Enregistrer</button><button name="fin" value="0">Enregistrer puis saisir un autre</button></div></form>`,
  article: a => { const x = a.id ? art(a.id) : {}, au = x.mode !== 'manuel'; return `<form data-s="article" novalidate>${tet(a.id ? 'Modifier l’article' : 'Ajouter un article')}
<div class="gr">${ch('nom', 'Désignation', x.nom, 'required maxlength="120"').replace('<label', '<label class="w"')}${ch('ref', 'Référence', x.ref, 'maxlength="60"')}${ch('refF', 'Référence fournisseur', x.refF, 'maxlength="60"')}${ch('unite', 'Unité', x.unite || 'pièces', 'maxlength="20"')}${ch('lieu', 'Adresse', x.lieu, 'maxlength="60"')}<label for="f-four">Fournisseur<select id="f-four" name="four">${optF(x.four)}<option value="+">Nouveau fournisseur…</option></select></label>
<div id="bnf" class="w" hidden>${ch('nfour', 'Nom du nouveau fournisseur', '', 'maxlength="80"')}</div>
${ch('prix', 'Prix d’achat unitaire, en €', nv(x.prix), DEC)}${ch('lot', 'Conditionnement', nv(x.lot), DEC, 'Vendu par combien ? Laisser vide pour 1.')}${ch('reserve', 'Réservé pour des chantiers', a.id && K.R[a.id].reserve ? nv(K.R[a.id].reserve) : '', DEC, 'Quantité promise, pas encore sortie.')}${a.id ? '' : ch('stock', 'Quantité en stock aujourd’hui', '', DEC)}</div>
<fieldset><legend>Seuils d’alerte</legend><div class="seg"><label><input type="radio" name="mode" id="f-ma" value="auto"${au ? ' checked' : ''}>Calculés</label><label><input type="radio" name="mode" id="f-mm" value="manuel"${au ? '' : ' checked'}>Fixés à la main</label></div>
<div class="gr" id="bauto">${ch('consoMois', 'Consommation estimée par mois', nv(x.consoMois), DEC, 'Sert jusqu’à 28 jours d’historique.')}<label for="f-svc">Taux de service<small>Par défaut, selon la classe</small><select id="f-svc" name="svc"><option value="">Selon la classe</option>${Object.keys(Calc.Z).map(Number).sort((p, q) => p - q).map(z => `<option value="${z}"${x.svc === z ? ' selected' : ''}>${nb(z)} %</option>`).join('')}</select></label>${ch('delai', 'Délai propre à l’article, en jours', nv(x.delai), DEC, 'Vide : délai du fournisseur.')}${ch('ecart', 'Écart habituel du délai, en jours', nv(x.ecart), DEC, 'Vide : celui du fournisseur.')}</div>
<div class="gr" id="bman">${ch('ss', 'Stock de sécurité', nv(x.ss), DEC)}${ch('mini', 'Commander à partir de', nv(x.mini), DEC)}${ch('maxi', 'Recompléter jusqu’à', nv(x.maxi), DEC)}</div></fieldset>
<p class="err" role="alert"></p><div class="pied"><button class="p">${a.id ? 'Enregistrer les modifications' : 'Ajouter l’article'}</button>${a.id ? `<button type="button" data-a="archiver" data-id="${esc(a.id)}">${x.archive ? 'Réactiver' : 'Archiver'}</button>` : ''}</div></form>`; },
  fiche: a => { const i = a.id, x = art(i), r = K.R[i]; if (!r) return `<div>${tet('Article introuvable')}</div>`; const l = mvts.filter(m => m.i === i && m.t !== 'X').sort((p, q) => q.d - p.d);
    const gere = peut('commande') || peut('article'), al = Calc.alerte(r), der = `<div><h3>Derniers mouvements</h3><ul>${l.slice(0, 15).map(m => ligneMvt(m)).join('') || '<li class="s">Aucun mouvement pour l’instant.</li>'}</ul></div>`;
    const pied = `<div class="pied"><button class="p" data-a="prendre" data-i="${esc(i)}" data-t="S"${r.stock > 0 ? wr() : ' disabled'}>Sortie</button>${peut('entree') ? `<button data-a="prendre" data-i="${esc(i)}" data-t="E"${wr()}>Entrée</button>` : ''}${peut('inventaire') ? `<button data-a="mouvement" data-i="${esc(i)}" data-t="I"${wr()}>Compter</button>` : ''}${peut('article') ? `<button data-a="article" data-id="${esc(i)}"${wr()}>Modifier</button>` : ''}${peut('entree') ? `<button class="l" data-a="mouvement" data-i="${esc(i)}" data-t="S"${wr()}>Perte ou retour</button>` : ''}</div>`;
    if (!gere) return `<div>${tet(esc(x.nom))}${x.ref ? `<p class="s">N° ${esc(x.ref)}</p>` : ''}<dl class="ch"><div><dt>Adresse</dt><dd>${esc(x.lieu || 'Non indiquée')}</dd></div><div><dt>En stock</dt><dd>${qu(r.stock, i)}</dd></div></dl>${al ? `<div><span class="et ${al}">${AL[al]}</span></div>` : ''}${der}${pied}</div>`;
    const cd = Object.values(K.O).filter(o => o.ouverte && o.lignes.some(z => z.i === i && z.reste));
    return `<div>${tet(esc(x.nom))}<p class="s">${esc([x.lieu && 'Adresse ' + x.lieu, x.ref, x.refF && 'réf. fournisseur ' + x.refF, nomF(x.four), x.fab, x.cat, 'classe ' + r.abc].filter(Boolean).join(' · '))}</p>
<div><span class="et ${r.etat}">${ETAT[r.etat]}</span> <strong class="q">${qu(r.stock, i)} en stock</strong></div>${r.regle ? `<div>${jauge(r, i)}${CLE}</div>` : ''}
<dl class="ch"><div><dt>Sécurité</dt><dd>${nb(r.ss)}</dd></div><div><dt>Point de commande</dt><dd>${nb(r.rop)}</dd></div><div><dt>Niveau cible</dt><dd>${nb(r.cible)}</dd></div><div><dt>Déjà commandé</dt><dd>${nb(r.encours)}</dd></div><div><dt>Réservé</dt><dd>${nb(r.reserve)}</dd></div><div><dt>Coût moyen</dt><dd>${eur(r.pmp)}</dd></div><div><dt>Valeur</dt><dd>${eur(r.valeur)}</dd></div></dl>
${x.dachat || x.hors ? `<p class="s">${[x.dachat && 'Dernier achat Navision : ' + dj(x.dachat), x.hors && 'Hors magasin selon Navision : ' + nb(x.hors), x.pcat && 'Prix catalogue : ' + eur(x.pcat)].filter(Boolean).join(' · ')}</p>` : ''}${r.d > 0 ? `<p>Besoin : <strong>${nb(r.d * 7, 1)} par semaine</strong>, ${nb(r.d * 30, 1)} par mois. Délai de livraison : ${nb(r.L)} jours. Conditionnement : ${x.lot > 0 ? 'par ' + nb(x.lot) : 'à l’unité'}.</p>` : ''}<p class="note">${x.mode === 'manuel' ? 'Seuils fixés à la main.' : r.regle ? `Demande : ${nb(r.d)} par jour (${r.source === 'historique' ? 'sorties des ' + r.jours + ' derniers jours' : 'votre estimation'}), écart-type ${nb(r.sd)}. Délai : ${nb(r.L)} jours, plus ou moins ${nb(r.eL)}${r.rv ? ', et ' + nb(r.rv) + ' jours entre deux commandes' : ''}. Service visé : ${nb(r.svc)} %, soit z = ${nb(r.z, 3)}.<br>Sécurité = ${nb(r.z, 3)} × √(${nb(r.L + r.rv)} × ${nb(r.sd)}² + ${nb(r.d)}² × ${nb(r.eL)}²) = ${nb(r.ss)}, arrondi au-dessus.` : 'Pas encore de seuils : ils se calculent tout seuls après 7 jours de suivi, dès les premières sorties.'}${r.acmd ? `<br><strong>À commander : ${qu(r.acmd, i)}.</strong>` : ''}</p>
${cd.map(o => `<button data-a="commande" data-id="${esc(o.id)}">Voir la commande ${esc(D.commandes[o.id].num)}</button>`).join('')}
${der}${pied}</div>`; },
  fournisseurs: () => `<div>${tet('Fournisseurs')}<ul>${Object.keys(D.fournisseurs).sort((a, b) => nomF(a).localeCompare(nomF(b), 'fr')).map(f => { const x = D.fournisseurs[f]; return `<li><button class="li" style="grid-template-columns:minmax(0,1fr) auto" data-a="four" data-id="${esc(f)}"><span class="n">${esc(x.nom)}<small>${esc([x.mail, x.tel].filter(Boolean).join(' · '))}</small></span><span class="s">${nb(x.delai ?? K.conf.delai)} jours</span></button></li>`; }).join('') || '<li>Aucun fournisseur. Le délai de livraison de chacun sert à déclencher l’alerte au bon moment.</li>'}</ul><div class="pied"><button class="p" data-a="four"${wr()}>Ajouter un fournisseur</button></div></div>`,
  four: a => { const x = D.fournisseurs[a.id] || {}; return `<form data-s="four" novalidate>${tet(a.id ? 'Modifier le fournisseur' : 'Ajouter un fournisseur')}<div class="gr">${ch('nom', 'Nom', x.nom, 'required maxlength="80"').replace('<label', '<label class="w"')}${ch('mail', 'E-mail', x.mail, 'type="email" maxlength="120"')}${ch('tel', 'Téléphone', x.tel, 'type="tel" maxlength="40"')}${ch('delai', 'Délai de livraison, en jours', nv(x.delai ?? K.conf.delai), DEC)}${ch('ecart', 'Écart habituel, en jours', nv(x.ecart ?? K.conf.ecart), DEC, '0 si toujours à l’heure.')}</div><p class="err" role="alert"></p><div class="pied"><button class="p"${wr()}>Enregistrer le fournisseur</button></div></form>`; },
  nouvcde: () => `<form data-s="nouvcde">${tet('Créer une commande')}<label for="f-four">Fournisseur<select id="f-four" name="four">${optF('')}</select></label><p class="err" role="alert"></p><div class="pied"><button class="p">Choisir les articles</button></div></form>`,
  commande: a => { const id = a.id, c = D.commandes[id], o = K.O[id]; if (!c) return `<div>${tet('Commande introuvable')}</div>`;
    const br = c.statut === 'brouillon', prev = isoJ(Date.now() + (D.fournisseurs[c.four]?.delai ?? K.conf.delai) * J);
    const inf = `<p class="s">${esc(c.num)} · créée par ${esc(nomU(c.u))} le ${dj(c.d)}${c.envoi ? ' · envoyée le ' + dj(c.envoi) + ' par ' + esc(nomU(c.envu)) : ''}${c.prevue && o.ouverte ? ' · prévue le ' + dj(c.prevue) : ''}</p>`;
    if (br) return `<form data-s="envoi" novalidate>${tet('Commande ' + esc(nomF(c.four)))}${inf}<div id="lignes">${o.lignes.map(l => ligneSaisie(l.i, l.q)).join('')}</div>
<div>${ch('rech', 'Ajouter un article', '', 'type="search" placeholder="Nom ou référence"')}<div class="choix" id="choix" hidden></div></div>${ch('prevue', 'Livraison prévue le', prev, 'type="date"')}
<p class="s">« Marquer comme envoyée » n’envoie rien au fournisseur : copiez le texte et transmettez-le vous-même.</p><p class="err" role="alert"></p>
<div class="pied"><button class="p" name="fin" value="1"${wr()}>Marquer comme envoyée</button><button name="fin" value="0"${wr()}>Garder en brouillon</button><button type="button" data-a="copier" data-id="${esc(id)}">Copier le texte</button><button type="button" class="l" data-a="annulercde" data-id="${esc(id)}"${wr()}>Annuler la commande</button></div></form>`;
    return `<form data-s="reception" novalidate>${tet('Commande ' + esc(nomF(c.four)))}${inf}<div><span class="et ${o.retard ? 'retard' : o.st}">${o.retard ? 'En retard' : STC[o.st]}</span> <strong>${eur(o.total)}</strong></div>
<div>${o.lignes.map(l => `<div class="lg" style="grid-template-columns:minmax(0,1fr) 130px"><span><strong>${esc(art(l.i).nom)}</strong><br><small>Commandé ${qu(l.q, l.i)}, reçu ${nb(l.recu)}</small></span>${o.ouverte && l.reste ? `<label for="l-${esc(l.i)}"><small>Reçu maintenant</small><input id="l-${esc(l.i)}" name="l-${esc(l.i)}" data-l="${esc(l.i)}" ${DEC} value="${nv(l.reste)}"></label>` : '<span class="s">Complet</span>'}</div>`).join('')}</div>
<p class="err" role="alert"></p><div class="pied">${o.ouverte ? `<button class="p"${wr()}>Enregistrer la réception</button><button type="button" data-a="solder" data-id="${esc(id)}"${wr()}>Clore sans attendre le reste</button>` : ''}<button type="button" data-a="copier" data-id="${esc(id)}">Copier le texte</button></div></form>`; },
  importer: () => `<form data-s="importer" novalidate>${tet('Importer un fichier')}<p>Les listes d’articles exportées de Navision sont reconnues telles quelles : référence, désignation, fournisseur, stock et adresse. Un stock négatif devient 0. Pour un autre tableau, gardez une ligne de titres ; seule la colonne <strong>nom</strong> est obligatoire.</p><label for="f-fic">Fichier Excel ou CSV<input type="file" id="f-fic" accept=".xlsx,.xls,.csv"></label><label for="f-txt">Ou collez le tableau ici<textarea id="f-txt" name="txt" rows="6" placeholder="nom&#9;référence&#9;stock&#9;prix&#9;fournisseur&#9;conso"></textarea></label><label for="f-al" style="display:flex;align-items:center;gap:12px;min-height:44px"><input type="checkbox" id="f-al" style="width:22px;min-height:22px;flex:none">Remettre aussi le stock des articles déjà connus au niveau du fichier</label><p class="note" id="apercu" aria-live="polite">Une référence déjà connue met à jour l’article. Son stock ne change que si la case est cochée.</p><p class="err" role="alert"></p><div class="pied"><button class="p"${wr()}>Importer les articles</button></div></form>`,
  seuils: a => { const l = actifs().filter(i => !K.R[i].regle && !(a.vus || []).includes(i)).sort((p, q) => (art(q).dachat || 0) - (art(p).dachat || 0) || tri(p, q)), z = l.slice(0, 20); F.arg.l = z; return `<form data-s="seuils" novalidate>${tet('Estimer les consommations')}<p>Combien en sort-il par mois, à peu près ? Les articles achetés récemment passent en premier. Laissez vide si vous ne savez pas.</p><p class="s">${plur(l.length, 'article restant', 'articles restants')}</p><div>${z.map(i => `<div class="lg" style="grid-template-columns:minmax(0,1fr) 120px"><label for="l-${esc(i)}">${esc(art(i).nom)}<small>${esc([art(i).ref, art(i).lieu].filter(Boolean).join(' · '))}, ${qu(K.R[i].stock, i)} en stock</small></label><input id="l-${esc(i)}" name="l-${esc(i)}" data-l="${esc(i)}" ${DEC} placeholder="par mois"></div>`).join('') || '<p>Tous les articles ont une consommation ou des seuils.</p>'}</div><p class="err" role="alert"></p><div class="pied">${z.length ? '<button class="p" name="fin" value="0">Enregistrer et voir la suite</button><button name="fin" value="1">Enregistrer et fermer</button>' : ''}</div></form>`; },
  alertes: a => { const x = a.x; return `<form data-s="alertes" novalidate>${tet('E-mails d’alerte')}<label for="f-mails">Qui prévenir ?<small>Une adresse par ligne.</small><textarea id="f-mails" name="mails" rows="4">${esc(x.mails.join('\n'))}</textarea></label>${ch('expediteur', 'Adresse d’expédition', x.expediteur, 'type="email"', 'Celle que vous avez validée dans Brevo.')}${ch('cle', 'Clé API Brevo', '', 'type="password"', x.cleEnregistree ? 'Déjà enregistrée. Laissez vide pour la garder.' : 'Créée dans votre compte Brevo gratuit.')}<label for="f-actif" style="display:flex;align-items:center;gap:12px;min-height:44px"><input type="checkbox" id="f-actif" name="actif" style="width:22px;min-height:22px;flex:none"${x.actif ? ' checked' : ''}>Envoyer les alertes par e-mail</label>${x.dernier ? `<p class="note">${x.dernier.erreur ? 'Dernier envoi raté le ' + dt(x.dernier.d) + '. ' + esc(x.dernier.erreur) : 'Dernier envoi le ' + dt(x.dernier.d) + ' : ' + plur(x.dernier.n, 'article') + '.'}</p>` : ''}<p class="err" role="alert"></p><div class="pied"><button class="p" name="fin" value="1">Enregistrer</button><button name="fin" value="0">Enregistrer et envoyer un essai</button></div></form>`; },
  texte: a => `<div>${tet('Copier le texte')}<textarea id="f-txt" readonly rows="12">${esc(a.txt)}</textarea><p class="s">Sélectionnez tout, puis copiez.</p></div>`
};
const ligneSaisie = (i, q) => `<div class="lg" data-lg="${esc(i)}"><label for="l-${esc(i)}">${esc(art(i).nom)}<small>${esc(art(i).unite || '')}${K.R[i] ? ', ' + nb(K.R[i].stock) + ' en stock' : ''}</small></label><input id="l-${esc(i)}" name="l-${esc(i)}" data-l="${esc(i)}" ${DEC} value="${nv(q)}"><button type="button" aria-label="Retirer ${esc(art(i).nom)}" data-a="retirer">✕</button></div>`;
function ouvre(kind, arg = {}, vals) {
  if ($('#nav').hidden) return;
  donnees(); F = { kind, arg }; dlg.innerHTML = FEN_[kind](arg);
  if (vals) for (const [k, v, l] of vals) { if (k.startsWith('l-') && kind === 'commande' && !document.getElementById(k) && l && $('#lignes')) $('#lignes').insertAdjacentHTML('beforeend', ligneSaisie(l, null)); const e = document.getElementById(k); if (e) typeof v === 'boolean' ? e.checked = v : e.value = v; }
  adapte(true); if (vals) for (const [k, v] of vals) { const e = document.getElementById(k); if (e && e.tagName === 'SELECT') e.value = v; } apercu();
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
  if (kind === 'panier') dlg.querySelector('[data-a=fermer]').focus(); else if (kind === 'mouvement') (arg.i ? $('#f-q') : $('#f-rech')).focus(); else dlg.querySelector('#f-nom')?.focus();
}
const ferme = () => { if (dlg.open) dlg.close(); F = null; dlg.innerHTML = ''; };
dlg.addEventListener('close', () => { F = null; });
dlg.addEventListener('click', e => { if (e.target === dlg && !dlg.querySelector('form')) ferme(); });
const V = n => dlg.querySelector(`[name="${n}"]:checked`)?.value ?? dlg.querySelector(`[name="${n}"]:not([type=radio])`)?.value ?? '';
function adapte(neuf) {
  if (F?.kind === 'mouvement') { const t = V('t'); $('#lq').textContent = { S: 'Quantité sortie', E: 'Quantité entrée', I: 'Quantité comptée' }[t]; $('#br').hidden = t === 'I'; $('#bp').hidden = t !== 'E'; const s = $('#f-r'), k = s.dataset.t; if (k !== t && MOTS[t]) { s.innerHTML = MOTS[t].map(m => `<option value="${m}">${MOTIF[m]}</option>`).join(''); s.dataset.t = t; } }
  if (F?.kind === 'article') { const m = V('mode') === 'manuel'; $('#bauto').hidden = m; $('#bman').hidden = !m; $('#bnf').hidden = V('four') !== '+'; }
}
function apercu() {
  if (F?.kind !== 'mouvement') return; const a = $('#apercu'), i = V('i'), q = num(V('q')), t = V('t'), r = K.R[i];
  if (!r) { a.textContent = 'Choisissez un article pour voir son stock.'; return; }
  const u = art(i).unite ? ' ' + art(i).unite : '', ou = art(i).lieu ? `Adresse ${art(i).lieu}. ` : ''; if (q === null || q < 0) { a.textContent = ou + 'En stock : ' + nb(r.stock) + u; return; }
  const ap = Calc.net(t === 'I' ? q : r.stock + (t === 'E' ? q : -q));
  a.textContent = ou + (t === 'I' ? `Attendu ${nb(r.stock)}, compté ${nb(q)} : écart de ${nb(ap - r.stock)}${u}.` : `Stock : ${nb(r.stock)} → ${nb(ap)}${u}.` + (ap < 0 ? ' Impossible : il n’y en a pas assez.' : r.regle && ap <= r.ss ? ' Sous le stock de sécurité.' : r.regle && ap + r.encours <= r.rop ? ' Point de commande atteint.' : ''));
}
function cherche() {
  const q = V('rech').trim().toLowerCase(), z = $('#choix'); if (!z) return; const deja = F.kind === 'commande' ? [...dlg.querySelectorAll('[data-lg]')].map(e => e.dataset.lg) : [];
  const four = F.kind === 'commande' ? D.commandes[F.arg.id]?.four : null;
  const l = actifs().filter(i => !deja.includes(i) && trouve(i, q)).sort((a, b) => (four ? (art(b).four === four) - (art(a).four === four) : 0) || tri(a, b)).slice(0, 6);
  z.hidden = false; z.innerHTML = l.map(i => `<button type="button" data-a="choisir" data-id="${esc(i)}"><span>${esc(art(i).nom)} <small>${esc([art(i).lieu, art(i).refF || art(i).ref].filter(Boolean).join(' · '))}</small></span><span>${qu(K.R[i].stock, i)}</span></button>`).join('') || '<p class="s" style="padding:12px">Aucun article trouvé.</p>';
}
dlg.addEventListener('input', e => { if (e.target.name === 'rech') { if (F.kind === 'mouvement') $('#f-i').value = ''; cherche(); } adapte(); apercu(); if (F?.kind === 'importer' && e.target.name === 'txt') { const p = lisTableau(e.target.value); $('#apercu').textContent = p.erreur || `${plur(p.l.length, 'article')} prêt${p.l.length > 1 ? 's' : ''} à importer.` + (p.saut ? ` ${plur(p.saut, 'ligne')} sans nom : ignorée${p.saut > 1 ? 's' : ''}.` : ''); } });
dlg.addEventListener('change', e => { if (e.target.id === 'f-fic' && e.target.files[0]) garde(async () => {
  await chargeXlsx(); const w = XLSX.read(await e.target.files[0].arrayBuffer(), { cellDates: true }), L = XLSX.utils.sheet_to_json(w.Sheets[w.SheetNames[0]], { header: 1, raw: true, defval: '' });
  $('#f-txt').value = L.map(r => r.map(c => c instanceof Date ? isoJ(c.getTime() + 36e5) : String(c).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n'); $('#f-txt').dispatchEvent(new Event('input', { bubbles: true }));
}, dlg.querySelector('form')); });
dlg.addEventListener('focusin', e => { if (e.target.name === 'rech' && !(F.kind === 'mouvement' && V('i'))) cherche(); });

/* ---------- Import / export ---------- */
const COLS = { nom: /^(nom|d[ée]signation|article|libell[ée]|produit)/, ref: /^(r[ée]f|code|sku)/, unite: /^unit/, stock: /^(stock|quantit|qt)/, prix: /^(prix|co[uû]t|pu)/, four: /^fourn/, delai: /^d[ée]lai/, lieu: /^(empl|lieu|rayon)/, lot: /^(cond|lot|colis)/, consoMois: /^conso/ };
// Export Navision : on ne garde que la référence, la désignation, le fournisseur, le stock et l’adresse.
const NAV = { 'n°': 'ref', 'désignation': 'nom', 'n° fournisseur': 'four', 'solde période stock': 'stock', 'n° emplacement': 'lieu' };
function lisTableau(t) {
  const L = t.replace(/\r/g, '').split('\n').filter(x => x.trim()), vide = { erreur: 'Il faut une ligne de titres avec une colonne « nom » ou « désignation », puis au moins un article.', l: [] };
  const coupe = (x, s) => x.split(s).map(c => c.trim().replace(/^"|"$/g, '').replace(/""/g, '"')); let h, s, d = -1, nav = false;
  for (let k = 0; k < Math.min(10, L.length) && d < 0; k++) { s = [/\t/, /;/, /,/].find(x => x.test(L[k])) || /\t/; const c = coupe(L[k], s).map(x => x.toLowerCase()); nav = c.includes('solde période stock'); h = c.map(x => nav ? NAV[x] : Object.keys(COLS).find(y => COLS[y].test(x))).map((x, n, a) => a.indexOf(x) === n ? x : undefined); if (h.includes('nom')) d = k; }
  if (d < 0 || d === L.length - 1) return vide;
  let saut = 0; const l = []; L.slice(d + 1).forEach((x, n) => { const o = { n: n + d + 2 }; coupe(x, s).forEach((c, k) => { if (h[k] && c) o[h[k]] = c; }); o.nom ? l.push(o) : saut++; });
  for (const o of l) {
    for (const k of ['stock', 'prix', 'delai', 'lot', 'consoMois']) if (o[k] !== undefined) { const v = num(o[k]); if (v === null || (v < 0 && !nav)) return { erreur: `Ligne ${o.n} : « ${o[k]} » n’est pas un nombre valable.`, l: [] }; o[k] = Math.max(0, v); }
    if (o.dachat) o.dachat = /^\d{4}-\d\d-\d\d/.test(o.dachat) ? finJ(o.dachat.slice(0, 10)) : /^\d\d\/\d\d\/\d{4}/.test(o.dachat) ? finJ(o.dachat.slice(0, 10).split('/').reverse().join('-')) : undefined;
  }
  return { l, saut, nav };
}
const csv = L => '\ufeff' + L.map(r => r.map(c => { let s = typeof c === 'number' ? nv(c) : String(c ?? ''); if (typeof c !== 'number' && /^[=+\-@\t]/.test(s)) s = "'" + s; return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\n');
async function sauve(nom, L) { const t = csv(L); if (dl) try { await dl.save({ filename: nom, data: t }); return; } catch (e) { if (e.code === 'declined') return; } ouvre('texte', { txt: t.slice(1) }); }
const texteCde = id => { const c = D.commandes[id], L = F?.kind === 'commande' && $('#lignes') ? [...dlg.querySelectorAll('[data-l]')].map(e => ({ i: e.dataset.l, q: num(e.value) || 0 })).filter(l => l.q > 0) : K.O[id].lignes; return `Commande ${c.num}\n\nBonjour,\n\nMerci de nous livrer :\n` + L.map(l => `- ${art(l.i).refF || art(l.i).ref ? (art(l.i).refF || art(l.i).ref) + ' : ' : ''}${art(l.i).nom}, ${nb(l.q)} ${art(l.i).unite || ''}`).join('\n') + '\n\nMerci de confirmer la date de livraison.\n' + moi.nom; };

/* ---------- Actions ---------- */
const ajouteCde = async (four, lignes) => {
  const br = Object.keys(D.commandes).find(c => D.commandes[c].statut === 'brouillon' && (D.commandes[c].four || '') === four);
  if (br && Object.keys(lignes).length) { await base.merge('commandes', br, { lignes }); return br; }
  const id = uid8(), d = new Date(); await base.set('commandes', id, { num: 'C' + isoJ(d).slice(2).replace(/-/g, '') + '-' + id.slice(0, 3).toUpperCase(), four, statut: 'brouillon', d: d.getTime(), u: moi.id, lignes }); return id;
};
const annule = async id => { const m = mvts.find(x => x.id === id); if (!m || K.annules.has(id)) return; await ecrisMvts([{ t: 'X', a: id, i: m.i, q: 0 }]); };
const patiente = async id => { for (let k = 0; k < 40 && !D.commandes[id]; k++) await pause(50); };
function bouge(i, n) {
  const x = panier[i]; if (!x) return; const q = Calc.net((x.q || 0) + n); if (n > 0 && x.t === 'S' && q > K.R[i].stock) { toast(`Il n’y en a que ${nb(K.R[i].stock)} en stock.`); return; }
  mets(i, Math.max(0, q)); dessine(); if (F?.kind === 'panier') { if (panier[i]) dlg.querySelector(`[data-pq="${CSS.escape(i)}"]`).value = nv(panier[i].q); else ouvre('panier'); }
}
const ACT = {
  menu: () => ouvre('menu'), aller: d => { ferme(); location.hash = d.v; }, fermer: ferme,
  mouvement: d => ouvre('mouvement', { i: d.i, t: d.t }), article: d => ouvre('article', d.id ? { id: d.id } : {}), fiche: d => ouvre('fiche', { id: d.id }),
  importer: () => ouvre('importer'), seuils: () => ouvre('seuils', { k: 0 }), fournisseurs: () => ouvre('fournisseurs'), four: d => ouvre('four', { id: d.id }), nouvcde: () => ouvre('nouvcde'), commande: d => ouvre('commande', { id: d.id }),
  puce: d => { filtre.al = d.k; dessine(); },
  prendre(d) { mets(d.i, 1, d.t); if (dlg.open) ferme(); dessine(); document.getElementById('q-' + d.i)?.closest('li') && document.getElementById('k-' + d.i)?.focus({ preventScroll: true }); },
  encore: d => bouge(d.i, 1), moins: d => bouge(d.i, -1), oter(d) { mets(d.i, 0); dessine(); ouvre('panier'); },
  voirpanier: () => ouvre('panier'),
  async alertes() { if (!SOCLE.api) { toast('Les e-mails se règlent dans la version en ligne.'); return; } ouvre('alertes', { x: await SOCLE.api('alertes') }); },
  plusj: () => { filtre.jn += 60; dessine(); },
  choisir(d) { $('#choix').hidden = true; if (F.kind === 'commande') { $('#lignes').insertAdjacentHTML('beforeend', ligneSaisie(d.id, K.R[d.id].acmd || null)); $('#f-rech').value = ''; document.getElementById('l-' + d.id).focus(); } else { $('#f-i').value = d.id; $('#f-rech').value = art(d.id).nom; apercu(); $('#f-q').focus(); } },
  retirer: (d, e) => e.closest('.lg').remove(),
  async preparer(d) { const l = {}; for (const i of actifs()) if (K.R[i].acmd > 0 && (D.fournisseurs[art(i).four] ? art(i).four : '') === d.f) l[i] = { q: K.R[i].acmd, p: K.R[i].pmp || 0 }; const id = await ajouteCde(d.f, l); await patiente(id); ouvre('commande', { id }); },
  async annuler(d) { await annule(d.id); toast('Mouvement annulé, stock recalculé.'); if (F?.kind === 'fiche') { await pause(60); ouvre('fiche', F.arg); } },
  async archiver(d) { const a = !art(d.id).archive; if (a && (K.R[d.id].stock > 0 || K.R[d.id].encours > 0)) { dlg.querySelector('.err').textContent = 'Il reste du stock ou une livraison attendue. Sortez le stock d’abord, puis archivez.'; return; } await base.merge('articles', d.id, { archive: a }); ferme(); toast(a ? 'Article archivé.' : 'Article réactivé.', ['Annuler', () => base.merge('articles', d.id, { archive: !a })]); },
  async copier(d) { const t = texteCde(d.id); try { await navigator.clipboard.writeText(t); toast('Texte de la commande copié.'); } catch { ouvre('texte', { txt: t }); } },
  async annulercde(d) { await base.merge('commandes', d.id, { statut: 'annulee' }); ferme(); toast('Commande annulée.', ['Rétablir', () => base.merge('commandes', d.id, { statut: 'brouillon' })]); },
  async solder(d) { await base.merge('commandes', d.id, { statut: 'soldee' }); ferme(); toast('Commande close.', ['Rouvrir', () => base.merge('commandes', d.id, { statut: 'envoyee' })]); },
  exporter: () => sauve('stock-' + isoJ(Date.now()) + '.csv', [['nom', 'référence', 'référence fournisseur', 'unité', 'stock', 'prix', 'fournisseur', 'délai', 'emplacement', 'conditionnement', 'conso mois', 'classe', 'sécurité', 'point de commande', 'niveau cible', 'en commande', 'à commander', 'état'], ...actifs().sort(tri).map(i => { const a = art(i), r = K.R[i]; return [a.nom, a.ref, a.refF, a.unite, r.stock, Calc.net(r.pmp), a.four ? nomF(a.four) : '', r.L, a.lieu, a.lot || 1, Calc.net(r.d * 30), r.abc, r.ss, r.rop, r.cible, r.encours, r.acmd, ETAT[r.etat]]; })]),
  exporterj: () => sauve('journal-' + isoJ(Date.now()) + '.csv', [['date', 'article', 'référence', 'quantité', 'motif', 'personne', 'commentaire', 'annulé'], ...mvts.filter(m => m.t !== 'X').sort((a, b) => b.d - a.d).map(m => [dt(m.d), art(m.i).nom, art(m.i).ref, m.q, MOTIF[m.r], nomU(m.u), m.c, K.annules.has(m.id) ? 'oui' : ''])]),
  demo: () => lanceDemo(), quitterdemo: () => { mem.set('sessionStorage', 'stock.demo', null); quitte(); }
};
const oblige = (c, m) => { if (!c) throw { saisie: m }; };
const pos = (n, l, zero = true) => { const s = V(n); if (!s.trim()) return null; const v = num(s); oblige(v !== null && (zero ? v >= 0 : v > 0), `${l} : saisissez un nombre ${zero ? 'positif' : 'supérieur à zéro'}.`); return v; };
const lignesF = () => { const o = {}; for (const e of dlg.querySelectorAll('[data-l]')) { const v = e.value.trim() ? num(e.value) : 0; oblige(v !== null && v >= 0, `${art(e.dataset.l).nom} : quantité à corriger.`); if (v > 0) o[e.dataset.l] = v; } return o; };
const ENV = {
  async panier() {
    const L = Object.entries(panier).filter(([i]) => K.R[i]); for (const [i, x] of L) { oblige(x.q > 0, `${art(i).nom} : indiquez la quantité.`); oblige(x.t === 'E' || x.q <= K.R[i].stock, `${art(i).nom} : il n’y en a que ${nb(K.R[i].stock)} en stock.`); }
    // L’identifiant est fixé dès l’ajout au panier : un nouvel essai après une coupure n’enregistre rien deux fois.
    await consigne('journal', Object.fromEntries(L.map(([i, x]) => [x.id, { d: Date.now(), u: moi.id, t: x.t, i, q: x.t === 'S' ? -x.q : x.q, r: x.t === 'S' ? 'conso' : 'achat' }])));
    const ids = L.map(([, x]) => x.id); panier = {}; gardePanier(); ferme(); filtre.q = ''; if ($('#fq')) $('#fq').value = ''; dessine();
    toast(`C’est enregistré : ${plur(ids.length, 'article')}.`, ['Annuler', () => garde(async () => { await pause(300); donnees(); for (const id of ids) await annule(id); toast('Tout est annulé, le stock est revenu comme avant.'); })]);
  },
  async alertes(fin) { await SOCLE.api('alertes', { mails: V('mails').split(/[\s,;]+/), expediteur: V('expediteur'), cle: V('cle'), actif: $('#f-actif').checked }); if (fin === '0') await SOCLE.api('alertes/essai', {}); ferme(); toast(fin === '0' ? 'E-mail d’essai envoyé. Regardez aussi dans les indésirables.' : 'Réglages enregistrés.'); },
  async mouvement(fin) {
    const t = V('t'), i = V('i'); oblige(K.R[i], 'Choisissez un article dans la liste.'); const q = pos('q', 'Quantité', t === 'I'); oblige(q !== null, 'Indiquez la quantité.');
    const r = K.R[i], m = { t, i, c: V('c').trim() }; if (!m.c) delete m.c;
    if (t === 'I') Object.assign(m, { q: Calc.net(q - r.stock), n: q, r: 'compte' });
    else { m.r = V('r'); m.q = t === 'E' ? q : -q; if (t === 'S') oblige(q <= r.stock, `Il n’y a que ${nb(r.stock)} ${art(i).unite || ''} en stock. Si le rayon en contient plus, faites d’abord un inventaire.`); if (t === 'E') { const p = pos('p', 'Prix'); if (p) m.p = p; } }
    const [id] = await ecrisMvts([m]); const msg = t === 'I' ? (m.q ? 'Inventaire enregistré, stock corrigé.' : 'Inventaire enregistré, le compte est bon.') : `${art(i).nom} : ${m.q > 0 ? '+' : ''}${nb(m.q)} enregistré.`;
    ferme(); if (fin === '0') ouvre('mouvement', { t }); toast(msg, ['Annuler', () => garde(async () => { for (let k = 0; k < 40 && !mvts.some(x => x.id === id); k++) { await pause(50); donnees(); } await annule(id); toast('Mouvement annulé.'); })]);
  },
  async article() {
    const id = F.arg.id, nom = V('nom').trim(), ref = V('ref').trim(); oblige(nom, 'Indiquez la désignation de l’article.');
    oblige(!ref || !Object.keys(D.articles).some(x => x !== id && (art(x).ref || '').toLowerCase() === ref.toLowerCase()), 'Cette référence existe déjà.'); 
    const rsv = pos('reserve', 'Réservé') || 0, x = { nom, ref, refF: V('refF').trim(), unite: V('unite').trim(), lieu: V('lieu').trim(), mode: V('mode'), prix: pos('prix', 'Prix'), lot: pos('lot', 'Conditionnement', false), consoMois: pos('consoMois', 'Consommation'), svc: num(V('svc')), delai: pos('delai', 'Délai'), ecart: pos('ecart', 'Écart du délai'), ss: pos('ss', 'Stock de sécurité'), mini: pos('mini', 'Commander à partir de'), maxi: pos('maxi', 'Recompléter jusqu’à') };
    if (x.mode === 'manuel') { oblige(x.mini !== null && x.maxi !== null, 'Indiquez à partir de quand commander, et jusqu’à combien recompléter.'); oblige(x.maxi > x.mini && x.mini >= (x.ss || 0), 'L’ordre attendu est : sécurité, puis seuil de commande, puis niveau à recompléter.'); }
    if (!id || rsv !== K.R[id].reserve) Object.assign(x, { reserve: rsv, resD: Date.now() });
    const st = id ? null : pos('stock', 'Quantité en stock'), nf = V('nfour').trim(); x.four = V('four'); oblige(x.four !== '+' || nf, 'Donnez un nom au fournisseur.');
    if (x.four === '+') x.four = await trouveFour(nf);
    const nid = id || uid8(); await base.merge('articles', nid, x); if (st) await ecrisMvts([{ t: 'E', i: nid, q: st, r: 'initial' }]);
    ferme(); toast(id ? 'Article modifié.' : 'Article ajouté.');
  },
  async four() { const nom = V('nom').trim(); oblige(nom, 'Donnez un nom au fournisseur.'); await base.merge('fournisseurs', F.arg.id || uid8(), { nom, mail: V('mail').trim(), tel: V('tel').trim(), delai: pos('delai', 'Délai'), ecart: pos('ecart', 'Écart') }); ferme(); toast('Fournisseur enregistré.'); },
  async nouvcde() { const id = await ajouteCde(V('four'), {}); await patiente(id); ouvre('commande', { id }); },
  async envoi(fin) {
    const id = F.arg.id, l = lignesF(), c = D.commandes[id]; oblige(c.statut === 'brouillon', 'Cette commande vient d’être envoyée par quelqu’un d’autre.'); oblige(fin === '0' || Object.keys(l).length, 'Ajoutez au moins un article avec une quantité.');
    const lignes = {}; for (const i in l) lignes[i] = { q: l[i], p: c.lignes[i]?.p ?? K.R[i]?.pmp ?? 0 }; const x = { ...c, lignes };
    if (fin === '1') { oblige(V('prevue'), 'Indiquez la date de livraison prévue.'); Object.assign(x, { statut: 'envoyee', envoi: Date.now(), envu: moi.id, prevue: finJ(V('prevue')) }); }
    await base.set('commandes', id, x); ferme(); toast(fin === '1' ? 'Commande marquée comme envoyée.' : 'Brouillon gardé.');
  },
  async reception() { const o = F.arg.id, l = lignesF(); oblige(Object.keys(l).length, 'Indiquez au moins une quantité reçue.'); for (const i in l) { const z = K.O[o].lignes.find(x => x.i === i); oblige(z && z.reste > 0, `${art(i).nom} vient d’être reçu par quelqu’un d’autre. Rouvrez la commande.`); }
    await ecrisMvts(Object.entries(l).map(([i, q]) => ({ t: 'E', i, q, o, r: 'reception', p: D.commandes[o].lignes[i]?.p || 0 }))); ferme(); toast('Réception enregistrée, stock mis à jour.'); },
  async importer() {
    const p = lisTableau(V('txt')); oblige(!p.erreur, p.erreur); oblige(p.l.length, 'Aucune ligne à importer.'); oblige(Object.keys(D.articles).length + p.l.length <= 10000, 'Cette version accepte 10 000 articles au plus.');
    const connus = {}; for (const i in D.articles) if (art(i).ref) connus[art(i).ref.toLowerCase()] = i; const fs = {}, X = {}, mv = [], al = $('#f-al').checked, t = Date.now(); let maj = 0;
    for (const o of p.l) {
      const cle = (o.ref || '').toLowerCase(), old = cle && connus[cle], id = old || uid8(), x = { nom: o.nom }; for (const k of ['ref', 'refF', 'unite', 'lieu', 'prix', 'pcat', 'cat', 'fab', 'dachat', 'delai', 'lot', 'consoMois']) if (o[k] !== undefined) x[k] = o[k];
      if (old && K.R[old]) delete x.prix; if (o.reserve !== undefined) Object.assign(x, { reserve: o.reserve, resD: t });
      if (o.four) x.four = fs[o.four.toLowerCase()] ||= await trouveFour(o.four); if (!old) { x.mode = 'auto'; x.unite ||= 'pièces'; if (cle) connus[cle] = id; } else maj++;
      X[id] = x; if (!old && o.stock) mv.push({ t: o.stock > 0 ? 'E' : 'S', i: id, q: o.stock, r: 'initial' });
      if (old && K.R[old] && al && o.stock !== undefined) { const e = Calc.net(o.stock - K.R[old].stock); if (e) mv.push({ t: e > 0 ? 'E' : 'S', i: old, q: e, r: 'import' }); }
    }
    // Rejouable : si l’envoi échoue en route, relancer l’import complète les articles déjà créés.
    await ecrisMvts(mv); await base.articles(X, n => { const z = $('#apercu'); if (z) z.textContent = `${nb(n)} articles sur ${nb(p.l.length)}…`; });
    ferme(); toast(`${plur(p.l.length - maj, 'article ajouté', 'articles ajoutés')}${maj ? ', ' + plur(maj, 'mis à jour', 'mis à jour') : ''}.`);
  },
  async seuils(fin) { const l = lignesF(), X = {}, z = F.arg.l, vus = [...(F.arg.vus || []), ...z.filter(i => !l[i])]; for (const i in l) X[i] = { consoMois: l[i], mode: 'auto' }; if (Object.keys(X).length) await base.articles(X); if (fin === '1') { ferme(); toast('Consommations enregistrées, seuils calculés.'); } else { await pause(80); ouvre('seuils', { vus }); } },
  async reglages(_, f) { const x = {}; for (const e of f.querySelectorAll('input,select')) { const v = num(e.value); oblige(v !== null && v >= 0, 'Tous les réglages doivent être des nombres positifs.'); x[e.name] = v; } await base.merge('reglages', 'general', x); toast('Réglages enregistrés, seuils recalculés.'); }
};
async function chargeXlsx() { if (self.XLSX) return; await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'vendor/xlsx.full.min.js'; s.onload = ok; s.onerror = () => ko({ saisie: 'Le lecteur Excel n’a pas pu se charger. Copiez-collez le tableau à la place.' }); document.head.append(s); }); }
async function trouveFour(nom) { const k = Object.keys(D.fournisseurs).find(f => nomF(f).toLowerCase() === nom.toLowerCase()); if (k) return k; const id = uid8(); await base.set('fournisseurs', id, { nom, delai: null, ecart: null }); return id; }
let occupe = false;
async function garde(f, zone, bouton) {
  if (occupe) return; occupe = true; const er = zone?.querySelector('.err'); if (er) er.textContent = ''; if (bouton) bouton.disabled = true;
  try { if (erreurBase && !demo) throw {}; donnees(); await f(); } catch (e) { const m = e?.saisie || echec(e); if (!e?.saisie && !e?.code && e?.message) console.error(e); if (er && er.isConnected) { er.textContent = m; er.scrollIntoView({ block: 'nearest' }); } else toast(m); } finally { occupe = false; if (bouton) bouton.disabled = false; }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; e.preventDefault(); const f = ACT[b.dataset.a]; const r = f.constructor.name === 'AsyncFunction' ? garde(() => f(b.dataset, b), b.closest('form'), b) : f(b.dataset, b); });
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (ENV[f.dataset.s]) garde(() => ENV[f.dataset.s](e.submitter?.value, f), f, e.submitter || f.querySelector('.p')); });
document.addEventListener('input', e => { const k = e.target.dataset?.f; if (k && connecte) { filtre[k] = e.target.value; dessine(); } });
document.addEventListener('input', e => { const i = e.target.dataset?.pq; if (!i || !panier[i]) return; const v = num(e.target.value); mets(i, v > 0 ? v : null); dessineBarre(); });
addEventListener('hashchange', () => { if (dlg.open) ferme(); dessine(); });

/* ---------- Connexion ---------- */
let etatCo = 'attente', moiCap = null, lectureR = false;
function ecranConnexion() {
  if (connecte) return; $('#nav').hidden = true; vueMontee = ''; const v = $('#vue');
  if (etatCo === 'attente') { v.innerHTML = '<div class="entree"><h1>Gestion de stock</h1><p>Vérification de votre accès…</p></div>'; return; }
  if (etatCo === 'refus') { v.innerHTML = `<div class="entree"><h1>Connexion impossible</h1><p>L’application n’a pas pu ouvrir la base partagée. Rouvrez la page.</p><br><button data-a="demo">Voir un exemple rempli</button></div>`; return; }
}
async function ouvreSession(nom) { moi.nom = nom; connecte = true; litPanier(); dessine(); presence(); reprend(); }
async function presence() { if (demo) return; const room = await SOCLE.use('room'); if (!room) return; room.presence({ u: moi.id }).catch(() => {}); room.onPeers(c => { enLigne = new Set(c.peers.filter(p => p.kind === 'viewer').map(p => p.by || p.presence.u).filter(x => typeof x === 'string' && D.utilisateurs[x])); if (vue() === 'equipe') dessine(); }, () => {}); }
function quitte() { location.reload(); }

/* ---------- Exemple en mémoire ---------- */
function lanceDemo() {
  mem.set('sessionStorage', 'stock.demo', '1'); demo = true; lecture = false; const n = Date.now(); let g = 7; const al = () => (g = g * 16807 % 2147483647) / 2147483647;
  if (dlg.open) ferme();
  D = Object.fromEntries(COLL.map(c => [c, {}])); base = baseMemoire(); moi = { id: 'd1', nom: 'Camille' }; vueMontee = '';
  D.utilisateurs = { d1: { nom: 'Camille' }, d2: { nom: 'Sacha' }, d3: { nom: 'Noa', declare: true } }; enLigne = new Set(['d1', 'd2']);
  D.fournisseurs = { f1: { nom: 'Emballages du Nord', mail: 'commandes@exemple.fr', delai: 5, ecart: 1 }, f2: { nom: 'Protec Atelier', mail: 'ventes@exemple.fr', delai: 9, ecart: 3 } };
  const m = {}; let k = 0; const add = (d, x) => { m['m' + k++] = { d, u: 'd' + (1 + k % 3), ...x }; };
  [['a1', 'Carton 40 × 30 × 20', 'EMB-010', 'pièces', 'A1', 'f1', .82, 50, 22, 420, 11], ['a2', 'Ruban adhésif 50 mm', 'EMB-022', 'rouleaux', 'A2', 'f1', 1.9, 36, 4, 300, 20], ['a3', 'Film étirable 500 mm', 'EMB-031', 'rouleaux', 'A3', 'f1', 7.4, 6, 1.6, 122, 60], ['a4', 'Gants nitrile taille L', 'EPI-104', 'boîtes', 'B1', 'f2', 8.9, 10, 1.2, 96, 40], ['a5', 'Chaussures de sécurité 42', 'EPI-142', 'paires', 'B4', 'f2', 46, 1, .1, 14, 70], ['a6', 'Visière de rechange', 'EPI-160', 'pièces', 'B4', 'f2', 3.5, 5, 0, 60, 100], ['a7', 'Étiquettes 100 × 150', 'EMB-045', 'rouleaux', 'A4', 'f1', 5.2, 12, 1.1, 170, 12], ['a8', 'Masques FFP2', 'EPI-118', 'boîtes', 'B2', 'f2', 12.5, 4, .7, 63, 25]].forEach(([id, nom, ref, unite, lieu, four, prix, lot, d, s0, cj]) => {
    D.articles[id] = { nom, ref, unite, lieu, four, prix, lot, mode: 'auto' }; let s = s0, q = s0 * 1.2; add(n - 100 * J, { t: 'E', i: id, q: s0, r: 'initial' });
    for (let j = 95; j > 0; j--) { const x = Math.min(s, Math.round(d * 2 * al() + (d < 1 && al() < d ? .5 : 0))); if (x > 0) { add(n - j * J, { t: 'S', i: id, q: -x, r: 'conso' }); s -= x; } if (j === cj) { add(n - j * J + 1e3, { t: 'I', i: id, q: al() < .4 ? -1 : 0, n: s, r: 'compte' }); } if (s < s0 * .18 && j > 14) { q = Math.ceil(s0 * .9 / lot) * lot; add(n - j * J + 2e3, { t: 'E', i: id, q, r: 'achat', p: prix }); s += q; } } });
  add(n - 6 * J, { t: 'S', i: 'a6', q: -4, r: 'perte', c: 'Carton mouillé' });
  D.journal = { j: { m } }; D.connexions = { c: { m: { x: { u: 'd1', d: n }, y: { u: 'd2', d: n - 36e5 }, z: { u: 'd3', d: n - 27 * 36e5 } } } };
  D.commandes = { o1: { num: 'C-EX1', four: 'f2', statut: 'envoyee', d: n - 12 * J, u: 'd2', envoi: n - 12 * J, envu: 'd2', prevue: n - 2 * J, lignes: { a4: { q: 40, p: 8.9 } } } };
  sale = true; connecte = true; litPanier(); dessine();
}

/* ---------- Démarrage ---------- */
let repris = null;
function reprend() { if (repris && connecte && (demo || COLL.every(c => pret[c]))) { const r = repris; repris = null; Object.assign(filtre, r.filtre); dessine(); if (r.f) ouvre(r.f.kind, r.f.arg, r.f.vals); } else if (repris && connecte) setTimeout(reprend, 200); }
async function demarre(etat) {
  repris = etat?.filtre ? etat : null;
  if (mem.get('sessionStorage', 'stock.demo')) { lanceDemo(); reprend(); }
  else ecranConnexion();
  if (!self.SOCLE?.use) { etatCo = 'refus'; ecranConnexion(); return; }
  SOCLE.use('downloads').then(x => { dl = x; });
  const [d, u] = await Promise.all([SOCLE.use('db'), SOCLE.use('user')]);
  const montre = e => { etatCo = e; if (!demo) { moi = moiCap; lecture = lectureR; base = baseR; ecranConnexion(); } };
  if (!d) return montre('refus');
  userCap = u; const me = u ? await u.me() : null;
  moiCap = me?.id ? { id: me.id, propose: me.name } : { id: 'poste-' + appareil, declare: true, propose: me?.name || '' };
  lectureR = (u ? await u.can('data.write') : null) === false; baseR = baseReelle(d);
  for (let k = 0; k < 100 && !(pret.utilisateurs && pret.connexions) && !erreurBase; k++) await pause(150);
  if (erreurBase || !pret.utilisateurs) return montre('refus');
  montre('pret'); if (!demo) await ouvreSession(moiCap.propose);
}
demarre();
}
