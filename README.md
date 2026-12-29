# Gestion de stock

Application partagée de gestion de stock, en français : articles, entrées, sorties, inventaires, commandes fournisseurs, stock de sécurité et alertes de recomplètement. Chaque mouvement porte le nom de la personne et l’heure.

## Fichiers

- `index.html`, `style.css` : la page et son apparence
- `calc.js` : les calculs (stock, classes A/B/C, stock de sécurité, point de commande, quantité proposée)
- `etude.js` : le texte de la page Étude, tirée de trois livres de référence
- `app.js` : les écrans, les saisies, l’import Excel / Navision et la base partagée
- `tests/` : les tests

## Fonctionnement

L’application tourne comme artifact Claude : la base partagée, la connexion des utilisateurs et la présence en ligne viennent de `window.claude`. Ouverte ailleurs, elle ne propose que l’exemple rempli de données inventées.

Le stock n’est jamais stocké : il est recalculé à partir du journal des mouvements. Une erreur s’annule, elle ne s’efface pas.

## Tests

```
node tests/calculs.js
node tests/navigateur.js   # demande Playwright et Chromium
```

## Données

Ce dépôt est public : n’y mettez ni export Navision, ni prix, ni liste de fournisseurs. Les fichiers Excel et CSV sont ignorés par Git.
