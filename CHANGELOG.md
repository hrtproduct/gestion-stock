# Changements

## 30 décembre 2026

### Changé
- Exports du stock et de l’historique en vrai fichier Excel : filtres, titres fixes, vraies dates.
- À l’ouverture : son nom et son code de 4 chiffres, une seule fois par téléphone, puis Sortie, Entrée, Inventaire, et Réglages pour l’administrateur.
- Un écran, une tâche : Entrée a son propre panier, Inventaire ne montre plus ni sortie ni entrée.
- Les personnes sans code doivent en recevoir un de l’administrateur (Équipe, Comptes).

### Ajouté
- Export pour l’ERP, aux colonnes de la « Feuille article », sans jamais reprendre une saisie déjà exportée ; dates choisies pour tous les exports de l’historique.
- Chantiers préparés : chantier, endroit où le matériel est rangé, état « en attente chantier », bouton (aussi juste après la validation) et onglet « Départ chantier », ajout, retrait, annulation.
- Historique dès la première page : type de saisie, date, personne, recherche. L’export suit les filtres.
- Registre des changements d’adresse : ancienne et nouvelle adresse, personne, heure. Il commence à cette version.
- Nom ou numéro de chantier sur les sorties : panier, historique, export.
- Bouton « Retour chantier » pour tous : remet en stock et ne compte pas comme une livraison.
- Rappel de sauvegarde tous les 30 jours, et trois chiffres sur l’état du stock.
- Tests de restauration et de simulation, dossier `docs/`, `CLAUDE.md`.

### Corrigé
- Un comptage fait foi : annuler un mouvement plus ancien ne change plus le stock compté.
- Mouvements d’un même envoi toujours dans le bon ordre.
- Mouvement refusé sur un article inconnu, sauvegarde abîmée refusée.
- Point de commande relevé du dépassement moyen.
- Aucun seuil sans assez de sorties ; un retour de chantier ne compte plus comme consommé.
- Classement ABC utilisable sans prix.

### Retiré
- Bibliothèque SheetJS, et avec elle la lecture des anciens fichiers `.xls`.
