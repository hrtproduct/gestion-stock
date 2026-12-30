# Tests

Exécutés le 30 décembre 2026, sur le moteur local de Cloudflare.

| Commande | Contenu | Résultat |
|---|---|---|
| `node tests/calculs.js` | Formules, cas limites, simulation, 5 000 articles et 60 000 mouvements | Réussi, volume en 0,1 s quand il tourne seul |
| `node tests/serveur.js` | Droits, simultanéité, doublons, alertes, redémarrage | Réussi |
| `node tests/restauration.js` | Sauvegarde, fichiers abîmés, rechargement, redémarrage | Réussi |
| `node tests/navigateur.js` | Parcours complets de trois profils | Réussi |
| Contrôles hors dépôt | Import de vos fichiers, 879 articles, accessibilité axe, clavier, 320 à 1280 px, coupure de réseau | Réussi |

## Situations demandées

| Situation | Test |
|---|---|
| Rupture, stock négatif non autorisé, mouvement simultané | `serveur.js` |
| Surstock, demande imprévisible, hausse soudaine, fournisseur plus lent | `calculs.js`, `simulation.js` |
| Retard et réception partielle | `calculs.js` |
| Inventaire incorrect puis corrigé | `calculs.js`, `navigateur.js` |
| Article sans historique, article rare | `calculs.js` |
| Quantité nulle ou fausse, données manquantes, import incorrect | `serveur.js`, `restauration.js`, `navigateur.js` |
| Gros volume | `calculs.js` |
| Produit périmé | **Non testé** : l’application ne gère pas de dates de péremption |

## Non testé

Mise en ligne réelle, vrais e-mails, vrais téléphones, lecteur d’écran, essai par l’équipe, attaque par un spécialiste, plusieurs dizaines de personnes en même temps.
