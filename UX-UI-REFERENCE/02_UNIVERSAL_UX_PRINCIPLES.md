# Principes UX

### UX-01 · Un écran, une tâche principale

- **Catégorie** : UX · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Chaque écran sert un objectif écrit en une phrase.
- **Justification** : Réduit la recherche et l’hésitation.
- **Source** : Krug ; Cooper ; Garrett
- **Exemple** : « Sortir un article » · **Contre-exemple** : Accueil avec dix blocs égaux
- **Critère de validation** : L’objectif tient en une phrase et une seule action est principale.
- **Exceptions** : Écran de supervision.

### UX-02 · Supprimer avant de simplifier

- **Catégorie** : UX · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Retirer toute étape, tout champ et tout texte qui ne changent rien au résultat.
- **Justification** : Le travail parasite coûte à chaque usage.
- **Source** : Cooper (excise) ; Hall
- **Exemple** : Pas de motif demandé si personne ne le lit · **Contre-exemple** : Champ « facultatif » jamais utilisé
- **Critère de validation** : Chaque champ a un usage nommé ; sinon il part.
- **Exceptions** : Obligation légale.

### UX-03 · Parcours fréquent le plus court

- **Catégorie** : UX · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Le parcours le plus fréquent demande le moins d’actions.
- **Justification** : Le coût se multiplie par la fréquence.
- **Source** : Cooper ; Fitts
- **Exemple** : Chercher, prendre, valider · **Contre-exemple** : Sortie en huit appuis
- **Critère de validation** : Nombre d’appuis compté ; cible fixée avant le dessin.
- **Exceptions** : Action dangereuse.

### UX-04 · Reconnaître plutôt que se rappeler

- **Catégorie** : UX · **Priorité** : P1 · **Nature** : Pratique démontrée
- **Description** : Montrer les choix, derniers éléments et valeurs connues.
- **Justification** : La reconnaissance demande moins de mémoire que le rappel.
- **Source** : NN/g, heuristique 6 ; Johnson
- **Exemple** : Articles habituels affichés · **Contre-exemple** : Code à connaître par cœur
- **Critère de validation** : Aucune étape n’exige une information vue seulement ailleurs.
- **Exceptions** : Secret, mot de passe.

### UX-05 · Dévoiler progressivement

- **Catégorie** : UX · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : L’essentiel d’abord ; le détail à la demande, derrière un libellé clair.
- **Justification** : Diminue la charge sans perdre la fonction.
- **Source** : NN/g ; Tidwell
- **Exemple** : « Voir le calcul » · **Contre-exemple** : Icône muette qui cache une fonction vitale
- **Critère de validation** : Le contenu replié n’est nécessaire à aucune tâche fréquente.
- **Exceptions** : Contenu critique : jamais caché.

### UX-06 · Répondre à chaque action

- **Catégorie** : UX · **Priorité** : P0 · **Nature** : Pratique démontrée
- **Description** : Toute action produit un changement visible.
- **Justification** : Sans réponse, on recommence.
- **Source** : NN/g, délais 0,1 s, 1 s et 10 s ; Norman
- **Exemple** : Le compteur change à l’appui · **Contre-exemple** : Bouton sans effet pendant 3 s
- **Critère de validation** : Réponse visible en moins de 100 ms ; attente signalée dès 1 s.
- **Exceptions** : Aucune.

### UX-07 · Garder l’utilisateur maître

- **Catégorie** : UX · **Priorité** : P0 · **Nature** : Pratique démontrée
- **Description** : Retour, annulation et sortie sont toujours possibles.
- **Justification** : Permet d’explorer sans peur.
- **Source** : NN/g, heuristique 3 ; WCAG 3.3.4
- **Exemple** : « Annuler la sortie » · **Contre-exemple** : Assistant sans retour
- **Critère de validation** : Chaque écran a une sortie ; chaque saisie importante est réversible, vérifiée ou confirmée.
- **Exceptions** : Action irréversible par nature : confirmer.

### UX-08 · Annuler plutôt que confirmer

- **Catégorie** : UX · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Exécuter puis permettre d’annuler ; confirmer seulement l’irréversible.
- **Justification** : Une confirmation répétée devient un réflexe.
- **Source** : Cooper ; WCAG 3.3.4
- **Exemple** : Confirmation persistante avec « Annuler » · **Contre-exemple** : « Êtes-vous sûr ? » à chaque sortie
- **Critère de validation** : Aucune confirmation sur une action réversible à faible effet.
- **Exceptions** : Effet sur autrui : confirmation en deux temps.

