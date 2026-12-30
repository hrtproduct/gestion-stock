// Gestion de stock : serveur Cloudflare. Un seul objet durable garde la base SQLite et reçoit toutes les écritures, l’une après l’autre.
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { DurableObject } from 'cloudflare:workers';
import Calc from '../public/calc.js';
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
  alarm() { return this.n.alerte(); }
  webSocketMessage() {}
  webSocketClose(ws) { try { ws.close(); } catch {} this.n.presence(ws); }
  webSocketError(ws) { this.n.presence(ws); }
}

function noyau(ctx, env) {
const sql = ctx.storage.sql, bd = { prepare: q => ({ all: (...a) => sql.exec(q, ...a).toArray(), get: (...a) => sql.exec(q, ...a).toArray()[0], run: (...a) => { sql.exec(q, ...a); } }) };
sql.exec(`CREATE TABLE IF NOT EXISTS docs(c TEXT, id TEXT, v INTEGER, data TEXT, PRIMARY KEY(c,id));
CREATE TABLE IF NOT EXISTS comptes(id TEXT PRIMARY KEY, identifiant TEXT UNIQUE, nom TEXT, admin INTEGER, actif INTEGER, provisoire INTEGER, droits TEXT, sel TEXT, hash TEXT);
CREATE TABLE IF NOT EXISTS sessions(jeton TEXT PRIMARY KEY, compte TEXT, expire INTEGER);
CREATE TABLE IF NOT EXISTS essais(k TEXT PRIMARY KEY, n INTEGER, t INTEGER);
CREATE TABLE IF NOT EXISTS prive(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS signales(i TEXT PRIMARY KEY, etat TEXT);`);

/* ---------- Documents : en mémoire, écrits aussitôt dans la base ---------- */
const COLL = ['articles', 'fournisseurs', 'commandes', 'journal', 'adressages', 'preparations', 'connexions', 'reglages'];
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
// Tout le monde fait les sorties, les entrées, le comptage et les adresses ; un administrateur a tout.
const DROITS = ['entree', 'inventaire', 'commande', 'article'], droitsDe = r => r.admin ? DROITS : ['entree', 'inventaire'];
const peut = (u, d) => verif(droitsDe(u).includes(d), 'Vous n’avez pas cette autorisation. Demandez à un administrateur.', 'droit', 403);
// Un administrateur a un mot de passe ; les autres ont un code de 4 chiffres, donné par lui.
const vueCompte = r => ({ id: r.id, mdp: !!r.admin, code: !r.admin && !!r.hash, nom: r.nom, droits: droitsDe(r), admin: !!r.admin, actif: !!r.actif, provisoire: !!r.provisoire });
const code = (env.CODE_INSTALLATION || '').trim().toLowerCase();
class Refus extends Error { constructor(code, message, http = 400) { super(message); this.code = code; this.http = http; } }
const verif = (ok, m, code = 'refus', h = 400) => { if (!ok) throw new Refus(code, m, h); };
const texte = (x, max, m) => { verif(typeof x === 'string' && x.trim() && x.trim().length <= max, m); return x.trim(); };
const codeValide = x => { verif(typeof x === 'string' && /^\d{4}$/.test(x), 'Le code doit avoir 4 chiffres.'); return x; };
const mdpValide = x => { verif(typeof x === 'string' && x.length >= 8 && x.length <= 200, 'Le mot de passe doit faire au moins 8 caractères.'); return x; };
async function creeCompte({ nom, mdp, code, admin }, premier) {
  nom = texte(nom, 60, 'Indiquez un nom.'); const secret = admin ? mdpValide(mdp) : codeValide(code), id = 'c' + crypto.randomBytes(8).toString('hex'), sel = crypto.randomBytes(16).toString('hex'), hash = await hache(secret, sel);
  verif(!premier || !nbComptes(), 'L’application est déjà installée.');
  verif(!bd.prepare('SELECT nom FROM comptes').all().some(x => x.nom.toLowerCase() === nom.toLowerCase()), 'Ce nom est déjà pris. Ajoutez une initiale.');
  bd.prepare('INSERT INTO comptes VALUES(?,?,?,?,1,0,?,?,?)').run(id, id, nom, admin ? 1 : 0, '[]', sel, hash); diffuse({ c: 'utilisateurs', tout: utilisateurs() }); return compte(id);
}
/* Un code de 4 chiffres se devine : l’adresse seule ne doit donc pas suffire. Un téléphone doit avoir ouvert une fois le lien de l’équipe. */
const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789', neuveCle = () => Array.from({ length: 10 }, () => alphabet[crypto.randomInt(31)]).join('');
function cleEquipe(neuve) { let k = neuve ? null : lisPrive('equipe'); if (!k) ecrisPrive('equipe', k = neuveCle()); return k; }
const posteConnu = req => nbComptes() > 0 && /(?:^|;\s*)poste=([\w-]+)/.exec(req.cookie || '')?.[1] === empreinte(cleEquipe());
const retiens = (req, res) => res.setHeader('Set-Cookie', `poste=${empreinte(cleEquipe())}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${400 * 86400}${req.https ? '; Secure' : ''}`);
// L’administrateur redonne son mot de passe tous les 30 jours. Les autres ne donnent leur code qu’une fois par téléphone : leur session se prolonge.
const DUREE = 30 * 864e5, LONGUE = 400 * 864e5, duree = id => compte(id).admin ? DUREE : LONGUE;
const temoin = (req, res, j, ms) => res.setHeader('Set-Cookie', `stock=${j}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${ms / 1000}${req.https ? '; Secure' : ''}`);
function prolonge(req, res, u) { const j = jeton(req), t = Date.now() + LONGUE; if (u.admin || bd.prepare('SELECT expire FROM sessions WHERE jeton=?').get(empreinte(j)).expire > t - 7 * 864e5) return; bd.prepare('UPDATE sessions SET expire=? WHERE jeton=?').run(t, empreinte(j)); temoin(req, res, j, LONGUE); retiens(req, res); }
function ouvreSession(req, res, id) {
  const j = crypto.randomBytes(32).toString('base64url'), t = Date.now(); bd.prepare('DELETE FROM sessions WHERE expire<?').run(t); bd.prepare('INSERT INTO sessions VALUES(?,?,?)').run(empreinte(j), id, t + duree(id)); temoin(req, res, j, duree(id));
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

const recharge = id => { for (const w of ctx.getWebSockets(id)) try { w.send('{"recharge":true}'); } catch {} };

/* ---------- Règles d’écriture : le serveur décide de l’auteur, de l’heure et du stock ---------- */
const ID = /^[\w.-]{1,80}$/, MOTIFS = { S: ['conso', 'resa', 'perte', 'retourf'], E: ['achat', 'retour', 'initial', 'reception'], ADMIN: ['import', 'zero', 'initial'] };
const arr = x => Math.round(x * 1000) / 1000, nombre = x => typeof x === 'number' && isFinite(x) && Math.abs(x) <= 1e9;
function* mouvements() { for (const { data } of M.journal.values()) for (const [id, m] of Object.entries(data.m)) yield [id, m]; }
function ecrisJournal(doc, v, u) {
  verif(objet(v?.m), 'Mouvement incomplet.'); const L = Object.entries(v.m); verif(L.length && L.length <= 400, 'Trop de mouvements en une fois.');
  const tous = new Map(mouvements()), annules = new Set(), stock = {}; for (const m of tous.values()) if (m.t === 'X') annules.add(m.a); let der = 0; for (const m of tous.values()) if (m.d > der) der = m.d;
  const veut = new Set(L.map(([, m]) => m?.i)); const vifs = [...tous].filter(([id, m]) => veut.has(m.i) && m.t !== 'X' && !annules.has(id)).map(([id, m]) => ({ ...m, id })).sort(Calc.parDate), refait = i => { stock[i] = vifs.filter(m => m.i === i && !annules.has(m.id)).reduce(Calc.applique, 0); };
  for (const m of vifs) stock[m.i] = Calc.applique(stock[m.i] || 0, m);
  const connus = new Set([...M.articles.values()].flatMap(d => Object.keys(d.data.m)));
  const neuf = {};
  for (const [id, m] of L) {
    verif(ID.test(id) && objet(m) && typeof m.i === 'string' && ID.test(m.i), 'Mouvement incomplet.'); if (tous.has(id)) continue; // déjà reçu : nouvel envoi du même mouvement
    verif(connus.has(m.i) || MOTIFS.ADMIN.includes(m.r), 'Cet article n’existe plus.');
    // Deux mouvements n’ont jamais la même heure : leur ordre reste sûr, même enregistrés d’un seul coup.
    const o = { t: m.t, i: m.i, u: u.id, d: der = Math.max(Date.now(), der + 1) }, s = stock[m.i] || 0;
    if (m.t === 'X') { const v = tous.get(m.a); verif(v && v.t !== 'X' && v.i === m.i, 'Mouvement à annuler introuvable.'); if (v.u !== u.id) peut(u, 'inventaire'); if (annules.has(m.a)) continue; o.a = m.a; o.q = 0; }
    else if (m.t === 'I') { peut(u, 'inventaire'); verif(nombre(m.n) && m.n >= 0, 'Quantité comptée non valable.'); o.n = arr(m.n); o.q = arr(m.n - s); o.r = 'compte'; }
    else {
      const adm = MOTIFS.ADMIN.includes(m.r) && u.admin; verif((m.t === 'S' || m.t === 'E') && (adm || MOTIFS[m.t].includes(m.r)), 'Motif de mouvement non autorisé.');
      if (m.r === 'reception') verif(droitsDe(u).some(x => x === 'entree' || x === 'commande'), 'Vous n’avez pas cette autorisation. Demandez à un administrateur.', 'droit', 403); else if (m.r === 'initial') peut(u, 'article'); else if (m.t === 'E' || m.r === 'perte' || m.r === 'retourf') peut(u, 'entree');
      verif(nombre(m.q) && (m.t === 'S' ? m.q < 0 : m.q > 0), 'Quantité non valable.'); o.q = arr(m.q); o.r = m.r;
      // Il en restait au rayon alors que le stock disait le contraire : permis si la personne l’a vu, et signalé.
      if (m.t === 'S' && -o.q > s && m.vu === true && ['conso', 'resa'].includes(m.r)) o.k = arr(-o.q - Math.max(s, 0));
      else if (m.t === 'S') verif(-o.q <= s || m.r === 'import', `Il n’en reste que ${String(s).replace('.', ',')} en stock : quelqu’un vient peut-être d’en prendre.`, 'stock', 409);
      if (nombre(m.p) && m.p >= 0) o.p = m.p; if (m.o !== undefined) { verif(M.commandes.has(m.o), 'Commande introuvable.'); o.o = m.o; }
    }
    if (m.c) o.c = String(m.c).slice(0, 200); if ((m.t === 'S' || m.r === 'retour') && m.h) { const h = String(m.h).trim().slice(0, 60); if (h) o.h = h; }
    // Matériel mis de côté pour un chantier : le stock baisse tout de suite, l’ouvrier vient le prendre plus tard.
    if (m.g !== undefined && m.t === 'S') { const p = typeof m.g === 'string' && M.preparations.get(m.g)?.data; verif(p && m.r === 'conso', 'Préparation introuvable.'); verif(p.statut === 'attente', p.statut === 'pris' ? 'Le matériel de ce chantier a déjà été pris. Faites une nouvelle préparation.' : 'Cette préparation a été annulée.', 'stock', 409); o.g = m.g; o.h = p.h; }
    neuf[id] = o; if (o.t === 'X') { annules.add(o.a); refait(m.i); } else { vifs.push({ ...o, id }); stock[m.i] = Calc.applique(s, o); }
  }
  const n = { m: { ...(M.journal.get(doc)?.data.m), ...neuf } }; verif(JSON.stringify(n).length < 1e6, 'Document trop volumineux.'); return range('journal', doc, n);
}
// Registre des changements d’adresse, tenu par le serveur : un document par mois, 500 lignes au plus par document.
function noteAdresses(old, n, u) {
  const L = Object.entries(n.m || {}).filter(([i, a]) => objet(old?.m?.[i]) && (old.m[i].lieu || '') !== (a.lieu || '')); if (!L.length) return;
  const mois = new Date().toISOString().slice(0, 7), d = Date.now(); let k = 0; const nb = () => Object.keys(M.adressages.get(mois + '_' + k)?.data.m || {}).length; while (nb() >= 500) k++;
  const neuf = Object.fromEntries(L.map(([i, a]) => [crypto.randomBytes(8).toString('hex'), { i, u: u.id, d, av: String(old.m[i].lieu || '').slice(0, 60), ap: String(a.lieu || '').slice(0, 60) }]));
  const id = mois + '_' + k; range('adressages', id, { m: { ...M.adressages.get(id)?.data.m, ...neuf } });
}
// Préparation de chantier : le nom du chantier et l’endroit où le matériel attend. Le serveur note qui prépare et qui prend.
function prepare(n, old, u) {
  const t = x => String(x || '').trim().replace(/\s+/g, ' ').slice(0, 60), h = old?.h || t(n.h), lieu = t(n.lieu);
  verif(h, 'Indiquez le chantier.'); verif(lieu, 'Indiquez où le matériel est rangé.'); verif(['attente', 'pris', 'annulee'].includes(n.statut), 'Écriture non valable.');
  if (old) { verif(old.statut !== 'annulee' || n.statut === 'annulee', 'Cette préparation a été annulée.', 'refus', 409); verif(!(old.statut === 'pris' && n.statut === 'annulee'), 'Le matériel de ce chantier a déjà été pris.', 'refus', 409); }
  const p = { h, lieu, statut: n.statut, u: old?.u || u.id, d: old?.d || Date.now() }; if (p.statut !== 'attente') Object.assign(p, old?.statut === p.statut ? { pu: old.pu, pd: old.pd } : { pu: u.id, pd: Date.now() }); return p;
}
const STATUTS = ['brouillon', 'envoyee', 'soldee', 'annulee'];
// Changer l’adresse d’articles qui existent, et rien d’autre : ouvert à tous.
const queAdresse = (v, old) => objet(old) && Object.keys(v).join() === 'm' && objet(v.m) && Object.entries(v.m).every(([i, a]) => Object.hasOwn(old.m, i) && objet(a) && Object.keys(a).join() === 'lieu' && typeof a.lieu === 'string' && a.lieu.length <= 60);
function ecris({ op, c, id, v }, u) {
  verif(['set', 'merge'].includes(op) && M[c] && !['connexions', 'adressages'].includes(c) && typeof id === 'string' && ID.test(id) && objet(v), 'Écriture non valable.');
  if (c === 'journal') return ecrisJournal(id, v, u);
  const old = M[c].get(id)?.data; let n = op === 'set' ? v : fusion(old || {}, v);
  if (c === 'preparations') {
    n = prepare(op === 'set' && old ? old : n, old, u); // un nouvel envoi de la même préparation ne change rien
    // Annuler la préparation remet tout le matériel en stock, en une seule fois.
    if (n.statut === 'annulee' && old?.statut === 'attente') { const tous = [...mouvements()], ann = new Set(tous.filter(([, m]) => m.t === 'X').map(([, m]) => m.a)), L = tous.filter(([k, m]) => m.g === id && !ann.has(k)); for (let k = 0; k < L.length; k += 400) ecrisJournal('annule_' + id + '_' + k, { m: Object.fromEntries(L.slice(k, k + 400).map(([a, m]) => [crypto.randomBytes(8).toString('hex'), { t: 'X', a, i: m.i }])) }, u); }
    return range(c, id, n);
  }
  if (c === 'commandes') { peut(u, 'commande'); verif(STATUTS.includes(n.statut) && objet(n.lignes) && Object.entries(n.lignes).every(([i, l]) => ID.test(i) && objet(l) && nombre(l.q) && l.q >= 0), 'Commande non valable.'); n = { ...n, u: old?.u || u.id, d: old?.d || Date.now() }; if (n.statut === 'envoyee' && !old?.envu) Object.assign(n, { envu: u.id, envoi: Date.now() }); }
  else if (c === 'reglages' && id === 'adresses') { const L = Object.keys(objet(n.l) ? n.l : {}); verif(objet(n.l) && L.length <= 20000 && L.every(x => /^[A-Z0-9]{1,6}(-[A-Z0-9]{1,6}){0,3}$/.test(x)), 'Adresse non valable.'); }
  else if (c === 'reglages') verif(u.admin, 'Réservé aux administrateurs.', 'droit', 403); else if (!(c === 'articles' && op === 'merge' && queAdresse(v, old))) peut(u, 'article');
  verif(JSON.stringify(n).length < 1e6, 'Document trop volumineux.'); const fait = range(c, id, n); if (c === 'articles') noteAdresses(old, n, u); return fait;
}
function restaure(s) {
  verif(objet(s) && s.format === 'gestion-stock-1' && objet(s.docs), 'Ce fichier n’est pas une sauvegarde de l’application.'); verif(!M.articles.size && !M.journal.size, 'La base contient déjà des articles : la sauvegarde ne se charge que dans une base vide.', 'refus', 409);
  const L = []; for (const c of ['articles', 'fournisseurs', 'commandes', 'journal', 'adressages', 'preparations', 'reglages']) for (const [id, d] of Object.entries(s.docs[c] || {})) { verif(ID.test(id) && objet(d) && (!['articles', 'journal', 'adressages'].includes(c) || objet(d.m) && Object.values(d.m).every(m => objet(m) && (c === 'articles' || typeof m.i === 'string' && (c === 'adressages' || nombre(m.q)) && Number.isFinite(m.d)))), 'Sauvegarde abîmée : rien n’a été chargé.'); L.push([c, id, d]); }
  ctx.storage.transactionSync(() => { for (const [c, id, d] of L) insDoc.run(c, id, 1, JSON.stringify(d)); });
  for (const [c, id, d] of L) M[c].set(id, { v: 1, data: d }); diffuse({ recharge: true });
}

/* ---------- Alertes par e-mail : un seul message groupé, dix minutes après le premier mouvement ---------- */
const lisPrive = k => { const r = bd.prepare('SELECT v FROM prive WHERE k=?').get(k); return r && JSON.parse(r.v); };
const ecrisPrive = (k, v) => bd.prepare('INSERT INTO prive VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, JSON.stringify(v));
const MAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/, reglageMail = () => ({ mails: [], expediteur: '', cle: '', actif: false, ...lisPrive('mail') });
const vueMail = () => { const { cle, ...x } = reglageMail(); return { ...x, cleEnregistree: !!cle, dernier: lisPrive('dernier') || null }; };
const DELAI = Number(env.DELAI_ALERTE) || 10 * 60e3;
async function programme(ms = DELAI) { if (reglageMail().actif && await ctx.storage.getAlarm() === null) await ctx.storage.setAlarm(Date.now() + ms); }
async function envoieMail(R, subject, textContent) {
  verif(R.cle && R.expediteur && R.mails.length, 'Indiquez la clé Brevo, l’adresse d’expédition et au moins un destinataire.'); let r;
  try { r = await fetch(env.BREVO_URL || 'https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': R.cle, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ sender: { name: 'Gestion de stock', email: R.expediteur }, to: R.mails.map(email => ({ email })), subject, textContent }), signal: AbortSignal.timeout(15e3) }); }
  catch { throw new Refus('mail', 'Brevo ne répond pas. L’e-mail n’est pas parti.', 502); }
  if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Refus('mail', `Brevo a refusé l’e-mail (${r.status}) : ${String(d.message || 'raison inconnue').slice(0, 200)}`, 502); }
}
function aSignaler() {
  const o = Object.assign({}, ...[...M.articles.values()].map(d => d.data.m)), tous = f => Object.fromEntries([...M[f]].map(([k, d]) => [k, d.data])), mvts = [...mouvements()].map(([id, m]) => ({ ...m, id }));
  const K = Calc.calcule({ items: o, fours: tous('fournisseurs'), cdes: tous('commandes'), mvts, conf: M.reglages.get('general')?.data });
  const T = Object.values(K.R).filter(r => !o[r.id].archive).map(r => ({ r, a: o[r.id], etat: Calc.alerte(r) })); return { L: T.filter(x => x.etat), V: T.filter(x => x.r.verif) };
}
async function alerte() {
  const R = reglageMail(); if (!R.actif) return; const { L, V } = aSignaler(), deja = Object.fromEntries(bd.prepare('SELECT * FROM signales').all().map(x => [x.i, x.etat]));
  const neufs = L.filter(x => deja[x.r.id] !== x.etat && !(x.etat === 'bientot' && deja[x.r.id])).sort((a, b) => (a.etat === 'bientot') - (b.etat === 'bientot') || a.a.nom.localeCompare(b.a.nom, 'fr'));
  const recompte = V.filter(x => !deja['v:' + x.r.id]), noms = utilisateurs(), tous = [...recompte, ...neufs];
  const n = x => String(x).replace('.', ','), ou = x => `- ${x.a.nom}\n  N° ${x.a.ref || 'non indiqué'}, adresse ${x.a.lieu || 'non indiquée'}. `, ligneV = ({ r: { verif: m }, ...x }) => `${ou(x)}${noms[m.u]?.nom || 'Quelqu’un'} en a sorti ${n(-m.q)} alors que le stock affichait ${n(arr(-m.q - m.k))}.`;
  const ligne = x => `${ou(x)}Reste ${n(x.r.stock)}.${x.r.acmd ? ` À commander : ${n(x.r.acmd)}.` : ''}`;
  if (tous.length) {
    const z = neufs.filter(x => x.etat === 'rupture'), b = neufs.filter(x => x.etat === 'bientot'), bloc = (t, l, f = ligne) => l.length ? `${t}\n\n${l.slice(0, 100).map(f).join('\n')}${l.length > 100 ? `\nEt ${l.length - 100} autres dans l’application.` : ''}\n\n` : '';
    try { const seul = new Set(tous.map(x => x.r.id)).size === 1; await envoieMail(R, seul ? `Stock : ${tous[0].a.nom} ${recompte.length ? 'à recompter' : z.length ? 'en rupture' : 'bientôt en rupture'}`.slice(0, 150) : `Stock : ${new Set(tous.map(x => x.r.id)).size} articles à surveiller`, `Bonjour,\n\n${bloc('À recompter', recompte, ligneV)}${bloc('En rupture', z)}${bloc('Bientôt en rupture', b)}Message automatique de l’application Gestion de stock.`); }
    catch (e) { const k = (lisPrive('dernier')?.echecs || 0) + 1; ecrisPrive('dernier', { d: Date.now(), erreur: e.message, echecs: k }); if (k < 6) await ctx.storage.setAlarm(Date.now() + 60 * 60e3); return; }
    ecrisPrive('dernier', { d: Date.now(), n: tous.length });
  }
  // Un article remonté au-dessus du seuil est oublié : il sera signalé de nouveau la prochaine fois.
  ctx.storage.transactionSync(() => { bd.prepare('DELETE FROM signales').run(); for (const x of L) bd.prepare('INSERT INTO signales VALUES(?,?)').run(x.r.id, x.etat); for (const x of V) bd.prepare('INSERT INTO signales VALUES(?,?)').run('v:' + x.r.id, 'recompter'); });
}

