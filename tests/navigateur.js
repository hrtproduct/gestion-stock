process.exitCode = 1; // remis à 0 seulement quand tout est passé
// Parcours complet dans un navigateur : installation, compte, import, sortie, temps réel. Demande Playwright.
const { chromium } = require('playwright'), assert = require('assert'), CAP = process.env.CAPTURES;
(async () => { const S = await require('./lance')(8132), b = await chromium.launch(), err = [];
  const page = async w => { const p = await (await b.newContext({ viewport: { width: w, height: 820 } })).newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_|status of/.test(m.text())) err.push(m.text()); }); await p.goto(S.url); return p; };
  const vue = async (p, v) => { await p.evaluate(v => location.hash = v, v); await p.waitForTimeout(150); }, cap = (p, n) => CAP && p.screenshot({ path: CAP + '/' + n + '.png' });
  const prend = async (p, nom, t, q) => { await p.click(`.pr:has-text("${nom}") .es [data-t=${t}]`); await p.fill(`.pr:has-text("${nom}") .cpt input`, q); };
  const mv = async (p, t, q) => { await prend(p, 'Vanne', t, q); await p.click('#barre button'); await p.click('#dlg .p'); };
  try {
    const A = await page(1200); for (const [k, v] of Object.entries({ code: S.code, nom: 'Alix', identifiant: 'alix', mdp: 'motdepasse1', mdp2: 'motdepasse1' })) await A.fill('#' + k, v); await A.click('text=Créer le compte'); await A.waitForSelector('text=Votre stock est vide');
    await A.click('text=Importer un fichier'); await A.fill('#f-txt', 'N°\tDésignation\tN° fournisseur\tCoût unitaire\tSolde période Stock\tN° emplacement\nART1\tVanne <b>gaz</b>\tFourn A\t12,5\t50\tGE1-A1\nART2\tTube\tFourn B\t3\t-7\tTR0\nART0000333\tCoude\tFourn B\t3\t20\tAA1'); await A.click('text=Importer les articles'); await vue(A, 'articles'); await A.waitForSelector('.pr');
    assert.equal(await A.locator('.pr').count(), 3); assert.equal(await A.textContent('.pr:has-text("Tube") .q'), '0 pièces'); assert.equal(await A.locator('.pr b').count(), 0);
    await A.click('#b-comptes'); await A.fill('#nom', 'Bo'); await A.fill('#identifiant', 'bo'); await cap(A, 'comptes'); await A.click('#n-cpt .p'); const mdp = await A.textContent('.note strong >> nth=1'); await A.click('dialog[open] [data-x=fermer]');
    const B = await page(375); await cap(B, 'connexion'); await B.fill('#identifiant', 'Bo'); await B.fill('#mdp', 'faux-mot'); await B.click('#vue .p'); await B.waitForSelector('text=incorrect'); await B.fill('#mdp', mdp); await B.click('#vue .p'); await B.waitForSelector('text=Choisissez votre mot de passe'); await B.fill('#mdp', 'motdepasse2'); await B.fill('#mdp2', 'motdepasse2'); await B.click('#vue .p'); await B.waitForSelector('.pr'); await cap(B, 'articles');
    assert(await B.evaluate(() => document.documentElement.scrollWidth <= 375));
    // utilisateur simple : sorties seulement, aucun écran de gestion
    assert.equal(await B.locator('nav a:visible').count(), 2); assert.equal(await B.locator('.es [data-t=E]').count(), 0); assert(await B.isDisabled('.pr:has-text("Tube") .es button')); await vue(B, 'reglages'); assert(await B.isVisible('.pr'));
    await B.fill('#fq', '333'); await B.waitForTimeout(100); assert.equal(await B.locator('.pr').count(), 1); await B.fill('#fq', ''); 
    await mv(B, 'S', '8'); await A.waitForSelector('.pr:has-text("Vanne") .q:has-text("42")'); await mv(A, 'E', '3'); await B.waitForSelector('.pr:has-text("Vanne") .q:has-text("45")');
    await mv(B, 'S', '99'); assert(/que 45/.test(await B.textContent('#dlg .err'))); await B.click('#dlg [data-a=oter]'); assert(/panier est vide/.test(await B.textContent('#dlg'))); await B.click('#dlg [data-a=fermer]');
    // panier de deux articles, gardé après rechargement, validé puis annulé en une fois
    await prend(B, 'Vanne', 'S', '4'); await B.click('.pr:has-text("Coude") .so'); await B.click('.pr:has-text("Coude") [data-a=encore]'); await cap(B, 'panier-liste'); await B.reload(); await B.waitForSelector('#barre:has-text("2 articles")'); await B.click('#barre button'); await cap(B, 'panier'); await B.click('#dlg .p');
    await A.waitForSelector('.pr:has-text("Vanne") .q:has-text("41")'); await A.waitForSelector('.pr:has-text("Coude") .q:has-text("18")'); assert(await B.isHidden('#barre')); await cap(B, 'valide'); await B.click('#toast button'); await A.waitForSelector('.pr:has-text("Vanne") .q:has-text("45")'); await A.waitForSelector('.pr:has-text("Coude") .q:has-text("20")');
    // l’administrateur accorde les entrées : le bouton apparaît chez l’autre personne, le panier commencé reste
    await prend(B, 'Coude', 'S', '3'); await A.click('#b-comptes'); await A.check('[data-d=entree]'); await cap(A, 'droits'); await B.waitForSelector('.es [data-t=E]'); await B.waitForSelector('#barre:has-text("1 article")'); await A.click('dialog[open] [data-x=fermer]');
    await vue(A, 'journal'); assert(/Bo/.test(await A.textContent('#corps'))); await cap(A, 'journal'); await vue(A, 'equipe'); await A.waitForSelector('text=2 personnes connectées'); await cap(A, 'equipe');
    await vue(A, 'reglages'); await A.click('[data-a=alertes]'); await A.fill('#f-mails', 'a@exemple.fr'); await cap(A, 'alertes'); await A.click('#dlg .p'); await A.waitForSelector('text=Réglages enregistrés');
    await A.click('#b-comptes'); await A.click('text=Couper l’accès'); await B.waitForSelector('text=Entrez votre identifiant', { timeout: 12000 });
    await A.click('dialog[open] [data-x=fermer]'); await S.redemarre(); await vue(A, 'articles'); await A.waitForTimeout(4500); assert(await A.isHidden('.coupe')); await mv(A, 'S', '5'); await A.waitForSelector('.q:has-text("40")'); await A.reload(); await A.waitForSelector('.q:has-text("40")');
    await A.click('#b-sortir'); await A.waitForSelector('text=Entrez votre identifiant'); assert.deepEqual(err, []); console.log('navigateur ok'); process.exitCode = 0;
  } finally { await b.close(); await S.fin(); } })().catch(e => { console.error(e); process.exit(1); });
