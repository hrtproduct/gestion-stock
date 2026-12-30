# Audit métier

Application pour une entreprise de chauffage et plomberie : un dépôt, 879 articles, des utilisateurs souvent de plus de 50 ans. Priorités : stock, entrées, sorties, adresses.

## Notes

| Domaine | Poids | Avant | Après |
|---|---|---|---|
| Gestion des stocks | 20 | 56 | 100 |
| Gestion opérationnelle | 12 | 80 | 80 |
| UX/UI | 12 | 60 | 60 |
| Sécurité | 12 | 50 | 92 |
| Fiabilité mathématique | 10 | 50 | 100 |
| Architecture technique | 6 | 67 | 100 |
| Performance | 6 | 67 | 67 |
| Optimisation des approvisionnements | 6 | 50 | 50 |
| Prévision de la demande | 4 | 33 | 50 |
| Tableaux de bord | 4 | 50 | 100 |
| Maintenabilité | 4 | 50 | 75 |
| Évolutivité | 4 | 50 | 50 |
| **Note globale** | **100** | **57.4** | **81.9** |

**Comment c’est calculé.** Chaque ligne des tableaux ci-dessous vaut 0 (absent), 1 (en partie) ou 2 (bon). La note d’un domaine est la part des points obtenus. Le poids suit vos priorités : le stock compte cinq fois plus que la prévision.

**À lire avec prudence.** C’est une auto-évaluation : qui a modifié l’application l’a aussi notée. Une note de 100 veut dire « tous les points de la liste sont bons », pas « parfait ». L’échelle diffère de celle de `AUDIT-UX.md`. La colonne Source dit quel livre traite le sujet d’après sa présentation publique ; ce n’est pas une citation.

## Matrice

### Gestion des stocks

| Fonctionnalité | Avant | Après | Bonne pratique | Source | Écart et risque | Action | Complexité | Impact | Priorité | Validation |
|---|---|---|---|---|---|---|---|---|---|---|
| Entrées et sorties, avec auteur et heure | Bon | Bon | Tout mouvement est tracé | Muller | Aucun | Rien à changer | – | Fort | – | tests/serveur.js : auteur et heure imposés |
| Comptage | En partie | Bon | Le comptage physique fait foi | Muller | Annuler une ancienne sortie changeait un stock déjà compté | Le comptage fixe le stock | Faible | Fort | P0 | tests/calculs.js et serveur.js : comptage puis annulation |
| Ordre des mouvements | En partie | Bon | Journal ordonné | Pratique informatique | Même heure possible dans un envoi groupé : ordre au hasard | Une heure différente pour chaque mouvement | Faible | Fort | P0 | tests/serveur.js : trois heures distinctes |
| Article inconnu | Absent | Bon | Intégrité des données | Pratique informatique | Mouvement accepté sur un article qui n’existe pas | Refus du serveur | Faible | Moyen | P1 | tests/serveur.js |
| Annulation visible, jamais d’effacement | Bon | Bon | Piste de contrôle | Muller | Aucun | Rien à changer | – | Fort | – | tests/calculs.js : annulation double |
| Sortie au-delà du stock | Bon | Bon | Écart signalé puis recompté | Demande de l’équipe | Aucun | Rien à changer | – | Fort | – | tests/navigateur.js : À recompter |
| Chantier sur les sorties | Absent | Bon | Imputation des consommations | Demande de l’équipe | On ne savait pas où partait le matériel | Champ dans le panier, historique, export | Faible | Fort | P1 | tests/navigateur.js : chantier |
| Retour de chantier | En partie | Bon | Retour distingué de l’achat | Raisonnement métier | L’équipe devait saisir un retour comme une livraison | Bouton « Retour chantier » pour tous | Faible | Moyen | P1 | tests/navigateur.js et serveur.js |

### Gestion opérationnelle

