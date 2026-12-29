// Erreurs de saisie au bon endroit et taille du texte : partagé par connexion.js et app.js.
self.Commun = (() => {
  const nettoie = e => { if (!e?.hasAttribute?.('aria-invalid')) return; e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); document.getElementById('e-' + e.id)?.remove(); };
  // Le message se place juste sous le champ, le focus aussi ; il disparaît dès que la personne corrige.
  const marque = (e, m) => { nettoie(e); const p = document.createElement('span'); p.className = 'err'; p.id = 'e-' + e.id; p.textContent = m; e.after(p); e.setAttribute('aria-invalid', 'true'); e.setAttribute('aria-describedby', p.id); e.focus(); p.scrollIntoView({ block: 'nearest' }); };
  document.addEventListener('input', e => nettoie(e.target)); document.addEventListener('change', e => nettoie(e.target));
  const lis = () => { try { return localStorage.getItem('stock.taille') || ''; } catch { return ''; } };
  const taille = t => { if (t !== undefined) try { localStorage.setItem('stock.taille', t); } catch {} document.documentElement.dataset.taille = t ?? lis(); };
  taille(); return { marque, nettoie, taille, lis };
})();
