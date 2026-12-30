# Avant et après

État de départ, pour revenir en arrière : commit `ab4459b`.

| Domaine | Poids | Avant | Après |
|---|---|---|---|
| Gestion des stocks | 20 | 56 | 94 |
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
| **Note globale** | **100** | **57.4** | **80.7** |

Les notes viennent de la matrice de `AUDIT_INVENTORY_MANAGEMENT.md` : auto-évaluation, sans essai réel.

| | Avant | Après |
|---|---|---|
| Cycles sans rupture pour 95 % visés, 90 jours de recul | 81 à 92 % | 93 à 95 % |
| Cible la plus haute pour un article rare suivi 7 jours | 104 pièces | Aucun seuil |
| Annuler une sortie après un comptage | Stock faussé | Stock inchangé |
| Failles connues dans la page | 2 | 0 |
| Poids du lecteur Excel | environ 860 Ko | environ 3 Ko |
| Sauvegarde rechargée dans un test | Non | Oui |

## Second regard, en se faisant l’avocat du diable

- **Oubli ?** Les retours saisis par l’équipe avec « Entrée » comptent comme des achats. La demande reste alors trop haute. Question posée dans le plan.
- **Formules valides ?** Sur données fictives, oui. Sur les vôtres, pas encore prouvé.
- **Livres bien appliqués ?** Impossible à affirmer sans les avoir lus.
- **Régressions ?** Une a été trouvée pendant les tests : le nouveau contrôle refusait une vraie sauvegarde. Corrigée, puis couverte par un test.
- **Trop complexe ?** Pour l’équipe, non : un champ de plus. L’administrateur a 11 écrans, dont certains serviront peu.
- **Fiable au quotidien ?** Le stock, oui d’après les tests. Il manque l’essai réel et une première sauvegarde rechargée.
