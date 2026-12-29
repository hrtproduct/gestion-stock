// Connexion par identifiant et mot de passe, puis lien avec le serveur (self.SOCLE, utilisé par app.js).
{
const $ = s => document.querySelector(s), esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let moi = null;
async function api(url, corps) {
  let r, o; try { r = await fetch('/api/' + url, corps ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) } : {}); o = await r.json(); } catch { throw { code: 'unavailable', message: 'Le serveur ne répond pas. Vérifiez le réseau, puis réessayez.' }; }
  if (!r.ok) { if (o.code === 'session' && moi) location.reload(); throw { code: o.code, message: o.message, serveur: true }; } return o;
}
const champ = (id, l, a = '', aide = '') => `<label for="${id}">${l}${aide ? `<small>${aide}</small>` : ''}<input id="${id}" name="${id}" required ${a}></label>`;
function ecran(titre, texte, champs, bouton, envoi) {
  $('#vue').innerHTML = `<div class="entree"><h1>${titre}</h1><p>${texte}</p><form>${champs}<p class="err" role="alert"></p><button class="p">${bouton}</button></form></div>`; formulaire($('#vue form'), envoi); $('#vue input').focus();
}
function formulaire(f, envoi) {
  f.addEventListener('submit', async e => { e.preventDefault(); e.stopPropagation(); const b = f.querySelector('.p'), er = f.querySelector('.err'); er.textContent = ''; b.disabled = true; try { await envoi(Object.fromEntries(new FormData(f)), f); } catch (x) { er.textContent = x.message || 'Une erreur est survenue. Réessayez.'; } b.disabled = false; });
}
const NEUF = 'type="password" autocomplete="new-password" minlength="8" maxlength="200"';
const memes = v => { if (v.mdp !== v.mdp2) throw { message: 'Les deux mots de passe sont différents.' }; };
async function depart() {
  let e; try { e = await api('etat'); } catch (x) { $('#vue').innerHTML = `<div class="entree"><h1>Serveur injoignable</h1><p>${esc(x.message)}</p><br><button class="p" id="re">Réessayer</button></div>`; $('#re').onclick = depart; return; }
  if (!e.installe) return ecran('Première installation', 'Créez le compte administrateur. C’est lui qui créera ensuite les comptes de l’équipe.', champ('code', 'Code d’installation', 'autocomplete="off"', 'Celui que vous avez choisi à la mise en ligne.') + champ('nom', 'Votre nom', 'maxlength="60" autocomplete="name"') + champ('identifiant', 'Identifiant', 'maxlength="40" autocapitalize="none" autocomplete="username"', 'Sans espace ni accent, par exemple : sacha.d') + champ('mdp', 'Mot de passe', NEUF, '8 caractères au moins.') + champ('mdp2', 'Mot de passe, encore une fois', NEUF), 'Créer le compte', async v => { memes(v); entre((await api('installer', v)).moi); });
  if (!e.moi) return ecran('Gestion de stock', 'Entrez votre identifiant et votre mot de passe.', champ('identifiant', 'Identifiant', 'autocapitalize="none" autocomplete="username"') + champ('mdp', 'Mot de passe', 'type="password" autocomplete="current-password"'), 'Se connecter', async v => entre((await api('entrer', v)).moi, v.mdp));
  entre(e.moi);
}
function entre(m, ancien) {
  if (m.provisoire) return ecran('Choisissez votre mot de passe', `Bonjour ${esc(m.nom)}. Celui que vous avez reçu est provisoire.`, (ancien ? '' : champ('ancien', 'Mot de passe provisoire', 'type="password" autocomplete="current-password"')) + champ('mdp', 'Nouveau mot de passe', NEUF, '8 caractères au moins.') + champ('mdp2', 'Nouveau mot de passe, encore une fois', NEUF), 'Enregistrer et entrer', async v => { memes(v); await api('motdepasse', { ancien: ancien || v.ancien, mdp: v.mdp }); entre({ ...m, provisoire: false }); });
  moi = m;
  const d = document.createElement('span'); d.className = 'compte'; d.innerHTML = `${m.admin ? '<button id="b-comptes">Comptes</button>' : ''}<button id="b-mdp">Mot de passe</button><button id="b-sortir">Se déconnecter</button>`; $('#tete').append(d);
  if (m.admin) $('#b-comptes').onclick = comptes; $('#b-mdp').onclick = motDePasse; $('#b-sortir').onclick = async () => { try { await api('sortir', {}); } catch {} try { sessionStorage.clear(); } catch {} location.reload(); };
  lance();
}

