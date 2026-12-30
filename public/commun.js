// Erreurs de saisie au bon endroit et taille du texte : partagé par connexion.js et app.js.
self.Commun = (() => {
  const nettoie = e => { if (!e?.hasAttribute?.('aria-invalid')) return; e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); document.getElementById('e-' + e.id)?.remove(); };
  // Le message se place juste sous le champ, le focus aussi ; il disparaît dès que la personne corrige.
  const marque = (e, m) => { nettoie(e); const p = document.createElement('span'); p.className = 'err'; p.id = 'e-' + e.id; p.textContent = m; e.after(p); e.setAttribute('aria-invalid', 'true'); e.setAttribute('aria-describedby', p.id); e.focus(); p.scrollIntoView({ block: 'nearest' }); };
  document.addEventListener('input', e => nettoie(e.target)); document.addEventListener('change', e => nettoie(e.target));
  const lis = () => { try { return localStorage.getItem('stock.taille') || ''; } catch { return ''; } };
  const taille = t => { if (t !== undefined) try { localStorage.setItem('stock.taille', t); } catch {} document.documentElement.dataset.taille = t ?? lis(); };
  // Un dessin et un mot : tout le monde ne lit pas le français facilement.
  const TRACE = { chantier: 'M4 21V9l8-5 8 5v12M2 21h20M9 21v-6h6v6', historique: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0', entree: 'M12 3v12M7 10l5 5 5-5M4 14v6h16v-6', simple: 'M12 15V3M7 8l5-5 5 5M4 14v6h16v-6', admin: 'M8 15a4.500 4.500 0 1 1 4.200-6H21v4h-3v3h-3v-3h-2.800A4.500 4.500 0 0 1 8 15zM8 10.500h.01', inventaire: 'M9 5H6v16h12V5h-3M9 3h6v4H9zM9 14l2 2 4-4' };
  // Ce qu’on vient faire. « Réglages » n’apparaît que pour un administrateur.
  const MODES = { simple: ['Sortie', 'Prendre du matériel, retour de chantier'], entree: ['Entrée', 'Ranger une livraison'], chantier: ['Chantiers préparés', 'Préparer, retrouver, départ chantier'], inventaire: ['Inventaire', 'Compter, changer une adresse'], historique: ['Historique', 'Retrouver toutes les saisies'], admin: ['Réglages', 'Articles, commandes, équipe'] };
  const DROITS = { simple: [], entree: ['entree'], inventaire: ['inventaire', 'adresse'], historique: [], chantier: [], admin: [] };
  const porte = (nom, admin) => `<div class="entree"><h1 tabindex="-1">Que voulez-vous faire ?</h1><p class="qui"><strong>${nom}</strong> <button type="button" class="l">Ce n’est pas moi</button></p><ul class="noms porte">${Object.entries(MODES).filter(([k]) => k !== 'admin' || admin).map(([k, [t, p]]) => `<li><button type="button" data-m="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TRACE[k]}"/></svg><span>${t}<small>${p}</small></span></button></li>`).join('')}</ul></div>`;
  const noms = (L, avant = '') => `<div class="entree"><h1 tabindex="-1">Qui êtes-vous ?</h1><p>${avant}Touchez votre nom.</p>${L.length > 6 ? '<label for="cnom">Ou écrivez votre nom<input id="cnom" autocomplete="off"></label>' : ''}<ul class="noms">${L.map(([k, t, p]) => `<li><button type="button" data-m="${k}">${t}${p ? `<small>${p}</small>` : ''}</button></li>`).join('')}</ul><p class="err g" role="alert"></p></div>`;
  const CODE = 'inputmode="numeric" maxlength="4" minlength="4" autocomplete="off" class="code"';
  const nu = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  document.addEventListener('input', e => { if (e.target.id === 'cnom') for (const l of document.querySelectorAll('.noms li')) l.hidden = !nu(l.textContent).includes(nu(e.target.value)); if (e.target.classList?.contains('code')) e.target.value = e.target.value.replace(/\D/g, ''); });
  taille(); return { MODES, DROITS, CODE, noms, porte, marque, nettoie, taille, lis };
})();
