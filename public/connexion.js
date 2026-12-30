// Première page (choisir son nom), comptes, puis lien avec le serveur (self.SOCLE, utilisé par app.js).
{
const $ = s => document.querySelector(s), esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let moi = null, mode = '';
const { MODES } = Commun;
// Le choix vaut tant que l’application reste ouverte ; à la prochaine ouverture, la première page revient.
const choisi = v => { try { if (v === undefined) return MODES[sessionStorage.getItem('stock.mode')] ? sessionStorage.getItem('stock.mode') : ''; v ? sessionStorage.setItem('stock.mode', v) : sessionStorage.removeItem('stock.mode'); } catch {} return v || ''; };
async function api(url, corps) {
  let r, o; try { r = await fetch('/api/' + url, corps ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) } : {}); o = await r.json(); } catch { throw { code: 'unavailable', message: 'Le serveur ne répond pas. Vérifiez le réseau, puis réessayez.' }; }
  if (!r.ok) { if (o.code === 'session' && moi) expire(); throw { code: o.code, message: o.message, serveur: true }; } return o;
}
// La session est finie : on revient à la connexion en le disant. Le panier reste sur l’appareil.
function expire() { try { sessionStorage.setItem('stock.fin', '1'); } catch {} location.reload(); }
const champ = (id, l, a = '', aide = '') => `<label for="${id}">${l}${aide ? `<small>${aide}</small>` : ''}<input id="${id}" name="${id}" data-req ${a}></label>`;
const VOIR = '<label class="coche" for="voir"><input type="checkbox" id="voir">Afficher le mot de passe</label>';
function ecran(titre, texte, champs, bouton, envoi) {
  document.title = titre + ' · Gestion de stock'; $('#vue').innerHTML = `<div class="entree"><h1>${titre}</h1><p>${texte}</p><form novalidate>${champs}<p class="err g" role="alert"></p><button class="p">${bouton}</button></form></div>`; formulaire($('#vue form'), envoi); $('#vue input').focus();
}
function formulaire(f, envoi) {
  f.addEventListener('change', e => { if (e.target.id === 'voir') for (const x of f.querySelectorAll('[data-req]')) if (/mdp|ancien/.test(x.id)) x.type = e.target.checked ? 'text' : 'password'; });
  f.addEventListener('submit', async e => {
    e.preventDefault(); e.stopPropagation(); const b = f.querySelector('.p'), er = f.querySelector('.err.g'); er.textContent = '';
    for (const x of f.querySelectorAll('[data-req]')) { const min = x.getAttribute('minlength'); if (!x.value.trim()) return Commun.marque(x, 'Remplissez ce champ.'); if (min && x.value.length < min) return Commun.marque(x, x.classList.contains('code') ? 'Il faut 4 chiffres.' : `Il faut ${min} caractères au moins.`); }
    b.disabled = true; b.setAttribute('aria-busy', 'true'); try { await envoi(Object.fromEntries(new FormData(f)), f); } catch (x) { er.textContent = x.message || 'Rien n’est enregistré. Réessayez.'; } b.disabled = false; b.removeAttribute('aria-busy');
  });
}
const NEUF = 'type="password" autocomplete="new-password" minlength="8" maxlength="200"';
async function depart() {
  let e; try { e = await api('etat'); } catch (x) { $('#vue').innerHTML = `<div class="entree"><h1>Pas de réseau</h1><p>L’application ne peut pas joindre le stock. Si vous aviez un panier en cours, il est gardé sur ce téléphone.</p><div class="act"><button class="p" id="re">Réessayer</button></div></div>`; $('#re').onclick = depart; return; }
  const cle = /^#equipe=([\w-]+)/.exec(location.hash)?.[1]; if (cle) history.replaceState(null, '', location.pathname);
  if (!e.installe) return ecran('Première installation', 'Créez le compte administrateur. C’est lui qui ajoutera ensuite les personnes de l’équipe.', champ('code', 'Code d’installation', 'autocomplete="off"', 'Celui que vous avez choisi à la mise en ligne.') + champ('nom', 'Votre nom', 'maxlength="60" autocomplete="name"') + champ('mdp', 'Mot de passe', NEUF, '8 caractères au moins.') + VOIR, 'Créer le compte', async v => { mode = choisi('admin'); entre((await api('installer', v)).moi); });
  // Le lien de l’équipe ouvre le téléphone une fois pour toutes : ensuite, chacun touche son nom et tape son code, une seule fois aussi.
  if (cle && !e.poste) try { await api('poste', { cle }); return depart(); } catch (x) { return codeEquipe(x.message); }
  let fini; try { fini = sessionStorage.getItem('stock.fin'); sessionStorage.removeItem('stock.fin'); } catch {}
  if (!e.poste && !e.moi) return codeEquipe(); mode = mode || choisi();
  const bonjour = fini ? '<strong>Vous avez été déconnecté. Votre panier est gardé.</strong><br>' : '';
  if (e.moi) return entre(e.moi);
  const L = e.noms.sort((a, b) => a.nom.localeCompare(b.nom, 'fr')); document.title = 'Qui êtes-vous ? · Gestion de stock';
  $('#vue').innerHTML = Commun.noms(L.map(x => [esc(x.id), esc(x.nom), x.mdp ? 'Administrateur' : '']), bonjour); $('#vue h1').focus();
  for (const b of document.querySelectorAll('.noms button')) b.onclick = () => secret(L.find(x => x.id === b.dataset.m));
}
function choixTache(m) {
  document.title = 'Gestion de stock'; $('#vue').innerHTML = Commun.porte(esc(m.nom), m.admin); $('#vue h1').focus();
  for (const b of document.querySelectorAll('.porte button')) b.onclick = () => { mode = choisi(b.dataset.m); entre(m); }; $('.qui button').onclick = sortir;
}
const retour1 = () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'l'; b.textContent = 'Retour'; b.onclick = depart; return b; };
async function sortir() { try { await api('sortir', {}); } catch {} try { sessionStorage.clear(); } catch {} location.hash = ''; location.reload(); }
function secret(x) {
  if (x.mdp) ecran(esc(x.nom), 'Ce compte peut tout modifier : il demande un mot de passe.', champ('mdp', 'Mot de passe', 'type="password" autocomplete="current-password"') + VOIR, 'Entrer', async v => entre((await api('entrer', { id: x.id, mdp: v.mdp })).moi, v.mdp));
  else ecran(esc(x.nom), 'Demandé une seule fois sur ce téléphone.', champ('code', 'Votre code', Commun.CODE, '4 chiffres, donnés par l’administrateur.'), 'Entrer', async v => entre((await api('entrer', { id: x.id, code: v.code })).moi));
  $('#vue form').append(retour1());
}
function codeEquipe(m = '') { ecran('Ouvrir l’application', 'Touchez le lien que l’administrateur vous a envoyé, ou écrivez ici le code de l’équipe. C’est demandé une seule fois sur ce téléphone.', champ('cle', 'Code de l’équipe', 'autocapitalize="none" autocomplete="off" spellcheck="false"'), 'Continuer', async v => { await api('poste', v); await depart(); }); $('#vue .err.g').textContent = m; }
function entre(m, ancien) {
  if (m.provisoire) return ecran('Choisissez votre mot de passe', `Bonjour ${esc(m.nom)}. Celui que vous avez reçu est provisoire.`, (ancien ? '' : champ('ancien', 'Mot de passe provisoire', 'type="password" autocomplete="current-password"')) + champ('mdp', 'Nouveau mot de passe', NEUF, '8 caractères au moins.') + VOIR, 'Enregistrer et entrer', async v => { await api('motdepasse', { ancien: ancien || v.ancien, mdp: v.mdp }); entre({ ...m, provisoire: false }); });
  if (!mode || (mode === 'admin' && !m.admin)) return choixTache(m); moi = m; lance();
}

