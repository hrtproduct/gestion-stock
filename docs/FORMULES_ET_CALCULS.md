# Formules

Tout est dans `public/calc.js`. **Unité de temps : le jour.** Consommation mensuelle ÷ 30 ; consommation annuelle = jour × 365.

| Symbole | Sens | Unité |
|---|---|---|
| d | demande moyenne par jour | pièces par jour |
| σ | écart-type de la demande par jour | pièces par jour |
| L | délai du fournisseur, plus l’intervalle entre deux commandes s’il y en a un | jours |
| σL | écart habituel du délai | jours |
| z | coefficient du taux de service (90 % : 1,282 ; 95 % : 1,645 ; 98 % : 2,054) | sans unité |

## Stock

- **Stock** = somme des mouvements depuis le dernier comptage, à partir de la quantité comptée.
- **Position** = stock + commandé − réservé.
- **Coût moyen pondéré** = (stock × ancien coût + quantité entrée × prix) ÷ (stock + quantité entrée). Exemple testé : 50 à 10 € puis 50 à 20 € donne 15 €. Une entrée sans prix ne change pas le coût.

## Demande

- **d** = sorties des 90 derniers jours ÷ jours suivis. Casse et retours au fournisseur exclus. Un retour de chantier se retire des dernières sorties, sans passer sous zéro.
- **σ** = écart-type de l’échantillon, jours sans sortie compris.
- **Recul minimum** : 3 jours de sortie en 28 jours, ou 5 si l’article est suivi depuis 7 à 27 jours. Sinon : votre estimation (σ supposé à la moitié de d), ou aucun seuil.
- **Hypothèse** : le passé récent ressemble au futur proche. Faux avant l’hiver pour le chauffage.
- **Limite** : pendant une rupture, la demande réelle est inconnue, donc sous-estimée.

## Commande

| Formule | Expression | Source |
|---|---|---|
| Stock de sécurité | z × √(L × σ² + d² × σL²), arrondi au-dessus | Méthode classique, demande supposée normale |
| Dépassement moyen | (σ² + d²) ÷ (2 × d) | Théorie du renouvellement : E[x²] ÷ 2E[x] |
| Point de commande | d × L + stock de sécurité + dépassement moyen | Règle « point de commande, niveau cible » |
| Quantité économique (Wilson) | √(2 × demande annuelle × coût d’une commande ÷ (coût moyen × taux de possession)) | Méthode classique |
| Niveau cible | point de commande + quantité économique | idem |
| À commander | niveau cible − position, arrondi au conditionnement | idem |

**Exemple testé** : d = 10, σ = 5, L = 4, σL = 1, 95 %, 10 € l’unité. Sécurité 24, dépassement 6,25, point de commande 71, quantité économique 234, cible 305. Avec 50 en stock : commander 255.

**Sans prix**, la quantité économique ne se calcule pas : l’application prend 30 jours de consommation. **Coûts par défaut** (15 € par commande, 20 % par an) : à ajuster dans Réglages.

## Taux de service : deux notions

- **Par cycle** : part des livraisons arrivées avant toute rupture. C’est ce que règle z.
- **Demande satisfaite** : part des pièces demandées servies tout de suite. Toujours plus élevée dans nos simulations.

## Contrôle par simulation

`node tests/simulation.js` : objectif 95 % par cycle, délai 7 jours plus ou moins 1, 60 tirages par ligne, données fictives. « 28 j » est le recul disponible pour calculer.

**Avant correction, avec 90 jours de recul** : 81 à 92 % des cycles sans rupture. Avec 7 jours, un article rare recevait une cible allant jusqu’à 104 pièces.

**Après** :

```
reguliere       7 j sans seuil  0/60 | cycles sans rupture 88.4 % | demande satisfaite 99.5 % | cible 241 (max 315)
reguliere      28 j sans seuil  0/60 | cycles sans rupture 93.9 % | demande satisfaite 99.8 % | cible 238 (max 287)
reguliere      90 j sans seuil  0/60 | cycles sans rupture 95.0 % | demande satisfaite 99.9 % | cible 241 (max 262)
forte           7 j sans seuil  0/60 | cycles sans rupture 91.4 % | demande satisfaite 99.7 % | cible 806 (max 1030)
forte          28 j sans seuil  0/60 | cycles sans rupture 92.9 % | demande satisfaite 99.8 % | cible 793 (max 882)
forte          90 j sans seuil  0/60 | cycles sans rupture 93.2 % | demande satisfaite 99.9 % | cible 790 (max 846)
intermittente   7 j sans seuil 60/60 | cycles sans rupture    –   | demande satisfaite    –   | cible – (max –)
intermittente  28 j sans seuil  9/60 | cycles sans rupture 93.9 % | demande satisfaite 98.6 % | cible 34 (max 63)
intermittente  90 j sans seuil  0/60 | cycles sans rupture 94.8 % | demande satisfaite 98.9 % | cible 33 (max 48)
rare            7 j sans seuil 60/60 | cycles sans rupture    –   | demande satisfaite    –   | cible – (max –)
rare           28 j sans seuil 58/60 | cycles sans rupture 98.9 % | demande satisfaite 99.9 % | cible 40 (max 41)
rare           90 j sans seuil 21/60 | cycles sans rupture 95.4 % | demande satisfaite 98.2 % | cible 22 (max 35)
```

Les articles à forte demande restent un peu sous l’objectif : 93 %. L’écart-type est estimé sur peu de jours, et la quantité varie.

## Classement et indicateurs

- **ABC** : 80 % puis 95 % du cumul. Base : valeur consommée par an ; valeur en stock si moins de la moitié des articles ont une demande connue ; jours de sortie si moins de la moitié ont un prix. La base utilisée est écrite sur la fiche.
- **Couverture** = stock ÷ d, en jours.
- **Dormant** : aucune sortie depuis 90 jours. **Surstock** : plus de 1,5 fois le niveau cible. Ces deux seuils sont des choix, pas des lois.
- **Comptages justes** : comptages sans aucun écart ÷ comptages des 90 derniers jours.
- **Rotation** : non affichée. Il faut des prix et un an de mouvements.