### UX-09 · Tester avec les vrais utilisateurs

- **Catégorie** : UX · **Priorité** : P0 · **Nature** : Pratique démontrée
- **Description** : Observer de vraies personnes sur de vraies tâches avant et après la mise en service.
- **Justification** : Aucun référentiel ne remplace l’observation.
- **Source** : Krug ; Hall ; NN/g
- **Exemple** : 5 personnes, 3 tâches · **Contre-exemple** : Valider entre concepteurs
- **Critère de validation** : Au moins 5 personnes par profil ; réussite sans aide mesurée.
- **Exceptions** : Prototype jetable.

### UX-10 · Personnaliser sans déplacer

- **Catégorie** : UX · **Priorité** : P2 · **Nature** : Recommandation professionnelle
- **Description** : Ajouter des raccourcis personnels sans changer la place du reste.
- **Justification** : La position apprise est une aide.
- **Source** : Jakob ; Slack (choix des onglets)
- **Exemple** : Bloc « Vos articles habituels » · **Contre-exemple** : Menu réordonné tout seul
- **Critère de validation** : Aucun élément permanent ne bouge sans action de la personne.
- **Exceptions** : Aucune.

### UX-11 · Premier usage sans formation

- **Catégorie** : UX · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : L’écran vide explique quoi faire ; pas de visite guidée obligatoire.
- **Justification** : Les visites guidées sont vite oubliées.
- **Source** : Carbon, états vides ; NN/g
- **Exemple** : Écran vide avec une action · **Contre-exemple** : Sept bulles à fermer
- **Critère de validation** : Tâche principale réussie au premier essai sans aide.
- **Exceptions** : Métier dangereux.

### NAV-01 · Trois à cinq destinations

- **Catégorie** : Navigation · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : La navigation principale tient en 3 à 5 entrées avec texte.
- **Justification** : Reste lisible et atteignable au pouce.
- **Source** : Material (barre de navigation)
- **Exemple** : Stock, Panier, Historique, Compte · **Contre-exemple** : Huit icônes sans texte
- **Critère de validation** : 3 à 5 entrées sur téléphone, toutes avec un libellé.
- **Exceptions** : Barre latérale sur grand écran.

### NAV-02 · Se situer sans réfléchir

- **Catégorie** : Navigation · **Priorité** : P0 · **Nature** : Norme
- **Description** : Titre, entrée active et titre de l’onglet disent où l’on est.
- **Justification** : On arrive souvent au milieu.
- **Source** : Krug ; WCAG 2.4.2
- **Exemple** : aria-current et h1 · **Contre-exemple** : Page sans titre
- **Critère de validation** : h1 unique, aria-current, title propre à la page.
- **Exceptions** : Aucune.

### NAV-03 · Le retour marche

- **Catégorie** : Navigation · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Le bouton retour ramène à l’écran précédent, au même endroit, avec les mêmes filtres.
- **Justification** : Habitude la plus ancrée du web et du téléphone.
- **Source** : Jakob ; Web Interface Guidelines
- **Exemple** : Retour à la ligne quittée · **Contre-exemple** : Retour qui ferme l’application
- **Critère de validation** : Chaque écran a une adresse ; défilement et filtres restaurés.
- **Exceptions** : Après déconnexion.

### NAV-04 · Recherche tolérante

- **Catégorie** : Navigation · **Priorité** : P1 · **Nature** : Pratique démontrée
- **Description** : Accepter accents absents, ordre libre, numéros partiels et fautes légères.
- **Justification** : Les fautes de frappe arrêtent surtout les plus âgés.
- **Source** : NN/g, étude seniors
- **Exemple** : « vane » trouve « Vanne » · **Contre-exemple** : « Aucun résultat » sec
- **Critère de validation** : Une faute d’une lettre donne encore des résultats proches.
- **Exceptions** : Recherche de preuve exacte.

### NAV-05 · Filtres visibles et réversibles

- **Catégorie** : Navigation · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Montrer les filtres actifs, le nombre de résultats et comment tout effacer.
- **Justification** : Un filtre oublié ressemble à une donnée perdue.
- **Source** : Tidwell ; Baymard
- **Exemple** : « Rupture 12 » enfoncé · **Contre-exemple** : Filtre actif caché dans un menu
- **Critère de validation** : État visible, compte affiché, effacement en un geste.
- **Exceptions** : Aucune.

