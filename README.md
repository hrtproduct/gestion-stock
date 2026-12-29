# Gestion de stock

Application web partagée, en français. Chacun se connecte depuis son téléphone avec son identifiant et son mot de passe, cherche un article par sa désignation, voit son adresse et enregistre une sortie ou une entrée. Le journal garde la personne, la date et la quantité.

Elle tourne sur l’offre gratuite de Cloudflare : aucun ordinateur à laisser allumé.

## Mettre en ligne

[![Mettre en ligne sur Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/hrtproduct/gestion-stock)

1. Cliquer sur le bouton, créer un compte Cloudflare gratuit et relier GitHub.
2. Cloudflare crée une copie du dépôt : lui donner un nom libre, par exemple `stock-en-ligne`.
3. Choisir un code long pour `CODE_INSTALLATION` : il empêche un inconnu de créer le compte administrateur avant vous.
4. Lancer la mise en ligne, puis ouvrir l’adresse qui finit par `workers.dev`.
5. Créer le compte administrateur avec ce code. Dans **Comptes**, charger la sauvegarde s’il y en a une, puis créer un compte par personne.

Sur téléphone, « Ajouter à l’écran d’accueil » donne à l’application son icône.

Si une limite quotidienne de l’offre gratuite est dépassée, l’application s’arrête jusqu’au lendemain (minuit UTC) ; elle n’est pas facturée.

## Droits

| | Utilisateur | Administrateur |
|---|---|---|
| Entrées, sorties, inventaires, commandes | oui | oui |
| Articles, fournisseurs, import, réglages | non | oui |
| Comptes et sauvegardes | non | oui |

Le serveur fixe lui-même l’auteur et l’heure de chaque mouvement, et refuse une sortie supérieure au stock. Un mouvement s’annule, il ne s’efface pas.

## Données

Tout est dans la base de l’application, chez Cloudflare. Télécharger régulièrement une sauvegarde depuis **Comptes**, et la garder ailleurs.

Ce dépôt est public : n’y mettez jamais de sauvegarde, d’export Navision, ni de liste d’articles.

## Fichiers

- `src/serveur.js` : serveur, comptes, base de données, règles d’écriture
- `public/connexion.js` : connexion, comptes, temps réel
- `public/app.js` : écrans et saisies ; `public/calc.js` : calculs ; `public/etude.js` : page Étude
- `public/vendor/` : lecteur Excel SheetJS 0.18.5 (licence Apache 2.0)
- `tests/` : `npm install`, `npm test`, et `node tests/navigateur.js` avec Playwright
