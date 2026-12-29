# Audit de l’interface

Grille : `UX-UI-REFERENCE/13_UX_UI_AUDIT.md`. **Auto-évaluation**, faite par qui a construit l’interface. L’ancienne version est notée d’après son code et ses captures.

| Critère | Poids | Avant | Après | Constat |
|---|---|---|---|---|
| Ergonomie | 12 | 6 | 9 | Panier devenu une page, articles habituels proposés. Pas encore essayé par l’équipe. |
| Accessibilité | 12 | 6 | 9 | Contrôle automatique axe sur 20 écrans, clair et sombre ; parcours complet au clavier. Pas d’essai au lecteur d’écran. |
| Navigation | 8 | 4 | 8 | Une adresse par écran, retour du téléphone, liste retrouvée à la même place. |
| Gestion des erreurs | 8 | 4 | 8 | Message sous le champ fautif, coupure de réseau et session finie testées, panier gardé. |
| Responsive | 8 | 6 | 6 | Aucun débordement de 320 à 1280, même en très grand texte. Pas d’essai sur de vrais téléphones. |
| Lisibilité | 7 | 3,5 | 7 | Texte courant de 18 px, trois tailles au choix, contrastes calculés. |
| Facilité d’apprentissage | 7 | 3,5 | 3,5 | Non testé avec des personnes. |
| Formulaires | 6 | 3 | 4,5 | Un seul mot de passe avec affichage, avertissement avant de perdre une saisie. Formulaire article encore long. |
| Performance | 6 | 3 | 3 | Recherche en 50 ms sur 879 articles, processeur ralenti 4 fois. Non mesuré en ligne. |
| Interactions | 5 | 2,5 | 3,75 | Annulation en deux temps, bouton « Remettre ». |
| Confiance | 5 | 3,75 | 3,75 | Confirmation affichée seulement après la réponse du serveur. |
| Cohérence | 5 | 2,5 | 3,75 | Mêmes mots partout : Sortie, Entrée, Panier, Historique. |
| Cohérence des composants | 4 | 3 | 4 | Couleurs et espacements communs ; jaune réservé à l’adresse. |
| Qualité visuelle | 4 | 2 | 3 |  |
| Fluidité | 3 | 0,75 | 2,25 | Focus et position conservés d’un écran à l’autre. |
| **Total** | **100** | **53,5** | **78,5** | |

Le seuil de mise en service est 80. Les points manquants viennent surtout de ce qui n’a pas pu être vérifié ici.

## Reste à vérifier

1. Trois à cinq personnes de l’équipe trouvent un article et valident une sortie, sans aide.
2. Même parcours sur un iPhone et un Android réels, dans le dépôt, avec le réseau du dépôt.
3. Une lecture avec VoiceOver ou TalkBack.
4. Les temps de chargement une fois l’application en ligne.

## Critères bloquants

Aucun relevé pendant les tests automatiques.

La double sécurité contre les pertes et les doublons est testée : coupure pendant la validation, nouvel essai, un seul enregistrement.