/* ---------- Fenêtres : comptes, mot de passe ---------- */
const F = document.createElement('dialog'); F.setAttribute('aria-labelledby', 'cpt-t'); document.body.append(F);
const tete = t => `<div class="dh"><h2 id="cpt-t">${t}</h2><button type="button" class="l" data-x="fermer">Fermer</button></div>`;
const montre = h => { F.innerHTML = h; if (!F.open) F.showModal(); F.scrollTop = 0; };
const auHasard = () => { const s = 'abcdefghjkmnpqrstuvwxyz23456789'; let r = ''; while (r.length < 10) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 248) r += s[b % 31]; } return r; };
const auCode = () => String(crypto.getRandomValues(new Uint16Array(1))[0] % 10000).padStart(4, '0');
const donne = (nom, code) => montre(`<div>${tete('Code pour ' + esc(nom))}<p class="note code"><strong>${code}</strong></p><p>Donnez ce code à la personne. Notez-le maintenant : il ne sera plus affiché.</p><p class="s">Code oublié ? Touchez « Nouveau code » dans Comptes.</p><div class="pied"><button class="p" data-x="liste">Revenir aux comptes</button></div></div>`);
const remis = (nom, mdp) => { montre(`<div>${tete('Mot de passe pour ' + esc(nom))}<p class="note">Mot de passe provisoire : <strong>${esc(mdp)}</strong></p><div class="act"><button type="button" data-x="copie" data-t="${esc(mdp)}">Copier</button></div><p>Notez-le maintenant, il ne sera plus affiché. La personne choisira le sien à la première connexion.</p><div class="pied"><button class="p" data-x="liste">Revenir aux comptes</button></div></div>`); };
async function comptes() {
  let L; try { L = await api('comptes'); } catch (e) { return montre(`<div>${tete('Comptes')}<p class="err g">${esc(e.message)}</p></div>`); }
  montre(`<div>${tete('Comptes')}<ul>${L.map(c => `<li class="li" style="grid-template-columns:minmax(0,1fr);gap:12px"><span class="n">${esc(c.nom)}<small>${c.admin ? 'Administrateur : fait tout' : c.code ? 'Sorties, entrées, inventaire' : '<strong>Pas encore de code</strong>'}${c.actif ? '' : ' · accès coupé'}${c.provisoire ? ' · mot de passe provisoire' : ''}</small></span>${c.id === moi.id ? '' : `<span class="act">${c.admin ? `<button data-x="mdp" data-id="${esc(c.id)}">Nouveau mot de passe</button>` : `<button data-x="code" data-id="${esc(c.id)}">${c.code ? 'Nouveau code' : 'Donner un code'}</button>`}<button data-x="actif" data-id="${esc(c.id)}">${c.actif ? 'Couper l’accès' : 'Rendre l’accès'}</button><button data-x="admin" data-id="${esc(c.id)}">${c.admin ? 'Repasser utilisateur' : 'Nommer administrateur'}</button></span>`}</li>`).join('')}</ul><p class="err g" role="alert"></p>
<form id="n-cpt" novalidate style="display:grid;gap:16px"><h3>Ajouter une personne</h3><p class="s">Elle pourra faire les sorties, les entrées et l’inventaire. Un administrateur règle aussi les articles, les commandes et les comptes.</p>${champ('nom', 'Nom', 'maxlength="60" autocomplete="off"', 'Tel qu’il s’affichera sur la première page.')}${champ('code', 'Code', Commun.CODE + ` value="${auCode()}"`, '4 chiffres. Vous pouvez le changer.')}<p class="err g" role="alert"></p><div><button class="p">Ajouter</button></div></form></div>`);
  F.L = L; formulaire($('#n-cpt'), async v => { await api('comptes', v); donne(v.nom, v.code); });
}
async function equipe(neuf) {
  let o; try { o = await api('equipe', neuf ? {} : undefined); } catch (e) { return montre(`<div>${tete('Lien pour l’équipe')}<p class="err g">${esc(e.message)}</p></div>`); } const u = location.origin + '/#equipe=' + o.cle;
  montre(`<div>${tete('Lien pour l’équipe')}<p>Envoyez ce lien à vos collègues. Ils l’ouvrent, touchent leur nom et tapent leur code. C’est demandé une seule fois par téléphone.</p><p class="note"><strong>${esc(u)}</strong></p><div class="act"><button type="button" class="p" data-x="copie" data-t="${esc(u)}">Copier le lien</button></div><p>Si l’application demande le code de l’équipe : <strong>${esc(o.cle)}</strong></p><p class="s">Ce lien ouvre votre stock : ne le donnez qu’à l’équipe.</p><details><summary>Téléphone perdu ou départ d’une personne</summary><p>Un nouveau lien ferme l’application sur tous les autres téléphones. Chacun devra l’ouvrir de nouveau.</p><button type="button" class="d" data-x="neuflien">Changer le lien</button></details></div>`);
}
function sauvegarde() {
  montre(`<div>${tete('Sauvegarde')}<p>Elle contient les articles et les mouvements, pas les mots de passe. Gardez-la en lieu sûr.</p><p class="err g" role="alert"></p><div class="act"><a class="btn p" href="/api/sauvegarde" download>Télécharger une sauvegarde</a><label class="btn" for="sv">Charger une sauvegarde<input type="file" id="sv" accept=".json"></label></div><p class="s">Charger une sauvegarde remplace tous les articles et tous les mouvements par ceux du fichier.</p><div id="sv-ok" class="partir" hidden></div></div>`);
  $('#sv').onchange = async e => { const er = F.querySelector('.err.g'), z = $('#sv-ok'); er.textContent = ''; z.hidden = true; let d; try { d = JSON.parse(await e.target.files[0].text()); } catch { er.textContent = 'Ce fichier n’est pas une sauvegarde de l’application.'; return; }
    // Remplacer tout le stock ne s’annule pas : c’est la seule action qui demande une vraie confirmation.
    z.innerHTML = `<p>Remplacer tout le stock actuel par « ${esc(e.target.files[0].name)} » ? Ce remplacement ne s’annule pas.</p><div class="act"><button type="button" class="d" id="sv-oui">Remplacer le stock</button><button type="button" data-x="fermer">Garder le stock actuel</button></div>`; z.hidden = false; z.scrollIntoView({ block: 'nearest' });
    $('#sv-oui').onclick = async () => { try { await api('restaurer', d); location.reload(); } catch (x) { z.hidden = true; er.textContent = x.code ? x.message : 'Ce fichier n’est pas une sauvegarde de l’application.'; } }; $('#sv-oui').focus(); };
}
function motDePasse() { montre(`<form novalidate>${tete('Changer de mot de passe')}${champ('ancien', 'Mot de passe actuel', 'type="password" autocomplete="current-password"')}${champ('mdp', 'Nouveau mot de passe', NEUF, '8 caractères au moins.')}${VOIR}<p class="err g" role="alert"></p><div class="pied"><button class="p">Changer le mot de passe</button></div></form>`); formulaire(F.querySelector('form'), async v => { await api('motdepasse', v); montre(`<div>${tete('Mot de passe changé')}<p>Vos autres appareils sont déconnectés.</p></div>`); }); }
F.addEventListener('click', async e => {
  const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x, c = F.L?.find(y => y.id === b.dataset.id); if (x === 'fermer') return F.close(); if (x === 'liste') return comptes();
  if (x === 'neuflien') return equipe(true);
  if (x === 'copie') { try { await navigator.clipboard.writeText(b.dataset.t); b.textContent = 'Copié'; } catch { b.textContent = 'Copie impossible, notez-le'; } return; }
  b.disabled = true; try { if (x === 'code' || (x === 'admin' && c.admin)) { const code = auCode(); await api('compte', { id: c.id, code, ...(x === 'admin' ? { admin: false } : {}) }); return donne(c.nom, code); } if (x === 'mdp') { const mdp = auHasard(); await api('compte', { id: c.id, mdp }); return remis(c.nom, mdp); } if (x === 'admin' && !c.admin) { const mdp = auHasard(); await api('compte', { id: c.id, mdp, admin: true }); return remis(c.nom, mdp); } await api('compte', { id: c.id, [x]: !c[x] }); await comptes(); } catch (y) { F.querySelector('.err.g').textContent = y.message; b.disabled = false; }
});

