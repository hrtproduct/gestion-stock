process.exitCode = 1; // remis à 0 seulement quand tout est passé
const assert = require('assert');
(async () => { const lettres = [], faux = require('http').createServer((q, r) => { let b = ''; q.on('data', x => b += x); q.on('end', () => { const ok = q.headers['api-key'] === 'cle-bonne'; if (ok) lettres.push(JSON.parse(b)); r.writeHead(ok ? 201 : 401, { 'content-type': 'application/json' }); r.end(ok ? '{"messageId":"1"}' : '{"message":"Key not found"}'); }); }).listen(8141);
  const S = await require('./lance')(8131, ['BREVO_URL:http://127.0.0.1:8141/', 'DELAI_ALERTE:700']);
  const qui = () => { const pot = {}; return async (u, b, h = {}) => { const r = await fetch(S.url + '/api/' + u, { method: b ? 'POST' : 'GET', headers: { cookie: Object.entries(pot).map(x => x.join('=')).join('; '), ...(b ? { 'content-type': 'application/json' } : {}), ...h }, body: b && JSON.stringify(b) }); for (const s of r.headers.getSetCookie()) { const [k, v] = s.split(';')[0].split('='); pot[k] = v; } return { s: r.status, o: await r.json() }; }; };
  const A = qui(), B = qui(), X = qui();
  try {
    assert.equal((await X('tout')).s, 401);
    assert.equal((await A('installer', { code: 'faux', nom: 'Ad', mdp: 'motdepasse1' })).s, 400);
    assert.equal((await A('installer', { code: S.code, nom: 'Ad', mdp: 'motdepasse1' })).s, 200);
    assert.equal((await X('installer', { code: S.code, nom: 'Vol', mdp: 'motdepasse1' })).s, 400);
    // sans le lien de l’équipe : ni noms, ni entrée ; avec, il faut son code, ou son mot de passe pour l’administrateur
    const b = (await A('comptes', { nom: 'Bo', code: '0412' })).o, ad = (await A('etat')).o.moi.id, lien = (await A('equipe')).o.cle; assert.equal((await A('comptes', { nom: 'bo', code: '1111' })).s, 400); for (const code of [undefined, '12', 'abcd', '12345', 1234]) assert.equal((await A('comptes', { nom: 'Cy', code })).s, 400); assert.deepEqual([b.mdp, b.code, 'hash' in b], [false, true, false]);
    const e0 = (await B('etat')).o; assert.deepEqual([e0.poste, e0.noms, e0.moi], [false, [], null]); assert.equal((await B('entrer', { id: b.id })).s, 403); assert.equal((await B('poste', { cle: 'faux' })).s, 400); assert.equal((await B('equipe')).s, 401);
    assert.equal((await B('poste', { cle: lien })).s, 200); assert.deepEqual((await B('etat')).o.noms.map(x => [x.nom, x.mdp]).sort(), [['Ad', true], ['Bo', false]]); assert.equal((await B('entrer', { id: ad })).s, 401); for (const code of [undefined, '0413']) assert.equal((await B('entrer', { id: b.id, code })).s, 401); assert.equal((await B('entrer', { id: b.id, code: '0412' })).s, 200); assert.equal((await B('tout')).s, 200); assert.equal((await B('equipe')).s, 403);
    const C = qui(); await C('poste', { cle: S.code }); assert.equal((await C('etat')).o.poste, true); assert.equal((await A('compte', { id: b.id, admin: true })).s, 400);
    // droits
    const art = { op: 'merge', c: 'articles', id: 'lot1', v: { m: { a: { nom: 'Vanne' } } } };
    assert.equal((await B('ecrire', art)).s, 403); assert.equal((await A('ecrire', art)).s, 200); for (const u of ['comptes', 'sauvegarde', 'alertes']) assert.equal((await B(u)).s, 403);
    const mv = m => ({ op: 'merge', c: 'journal', id: 'j', v: { m } });
    assert.equal((await A('ecrire', mv({ e1: { t: 'E', i: 'a', q: 10, r: 'initial' } }))).s, 200);
    // auteur et heure imposés
    const r = (await B('ecrire', mv({ s1: { t: 'S', i: 'a', q: -4, r: 'conso', u: 'ad', d: 1 } }))).o; assert.equal(r.data.m.s1.u, b.id); assert(r.data.m.s1.d > 1e12);
    // même envoi répété : compté une fois ; historique non modifiable
    await B('ecrire', mv({ s1: { t: 'S', i: 'a', q: -1, r: 'conso' } })); assert.equal((await A('tout')).o.journal.j.data.m.s1.q, -4);
    // deux sorties simultanées de 4 sur un stock de 6 : une seule passe
    const z = await Promise.all([A('ecrire', mv({ p1: { t: 'S', i: 'a', q: -4, r: 'conso' } })), B('ecrire', mv({ p2: { t: 'S', i: 'a', q: -4, r: 'conso' } }))]); assert.deepEqual(z.map(x => x.s).sort(), [200, 409]);
    for (const m of [{ t: 'S', i: 'a', q: 5, r: 'conso' }, { t: 'E', i: 'a', q: -5, r: 'achat' }, { t: 'E', i: 'a', q: 1, r: 'zero' }, { t: 'Z', i: 'a', q: 1 }]) assert([400, 403].includes((await B('ecrire', mv({ ['k' + Math.random()]: m }))).s));
    // tout le monde change une adresse, et rien d’autre sur un article ; ni commande, ni réglage, ni stock initial, ni compte
    // registre des adresses : tenu par le serveur, une ligne par vrai changement, personne ne l’écrit à la main
    { const reg = async () => Object.values((await A('tout')).o.adressages).flatMap(d => Object.values(d.data.m)), z = lieu => ({ ...art, v: { m: { a: { lieu } } } }), av = (await reg()).length; await B('ecrire', z('Q1')); await B('ecrire', z('Q1')); await B('ecrire', z('Q2')); const L = await reg(); assert.equal(L.length, av + 2); const f = L.find(x => x.ap === 'Q2'); assert.deepEqual([f.av, f.i, f.u], ['Q1', 'a', b.id]); assert.equal((await A('ecrire', { op: 'merge', c: 'adressages', id: 'x', v: { m: {} } })).s, 400); }
    const lieu = x => ({ ...art, v: { m: { a: { lieu: 'B2', ...x } } } }); assert.equal((await B('ecrire', lieu())).s, 200); for (const x of [lieu({ nom: 'Autre' }), { ...lieu(), v: { m: { neuf: { lieu: 'B2' } } } }, { ...lieu(), op: 'set' }, { ...lieu(), v: { m: { a: { lieu: 'B2' } }, z: 1 } }, mv({ z1: { t: 'E', i: 'a', q: 1, r: 'initial' } }), { op: 'set', c: 'commandes', id: 'c1', v: { statut: 'brouillon', lignes: {} } }, { op: 'merge', c: 'reglages', id: 'general', v: { delai: 1 } }]) assert.equal((await B('ecrire', x)).s, 403);
    assert.equal((await A('tout')).o.articles.lot1.data.m.a.nom, 'Vanne'); assert.equal((await B('compte', { id: b.id, admin: true })).s, 403);
    const ad4 = c => ({ op: 'merge', c: 'reglages', id: 'adresses', v: { l: { [c]: 1 } } }); assert.equal((await B('ecrire', ad4('A-01-03-2'))).s, 200); assert.equal((await A('ecrire', ad4('A 01'))).s, 400); assert.equal((await A('ecrire', ad4('B-01'))).s, 200);
    // article inconnu refusé ; heures toutes différentes dans un même envoi ; comptage puis annulation d’un mouvement plus ancien
    assert.equal((await A('ecrire', mv({ nn: { t: 'E', i: 'nexistepas', q: 1, r: 'achat' } }))).s, 400);
    { const w = m => A('ecrire', { op: 'merge', c: 'journal', id: 'k', v: { m } }), art2 = { ...art, v: { m: { zz: { nom: 'Essai' } } } }; await A('ecrire', art2); const o = (await w({ kk1: { t: 'E', i: 'zz', q: 10, r: 'achat' }, kk2: { t: 'S', i: 'zz', q: -3, r: 'conso' }, kk3: { t: 'I', i: 'zz', n: 6 } })).o; assert.equal(new Set(Object.values(o.data.m).map(m => m.d)).size, 3); assert.equal(o.data.m.kk3.q, -1);
      await w({ kk4: { t: 'X', a: 'kk2', i: 'zz' } }); assert.equal((await w({ kk5: { t: 'S', i: 'zz', q: -7, r: 'conso' } })).s, 409); assert.equal((await w({ kk6: { t: 'S', i: 'zz', q: -6, r: 'conso' } })).s, 200); assert.equal((await w({ kk7: { t: 'X', a: 'kk6', i: 'zz' }, kk8: { t: 'S', i: 'zz', q: -6, r: 'conso' } })).s, 200); await w({ kk9: { t: 'X', a: 'kk8', i: 'zz' } }); }
    await A('sauvegarde'); assert.equal((await A('tout')).o.reglages.sauvegarde.data.u, ad);
    // chantier : gardé sur une sortie, court, ignoré sur une entrée
    await A('ecrire', mv({ ch1: { t: 'S', i: 'a', q: -1, r: 'conso', h: '  Dupont ' + 'x'.repeat(80) }, ch2: { t: 'E', i: 'a', q: 1, r: 'achat', h: 'non' }, ch3: { t: 'E', i: 'a', q: 1, r: 'retour', h: 'Léa' } })); assert.equal((await B('ecrire', mv({ ch4: { t: 'S', i: 'a', q: -1, r: 'conso' } }))).s, 200); const jr = Object.assign({}, ...Object.values((await A('tout')).o.journal).map(x => x.data.m)); assert(/^Dupont x+$/.test(jr.ch1.h) && jr.ch1.h.length === 60); assert.equal(jr.ch2.h, undefined); assert.equal(jr.ch3.h, 'Léa');
    const inv = (await B('ecrire', mv({ i1: { t: 'I', i: 'a', n: 7, q: 999 } }))).o; assert.equal(inv.data.m.i1.q, 5);
    assert.equal((await B('ecrire', { ...art, c: 'connexions' })).s, 400); assert.equal((await B('ecrire', mv({}), { origin: 'http://ailleurs.example' })).s, 403);
    assert.equal((await fetch(S.url + '/src/serveur.js')).status, 404); assert.equal((await fetch(S.url + '/%2e%2e/.dev.vars')).status, 404);
    const pg = await fetch(S.url + '/'); assert.equal(pg.status, 200); assert(/default-src/.test(pg.headers.get('content-security-policy')));
    assert.equal((await A('flux', undefined, { origin: 'http://ailleurs.example' })).s, 403);
    // la base survit à un redémarrage, la session aussi
    await S.redemarre(); assert.equal(Object.keys((await B('tout')).o.journal.j.data.m).length, 8);
    // alertes : clé jamais renvoyée, refus expliqué, message groupé, pas de répétition
    const al = { mails: ['x@exemple.fr'], expediteur: 'moi@exemple.fr', actif: false }; assert.equal((await A('alertes', { ...al, mails: ['pas-une-adresse'] })).s, 400); assert.equal((await A('alertes', { ...al, actif: true })).s, 400);
    await A('alertes', { ...al, cle: 'cle-fausse' }); const mauvais = await A('alertes/essai', {}); assert.equal(mauvais.s, 502); assert(/Key not found/.test(mauvais.o.message)); const rg = (await A('alertes', { ...al, cle: 'cle-bonne' })).o; assert(rg.cleEnregistree && !JSON.stringify(rg).includes('cle-bonne')); assert.equal((await A('alertes/essai', {})).s, 200); assert.equal(lettres[0].to[0].email, 'x@exemple.fr'); assert(!JSON.stringify((await A('sauvegarde')).o).includes('cle-bonne'));
    // article vidé → un e-mail de rupture, puis plus rien tant que rien ne change ; de nouveau après réapprovisionnement
    const att = ms => new Promise(r => setTimeout(r, ms)), stock = async () => Object.values((await A('tout')).o.journal.j.data.m).reduce((x, m) => x + m.q, 0); lettres.length = 0;
    await A('ecrire', mv({ v1: { t: 'S', i: 'a', q: -(await stock()), r: 'conso' } })); await A('alertes', { ...al, actif: true }); await att(1500); assert.equal(lettres.length, 1); assert(/Vanne en rupture/.test(lettres[0].subject) && /Reste 0/.test(lettres[0].textContent));
    await A('ecrire', { ...art, v: { m: { a: { lieu: 'B1' } } } }); await att(1500); assert.equal(lettres.length, 1);
    await A('ecrire', mv({ v2: { t: 'E', i: 'a', q: 9, r: 'achat' } })); await att(1500); assert.equal(lettres.length, 1); await A('ecrire', mv({ v3: { t: 'S', i: 'a', q: -9, r: 'conso' } })); await att(1500); assert.equal(lettres.length, 2);
    // stock à 0 mais il en reste au rayon : refusé sans confirmation, permis avec ; k calculé ici ; un seul e-mail jusqu’au comptage
    const tr = (id, q, x = {}) => mv({ [id]: { t: 'S', i: 'a', q, r: 'conso', ...x } }); lettres.length = 0; assert.equal((await B('ecrire', tr('w0', -2))).s, 409); assert.equal((await A('ecrire', tr('w1', -2, { vu: true, r: 'perte' }))).s, 409);
    const w = (await B('ecrire', tr('w2', -2, { vu: true, k: 99 }))).o.data.m.w2; assert.equal(w.k, 2); assert.equal(w.vu, undefined); await att(1500); assert.equal(lettres.length, 1); assert(/Vanne à recompter/.test(lettres[0].subject) && /Bo en a sorti 2 alors que le stock affichait 0/.test(lettres[0].textContent));
    await B('ecrire', tr('w3', -1, { vu: true })); await att(1500); assert.equal(lettres.length, 1); const co = (await A('ecrire', mv({ w4: { t: 'I', i: 'a', n: 6 } }))).o.data.m.w4; assert.equal(co.q, 6); const w5 = (await B('ecrire', tr('w5', -4, { vu: true }))).o.data.m.w5; assert.equal(w5.k, undefined);
    // sauvegarde puis accès coupé
    assert.equal((await A('sauvegarde')).o.format, 'gestion-stock-1'); await A('compte', { id: b.id, actif: false }); assert.equal((await B('tout')).s, 401); assert.equal((await B('entrer', { id: b.id, code: '0412' })).s, 401);
    await X('poste', { cle: lien }); const raf = await Promise.all(Array.from({ length: 12 }, () => X('entrer', { id: ad, mdp: 'non' }))); assert.equal(raf.filter(x => x.s === 401).length, 5) /* un essai a déjà été raté plus haut */; assert.equal((await X('entrer', { id: ad, mdp: 'motdepasse1' })).s, 429);
    // administrateur nommé avec un mot de passe, retiré : le mot de passe disparaît ; nouveau lien : l’ancien ne marche plus
    await A('compte', { id: b.id, actif: true }); assert.equal((await A('compte', { id: b.id, admin: true, mdp: 'provisoire1' })).o.mdp, true); assert.equal((await B('entrer', { id: b.id })).s, 401); await B('entrer', { id: b.id, mdp: 'provisoire1' }); assert.equal((await B('tout')).s, 403); assert.equal((await B('motdepasse', { ancien: 'provisoire1', mdp: 'nouveau-mdp' })).s, 200); assert.equal((await B('tout')).s, 200);
    assert.equal((await A('compte', { id: b.id, code: '7777' })).s, 400); const re = (await A('compte', { id: b.id, admin: false, code: '7777' })).o; assert.deepEqual([re.mdp, re.code], [false, true]); assert.equal((await B('tout')).s, 401);
    // nouveau code : l’ancien ne marche plus, le téléphone le redemande ; une rafale d’essais est arrêtée, un autre code la débloque
    assert.equal((await B('entrer', { id: b.id, code: '7777' })).s, 200); await A('compte', { id: b.id, code: '8888' }); assert.equal((await B('tout')).s, 401); const raf2 = await Promise.all(Array.from({ length: 12 }, () => B('entrer', { id: b.id, code: '7777' }))); assert(raf2.some(x => x.s === 429)); assert.equal((await B('entrer', { id: b.id, code: '8888' })).s, 429); await A('compte', { id: b.id, code: '9999' }); assert.equal((await B('entrer', { id: b.id, code: '9999' })).s, 200);
    const n = (await A('equipe', {})).o.cle; assert.notEqual(n, lien); assert.equal((await B('tout')).s, 401); assert.equal((await B('etat')).o.poste, false); assert.equal((await A('tout')).s, 200); assert.equal((await C('etat')).o.poste, false); assert.equal((await B('poste', { cle: lien })).s, 400);
    assert(!/Erreur|\[ERROR\]/i.test(S.journal()), S.journal()); console.log('serveur ok'); process.exitCode = 0;
  } finally { faux.close(); await S.fin(); } })().catch(e => { console.error(e); process.exit(1); });
