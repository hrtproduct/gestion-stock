process.exitCode = 1; // remis à 0 seulement quand tout est passé
const assert = require('assert');
(async () => { const S = await require('./lance')(8131);
  const qui = () => { let c = ''; return async (u, b, h = {}) => { const r = await fetch(S.url + '/api/' + u, { method: b ? 'POST' : 'GET', headers: { cookie: c, ...(b ? { 'content-type': 'application/json' } : {}), ...h }, body: b && JSON.stringify(b) }); const s = r.headers.get('set-cookie'); if (s) c = s.split(';')[0]; return { s: r.status, o: await r.json() }; }; };
  const A = qui(), B = qui(), X = qui();
  try {
    assert.equal((await X('tout')).s, 401);
    assert.equal((await A('installer', { code: 'faux', nom: 'Ad', identifiant: 'ad', mdp: 'motdepasse1' })).s, 400);
    assert.equal((await A('installer', { code: S.code, nom: 'Ad', identifiant: 'ad', mdp: 'motdepasse1' })).s, 200);
    assert.equal((await X('installer', { code: S.code, nom: 'Vol', identifiant: 'vol', mdp: 'motdepasse1' })).s, 400);
    const b = (await A('comptes', { nom: 'Bo', identifiant: 'bo', mdp: 'provisoire1' })).o;
    await B('entrer', { identifiant: 'bo', mdp: 'provisoire1' }); assert.equal((await B('tout')).s, 403);
    assert.equal((await B('motdepasse', { ancien: 'provisoire1', mdp: 'nouveau-mdp' })).s, 200); assert.equal((await B('tout')).s, 200);
    // droits
    const art = { op: 'merge', c: 'articles', id: 'lot1', v: { m: { a: { nom: 'Vanne' } } } };
    assert.equal((await B('ecrire', art)).s, 403); assert.equal((await A('ecrire', art)).s, 200); for (const u of ['comptes', 'sauvegarde']) assert.equal((await B(u)).s, 403);
    const mv = m => ({ op: 'merge', c: 'journal', id: 'j', v: { m } });
    assert.equal((await A('ecrire', mv({ e1: { t: 'E', i: 'a', q: 10, r: 'initial' } }))).s, 200);
    // auteur et heure imposés
    const r = (await B('ecrire', mv({ s1: { t: 'S', i: 'a', q: -4, r: 'conso', u: 'ad', d: 1 } }))).o; assert.equal(r.data.m.s1.u, b.id); assert(r.data.m.s1.d > 1e12);
    // même envoi répété : compté une fois ; historique non modifiable
    await B('ecrire', mv({ s1: { t: 'S', i: 'a', q: -1, r: 'conso' } })); assert.equal((await A('tout')).o.journal.j.data.m.s1.q, -4);
    // deux sorties simultanées de 4 sur un stock de 6 : une seule passe
    const z = await Promise.all([A('ecrire', mv({ p1: { t: 'S', i: 'a', q: -4, r: 'conso' } })), B('ecrire', mv({ p2: { t: 'S', i: 'a', q: -4, r: 'conso' } }))]); assert.deepEqual(z.map(x => x.s).sort(), [200, 409]);
    for (const m of [{ t: 'S', i: 'a', q: 5, r: 'conso' }, { t: 'E', i: 'a', q: -5, r: 'achat' }, { t: 'E', i: 'a', q: 1, r: 'zero' }, { t: 'Z', i: 'a', q: 1 }]) assert.equal((await B('ecrire', mv({ ['k' + Math.random()]: m }))).s, 400);
    const inv = (await B('ecrire', mv({ i1: { t: 'I', i: 'a', n: 7, q: 999 } }))).o; assert.equal(inv.data.m.i1.q, 5);
    assert.equal((await B('ecrire', { ...art, c: 'connexions' })).s, 400); assert.equal((await B('ecrire', mv({}), { origin: 'http://ailleurs.example' })).s, 403);
    assert.equal((await fetch(S.url + '/src/serveur.js')).status, 404); assert.equal((await fetch(S.url + '/%2e%2e/.dev.vars')).status, 404);
    const pg = await fetch(S.url + '/'); assert.equal(pg.status, 200); assert(/default-src/.test(pg.headers.get('content-security-policy')));
    assert.equal((await A('flux', undefined, { origin: 'http://ailleurs.example' })).s, 403);
    // la base survit à un redémarrage, la session aussi
    await S.redemarre(); assert.equal(Object.keys((await B('tout')).o.journal.j.data.m).length, 4);
    // sauvegarde puis accès coupé
    assert.equal((await A('sauvegarde')).o.format, 'gestion-stock-1'); await A('compte', { id: b.id, actif: false }); assert.equal((await B('tout')).s, 401); assert.equal((await B('entrer', { identifiant: 'bo', mdp: 'nouveau-mdp' })).s, 401);
    const raf = await Promise.all(Array.from({ length: 12 }, () => X('entrer', { identifiant: 'ad', mdp: 'non' }))); assert.equal(raf.filter(x => x.s === 401).length, 6); assert.equal((await X('entrer', { identifiant: 'ad', mdp: 'motdepasse1' })).s, 429);
    assert(!/Erreur|\[ERROR\]/i.test(S.journal()), S.journal()); console.log('serveur ok'); process.exitCode = 0;
  } finally { await S.fin(); } })().catch(e => { console.error(e); process.exit(1); });