| Fonctionnalité | Avant | Après | Bonne pratique | Source | Écart et risque | Action | Complexité | Impact | Priorité | Validation |
|---|---|---|---|---|---|---|---|---|---|---|
| Adresses | Bon | Bon | Adresse unique et lisible | Muller, chapitre 3 | Aucun | Rien à changer | – | Fort | – | tests/navigateur.js |
| Comptage par adresse | Bon | Bon | Compter un peu, souvent | Muller | Aucun | Rien à changer | – | Fort | – | tests/navigateur.js |
| Réception partielle et reliquat | Bon | Bon | Suivi du reste à livrer | Silver, Pyke et Thomas | Aucun | Rien à changer | – | Moyen | – | tests/calculs.js : partielle |
| Deux personnes en même temps | Bon | Bon | Écritures l’une après l’autre | Pratique informatique | Aucun | Rien à changer | – | Fort | – | tests/serveur.js : deux sorties de 4 sur 6 |
| Essai réel par l’équipe | Absent | Absent | Test avec les utilisateurs | Pratique UX | Jamais essayé dans le dépôt | À faire après la mise en ligne | Faible | Fort | P1 | 3 à 5 personnes, sans aide |

### UX/UI

| Fonctionnalité | Avant | Après | Bonne pratique | Source | Écart et risque | Action | Complexité | Impact | Priorité | Validation |
|---|---|---|---|---|---|---|---|---|---|---|
| Écrans simples, une tâche par écran | Bon | Bon | Moins de choix, mots courts | UX-UI-REFERENCE | Aucun | Rien à changer | – | Fort | – | Audit automatique des écrans |
| Accessibilité automatique | Bon | Bon | WCAG 2.2 AA | UX-UI-REFERENCE | Aucun défaut trouvé par l’outil axe | Rien à changer | – | Fort | – | Audit axe, clair et sombre |
| Clavier et petits écrans | Bon | Bon | 320 px, focus visible | UX-UI-REFERENCE | Aucun | Rien à changer | – | Moyen | – | Parcours clavier, 320, 375 et 1280 px |
| Lecteur d’écran et vrais téléphones | Absent | Absent | Essai humain | UX-UI-REFERENCE | Non testé | À faire | Faible | Moyen | P1 | VoiceOver ou TalkBack, iPhone et Android |
| Autres langues | Absent | Absent | Langue de l’utilisateur | Demande de mission | Français seulement, comme vous l’avez demandé | Aucune : français confirmé | Forte | Moyen | P3 | – |

### Sécurité

| Fonctionnalité | Avant | Après | Bonne pratique | Source | Écart et risque | Action | Complexité | Impact | Priorité | Validation |
|---|---|---|---|---|---|---|---|---|---|---|
| Droits vérifiés par le serveur | Bon | Bon | Contrôle d’accès côté serveur | OWASP | Aucun | Rien à changer | – | Fort | – | tests/serveur.js : droits |
| Mots de passe et essais limités | Bon | Bon | Hachage lent, frein | OWASP | Aucun | Rien à changer | – | Fort | – | tests/serveur.js : rafale |
| Lecteur Excel | Absent | Bon | Aucun composant vulnérable connu | CVE-2023-30533 et CVE-2024-22363 | SheetJS 0.18.5 : un fichier piégé pouvait bloquer ou détourner la page | Remplacé par un lecteur de 30 lignes | Moyenne | Moyen | P0 | Mêmes 885 lignes lues sur vos deux fichiers |
| Sauvegarde rechargeable | En partie | Bon | Une sauvegarde non essayée ne compte pas | Pratique informatique | Aucun test ; un fichier abîmé pouvait entrer | Contrôle du contenu, test aller-retour | Faible | Fort | P0 | tests/restauration.js |
| Rappel de sauvegarde | Absent | Bon | Copie hors du système | Pratique informatique | Rien ne rappelait de la faire | Rappel tous les 30 jours chez l’administrateur | Faible | Fort | P1 | tests/navigateur.js |
| Équipe sans mot de passe | En partie | En partie | Identité prouvée | OWASP | On peut toucher le nom d’un collègue | Choix assumé, lien secret | – | Moyen | – | tests/serveur.js : lien obligatoire |

