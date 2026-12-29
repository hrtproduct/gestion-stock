# Grille d’audit sur 100

**Poids.** Ce qui empêche de réussir la tâche pèse plus que ce qui la rend plus agréable. Ergonomie et accessibilité valent 24 ; l’aspect visuel seul vaut 4, car lisibilité et cohérence sont notées à part. Ces poids sont un choix de ce référentiel : les adapter avant l’audit, jamais après.

| Critère | Poids | Ce qu’on regarde |
|---|---|---|
| Ergonomie | 12 | Tâche principale réussie, étapes comptées |
| Accessibilité | 12 | WCAG 2.2 AA |
| Navigation | 8 | Situation, retour, recherche |
| Gestion des erreurs | 8 | Prévention, message, reprise |
| Responsive | 8 | 320 à 1920, pouce, paysage |
| Lisibilité | 7 | Taille, contraste, longueur |
| Facilité d’apprentissage | 7 | Premier essai sans aide |
| Formulaires | 6 | Libellés, clavier, validation |
| Performance | 6 | Core Web Vitals, budget |
| Interactions | 5 | Retour, états, annulation |
| Confiance | 5 | État réel, trace, éthique |
| Cohérence | 5 | Mots, places, règles |
| Cohérence des composants | 4 | Un composant par rôle |
| Qualité visuelle | 4 | Hiérarchie, alignement, finition |
| Fluidité | 3 | Enchaînement, absence de saut |

**Notation d’un critère** : 0 absent ou bloquant · 25 % défauts majeurs · 50 % utilisable avec gêne · 75 % bon, défauts mineurs · 100 % vérifié, sans défaut connu. Un critère non testé vaut au plus 50 % et porte la mention « non testé ».

**Seuils** : ≥ 90 excellent · 80 à 89 mise en service possible · 65 à 79 corrections d’abord · < 65 reprendre la conception.

## Critères bloquants

Un seul suffit à refuser la mise en service, quelle que soit la note :

1. La tâche principale échoue sur téléphone.
2. Une saisie validée peut se perdre ou s’enregistrer deux fois.
3. Un message annonce un succès faux.
4. Le parcours principal est impossible au clavier ou au lecteur d’écran.
5. Un texte essentiel est sous 4,5:1.
6. Une action irréversible part sans avertissement.
7. Un motif trompeur est présent.
8. Une donnée privée est exposée.

## Modèle de relevé

| Écran | Constat | Règle | Gravité (bloquant, majeur, mineur) | Preuve | Correction |
|---|---|---|---|---|---|