/* ---------- Fenêtres : comptes, mot de passe ---------- */
const F = document.createElement('dialog'); F.setAttribute('aria-labelledby', 'cpt-t'); document.body.append(F);
const tete = t => `<div class="dh"><h2 id="cpt-t">${t}</h2><button type="button" class="l" data-x="fermer">Fermer</button></div>`;
const montre = h => { F.innerHTML = h; if (!F.open) F.showModal(); F.scrollTop = 0; };
const auHasard = () => { const s = 'abcdefghjkmnpqrstuvwxyz23456789'; let r = ''; while (r.length < 10) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 248) r += s[b % 31]; } return r; };
const remis = (nom, idt, mdp) => { montre(`<div>${tete('À transmettre à ' + esc(nom))}<p class="note">Identifiant : <strong>${esc(idt)}</strong><br>Mot de passe provisoire : <strong>${esc(mdp)}</strong></p><p>Notez-le maintenant, il ne sera plus affiché. La personne choisira le sien à la première connexion.</p><div class="pied"><button class="p" data-x="liste">Revenir aux comptes</button></div></div>`); };
const DROITS = [['entree', 'Faire des entrées'], ['inventaire', 'Corriger le stock'], ['commande', 'Gérer les commandes'], ['article', 'Modifier les articles']];
async function comptes() {
  let L; try { L = await api('comptes'); } catch (e) { return montre(`<div>${tete('Comptes')}<p class="err">${esc(e.message)}</p></div>`); }
  montre(`<div>${tete('Comptes')}<ul>${L.map(c => `<li class="li" style="grid-template-columns:minmax(0,1fr)"><span class="n">${esc(c.nom)}<small>${esc(c.identifiant)} · ${c.admin ? 'administrateur, tous les droits' : 'sorties'}${c.actif ? '' : ' · accès coupé'}${c.provisoire ? ' · mot de passe provisoire' : ''}</small></span>${c.id === moi.id ? '' : `${c.admin ? '' : `<fieldset class="droits"><legend>Peut aussi</legend>${DROITS.map(([k, t]) => `<label><input type="checkbox" data-d="${k}" data-id="${esc(c.id)}"${c.droits.includes(k) ? ' checked' : ''}>${t}</label>`).join('')}</fieldset>`}<span class="act"><button data-x="mdp" data-id="${esc(c.id)}">Nouveau mot de passe</button><button data-x="actif" data-id="${esc(c.id)}">${c.actif ? 'Couper l’accès' : 'Rendre l’accès'}</button><button data-x="admin" data-id="${esc(c.id)}">${c.admin ? 'Retirer l’administration' : 'Nommer administrateur'}</button></span>`}</li>`).join('')}</ul><p class="err" role="alert"></p>
<form id="n-cpt" style="display:grid;gap:16px"><h3>Ajouter une personne</h3><p class="s">Elle pourra faire des sorties. Vous accorderez le reste ensuite, avec les cases.</p><div class="gr">${champ('nom', 'Nom', 'maxlength="60" autocomplete="off"')}${champ('identifiant', 'Identifiant', 'maxlength="40" autocapitalize="none" autocomplete="off"')}</div><p class="err" role="alert"></p><div><button class="p">Créer le compte</button></div></form>
<div><h3>Sauvegarde</h3><p class="s">Contient les articles et les mouvements, pas les mots de passe. Gardez-la en lieu sûr.</p><div class="act" style="margin-top:8px"><a class="btn" href="/api/sauvegarde" download>Télécharger une sauvegarde</a><label class="btn" for="sv">Charger une sauvegarde<input type="file" id="sv" accept=".json"></label></div></div></div>`);
  F.L = L; formulaire($('#n-cpt'), async v => { const mdp = auHasard(), c = await api('comptes', { ...v, mdp }); remis(c.nom, c.identifiant, mdp); });
  $('#sv').onchange = async e => { try { await api('restaurer', JSON.parse(await e.target.files[0].text())); location.reload(); } catch (x) { F.querySelector('.err').textContent = x.message && x.code ? x.message : 'Ce fichier n’est pas une sauvegarde de l’application.'; F.scrollTop = 0; } };
}
function motDePasse() { montre(`<form>${tete('Changer de mot de passe')}${champ('ancien', 'Mot de passe actuel', 'type="password" autocomplete="current-password"')}${champ('mdp', 'Nouveau mot de passe', NEUF, '8 caractères au moins.')}${champ('mdp2', 'Nouveau mot de passe, encore une fois', NEUF)}<p class="err" role="alert"></p><div class="pied"><button class="p">Changer le mot de passe</button></div></form>`); formulaire(F.querySelector('form'), async v => { memes(v); await api('motdepasse', v); montre(`<div>${tete('Mot de passe changé')}<p>Vos autres appareils sont déconnectés.</p></div>`); }); }
F.addEventListener('change', async e => { const k = e.target.dataset.d; if (!k) return; const er = F.querySelector('.err'); er.textContent = ''; const id = e.target.dataset.id, droits = [...F.querySelectorAll('[data-d]')].filter(x => x.dataset.id === id && x.checked).map(x => x.dataset.d); try { await api('compte', { id, droits }); F.L.find(c => c.id === id).droits = droits; } catch (y) { e.target.checked = !e.target.checked; er.textContent = y.message; er.scrollIntoView({ block: 'nearest' }); } });
F.addEventListener('click', async e => {
  const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x, c = F.L?.find(y => y.id === b.dataset.id); if (x === 'fermer') return F.close(); if (x === 'liste') return comptes();
  b.disabled = true; try { if (x === 'mdp') { const mdp = auHasard(); await api('compte', { id: c.id, mdp }); return remis(c.nom, c.identifiant, mdp); } await api('compte', { id: c.id, [x]: !c[x] }); await comptes(); } catch (y) { F.querySelector('.err').textContent = y.message; b.disabled = false; }
});

