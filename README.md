# Gestion de stock

Application partagée de gestion de stock, en français. Chacun se connecte avec son identifiant et son mot de passe, cherche un article par sa désignation, voit son adresse et enregistre une sortie ou une entrée. Le journal garde la personne, la date et la quantité.

Un seul programme, aucune dépendance à installer : il faut seulement [Node.js](https://nodejs.org) 22.13 ou plus récent.

## Mettre en ligne (recommandé)

[![Mettre en ligne sur Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/hrtproduct/gestion-stock)

1. Cliquer sur le bouton, puis créer un compte Render. Le serveur et son disque sont payants.
2. Choisir un code long pour `CODE_INSTALLATION` : il empêche un inconnu de créer le compte administrateur avant vous.
3. Valider, attendre la fin de l’installation, puis ouvrir l’adresse en `https://` donnée par Render.
4. Créer le compte administrateur avec ce code. Dans **Comptes**, charger la sauvegarde s’il y en a une, puis créer un compte par personne.

Sur téléphone, ouvrir l’adresse puis choisir « Ajouter à l’écran d’accueil » : l’application a son icône.

Ailleurs que sur Render, un `Dockerfile` est fourni. Il faut le HTTPS, un **disque permanent** monté sur `/donnees` et une seule instance.

## Autre possibilité : un ordinateur de l’entreprise

1. Installer Node.js (version LTS).
2. Télécharger ce dépôt : bouton **Code**, puis **Download ZIP**, et décompresser le dossier.
3. Double-cliquer sur `DEMARRER.bat` (ou lancer `node serveur.js`). Une fenêtre affiche les adresses et un **code d’installation**.
4. Ouvrir `http://localhost:3000` et créer le compte administrateur avec ce code.
5. Dans **Comptes** : charger une sauvegarde si vous en avez une, puis créer un compte par personne.
6. Les collègues ouvrent l’adresse « Pour les collègues » depuis le même réseau. Si Windows demande une autorisation réseau, accepter pour les réseaux privés.

L’ordinateur doit rester allumé et la fenêtre ouverte. Sur ce réseau, la liaison n’est pas chiffrée : ne pas ouvrir ce port sur Internet.

## Droits

| | Utilisateur | Administrateur |
|---|---|---|
| Entrées, sorties, inventaires, commandes | oui | oui |
| Articles, fournisseurs, import, réglages | non | oui |
| Comptes et sauvegardes | non | oui |

Le serveur fixe lui-même l’auteur et l’heure de chaque mouvement, et refuse une sortie supérieure au stock. Un mouvement s’annule, il ne s’efface pas.

## Données

Tout est dans le dossier `donnees/` (base SQLite). Télécharger régulièrement une sauvegarde depuis **Comptes**, et la garder ailleurs que sur ce poste.

Ce dépôt est public : n’y mettez jamais de sauvegarde, d’export Navision, ni de liste d’articles.

## Fichiers

- `serveur.js` : serveur, comptes, base de données, règles d’écriture
- `public/connexion.js` : connexion, comptes, temps réel
- `public/app.js` : écrans et saisies ; `public/calc.js` : calculs ; `public/etude.js` : page Étude
- `public/vendor/` : lecteur Excel SheetJS 0.18.5 (licence Apache 2.0)
- `tests/` : `npm test`, et `node tests/navigateur.js` avec Playwright