### NAV-06 · Fil d’Ariane si profond

- **Catégorie** : Navigation · **Priorité** : P2 · **Nature** : Recommandation professionnelle
- **Description** : L’utiliser dès trois niveaux ; sinon un lien de retour nommé.
- **Justification** : Inutile sur une structure plate.
- **Source** : Rosenfeld ; NN/g
- **Exemple** : « ‹ Stock » · **Contre-exemple** : Fil d’un seul élément
- **Critère de validation** : Présent si profondeur ≥ 3.
- **Exceptions** : Application plate.

### ERR-01 · Empêcher avant de signaler

- **Catégorie** : Erreurs · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Limiter, préremplir et accepter plusieurs formats.
- **Justification** : Une erreur évitée ne se corrige pas.
- **Source** : NN/g, heuristique 5 ; GOV.UK, validation
- **Exemple** : « 12,5 » et « 12.5 » acceptés · **Contre-exemple** : Refus d’une espace
- **Critère de validation** : Espaces et séparateurs ignorés quand le sens est clair.
- **Exceptions** : Aucune.

### ERR-02 · Erreur près du champ, en texte

- **Catégorie** : Erreurs · **Priorité** : P0 · **Nature** : Norme
- **Description** : Dire quoi corriger, à côté du champ, et y placer le focus.
- **Justification** : Le message doit être vu et relié.
- **Source** : WCAG 3.3.1 et 3.3.3 ; GOV.UK
- **Exemple** : « Il n’y en a que 4 en stock. » · **Contre-exemple** : « Saisie invalide » en haut
- **Critère de validation** : Texte lié par aria-describedby, aria-invalid, focus déplacé.
- **Exceptions** : Connexion : ne pas dire quel champ est faux.

### ERR-03 · Ne jamais perdre la saisie

- **Catégorie** : Erreurs · **Priorité** : P0 · **Nature** : Norme
- **Description** : Après une erreur, une coupure ou une session expirée, tout est encore là.
- **Justification** : Ressaisir fait abandonner.
- **Source** : GOV.UK ; WCAG 3.3.7
- **Exemple** : Panier gardé sur l’appareil · **Contre-exemple** : Formulaire vidé
- **Critère de validation** : Rechargement et coupure testés : 0 donnée perdue.
- **Exceptions** : Mot de passe.

### ERR-04 · Valider au bon moment

- **Catégorie** : Erreurs · **Priorité** : P1 · **Nature** : Pratique démontrée
- **Description** : Contrôler à l’envoi, ou en sortie de champ ; jamais pendant la première frappe.
- **Justification** : Une alerte trop tôt interrompt.
- **Source** : Baymard, validation en ligne ; GOV.UK
- **Exemple** : Erreur à l’envoi, retirée dès correction · **Contre-exemple** : Rouge à la première lettre
- **Critère de validation** : Aucune erreur avant la fin de la saisie.
- **Exceptions** : Compteur de caractères.

### ERR-05 · Rejouer sans doublon

- **Catégorie** : Erreurs · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Un double appui ou un nouvel essai n’enregistre qu’une fois.
- **Justification** : Le réseau coupe après l’envoi, avant la réponse.
- **Source** : Web Interface Guidelines (idempotence)
- **Exemple** : Identifiant créé avant l’envoi · **Contre-exemple** : Deux sorties pour un appui
- **Critère de validation** : Double envoi testé : un seul enregistrement.
- **Exceptions** : Lecture seule.

### CONF-01 · Dire l’état réel

- **Catégorie** : Confiance · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Afficher ce qui est enregistré, en attente ou échoué ; jamais « réussi » avant la réponse.
- **Justification** : La confiance se perd à la première donnée fausse.
- **Source** : NN/g, heuristique 1
- **Exemple** : « Pas enregistré, votre panier est gardé » · **Contre-exemple** : Succès affiché hors ligne
- **Critère de validation** : Chaque message correspond à un état vérifié.
- **Exceptions** : Mise à jour optimiste annulable.

### CONF-02 · Tracer qui a fait quoi