/* ---------- Données partagées en temps réel ---------- */
const C = {}, suivi = {}; let pairs = new Set(), surPairs = [];
const cliche = c => ({ docs: Object.entries(C[c]).map(([id, d]) => ({ id, exists: true, data: () => d.data })), metadata: { fromCache: false } });
const previens = c => (suivi[c] || []).forEach(f => f(cliche(c)));
function recois({ c, id, v, data }) { if (!C[c] || (C[c][id]?.v ?? -1) >= v) return; C[c][id] = { v, data }; previens(c); }
async function charge() { const t = await api('tout'); for (const c in t) { C[c] = t[c]; previens(c); } }
async function lance() {
  document.body.classList.add('app'); $('#vue').innerHTML = '<h1>Stock</h1><p role="status">Chargement…</p><div class="sq" aria-hidden="true"><i></i><i></i><i></i></div>';
  try { await charge(); } catch (e) { $('#vue').innerHTML = `<h1>Pas de réseau</h1><p role="status">${esc(e.message)} Nouvel essai dans 3 secondes.</p>`; setTimeout(lance, 3000); return; }
  const doc = p => { const [c, id] = p.split('/'), ec = op => async v => recois(await api('ecrire', { op, c, id, v })); return { get: async () => ({ exists: !!C[c]?.[id], data: () => C[c]?.[id]?.data }), set: ec('set'), update: ec('merge') }; };
  const db = { doc, collection: c => ({ limit: () => ({ onSnapshot: f => { (suivi[c] ||= []).push(f); queueMicrotask(() => f(cliche(c))); } }) }) };
  const user = { me: async () => ({ id: moi.id, name: moi.nom }), can: async () => true, profiles: async l => Object.fromEntries(l.map(i => [i, { name: '' }])) };
  const annonce = () => surPairs.forEach(f => f({ peers: [...pairs].map(by => ({ kind: 'viewer', by, presence: {} })) }));
  const room = { presence: async () => {}, onPeers: f => { surPairs.push(f); annonce(); } };
  const downloads = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); } };
  self.SOCLE = { mode, admin: mode === 'admin', chef: moi.admin, droits: Commun.DROITS[mode], api, mdp: moi.mdp, fen: { accueil: () => { choisi(''); location.hash = ''; location.reload(); }, va: m => { choisi(m); location.reload(); }, equipe: () => equipe(), comptes, motDePasse, sauvegarde, sortir }, use: async n => ({ db, user, room, downloads })[n] || null };
  const coupe = document.createElement('div'); coupe.className = 'coupe'; coupe.setAttribute('role', 'status'); coupe.hidden = true; coupe.textContent = 'Pas de réseau. Votre panier est gardé. Vous pourrez valider quand il reviendra.'; $('#tete').after(coupe);
  let premier = true, minuteur, reprise, lien;
  function ecoute() {
    const s = lien = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/flux'); let vu = Date.now(), pouls, fini = false;
    // Sans réseau, le navigateur tarde à signaler la fermeture : on n’attend pas son signal.
    s.perdu = () => { if (fini) return; fini = true; clearInterval(pouls); s.close(); clearTimeout(minuteur); minuteur = setTimeout(() => { coupe.hidden = false; }, 2500); reprise = setTimeout(retour, 1500); };
    s.onopen = async () => { pouls = setInterval(() => { if (Date.now() - vu > 50e3) s.perdu(); else s.send('ping'); }, 20e3); try { if (!premier) await charge(); premier = false; clearTimeout(minuteur); coupe.hidden = true; } catch { s.perdu(); } };
    s.onmessage = e => { if (fini) return; vu = Date.now(); if (e.data === 'pong') return; const m = JSON.parse(e.data); if (m.recharge) return location.reload(); if (m.presence) { pairs = new Set(m.presence); annonce(); } else if (m.tout) { C[m.c] = Object.fromEntries(Object.entries(m.tout).map(([k, data]) => [k, { v: 0, data }])); previens(m.c); } else recois(m); };
    s.onclose = s.perdu;
  }
  // Au retour du réseau, le compte a pu être coupé ou ses autorisations changées.
  let essaie = false; async function retour() { clearTimeout(reprise); if (essaie) return; essaie = true; try { const n = (await api('etat')).moi; if (!n) return expire(); if (n.admin !== moi.admin || n.droits.join() !== moi.droits.join()) return location.reload(); } catch {} finally { essaie = false; } ecoute(); }
  addEventListener('offline', () => { coupe.hidden = false; lien.perdu(); }); addEventListener('online', () => { if (lien.readyState > 1) { clearTimeout(reprise); retour(); } });
  ecoute();
  const a = document.createElement('script'); a.src = 'app.js'; document.body.append(a);
}
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/hors-ligne.js').catch(() => {});
depart();
}