/* ---------- Données partagées en temps réel ---------- */
const C = {}, suivi = {}; let pairs = new Set(), surPairs = [];
const cliche = c => ({ docs: Object.entries(C[c]).map(([id, d]) => ({ id, exists: true, data: () => d.data })), metadata: { fromCache: false } });
const previens = c => (suivi[c] || []).forEach(f => f(cliche(c)));
function recois({ c, id, v, data }) { if (!C[c] || (C[c][id]?.v ?? -1) >= v) return; C[c][id] = { v, data }; previens(c); }
async function charge() { const t = await api('tout'); for (const c in t) { C[c] = t[c]; previens(c); } }
async function lance() {
  $('#vue').innerHTML = '<p class="vide">Chargement du stock…</p>';
  try { await charge(); } catch (e) { $('#vue').innerHTML = `<p class="vide">${esc(e.message)}</p>`; setTimeout(lance, 3000); return; }
  const doc = p => { const [c, id] = p.split('/'), ec = op => async v => recois(await api('ecrire', { op, c, id, v })); return { get: async () => ({ exists: !!C[c]?.[id], data: () => C[c]?.[id]?.data }), set: ec('set'), update: ec('merge') }; };
  const db = { doc, collection: c => ({ limit: () => ({ onSnapshot: f => { (suivi[c] ||= []).push(f); queueMicrotask(() => f(cliche(c))); } }) }) };
  const user = { me: async () => ({ id: moi.id, name: moi.nom }), can: async () => true, profiles: async l => Object.fromEntries(l.map(i => [i, { name: '' }])) };
  const annonce = () => surPairs.forEach(f => f({ peers: [...pairs].map(by => ({ kind: 'viewer', by, presence: {} })) }));
  const room = { presence: async () => {}, onPeers: f => { surPairs.push(f); annonce(); } };
  const downloads = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'text/csv' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); } };
  self.SOCLE = { admin: moi.admin, droits: moi.droits, api, use: async n => ({ db, user, room, downloads })[n] || null };
  const coupe = document.createElement('div'); coupe.className = 'coupe'; coupe.setAttribute('role', 'status'); coupe.hidden = true; coupe.textContent = 'Connexion au serveur perdue. Nouvelle tentative en cours, attendez avant de saisir.'; $('#tete').after(coupe);
  let premier = true, minuteur; (function ecoute() {
    const s = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/flux'); let vu = Date.now(), pouls;
    s.onopen = async () => { clearTimeout(minuteur); pouls = setInterval(() => { if (Date.now() - vu > 50e3) s.close(); else s.send('ping'); }, 20e3); try { if (!premier) await charge(); premier = false; coupe.hidden = true; } catch { s.close(); } };
    s.onmessage = e => { vu = Date.now(); if (e.data === 'pong') return; const m = JSON.parse(e.data); if (m.recharge) return location.reload(); if (m.presence) { pairs = new Set(m.presence); annonce(); } else if (m.tout) { C[m.c] = Object.fromEntries(Object.entries(m.tout).map(([k, data]) => [k, { v: 0, data }])); previens(m.c); } else recois(m); };
    s.onclose = () => { clearInterval(pouls); clearTimeout(minuteur); minuteur = setTimeout(() => { coupe.hidden = false; }, 2500); setTimeout(async () => { try { if (!(await api('etat')).moi) return location.reload(); } catch {} ecoute(); }, 1500); };
  })();
  const a = document.createElement('script'); a.src = 'app.js'; document.body.append(a);
}
depart();
}