- **Catégorie** : Confiance · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Dans un outil partagé, montrer auteur, date et action aux personnes concernées.
- **Justification** : Évite les conflits et facilite la correction.
- **Source** : Déduction du référentiel
- **Exemple** : « Bo, 14:32, −4 » · **Contre-exemple** : Total qui change sans explication
- **Critère de validation** : Toute modification partagée a auteur et heure.
- **Exceptions** : Données sensibles : accès limité.

### ETH-01 · Refuser aussi facile qu’accepter

- **Catégorie** : Éthique · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Même taille, même visibilité, même nombre d’étapes.
- **Justification** : Un choix orienté n’est pas un choix.
- **Source** : Brignull
- **Exemple** : Deux boutons égaux · **Contre-exemple** : Refus en gris minuscule
- **Critère de validation** : Nombre d’étapes identique.
- **Exceptions** : Aucune.

### ETH-02 · Collecter le minimum

- **Catégorie** : Éthique · **Priorité** : P0 · **Nature** : Norme
- **Description** : Chaque donnée personnelle a un but écrit, un accès limité et une durée.
- **Justification** : Moins de données, moins de risque.
- **Source** : RGPD, minimisation (non relu ici)
- **Exemple** : Nom et identifiant suffisent · **Contre-exemple** : Téléphone demandé « au cas où »
- **Critère de validation** : Registre : but, accès, durée par donnée.
- **Exceptions** : Obligation légale.

### ETH-03 · Notifier seulement l’utile

- **Catégorie** : Éthique · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Une notification demande une action ou évite un problème ; elle se groupe et se coupe.
- **Justification** : Trop de messages apprend à les ignorer.
- **Source** : Carbon, notifications
- **Exemple** : Un message groupé · **Contre-exemple** : Rappel de « série » culpabilisant
- **Critère de validation** : Fréquence maximale écrite ; désactivation en deux gestes.
- **Exceptions** : Sécurité.

### ETH-04 · Aucun motif trompeur

- **Catégorie** : Éthique · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Pas de fausse urgence, de case précochée, de coût caché ni de culpabilisation.
- **Justification** : Gain court, confiance perdue.
- **Source** : Brignull
- **Exemple** : Conséquence dite avant l’action · **Contre-exemple** : « Plus que 2 ! » inventé
- **Critère de validation** : Revue spécifique : 0 motif trompeur.
- **Exceptions** : Aucune.

### STA-01 · Dessiner tous les états

- **Catégorie** : États · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Initial, vide, chargement, succès, erreur, hors ligne, sans résultat, session expirée, sans droit.
- **Justification** : La vraie vie est hors du cas idéal.
- **Source** : Carbon ; Web Interface Guidelines
- **Exemple** : Tableau d’états par écran · **Contre-exemple** : Écran blanc
- **Critère de validation** : Chaque écran a sa liste d’états, testée.
- **Exceptions** : Aucune.

### STA-02 · Vide ≠ sans résultat ≠ erreur

- **Catégorie** : États · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Trois messages différents, chacun avec une suite.
- **Justification** : La cause change l’action.
- **Source** : Carbon, états vides
- **Exemple** : « Aucun article pour “x” » + Effacer · **Contre-exemple** : « Aucune donnée » partout
- **Critère de validation** : Chaque message dit la cause et une action.
- **Exceptions** : Aucune.

### STA-03 · Attente proportionnée

- **Catégorie** : États · **Priorité** : P1 · **Nature** : Pratique démontrée
- **Description** : Rien sous 0,3 s ; squelette ou indicateur ensuite ; progression au-delà de 10 s.
- **Justification** : Un indicateur bref clignote, un long inquiète.
- **Source** : NN/g ; Web Interface Guidelines
- **Exemple** : Squelette après 300 ms · **Contre-exemple** : Roue pour 100 ms
- **Critère de validation** : Délais mesurés en réseau lent.
- **Exceptions** : Aucune.

### STA-04 · Hors ligne expliqué

- **Catégorie** : États · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Dire ce qui marche encore, ce qui est gardé et ce qui attend.
- **Justification** : Sous-sol, ascenseur, campagne.
- **Source** : Déduction ; NN/g, heuristique 1
- **Exemple** : « Pas de réseau. Votre panier est gardé. » · **Contre-exemple** : Échec muet
- **Critère de validation** : Coupure simulée sur chaque parcours.
- **Exceptions** : Service sans usage mobile.

### STA-05 · Désactivé = expliqué