### Fiabilité mathématique

| Fonctionnalité | Avant | Après | Bonne pratique | Source | Écart et risque | Action | Complexité | Impact | Priorité | Validation |
|---|---|---|---|---|---|---|---|---|---|---|
| Point de commande | En partie | Bon | Tenir compte du dépassement | Théorie du renouvellement | 95 % demandés, 81 à 92 % obtenus | Dépassement moyen ajouté | Faible | Fort | P0 | tests/simulation.js |
| Recul minimum | Absent | Bon | Pas de précision sans données | Vandeput | Une seule sortie en 7 jours donnait un seuil | 3 jours de sortie en 28 jours, ou 5 avant | Faible | Fort | P0 | tests/calculs.js |
| Retours dans la demande | Absent | Bon | Demande nette | Raisonnement métier | Un retour gonflait les commandes | Retiré des dernières sorties | Faible | Moyen | P1 | tests/calculs.js |
| Coût moyen pondéré | Bon | Bon | CUMP ou premier entré, premier sorti | BOFiP, BOI-BIC-PDSTK-20-20-10-10 | Aucun | Rien à changer | – | Moyen | – | tests/calculs.js : 15 € |
| Quantité économique | Bon | Bon | Formule de Wilson | Chopra, annexe 11A | Aucun | Rien à changer | – | Moyen | – | tests/calculs.js : 234 |

### Architecture technique

| Fonctionnalité | Avant | Après | Bonne pratique | Source | Écart et risque | Action | Complexité | Impact | Priorité | Validation |
|---|---|---|---|---|---|---|---|---|---|---|
| Une base, une file d’écriture | Bon | Bon | Intégrité des transactions | Documentation Cloudflare | Aucun | Rien à changer | – | Fort | – | tests/serveur.js : redémarrage |
| Règle de stock écrite une seule fois | En partie | Bon | Pas de calcul en double | Pratique informatique | Le serveur et l’écran calculaient chacun le stock | Fonction commune dans calc.js | Faible | Moyen | P2 | tests/calculs.js et serveur.js |
| Dépendances | En partie | Bon | Le moins possible | Pratique informatique | Une bibliothèque de près de 900 Ko, non suivie | Supprimée | Moyenne | Moyen | P1 | Aucune dépendance dans la page |

### Performance

| Fonctionnalité | Avant | Après | Bonne pratique | Source | Écart et risque | Action | Complexité | Impact | Priorité | Validation |
|---|---|---|---|---|---|---|---|---|---|---|
| Recherche | Bon | Bon | Réponse immédiate | UX-UI-REFERENCE | Aucun | Rien à changer | – | Fort | – | Environ 60 ms, processeur ralenti 4 fois |
| Calcul sur un gros volume | Bon | Bon | 5 000 articles, 60 000 mouvements | Mesure | Aucun | Test ajouté | Faible | Moyen | P2 | 0,1 s quand il tourne seul |
| Temps en ligne | Absent | Absent | Mesure réelle | – | Application pas encore en ligne | À mesurer | Faible | Moyen | P1 | – |

### Optimisation des approvisionnements

| Fonctionnalité | Avant | Après | Bonne pratique | Source | Écart et risque | Action | Complexité | Impact | Priorité | Validation |
|---|---|---|---|---|---|---|---|---|---|---|
| Quantité proposée, conditionnement, en-cours | Bon | Bon | Position de stock | Silver, Pyke et Thomas | Aucun | Rien à changer | – | Fort | – | tests/calculs.js |
| Délais des fournisseurs | En partie | En partie | Délai et écart mesurés | Chopra, chapitre 12 | 7 jours par défaut tant que rien n’est rempli | À remplir au fil du temps | Faible | Fort | P1 | – |
| Fiabilité mesurée des fournisseurs | Absent | Absent | Taux de livraison à l’heure | Chopra | Aucune livraison enregistrée | Après quelques mois de commandes | Moyenne | Moyen | P3 | – |

### Prévision de la demande

