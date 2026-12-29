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

Tout le monde peut chercher un article et faire des sorties, avec un panier. Un administrateur accorde le reste personne par personne, dans **Comptes** :

- faire des entrées ;
- corriger le stock (inventaire, annulation du mouvement d’un autre) ;
- gérer les commandes ;
- modifier les articles et les fournisseurs.

Un administrateur a tous les droits, plus les comptes, les réglages et les sauvegardes. Le serveur vérifie chaque droit, fixe lui-même l’auteur et l’heure, et refuse une sortie supérieure au stock.

## Alertes

Le seuil se calcule d’après les sorties, le délai du fournisseur et le conditionnement, après 7 jours de suivi. Les articles concernés apparaissent sous « Bientôt en rupture » et « Rupture ».

Pour les recevoir par e-mail : créer un compte gratuit [Brevo](https://www.brevo.com/fr/), y valider l’adresse d’expédition, créer une clé API, puis la saisir dans **Réglages**, « Régler les e-mails d’alerte ». Si Brevo refuse l’adresse IP, désactiver le blocage dans Sécurité, « IP autorisées ». Les messages sont groupés, au plus un toutes les dix minutes.

## Données

Tout est dans la base de l’application, chez Cloudflare. Télécharger régulièrement une sauvegarde depuis **Comptes**, et la garder ailleurs.

Ce dépôt est public : n’y mettez jamais de sauvegarde, d’export Navision, ni de liste d’articles.

## Fichiers

- `src/serveur.js` : serveur, comptes, base de données, règles d’écriture
- `public/connexion.js` : connexion, comptes, temps réel
- `public/app.js` : écrans et saisies ; `public/calc.js` : calculs ; `public/etude.js` : page Étude
- `public/vendor/` : lecteur Excel SheetJS 0.18.5 (licence Apache 2.0)
- `tests/` : `npm install`, `npm test`, et `node tests/navigateur.js` avec Playwright
