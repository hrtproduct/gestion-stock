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
const COLL = ['articles', 'fournisseurs', 'commandes', 'journal', 'adressages', 'preparations', 'connexions', 'utilisateurs', 'reglages'];
const REEL = Object.fromEntries(COLL.map(c => [c, {}])); let D = REEL, baseR = null, pret = {}, erreurBase = '', lent = false;
let base = null, demo = false, moi = null, connecte = false, lecture = false, dl = null, enLigne = new Set();
let K = null, mvts = [], adrs = [], P = {}, sale = true;
const donnees = () => { if (sale) {
  mvts = []; for (const doc of Object.values(D.journal)) for (const [id, m] of Object.entries(doc.m || {})) if (m && isFinite(m.q) && m.i) mvts.push({ ...m, id });
  adrs = []; for (const doc of Object.values(D.adressages || {})) for (const [id, m] of Object.entries(doc.m || {})) if (m?.i) adrs.push({ ...m, id, t: 'A', q: 0 });
  K = Calc.calcule({ items: D.articles, fours: D.fournisseurs, cdes: D.commandes, mvts, conf: D.reglages.general }); sale = false;
  // Matériel en attente chantier : sorti du stock, rangé à part jusqu’à ce que l’ouvrier le prenne.
  P = {}; for (const [id, p] of Object.entries(D.preparations || {})) P[id] = { ...p, id, l: [] };
  K.attente = {}; for (const m of mvts) if (m.g && P[m.g] && !K.annules.has(m.id)) { P[m.g].l.push(m); if (P[m.g].statut === 'attente') (K.attente[m.i] ||= []).push(m); } } return K; };
const fusion = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? fusion(o[k] || {}, b[k]) : b[k]; return o; };

