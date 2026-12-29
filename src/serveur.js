// Gestion de stock : serveur Cloudflare. Un seul objet durable garde la base SQLite et reçoit toutes les écritures, l’une après l’autre.
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { DurableObject } from 'cloudflare:workers';
const scrypt = promisify(crypto.scrypt);

export default {
  fetch(req, env) {
    if (!new URL(req.url).pathname.startsWith('/api/')) return new Response('Page introuvable', { status: 404 });
    return env.STOCK.get(env.STOCK.idFromName('stock'), { locationHint: 'weur' }).fetch(req); // base créée de préférence en Europe de l’Ouest
  }
};
export class Stock extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.n = noyau(ctx, env); }
  fetch(req) { return this.n.traite(req); }
  webSocketMessage() {}
  webSocketClose(ws) { try { ws.close(); } catch {} this.n.presence(ws); }
  webSocketError(ws) { this.n.presence(ws); }
}

function noyau(ctx, env) {
const sql = ctx.storage.sql, bd = { prepare: q => ({ all: (...a) => sql.exec(q, ...a).toArray(), get: (...a) => sql.exec(q, ...a).toArray()[0], run: (...a) => { sql.exec(q, ...a); } }) };
sql.exec(`CREATE TABLE IF NOT EXISTS docs(c TEXT, id TEXT, v INTEGER, data TEXT, PRIMARY KEY(c,id));
CREATE TABLE IF NOT EXISTS comptes(id TEXT PRIMARY KEY, identifiant TEXT UNIQUE, nom TEXT, admin INTEGER, actif INTEGER, provisoire INTEGER, sel TEXT, hash TEXT);
CREATE TABLE IF NOT EXISTS sessions(jeton TEXT PRIMARY KEY, compte TEXT, expire INTEGER);
CREATE TABLE IF NOT EXISTS essais(k TEXT PRIMARY KEY, n INTEGER, t INTEGER);`);

/* ---------- Documents : en mémoire, écrits aussitôt dans la base ---------- */
const COLL = ['articles', 'fournisseurs', 'commandes', 'journal', 'connexions', 'reglages'];
const M = Object.fromEntries(COLL.map(c => [c, new Map()]));
for (const r of bd.prepare('SELECT * FROM docs').all()) M[r.c]?.set(r.id, { v: r.v, data: JSON.parse(r.data) });
const insDoc = bd.prepare('INSERT INTO docs VALUES(?,?,?,?) ON CONFLICT(c,id) DO UPDATE SET v=excluded.v, data=excluded.data');
function range(c, id, data) { const v = (M[c].get(id)?.v || 0) + 1; insDoc.run(c, id, v, JSON.stringify(data)); M[c].set(id, { v, data }); diffuse({ c, id, v, data }); return { c, id, v, data }; }
const objet = x => x && typeof x === 'object' && !Array.isArray(x);
const fusion = (a, b) => { const o = { ...a }; for (const k in b) o[k] = objet(b[k]) ? fusion(objet(o[k]) ? o[k] : {}, b[k]) : b[k]; return o; };

/* ---------- Comptes et sessions ---------- */
const hache = async (mdp, sel) => (await scrypt(mdp, sel, 64)).toString('hex');
const empreinte = j => crypto.createHash('sha256').update(j).digest('hex');
const nbComptes = () => bd.prepare('SELECT count(*) n FROM comptes').get().n;
const compte = id => bd.prepare('SELECT * FROM comptes WHERE id=?').get(id);
const utilisateurs = () => { const o = { navision: { nom: 'Reprise Navision', systeme: true } }; for (const r of bd.prepare('SELECT id,nom,actif FROM comptes').all()) o[r.id] = { nom: r.nom, inactif: !r.actif }; return o; };
const vueCompte = r => ({ id: r.id, identifiant: r.identifiant, nom: r.nom, admin: !!r.admin, actif: !!r.actif, provisoire: !!r.provisoire });
const code = (env.CODE_INSTALLATION || '').trim().toLowerCase();
class Refus extends Error { constructor(code, message, http = 400) { super(message); this.code = code; this.http = http; } }
const verif = (ok, m, code = 'refus', h = 400) => { if (!ok) throw new Refus(code, m, h); };
const texte = (x, max, m) => { verif(typeof x === 'string' && x.trim() && x.trim().length <= max, m); return x.trim(); };
const mdpValide = x => { verif(typeof x === 'string' && x.length >= 8 && x.length <= 200, 'Le mot de passe doit faire au moins 8 caractères.'); return x; };
async function creeCompte({ identifiant, nom, mdp, admin, provisoire }, premier) {
  identifiant = texte(identifiant, 40, 'Indiquez un identifiant.').toLowerCase(); verif(/^[a-z0-9._-]+$/.test(identifiant), 'Identifiant : lettres sans accent, chiffres, point ou tiret, sans espace.');
  nom = texte(nom, 60, 'Indiquez un nom.'); mdpValide(mdp); const sel = crypto.randomBytes(16).toString('hex'), hash = await hache(mdp, sel), id = 'c' + crypto.randomBytes(8).toString('hex');
  verif(!premier || !nbComptes(), 'L’application est déjà installée.');
  verif(!bd.prepare('SELECT 1 FROM comptes WHERE identifiant=? OR lower(nom)=lower(?)').get(identifiant, nom), 'Cet identifiant ou ce nom est déjà pris.');
  bd.prepare('INSERT INTO comptes VALUES(?,?,?,?,1,?,?,?)').run(id, identifiant, nom, admin ? 1 : 0, provisoire ? 1 : 0, sel, hash); diffuse({ c: 'utilisateurs', tout: utilisateurs() }); return compte(id);
}
const DUREE = 30 * 864e5;
function ouvreSession(req, res, id) {
  const j = crypto.randomBytes(32).toString('base64url'), t = Date.now(); bd.prepare('DELETE FROM sessions WHERE expire<?').run(t); bd.prepare('INSERT INTO sessions VALUES(?,?,?)').run(empreinte(j), id, t + DUREE);
  const s = req.https ? '; Secure' : ''; res.setHeader('Set-Cookie', `stock=${j}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${DUREE / 1000}${s}`);
  const mois = new Date(t).toISOString().slice(0, 7), d = M.connexions.get(mois)?.data || { m: {} }; range('connexions', mois, { m: { ...d.m, [crypto.randomBytes(6).toString('hex')]: { u: id, d: t } } });
}
const jeton = req => /(?:^|;\s*)stock=([\w-]+)/.exec(req.cookie || '')?.[1];
function quiEst(req) { const j = jeton(req); if (!j) return null; const s = bd.prepare('SELECT * FROM sessions WHERE jeton=? AND expire>?').get(empreinte(j), Date.now()); const r = s && compte(s.compte); return r?.actif ? r : null; }
const deconnecte = (id, sauf) => { bd.prepare('DELETE FROM sessions WHERE compte=? AND jeton<>?').run(id, sauf || ''); for (const w of ctx.getWebSockets(id)) if (w.deserializeAttachment().j !== sauf) w.close(4001, 'session'); };
// Essais ratés gardés en base : la limite tient même quand le serveur se met en veille.
const ATTENTE = 5 * 60e3, vu = k => bd.prepare('SELECT * FROM essais WHERE k=? AND t>?').get(k, Date.now() - ATTENTE);
const freine = (k, max = 6) => verif((vu(k)?.n || 0) < max, 'Trop d’essais. Réessayez dans 5 minutes.', 'attente', 429);
const rate = k => { const n = (vu(k)?.n || 0) + 1; bd.prepare('DELETE FROM essais WHERE t<=?').run(Date.now() - ATTENTE); bd.prepare('INSERT INTO essais VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, t=excluded.t').run(k, n, Date.now()); };
const oublie = k => bd.prepare('DELETE FROM essais WHERE k=?').run(k);

/* ---------- Temps réel : la connexion reste ouverte même quand le serveur dort ---------- */
ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
const ouverts = sauf => ctx.getWebSockets().filter(w => w !== sauf && w.readyState === 1);
function diffuse(m, sauf) { const t = JSON.stringify(m); for (const w of ouverts(sauf)) try { w.send(t); } catch {} }
const presence = sauf => diffuse({ presence: [...new Set(ouverts(sauf).map(w => w.deserializeAttachment().u))] }, sauf);

/* ---------- Règles d’écriture : le serveur décide de l’auteur, de l’heure et du stock ---------- */
const ID = /^[\w.-]{1,80}$/, MOTIFS = { S: ['conso', 'resa', 'perte', 'retourf'], E: ['achat', 'retour', 'initial', 'reception'], ADMIN: ['import', 'zero', 'initial'] };
const arr = x => Math.round(x * 1000) / 1000, nombre = x => typeof x === 'number' && isFinite(x) && Math.abs(x) <= 1e9;
function* mouvements() { for (const { data } of M.journal.values()) for (const [id, m] of Object.entries(data.m)) yield [id, m]; }
function ecrisJournal(doc, v, u) {
  verif(objet(v?.m), 'Mouvement incomplet.'); const L = Object.entries(v.m); verif(L.length && L.length <= 400, 'Trop de mouvements en une fois.');
  const tous = new Map(mouvements()), annules = new Set(), stock = {}; for (const m of tous.values()) if (m.t === 'X') annules.add(m.a);
  const veut = new Set(L.map(([, m]) => m?.i)); for (const [id, m] of tous) if (veut.has(m.i) && m.t !== 'X' && !annules.has(id)) stock[m.i] = arr((stock[m.i] || 0) + m.q);
  const neuf = {};
  for (const [id, m] of L) {
    verif(ID.test(id) && objet(m) && typeof m.i === 'string' && ID.test(m.i), 'Mouvement incomplet.'); if (tous.has(id)) continue; // déjà reçu : nouvel envoi du même mouvement
    const o = { t: m.t, i: m.i, u: u.id, d: Date.now() }, s = stock[m.i] || 0;
    if (m.t === 'X') { const v = tous.get(m.a); verif(v && v.t !== 'X' && v.i === m.i, 'Mouvement à annuler introuvable.'); if (annules.has(m.a)) continue; o.a = m.a; o.q = 0; }
    else if (m.t === 'I') { verif(nombre(m.n) && m.n >= 0, 'Quantité comptée non valable.'); o.n = arr(m.n); o.q = arr(m.n - s); o.r = 'compte'; }
    else {
      const adm = MOTIFS.ADMIN.includes(m.r) && u.admin; verif((m.t === 'S' || m.t === 'E') && (adm || MOTIFS[m.t].includes(m.r)), 'Motif de mouvement non autorisé.');
      verif(nombre(m.q) && (m.t === 'S' ? m.q < 0 : m.q > 0), 'Quantité non valable.'); o.q = arr(m.q); o.r = m.r;
      if (m.t === 'S') verif(-o.q <= s || m.r === 'import', `Il n’en reste que ${String(s).replace('.', ',')} en stock : quelqu’un vient peut-être d’en prendre.`, 'stock', 409);
      if (nombre(m.p) && m.p >= 0) o.p = m.p; if (m.o !== undefined) { verif(M.commandes.has(m.o), 'Commande introuvable.'); o.o = m.o; }
    }
    if (m.c) o.c = String(m.c).slice(0, 200); stock[m.i] = arr(s + o.q); neuf[id] = o;
  }
  return range('journal', doc, { m: { ...(M.journal.get(doc)?.data.m), ...neuf } });
}
const STATUTS = ['brouillon', 'envoyee', 'soldee', 'annulee'];
function ecris({ op, c, id, v }, u) {
  verif(['set', 'merge'].includes(op) && M[c] && c !== 'connexions' && typeof id === 'string' && ID.test(id) && objet(v), 'Écriture non valable.');
  if (c === 'journal') return ecrisJournal(id, v, u);
  const old = M[c].get(id)?.data; let n = op === 'set' ? v : fusion(old || {}, v);
  if (c === 'commandes') { verif(STATUTS.includes(n.statut) && objet(n.lignes) && Object.entries(n.lignes).every(([i, l]) => ID.test(i) && objet(l) && nombre(l.q) && l.q >= 0), 'Commande non valable.'); n = { ...n, u: old?.u || u.id, d: old?.d || Date.now() }; if (n.statut === 'envoyee' && !old?.envu) Object.assign(n, { envu: u.id, envoi: Date.now() }); }
  else verif(u.admin, 'Réservé aux administrateurs.', 'droit', 403);
  verif(JSON.stringify(n).length < 1e6, 'Document trop volumineux.'); return range(c, id, n);
}
function restaure(s) {
  verif(objet(s) && s.format === 'gestion-stock-1' && objet(s.docs), 'Ce fichier n’est pas une sauvegarde de l’application.'); verif(!M.articles.size && !M.journal.size, 'La base contient déjà des articles : la sauvegarde ne se charge que dans une base vide.', 'refus', 409);
  const L = []; for (const c of ['articles', 'fournisseurs', 'commandes', 'journal', 'reglages']) for (const [id, d] of Object.entries(s.docs[c] || {})) { verif(ID.test(id) && objet(d) && (!['articles', 'journal'].includes(c) || objet(d.m)), 'Sauvegarde abîmée : rien n’a été chargé.'); L.push([c, id, d]); }
  ctx.storage.transactionSync(() => { for (const [c, id, d] of L) insDoc.run(c, id, 1, JSON.stringify(d)); });
  for (const [c, id, d] of L) M[c].set(id, { v: 1, data: d }); diffuse({ recharge: true });
}

/* ---------- Requêtes ---------- */
async function corps({ req }, max = 2e6) {
  verif(Number(req.headers.get('content-length') || 0) <= max, 'Envoi trop volumineux.', 'refus', 413); const t = await req.text(); verif(t.length <= max, 'Envoi trop volumineux.', 'refus', 413);
  try { return JSON.parse(t || '{}', (k, x) => { if (k === '__proto__' || k === 'constructor' || k === 'prototype') throw 0; return x; }) || {}; } catch { throw new Refus('refus', 'Envoi illisible.'); }
}
const tout = () => { const o = { utilisateurs: Object.fromEntries(Object.entries(utilisateurs()).map(([k, d]) => [k, { v: 0, data: d }])) }; for (const c of COLL) o[c] = Object.fromEntries(M[c]); return o; };

const API = {
  'GET /api/etat': (req, res, u) => ({ installe: nbComptes() > 0, moi: u && vueCompte(u) }),
  async 'POST /api/installer'(req, res) {
    verif(!nbComptes(), 'L’application est déjà installée.'); verif(code, 'Aucun code d’installation n’a été choisi. Ajoutez le secret CODE_INSTALLATION dans les réglages Cloudflare de l’application.'); freine('install', 12);
    const b = await corps(req); if (String(b.code || '').trim().toLowerCase() !== code) { rate('install'); throw new Refus('refus', 'Code d’installation incorrect. C’est celui que vous avez choisi à la mise en ligne.'); }
    const r = await creeCompte({ ...b, admin: true }, true); ouvreSession(req, res, r.id); return { moi: vueCompte(r) };
  },
  async 'POST /api/entrer'(req, res) {
    const b = await corps(req), i = String(b.identifiant || '').trim().toLowerCase().slice(0, 60), k = i + '|' + req.ip; freine(k); freine(i, 40); rate(k); rate(i); // compté avant la vérification : une rafale d’essais simultanés ne passe pas
    const r = bd.prepare('SELECT * FROM comptes WHERE identifiant=?').get(i), h = await hache(String(b.mdp || '').slice(0, 200), r?.sel || 'x');
    if (!r || !r.actif || !crypto.timingSafeEqual(Buffer.from(h), Buffer.from(r.hash))) throw new Refus('refus', 'Identifiant ou mot de passe incorrect.', 401);
    oublie(k); oublie(i); ouvreSession(req, res, r.id); return { moi: vueCompte(r) };
  },
  'POST /api/sortir'(req, res) { const j = jeton(req); if (j) bd.prepare('DELETE FROM sessions WHERE jeton=?').run(empreinte(j)); res.setHeader('Set-Cookie', 'stock=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'); return {}; }
};
const PRIVE = {
  async 'POST /api/motdepasse'(req, res, u) { freine('mdp' + u.id); const b = await corps(req), h = await hache(String(b.ancien || '').slice(0, 200), u.sel); if (h !== u.hash) { rate('mdp' + u.id); throw new Refus('refus', 'Mot de passe actuel incorrect.'); } mdpValide(b.mdp); verif(b.mdp !== b.ancien, 'Choisissez un mot de passe différent.'); const sel = crypto.randomBytes(16).toString('hex'); bd.prepare('UPDATE comptes SET sel=?,hash=?,provisoire=0 WHERE id=?').run(sel, await hache(b.mdp, sel), u.id); deconnecte(u.id, empreinte(jeton(req))); return {}; }
};
const TRAVAIL = {
  'GET /api/tout': () => tout(),
  'POST /api/ecrire': async (req, res, u) => ecris(await corps(req), u)
};
const ADMIN = {
  'GET /api/comptes': () => bd.prepare('SELECT * FROM comptes ORDER BY nom').all().map(vueCompte),
  'POST /api/comptes': async req => { const b = await corps(req); return vueCompte(await creeCompte({ ...b, provisoire: true })); },
  async 'POST /api/compte'(req, res, u) {
    const b = await corps(req), r = compte(String(b.id)); verif(r, 'Compte introuvable.'); verif(r.id !== u.id, 'Vous ne pouvez pas modifier votre propre compte ici.');
    if (b.mdp !== undefined) { mdpValide(b.mdp); const sel = crypto.randomBytes(16).toString('hex'); bd.prepare('UPDATE comptes SET sel=?,hash=?,provisoire=1 WHERE id=?').run(sel, await hache(b.mdp, sel), r.id); deconnecte(r.id); }
    if (typeof b.actif === 'boolean') { bd.prepare('UPDATE comptes SET actif=? WHERE id=?').run(b.actif ? 1 : 0, r.id); if (!b.actif) deconnecte(r.id); }
    if (typeof b.admin === 'boolean') { bd.prepare('UPDATE comptes SET admin=? WHERE id=?').run(b.admin ? 1 : 0, r.id); deconnecte(r.id); }
    diffuse({ c: 'utilisateurs', tout: utilisateurs() }); return vueCompte(compte(r.id));
  },
  'GET /api/sauvegarde'(req, res) { res.setHeader('Content-Disposition', `attachment; filename="sauvegarde-stock-${new Date().toISOString().slice(0, 10)}.json"`); return { format: 'gestion-stock-1', date: new Date().toISOString(), docs: Object.fromEntries(COLL.map(c => [c, Object.fromEntries([...M[c]].map(([i, d]) => [i, d.data]))])) }; },
  async 'POST /api/restaurer'(req) { restaure(await corps(req, 20e6)); return {}; }
};
async function traite(brut) {
  const url = new URL(brut.url), cle = brut.method + ' ' + url.pathname, h = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  const req = { req: brut, cookie: brut.headers.get('cookie'), ip: brut.headers.get('cf-connecting-ip') || '', https: url.protocol === 'https:' }, res = { setHeader: (k, v) => h.set(k, v) };
  const repond = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: h });
  try {
    const o = brut.headers.get('origin'), ws = cle === 'GET /api/flux';
    if (brut.method === 'POST' || ws) verif(!o || URL.parse(o)?.host === url.host, 'Origine refusée.', 'refus', 403);
    if (brut.method === 'POST') verif(/json/.test(brut.headers.get('content-type') || ''), 'Envoi illisible.', 'refus', 403);
    const u = quiEst(req); if (API[cle]) return repond(await API[cle](req, res, u));
    verif(u, 'Connectez-vous.', 'session', 401); if (PRIVE[cle]) return repond(await PRIVE[cle](req, res, u));
    verif(!u.provisoire, 'Choisissez d’abord votre mot de passe.', 'provisoire', 403);
    if (ws) {
      verif(brut.headers.get('upgrade') === 'websocket', 'Connexion non valable.', 'refus', 426); const [client, serveur] = Object.values(new WebSocketPair());
      ctx.acceptWebSocket(serveur, [u.id]); serveur.serializeAttachment({ u: u.id, j: empreinte(jeton(req)) }); presence(); return new Response(null, { status: 101, webSocket: client });
    }
    if (TRAVAIL[cle]) return repond(await TRAVAIL[cle](req, res, u));
    verif(ADMIN[cle], 'Adresse inconnue.', 'refus', 404); verif(u.admin, 'Réservé aux administrateurs.', 'droit', 403); return repond(await ADMIN[cle](req, res, u));
  } catch (e) { if (!(e instanceof Refus)) console.error(e); return repond({ code: e instanceof Refus ? e.code : 'panne', message: e instanceof Refus ? e.message : 'Erreur du serveur : rien n’a été enregistré.' }, e.http || 500); }
}
return { traite, presence };
}
