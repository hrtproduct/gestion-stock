// Erreurs de saisie au bon endroit et taille du texte : partagé par connexion.js et app.js.
self.Commun = (() => {
  const nettoie = e => { if (!e?.hasAttribute?.('aria-invalid')) return; e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); document.getElementById('e-' + e.id)?.remove(); };
  // Le message se place juste sous le champ, le focus aussi ; il disparaît dès que la personne corrige.
  const marque = (e, m) => { nettoie(e); const p = document.createElement('span'); p.className = 'err'; p.id = 'e-' + e.id; p.textContent = m; e.after(p); e.setAttribute('aria-invalid', 'true'); e.setAttribute('aria-describedby', p.id); e.focus(); p.scrollIntoView({ block: 'nearest' }); };
  document.addEventListener('input', e => nettoie(e.target)); document.addEventListener('change', e => nettoie(e.target));
  const lis = () => { try { return localStorage.getItem('stock.taille') || ''; } catch { return ''; } };
  const taille = t => { if (t !== undefined) try { localStorage.setItem('stock.taille', t); } catch {} document.documentElement.dataset.taille = t ?? lis(); };
  // Un dessin et un mot : tout le monde ne lit pas le français facilement.
  const TRACE = { simple: 'M12 15V3M7 8l5-5 5 5M4 14v6h16v-6', admin: 'M8 15a4.500 4.500 0 1 1 4.200-6H21v4h-3v3h-3v-3h-2.800A4.500 4.500 0 0 1 8 15zM8 10.500h.01', inventaire: 'M9 5H6v16h12V5h-3M9 3h6v4H9zM9 14l2 2 4-4' };
  const porte = L => `<div class="entree"><h1 tabindex="-1">Gestion de stock</h1><ul class="noms porte">${Object.entries(L).map(([k, [t, p]]) => `<li><button type="button" data-m="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TRACE[k]}"/></svg><span>${t}<small>${p}</small></span></button></li>`).join('')}</ul></div>`;
  taille(); return { porte, marque, nettoie, taille, lis };
})();
