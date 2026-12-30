# Plan d’amélioration

## Fait

| Priorité | Problème et cause | Solution | Bénéfice | Fichiers | Test |
|---|---|---|---|---|---|
| P0 | Annulation après comptage : le comptage était enregistré comme un écart | Il fixe maintenant la quantité | Le stock compté reste juste | `calc.js`, `serveur.js` | `calculs.js`, `serveur.js` |
| P0 | Ordre incertain dans un envoi groupé : même heure | Heures distinctes | Calcul toujours identique | `serveur.js` | `serveur.js` |
| P0 | Seuils trop bas : dépassement oublié | Dépassement moyen ajouté | 95 % presque tenus | `calc.js` | `simulation.js` |
| P0 | Seuil calculé sur une seule sortie | Recul minimum | Pas de grosse commande inutile | `calc.js` | `calculs.js` |
| P0 | Failles du lecteur Excel | Lecteur intégré | Risque supprimé | `excel.js` | `navigateur.js` |
| P0 | Sauvegarde jamais essayée | Contrôle et test complet | Reprise possible | `serveur.js` | `restauration.js` |
| P1 | Chantier inconnu | Champ dans le panier | On sait où part le matériel | `app.js`, `serveur.js` | `navigateur.js` |
| P1 | Retours comptés comme consommation | Demande nette | Commandes plus justes | `calc.js` | `calculs.js` |
| P1 | Sans prix, tout en classe C | Jours de sortie | Les articles qui bougent sont mieux suivis | `calc.js` | `calculs.js` |
| P1 | Retour saisi comme une livraison | Bouton « Retour chantier » | Demande juste, chantier connu | `app.js`, `serveur.js` | `navigateur.js` |
| P1 | Oubli de sauvegarde | Rappel à 30 jours | Copie à jour | `app.js`, `serveur.js` | `navigateur.js` |
| P2 | Pourcentage sans période | Trois chiffres datés | Lecture claire | `app.js` | `navigateur.js` |

**Risques acceptés.** Les seuils montent un peu, donc le stock aussi. Les fichiers `.xls` anciens ne se lisent plus : il faut les enregistrer en `.xlsx`. Les seuils apparaissent plus tard pour les articles qui sortent peu.

## Décidé avec vous

1. Le chantier reste facultatif.
2. Bouton « Retour chantier » pour toute l’équipe : fait.
3. L’application reste en français.

La suite est dans `ROADMAP.md`.
