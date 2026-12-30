// Une sauvegarde doit pouvoir être rechargée : même stock, mêmes mouvements, sur une installation neuve. Données fictives.
const assert = require('assert'), lance = require('./lance'), { calcule } = require('../public/calc.js');
const client = S => { let ck = {}; return async (c, b) => { const r = await fetch(S.url + '/api/' + c, { method: b ? 'POST' : 'GET', headers: { cookie: Object.entries(ck).map(x => x.join('=')).join('; '), ...(b && { 'content-type': 'application/json' }) }, body: b && JSON.stringify(b) }); for (const x of r.headers.getSetCookie()) { const [k, v] = x.split(';')[0].split('='); ck[k] = v; } return { s: r.status, o: await r.json() }; }; };
const stocks = docs => { const K = calcule({ items: Object.assign({}, ...Object.values(docs.articles).map(d => d.m)), fours: docs.fournisseurs, cdes: docs.commandes, mvts: Object.values(docs.journal).flatMap(d => Object.entries(d.m).map(([id, m]) => ({ ...m, id }))), conf: {} }); return Object.fromEntries(Object.values(K.R).map(r => [r.id, r.stock])); };
(async () => {
  const [S, T] = await Promise.all([lance(8161), lance(8162)]); try {
    const A = client(S), B = client(T), moi = { code: S.code, nom: 'Ad', mdp: 'motdepasse1' }; for (const X of [A, B]) { const r = await X('installer', moi); assert.equal(r.s, 200, r.o.message); }
    const e = (c, id, v) => ({ op: 'merge', c, id, v }); await A('ecrire', e('articles', 'lot1', { m: { a: { nom: 'Vanne', lieu: 'A-01-03-2' }, b: { nom: 'Tube' } } })); await A('ecrire', e('fournisseurs', 'f', { nom: 'Fourn', delai: 5 }));
    assert.equal((await A('ecrire', e('journal', 'j', { m: { 1: { t: 'E', i: 'a', q: 10, r: 'initial' }, 2: { t: 'S', i: 'a', q: -4, r: 'conso', h: 'Léa' }, 3: { t: 'I', i: 'a', n: 5 }, 5: { t: 'S', i: 'b', q: -2, r: 'conso', vu: true } } }))).s, 200); assert.equal((await A('ecrire', e('journal', 'j', { m: { 4: { t: 'X', a: '2', i: 'a' } } }))).s, 200);
    await A('ecrire', e('articles', 'lot1', { m: { a: { lieu: 'B-02' } } })); await A('ecrire', e('preparations', 'p', { h: 'Léa', lieu: 'Étagère 3', statut: 'attente' }));
    const s = (await A('sauvegarde')).o; assert.equal(Object.values(s.docs.adressages).flatMap(d => Object.values(d.m)).map(x => x.av + '>' + x.ap).join(), 'A-01-03-2>B-02'); assert.deepEqual(stocks(s.docs), { a: 5, b: 0 }); assert(!/motdepasse|hash/.test(JSON.stringify(s)));
    for (const f of [{}, { format: 'autre' }, { ...s, docs: { ...s.docs, journal: { j: { m: { 1: { t: 'E', i: 'a', q: 'beaucoup', d: 1 } } } } } }, { ...s, docs: { ...s.docs, articles: { lot1: [] } } }]) { assert.equal((await B('restaurer', f)).s, 400); assert.deepEqual((await B('tout')).o.articles, {}); }
    assert.equal((await B('restaurer', s)).s, 200); assert.equal((await B('restaurer', s)).s, 409); await T.redemarre(); const r = (await B('sauvegarde')).o;
    assert.deepEqual(stocks(r.docs), { a: 5, b: 0 }); for (const c of ['articles', 'fournisseurs', 'journal', 'adressages', 'preparations']) assert.deepEqual(r.docs[c], s.docs[c]);
    console.log('restauration ok');
  } finally { await Promise.all([S.fin(), T.fin()]); }
})().catch(e => { console.error(e); process.exitCode = 1; });
