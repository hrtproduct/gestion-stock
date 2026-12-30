# Gestion de stock

Équipe souvent de plus de 50 ans, français non maternel. Priorité : stock, entrées, sorties, adresses. Une tâche par écran, mots courts. La gestion reste chez l’administrateur.

## Règles métier
- Le journal ne s’efface jamais : on annule, et l’annulation reste visible.
- Le comptage fixe le stock. Toute lecture du stock passe par `Calc.applique`.
- Le serveur décide de l’auteur, de l’heure et du stock. Il contrôle chaque droit.
- Aucun seuil sans assez de recul. Aucun chiffre inventé : dire quand les données manquent.
- Changer une formule : relancer `node tests/simulation.js` et mettre à jour `docs/FORMULES_ET_CALCULS.md`.

## Interface
- Avant tout changement visible, lire `UX-UI-REFERENCE/15_MASTER_UX_UI_RULES.md`.
- Jaune réservé à l’adresse, bleu à la sortie, vert à l’entrée.
- Textes en français ; jamais de succès annoncé avant la réponse du serveur.

## Avant d’envoyer
- `npm test` et `node tests/navigateur.js` doivent réussir.
- Dépôt public : aucune donnée de l’entreprise.
- Une fois en ligne, `main` se met en service tout seul : attendre l’accord du propriétaire.