/* ---------- Requêtes ---------- */
async function corps({ req }, max = 2e6) {
  verif(Number(req.headers.get('content-length') || 0) <= max, 'Envoi trop volumineux.', 'refus', 413); const t = await req.text(); verif(t.length <= max, 'Envoi trop volumineux.', 'refus', 413);
  try { return JSON.parse(t || '{}', (k, x) => { if (k === '__proto__' || k === 'constructor' || k === 'prototype') throw 0; return x; }) || {}; } catch { throw new Refus('refus', 'Envoi illisible.'); }
}
const tout = () => { const o = { utilisateurs: Object.fromEntries(Object.entries(utilisateurs()).map(([k, d]) => [k, { v: 0, data: d }])) }; for (const c of COLL) o[c] = Object.fromEntries(M[c]); return o; };

const API = {
  'GET /api/etat'(req, res, u) { if (u) prolonge(req, res, u); const poste = posteConnu(req); return { installe: nbComptes() > 0, moi: u && vueCompte(u), poste, noms: poste ? bd.prepare('SELECT * FROM comptes WHERE actif=1').all().map(x => ({ id: x.id, nom: x.nom, mdp: !!x.admin })) : [] }; },
  async 'POST /api/poste'(req, res) {
    const b = await corps(req), x = String(b.cle || '').trim().toLowerCase(), k = 'poste|' + req.ip; freine(k, 12); freine('poste', 200); verif(nbComptes(), 'L’application n’est pas encore installée.');
    // Le code d’installation ouvre aussi : l’administrateur qui a perdu le lien peut toujours revenir.
    if (x.replace(/[\s-]/g, '') !== cleEquipe() && !(code && x === code)) { rate(k); rate('poste'); throw new Refus('refus', 'Ce code n’est pas le bon. Demandez le lien à l’administrateur.'); } retiens(req, res); return {};
  },
  async 'POST /api/installer'(req, res) {
    verif(!nbComptes(), 'L’application est déjà installée.'); verif(code, 'Aucun code d’installation n’a été choisi. Ajoutez le secret CODE_INSTALLATION dans les réglages Cloudflare de l’application.'); freine('install', 12);
    const b = await corps(req); if (String(b.code || '').trim().toLowerCase() !== code) { rate('install'); throw new Refus('refus', 'Code d’installation incorrect. C’est celui que vous avez choisi à la mise en ligne.'); }
    const r = await creeCompte({ ...b, admin: true }, true); retiens(req, res); ouvreSession(req, res, r.id); return { moi: vueCompte(r) };
  },
  async 'POST /api/entrer'(req, res) {
    verif(posteConnu(req), 'Ouvrez d’abord le lien de l’équipe.', 'poste', 403); const b = await corps(req), r = compte(String(b.id)); verif(r?.actif, 'Ce compte n’a plus accès. Demandez à l’administrateur.', 'refus', 401);
    verif(r.hash, 'Vous n’avez pas encore de code. Demandez-le à l’administrateur.', 'refus', 401);
    {
      const k = r.id + '|' + req.ip; freine(k); freine(r.id, r.admin ? 40 : 12); rate(k); rate(r.id); // compté avant la vérification : une rafale d’essais simultanés ne passe pas
      const h = await hache(String((r.admin ? b.mdp : b.code) || '').slice(0, 200), r.sel); if (!crypto.timingSafeEqual(Buffer.from(h), Buffer.from(r.hash))) throw new Refus('refus', r.admin ? 'Mot de passe incorrect.' : 'Ce code n’est pas le bon. Si vous l’avez oublié, demandez-en un autre à l’administrateur.', 401); oublie(k); oublie(r.id);
    }
    retiens(req, res); ouvreSession(req, res, r.id); return { moi: vueCompte(r) };
  },
  'POST /api/sortir'(req, res) { const j = jeton(req); if (j) bd.prepare('DELETE FROM sessions WHERE jeton=?').run(empreinte(j)); res.setHeader('Set-Cookie', 'stock=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'); return {}; }
};
const PRIVE = {
  async 'POST /api/motdepasse'(req, res, u) { verif(u.admin, 'Ce compte n’a pas de mot de passe.'); freine('mdp' + u.id); const b = await corps(req), h = await hache(String(b.ancien || '').slice(0, 200), u.sel); if (h !== u.hash) { rate('mdp' + u.id); throw new Refus('refus', 'Mot de passe actuel incorrect.'); } mdpValide(b.mdp); verif(b.mdp !== b.ancien, 'Choisissez un mot de passe différent.'); const sel = crypto.randomBytes(16).toString('hex'); bd.prepare('UPDATE comptes SET sel=?,hash=?,provisoire=0 WHERE id=?').run(sel, await hache(b.mdp, sel), u.id); deconnecte(u.id, empreinte(jeton(req))); return {}; }
};
const TRAVAIL = {
  'GET /api/tout': () => tout(),
  'POST /api/ecrire': async (req, res, u) => { const x = ecris(await corps(req), u); await programme(); return x; }
};
const ADMIN = {
  'GET /api/comptes': () => bd.prepare('SELECT * FROM comptes ORDER BY nom').all().map(vueCompte),
  'POST /api/comptes': async req => { const b = await corps(req); return vueCompte(await creeCompte({ nom: b.nom, code: b.code })); },
  'GET /api/equipe': () => ({ cle: cleEquipe() }),
  // Nouveau lien : tous les téléphones doivent l’ouvrir, sauf celui de l’administrateur qui le change.
  'POST /api/equipe'(req, res, u) { const cle = cleEquipe(true); for (const x of bd.prepare('SELECT id FROM comptes').all()) deconnecte(x.id, x.id === u.id ? empreinte(jeton(req)) : ''); retiens(req, res); return { cle }; },
  async 'POST /api/compte'(req, res, u) {
    const b = await corps(req), r = compte(String(b.id)); verif(r, 'Compte introuvable.'); verif(r.id !== u.id, 'Vous ne pouvez pas modifier votre propre compte ici.');
    if (b.mdp !== undefined) { verif(r.admin || b.admin === true, 'Seul un administrateur a un mot de passe.'); mdpValide(b.mdp); const sel = crypto.randomBytes(16).toString('hex'); bd.prepare('UPDATE comptes SET sel=?,hash=?,provisoire=1 WHERE id=?').run(sel, await hache(b.mdp, sel), r.id); deconnecte(r.id); }
    if (b.code !== undefined) { verif(!r.admin || b.admin === false, 'Un administrateur a un mot de passe, pas un code.'); codeValide(b.code); }
    if (typeof b.actif === 'boolean') { bd.prepare('UPDATE comptes SET actif=? WHERE id=?').run(b.actif ? 1 : 0, r.id); if (!b.actif) deconnecte(r.id); }
    if (typeof b.admin === 'boolean') { verif(!b.admin || r.admin || b.mdp !== undefined, 'Un administrateur doit avoir un mot de passe.'); if (!b.admin) bd.prepare('UPDATE comptes SET sel=NULL,hash=NULL,provisoire=0 WHERE id=?').run(r.id); bd.prepare('UPDATE comptes SET admin=? WHERE id=?').run(b.admin ? 1 : 0, r.id); recharge(r.id); }
    // Nouveau code : la personne le redonne sur chacun de ses téléphones.
    if (b.code !== undefined) { const sel = crypto.randomBytes(16).toString('hex'); bd.prepare('UPDATE comptes SET sel=?,hash=?,provisoire=0 WHERE id=?').run(sel, await hache(b.code, sel), r.id); deconnecte(r.id); bd.prepare('DELETE FROM essais WHERE k=? OR k LIKE ?').run(r.id, r.id + '|%'); }
    diffuse({ c: 'utilisateurs', tout: utilisateurs() }); return vueCompte(compte(r.id));
  },
  'GET /api/alertes': () => vueMail(),
  async 'POST /api/alertes'(req) {
    const b = await corps(req), R = reglageMail(), mails = [...new Set((Array.isArray(b.mails) ? b.mails : []).map(x => String(x).trim().toLowerCase()).filter(Boolean))];
    verif(mails.length <= 20 && mails.every(x => x.length < 200 && MAIL.test(x)), 'Une adresse e-mail n’est pas valable. Écrivez-en une par ligne, 20 au plus.'); const expediteur = String(b.expediteur || '').trim(); verif(!expediteur || MAIL.test(expediteur), 'L’adresse d’expédition n’est pas valable.');
    const cle = String(b.cle || '').trim().slice(0, 300) || R.cle, actif = !!b.actif; verif(!actif || (cle && expediteur && mails.length), 'Pour activer les e-mails, il faut la clé Brevo, l’adresse d’expédition et au moins un destinataire.');
    ecrisPrive('mail', { mails, expediteur, cle, actif }); if (actif) { ecrisPrive('dernier', null); await ctx.storage.setAlarm(Date.now() + Math.min(DELAI, 60e3)); } else await ctx.storage.deleteAlarm(); return vueMail();
  },
  async 'POST /api/alertes/essai'(req, res, u) { freine('essai', 10); rate('essai'); await envoieMail(reglageMail(), 'Stock : e-mail d’essai', `Bonjour,\n\nLes alertes de stock arriveront à cette adresse.\n\nEssai lancé par ${u.nom}.`); return {}; },
  'GET /api/sauvegarde'(req, res, u) { range('reglages', 'sauvegarde', { d: Date.now(), u: u.id }); res.setHeader('Content-Disposition', `attachment; filename="sauvegarde-stock-${new Date().toISOString().slice(0, 10)}.json"`); return { format: 'gestion-stock-1', date: new Date().toISOString(), docs: Object.fromEntries(COLL.map(c => [c, Object.fromEntries([...M[c]].map(([i, d]) => [i, d.data]))])) }; },
  async 'POST /api/restaurer'(req) { restaure(await corps(req, 20e6)); return {}; }
};
async function traite(brut) {
  const url = new URL(brut.url), cle = brut.method + ' ' + url.pathname, h = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  const req = { req: brut, cookie: brut.headers.get('cookie'), ip: brut.headers.get('cf-connecting-ip') || '', https: url.protocol === 'https:' }, res = { setHeader: (k, v) => k === 'Set-Cookie' ? h.append(k, v) : h.set(k, v) };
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
return { traite, presence, alerte };
}