function baseMemoire() {
  const maj = () => { sale = true; dessine(); };
  return { async set(c, id, v) { D[c] = { ...D[c], [id]: v }; maj(); }, async merge(c, id, v) { D[c] = { ...D[c], [id]: fusion(D[c][id] || {}, v) }; maj(); }, async articles(o) { D.articles = fusion(D.articles, o); maj(); } };
}
function baseReelle(db) {
  // Une écriture à la fois ; nouvelle tentative seulement sur erreur passagère (les écritures sont rejouables sans doublon).
  let file = Promise.resolve();
  const un = f => { const p = file.then(async () => { for (let k = 0; ; k++) try { return await f(); } catch (e) {
    if (k > 2 || navigator.onLine === false || !['unavailable', 'resource_exhausted'].includes(e?.code)) throw e; await pause(800 * 2 ** k + Math.random() * 400); } }); file = p.catch(() => {}); return p; };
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
  // En ligne, le serveur tient le registre des adresses. L’essai n’a pas de serveur : la page le remplit.
  const registre = o => { if (self.SOCLE?.api) return; const n = {}; for (const i in o) { const a = REEL.articles[i]; if (a && 'lieu' in o[i] && (a.lieu || '') !== (o[i].lieu || '')) n[uid8()] = { i, u: moi.id, d: Date.now(), av: a.lieu || '', ap: o[i].lieu || '' }; } if (Object.keys(n).length) return () => consigne('adressages', n); };
  return {
    set: (c, id, v) => un(() => db.doc(c + '/' + id).set(v)),
    merge: (c, id, v) => c === 'articles' ? (n => fond(c, lotDe(id), { m: { [id]: v } }, lots[lotDe(id)]).then(() => n?.()))(registre({ [id]: v })) : fond(c, id, v, REEL[c][id]),
    async articles(o, avance) { const g = {}, note = registre(o); for (const id in o) (g[lotDe(id)] ||= {})[id] = o[id]; let n = 0; for (const l in g) { await fond('articles', l, { m: g[l] }, lots[l]); avance?.(n += Object.keys(g[l]).length); } await note?.(); }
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
const MOTIF = { conso: 'Utilisation', resa: 'Sortie d’une quantité réservée', import: 'Aligné sur un fichier', zero: 'Stock négatif remis à 0', perte: 'Perte, casse', retourf: 'Retour au fournisseur', achat: 'Livraison', reception: 'Réception de commande', retour: 'Retour de chantier', initial: 'Stock initial', compte: 'Inventaire' };
const MOTS = { S: ['conso', 'resa', 'perte', 'retourf'], E: ['achat', 'retour', 'initial'] };
const nomU = id => D.utilisateurs[id]?.nom || 'Utilisateur inconnu';
const nomF = id => D.fournisseurs[id]?.nom || 'Sans fournisseur';
const art = id => D.articles[id] || { nom: 'Article inconnu', unite: '' };
const qu = (q, id) => nb(q) + (art(id).unite ? ' ' + esc(art(id).unite) : '');
const ico = { chantiers: '<path d="M4 21V9l8-5 8 5v12M2 21h20M9 21v-6h6v6"/>', R: '<path d="M9 5L4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3"/>', chantier: '<path d="M4 21V9l8-5 8 5v12M2 21h20M9 21v-6h6v6M9 11h.01M15 11h.01"/>', papier: '<path d="M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z"/>', S: '<path d="M12 15V3M7 8l5-5 5 5M4 14v6h16v-6"/>', E: '<path d="M12 3v12M7 10l5 5 5-5M4 14v6h16v-6"/>', oui: '<path d="M5 13l5 5L20 6"/>', loupe: '<path d="M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L21 21"/>', maison: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', accueil: '<path d="M4 6l2 2 3-3M4 13l2 2 3-3M4 20h4M13 7h7M13 14h7M13 20h7"/>', inventaire: '<path d="M9 5H6v16h12V5h-3M9 3h6v4H9zM9 14l2 2 4-4"/>', articles: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>', panier: '<path d="M4 10h16l-2 10H6zM8 10l3-6M16 10l-3-6"/>', journal: '<path d="M12 4a8 8 0 1 1-8 8M4 5v5h5M12 8v5l3 2"/>', commandes: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7zM7 19h.01M17 19h.01"/>', adresses: '<path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z"/>', moi: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-5 4-6 8-6s7 1 8 6"/>', equipe: '<path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.500 20c.8-4 3-5 6.500-5s5.700 1 6.500 5M16 4.500a3.500 3.500 0 0 1 0 6.500M18 15.500c2 .7 3 2 3.500 4.500"/>', etude: '<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>', reglages: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5"/>', plus: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ico[k]}</svg>`;
const actifs = () => Object.keys(D.articles).filter(i => !D.articles[i].archive);
const tri = (a, b) => (art(a).nom || '').localeCompare(art(b).nom || '', 'fr');
const peut = d => demo || !!(d === 'admin' ? self.SOCLE?.admin : self.SOCLE?.admin || self.SOCLE?.droits?.includes(d));
// L’équipe voit le strict nécessaire ; les outils de gestion restent à l’administrateur.
const simple = () => !peut('admin');
// Dans l’historique, un administrateur garde l’export et l’annulation, même entré par la première page.
const chef = () => peut('admin') || !!self.SOCLE?.chef;
// Un écran, une tâche : Sortie montre Sortie et Retour, Entrée montre Entrée, Inventaire compte. L’administrateur a tout.
const geste = t => demo || (self.SOCLE?.admin ? true : { simple: 'SR', entree: 'E', chantier: 'S' }[self.SOCLE?.mode]?.includes(t)) || false, panierOuvert = () => geste('S') || geste('E');
const prepare = () => !demo && self.SOCLE?.mode === 'chantier';
const nomStock = () => prepare() ? 'Préparer' : simple() && geste('S') ? 'Sortie' : simple() && geste('E') ? 'Entrée' : 'Stock';
const wr = () => lecture ? ' disabled title="Votre accès est en lecture seule"' : '';

function jauge(r, id) {
  if (!r.regle) return '';
  const m = Math.max(r.cible, r.stock + r.encours, 1) * 1.04, p = x => Math.max(0, Math.min(100, x / m * 100)).toFixed(1) + '%';
  return `<span class="jg" role="img" aria-label="Stock ${qu(r.stock, id)}, sécurité ${nb(r.ss)}, point de commande ${nb(r.rop)}, niveau cible ${nb(r.cible)}, en commande ${nb(r.encours)}"><i class="z" style="width:${p(r.ss)}"></i><i class="o" style="width:${p(Math.max(0, r.stock) + r.encours)}"></i><i class="f" style="width:${p(r.stock)}"></i>${r.rop ? `<i class="t" style="left:${p(r.rop)}"></i>` : ''}</span>`;
}
const CLE = '<p class="cle"><span style="--c:var(--texte)">En stock</span><span style="--c:var(--bord)">Déjà commandé</span><span style="--c:var(--danger-fond)">Zone de sécurité</span><span style="--c:var(--danger)">Point de commande</span></p>';

/* ---------- Recherche : accents, ordre, numéro partiel et petite faute de frappe acceptés ---------- */
const plat = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let idx = {};
const texteArt = (i, par = '') => { if (idx.a !== D.articles || idx.f !== D.fournisseurs) idx = { a: D.articles, f: D.fournisseurs, t: {} }; const a = art(i); return idx.t[par + '|' + i] ??= par === 'lieu' ? serre(a.lieu || '') : plat((par === 'nom' ? [a.nom] : par === 'ref' ? [a.ref, a.refF] : [a.nom, a.ref, a.refF, a.lieu, a.cat, a.fab, nomF(a.four)]).join(' ')); };
// « tr2 d6 », « TR2D6 » et « TR2-D6 » désignent la même adresse.
const serre = x => plat(x).replace(/[^a-z0-9]/g, '');
const mots = q => plat(q).split(/\s+/).filter(Boolean);
const trouve = (i, q, par = '') => { const t = texteArt(i, par); return par === 'lieu' ? t.includes(serre(q)) : mots(q).every(w => t.includes(w)); };
// Un numéro lu sur la boîte, même sans « ART000 » : l’article exact passe en premier.
const exact = (i, q) => { const n = plat(art(i).ref || ''); return !!q && (n === plat(q) || (/^\d+$/.test(q) && n.replace(/^\D*0*/, '') === q.replace(/^0+/, ''))); };
// Nombre de lettres à changer entre un mot cherché et le début d’un mot de l’article.
function ecart(w, t) { let l = Array.from({ length: t.length + 1 }, (_, j) => j); for (let i = 1; i <= w.length; i++) { const n = [i]; for (let j = 1; j <= t.length; j++) n[j] = Math.min(l[j] + 1, n[j - 1] + 1, l[j - 1] + (w[i - 1] !== t[j - 1])); l = n; } return Math.min(...l); }
function proches(l, q, par) {
  const W = mots(q); if (!W.length) return []; const r = [];
  if (par === 'lieu') return r; for (const i of l) { const t = texteArt(i, par), T = t.split(/[^a-z0-9]+/); let s = 0; for (const w of W) { if (t.includes(w)) continue; const max = /\d/.test(w) || w.length < 4 ? 0 : w.length < 7 ? 1 : 2, e = max ? Math.min(...T.filter(x => x.length >= w.length - max).map(x => ecart(w, x.slice(0, w.length + max)))) : 9; if (e > max) { s = -1; break; } s += e; } if (s > 0) r.push([s, i]); }
  return r.sort((a, b) => a[0] - b[0] || tri(a[1], b[1])).slice(0, 20).map(x => x[1]);
}

/* ---------- Panier : gardé sur l’appareil jusqu’à validation ---------- */
let panier = {}, clePanier = '', errP = {}, fin = null, aConf = '';
const nP = () => Object.keys(panier).length;
// L’écran Entrée a son panier : une sortie en attente n’y apparaît pas.
const ecranP = () => self.SOCLE?.mode === 'entree' ? '.entree' : prepare() ? '.chantier' : '';
const litPanier = () => { clePanier = 'stock.panier.' + moi.id + ecranP(); try { panier = demo ? {} : JSON.parse(mem.get('localStorage', clePanier)) || {}; } catch { panier = {}; } chantier = demo ? '' : mem.get('localStorage', cleCh()) || ''; try { prepa = JSON.parse(mem.get('localStorage', cleP())) || {}; } catch { prepa = {}; } };
// Préparation en cours : id fixé une fois (un nouvel essai ne crée pas de doublon), endroit, ou « pour » : chantier déjà préparé à compléter.
let prepa = {}; const cleP = () => 'stock.prepa.' + moi.id, gardePrepa = o => { prepa = o; if (!demo) mem.set('localStorage', cleP(), JSON.stringify(o)); };
const pour = () => prepare() && P[prepa.pour]?.statut === 'attente' ? P[prepa.pour] : null;
const endroits = () => [...new Map(Object.values(P).sort((a, b) => a.d - b.d).map(p => [nomCh(p.lieu), p.lieu])).values()].reverse();
// Chantier des sorties du panier : facultatif, écrit une fois pour tout le panier.
let chantier = ''; const cleCh = () => 'stock.chantier.' + moi.id + ecranP();
const gardeCh = v => { chantier = v; if (!demo) mem.set('localStorage', cleCh(), v || null); };
// Même chantier malgré les majuscules et les accents ; mais « 12-3 » et « 123 » restent différents.
const nomCh = x => plat(x).trim().replace(/\s+/g, ' ');
// Du plus récent au plus ancien ; la première écriture trouvée sert pour toutes (« dupont » devient « Dupont »).
const chantiers = qui => { const o = {}; for (const m of mvts.filter(m => m.h && (!qui || m.u === qui) && !K.annules.has(m.id)).sort((a, b) => b.d - a.d)) o['_' + nomCh(m.h)] ||= m.h; return Object.values(o); };
const chantierDe = v => { const t = v.trim().replace(/\s+/g, ' ').slice(0, 60), x = nomCh(t); return (x && chantiers().find(c => nomCh(c) === x)) || t; };
const listeCh = () => `<datalist id="l-ch">${chantiers().slice(0, 200).map(c => `<option value="${esc(c)}">`).join('')}</datalist>`;
const listeEn = () => `<datalist id="l-en">${endroits().slice(0, 100).map(c => `<option value="${esc(c)}">`).join('')}</datalist>`;
const gardePanier = () => { if (!demo) mem.set('localStorage', clePanier, nP() ? JSON.stringify(panier) : null); };
function mets(i, q, t) { const x = panier[i] || {}; delete errP[i]; fin = null; if (q === 0) delete panier[i]; else panier[i] = { t: t || x.t || 'S', q, id: uid8(), n: x.n || Date.now() }; gardePanier(); }

/* ---------- Morceaux d’écran ---------- */
const AL = { rupture: 'Rupture', bientot: 'Bientôt en rupture' };
const delaiSu = a => a.delai != null || D.fournisseurs[a.four]?.delai != null, sansDelai = () => Object.keys(D.fournisseurs).filter(f => D.fournisseurs[f].delai == null && actifs().some(i => art(i).four === f));
const lien = i => '#article/' + encodeURIComponent(i);
const plaque = i => art(i).lieu ? `<span class="plaque">${svg('adresses')}<span class="cache">Adresse </span>${esc(art(i).lieu)}</span>` : '<span class="plaque non">Pas d’adresse</span>';
// Ce que la personne prend en plus de ce que le stock affiche : permis, mais signalé à qui tient le stock.
const surplus = (i, q) => Math.max(0, Calc.net(q - Math.max(K.R[i].stock, 0)));
const sortie = (i, q, r) => { const k = surplus(i, q); return { t: 'S', i, q: -q, r, ...(k ? { k, vu: true } : {}) }; };
const aVerifier = () => actifs().filter(i => K.R[i].verif).sort((a, b) => K.R[b].verif.d - K.R[a].verif.d);
const recit = m => `${esc(nomU(m.u))} en a sorti ${nb(-m.q)} alors que le stock affichait ${nb(Calc.net(-m.q - m.k))}. ${JOURS(m.d)}, ${heure(m.d)}.`;
const etAl = i => { const al = !simple() && Calc.alerte(K.R[i]); return (al ? `<span class="et ${al}">${AL[al]}</span>` : '') + (K.R[i].verif && peut('inventaire') ? '<span class="et bientot">À recompter</span>' : ''); };
// Ce qui attend un chantier n’est plus dans le stock : on le dit, pour que personne ne le recompte ni ne le cherche au rayon.
const somme = l => Calc.net(l.reduce((a, m) => a - m.q, 0));
const etAtt = i => K.attente[i] ? `<span class="et attente">${svg('chantier')}${nb(somme(K.attente[i]))} en attente chantier</span>` : '';
const numero = a => a.ref && a.ref !== a.nom ? `<span class="num">N° ${esc(a.ref)}</span>` : '';
// Types du panier : S sortie, E entrée, R retour de chantier (enregistré comme une entrée, motif « retour »).
const NOMT = { S: 'Sortie', E: 'Entrée', R: 'Retour de chantier' };
const nomT = t => prepare() && t === 'S' ? 'À préparer' : NOMT[t];
const compteur = (i, x) => { const e = esc(i); return `<span class="cpt" role="group" aria-label="${nomT(x.t)}, ${esc(art(i).nom)}"><b>${svg(x.t)}${nomT(x.t)}</b><button type="button" id="m-${e}" data-a="moins" data-i="${e}" aria-label="Un de moins">−</button><input id="q-${e}" data-pq="${e}" inputmode="decimal" autocomplete="off" aria-label="Quantité" value="${nv(x.q)}"${errP[i] ? ` aria-invalid="true" aria-describedby="ep-${e}"` : ''}><button type="button" id="k-${e}" data-a="encore" data-i="${e}" aria-label="Un de plus">+</button></span>`; };
const gestes = i => { const r = K.R[i], a = art(i), e = esc(i), x = panier[i]; if (!panierOuvert()) return ''; const bt = (t, id, c, mot, dit) => geste(t) ? `<button id="${id}-${e}" class="${c}" data-a="prendre" data-t="${t}" data-i="${e}" aria-label="${dit} de ${esc(a.nom)}"${wr()}>${svg(t)}${mot}</button>` : ''; return `<div class="es${!x && geste('S') && geste('E') ? ' trois' : ''}">${x ? compteur(i, x) : (prepare() ? bt('S', 's', 'so p', 'Ajouter', 'Ajouter au chantier, une pièce') : bt('S', 's', 'so p', 'Sortie', 'Sortie')) + bt('E', 'e', 'ent', 'Entrée', 'Entrée') + bt('R', 'r', 'rch', '<span>Retour chantier</span>', 'Retour de chantier')}</div>`; };
const ligneArt = (id, fin) => { const r = K.R[id], a = art(id); return `<li><a class="li" id="a-${esc(id)}" href="${lien(id)}"><span class="n">${esc(a.nom)}<small>${esc([a.lieu && 'Adresse ' + a.lieu, a.ref && 'N° ' + a.ref].filter(Boolean).join(' · '))}</small></span><span class="d"><span class="q">${qu(r.stock, id)}</span>${r.couv !== null && r.couv < 999 ? `<br><small>pour ${plur(Math.floor(r.couv), 'jour')}</small>` : ''}</span>${jauge(r, id)}${fin || `<span class="et ${r.etat}">${ETAT[r.etat]}</span>`}</a></li>`; };
// Écran principal : désignation, adresse, stock, puis Sortie ou Entrée en un geste.
const lignePrise = i => `<li class="pr${panier[i] ? ' pris' : ''}"><a class="ouvre" id="a-${esc(i)}" href="${lien(i)}"><span class="n">${esc(art(i).nom)}</span>${numero(art(i))}</a><div class="info">${plaque(i)}<span><small>Stock :</small> <span class="q${K.R[i].stock > 0 ? '' : ' zero'}">${qu(K.R[i].stock, i)}</span></span>${etAl(i)}${etAtt(i)}</div>${gestes(i)}</li>`;
// Les articles que cette personne sort souvent : inutile de les rechercher à chaque fois.
function habituels() { const n = {}, d = Date.now() - 90 * J; for (const m of mvts) if (m.t === 'S' && m.u === moi.id && m.d > d && !K.annules.has(m.id) && D.articles[m.i] && !art(m.i).archive) n[m.i] = (n[m.i] || 0) + 1; return Object.keys(n).filter(i => n[i] > 1).sort((a, b) => n[b] - n[a] || tri(a, b)).slice(0, 4); }

/* ---------- Vues : coquille fixe (champs) + corps redessiné ---------- */
/* Adresses : les anciennes viennent des articles, les nouvelles ont 4 parties et se créent d’avance. */
const PARTIES = ['Allée', 'Rack', 'Emplacement', 'Niveau'], creees = () => D.reglages.adresses?.l || {}, parAdr = (a, b) => a.localeCompare(b, 'fr', { numeric: true });
const adresses = () => { const o = {}; for (const c in creees()) if (creees()[c]) o[c] = []; for (const i of actifs()) if (art(i).lieu) (o[art(i).lieu] ||= []).push(i); return o; };
const detailAdr = c => creees()[c] ? c.split('-').map((x, k) => `${k ? PARTIES[k].toLowerCase() : PARTIES[k]} ${x}`).join(', ') : '';
const listeAdr = () => `<datalist id="l-adr">${Object.keys(adresses()).sort(parAdr).map(c => `<option value="${esc(c)}">`).join('')}</datalist>`;
const PAR = { '': ['Chercher', ''], nom: ['Chercher un nom', 'vanne'], ref: ['Chercher un numéro', '10186'], lieu: ['Chercher une adresse', ''] };
// L’exemple est une adresse du stock : la recopier donne toujours un résultat.
const exAdr = () => { const l = Object.keys(adresses()).filter(c => adresses()[c].length && /\W/.test(c)).sort(parAdr); return l[l.length >> 1] || ''; };
// Adresse inconnue : proposer ses voisines, du même début.
const voisines = (q, champ) => { const x = serre(q), A = adresses(), L = Object.keys(A).filter(c => A[c].length); for (let n = x.length - 1; n > 1; n--) { const l = L.filter(c => serre(c).startsWith(x.slice(0, n))).sort(parAdr).slice(0, 8); if (l.length) return /\d/.test(x) ? `<p><strong>Adresses proches :</strong></p><div class="act">${l.map(c => `<button type="button" data-a="voisine" data-f="${champ}" data-k="${esc(c)}">${svg('adresses')}${esc(c)}</button>`).join('')}</div>` : ''; } return ''; };
// Le même ordre sert à la liste et au papier ; les cases vides vont à la fin.
const ORDRE = { nom: 'Nom', ref: 'Numéro', lieu: 'Adresse' };
const range = k => k === 'valeur' ? (a, b) => K.R[b].valeur - K.R[a].valeur : k === 'nom' ? tri : (a, b) => parAdr(art(a)[k] || '~', art(b)[k] || '~') || tri(a, b);
const optTri = () => Object.entries({ ...ORDRE, ...(simple() ? {} : { valeur: 'Valeur' }) }).map(([k, t]) => `<option value="${k}"${filtre.tri === k ? ' selected' : ''}>${t}</option>`).join('');
const etiq = () => { const x = filtre.par === 'lieu' ? exAdr() : PAR[filtre.par][1]; return PAR[filtre.par][0] + (x ? `<small>Exemple : ${esc(x)}</small>` : ''); };
const LOT = 50, filtre = { par: '', ad: '', iq: '', iv: '', tri: 'nom', q: '', al: '', etat: '', jt: '', ju: '', jq: '', jd: '', jj: '', jn: 60, pt: 'attente', n: LOT };
const vide = (t, p, b = '', h = 'h2') => `<div class="vide"><${h}>${t}</${h}><p>${p}</p>${b ? `<div class="act">${b}</div>` : ''}</div>`;
const titre = (t, act = '', sous = '') => `<div class="titre"><div><h1 tabindex="-1">${t}</h1>${sous ? `<p class="s">${sous}</p>` : ''}</div>${act ? `<div class="act">${act}</div>` : ''}</div>`;
const optF = v => `<option value="">Sans fournisseur</option>` + Object.keys(D.fournisseurs).sort((a, b) => nomF(a).localeCompare(nomF(b), 'fr')).map(f => `<option value="${esc(f)}"${f === v ? ' selected' : ''}>${esc(nomF(f))}</option>`).join('');
const plusLoin = (t, h) => `<details id="d-${plat(t).replace(/\W+/g, '-')}"><summary>${t}</summary>${h}</details>`;
const JOURS = t => { const n = Calc.jour(Date.now()) - Calc.jour(t); return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Hier' : new Date(t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(/^./, x => x.toUpperCase()); };
const heure = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const SOC = (k, t, c = '') => `<button type="button" id="b-${k.toLowerCase()}" class="${c}" data-a="socle" data-k="${k}">${t}</button>`;
/* Inventaire : on part de l’adresse, on écrit ce qu’on voit. L’écart fait l’entrée ou la sortie. */
const compte = {}, ecritLe = {};
const ecartInv = i => { const q = compte[i], r = K.R[i].stock; return q === undefined || q === null || q === r ? '' : `→ ${nb(q)}`; };
const ligneInv = i => { const e = esc(i), a = art(i), r = K.R[i], q = compte[i] === undefined ? r.stock : compte[i], vu = ecritLe[i]; return `<li class="iv"><div><a class="ouvre" id="a-${e}" href="${lien(i)}"><span class="n">${esc(a.nom)}</span>${numero(a)}</a><span class="etat"><small>Stock :</small> <strong class="q">${qu(r.stock, i)}</strong> <span class="q vers" id="ix-${e}">${ecartInv(i)}</span>${r.verif ? '<span class="et bientot">À recompter</span>' : ''}${K.attente[i] ? `<span class="s">${etAtt(i)} Déjà sorti : ne le comptez pas.</span>` : ''}${vu && !r.verif ? `<span class="vu"><span class="et ok">${svg('oui')}Compté</span>${vu.id ? `<button class="l" id="iz-${e}" data-a="ivannule" data-i="${e}" aria-label="Annuler le comptage de ${esc(a.nom)}"${wr()}>Annuler</button>` : ''}</span>` : ''}</span></div>
<div class="cpt" role="group" aria-label="Quantité comptée, ${esc(a.nom)}"><b>Je vois</b><button type="button" id="im-${e}" data-a="ivpas" data-n="-1" data-i="${e}" aria-label="Un de moins">−</button><input id="iq-${e}" data-iv="${e}" inputmode="decimal" autocomplete="off" aria-label="Quantité comptée" value="${nv(q)}"><button type="button" id="ip-${e}" data-a="ivpas" data-n="1" data-i="${e}" aria-label="Un de plus">+</button></div>
<button class="p ok" id="ib-${e}" data-a="compter" data-i="${e}" aria-label="OK, ${esc(a.nom)}"${wr()}>${svg('oui')}OK</button><button class="ad" id="il-${e}" data-a="lieu" data-i="${e}" aria-label="Changer l’adresse de ${esc(a.nom)}"${wr()}>${svg('adresses')}Changer l’adresse</button></li>`; };
const majInv = i => { const x = document.getElementById('ix-' + i); if (x) x.textContent = ecartInv(i); };
const lienP = id => '#chantiers/' + encodeURIComponent(id), plaqueP = p => `<span class="plaque">${svg('adresses')}<span class="cache">Rangé ici : </span>${esc(p.lieu)}</span>`;
const quand = t => `${JOURS(t).replace(/^(Hier|Aujourd)/, x => x.toLowerCase())}, ${heure(t)}`;
const VUES = {
  chantiers: { nom: 'Chantiers préparés', court: 'Chantiers', get o() { return prepare() ? .4 : 2.5; }, corps(id) {
    const p = P[id];
    if (id) {
      const ret = '<a class="retour" href="#chantiers">‹ Chantiers préparés</a>'; if (!p) return ret + vide('Chantier introuvable', 'La préparation a peut-être été enlevée.', '', 'h1');
      const att = p.statut === 'attente', L = [...p.l].sort((a, b) => tri(a.i, b.i)), c = aConf === 'prep';
      return `${ret}<div class="fiche"><div><h1 tabindex="-1">${esc(p.h)}</h1><p class="s">Préparé par ${esc(nomU(p.u))}, ${quand(p.d)}</p></div>
<div class="pan fiche"><div class="ou">${att ? `<small>Le matériel est rangé ici</small>${plaqueP(p)}` : `<p><strong>${p.statut === 'pris' ? 'Départ chantier' : 'Préparation annulée'}</strong> par ${esc(nomU(p.pu))}, ${quand(p.pd)}.</p>`}</div>${att ? `<span class="et attente">${svg('chantier')}En attente chantier</span>` : ''}</div>
${att && L.length ? `<button class="p grandp" data-a="preppris" data-id="${esc(id)}"${wr()}>${svg('S')}Départ chantier</button><p class="s">Touchez quand tout le matériel est prêt et part sur le chantier.</p>` : ''}
<div class="pan"><h2>${plur(L.length, 'article')}</h2><ul>${L.map(m => `<li class="lp"><div><span class="n">${esc(art(m.i).nom)}</span>${numero(art(m.i))}</div><strong class="q">${qu(-m.q, m.i)}</strong>${att ? `<button type="button" id="x-${esc(m.id)}" class="${aConf === m.id ? 'd' : 'l'}" data-a="prepmoins" data-id="${esc(m.id)}"${aConf === m.id ? '' : ` aria-label="Retirer ${esc(art(m.i).nom)}"`}${wr()}>${aConf === m.id ? 'Oui, remettre en stock' : 'Retirer'}</button>` : ''}</li>`).join('') || '<li class="s">Aucun article. Ajoutez-en, ou annulez la préparation.</li>'}</ul></div>
<div class="act">${att ? `<button data-a="prepplus" data-id="${esc(id)}"${wr()}>Ajouter un article</button><button data-a="endroit" data-id="${esc(id)}"${wr()}>${svg('adresses')}Changer l’endroit</button><button class="${c ? 'd' : 'l'}" id="prepnon" data-a="prepnon" data-id="${esc(id)}"${wr()}>${c ? 'Oui, tout remettre en stock' : 'Annuler la préparation'}</button>` : p.statut === 'pris' ? `<button data-a="prepattente" data-id="${esc(id)}"${wr()}>Remettre en attente</button>` : ''}</div></div>`;
    }
    const T = Object.values(P), A = T.filter(p => p.statut === 'attente').sort((a, b) => b.d - a.d), dep = T.filter(p => p.statut === 'pris').sort((a, b) => b.pd - a.pd), part = filtre.pt === 'pris', l = part ? dep : A;
    const li = p => `<li><a class="li prep" id="p-${esc(p.id)}" href="${lienP(p.id)}"><span class="n">${esc(p.h)}</span>${part ? '' : plaqueP(p)}<small>${plur(p.l.length, 'article')}. ${part ? `Départ : ${esc(nomU(p.pu))}, ${quand(p.pd)}` : `Préparé par ${esc(nomU(p.u))}, ${quand(p.d)}`}</small></a></li>`;
    return `${titre('Chantiers préparés')}<button class="p grandp" data-a="prepneuf"${wr()}>Préparer un chantier</button><div class="puces onglets" role="group" aria-label="Chantiers à voir">${[['attente', 'En attente', A], ['pris', 'Départ chantier', dep]].map(([k, t, x]) => `<button type="button" id="pt-${k}" data-a="onglet" data-k="${k}" aria-pressed="${(k === 'pris') === part}">${svg(k === 'pris' ? 'S' : 'chantier')}${t} ${nb(x.length)}</button>`).join('')}</div>${l.length ? `<div class="pan"><ul>${l.slice(0, 60).map(li).join('')}</ul></div>${l.length > 60 ? '<p class="s">Les plus anciens sont dans l’historique.</p>' : ''}` : part ? vide('Aucun départ chantier', 'Ouvrez un chantier en attente, puis touchez « Départ chantier ».') : vide('Aucun matériel en attente', 'Quand un chantier est préparé, il apparaît ici avec l’endroit où le matériel est rangé.')}`; } },

  inventaire: { nom: 'Inventaire', o: .5, si: 'inventaire', coque: () => `${titre('Inventaire')}
<div class="cherche"><label for="iq">Chercher${exAdr() ? `<small>Exemple : ${esc(exAdr())}</small>` : ''}<input id="iq" type="search" data-f="iq" autocomplete="off" enterkeyhint="search" value="${esc(filtre.iq)}"></label></div><p id="ivs" class="cache" role="status"></p><div id="corps"></div>`,
    corps() {
      const q = filtre.iq.trim(), av = aVerifier(), base = filtre.iv ? actifs().filter(i => K.R[i].verif || ecritLe[i]) : actifs(), deb = serre(q);
      // L’adresse d’abord : « TR2-D6 » montre ce rayon, pas un article dont le nom y ressemble.
      const parLieu = q ? base.filter(i => texteArt(i, 'lieu').startsWith(deb)) : base, l = (deb && parLieu.length ? parLieu : base.filter(i => trouve(i, q))).sort((a, b) => parAdr(art(a).lieu || '~', art(b).lieu || '~') || tri(a, b));
      const p = av.length || filtre.iv ? `<div class="puces"><button data-a="ivf" data-k="" aria-pressed="${!filtre.iv}">Tous</button><button data-a="ivf" data-k="1" aria-pressed="${!!filtre.iv}">À recompter ${nb(av.length)}</button></div>` : '';
      if (!l.length) return p + (q ? vide(`Rien pour « ${esc(q)} »`, 'Essayez le début de l’adresse, ou un mot du nom.', voisines(q, 'iq')) : filtre.iv ? vide('Rien à recompter', 'Tout est à jour.') : vide('Aucun article', 'Ajoutez d’abord des articles.'));
      let h = '', d = null; for (const i of l.slice(0, filtre.n)) { const c = art(i).lieu || ''; if (c !== d) { h += `${d === null ? '' : '</ul></section>'}<section class="pan rayon"><h2>${plaque(i)}</h2>${detailAdr(c) ? `<p class="s">${esc(detailAdr(c))}</p>` : ''}<ul>`; d = c; } h += ligneInv(i); }
      return `${p}<p class="s" role="status">${plur(l.length, 'article')}</p>${h}</ul></section>${l.length > filtre.n ? `<button data-a="suite">Afficher ${nb(Math.min(LOT, l.length - filtre.n))} articles de plus</button>` : ''}`; } },

  articles: { nom: 'Stock', o: 1, coque: () => `${titre(nomStock(), peut('article') ? `<div class="act adm"><button data-a="importer"${wr()}>Importer un fichier</button><button data-a="exporter">Exporter vers Excel</button><button data-a="article"${wr()}>Ajouter un article</button></div>` : '')}
<div class="par" role="group" aria-label="Chercher par">${[['nom', 'Nom'], ['ref', 'Numéro'], ['lieu', 'Adresse']].map(([k, t]) => `<button type="button" data-a="par" data-k="${k}" aria-pressed="${filtre.par === k}">${k === 'lieu' ? svg('adresses') : ''}${t}</button>`).join('')}</div>
<div class="cherche"><label for="fq"><span id="lfq">${etiq()}</span><input id="fq" type="search" data-f="q" autocomplete="off" enterkeyhint="search" value="${esc(filtre.q)}"></label></div>
<div id="puces" class="puces"${simple() ? ' hidden' : ''} role="group" aria-label="Filtrer par alerte"></div>${peut('commande') || peut('article') ? `<div class="outils adm"><label for="fe">État<select id="fe" data-f="etat"><option value="">Tous</option>${GRAV.map(e => `<option value="${e}"${filtre.etat === e ? ' selected' : ''}>${ETAT[e]}</option>`).join('')}<option value="archive"${filtre.etat === 'archive' ? ' selected' : ''}>Archivés</option></select></label></div>` : ''}<div class="rang"><label for="fo">Ranger par<select id="fo" data-f="tri">${optTri()}</select></label><button type="button" data-a="imprimer">${svg('papier')}Imprimer</button></div><p id="compte" class="s" role="status"></p><div id="corps"></div>`,
    corps() {
      const nal = { rupture: 0, bientot: 0 }; for (const i of actifs()) { const x = Calc.alerte(K.R[i]); if (x) nal[x]++; }
      const pu = [['', 'Tous'], ['rupture', 'Rupture ' + nb(nal.rupture)], ['bientot', 'Bientôt en rupture ' + nb(nal.bientot)], ...(filtre.al === 'recompter' || (peut('inventaire') && aVerifier().length) ? [['recompter', 'À recompter ' + nb(aVerifier().length)]] : [])].map(([k, t]) => `<button type="button" data-a="puce" data-k="${k}" aria-pressed="${filtre.al === k}">${t}</button>`).join(''), zp = $('#puces');
      if (zp.dataset.h !== pu) { const f = zp.contains(document.activeElement) && document.activeElement.dataset.k; zp.innerHTML = zp.dataset.h = pu; if (f !== false) zp.querySelector(`[data-k="${f}"]`)?.focus(); }
      const dis = t => { const c = $('#compte'); if (c.textContent !== t) c.textContent = t; };
      if (!Object.keys(D.articles).length) { dis(''); return vide('Aucun article', 'Les articles ajoutés par l’administrateur apparaîtront ici.'); }
      const q = filtre.q.trim().toLowerCase(), e = filtre.etat, src = e === 'archive' ? Object.keys(D.articles).filter(i => D.articles[i].archive) : actifs();
      const garde = src.filter(i => (!filtre.al || (filtre.al === 'recompter' ? K.R[i].verif : Calc.alerte(K.R[i]) === filtre.al)) && (!e || e === 'archive' || K.R[i].etat === e || (e === 'commander' && K.R[i].acmd > 0) || (e === 'dormant' && K.R[i].dormant)));
      const l = garde.filter(i => !q || trouve(i, q, filtre.par)).sort((a, b) => (q && filtre.par !== 'lieu' ? exact(b, q) - exact(a, q) : 0) || range(filtre.tri)(a, b));
      const liste = x => `<div class="pan"><ul>${x.map(lignePrise).join('')}</ul></div>`, filtres = filtre.al || e;
      const efface = `${q && ['', 'lieu'].includes(filtre.par) ? voisines(q, 'fq') : ''}${q && filtre.par ? '<button data-a="partout">Chercher partout</button>' : ''}${q ? '<button data-a="effaceq">Effacer la recherche</button>' : ''}${filtres ? '<button data-a="effacef">Enlever les filtres</button>' : ''}`;
      if (!l.length) {
        const p = q ? proches(garde, q, filtre.par) : []; dis(p.length ? `Aucun résultat exact pour « ${filtre.q.trim()} ». Articles proches :` : 'Aucun article');
        return p.length ? liste(p) : filtre.al === 'recompter' && !q ? vide('Rien à recompter', 'Un article arrive ici quand quelqu’un en sort plus que le stock n’en affiche.', efface) : filtre.al && !q ? vide(filtre.al === 'rupture' ? 'Aucune rupture' : 'Rien à signaler', 'L’alerte se calcule toute seule d’après les sorties. Il faut au moins 7 jours de suivi.', efface) : vide(q ? `Aucun article pour « ${esc(filtre.q.trim())} »` : 'Aucun article avec ces filtres', q ? filtre.par ? 'Cherchez partout, ou essayez un autre mot.' : 'Essayez un seul mot, ou le numéro écrit sur la boîte.' : 'Enlevez un filtre pour voir les autres.', efface);
      }
      dis(plur(l.length, 'article') + (filtres ? ' avec les filtres choisis' : ''));
      const h = q || filtres || filtre.par || filtre.tri !== 'nom' || !geste('S') ? [] : habituels(), reste = h.length ? l.filter(i => !h.includes(i)) : l;
      return `${h.length ? `<h2 class="jour">Vos articles</h2>${liste(h)}<h2 class="jour">Tous les autres</h2>` : ''}${liste(reste.slice(0, filtre.n))}${reste.length > filtre.n ? `<button data-a="suite">Afficher ${nb(Math.min(LOT, reste.length - filtre.n))} articles de plus</button>` : ''}`; } },

  article: { nom: 'Article', de: 'articles', corps(i) {
    const x = D.articles[i], r = K.R[i], ret = '<a class="retour" href="#articles" data-a="retour">‹ Retour</a>'; if (!x || !r) return ret + vide('Article introuvable', 'Il a peut-être été supprimé.', '', 'h1');
    const l = mvts.filter(m => m.i === i && m.t !== 'X').sort((p, q) => q.d - p.d), gere = peut('commande') || peut('article'), cd = Object.values(K.O).filter(o => o.ouverte && o.lignes.some(z => z.i === i && z.reste));
    const autres = simple() ? `${peut('inventaire') ? `<button data-a="vacompter" data-i="${esc(i)}">${svg('inventaire')}Compter</button>` : ''}${peut('adresse') ? `<button data-a="lieu" data-i="${esc(i)}"${wr()}>${svg('adresses')}Changer l’adresse</button>` : ''}` : `${peut('inventaire') ? `<button data-a="mouvement" data-i="${esc(i)}" data-t="I"${wr()}>Corriger le stock</button>` : ''}${peut('entree') ? `<button data-a="mouvement" data-i="${esc(i)}" data-t="S"${wr()}>Déclarer une perte</button>` : ''}${peut('adresse') ? `<button data-a="lieu" data-i="${esc(i)}"${wr()}>Changer l’adresse</button>` : ''}${peut('article') ? `<button data-a="article" data-id="${esc(i)}"${wr()}>Modifier l’article</button>` : ''}`;
    return `${ret}<div class="fiche"><div><h1 tabindex="-1">${esc(x.nom)}</h1>${numero(x)}</div>
<div class="pan fiche"><div class="deux"><div>${x.lieu ? `<small>Adresse</small><span class="plaque">${svg('adresses')}${esc(x.lieu)}</span>` : plaque(i)}${detailAdr(x.lieu || '') ? `<small>${esc(detailAdr(x.lieu))}</small>` : ''}</div><div><small>Stock</small><span class="grand q${r.stock > 0 ? '' : ' zero'}">${qu(r.stock, i)}</span></div></div>${etAl(i)}${K.attente[i] ? `<div class="avis"><strong>${nb(somme(K.attente[i]))} en attente chantier</strong>, déjà sorti du stock :<ul>${K.attente[i].map(m => `<li><a href="${lienP(m.g)}">${esc(P[m.g].h)}</a> : ${qu(-m.q, i)}, rangé ${esc(P[m.g].lieu)}</li>`).join('')}</ul></div>` : ''}${gestes(i)}${r.verif && peut('inventaire') ? `<p class="avis"><strong>À recompter.</strong> ${recit(r.verif)}</p>` : ''}</div>
${autres ? `<div class="act">${autres}</div>` : ''}${cd.map(o => `<button data-a="commande" data-id="${esc(o.id)}">Voir la commande ${esc(D.commandes[o.id].num)}</button>`).join('')}
${gere ? `<div class="pan"><h2>Approvisionnement</h2>${r.regle ? `<div style="margin-top:16px">${jauge(r, i)}${CLE}</div>` : ''}<p style="margin-block:16px">${r.acmd ? `<strong>À commander : ${qu(r.acmd, i)}.</strong> ` : ''}${r.d > 0 ? `Besoin : ${nb(r.d * 7, 1)} par semaine, ${nb(r.d * 30, 1)} par mois. ` : x.mode === 'manuel' ? 'Seuils fixés à la main.' : 'Pas encore de seuils : ils se calculent tout seuls quand l’article est sorti assez souvent.'}</p><p style="margin-block:16px">Délai de livraison : <strong>${plur(r.L, 'jour')}</strong>${delaiSu(x) ? '' : ' (pas encore renseigné)'}.<br>Conditionnement : <strong>${x.lot > 0 ? 'par ' + nb(x.lot) : 'à l’unité'}</strong>${x.lot > 0 ? '' : ' (pas encore renseigné)'}.</p>${peut('article') ? `<button data-a="appro" data-i="${esc(i)}"${wr()}>Modifier le délai et le conditionnement</button>` : ''}
${plusLoin('Voir les chiffres', `<dl class="ch"><div><dt>Fournisseur</dt><dd>${esc(nomF(x.four))}</dd></div><div><dt>Sécurité</dt><dd>${nb(r.ss)}</dd></div><div><dt>Point de commande</dt><dd>${nb(r.rop)}</dd></div><div><dt>Niveau cible</dt><dd>${nb(r.cible)}</dd></div><div><dt>Déjà commandé</dt><dd>${nb(r.encours)}</dd></div><div><dt>Réservé</dt><dd>${nb(r.reserve)}</dd></div><div><dt>Coût moyen</dt><dd>${eur(r.pmp)}</dd></div><div><dt>Valeur</dt><dd>${eur(r.valeur)}</dd></div><div><dt>Classe</dt><dd>${r.abc}</dd></div></dl><p class="s">${r.source === 'historique' ? `Calculé sur ${plur(r.jours, 'jour')}, dont ${nb(r.sorties)} avec une sortie.` : r.source ? 'Calculé d’après votre estimation, en attendant assez de sorties.' : x.mode === 'manuel' ? 'Seuils fixés à la main.' : 'Pas assez de sorties pour calculer un seuil.'} Classe d’après ${{ sorties: 'le nombre de jours de sortie, car les prix manquent', conso: 'la valeur consommée', stock: 'la valeur en stock' }[K.base]}.</p>${x.refF || x.fab || x.cat || x.dachat || x.hors || x.pcat ? `<p class="s">${esc([x.refF && 'Référence fournisseur : ' + x.refF, x.fab, x.cat, x.dachat && 'Dernier achat : ' + dj(x.dachat), x.hors && 'Hors magasin : ' + nb(x.hors), x.pcat && 'Prix catalogue : ' + eur(x.pcat)].filter(Boolean).join(' · '))}</p>` : ''}`)}
${r.regle && x.mode !== 'manuel' ? plusLoin('Voir le calcul', `<p>Demande : ${nb(r.d)} par jour (${r.source === 'historique' ? 'sorties des ' + r.jours + ' derniers jours' : 'votre estimation'}), écart-type ${nb(r.sd)}. Délai : ${plur(r.L, 'jour')}, plus ou moins ${nb(r.eL)}${r.rv ? ', et ' + nb(r.rv) + ' jours entre deux commandes' : ''}. Service visé : ${nb(r.svc)} %, soit z = ${nb(r.z, 3)}.</p><p>Sécurité = ${nb(r.z, 3)} × √(${nb(r.L + r.rv)} × ${nb(r.sd)}² + ${nb(r.d)}² × ${nb(r.eL)}²) = ${nb(r.ss)}, arrondi au-dessus.</p>`) : ''}</div>` : ''}
${simple() ? '' : `<div class="pan"><h2>Derniers mouvements</h2><ul>${l.slice(0, 8).map(m => ligneMvt(m)).join('') || '<li class="s">Aucun mouvement pour l’instant.</li>'}</ul>${l.length > 8 ? `<button class="l" data-a="histo" data-i="${esc(i)}">Voir tout l’historique</button>` : ''}</div>`}</div>`; } },

  panier: { nom: 'Panier', o: 2, corps() {
    if (fin) return `<div class="fait">${svg('oui')}<h1 tabindex="-1">${fin.annule ? 'Tout est annulé' : fin.ajout ? 'C’est ajouté au chantier' : fin.p ? 'Le matériel est en attente' : 'C’est enregistré'}</h1></div>${fin.annule ? '' : `<div class="pan">${fin.h ? `<p class="chant"><span>${svg('chantier')}Chantier : <strong>${esc(fin.h)}</strong></span></p>` : ''}${fin.p && P[fin.p] ? `<p class="chant">Rangé ici : ${plaqueP(P[fin.p])}</p>${fin.ajout ? `<p>Ce chantier a maintenant ${plur(P[fin.p].l.length, 'article')}. Vous venez d’ajouter :</p>` : ''}` : ''}<ul>${fin.l.map(x => `<li><div class="li"><span class="n">${esc(art(x.i).nom)}<small>${fin.p ? 'Préparé' : NOMT[x.t]} : ${qu(x.q, x.i)}${x.k ? '. Le responsable est prévenu' : ''}</small></span><span class="d"><small>Stock</small><br><span class="q">${qu(K.R[x.i].stock, x.i)}</span></span></div></li>`).join('')}</ul></div>`}${fin.p && !fin.annule && P[fin.p]?.statut === 'attente' ? `<div class="suite"><button class="p grandp" data-a="preppris" data-id="${esc(fin.p)}"${wr()}>${svg('S')}Départ chantier</button><p class="s">Tout est prêt et le matériel part maintenant.</p><button class="grandp" data-a="prepplus" data-id="${esc(fin.p)}"${wr()}>Ajouter d’autres articles</button><a class="btn grandp" href="#chantiers">Laisser en attente</a><button class="l" data-a="annulefin">${fin.ajout ? 'Annuler cet ajout' : 'Annuler la préparation'}</button></div>` : `<div class="act"><a class="btn p" href="#${fin.p ? 'chantiers' : 'articles'}">${fin.p ? 'Voir les chantiers' : 'Continuer'}</a>${fin.annule ? '' : '<button data-a="annulefin">Annuler</button>'}</div>`}`;
    const L = Object.keys(panier).filter(i => K.R[i]).sort((a, b) => (art(a).lieu || '~').localeCompare(art(b).lieu || '~', 'fr', { numeric: true })), S = L.filter(i => panier[i].t === 'S'), E = L.filter(i => panier[i].t === 'E'), T = L.filter(i => panier[i].t === 'R');
    if (!L.length) return titre('Panier') + vide('Le panier est vide', 'Cherchez un article, puis touchez « ' + (prepare() ? 'Ajouter' : geste('S') ? 'Sortie' : 'Entrée') + ' ».', '<a class="btn p" href="#articles">Chercher un article</a>');
    const bloc = (t, l) => l.length ? `<div class="pan">${[S, E, T].filter(x => x.length).length > 1 ? `<h2>${t}</h2>` : ''}<ul>${l.map(i => `<li class="lp"><div><span class="n">${esc(art(i).nom)}</span>${plaque(i)}<small>Stock : ${qu(K.R[i].stock, i)}</small></div>${compteur(i, panier[i])}<button type="button" class="l" data-a="oter" data-i="${esc(i)}" aria-label="Retirer ${esc(art(i).nom)}">Retirer</button>${errP[i] ? `<p class="err" id="ep-${esc(i)}">${esc(errP[i])}</p>${panier[i].q > 0 ? `<button type="button" data-a="confirme" data-i="${esc(i)}">Oui, ${nb(panier[i].q)}</button>` : ''}` : panier[i].t === 'S' && surplus(i, panier[i].q || 0) ? `<p class="avis">Stock : ${nb(K.R[i].stock)}. Vous pouvez valider. Le responsable sera prévenu.</p>` : ''}</li>`).join('')}</ul></div>` : '';
    const pr = pour(), E4 = endroits().slice(0, 4);
    return `<form data-s="panier" novalidate>${titre('Panier')}${bloc('Sorties', S)}${bloc('Retours de chantier', T)}${bloc('Entrées', E)}${pr ? `<div class="pan chant"><p>${svg('chantier')} Ajouter à <strong>${esc(pr.h)}</strong></p><p>Rangé ici : ${plaqueP(pr)}</p><button type="button" class="l" data-a="prepautre">Plutôt un autre chantier</button></div>` : S.length || T.length ? `<div class="pan chant"><label for="ch"><span>${svg('chantier')}Chantier</span><small>Nom ou numéro</small><input id="ch" list="l-ch" maxlength="60" autocomplete="off" enterkeyhint="done" value="${esc(chantier)}"></label>${listeCh()}${chantiers(moi.id).length ? `<div class="puces" role="group" aria-label="Mes derniers chantiers">${chantiers(moi.id).slice(0, 4).map(c => `<button type="button" data-a="chantier" data-k="${esc(c)}" aria-pressed="${nomCh(c) === nomCh(chantier)}">${esc(c)}</button>`).join('')}</div>` : ''}${prepare() ? `<label for="en"><span>${svg('adresses')}Où rangez-vous le matériel ?</span><small>Exemple : étagère 3, palette B</small><input id="en" list="l-en" maxlength="60" autocomplete="off" enterkeyhint="done" value="${esc(prepa.lieu || '')}"></label>${listeEn()}${E4.length ? `<div class="puces" role="group" aria-label="Derniers endroits">${E4.map(c => `<button type="button" data-a="lieuprep" data-k="${esc(c)}" aria-pressed="${nomCh(c) === nomCh(prepa.lieu || '')}">${esc(c)}</button>`).join('')}</div>` : ''}` : ''}</div>` : ''}<div class="valide"><p class="err g" role="alert"></p><button class="p"${wr()}>${svg('oui')}${prepare() ? pr ? 'Ajouter à ce chantier' : 'Valider la préparation' : 'Valider'}</button></div></form>`; } },

  accueil: { nom: 'À faire', o: 3, si: 'commande', corps() {
    const ids = actifs(); if (!ids.length) return titre('Votre stock est vide') + vide('Ajoutez vos premiers articles', 'Un par un, ou d’un coup depuis un fichier Excel.', `${peut('article') ? `<button class="p" data-a="importer"${wr()}>Importer un fichier</button><button data-a="article"${wr()}>Ajouter un article</button>` : ''}${peut('admin') && !demo ? SOC('sauvegarde', 'Charger une sauvegarde') : ''}${demo ? '' : '<button class="l" data-a="demo">Voir un exemple rempli</button>'}`);
    const R = K.R, cmd = ids.filter(i => R[i].acmd > 0), par = {}, g = i => GRAV.indexOf(R[i].etat);
    for (const i of cmd) (par[art(i).four && D.fournisseurs[art(i).four] ? art(i).four : ''] ||= []).push(i);
    const neg = ids.filter(i => R[i].stock < 0), ret = Object.values(K.O).filter(o => o.retard), cpt = ids.filter(i => R[i].acompter), att = ids.filter(i => !R[i].acmd && R[i].encours > 0 && R[i].stock <= R[i].ss), reg = ids.filter(i => !R[i].regle), imm = ids.filter(i => R[i].dormant || R[i].etat === 'surstock');
    const dix = l => `<ul>${l.sort((a, b) => g(a) - g(b) || R[b].valeur - R[a].valeur || tri(a, b)).slice(0, 10).map(i => ligneArt(i)).join('')}</ul>${l.length > 10 ? `<p class="s">Et ${nb(l.length - 10)} autres.</p>` : ''}`, bloc = (t, l, p) => l.length ? `<section><h2>${t}</h2><div class="pan"><p class="s">${p}</p>${dix(l)}</div></section>` : '', n = k => ids.filter(i => Calc.alerte(R[i]) === k).length;
    const sv = D.reglages.sauvegarde?.d, vieille = !demo && !SOCLE.fichier && peut('admin') && mvts.length && !(sv > Date.now() - 30 * Calc.JOUR), sd = sansDelai(), tard = [vieille && plusLoin('Sauvegarde à faire', `<p>${sv ? 'La dernière date du ' + dj(sv) + '.' : 'Aucune sauvegarde n’a encore été faite.'} Gardez une copie hors de l’application, une fois par mois.</p>${SOC('sauvegarde', 'Ouvrir la sauvegarde')}`), sd.length && peut('article') && plusLoin(`Délais à renseigner : ${plur(sd.length, 'fournisseur')}`, `<p>En attendant, l’application compte ${plur(K.conf.delai, 'jour')}. Remplissez ceux que vous connaissez, les autres plus tard.</p><button data-a="delais"${wr()}>Remplir les délais</button>`), cpt.length && plusLoin(`À compter : ${plur(cpt.length, 'article')}`, `<p class="s">Le dernier comptage est ancien. Ouvrez l’article, puis « Corriger le stock ».</p>${dix(cpt)}`), reg.length && plusLoin(`Sans seuil d’alerte : ${plur(reg.length, 'article')}`, `<p>Le calcul démarre tout seul quand l’article est sorti assez souvent : 3 jours de sortie en 28 jours. Avant, il se tromperait. Pour aller plus vite, estimez les consommations.</p><button data-a="seuils"${wr()}>Estimer les consommations</button>`), imm.length && plusLoin(`Argent immobilisé : ${eur(imm.reduce((a, i) => a + R[i].valeur, 0))}`, `<p class="s">Aucune sortie depuis 90 jours, aucun achat depuis 2 ans, ou bien plus que le niveau cible.</p>${dix(imm)}`)].filter(Boolean);
    return `${titre('À faire')}<div class="puces"><button data-a="voir" data-k="rupture">Rupture ${nb(n('rupture'))}</button><button data-a="voir" data-k="bientot">Bientôt en rupture ${nb(n('bientot'))}</button>${aVerifier().length ? `<button data-a="voir" data-k="recompter">À recompter ${nb(aVerifier().length)}</button>` : ''}</div>
${cmd.length ? `<section><h2>À commander : ${plur(cmd.length, 'article')}</h2>${Object.keys(par).sort((a, b) => Math.min(...par[a].map(g)) - Math.min(...par[b].map(g))).map(f => {
  const br = Object.keys(D.commandes).find(c => D.commandes[c].statut === 'brouillon' && (D.commandes[c].four || '') === f), mt = par[f].reduce((a, i) => a + R[i].acmd * (R[i].pmp || 0), 0);
  return `<div class="pan"><header><h3>${esc(nomF(f))}${mt ? `<br><small>${eur(mt)}</small>` : ''}</h3><button class="p" id="p-${esc(f)}" data-a="preparer" data-f="${esc(f)}" aria-label="${br ? 'Compléter' : 'Préparer'} la commande ${esc(nomF(f))}"${wr()}>${br ? 'Compléter la commande' : 'Préparer la commande'}</button></header><ul>${par[f].sort((a, b) => g(a) - g(b) || tri(a, b)).slice(0, 40).map(i => ligneArt(i, `<span><span class="et ${R[i].etat}">${ETAT[R[i].etat]}</span> <small>Commander ${qu(R[i].acmd, i)}${R[i].manque ? ', réservé ' + nb(R[i].reserve) : ''}${R[i].stock < 0 ? '. Compter d’abord.' : ''}</small></span>`)).join('')}</ul></div>`; }).join('')}${cmd.some(i => R[i].regle) ? CLE : ''}</section>` : vide('Rien à commander', 'Les articles à commander apparaîtront ici tout seuls.')}
${ret.length ? `<section><h2>Livraisons en retard</h2><div class="pan"><ul>${ret.map(o => ligneCde(o.id)).join('')}</ul></div></section>` : ''}
${bloc('Stock négatif', neg, 'Une entrée n’a pas été saisie. Ouvrez l’article, puis « Corriger le stock ».')}${bloc('Stock trop bas, déjà commandé', att, 'Relancez le fournisseur si la livraison tarde.')}
${tard.length ? `<section><h2>Quand vous avez le temps</h2><div class="pan">${tard.join('')}</div></section>` : ''}${plusLoin('Où en est le stock', (() => { const suivis = ids.filter(i => R[i].derSortie !== null || R[i].regle), forces = mvts.filter(m => m.k > 0 && !K.annules.has(m.id) && Date.now() - m.d < 90 * Calc.JOUR).length; return `<dl class="ch"><div><dt>Articles utilisés, en stock aujourd’hui</dt><dd>${suivis.length ? nb(suivis.filter(i => R[i].stock > 0).length) + ' sur ' + nb(suivis.length) : 'Pas encore de sortie'}</dd></div><div><dt>Comptages justes, 90 derniers jours</dt><dd>${K.comptes ? nb(Math.round(K.exact * K.comptes)) + ' sur ' + nb(K.comptes) : 'Pas encore de comptage'}</dd></div><div><dt>Sorties au-delà du stock affiché, 90 derniers jours</dt><dd>${nb(forces)}</dd></div></dl>`; })())}`; } },

  commandes: { nom: 'Commandes', o: 4, si: 'commande', corps() {
    const l = Object.keys(K.O).sort((a, b) => (D.commandes[b].d || 0) - (D.commandes[a].d || 0)), t = titre('Commandes', `<button data-a="fournisseurs">Fournisseurs</button><button class="p" data-a="nouvcde"${wr()}>Créer une commande</button>`); if (!l.length) return t + vide('Aucune commande', 'L’écran « À faire » prépare les commandes, quantités calculées.', '<a class="btn" href="#accueil">Voir quoi commander</a>');
    return t + [['À envoyer', o => o.st === 'brouillon'], ['En attente de livraison', o => o.ouverte], ['Terminées', o => !o.ouverte && o.st !== 'brouillon']].map(([t, f]) => { const x = l.filter(i => f(K.O[i])); return x.length ? `<section><h2>${t}</h2><div class="pan"><ul>${x.slice(0, 100).map(ligneCde).join('')}</ul></div></section>` : ''; }).join(''); } },

  adresses: { nom: 'Adresses', o: 4.5, si: 'adresse', coque: () => `${titre('Adresses', `<button class="p" data-a="creeadr"${wr()}>Créer des adresses</button>`)}<label for="ad">Chercher une adresse<input id="ad" type="search" data-f="ad" autocomplete="off" value="${esc(filtre.ad)}"></label><div id="corps" style="margin-top:24px"></div>`,
    corps() {
      const A = adresses(), q = serre(filtre.ad), L = Object.keys(A).filter(c => serre(c).includes(q)).sort(parAdr), g = {}, h = {};
      const li = c => `<li><button class="li" id="ad-${esc(c)}" data-a="adresse" data-c="${esc(c)}"><span class="n"><span class="plaque">${esc(c)}</span>${detailAdr(c) ? `<small>${esc(detailAdr(c))}</small>` : ''}</span><span class="d">${A[c].length ? plur(A[c].length, 'article') : 'Libre'}</span></button></li>`;
      if (!L.length) return vide(q ? 'Aucune adresse trouvée' : 'Aucune adresse', q ? 'Essayez le début de l’adresse.' : 'Créez vos premières adresses : allée, rack, emplacement, niveau.');
      if (q) return `<div class="pan"><ul>${L.slice(0, 100).map(li).join('')}</ul></div>`;
      for (const c of L) ((creees()[c] ? g : h)[c.split('-')[0]] ||= []).push(c); const bloc = (t, o, p) => Object.keys(o).length ? `<h2 class="jour">${t}</h2><div class="pan">${Object.keys(o).sort(parAdr).map(k => `<details id="g-${esc(p + k)}"><summary>${esc(p + k)} : ${plur(o[k].length, 'adresse')}</summary><ul>${o[k].map(li).join('')}</ul></details>`).join('')}</div>` : '';
      return bloc('Nouvelles adresses', g, 'Allée ') + bloc('Adresses actuelles', h, ''); } },

  journal: { nom: 'Historique', o: 5, coque: () => `${titre('Historique', chef() ? '<button data-a="exporterj">Exporter vers Excel</button>' : '')}
<label for="jq">Chercher un article, une adresse ou un chantier<input id="jq" type="search" data-f="jq" autocomplete="off" value="${esc(filtre.jq)}"></label><div class="outils tri">${choixJ('jt', 'Type de saisie', GENRES)}${choixJ('jd', 'Date', QUAND)}<label for="jj" id="bjj"${filtre.jd === 'jour' ? '' : ' hidden'}>Quel jour ?<input id="jj" type="date" data-f="jj" value="${esc(filtre.jj)}"></label>${choixJ('ju', 'Personne', { '': 'Toutes', ...Object.fromEntries(Object.keys(D.utilisateurs).map(u => [u, nomU(u)])) })}</div><div id="corps"></div>`,
    corps() {
      const l = saisies(), filtres = filtre.jq || filtre.jt || filtre.ju || filtre.jd; $('#bjj').hidden = filtre.jd !== 'jour';
      if (!l.length) return mvts.length || adrs.length ? vide('Aucune saisie trouvée', filtre.jt === 'A' ? 'Les changements d’adresse sont gardés depuis le 30 décembre 2026.' : 'Changez la recherche ou les filtres.', '<button data-a="effacej">Tout effacer</button>') : vide('Aucune saisie', 'Chaque sortie, entrée, comptage et changement d’adresse s’inscrira ici, avec la personne et l’heure.');
      let h = `<div class="bilan"><p class="s" role="status">${plur(l.length, 'saisie')}</p>${filtres ? '<button class="l" data-a="effacej">Tout effacer</button>' : ''}</div>`, j = ''; for (const m of l.slice(0, filtre.jn)) { const x = JOURS(m.d); if (x !== j) { h += `${j ? '</ul></div>' : ''}<h2 class="jour">${x}</h2><div class="pan"><ul>`; j = x; } h += ligneMvt(m, true); }
      return h + '</ul></div>' + (l.length > filtre.jn ? '<button data-a="plusj">Afficher la suite</button>' : ''); } },

  equipe: { nom: 'Équipe', o: 6, si: 'admin', corps() {
    const u = Object.keys(D.utilisateurs).filter(x => !D.utilisateurs[x].systeme), cx = []; for (const d of Object.values(D.connexions)) for (const c of Object.values(d.m || {})) if (c?.u) cx.push(c); cx.sort((a, b) => b.d - a.d);
    const der = {}, nbm = {}; for (const c of cx) der[c.u] ||= c.d; for (const m of mvts) if (m.t !== 'X' && Date.now() - m.d < 30 * J) nbm[m.u] = (nbm[m.u] || 0) + 1;
    return `${titre('Équipe', SOC('equipe', 'Lien pour l’équipe', 'p') + SOC('comptes', 'Comptes'), enLigne.size ? plur(enLigne.size, 'personne connectée', 'personnes connectées') + ' en ce moment' : '')}
<div class="pan"><ul>${u.sort((a, b) => (der[b] || 0) - (der[a] || 0)).map(i => `<li><div class="li"><span class="n">${esc(nomU(i))}${i === moi.id ? ' (vous)' : ''}<small>${D.utilisateurs[i].inactif ? 'Accès coupé. ' : ''}${plur(nbm[i] || 0, 'mouvement')} en 30 jours. Dernière connexion : ${der[i] ? dt(der[i]) : 'inconnue'}</small></span>${enLigne.has(i) ? '<span><i class="en"></i>En ligne</span>' : '<small>Hors ligne</small>'}</div></li>`).join('')}</ul></div>
<div class="pan">${plusLoin('Voir les dernières connexions', `<ul>${cx.slice(0, 50).map(c => `<li><div class="li"><span class="n">${esc(nomU(c.u))}</span><span class="s">${dt(c.d)}</span></div></li>`).join('') || '<li class="s">Aucune connexion enregistrée.</li>'}</ul>`)}</div>`; } },

  reglages: { nom: 'Réglages', o: 7, si: 'admin', coque: () => { const C = K.conf, sv = k => `<select id="r-${k}" name="${k}">${Object.keys(Calc.Z).map(Number).sort((a, b) => a - b).map(z => `<option${C[k] === z ? ' selected' : ''} value="${z}">${nb(z)} %</option>`).join('')}</select>`, n = k => `<input id="r-${k}" name="${k}" inputmode="decimal" autocomplete="off" value="${nb(C[k])}">`;
    return `${titre('Réglages', '', 'Valables pour toute l’équipe.')}
<section class="pan"><h2>Alertes par e-mail</h2><p style="margin-bottom:16px">Un message groupé part quand un article passe bientôt en rupture, est en rupture, ou doit être recompté.</p><button type="button" data-a="alertes">Régler les e-mails d’alerte</button></section>
<section class="pan"><h2>Sauvegarde</h2><p style="margin-bottom:16px">Gardez une copie des articles et des mouvements hors de l’application.</p>${SOC('sauvegarde', 'Ouvrir la sauvegarde')}</section>
<section class="pan"><h2>Calcul des alertes</h2><p class="s">Les valeurs de départ conviennent dans la plupart des cas.</p>${plusLoin('Modifier le calcul', `<form class="reg" data-s="reglages" novalidate>
<fieldset><legend>Taux de service visé</legend><p class="s">Plus il est haut, moins il y a de ruptures, et plus le stock coûte.</p><div class="ch"><label>Classe A${sv('svcA')}</label><label>Classe B${sv('svcB')}</label><label>Classe C${sv('svcC')}</label></div></fieldset>
<fieldset><legend>Délais par défaut, en jours</legend><div class="ch"><label>Délai fournisseur${n('delai')}</label><label>Écart habituel${n('ecart')}</label><label>Entre deux commandes<small>0 : dès l’alerte</small>${n('revue')}</label></div></fieldset>
<fieldset><legend>Coûts</legend><div class="ch"><label>Passer une commande, en €${n('coutCde')}</label><label>Garder en stock, en % par an${n('possession')}</label></div></fieldset>
<fieldset><legend>Compter chaque article tous les… jours</legend><div class="ch"><label>Classe A${n('cptA')}</label><label>Classe B${n('cptB')}</label><label>Classe C${n('cptC')}</label></div></fieldset>
<p class="err g" role="alert"></p><div class="act"><button class="p"${wr()}>Enregistrer les réglages</button></div></form>`)}</section>`; } },

  etude: { nom: 'Méthode', o: 8, si: 'admin', corps: () => { const E = ETUDE; return `<div class="etude">${titre('Cinq livres, sept règles, une application', '', 'Ce que disent cinq ouvrages sur la gestion de stock, et ce que l’application en fait.')}
<div class="livres">${E.livres.map(l => `<article class="livre"><h2>${esc(l.t)}</h2><p class="s">${esc(l.a)}</p><p>${esc(l.r)}</p><ul>${l.p.map(p => `<li>${esc(p)}</li>`).join('')}</ul><p><a href="${l.u}">Présentation de ${esc(l.t)}</a></p></article>`).join('')}</div>
<section><h2>Les règles appliquées ici</h2><div class="pan">${E.regles.map(([a, b]) => `<div class="regle"><h3>${esc(a)}</h3><p>${esc(b)}</p></div>`).join('')}</div></section>
<section><h2>Les calculs</h2><div class="pan">${E.formules.map(([a, b, c]) => `<div class="regle"><h3>${esc(a)}</h3><div><p class="form">${esc(b)}</p><p class="s">${esc(c)}</p></div></div>`).join('')}</div></section>
<section><h2>Limites à connaître</h2><div class="pan"><ul>${E.limites.map(x => `<li style="padding:8px 0">${esc(x)}</li>`).join('')}</ul></div></section></div>`; } },

  moi: { nom: 'Compte', o: 9, coque: () => { const t = Commun.lis(), dr = [['entree', 'Entrées'], ['inventaire', 'Comptage du stock'], ['adresse', 'Adresses'], ['commande', 'Commandes'], ['article', 'Articles et fournisseurs']].filter(([k]) => peut(k)).map(x => x[1]);
    return `${titre('Mon compte', '', esc(moi.nom))}<section class="pan"><fieldset><legend>Taille du texte</legend><div class="seg">${[['', 'Normale'], ['grande', 'Grande'], ['tres', 'Très grande']].map(([k, x]) => `<label><input type="radio" name="taille" id="t-${k || 'n'}" value="${k}"${t === k ? ' checked' : ''}>${x}</label>`).join('')}</div></fieldset></section>
${simple() ? `<div class="pan menu"><ul><li><a href="#journal">${svg('journal')}Historique</a></li>${peut('adresse') ? `<li><a href="#adresses">${svg('adresses')}Adresses</a></li>` : ''}</ul></div>` : `<section class="pan"><h2>Ce que je peux faire</h2><p>${['Sorties, retours de chantier', ...dr, peut('admin') && 'Comptes et réglages'].filter(Boolean).join(', ')}.</p></section>`}
<section class="pan"><h2>Installer sur le téléphone</h2><p><strong>iPhone</strong> : ouvrez cette page dans Safari, touchez Partager, puis « Sur l’écran d’accueil ».</p><p style="margin-top:8px"><strong>Android</strong> : ouvrez-la dans Chrome, touchez les trois points, puis « Ajouter à l’écran d’accueil ».</p></section>
<div class="act" style="margin-top:32px">${SOC('accueil', svg('maison') + 'Accueil', 'p')}${SOC('sortir', 'Changer de personne')}${SOCLE.mdp ? SOC('motDePasse', 'Changer de mot de passe') : ''}</div>`; } },

  plus: { nom: 'Plus', corps: () => `${titre('Plus')}<div class="pan menu"><ul>${LISTE().filter(([k]) => !court(k)).map(([k, x]) => `<li><a href="#${k}">${svg(k)}${x.nom}</a></li>`).join('')}<li>${SOC('accueil', svg('maison') + 'Accueil')}</li></ul></div>${peut('article') || peut('commande') ? `<h2 class="jour">Articles</h2><div class="pan menu">${peut('article') ? `<button data-a="article"${wr()}>Ajouter un article</button><button data-a="importer"${wr()}>Importer un fichier</button>` : ''}<button data-a="exporter">Exporter le stock vers Excel</button></div>` : ''}` }
};
// Chaque saisie a un seul genre. Une sortie avec un chantier est un départ chantier : on la retrouve aussi dans les sorties.
const GENRES = { '': 'Tout', S: 'Sorties', P: 'En attente chantier', C: 'Départs chantier', R: 'Retours chantier', E: 'Entrées', I: 'Inventaire', A: 'Changements d’adresse', D: 'Stock de départ' };
const QUAND = { '': 'Toutes', 0: 'Aujourd’hui', 6: '7 jours', 29: '30 jours', jour: 'Choisir' };
const MOTG = { P: 'En attente chantier', S: 'Sortie', R: 'Retour chantier', E: 'Entrée', I: 'Inventaire', A: 'Changement d’adresse', D: 'Stock de départ' }, ICOG = { P: 'chantier', S: 'S', C: 'S', R: 'R', E: 'E', I: 'inventaire', A: 'adresses', D: 'articles' };
const genre = m => m.r === 'retour' ? 'R' : m.r === 'initial' ? 'D' : m.t === 'I' || ['import', 'zero'].includes(m.r) ? 'I' : m.g && P[m.g]?.statut === 'attente' && !K.annules.has(m.id) ? 'P' : m.t;
const motGenre = m => genre(m) === 'S' && m.h ? 'Départ chantier' : MOTG[genre(m)];
const choixJ = (id, l, o) => `<label for="${id}">${l}<select id="${id}" data-f="${id}">${Object.entries(o).sort(([a], [b]) => (a !== '') - (b !== '')).map(([k, t]) => `<option value="${esc(k)}"${filtre[id] === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
function saisies(dates) {
  const q = filtre.jq.trim(), p = plat(q), t = filtre.jt, auj = Calc.jour(Date.now()), du = { 0: auj, 6: auj - 6, 29: auj - 29 }[filtre.jd];
  return [...mvts, ...adrs].filter(m => m.t !== 'X' && (!t || (t === 'C' ? genre(m) === 'S' && m.h : t === 'S' ? 'SP'.includes(genre(m)) : genre(m) === t)) && (!filtre.ju || m.u === filtre.ju) && (dates ? isoJ(m.d) >= dates.du && isoJ(m.d) <= dates.au : (du === undefined || Calc.jour(m.d) >= du) && (filtre.jd !== 'jour' || !filtre.jj || isoJ(m.d) === filtre.jj)) && (!q || trouve(m.i, q) || plat([m.c, m.h, m.av, m.ap, P[m.g]?.lieu].filter(Boolean).join(' ')).includes(p))).sort((a, b) => b.d - a.d);
}
const precision = m => P[m.g] ? `rangé : ${P[m.g].lieu}${P[m.g].statut === 'pris' ? `, départ : ${nomU(P[m.g].pu)} le ${dt(P[m.g].pd)}` : ''}` : m.r && !['conso', 'achat', 'compte', 'retour', 'initial'].includes(m.r) ? MOTIF[m.r] : '';
function ligneMvt(m, avecArt) {
  const an = K.annules.has(m.id), qui = an && mvts.find(x => x.t === 'X' && x.a === m.id), quoi = motGenre(m), mo = precision(m);
  return `<li><div class="li mvt"><span class="n">${avecArt ? `<a href="${lien(m.i)}">${esc(art(m.i).nom)}</a>` : quoi}${avecArt ? `<span class="genre g${genre(m)}">${svg(ICOG[genre(m)])}${quoi}</span>` : ''}<small>${esc([avecArt ? art(m.i).ref && 'N° ' + art(m.i).ref : JOURS(m.d), mo, m.t === 'A' && `de ${m.av || 'sans adresse'} à ${m.ap || 'sans adresse'}`, m.o && D.commandes[m.o]?.num, m.t === 'I' && 'compté ' + nb(m.n), m.h && 'Chantier ' + m.h, m.k > 0 && 'le stock affichait ' + nb(Calc.net(-m.q - m.k)), m.c].filter(Boolean).join(' · '))}</small></span>${m.t === 'A' ? `<span></span><small>${esc(nomU(m.u))}, ${heure(m.d)}</small><span></span></div></li>` : `<span class="q d${an ? ' barre-non' : ''}">${m.q > 0 ? '+' : ''}${nb(m.q).replace('-', '−')}${art(m.i).unite ? ' ' + esc(art(m.i).unite) : ''}</span><small>${esc(nomU(m.u))}, ${heure(m.d)}</small>${an ? `<small class="d">Annulé${qui ? ' par ' + esc(nomU(qui.u)) : ''}</small>` : m.u !== moi.id && !peut('inventaire') && !chef() ? '<span></span>' : `<button class="${aConf === m.id ? 'd' : 'l'}" id="x-${esc(m.id)}" data-a="annuler" data-id="${esc(m.id)}"${aConf === m.id ? '' : ` aria-label="Annuler ${quoi.toLowerCase()} ${esc(art(m.i).nom)}"`}${wr()}>${aConf === m.id ? 'Confirmer l’annulation' : 'Annuler'}</button>`}</div></li>`}`;
}
function ligneCde(id) { const c = D.commandes[id], o = K.O[id]; return `<li><button class="li cd" id="c-${esc(id)}" data-a="commande" data-id="${esc(id)}"><span class="n">${esc(nomF(c.four))}<small>${esc(c.num)} · ${esc(nomU(c.u))}</small></span><span class="d q">${eur(o.total)}</span><small>${plur(o.lignes.length, 'article')}${o.ouverte && c.prevue ? ', prévue le ' + dj(c.prevue) : ''}</small><span class="et ${o.retard ? 'retard' : o.st}">${o.retard ? 'En retard' : STC[o.st]}</span></button></li>`; }

/* ---------- Affichage ---------- */
let vueMontee = '', dernier = ''; const places = {};
const permis = k => !VUES[k].si || peut(VUES[k].si);
const LISTE = () => Object.entries(VUES).filter(([k, x]) => x.o && permis(k)).sort((a, b) => a[1].o - b[1].o);
const vue = () => { const [h, ...r] = location.hash.slice(1).split('/'); let a = r.join('/'); try { a = decodeURIComponent(a); } catch {} return VUES[h] && permis(h) ? [h, a] : [!demo && { inventaire: 'inventaire', historique: 'journal', chantier: 'chantiers' }[self.SOCLE?.mode] ? { inventaire: 'inventaire', historique: 'journal', chantier: 'chantiers' }[SOCLE.mode] : actifs().length || !permis('accueil') ? 'articles' : 'accueil', '']; };
const ATTENTE = '<h1>Stock</h1><p role="status">Chargement…</p><div class="sq" aria-hidden="true"><i></i><i></i><i></i></div>';
function dessine() {
  dessineBandeau();
  if (!connecte) return;
  if (!demo && !COLL.every(c => pret[c])) { if (!vueMontee) $('#vue').innerHTML = erreurBase ? vide('Les données ne répondent pas', 'Rien n’est perdu. Rouvrez la page.', '<button class="p" data-a="recharge">Rouvrir la page</button>', 'h1') : ATTENTE; return; }
  donnees(); const [v, a] = vue(), V = VUES[v], cle = v + '/' + a, neuf = vueMontee !== cle; dessineNav(v); dessineBarre(v);
  if (neuf) { $('#papier')?.remove(); if (vueMontee) places[vueMontee] = scrollY; if (v !== 'panier') { fin = null; errP = {}; } aConf = ''; $('#vue').innerHTML = V.coque ? V.coque() : '<div id="corps"></div>'; dernier = ''; }
  if (V.corps) { const h = V.corps(a), c = $('#corps'); if (h !== dernier) { const f = document.activeElement?.id, dans = c.contains(document.activeElement), ouverts = [...c.querySelectorAll('details[open]')].map(x => x.id); c.innerHTML = dernier = h; for (const o of ouverts) { const x = document.getElementById(o); if (x) x.open = true; } if (dans && f) document.getElementById(f)?.focus({ preventScroll: true }); } }
  if (neuf) {
    document.title = (v === 'article' ? art(a).nom : v === 'chantiers' && P[a] ? P[a].h : V.nom) + ' · Gestion de stock';
    // Au premier affichage le focus reste où il est ; ensuite le nouvel écran s’annonce par son titre.
    if (vueMontee) { const h = $('#vue h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    scrollTo(0, v === 'articles' && vueMontee.startsWith('article/') ? places[cle] || 0 : 0); vueMontee = cle;
  }
  previens(v);
}
// Prévient la personne en charge du stock, une fois par sortie signalée, sans couper une saisie en cours.
function previens(v) {
  if (demo || lecture || !peut('inventaire') || v === 'panier' || document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
  const cle = 'stock.recompte.' + moi.id, ids = aVerifier().filter(i => K.R[i].verif.u !== moi.id).map(i => K.R[i].verif.id); let vus; try { vus = JSON.parse(mem.get('localStorage', cle)) || []; } catch { vus = []; }
  if (ids.some(x => !vus.includes(x))) { mem.set('localStorage', cle, JSON.stringify(ids)); ouvre('recompter'); }
}
const court = k => ['inventaire', 'articles', 'panier'].includes(k), MAISON = () => `<a href="#" data-a="socle" data-k="accueil">${svg('maison')}<span>Accueil</span></a>`;
function dessineNav(v) {
  const n = { accueil: actifs().filter(i => K.R[i].acmd > 0).length, panier: nP(), inventaire: aVerifier().length, chantiers: Object.values(P).filter(p => p.statut === 'attente').length }, L = LISTE().filter(([k]) => !simple() || (k === 'chantiers' ? prepare() : k === 'journal' ? self.SOCLE?.mode === 'historique' : court(k) && (k !== 'panier' || panierOuvert()))), nomV = (k, x) => k === 'articles' ? nomStock() : x.court || x.nom, icV = k => k !== 'articles' ? k : { Sortie: 'S', Entrée: 'E' }[nomStock()] || k, long = !simple(), ici = VUES[v].de || v;
  const h = L.map(([k, x]) => `<a href="#${k}" class="${long && !court(k) ? 'sec' : ''}"${k === ici ? ' aria-current="page"' : ''}>${svg(icV(k))}<span>${nomV(k, x)}</span>${n[k] ? `<b>${n[k]}</b>` : ''}</a>`).join('') + (long ? `<a href="#plus" class="plus"${!court(ici) ? ' aria-current="page"' : ''}>${svg('plus')}<span>Plus</span></a>` : MAISON());
  const N = $('#nav'); N.hidden = false; document.body.classList.add('app'); if (N.dataset.h !== h) { const f = N.contains(document.activeElement) && document.activeElement.getAttribute('href'); N.innerHTML = h; N.dataset.h = h; if (f) N.querySelector(`[href="${f}"]`)?.focus(); }
}
function dessineBarre(v) { const b = $('#barre'), n = nP(), oui = !!n && panierOuvert() && (v === 'articles' || v === 'article'); b.hidden = !oui; document.body.classList.toggle('avecbarre', oui); const t = `Panier : ${plur(n, 'article')}`; if (b.firstElementChild.textContent !== t) b.firstElementChild.innerHTML = svg('panier') + t; }
function dessineBandeau() {
  const b = $('#bandeau'); let h = '';
  if (demo) h = '<span>Exemple avec des données inventées : rien n’est enregistré.</span><button data-a="quitterdemo">Quitter l’exemple</button>';
  else if (erreurBase && connecte) h = '<span>La connexion aux données est coupée. Rouvrez la page avant de saisir.</span><button data-a="recharge">Rouvrir la page</button>';
  else if (lent && connecte) h = '<span>Le réseau est lent. Le chargement continue.</span>';
  else if (lecture && connecte) h = '<span>Vous pouvez consulter, pas enregistrer. Demandez l’accès à l’administrateur.</span>';
  if (b.dataset.h !== h) { b.innerHTML = h; b.dataset.h = h; } b.hidden = !h;
  const m = $('#moi'); if (connecte && m.dataset.n !== moi.nom) { m.dataset.n = moi.nom; m.innerHTML = svg('moi') + '<span></span>'; m.lastChild.textContent = moi.nom; } m.setAttribute('aria-label', connecte ? 'Mon compte, ' + moi.nom : 'Mon compte');
}
// Un message avec une action reste affiché jusqu’à ce qu’on le ferme ; une simple information s’efface seule.
let tt; function toast(m, act) { const t = $('#toast'), f = () => t.matches(':popover-open') && t.hidePopover(); f(); t.textContent = ''; const s = document.createElement('span'); s.textContent = m; t.append(s); const bt = (x, g) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; b.onclick = () => { f(); g?.(); }; t.append(b); }; if (act) { bt(...act); bt('Fermer'); } t.showPopover(); clearTimeout(tt); if (!act) tt = setTimeout(f, 8000); }
// Un ancien message ne doit pas cacher le bouton suivant.
const tais = () => $('#toast').matches(':popover-open') && $('#toast').hidePopover();
const echec = e => e?.serveur ? e.message : e?.code === 'quota_exceeded' ? 'Pas enregistré : la base est pleine. Prévenez l’administrateur.' : e?.code === 'invalid_argument' ? 'Pas enregistré : vous n’avez pas l’accès. Demandez-le à l’administrateur.' : 'Pas enregistré : le réseau ne répond pas. Votre saisie est gardée, réessayez.';

/* ---------- Fenêtres ---------- */
let F = null;
const dlg = $('#dlg');
const tet = t => `<div class="dh"><h2 id="dlgt">${t}</h2><button type="button" class="l" data-a="fermer">Fermer</button></div>`;
const ch = (n, l, v = '', a = '', aide = '') => `<label for="f-${n}">${l}${aide ? `<small>${aide}</small>` : ''}<input id="f-${n}" name="${n}" value="${esc(v)}" ${a} autocomplete="off"></label>`;
const nv = x => typeof x === 'number' ? String(x).replace('.', ',') : '';
const DEC = 'inputmode="decimal"';
const FEN_ = {
  mouvement: a => `<form data-s="mouvement" novalidate>${tet(a.t === 'I' ? 'Corriger le stock' : 'Enregistrer un mouvement')}
<div class="seg" role="radiogroup" aria-label="Type">${[peut('entree') && ['S', 'Sortie'], peut('entree') && ['E', 'Entrée'], peut('inventaire') && ['I', 'Comptage']].filter(Boolean).map(([k, t]) => `<label><input type="radio" name="t" id="f-t${k}" value="${k}"${(a.t || (peut('entree') ? 'S' : 'I')) === k ? ' checked' : ''}>${t}</label>`).join('')}</div>
<input type="hidden" name="i" id="f-i" value="${esc(a.i || '')}"><div>${ch('rech', 'Article', a.i ? art(a.i).nom : '', 'type="search"', 'Nom, numéro ou adresse')}<div class="choix" id="choix" hidden></div></div>
<label for="f-q"><span id="lq">Quantité sortie</span><input id="f-q" name="q" ${DEC} autocomplete="off"></label>
<label for="f-r" id="br">Motif<select id="f-r" name="r"></select></label>
<div id="bp">${ch('p', 'Prix d’achat unitaire, en €', '', DEC, 'Facultatif. Met à jour le coût moyen.')}</div>
<div id="bh">${ch('h', 'Chantier', '', 'maxlength="60" list="l-ch"', 'Nom ou numéro. Facultatif.')}${listeCh()}</div>
${ch('c', 'Commentaire', '', 'maxlength="200"', 'Facultatif.')}
<p class="note" id="apercu" aria-live="polite"></p><p class="err g" role="alert"></p>
<div class="pied"><button class="p" name="fin" value="1">Enregistrer</button><button name="fin" value="0">Enregistrer puis saisir un autre</button></div></form>`,
  article: a => { const x = a.id ? art(a.id) : {}, au = x.mode !== 'manuel'; return `<form data-s="article" novalidate>${tet(a.id ? 'Modifier l’article' : 'Ajouter un article')}
<div class="gr">${ch('nom', 'Désignation', x.nom, 'required maxlength="120"').replace('<label', '<label class="w"')}${ch('ref', 'Référence', x.ref, 'maxlength="60"')}${ch('refF', 'Référence fournisseur', x.refF, 'maxlength="60"')}${ch('unite', 'Unité', x.unite || 'pièces', 'maxlength="20"')}${ch('lieu', 'Adresse', x.lieu, 'maxlength="60" list="l-adr"')}${listeAdr()}<label for="f-four">Fournisseur<select id="f-four" name="four">${optF(x.four)}<option value="+">Nouveau fournisseur…</option></select></label>
<div id="bnf" class="w" hidden>${ch('nfour', 'Nom du nouveau fournisseur', '', 'maxlength="80"')}</div>
${ch('prix', 'Prix d’achat unitaire, en €', nv(x.prix), DEC)}${ch('lot', 'Conditionnement', nv(x.lot), DEC, 'Vendu par combien ? Laisser vide pour 1.')}${ch('reserve', 'Réservé pour des chantiers', a.id && K.R[a.id].reserve ? nv(K.R[a.id].reserve) : '', DEC, 'Quantité promise, pas encore sortie.')}${a.id ? '' : ch('stock', 'Quantité en stock aujourd’hui', '', DEC)}</div>
<fieldset><legend>Seuils d’alerte</legend><div class="seg"><label><input type="radio" name="mode" id="f-ma" value="auto"${au ? ' checked' : ''}>Calculés</label><label><input type="radio" name="mode" id="f-mm" value="manuel"${au ? '' : ' checked'}>Fixés à la main</label></div>
<div class="gr" id="bauto">${ch('consoMois', 'Consommation estimée par mois', nv(x.consoMois), DEC, 'Sert jusqu’à 28 jours d’historique.')}<label for="f-svc">Taux de service<small>Par défaut, selon la classe</small><select id="f-svc" name="svc"><option value="">Selon la classe</option>${Object.keys(Calc.Z).map(Number).sort((p, q) => p - q).map(z => `<option value="${z}"${x.svc === z ? ' selected' : ''}>${nb(z)} %</option>`).join('')}</select></label>${ch('delai', 'Délai propre à l’article, en jours', nv(x.delai), DEC, 'Vide : délai du fournisseur.')}${ch('ecart', 'Écart habituel du délai, en jours', nv(x.ecart), DEC, 'Vide : celui du fournisseur.')}</div>
<div class="gr" id="bman">${ch('ss', 'Stock de sécurité', nv(x.ss), DEC)}${ch('mini', 'Commander à partir de', nv(x.mini), DEC)}${ch('maxi', 'Recompléter jusqu’à', nv(x.maxi), DEC)}</div></fieldset>
<p class="err g" role="alert"></p><div class="pied"><button class="p">${a.id ? 'Enregistrer les modifications' : 'Ajouter l’article'}</button>${a.id ? `<button type="button" data-a="archiver" data-id="${esc(a.id)}">${x.archive ? 'Réactiver' : 'Archiver'}</button>` : ''}</div></form>`; },
  export: () => { const E = D.reglages.erp || {}, der = faitsErp().sort((a, b) => a.le - b.le).pop(), auj = isoJ(Date.now()), g = E.t || 'SR';
    return `<form data-s="export" novalidate>${tet('Exporter vers Excel')}<fieldset><legend>Quel fichier ?</legend><div class="seg"><label><input type="radio" name="quoi" id="f-qe" value="erp" checked>Pour l’ERP</label><label><input type="radio" name="quoi" id="f-qh" value="histo">Historique complet</label></div></fieldset>
<div class="gr">${ch('du', 'Du', der ? der.au : auj.slice(0, 8) + '01', `type="date" max="${auj}"`)}${ch('au', 'Au', auj, `type="date" max="${auj}"`)}</div>
<div id="berp" class="berp"><fieldset><legend>Quelles saisies ?</legend>${Object.entries(GERP).map(([k, t]) => `<label class="coche"><input type="checkbox" name="g" id="f-g${k}" value="${k}"${g.includes(k) ? ' checked' : ''}><span>${t}${k === 'E' ? '<small>Seulement si la livraison n’est pas déjà saisie dans l’ERP</small>' : ''}</span></label>`).join('')}</fieldset>
<div class="gr">${ch('doc', 'N° document', E.doc, 'maxlength="20"')}${ch('mag', 'Code magasin', E.mag, 'maxlength="10"')}${ch('unite', 'Code unité', E.unite || 'PCE', 'maxlength="10"')}</div>
${der ? `<div class="note"><p>Dernier fichier : ${dt(der.le)}, ${plur(der.n, 'ligne')}, par ${esc(nomU(der.u))}.</p><button type="button" class="l" data-a="annuleexp" data-id="${esc(der.id)}"${wr()}>Il n’a pas servi : reprendre ces saisies</button></div>` : ''}</div>
<p class="note" id="apercu" aria-live="polite"></p><p class="err g" role="alert"></p><div class="pied"><button class="p"${wr()}>Créer le fichier</button></div></form>`; },
  endroit: a => `<form data-s="endroit" novalidate>${tet('Changer l’endroit')}<div><p><strong>${esc(P[a.id].h)}</strong></p>${plaqueP(P[a.id])}</div>${ch('en', 'Où rangez-vous le matériel ?', '', 'maxlength="60" list="l-en"', 'Exemple : étagère 3, palette B')}${listeEn()}<p class="err g" role="alert"></p><div class="pied"><button class="p"${wr()}>Enregistrer</button></div></form>`,
  lieu: a => `<form data-s="lieu" novalidate>${tet('Changer l’adresse')}<div><p><strong>${esc(art(a.i).nom)}</strong></p>${plaque(a.i)}</div>${ch('vers', 'Nouvelle adresse', '', 'maxlength="60" list="l-adr" autocapitalize="characters"', 'Choisissez ou écrivez.')}${listeAdr()}<p class="err g" role="alert"></p><div class="pied"><button class="p"${wr()}>Enregistrer</button></div></form>`,
  adresse: a => { const l = (adresses()[a.c] || []).sort(tri); return `<form data-s="adresse" novalidate>${tet('Adresse')}<div class="fiche" style="gap:8px"><span class="plaque">${esc(a.c)}</span>${detailAdr(a.c) ? `<p class="s">${esc(detailAdr(a.c))}</p>` : ''}</div>${l.length ? `<div><h3>${plur(l.length, 'article')}</h3><ul>${l.map(i => `<li><a class="li" href="${lien(i)}"><span class="n">${esc(art(i).nom)}</span><span class="d q">${qu(K.R[i].stock, i)}</span></a></li>`).join('')}</ul></div>${ch('vers', l.length > 1 ? 'Déplacer tous ces articles vers' : 'Déplacer cet article vers', '', 'maxlength="60" list="l-adr"', 'Choisissez dans la liste, ou écrivez une nouvelle adresse.')}${listeAdr()}` : '<p>Aucun article à cette adresse.</p>'}<p class="err g" role="alert"></p>${l.length || creees()[a.c] ? `<div class="pied">${l.length ? `<button class="p"${wr()}>Déplacer</button>` : `<button type="button" class="d" data-a="supradr" data-c="${esc(a.c)}"${wr()}>Supprimer l’adresse</button>`}</div>` : ''}</form>`; },
  creeadr: () => `<form data-s="creeadr" novalidate>${tet('Créer des adresses')}<p>Une seule adresse : remplissez la première case de chaque ligne. Vous pouvez vous arrêter avant le niveau. Plusieurs d’un coup : remplissez aussi « jusqu’à ».</p>${PARTIES.map((p, k) => `<div class="serie" role="group" aria-label="${p}">${ch('de' + k, p, '', 'maxlength="6" autocapitalize="characters"')}${ch('a' + k, 'jusqu’à', '', `maxlength="6" autocapitalize="characters" aria-label="${p}, jusqu’à"`)}</div>`).join('')}<p class="note" id="apercu" aria-live="polite"></p><p class="err g" role="alert"></p><div class="pied"><button class="p"${wr()}>Créer</button></div></form>`,
  fournisseurs: () => `<div>${tet('Fournisseurs')}<ul>${Object.keys(D.fournisseurs).sort((a, b) => nomF(a).localeCompare(nomF(b), 'fr')).map(f => { const x = D.fournisseurs[f]; return `<li><button class="li" data-a="four" data-id="${esc(f)}"><span class="n">${esc(x.nom)}<small>${esc([x.mail, x.tel].filter(Boolean).join(' · '))}</small></span><span class="s">${x.delai == null ? 'Délai à renseigner' : plur(x.delai, 'jour')}</span></button></li>`; }).join('') || '<li>Aucun fournisseur. Le délai de livraison de chacun sert à déclencher l’alerte au bon moment.</li>'}</ul><div class="pied"><button class="p" data-a="four"${wr()}>Ajouter un fournisseur</button>${peut('article') && Object.keys(D.fournisseurs).length ? `<button data-a="delais"${wr()}>Remplir les délais</button>` : ''}</div></div>`,
  delais: () => `<form data-s="delais" novalidate>${tet('Délais de livraison')}<p>En jours, entre la commande et la livraison. Laissez vide si vous ne savez pas : l’application compte ${plur(K.conf.delai, 'jour')} en attendant.</p><div>${Object.keys(D.fournisseurs).sort((a, b) => nomF(a).localeCompare(nomF(b), 'fr')).map(f => `<div class="lg"><label for="dl-${esc(f)}">${esc(nomF(f))}<small>${plur(actifs().filter(i => art(i).four === f).length, 'article')}</small></label><input id="dl-${esc(f)}" data-dl="${esc(f)}" ${DEC} autocomplete="off" value="${nv(D.fournisseurs[f].delai)}"></div>`).join('')}</div><p class="err g" role="alert"></p><div class="pied"><button class="p"${wr()}>Enregistrer les délais</button></div></form>`,
  appro: a => { const x = art(a.i), f = D.fournisseurs[x.four]; return `<form data-s="appro" novalidate>${tet('Délai et conditionnement')}<p><strong>${esc(x.nom)}</strong></p>${ch('lot', 'Conditionnement', nv(x.lot), DEC, 'Vendu par combien ? Laissez vide si vous ne savez pas.')}${f ? ch('fdelai', `Délai de livraison de ${esc(f.nom)}, en jours`, nv(f.delai), DEC, 'Vaut pour tous les articles de ce fournisseur.') : ch('delai', 'Délai de livraison, en jours', nv(x.delai), DEC, 'Laissez vide si vous ne savez pas.')}${f && x.delai != null ? `<p class="note">Cet article a son propre délai, ${plur(x.delai, 'jour')}, qui passe avant. Il se change dans « Modifier l’article ».</p>` : ''}<p class="err g" role="alert"></p><div class="pied"><button class="p"${wr()}>Enregistrer</button></div></form>`; },
  recompter: () => { const l = aVerifier(); return `<div>${tet(l.length > 1 ? l.length + ' articles à recompter' : 'Un article à recompter')}<p>Quelqu’un en a sorti plus que le stock n’en affichait. Comptez ce qui reste au rayon.</p><ul>${l.slice(0, 20).map(i => `<li class="lp"><div><span class="n">${esc(art(i).nom)}</span>${plaque(i)}<small>${recit(K.R[i].verif)}</small></div><button data-a="mouvement" data-t="I" data-i="${esc(i)}"${wr()}>Corriger le stock</button></li>`).join('')}</ul>${l.length > 20 ? `<p class="s">Et ${nb(l.length - 20)} autres.</p>` : ''}<div class="pied"><button data-a="fermer">Plus tard</button></div></div>`; },
  four: a => { const x = D.fournisseurs[a.id] || {}; return `<form data-s="four" novalidate>${tet(a.id ? 'Modifier le fournisseur' : 'Ajouter un fournisseur')}<div class="gr">${ch('nom', 'Nom', x.nom, 'required maxlength="80"').replace('<label', '<label class="w"')}${ch('mail', 'E-mail', x.mail, 'type="email" maxlength="120"')}${ch('tel', 'Téléphone', x.tel, 'type="tel" maxlength="40"')}${ch('delai', 'Délai de livraison, en jours', nv(x.delai), DEC, `Vide si vous ne savez pas : ${plur(K.conf.delai, 'jour')} en attendant.`)}${ch('ecart', 'Écart habituel, en jours', nv(x.ecart), DEC, '0 si toujours à l’heure.')}</div><p class="err g" role="alert"></p><div class="pied"><button class="p"${wr()}>Enregistrer le fournisseur</button></div></form>`; },
  nouvcde: () => `<form data-s="nouvcde">${tet('Créer une commande')}<label for="f-four">Fournisseur<select id="f-four" name="four">${optF('')}</select></label><p class="err g" role="alert"></p><div class="pied"><button class="p">Choisir les articles</button></div></form>`,
  commande: a => { const id = a.id, c = D.commandes[id], o = K.O[id]; if (!c) return `<div>${tet('Commande introuvable')}</div>`;
    const br = c.statut === 'brouillon', prev = isoJ(Date.now() + (D.fournisseurs[c.four]?.delai ?? K.conf.delai) * J);
    const inf = `<p class="s">${esc(c.num)} · créée par ${esc(nomU(c.u))} le ${dj(c.d)}${c.envoi ? ' · envoyée le ' + dj(c.envoi) + ' par ' + esc(nomU(c.envu)) : ''}${c.prevue && o.ouverte ? ' · prévue le ' + dj(c.prevue) : ''}</p>`;
    if (br) return `<form data-s="envoi" novalidate>${tet('Commande ' + esc(nomF(c.four)))}${inf}<div id="lignes">${o.lignes.map(l => ligneSaisie(l.i, l.q)).join('')}</div>
<div>${ch('rech', 'Ajouter un article', '', 'type="search"', 'Nom ou numéro')}<div class="choix" id="choix" hidden></div></div>${ch('prevue', 'Livraison prévue le', prev, 'type="date"')}
<p class="s">« Marquer comme envoyée » n’envoie rien au fournisseur : copiez le texte et transmettez-le vous-même.</p><p class="err g" role="alert"></p>
<div class="pied"><button class="p" name="fin" value="1"${wr()}>Marquer comme envoyée</button><button name="fin" value="0"${wr()}>Garder en brouillon</button><button type="button" data-a="copier" data-id="${esc(id)}">Copier le texte</button><button type="button" class="l" data-a="annulercde" data-id="${esc(id)}"${wr()}>Annuler la commande</button></div></form>`;
    return `<form data-s="reception" novalidate>${tet('Commande ' + esc(nomF(c.four)))}${inf}<div><span class="et ${o.retard ? 'retard' : o.st}">${o.retard ? 'En retard' : STC[o.st]}</span> <strong>${eur(o.total)}</strong></div>
<div>${o.lignes.map(l => `<div class="lg"><span><strong>${esc(art(l.i).nom)}</strong><br><small>Commandé ${qu(l.q, l.i)}, reçu ${nb(l.recu)}</small></span>${o.ouverte && l.reste ? `<label for="l-${esc(l.i)}"><small>Reçu maintenant</small><input id="l-${esc(l.i)}" name="l-${esc(l.i)}" data-l="${esc(l.i)}" ${DEC} value="${nv(l.reste)}"></label>` : '<span class="s">Complet</span>'}</div>`).join('')}</div>
<p class="err g" role="alert"></p><div class="pied">${o.ouverte ? `<button class="p"${wr()}>Enregistrer la réception</button><button type="button" data-a="solder" data-id="${esc(id)}"${wr()}>Clore sans attendre le reste</button>` : ''}<button type="button" data-a="copier" data-id="${esc(id)}">Copier le texte</button></div></form>`; },
  imprimer: () => `<form data-s="imprimer" novalidate>${tet('Imprimer le stock')}<p>${plur(actifs().length, 'article')}, avec toutes les données.</p><fieldset><legend>Ranger par</legend><div class="seg">${Object.entries(ORDRE).map(([k, t]) => `<label><input type="radio" name="o" id="f-o${k}" value="${k}"${k === (ORDRE[filtre.tri] ? filtre.tri : 'nom') ? ' checked' : ''}>${t}</label>`).join('')}</div></fieldset>${SOCLE.fichier ? '<p class="s">Dans l’essai, vous recevez un fichier : ouvrez-le pour imprimer.</p>' : ''}<p class="err g" role="alert"></p><div class="pied"><button class="p">${svg('papier')}Imprimer</button></div></form>`,
  importer: () => `<form data-s="importer" novalidate>${tet('Importer un fichier')}<p>Les listes d’articles exportées de Navision sont reconnues telles quelles : référence, désignation, fournisseur, stock et adresse. Un stock négatif devient 0. Pour un autre tableau, gardez une ligne de titres ; seule la colonne <strong>nom</strong> est obligatoire.</p><label for="f-fic">Fichier Excel ou CSV<input type="file" id="f-fic" accept=".xlsx,.csv"></label><label for="f-txt">Ou collez le tableau ici<textarea id="f-txt" name="txt" rows="6"></textarea></label><label for="f-al" class="coche"><input type="checkbox" id="f-al">Remettre aussi le stock des articles déjà connus au niveau du fichier</label><p class="note" id="apercu" aria-live="polite">Une référence déjà connue met à jour l’article. Son stock ne change que si la case est cochée.</p><p class="err g" role="alert"></p><div class="pied"><button class="p"${wr()}>Importer les articles</button></div></form>`,
  seuils: a => { const l = actifs().filter(i => !K.R[i].regle && !(a.vus || []).includes(i)).sort((p, q) => (art(q).dachat || 0) - (art(p).dachat || 0) || tri(p, q)), z = l.slice(0, 20); F.arg.l = z; return `<form data-s="seuils" novalidate>${tet('Estimer les consommations')}<p>Combien en sort-il par mois, à peu près ? Les articles achetés récemment passent en premier. Laissez vide si vous ne savez pas.</p><p class="s">${plur(l.length, 'article restant', 'articles restants')}</p><div>${z.map(i => `<div class="lg"><label for="l-${esc(i)}">${esc(art(i).nom)}<small>${esc([art(i).ref, art(i).lieu].filter(Boolean).join(' · '))}, ${qu(K.R[i].stock, i)} en stock</small></label><input id="l-${esc(i)}" name="l-${esc(i)}" data-l="${esc(i)}" ${DEC}></div>`).join('') || '<p>Tous les articles ont une consommation ou des seuils.</p>'}</div><p class="err g" role="alert"></p><div class="pied">${z.length ? '<button class="p" name="fin" value="0">Enregistrer et voir la suite</button><button name="fin" value="1">Enregistrer et fermer</button>' : ''}</div></form>`; },
  alertes: a => { const x = a.x; return `<form data-s="alertes" novalidate>${tet('E-mails d’alerte')}<label for="f-mails">Qui prévenir ?<small>Une adresse par ligne.</small><textarea id="f-mails" name="mails" rows="4">${esc(x.mails.join('\n'))}</textarea></label>${ch('expediteur', 'Adresse d’expédition', x.expediteur, 'type="email"', 'Celle que vous avez validée dans Brevo.')}${ch('cle', 'Clé API Brevo', '', 'type="password"', x.cleEnregistree ? 'Déjà enregistrée. Laissez vide pour la garder.' : 'Créée dans votre compte Brevo gratuit.')}<label for="f-actif" class="coche"><input type="checkbox" id="f-actif" name="actif"${x.actif ? ' checked' : ''}>Envoyer les alertes par e-mail</label>${x.dernier ? `<p class="note">${x.dernier.erreur ? 'Dernier envoi raté le ' + dt(x.dernier.d) + '. ' + esc(x.dernier.erreur) : 'Dernier envoi le ' + dt(x.dernier.d) + ' : ' + plur(x.dernier.n, 'article') + '.'}</p>` : ''}<p class="err g" role="alert"></p><div class="pied"><button class="p" name="fin" value="1">Enregistrer</button><button name="fin" value="0">Enregistrer et envoyer un essai</button></div></form>`; },
  texte: a => `<div>${tet('Copier le texte')}<textarea id="f-txt" readonly rows="12">${esc(a.txt)}</textarea><p class="s">Sélectionnez tout, puis copiez.</p></div>`
};
const ligneSaisie = (i, q) => `<div class="lg" data-lg="${esc(i)}"><label for="l-${esc(i)}">${esc(art(i).nom)}<small>${esc(art(i).unite || '')}${K.R[i] ? ', ' + nb(K.R[i].stock) + ' en stock' : ''}</small></label><input id="l-${esc(i)}" name="l-${esc(i)}" data-l="${esc(i)}" ${DEC} value="${nv(q)}"><button type="button" aria-label="Retirer ${esc(art(i).nom)}" data-a="retirer">✕</button></div>`;
function ouvre(kind, arg = {}) {
  if ($('#nav').hidden) return;
  donnees(); F = { kind, arg }; dlg.innerHTML = FEN_[kind](arg); adapte(); apercu();
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
  if (kind === 'mouvement') (arg.i ? $('#f-q') : $('#f-rech')).focus(); else dlg.querySelector('#f-nom')?.focus();
}
const ferme = () => { if (dlg.open) dlg.close(); F = null; dlg.innerHTML = ''; };
dlg.addEventListener('close', () => { F = null; });
// Une saisie commencée ne disparaît pas sur un simple « Fermer » ou sur Échap.
function quitteFen() { if (!F?.touche || !dlg.querySelector('form')) return ferme(); if (dlg.querySelector('.partir')) return; const p = document.createElement('div'); p.className = 'partir'; p.setAttribute('role', 'alert'); p.innerHTML = '<p>Quitter sans enregistrer ?</p><div class="act"><button type="button" class="d" data-a="quittefen">Quitter sans enregistrer</button><button type="button" data-a="resteici">Continuer la saisie</button></div>'; dlg.querySelector('.dh').after(p); dlg.scrollTop = 0; p.querySelector('[data-a=resteici]').focus(); }
dlg.addEventListener('cancel', e => { if (F?.touche) { e.preventDefault(); quitteFen(); } });
dlg.addEventListener('input', () => { if (F) F.touche = true; });
dlg.addEventListener('click', e => { if (e.target === dlg && !dlg.querySelector('form')) ferme(); });
const V = n => dlg.querySelector(`[name="${n}"]:checked`)?.value ?? dlg.querySelector(`[name="${n}"]:not([type=radio])`)?.value ?? '';
function adapte() {
  if (F?.kind === 'export') majExport();
  if (F?.kind === 'mouvement') { const t = V('t'); $('#lq').textContent = { S: 'Quantité sortie', E: 'Quantité entrée', I: 'Quantité comptée' }[t]; $('#br').hidden = t === 'I'; $('#bp').hidden = t !== 'E'; const s = $('#f-r'), k = s.dataset.t; if (k !== t && MOTS[t]) { s.innerHTML = MOTS[t].map(m => `<option value="${m}">${MOTIF[m]}</option>`).join(''); s.dataset.t = t; } $('#bh').hidden = !(t === 'S' || (t === 'E' && s.value === 'retour')); }
  if (F?.kind === 'article') { const m = V('mode') === 'manuel'; $('#bauto').hidden = m; $('#bman').hidden = !m; $('#bnf').hidden = V('four') !== '+'; }
}
// De « 01 » à « 12 » ou de « A » à « F » ; les zéros du début sont gardés.
function serieAdr() {
  const P = PARTIES.map((p, k) => { const de = V('de' + k).trim().toUpperCase(), a = V('a' + k).trim().toUpperCase(), e = 'f-de' + k; if (!de) { oblige(k, `${p} : à remplir.`, e); oblige(!a, 'Remplissez d’abord la première case.', e); const x = PARTIES.findIndex((_, j) => j > k && (V('de' + j) + V('a' + j)).trim()); oblige(x < 0, `${p} : à remplir, ou videz ${PARTIES[x]?.toLowerCase()}.`, e); return null; } for (const [x, z] of [[de, e], [a, 'f-a' + k]]) oblige(/^[A-Z0-9]*$/.test(x), 'Seulement des lettres sans accent et des chiffres.', z);
    if (!a || a === de) return [de]; const n = /^\d+$/.test(de) && /^\d+$/.test(a), z = 'f-a' + k; oblige(n || /^[A-Z][A-Z]$/.test(de + a), 'Il faut deux nombres, ou deux lettres.', z); const x = n ? Number(de) : de.charCodeAt(0), y = n ? Number(a) : a.charCodeAt(0); oblige(y > x, `Doit venir après ${de}.`, z); oblige(y - x < 500, 'Trop d’adresses d’un coup.', z);
    return Array.from({ length: y - x + 1 }, (_, j) => n ? String(x + j).padStart(de.length, '0') : String.fromCharCode(x + j)); }).filter(Boolean);
  const n = P.reduce((a, l) => a * l.length, 1); oblige(n <= 2000, `Cela ferait ${nb(n)} adresses. Créez-en 2 000 au plus à la fois.`); return P.reduce((L, l) => L.flatMap(x => l.map(y => x ? x + '-' + y : y)), ['']);
}
function apercu() {
  if (F?.kind === 'creeadr') { let t = 'Exemple : allée A, rack 01, emplacement 03, niveau 2 donne A-01-03-2.'; try { const l = serieAdr(); t = l.length > 1 ? `${nb(l.length)} adresses, de ${l[0]} à ${l.at(-1)}.` : `Adresse : ${l[0]}`; } catch (e) { if (!e.saisie) throw e; } $('#apercu').textContent = t; return; }
  if (F?.kind !== 'mouvement') return; const a = $('#apercu'), i = V('i'), q = num(V('q')), t = V('t'), r = K.R[i];
  if (!r) { a.textContent = 'Choisissez un article pour voir son stock.'; return; }
  const u = art(i).unite ? ' ' + art(i).unite : '', ou = art(i).lieu ? `Adresse ${art(i).lieu}. ` : ''; if (q === null || q < 0) { a.textContent = ou + 'En stock : ' + nb(r.stock) + u; return; }
  const ap = Calc.net(t === 'I' ? q : t === 'E' ? r.stock + q : r.stock - q + surplus(i, q));
  a.textContent = ou + (t === 'I' ? `Attendu ${nb(r.stock)}, compté ${nb(q)} : écart de ${nb(ap - r.stock)}${u}.` : `Stock : ${nb(r.stock)} → ${nb(ap)}${u}.` + (t === 'S' && surplus(i, q) ? ['conso', 'resa'].includes(V('r')) ? ' Le stock affiche moins : l’article sera à recompter.' : ' Impossible : il n’y en a pas assez.' : r.regle && ap <= r.ss ? ' Sous le stock de sécurité.' : r.regle && ap + r.encours <= r.rop ? ' Point de commande atteint.' : ''));
}
function cherche() {
  const q = V('rech').trim().toLowerCase(), z = $('#choix'); if (!z) return; const deja = F.kind === 'commande' ? [...dlg.querySelectorAll('[data-lg]')].map(e => e.dataset.lg) : [];
  const four = F.kind === 'commande' ? D.commandes[F.arg.id]?.four : null;
  const l = actifs().filter(i => !deja.includes(i) && trouve(i, q)).sort((a, b) => (four ? (art(b).four === four) - (art(a).four === four) : 0) || tri(a, b)).slice(0, 6);
  z.hidden = false; z.innerHTML = l.map(i => `<button type="button" data-a="choisir" data-id="${esc(i)}"><span>${esc(art(i).nom)} <small>${esc([art(i).lieu, art(i).refF || art(i).ref].filter(Boolean).join(' · '))}</small></span><span>${qu(K.R[i].stock, i)}</span></button>`).join('') || '<p class="s" style="padding:12px">Aucun article trouvé.</p>';
}
dlg.addEventListener('input', e => { if (e.target.name === 'rech') { if (F.kind === 'mouvement') $('#f-i').value = ''; cherche(); } adapte(); apercu(); if (F?.kind === 'importer' && e.target.name === 'txt') { const p = lisTableau(e.target.value); $('#apercu').textContent = p.erreur || `${plur(p.l.length, 'article')} prêt${p.l.length > 1 ? 's' : ''} à importer.` + (p.saut ? ` ${plur(p.saut, 'ligne')} sans nom : ignorée${p.saut > 1 ? 's' : ''}.` : ''); } });
dlg.addEventListener('change', e => { if (e.target.id === 'f-fic' && e.target.files[0]) garde(async () => {
  const f = e.target.files[0], csv = /\.(csv|txt)$/i.test(f.name), b = await f.arrayBuffer(); let t;
  if (csv) { try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('windows-1252').decode(b); } } // les CSV d’Excel en français ne sont pas toujours en UTF-8
  else { await chargeExcel(); t = (await lisExcel(b)).map(r => r.map(c => c.replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n'); }
  $('#f-txt').value = t; $('#f-txt').dispatchEvent(new Event('input', { bubbles: true }));
}, dlg.querySelector('form')); });
dlg.addEventListener('focusin', e => { if (e.target.name === 'rech' && !(F.kind === 'mouvement' && V('i'))) cherche(); });
/* ---------- Import / export ---------- */
const COLS = { nom: /^(nom|d[ée]signation|article|libell[ée]|produit)/, ref: /^(r[ée]f|code|sku)/, unite: /^unit/, stock: /^(stock|quantit|qt)/, prix: /^(prix|co[uû]t|pu)/, four: /^fourn/, delai: /^d[ée]lai/, lieu: /^(empl|lieu|rayon|adresse)/, lot: /^(cond|lot|colis)/, consoMois: /^conso/ };
// Export Navision : on ne garde que la référence, la désignation, le fournisseur, le stock et l’adresse.
const NAV = { 'n°': 'ref', 'désignation': 'nom', 'n° fournisseur': 'four', 'solde période stock': 'stock', 'n° emplacement': 'lieu' };
function lisTableau(t) {
  const L = t.replace(/\r/g, '').split('\n').filter(x => x.trim()), vide = { erreur: 'Il faut une ligne de titres avec une colonne « nom » ou « désignation », puis au moins un article.', l: [] };
  const coupe = (x, s) => x.split(s).map(c => c.trim().replace(/^"|"$/g, '').replace(/""/g, '"')); let h, s, d = -1, nav = false;
  for (let k = 0; k < Math.min(10, L.length) && d < 0; k++) { s = [/\t/, /;/, /,/].find(x => x.test(L[k])) || /\t/; const c = coupe(L[k], s).map(x => x.toLowerCase()); nav = c.includes('solde période stock'); h = c.map(x => nav ? NAV[x] : Object.keys(COLS).find(y => COLS[y].test(x))).map((x, n, a) => a.indexOf(x) === n ? x : undefined); if (h.includes('nom')) d = k; }
  if (d < 0 || d === L.length - 1) return vide;
  let saut = 0; const l = []; L.slice(d + 1).forEach((x, n) => { const o = { n: n + d + 2 }; coupe(x, s).forEach((c, k) => { if (h[k] && c) o[h[k]] = c; }); o.nom ? l.push(o) : saut++; });
  for (const o of l) {
    for (const k of ['stock', 'prix', 'delai', 'lot', 'consoMois']) if (o[k] !== undefined) { const v = num(o[k]); if (v === null || (v < 0 && !nav)) return { erreur: `Ligne ${o.n} : « ${o[k]} » n’est pas un nombre valable.`, l: [] }; o[k] = Math.max(0, v); }
    if (o.dachat) o.dachat = /^\d{4}-\d\d-\d\d/.test(o.dachat) ? finJ(o.dachat.slice(0, 10)) : /^\d\d\/\d\d\/\d{4}/.test(o.dachat) ? finJ(o.dachat.slice(0, 10).split('/').reverse().join('-')) : undefined;
  }
  return { l, saut, nav };
}
async function sauve(nom, feuille, colonnes, lignes) {
  oblige(lignes.length, 'Il n’y a rien à exporter.'); oblige(dl, 'Votre navigateur ne permet pas d’enregistrer le fichier.'); await chargeExcel();
  return enregistre(nom, ecrisExcel(feuille, colonnes, lignes), lignes.length);
}
async function enregistre(nom, data, n) { try { await dl.save({ filename: `${nom}-${isoJ(Date.now())}.xlsx`, data }); toast(`Fichier Excel prêt : ${plur(n, 'ligne')}.`); return true; } catch (e) { if (e.code !== 'declined') throw { saisie: 'Le fichier n’a pas pu être enregistré. Réessayez.' }; return false; } }
// Export vers l’ERP : réglages gardés pour la fois suivante, et liste des exports déjà faits pour ne rien écrire deux fois.
const faitsErp = () => Object.entries(D.reglages.erp?.x || {}).filter(([, e]) => e).map(([id, e]) => ({ ...e, id })).sort((a, b) => a.d - b.d);
const GERP = { S: 'Sorties', R: 'Retours chantier', E: 'Livraisons', I: 'Écarts d’inventaire' };
const choixErp = () => ({ du: V('du'), au: V('au'), t: [...dlg.querySelectorAll('[name=g]:checked')].map(e => e.value).join('') });
const redessineExp = () => { if (F?.kind !== 'export') return; donnees(); dlg.innerHTML = FEN_.export(); adapte(); $('#f-du').focus(); };
function majExport() {
  const nav = V('quoi') === 'erp'; $('#berp').hidden = !nav; const o = choixErp(), a = $('#apercu'), bon = o.du && o.au && o.du <= o.au; if (!bon) { a.textContent = 'Choisissez les deux dates.'; return; }
  if (!nav) { a.textContent = `${plur(saisies(o).length, 'saisie')} dans le fichier.${filtre.jq || filtre.jt || filtre.ju ? ' La recherche et les filtres de la page s’appliquent.' : ''}`; return; }
  const r = Calc.erp(mvts, faitsErp(), o, isoJ); a.textContent = [`${plur(r.L.length, 'ligne')} dans le fichier.`, r.deja && `${plur(r.deja, 'saisie')} déjà ${r.deja > 1 ? 'exportées, laissées' : 'exportée, laissée'} de côté.`, r.avant && `${plur(r.avant, 'saisie')} avant ces dates, jamais ${r.avant > 1 ? 'exportées' : 'exportée'}.`].filter(Boolean).join(' ');
}
const texteCde = id => { const c = D.commandes[id], L = F?.kind === 'commande' && $('#lignes') ? [...dlg.querySelectorAll('[data-l]')].map(e => ({ i: e.dataset.l, q: num(e.value) || 0 })).filter(l => l.q > 0) : K.O[id].lignes; return `Commande ${c.num}\n\nBonjour,\n\nMerci de nous livrer :\n` + L.map(l => `- ${art(l.i).refF || art(l.i).ref ? (art(l.i).refF || art(l.i).ref) + ' : ' : ''}${art(l.i).nom}, ${nb(l.q)} ${art(l.i).unite || ''}`).join('\n') + '\n\nMerci de confirmer la date de livraison.\n' + moi.nom; };
/* ---------- Actions ---------- */
const ajouteCde = async (four, lignes) => {
  const br = Object.keys(D.commandes).find(c => D.commandes[c].statut === 'brouillon' && (D.commandes[c].four || '') === four);
  if (br && Object.keys(lignes).length) { await base.merge('commandes', br, { lignes }); return br; }
  const id = uid8(), d = new Date(); await base.set('commandes', id, { num: 'C' + isoJ(d).slice(2).replace(/-/g, '') + '-' + id.slice(0, 3).toUpperCase(), four, statut: 'brouillon', d: d.getTime(), u: moi.id, lignes }); return id;
};
// En ligne, le serveur annule les sorties en même temps ; l’essai n’a pas de serveur.
const annulePrep = async id => { if (!SOCLE.api) await ecrisMvts(P[id].l.map(m => ({ t: 'X', a: m.id, i: m.i, q: 0 }))); await base.merge('preparations', id, { statut: 'annulee', pu: moi.id, pd: Date.now() }); };
const annule = async id => { const m = mvts.find(x => x.id === id); if (!m || K.annules.has(id)) return; await ecrisMvts([{ t: 'X', a: id, i: m.i, q: 0 }]); };
const patiente = async id => { for (let k = 0; k < 40 && !D.commandes[id]; k++) await pause(50); };
function bouge(i, n) {
  const x = panier[i]; if (!x) return; const q = Calc.net((x.q || 0) + n); if (n > 0 && x.t === 'S' && K.R[i].stock > 0 && q > K.R[i].stock && x.q <= K.R[i].stock) toast(`Stock : ${nb(K.R[i].stock)} seulement.`);
  mets(i, Math.max(0, q)); dessine(); if (!panier[i]) (document.getElementById('s-' + i) || document.getElementById('e-' + i) || $('#vue h1'))?.focus({ preventScroll: true });
}
/* Impression : tous les articles, une colonne par donnée connue. Les prix et les seuils restent à l’administrateur. */
const PAPIER = `@page{size:A4;margin:12mm 10mm 14mm;@bottom-right{content:counter(page) " / " counter(pages);font:9pt Arial}}@page large{size:A4 landscape}
#papier{font:9pt/1.3 "Atkinson Hyperlegible Next",Arial,sans-serif;color:#000;background:#fff}#papier.large{page:large;font-size:8pt}#papier h1{font-size:15pt;margin:0;color:#000}#papier p{margin:1mm 0 3mm;max-width:none}#papier table{width:calc(100% - .4mm);border-collapse:collapse}#papier thead{display:table-header-group}#papier tr{break-inside:avoid}#papier :is(th,td){border:.2mm solid #888;padding:1mm 1.5mm;text-align:left;vertical-align:top}#papier th{background:#e4e8ec;print-color-adjust:exact;-webkit-print-color-adjust:exact}#papier .n{text-align:right;white-space:nowrap}#papier .f{white-space:nowrap}#papier .g{font-weight:700}`;
function papier(k) {
  const g = !simple(), m = x => x ? nb(x) : '', L = actifs().sort(range(k)), C = [
    ['Numéro', a => a.ref, 'f'], ['Désignation', a => a.nom], ['Adresse', a => a.lieu, 'f g'], ['Stock', (a, r) => nb(r.stock), 'n g'], ['Unité', a => a.unite],
    ...(g ? [['Famille', a => a.cat], ['Fabricant', a => a.fab], ['Prix', (a, r) => r.pmp ? eur(r.pmp) : '', 'n'], ['Valeur', (a, r) => r.valeur ? eur(r.valeur) : '', 'n'], ['Délai (jours)', (a, r) => delaiSu(a) ? nb(r.L) : '', 'n'], ['Vendu par', a => m(a.lot), 'n'], ['Réservé', (a, r) => m(r.reserve), 'n'], ['Sécurité', (a, r) => r.regle ? nb(r.ss) : '', 'n'], ['Commander à', (a, r) => r.regle ? nb(r.rop) : '', 'n'], ['En commande', (a, r) => m(r.encours), 'n'], ['À commander', (a, r) => m(r.acmd), 'n']] : [])
  ].map(([t, f, c = '']) => ({ t, c, v: L.map(i => String(f(art(i), K.R[i]) ?? '')) })).filter(c => c.v.some(Boolean));
  const h = `<h1>Stock au ${dj(Date.now())}, ${heure(Date.now())}</h1><p>${plur(L.length, 'article')}, rangés par ${ORDRE[k].toLowerCase()}.</p><table><thead><tr>${C.map(c => `<th class="${c.c}">${c.t}</th>`).join('')}</tr></thead><tbody>${L.map((_, n) => `<tr>${C.map(c => `<td class="${c.c}">${esc(c.v[n])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return { h, large: C.length > 7 };
}
const ACT = {
  fermer: quitteFen, quittefen: ferme, resteici: () => { dlg.querySelector('.partir').remove(); dlg.querySelector('input:not([type=hidden]),select,textarea')?.focus(); },
  saut: () => $('#vue').focus(), recharge: () => location.reload(), socle: d => SOCLE.fen?.[d.k] ? SOCLE.fen[d.k]() : toast('Disponible dans la version en ligne.'),
  // Venu de la liste : on y revient au même endroit, avec la même recherche.
  retour: () => { location.hash = 'articles'; },
  mouvement: d => ouvre('mouvement', { i: d.i, t: d.t }), article: d => ouvre('article', d.id ? { id: d.id } : {}),
  importer: () => ouvre('importer'), seuils: () => ouvre('seuils', { k: 0 }), fournisseurs: () => ouvre('fournisseurs'), four: d => ouvre('four', { id: d.id }), nouvcde: () => ouvre('nouvcde'), commande: d => ouvre('commande', { id: d.id }),
  // Un second appui sur le même bouton revient à la recherche partout.
  par(d) { filtre.par = filtre.par === d.k ? '' : d.k; if (filtre.par === 'lieu') filtre.tri = $('#fo').value = 'lieu'; filtre.n = LOT; for (const b of document.querySelectorAll('[data-a=par]')) b.setAttribute('aria-pressed', b.dataset.k === filtre.par); $('#lfq').innerHTML = etiq(); dessine(); if (filtre.par) $('#fq').focus(); }, partout: () => ACT.par({ k: filtre.par }),
  voisine(d) { const z = document.getElementById(d.f); z.value = d.k; filtre[z.dataset.f] = d.k; filtre.n = LOT; dessine(); z.focus({ preventScroll: true }); },
  vacompter(d) { Object.assign(filtre, { iq: art(d.i).lieu || art(d.i).nom, iv: '', n: LOT }); location.hash = 'inventaire'; },
  ivf: d => { filtre.iv = d.k; filtre.n = LOT; dessine(); },
  ivpas(d) { const i = d.i, q = compte[i] ?? K.R[i].stock; compte[i] = Math.max(0, Calc.net(q + Number(d.n))); document.getElementById('iq-' + i).value = nv(compte[i]); majInv(i); },
  async compter(d) {
    const i = d.i, r = K.R[i], n = compte[i] === undefined ? r.stock : compte[i], z = document.getElementById('iq-' + i); if (n === null || n < 0) { Commun.marque(z, 'Écrivez un nombre.'); return; }
    const m = Calc.net(n - r.stock), [id] = await ecrisMvts([{ t: 'I', i, q: m, n, r: 'compte' }]); delete compte[i]; ecritLe[i] = { n, id: m ? id : '' }; dessine(); $('#ivs').textContent = `${art(i).nom} : ${nb(n)} en stock.`;
  },
  // Pas de message flottant ici : il cacherait les boutons de l’article suivant.
  async ivannule(d) {
    const { id } = ecritLe[d.i]; for (let k = 0; k < 40 && !mvts.some(x => x.id === id); k++) { await pause(50); donnees(); }
    await annule(id); delete ecritLe[d.i]; dessine(); $('#ivs').textContent = 'Comptage annulé.'; document.getElementById('iq-' + d.i)?.focus();
  },
  adresse: d => ouvre('adresse', { c: d.c }), creeadr: () => ouvre('creeadr'), lieu: d => ouvre('lieu', { i: d.i }),
  async supradr(d) { oblige(!adresses()[d.c]?.length, 'Un article vient d’être rangé à cette adresse.'); await base.merge('reglages', 'adresses', { l: { [d.c]: null } }); ferme(); toast('Adresse supprimée.', ['Remettre', () => base.merge('reglages', 'adresses', { l: { [d.c]: 1 } })]); },
  puce: d => { filtre.al = d.k; filtre.n = LOT; dessine(); }, voir: d => { if (d.k === 'recompter' && peut('inventaire')) { Object.assign(filtre, { iv: '1', iq: '' }); location.hash = 'inventaire'; return; } Object.assign(filtre, { al: d.k, q: '', etat: '' }); location.hash = 'articles'; },
  suite: () => { filtre.n += LOT; dessine(); }, effaceq: () => { filtre.q = $('#fq').value = ''; dessine(); $('#fq').focus(); },
  effacef: () => { Object.assign(filtre, { al: '', etat: '' }); vueMontee = ''; dessine(); $('#fq').focus(); }, effacej: () => { Object.assign(filtre, { jq: '', jt: '', ju: '', jd: '', jj: '' }); vueMontee = ''; dessine(); $('#jq').focus(); },
  histo: d => { Object.assign(filtre, { jq: art(d.i).nom, jt: '', ju: '', jd: '', jj: '', jn: 60 }); location.hash = 'journal'; },
  prendre(d) { tais(); mets(d.i, 1, d.t); dessine(); const k = document.getElementById('k-' + d.i); k?.focus({ preventScroll: true }); k?.scrollIntoView({ block: 'nearest' }); },
  // Préparer se fait dans son propre écran, avec son panier : l’administrateur y est conduit depuis Réglages.
  prepneuf() { gardePrepa({ lieu: prepa.lieu && !prepa.pour ? prepa.lieu : '' , id: prepa.pour ? undefined : prepa.id }); ACT.versprep(); },
  prepplus(d) { gardePrepa({ pour: d.id }); ACT.versprep(); }, prepautre() { gardePrepa({}); dessine(); $('#ch')?.focus(); },
  versprep() { location.hash = 'articles'; if (!prepare()) SOCLE.fen?.va?.('chantier'); },
  lieuprep(d) { gardePrepa({ ...prepa, lieu: nomCh(d.k) === nomCh(prepa.lieu || '') ? '' : d.k }); dessine(); },
  onglet(d) { filtre.pt = d.k; dessine(); }, endroit: d => ouvre('endroit', { id: d.id }),
  async preppris(d) { await base.merge('preparations', d.id, { statut: 'pris', pu: moi.id, pd: Date.now() }); filtre.pt = 'pris'; location.hash = 'chantiers'; toast(`${P[d.id].h} : départ chantier enregistré.`, ['Annuler', () => garde(async () => { await base.merge('preparations', d.id, { statut: 'attente' }); filtre.pt = 'attente'; dessine(); })]); },
  async prepattente(d) { await base.merge('preparations', d.id, { statut: 'attente' }); filtre.pt = 'attente'; toast('Le matériel est de nouveau en attente.'); },
  async prepmoins(d) { if (aConf !== d.id) { aConf = d.id; dessine(); return; } const m = mvts.find(x => x.id === d.id); await annule(d.id); aConf = ''; dessine(); toast(`${art(m.i).nom} : remis en stock.${art(m.i).lieu ? ` Rangez-le à l’adresse ${art(m.i).lieu}.` : ''}`); },
  async prepnon(d) { if (aConf !== 'prep') { aConf = 'prep'; dessine(); return; } await annulePrep(d.id); filtre.pt = 'attente'; aConf = ''; dessine(); toast('Préparation annulée, matériel remis en stock. Rangez-le à son adresse.'); },
  chantier(d) { gardeCh(nomCh(d.k) === nomCh(chantier) ? '' : d.k); dessine(); },
  confirme(d) { panier[d.i].ok = panier[d.i].q; delete errP[d.i]; gardePanier(); dessine(); $('.valide .p')?.focus({ preventScroll: true }); },
  appro: d => ouvre('appro', { i: d.i }), delais: () => ouvre('delais'),
  encore: d => bouge(d.i, 1), moins: d => bouge(d.i, -1), oter(d) { const x = panier[d.i]; mets(d.i, 0); dessine(); $('#vue h1')?.focus({ preventScroll: true }); toast(`${art(d.i).nom} : retiré du panier.`, ['Remettre', () => { panier[d.i] = x; gardePanier(); dessine(); }]); },
  async annulefin() { const l = fin.l; for (let k = 0; k < 40 && !l.every(x => mvts.some(m => m.id === x.id)); k++) { await pause(50); donnees(); } if (fin.p && !fin.ajout) await annulePrep(fin.p); else for (const x of l) await annule(x.id); fin = { l, annule: true }; dessine(); $('#vue h1').focus(); },
  async alertes() { if (!SOCLE.api) { toast('Les e-mails se règlent dans la version en ligne.'); return; } ouvre('alertes', { x: await SOCLE.api('alertes') }); },
  plusj: () => { filtre.jn += 60; dessine(); },
  choisir(d) { $('#choix').hidden = true; if (F.kind === 'commande') { $('#lignes').insertAdjacentHTML('beforeend', ligneSaisie(d.id, K.R[d.id].acmd || null)); $('#f-rech').value = ''; document.getElementById('l-' + d.id).focus(); } else { $('#f-i').value = d.id; $('#f-rech').value = art(d.id).nom; apercu(); $('#f-q').focus(); } },
  retirer: (d, e) => e.closest('.lg').remove(),
  async preparer(d) { const l = {}; for (const i of actifs()) if (K.R[i].acmd > 0 && (D.fournisseurs[art(i).four] ? art(i).four : '') === d.f) l[i] = { q: K.R[i].acmd, p: K.R[i].pmp || 0 }; const id = await ajouteCde(d.f, l); await patiente(id); ouvre('commande', { id }); },
  // Deux temps : un appui de travers dans l’historique ne change rien.
  async annuler(d) { if (aConf !== d.id) { aConf = d.id; dessine(); return; } await annule(d.id); aConf = ''; toast('Mouvement annulé, stock recalculé.'); dessine(); },
  async archiver(d) { const a = !art(d.id).archive; if (a && (K.R[d.id].stock > 0 || K.R[d.id].encours > 0)) { dlg.querySelector('.err.g').textContent = 'Il reste du stock ou une livraison attendue. Sortez le stock d’abord, puis archivez.'; return; } await base.merge('articles', d.id, { archive: a }); ferme(); toast(a ? 'Article archivé.' : 'Article réactivé.', ['Annuler', () => base.merge('articles', d.id, { archive: !a })]); },
  async copier(d) { const t = texteCde(d.id); try { await navigator.clipboard.writeText(t); toast('Texte de la commande copié.'); } catch { ouvre('texte', { txt: t }); } },
  async annulercde(d) { await base.merge('commandes', d.id, { statut: 'annulee' }); ferme(); toast('Commande annulée.', ['Rétablir', () => base.merge('commandes', d.id, { statut: 'brouillon' })]); },
  async solder(d) { await base.merge('commandes', d.id, { statut: 'soldee' }); ferme(); toast('Commande close.', ['Rouvrir', () => base.merge('commandes', d.id, { statut: 'envoyee' })]); },
  imprimer: () => ouvre('imprimer'),
  exporter: () => sauve('stock', 'Stock', [['Nom', 46], ['Référence', 15], ['Référence fournisseur', 18], ['Adresse', 13], ['Stock', 10], ['Unité', 10], ['État', 20], ['Fournisseur', 24], ['Prix', 10], ['Délai', 10], ['Conditionnement', 18], ['Conso mois', 11], ['Classe', 10], ['Sécurité', 11], ['Point de commande', 14], ['Niveau cible', 11], ['En commande', 13], ['À commander', 13]],
    actifs().sort(tri).map(i => { const a = art(i), r = K.R[i]; return [a.nom, a.ref, a.refF, a.lieu, r.stock, a.unite, ETAT[r.etat], a.four ? nomF(a.four) : '', Calc.net(r.pmp) || '', r.L, a.lot || 1, Calc.net(r.d * 30), r.abc, r.ss, r.rop, r.cible, r.encours, r.acmd]; })),
  exporterj: () => ouvre('export'),
  async annuleexp(d) { const e = D.reglages.erp.x[d.id]; await base.merge('reglages', 'erp', { x: { [d.id]: null } }); redessineExp(); toast('Ces saisies seront dans le prochain fichier.', ['Remettre', () => garde(async () => { await base.merge('reglages', 'erp', { x: { [d.id]: e } }); redessineExp(); })]); },
  // Tout l’historique entre deux dates ; la recherche et les autres filtres de la page s’appliquent.
  histoexcel(o) {
    const L = saisies(o), an = L.some(m => K.annules.has(m.id));
    return sauve('historique', 'Historique', [['Date', 13, 'date'], ['Heure', 10, 'heure'], ['Type de saisie', 23], ['Article', 46], ['Numéro', 15], ['Quantité', 12], ['Unité', 10], ['Stock compté', 12], ['Chantier', 24], ['Ancienne adresse', 15], ['Nouvelle adresse', 15], ['Personne', 20], ['Précision', 26], ['Commentaire', 30], ['Annulé', 11]],
      L.map(m => [m.d, m.d, motGenre(m), art(m.i).nom, art(m.i).ref, m.t === 'A' ? '' : m.q, m.t === 'A' ? '' : art(m.i).unite, m.n, m.h, m.av, m.ap, nomU(m.u), precision(m), m.c, an ? K.annules.has(m.id) ? 'Oui' : 'Non' : '']));
  },
  demo: () => lanceDemo(), quitterdemo: () => { mem.set('sessionStorage', 'stock.demo', null); location.reload(); }
};
// champ : identifiant du champ à corriger, où le message s’affiche.
const oblige = (c, m, champ) => { if (!c) throw { saisie: m, champ }; };
const pos = (n, l, zero = true) => { const s = V(n); if (!s.trim()) return null; const v = num(s); oblige(v !== null && (zero ? v >= 0 : v > 0), `${l} : saisissez un nombre ${zero ? 'positif' : 'supérieur à zéro'}.`, 'f-' + n); return v; };
const lignesF = () => { const o = {}; for (const e of dlg.querySelectorAll('[data-l]')) { const v = e.value.trim() ? num(e.value) : 0; oblige(v !== null && v >= 0, `${art(e.dataset.l).nom} : quantité à corriger.`, e.id); if (v > 0) o[e.dataset.l] = v; } return o; };
// Adresse libre, mais une adresse inconnue se confirme : une faute de frappe perdrait l’article.
const vers = () => { const t = V('vers').trim().replace(/\s+/g, ' ').toUpperCase(), x = serre(t); oblige(x, 'Écrivez une adresse.', 'f-vers'); const c = Object.keys(adresses()).find(y => serre(y) === x); if (c) return c; if (F.neuve !== t) { F.neuve = t; oblige(false, `${t} : nouvelle adresse. Appuyez encore pour la créer.`, 'f-vers'); } return t; };
const ENV = {
  async panier() {
    tais();
    const L = Object.entries(panier).filter(([i]) => K.R[i]); errP = {};
    for (const [i, x] of L) if (!(x.q > 0)) errP[i] = 'Indiquez la quantité.'; else if (x.t === 'S' && K.R[i].stock > 0 && surplus(i, x.q) && x.ok !== x.q) errP[i] = `Stock : ${nb(K.R[i].stock)}. Vous prenez bien ${nb(x.q)} ?`;
    const pr = pour();
    dessine(); const f = document.querySelector('#vue [aria-invalid]'); if (f) { const n = Object.keys(errP).length; f.focus(); throw { saisie: n < 2 ? 'Rien n’est enregistré : une quantité est à vérifier.' : `Rien n’est enregistré : ${n} quantités sont à vérifier.` }; }
    if (prepare() && !pr) { oblige(chantier.trim(), 'Écrivez le nom ou le numéro du chantier.', 'ch'); oblige(prepa.lieu?.trim(), 'Écrivez où vous rangez le matériel.', 'en'); }
    // L’identifiant est fixé dès l’ajout au panier : un nouvel essai après une coupure n’enregistre rien deux fois.
    const h = pr ? pr.h : L.some(([, x]) => x.t !== 'E') ? chantierDe(chantier) : ''; let g = pr?.id;
    if (prepare() && !pr) { g = prepa.id && (!P[prepa.id] || P[prepa.id].statut === 'attente') ? prepa.id : uid8(); gardePrepa({ ...prepa, id: g }); const lieu = prepa.lieu.trim().replace(/\s+/g, ' '); await base.set('preparations', g, { h, lieu: endroits().find(x => nomCh(x) === nomCh(lieu)) || lieu, statut: 'attente', u: moi.id, d: Date.now() }); }
    const m = Object.fromEntries(L.map(([i, x]) => [x.id, { d: Date.now(), u: moi.id, ...(x.t === 'S' ? sortie(i, x.q, 'conso') : { t: 'E', i, q: x.q, r: x.t === 'R' ? 'retour' : 'achat' }), ...(h && x.t !== 'E' ? { h } : {}), ...(g ? { g } : {}) }])); await consigne('journal', m);
    panier = {}; gardePanier(); gardeCh(''); if (g) gardePrepa({}); filtre.q = ''; if (g) filtre.pt = 'attente'; fin = { h, p: g, ajout: !!pr, l: L.map(([i, x]) => ({ i, t: x.t, q: x.q, id: x.id, k: m[x.id].k })) }; dessine(); scrollTo(0, 0); $('#vue h1').focus({ preventScroll: true });
  },
  async alertes(fin) { await SOCLE.api('alertes', { mails: V('mails').split(/[\s,;]+/), expediteur: V('expediteur'), cle: V('cle'), actif: $('#f-actif').checked }); if (fin === '0') await SOCLE.api('alertes/essai', {}); ferme(); toast(fin === '0' ? 'E-mail d’essai envoyé. Regardez aussi dans les indésirables.' : 'Réglages enregistrés.'); },
  async mouvement(fin) {
    const t = V('t'), i = V('i'); oblige(K.R[i], 'Choisissez un article dans la liste.', 'f-rech'); const q = pos('q', 'Quantité', t === 'I'); oblige(q !== null, 'Indiquez la quantité.', 'f-q');
    const r = K.R[i], m = { t, i, c: V('c').trim() }; if (!m.c) delete m.c;
    if (t === 'I') Object.assign(m, { q: Calc.net(q - r.stock), n: q, r: 'compte' });
    else { m.r = V('r'); m.q = t === 'E' ? q : -q; if (t === 'S' && surplus(i, q)) { oblige(['conso', 'resa'].includes(m.r), `Le stock n’affiche que ${nb(r.stock)}. Il faut d’abord recompter l’article.`, 'f-q'); if (r.stock > 0 && F.sur !== i + q) { F.sur = i + q; oblige(false, `Le stock n’affiche que ${nb(r.stock)}. Si vous en avez bien sorti ${nb(q)}, appuyez encore sur « Enregistrer ».`, 'f-q'); } Object.assign(m, sortie(i, q, m.r)); } if (t === 'S' || m.r === 'retour') { const h = chantierDe(V('h')); if (h) m.h = h; } if (t === 'E') { const p = pos('p', 'Prix'); if (p) m.p = p; } }
    const [id] = await ecrisMvts([m]); const msg = t === 'I' ? (m.q ? 'Stock corrigé.' : 'Le compte est bon.') : `${art(i).nom} : ${m.q > 0 ? '+' : ''}${nb(m.q)} enregistré.`;
    ferme(); if (fin === '0') ouvre('mouvement', { t }); toast(msg, ['Annuler', () => garde(async () => { for (let k = 0; k < 40 && !mvts.some(x => x.id === id); k++) { await pause(50); donnees(); } await annule(id); toast('Mouvement annulé.'); })]);
  },
  async article() {
    const id = F.arg.id, nom = V('nom').trim(), ref = V('ref').trim(); oblige(nom, 'Indiquez la désignation de l’article.', 'f-nom');
    oblige(!ref || !Object.keys(D.articles).some(x => x !== id && (art(x).ref || '').toLowerCase() === ref.toLowerCase()), 'Cette référence existe déjà.', 'f-ref'); 
    const rsv = pos('reserve', 'Réservé') || 0, x = { nom, ref, refF: V('refF').trim(), unite: V('unite').trim(), lieu: V('lieu').trim(), mode: V('mode'), prix: pos('prix', 'Prix'), lot: pos('lot', 'Conditionnement', false), consoMois: pos('consoMois', 'Consommation'), svc: num(V('svc')), delai: pos('delai', 'Délai'), ecart: pos('ecart', 'Écart du délai'), ss: pos('ss', 'Stock de sécurité'), mini: pos('mini', 'Commander à partir de'), maxi: pos('maxi', 'Recompléter jusqu’à') };
    if (x.mode === 'manuel') { oblige(x.mini !== null && x.maxi !== null, 'Indiquez à partir de quand commander, et jusqu’à combien recompléter.', x.mini === null ? 'f-mini' : 'f-maxi'); oblige(x.maxi > x.mini && x.mini >= (x.ss || 0), 'L’ordre attendu est : sécurité, puis seuil de commande, puis niveau à recompléter.', 'f-maxi'); }
    if (!id || rsv !== K.R[id].reserve) Object.assign(x, { reserve: rsv, resD: Date.now() });
    const st = id ? null : pos('stock', 'Quantité en stock'), nf = V('nfour').trim(); x.four = V('four'); oblige(x.four !== '+' || nf, 'Donnez un nom au fournisseur.', 'f-nfour');
    if (x.four === '+') x.four = await trouveFour(nf);
    const nid = id || uid8(); await base.merge('articles', nid, x); if (st) await ecrisMvts([{ t: 'E', i: nid, q: st, r: 'initial' }]);
    ferme(); toast(id ? 'Article modifié.' : 'Article ajouté.');
  },
  async four() { const nom = V('nom').trim(); oblige(nom, 'Donnez un nom au fournisseur.', 'f-nom'); await base.merge('fournisseurs', F.arg.id || uid8(), { nom, mail: V('mail').trim(), tel: V('tel').trim(), delai: pos('delai', 'Délai'), ecart: pos('ecart', 'Écart') }); ferme(); toast('Fournisseur enregistré.'); },
  async creeadr() { const l = serieAdr(), deja = creees(), n = l.filter(c => !deja[c]); oblige(n.length, l.length > 1 ? 'Ces adresses existent déjà.' : 'Cette adresse existe déjà.'); await base.merge('reglages', 'adresses', { l: Object.fromEntries(n.map(c => [c, 1])) }); ferme(); toast(n.length > 1 ? `${nb(n.length)} adresses créées.` : `Adresse ${n[0]} créée.`); },
  async adresse() { const c = F.arg.c, l = adresses()[c] || [], v = vers(); oblige(v !== c, 'Choisissez une autre adresse.', 'f-vers'); const pose = x => base.articles(Object.fromEntries(l.map(i => [i, { lieu: x }]))); await pose(v); ferme(); toast(`${plur(l.length, 'article')} à l’adresse ${v}.`, ['Annuler', () => garde(() => pose(c))]); },
  async export() {
    donnees(); const o = choixErp(); oblige(o.du, 'Choisissez la première date.', 'f-du'); oblige(o.au, 'Choisissez la dernière date.', 'f-au'); oblige(o.du <= o.au, 'La dernière date est avant la première.', 'f-au');
    if (V('quoi') !== 'erp') { await ACT.histoexcel(o); ferme(); return; }
    oblige(o.t, 'Cochez au moins une sorte de saisie.'); const c = {}; for (const [k, m] of [['doc', 'le numéro de document'], ['mag', 'le code magasin'], ['unite', 'le code unité']]) { c[k] = V(k).trim().toUpperCase(); oblige(c[k], `Écrivez ${m}.`, 'f-' + k); }
    const { L } = Calc.erp(mvts, faitsErp(), o, isoJ); oblige(L.length, 'Aucune nouvelle saisie entre ces dates.'); const sans = [...new Set(L.filter(l => !art(l.i).ref).map(l => art(l.i).nom))]; oblige(!sans.length, `Sans numéro, l’ERP ne reconnaît pas l’article. Ajoutez la référence de : ${sans.slice(0, 3).join(', ')}${sans.length > 3 ? '…' : ''}`);
    oblige(dl, 'Votre navigateur ne permet pas d’enregistrer le fichier.'); await chargeExcel(); const fin = mvts.reduce((a, m) => Math.max(a, m.d), 0), un = i => { const u = (art(i).unite || '').trim(); return !u || /^pi[eè]ces?$/i.test(u) ? c.unite : u.toUpperCase().slice(0, 10); };
    const t = ecrisErp(['Gestion de stock', `Feuille article : ${dt(Date.now())}`], L.map(l => [new Date(l.d), l.q < 0 ? 'Négatif (ajust.)' : 'Positif (ajust.)', c.doc, art(l.i).ref, Math.abs(l.q), art(l.i).nom.slice(0, 50), c.mag, un(l.i)]));
    if (await enregistre('feuille-article', t, L.length)) { await base.merge('reglages', 'erp', { ...c, t: o.t, x: { [uid8()]: { d: fin, du: o.du, au: o.au, t: o.t, u: moi.id, n: L.length, le: Date.now() } } }); ferme(); }
  },
  async endroit() { const t = V('en').trim(); oblige(t, 'Écrivez où le matériel est rangé.', 'f-en'); await base.merge('preparations', F.arg.id, { lieu: t }); ferme(); toast(`Rangé ici : ${t}.`); },
  async lieu() { const i = F.arg.i, v = vers(); await base.merge('articles', i, { lieu: v }); ferme(); toast(`Nouvelle adresse : ${v}.`); },
  async delais() { const L = []; for (const e of dlg.querySelectorAll('[data-dl]')) { const v = e.value.trim() ? num(e.value) : null; oblige(!e.value.trim() || (v !== null && v >= 0), 'Indiquez un nombre de jours, ou laissez vide.', e.id); if (v !== (D.fournisseurs[e.dataset.dl].delai ?? null)) L.push([e.dataset.dl, v]); } for (const [f, delai] of L) await base.merge('fournisseurs', f, { delai }); ferme(); toast(L.length ? `${plur(L.length, 'délai')} enregistré${L.length > 1 ? 's' : ''}.` : 'Aucun changement.'); },
  async appro() { const i = F.arg.i, x = art(i), f = D.fournisseurs[x.four], lot = pos('lot', 'Conditionnement', false), d = pos(f ? 'fdelai' : 'delai', 'Délai'); await base.merge('articles', i, f ? { lot } : { lot, delai: d }); if (f && d !== (f.delai ?? null)) await base.merge('fournisseurs', x.four, { delai: d }); ferme(); toast('Délai et conditionnement enregistrés.'); },
  async nouvcde() { const id = await ajouteCde(V('four'), {}); await patiente(id); ouvre('commande', { id }); },
  async envoi(fin) {
    const id = F.arg.id, l = lignesF(), c = D.commandes[id]; oblige(c.statut === 'brouillon', 'Cette commande vient d’être envoyée par quelqu’un d’autre.'); oblige(fin === '0' || Object.keys(l).length, 'Ajoutez au moins un article avec une quantité.');
    const lignes = {}; for (const i in l) lignes[i] = { q: l[i], p: c.lignes[i]?.p ?? K.R[i]?.pmp ?? 0 }; const x = { ...c, lignes };
    if (fin === '1') { oblige(V('prevue'), 'Indiquez la date de livraison prévue.', 'f-prevue'); Object.assign(x, { statut: 'envoyee', envoi: Date.now(), envu: moi.id, prevue: finJ(V('prevue')) }); }
    await base.set('commandes', id, x); ferme(); toast(fin === '1' ? 'Commande marquée comme envoyée.' : 'Brouillon gardé.');
  },
  async reception() { const o = F.arg.id, l = lignesF(); oblige(Object.keys(l).length, 'Indiquez au moins une quantité reçue.'); for (const i in l) { const z = K.O[o].lignes.find(x => x.i === i); oblige(z && z.reste > 0, `${art(i).nom} vient d’être reçu par quelqu’un d’autre. Rouvrez la commande.`); }
    await ecrisMvts(Object.entries(l).map(([i, q]) => ({ t: 'E', i, q, o, r: 'reception', p: D.commandes[o].lignes[i]?.p || 0 }))); ferme(); toast('Réception enregistrée, stock mis à jour.'); },
  async imprimer() {
    const { h, large } = papier(document.querySelector('[name=o]:checked').value), c = large ? ' class="large"' : '';
    if (SOCLE.fichier) { oblige(dl, 'Votre navigateur ne permet pas d’enregistrer le fichier.'); try { await dl.save({ filename: `stock-${isoJ(Date.now())}.html`, data: `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Stock</title><style>${PAPIER}</style></head><body><div id="papier"${c}>${h}</div><script>onload=()=>print()</${'script'}></body></html>` }); } catch (e) { if (e.code !== 'declined') throw e; return; } ferme(); return; }
    ferme(); $('#papier')?.remove(); document.body.insertAdjacentHTML('beforeend', `<div id="papier"${c}><style>@media print{${PAPIER}}</style>${h}</div>`); print();
  },
  async importer() {
    const p = lisTableau(V('txt')); oblige(!p.erreur, p.erreur, 'f-txt'); oblige(p.l.length, 'Aucune ligne à importer.'); oblige(Object.keys(D.articles).length + p.l.length <= 10000, 'Cette version accepte 10 000 articles au plus.');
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
  async reglages(_, f) { const x = {}; for (const e of f.querySelectorAll('input,select')) { const v = num(e.value); oblige(v !== null && v >= 0, 'Indiquez un nombre positif.', e.id); x[e.name] = v; } await base.merge('reglages', 'general', x); toast('Réglages enregistrés, seuils recalculés.'); }
};
async function chargeExcel() { if (self.lisExcel) return; await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'excel.js'; s.onload = ok; s.onerror = () => ko({ saisie: 'Le lecteur Excel n’a pas pu se charger. Copiez-collez le tableau à la place.' }); document.head.append(s); }); }
async function trouveFour(nom) { const k = Object.keys(D.fournisseurs).find(f => nomF(f).toLowerCase() === nom.toLowerCase()); if (k) return k; const id = uid8(); await base.set('fournisseurs', id, { nom, delai: null, ecart: null }); return id; }
let occupe = false;
async function garde(f, zone, bouton) {
  if (occupe) return; occupe = true; const er = zone?.querySelector('.err.g'); if (er) er.textContent = ''; if (bouton) bouton.disabled = true; const att = setTimeout(() => bouton?.setAttribute('aria-busy', 'true'), 300);
  try { if (erreurBase && !demo) throw {}; donnees(); await f(); } catch (e) {
    const m = e?.saisie || echec(e), c = e?.champ && document.getElementById(e.champ), z = zone?.isConnected ? er : document.querySelector('#vue .err.g'); if (!e?.saisie && !e?.code && e?.message) console.error(e);
    if (bouton) bouton.disabled = false; if (c?.offsetParent) Commun.marque(c, m); else if (z) { z.textContent = m; z.scrollIntoView({ block: 'nearest' }); } else toast(m);
  } finally { occupe = false; clearTimeout(att); if (bouton) { bouton.disabled = false; bouton.removeAttribute('aria-busy'); } }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; e.preventDefault(); const f = ACT[b.dataset.a]; const r = f.constructor.name === 'AsyncFunction' ? garde(() => f(b.dataset, b), b.closest('form'), b) : f(b.dataset, b); });
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (ENV[f.dataset.s]) garde(() => ENV[f.dataset.s](e.submitter?.value, f), f, e.submitter || f.querySelector('.p')); });
document.addEventListener('input', e => { const k = e.target.dataset?.f; if (k && connecte) { filtre[k] = e.target.value; filtre.n = LOT; if (k !== 'q' && k[0] === 'j') filtre.jn = 60; dessine(); if (k === 'q' && scrollY > 200) scrollTo(0, 0); } });
document.addEventListener('input', e => { const i = e.target.dataset?.pq; if (!i || !panier[i]) return; const v = num(e.target.value); mets(i, v > 0 ? v : null); dessineBarre(vue()[0]); if (e.target.hasAttribute('aria-invalid')) { e.target.removeAttribute('aria-invalid'); document.getElementById('ep-' + i)?.remove(); } });
document.addEventListener('input', e => { if (e.target.id !== 'en') return; gardePrepa({ ...prepa, lieu: e.target.value }); for (const b of document.querySelectorAll('[data-a=lieuprep]')) b.setAttribute('aria-pressed', nomCh(b.dataset.k) === nomCh(prepa.lieu)); });
document.addEventListener('input', e => { if (e.target.id !== 'ch') return; gardeCh(e.target.value); for (const b of document.querySelectorAll('[data-a=chantier]')) b.setAttribute('aria-pressed', nomCh(b.dataset.k) === nomCh(chantier)); });
document.addEventListener('input', e => { const i = e.target.dataset?.iv; if (!i) return; compte[i] = num(e.target.value); majInv(i); });
document.addEventListener('change', e => { if (e.target.name === 'taille') Commun.taille(e.target.value); });
addEventListener('hashchange', () => { if (dlg.open) ferme(); dessine(); });
history.scrollRestoration = 'manual';

/* ---------- Connexion ---------- */
let etatCo = 'attente', moiCap = null, lectureR = false;
function ecranConnexion() {
  if (connecte) return; $('#nav').hidden = true; vueMontee = ''; const v = $('#vue');
  if (etatCo === 'attente') { if (!document.body.classList.contains('app')) v.innerHTML = ATTENTE; return; }
  if (etatCo === 'refus') { v.innerHTML = `<div class="entree"><h1>Connexion impossible</h1><p>L’application n’a pas pu ouvrir le stock partagé.</p><div class="act"><button class="p" data-a="recharge">Réessayer</button><button class="l" data-a="demo">Voir un exemple rempli</button></div></div>`; return; }
}
async function ouvreSession(nom) { moi.nom = nom; connecte = true; litPanier(); dessine(); presence(); }
async function presence() { if (demo) return; const room = await SOCLE.use('room'); if (!room) return; room.presence({ u: moi.id }).catch(() => {}); room.onPeers(c => { enLigne = new Set(c.peers.filter(p => p.kind === 'viewer').map(p => p.by || p.presence.u).filter(x => typeof x === 'string' && D.utilisateurs[x])); if (vue()[0] === 'equipe') dessine(); }, () => {}); }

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
async function demarre() {
  if (mem.get('sessionStorage', 'stock.demo')) lanceDemo();
  else ecranConnexion();
  if (!self.SOCLE?.use) { etatCo = 'refus'; ecranConnexion(); return; }
  SOCLE.use('downloads').then(x => { dl = x; });
  const [d, u] = await Promise.all([SOCLE.use('db'), SOCLE.use('user')]);
  const montre = e => { etatCo = e; if (!demo) { moi = moiCap; lecture = lectureR; base = baseR; ecranConnexion(); } };
  if (!d) return montre('refus');
  const me = u ? await u.me() : null;
  moiCap = me?.id ? { id: me.id, propose: me.name } : { id: 'poste-' + appareil, declare: true, propose: me?.name || '' };
  lectureR = (u ? await u.can('data.write') : null) === false; baseR = baseReelle(d);
  for (let k = 0; k < 100 && !(pret.utilisateurs && pret.connexions) && !erreurBase; k++) await pause(150);
  if (erreurBase || !pret.utilisateurs) return montre('refus');
  montre('pret'); if (!demo) await ouvreSession(moiCap.propose);
}
demarre();
}