- **Catégorie** : États · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Préférer un bouton actif qui explique ; sinon écrire la raison à côté.
- **Justification** : Un bouton gris ne dit rien et reçoit peu le focus.
- **Source** : Web Interface Guidelines ; Silver
- **Exemple** : « Rien en stock » · **Contre-exemple** : Bouton gris sans raison
- **Critère de validation** : 0 bouton désactivé sans texte voisin.
- **Exceptions** : Pendant l’envoi.

### FORM-01 · Libellé visible au-dessus

- **Catégorie** : Formulaires · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Toujours un libellé ; l’exemple va dans une aide.
- **Justification** : Le placeholder disparaît à la frappe.
- **Source** : GOV.UK, champ texte ; Silver
- **Exemple** : « Quantité » au-dessus · **Contre-exemple** : Placeholder seul
- **Critère de validation** : 100 % des champs avec label visible.
- **Exceptions** : Recherche : nom accessible au minimum.

### FORM-02 · Une colonne

- **Catégorie** : Formulaires · **Priorité** : P1 · **Nature** : Pratique démontrée
- **Description** : Un champ par ligne, dans l’ordre naturel.
- **Justification** : Les colonnes font sauter des champs.
- **Source** : Baymard, formulaires à plusieurs colonnes
- **Exemple** : Nom, puis adresse · **Contre-exemple** : Zigzag
- **Critère de validation** : Une colonne sous 840 px.
- **Exceptions** : Champs courts liés : jour, mois, année.

### FORM-03 · Marquer le facultatif et l’obligatoire

- **Catégorie** : Formulaires · **Priorité** : P1 · **Nature** : Pratique démontrée
- **Description** : Le dire en mots pour les deux si le formulaire mélange.
- **Justification** : 32 % des participants ont manqué un champ obligatoire quand seul le facultatif était marqué.
- **Source** : Baymard (étude, extrait)
- **Exemple** : « Facultatif » · **Contre-exemple** : Astérisque sans légende
- **Critère de validation** : Aucun champ ambigu.
- **Exceptions** : Un seul champ.

### FORM-04 · Quantité : boutons et champ

- **Catégorie** : Formulaires · **Priorité** : P1 · **Nature** : Pratique démontrée
- **Description** : Moins, champ libre et plus, assez grands.
- **Justification** : Boutons faciles, champ utile pour les grands nombres.
- **Source** : Baymard, quantité de panier
- **Exemple** : − 12 + · **Contre-exemple** : Liste de 1 à 100
- **Critère de validation** : Trois contrôles ≥ 48 px, frappe directe possible.
- **Exceptions** : Valeur continue : curseur + champ.

### FORM-05 · Radios avant liste déroulante

- **Catégorie** : Formulaires · **Priorité** : P2 · **Nature** : Pratique démontrée
- **Description** : Jusqu’à 5 ou 6 options, les montrer.
- **Justification** : Des personnes échouent avec les listes déroulantes.
- **Source** : GOV.UK, select
- **Exemple** : Trois boutons radio · **Contre-exemple** : Liste pour Oui/Non
- **Critère de validation** : Liste déroulante seulement au-delà de 6 options.
- **Exceptions** : Liste connue et longue.

## Contradictions et arbitrages

| Opposition | Quand appliquer l’un | Quand appliquer l’autre |
|---|---|---|
| Simplifier / tout montrer | Usage rare, débutant, téléphone : montrer l’essentiel | Expert, comparaison, grand écran : densité assumée |
| Annuler / confirmer | Action réversible : exécuter puis « Annuler » | Irréversible ou effet sur autrui : confirmer en nommant la conséquence |
| Convention / nouveauté | Par défaut : convention | Gain prouvé par test |
| Une question par écran / tout sur une page | Personne occasionnelle, tâche sensible | Saisie répétée par un habitué |
| Bouton actif / bouton désactivé | Par défaut : actif, il explique ce qui manque | Pendant l’envoi, ou raison écrite à côté |
| Mise à jour immédiate / attendre le serveur | Effet sans gravité et retour arrière possible | Stock, argent, droit : attendre la réponse |
| Recherche / navigation | On sait nommer ce qu’on cherche | On découvre ou on hésite sur le nom |
| Placeholder utile / interdit (Vercel, GOV.UK) | Exemple de format en complément | Jamais pour un libellé ni une consigne : GOV.UK l’emporte ici |
| Contraste APCA / WCAG 2 | APCA pour affiner un choix | WCAG 2 pour déclarer une conformité |
