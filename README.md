# Gestion de stock

Application web partagée, en français. Chacun l’ouvre depuis son téléphone, entre avec son nom et son code, choisit Sortie, Entrée ou Inventaire, cherche un article par sa désignation, voit son adresse et enregistre une sortie ou une entrée. L’historique garde la personne, la date et la quantité.

Elle tourne sur l’offre gratuite de Cloudflare : aucun ordinateur à laisser allumé.

## Mettre en ligne

[![Mettre en ligne sur Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/hrtproduct/gestion-stock)

1. Cliquer sur le bouton, créer un compte Cloudflare gratuit et relier GitHub.
2. Cloudflare crée une copie du dépôt : lui donner un nom libre, par exemple `stock-en-ligne`.
3. Choisir un code long pour `CODE_INSTALLATION` : il empêche un inconnu de créer le compte administrateur avant vous.
4. Lancer la mise en ligne, puis ouvrir l’adresse qui finit par `workers.dev`.
5. Créer le compte administrateur avec ce code. S’il y a une sauvegarde, la charger dès le premier écran, puis ajouter les personnes dans **Équipe**, « Comptes », et leur envoyer le « Lien pour l’équipe ».

Sur téléphone, « Ajouter à l’écran d’accueil » donne à l’application son icône.

Si une limite quotidienne de l’offre gratuite est dépassée, l’application s’arrête jusqu’au lendemain (minuit UTC) ; elle n’est pas facturée.

## Pour qui

Une équipe dont beaucoup ont plus de 50 ans et ne sont pas de langue maternelle française. Le but est le suivi du stock : entrées, sorties, adresses. Chaque écran de l’équipe garde donc une seule tâche, des mots courts et un dessin à côté du mot. Tout ce qui est gestion (commandes, alertes, calculs) reste chez l’administrateur.

## Entrer

Trois choses, demandées une seule fois par téléphone :

1. ouvrir le lien de l’équipe, qui contient une clé secrète ;
2. toucher son nom ;
3. taper son code personnel de 4 chiffres, donné par l’administrateur dans **Équipe**, **Comptes**.

L’historique sait ainsi qui a fait quoi. Sans le lien, l’adresse seule ne montre rien, ni noms ni stock : un code de 4 chiffres se devinerait. Après plusieurs erreurs, il faut attendre 5 minutes. « Nouveau code » remplace un code oublié et déconnecte la personne de ses téléphones. Un administrateur a un mot de passe à la place du code, redemandé tous les 30 jours, car il peut tout modifier.

En cas de téléphone perdu, donner un nouveau code à la personne, puis « Changer le lien », qui ferme l’application sur tous les autres appareils. Le code d’installation permet aussi d’ouvrir un nouvel appareil.

## Ranger et imprimer

Dans **Stock**, « Ranger par » met la liste dans l’ordre des noms, des numéros ou des adresses. « Imprimer » sort tous les articles dans l’ordre choisi, avec chaque donnée remplie. Seul l’administrateur imprime les prix, les délais et les seuils.

## Adresses

Les adresses actuelles, comme `TR2-D6`, restent valables. L’écran **Adresses** crée les nouvelles en 4 parties, allée, rack, emplacement et niveau, une par une ou en série : `A-01-03-2`. On peut s’arrêter avant le niveau, ou écrire une adresse libre sur un article. On peut ensuite déplacer un article, ou tous ceux d’une adresse.

## Droits

À chaque ouverture, la première page demande quoi faire :

- **Sortie** : sorties et retours de chantier, avec un panier et le chantier, nom ou numéro (facultatif) ;
- **Entrée** : livraisons, avec un panier séparé ;
- **Chantiers préparés** : mettre du matériel de côté pour un chantier et noter où il est rangé. Le stock baisse tout de suite, le matériel est « en attente chantier » jusqu’à ce que l’ouvrier touche « Départ chantier » ; un onglet garde les départs ;
- **Inventaire** : comptage et changement d’adresse ;
- **Historique** : retrouver toutes les saisies, par type (sortie, départ et retour chantier, entrée, inventaire, changement d’adresse), date, personne, article, adresse ou chantier ;
- **Réglages**, pour l’administrateur seulement : tout, dont les commandes, les articles, les comptes et les réglages.

Dans **Inventaire**, on cherche une adresse et on écrit la quantité vue au rayon : l’application calcule l’écart. On peut aussi y changer l’adresse d’un article.

Un administrateur a tous les droits, plus les comptes, les réglages et les sauvegardes. Le serveur vérifie chaque droit, fixe lui-même l’auteur et l’heure, et refuse une sortie supérieure au stock, sauf si la personne confirme qu’il en restait au rayon.

Dans ce cas le stock s’arrête à 0, l’article passe « À recompter », et une fenêtre prévient à l’ouverture de Réglages ou d’Inventaire. Un comptage efface le signal.

## Alertes

Le seuil se calcule d’après les sorties, le délai du fournisseur et le conditionnement, quand l’article est sorti assez souvent : 3 jours de sortie en 28 jours, ou 5 pour un article suivi depuis moins longtemps. Les articles concernés apparaissent sous « Bientôt en rupture » et « Rupture ».

Délais et conditionnements se remplissent au fil du temps : **À faire**, « Délais à renseigner », ou la page de l’article. Tant qu’un délai est vide, celui des **Réglages** sert.

Pour les recevoir par e-mail, avec les articles à recompter : créer un compte gratuit [Brevo](https://www.brevo.com/fr/), y valider l’adresse d’expédition, créer une clé API, puis la saisir dans **Réglages**, « Régler les e-mails d’alerte ». Si Brevo refuse l’adresse IP, désactiver le blocage dans Sécurité, « IP autorisées ». Les messages sont groupés, au plus un toutes les dix minutes.

## Données

Tout est dans la base de l’application, chez Cloudflare. Télécharger régulièrement une sauvegarde depuis **Réglages**, et la garder ailleurs.

Ce dépôt est public : n’y mettez jamais de sauvegarde, d’export Navision, ni de liste d’articles.

## Export vers l’ERP

Historique, « Exporter vers Excel », « Pour l’ERP » : le fichier reprend les 15 colonnes de la « Feuille article » de Navision. Une sortie devient « Négatif (ajust.) », un retour « Positif (ajust.) ». Chaque export est noté dans `reglages/erp` : une saisie déjà exportée n’est jamais reprise, et une saisie annulée après son export repart en sens inverse. Prix et montants restent vides.

## Fichiers

- `src/serveur.js` : serveur, comptes, base de données, règles d’écriture
- `public/connexion.js` : première page, comptes, temps réel
- `public/app.js` : écrans et saisies ; `public/calc.js` : calculs ; `public/etude.js` : page Méthode
- `public/commun.js` : erreurs de saisie et taille du texte ; `public/hors-ligne.js` : ouverture sans réseau (ne garde jamais les données)
- `public/police/` : Atkinson Hyperlegible Next, Braille Institute (licence SIL OFL 1.1)
- `UX-UI-REFERENCE/` : règles suivies par l’interface ; `AUDIT-UX.md` : note obtenue et ce qui reste à vérifier
- `public/excel.js` : lecture et écriture des fichiers `.xlsx`, sans programme extérieur ; l’ancien format `.xls` n’est pas lu
- `docs/` : audit, formules, sources, tests et suite prévue ; `CHANGELOG.md` : ce qui a changé
- `tests/` : `npm install`, `npm test`, `node tests/simulation.js` pour vérifier les seuils, et `node tests/navigateur.js` avec Playwright
