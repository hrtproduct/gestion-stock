# Ergonomie cognitive et psychologie

Une loi décrit une tendance, dans des conditions données. Elle aide à formuler une hypothèse ; le test décide.

| Principe | Application | Limite | Ne pas utiliser quand |
|---|---|---|---|
| Fitts | Agrandir et rapprocher les actions fréquentes | Mesuré sur le pointage ; au doigt, la précision limite aussi | Action dangereuse : l’éloigner |
| Hick-Hyman | Réduire les choix à décider | Temps de choix entre options connues, équiprobables | Liste triée ou recherche |
| Jakob | Reprendre les conventions | Une convention peut être mauvaise | Aucune convention n’existe |
| Miller | Grouper en paquets | « 7 » n’est pas une limite de menu ; Cowan : environ 4 groupes | Éléments visibles à l’écran |
| Von Restorff | Un seul élément distinct | S’annule si on le répète ; invisible à qui ne voit pas la différence | Plusieurs alertes de même rang |
| Esthétique-utilisabilité | Soigner le premier contact | Masque des défauts pendant les tests | On évalue l’efficacité |
| Gestalt | Proximité, similarité, continuité, fond commun | Des indices contraires se gênent | Aucune, vérifier la cohérence |
| Charge cognitive | Supprimer l’inutile, garder l’utile | Trop simplifier retire de l’information nécessaire | Comparaison experte |
| Dévoilement progressif | Détail à la demande | Ce qui est caché est moins trouvé | Information critique |
| Peak-End | Soigner la fin et réparer le pire moment | Vient de l’étude du souvenir, pas des logiciels | Tâche répétée en série |
| Reconnaissance | Montrer les options et récents | Trop d’options redevient une recherche | Secret |
| Modèle mental | Suivre la logique du métier | Change d’une personne à l’autre | Aucune : observer |
| Affordance et signifiant | Montrer ce qui est actionnable | Dépend de la culture et de l’expérience | Aucune |

## Adapter à un public de 45 ans et plus

NN/g mesure davantage d’erreurs et des cibles plus difficiles chez les personnes âgées, et note qu’elles s’accusent elles-mêmes. Ses chiffres datent de 2002 et 2013. À 50 ans, on n’est pas « senior » au sens de ces études : on en retient des précautions utiles à tous.

1. Texte 18 px, contraste ≥ 7:1 pour le corps quand c’est possible (AAA), réglage de taille respecté.
2. Cibles de 48 px, espacées de 8 px.
3. Recherche qui tolère les fautes.
4. Aucun message utile minuté.
5. Mêmes mots, mêmes places.
6. Ne pas infantiliser : c’est un outil de travail, pas une version simplifiée.

### PSY-01 · Habitudes d’abord (Jakob)

- **Catégorie** : Psychologie · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Adopter les conventions connues sauf gain prouvé.
- **Justification** : On passe l’essentiel de son temps ailleurs.
- **Source** : Yablonski ; NN/g
- **Exemple** : Panier, loupe, retour · **Contre-exemple** : Geste inventé
- **Critère de validation** : Toute exception est testée.
- **Exceptions** : Nouvelle tâche sans convention.

### PSY-02 · Grand et proche (Fitts)

- **Catégorie** : Psychologie · **Priorité** : P0 · **Nature** : Pratique démontrée
- **Description** : Les actions fréquentes sont grandes et près du doigt ou du contenu.
- **Justification** : Temps d’atteinte lié à distance et taille.
- **Source** : Fitts ; MacKenzie 2015 (tactile)
- **Exemple** : Bouton pleine largeur en bas · **Contre-exemple** : Croix de 16 px en haut
- **Critère de validation** : Action fréquente ≥ 48 px.
- **Exceptions** : Action dangereuse : à l’écart.

### PSY-03 · Réduire les choix à décider (Hick)

- **Catégorie** : Psychologie · **Priorité** : P2 · **Nature** : Recommandation professionnelle
- **Description** : Réduire les choix équiprobables ; ne pas cacher une liste connue ou triée.
- **Justification** : La loi porte sur le temps de décision, pas sur la lecture d’une liste.
- **Source** : Hick-Hyman ; limites non revérifiées par étude ici
- **Exemple** : Une option recommandée · **Contre-exemple** : Fusionner 12 liens clairs en 4 vagues
- **Critère de validation** : Une valeur par défaut existe quand un cas domine.
- **Exceptions** : Liste alphabétique, recherche.

### PSY-04 · Découper, sans chiffre magique (Miller)

- **Catégorie** : Psychologie · **Priorité** : P1 · **Nature** : Pratique démontrée
- **Description** : Grouper l’information ; ne pas limiter un menu à 7.
- **Justification** : Miller parle de groupes en mémoire ; Cowan estime environ 4. Un menu visible se reconnaît.
- **Source** : Miller 1956 ; Cowan 2001 (secondaire)
- **Exemple** : « 06 12 34 56 78 » · **Contre-exemple** : Supprimer un lien utile pour rester à 7
- **Critère de validation** : Aucune règle « 7 ± 2 » dans la justification.
- **Exceptions** : Aucune.

### PSY-05 · Un seul élément à part (Von Restorff)

- **Catégorie** : Psychologie · **Priorité** : P2 · **Nature** : Recommandation professionnelle
- **Description** : Distinguer ce qui compte, et cela seulement.
- **Justification** : Si tout ressort, rien ne ressort.
- **Source** : Yablonski
- **Exemple** : Une étiquette « Rupture » · **Contre-exemple** : Six badges colorés
- **Critère de validation** : ≤ 1 accent fort par bloc.
- **Exceptions** : Alerte de sécurité.

### PSY-06 · Se méfier du beau

- **Catégorie** : Psychologie · **Priorité** : P1 · **Nature** : Pratique démontrée
- **Description** : Un écran soigné paraît plus facile ; mesurer l’usage, pas l’avis.
- **Justification** : L’effet esthétique-utilisabilité masque des défauts.
- **Source** : NN/g ; Yablonski
- **Exemple** : Taux de réussite mesuré · **Contre-exemple** : « Ils ont aimé »
- **Critère de validation** : Mesure de réussite et de temps à chaque test.
- **Exceptions** : Aucune.

### PSY-07 · Soigner la fin (Peak-End)

- **Catégorie** : Psychologie · **Priorité** : P2 · **Nature** : Pratique démontrée
- **Description** : La fin d’une tâche est claire, calme et complète.
- **Justification** : Le souvenir pèse les moments forts et la fin.
- **Source** : Yablonski (Kahneman)
- **Exemple** : « C’est enregistré » et le reste en stock · **Contre-exemple** : Retour muet à la liste
- **Critère de validation** : Chaque parcours a un écran ou message de fin.
- **Exceptions** : Action répétée à la chaîne : message court.

### PSY-08 · Ressembler à ce qu’on fait

- **Catégorie** : Psychologie · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Un élément actif a l’air actif ; un texte n’a pas l’air d’un bouton.
- **Justification** : Le signifiant indique l’affordance.
- **Source** : Norman
- **Exemple** : Fond ou contour, souligné pour un lien · **Contre-exemple** : Mot coloré ni lien ni bouton
- **Critère de validation** : Actions identifiées par 5 personnes sur 5 sur capture.
- **Exceptions** : Aucune.