| Fonctionnalité | Avant | Après | Bonne pratique | Source | Écart et risque | Action | Complexité | Impact | Priorité | Validation |
|---|---|---|---|---|---|---|---|---|---|---|
| Moyenne sur 90 jours | Bon | Bon | Commencer simple | Vandeput | Aucun | Rien à changer | – | Moyen | – | tests/calculs.js |
| Saison du chauffage | Absent | En partie | Saisonnalité | Vandeput | La moyenne suit l’hiver avec retard | Avertissement écrit ; calcul après un an de données | Forte | Fort | P2 | Essai sur le passé, avec vos données |
| Mesure de l’erreur (MAE, WAPE, biais) | Absent | Absent | Essai sur le passé | Vandeput | Aucun historique à mesurer | Après 6 mois | Moyenne | Moyen | P3 | – |

### Tableaux de bord

| Fonctionnalité | Avant | Après | Bonne pratique | Source | Écart et risque | Action | Complexité | Impact | Priorité | Validation |
|---|---|---|---|---|---|---|---|---|---|---|
| À faire : commander, retards, écarts | Bon | Bon | Un écran qui dit quoi faire | UX-UI-REFERENCE | Aucun | Rien à changer | – | Fort | – | tests/navigateur.js |
| Chiffres clés avec période | En partie | Bon | Nombre, base et période | Votre mission | Un pourcentage seul, sans période | Trois chiffres : en stock, comptages justes, sorties au-delà | Faible | Moyen | P2 | tests/navigateur.js |
| Classement ABC sans prix | Absent | Bon | Classer par ce qu’on connaît | Raisonnement métier | Sans prix, tous les articles étaient classés C | Classement par jours de sortie | Faible | Moyen | P1 | tests/calculs.js |

### Maintenabilité

| Fonctionnalité | Avant | Après | Bonne pratique | Source | Écart et risque | Action | Complexité | Impact | Priorité | Validation |
|---|---|---|---|---|---|---|---|---|---|---|
| Tests automatiques | En partie | Bon | Un test par règle | Pratique informatique | Rien sur la restauration ni sur les seuils obtenus | Deux tests ajoutés, trois complétés | Moyenne | Fort | P1 | npm test |
| Lisibilité du code | En partie | En partie | Lignes courtes, fichiers séparés | Pratique informatique | Code très dense, difficile à reprendre par un autre | Mise en forme à prévoir, sans urgence | Moyenne | Moyen | P2 | – |

### Évolutivité

| Fonctionnalité | Avant | Après | Bonne pratique | Source | Écart et risque | Action | Complexité | Impact | Priorité | Validation |
|---|---|---|---|---|---|---|---|---|---|---|
| Ajout de champs sans migration | Bon | Bon | Données souples | Pratique informatique | Aucun | Rien à changer | – | Moyen | – | Chantier ajouté, anciens mouvements lisibles |
| Plusieurs dépôts | Absent | Absent | Multi-emplacements | Vandeput | Un seul dépôt aujourd’hui | Seulement si besoin | Forte | Faible | P3 | – |

## Ce qui n’a pas été ajouté, et pourquoi

| Demandé dans la mission | Décision |
|---|---|
| Lots, péremption, FEFO | Peu utile pour vannes, tubes et raccords. À revoir si vous suivez des produits datés. |
| Numéros de série | Utile seulement pour les chaudières et appareils sous garantie. À décider avec vous. |
| Codes-barres et QR codes | Vous avez dit : pas de scan. |
| Réservations | Déjà présentes pour l’administrateur. |
| Kanban, juste-à-temps, multi-échelons | Pensés pour une usine ou plusieurs dépôts. |
| Classement XYZ, Croston, Holt-Winters | Demandent un historique. Le choix devra être testé sur vos données. |
| Coût de rupture, économies estimées, taux d’occupation | Aucune donnée pour les calculer. Un chiffre serait inventé. |
| Valeur du stock, stock dormant, surstock | Calculs présents ; la valeur reste à zéro tant que les prix ne sont pas saisis. |
