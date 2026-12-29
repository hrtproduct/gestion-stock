# UX writing

### TXT-01 · Bouton = verbe + objet

- **Catégorie** : Rédaction · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Le bouton dit exactement ce qui arrive.
- **Justification** : On lit souvent seulement les boutons.
- **Source** : GOV.UK, boutons ; Podmajersky
- **Exemple** : « Valider la sortie » · **Contre-exemple** : « OK »
- **Critère de validation** : Compréhensible sans le reste de l’écran.
- **Exceptions** : « Fermer », « Retour ».

### TXT-02 · Mots des utilisateurs

- **Catégorie** : Rédaction · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Employer le vocabulaire observé, un seul mot par chose.
- **Justification** : Un synonyme crée un doute.
- **Source** : NN/g, heuristique 2 ; Rosenfeld
- **Exemple** : « Sortie » partout · **Contre-exemple** : Sortie, retrait, prélèvement
- **Critère de validation** : Lexique tenu ; 0 synonyme dans l’interface.
- **Exceptions** : Obligation juridique.

### TXT-03 · Erreur utile et sans reproche

- **Catégorie** : Rédaction · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Ce qui se passe, puis quoi faire. Ni code, ni blague, ni « vous avez mal ».
- **Justification** : Les personnes âgées s’accusent facilement.
- **Source** : NN/g, messages d’erreur ; GOV.UK
- **Exemple** : « Il n’y en a que 4. Baissez la quantité. » · **Contre-exemple** : « Erreur 409 »
- **Critère de validation** : Deux phrases au plus, une action.
- **Exceptions** : Code affiché en petit pour l’assistance.

### TXT-04 · Court, l’important d’abord

- **Catégorie** : Rédaction · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Une idée par phrase, 20 mots au plus.
- **Justification** : On parcourt.
- **Source** : Krug ; GOV.UK
- **Exemple** : « Panier gardé. » · **Contre-exemple** : Paragraphe d’introduction
- **Critère de validation** : Phrases ≤ 20 mots dans l’interface.
- **Exceptions** : Texte légal.

### TXT-05 · Formats locaux et traduction

- **Catégorie** : Rédaction · **Priorité** : P2 · **Nature** : Recommandation professionnelle
- **Description** : Dates, nombres et unités au format local ; prévoir 30 à 40 % de texte en plus.
- **Justification** : Évite contresens et débordement.
- **Source** : Web Interface Guidelines ; marge : usage courant
- **Exemple** : Intl.NumberFormat · **Contre-exemple** : Texte dans une image
- **Critère de validation** : Test avec textes allongés.
- **Exceptions** : Outil monolingue : marge conseillée.

## Modèles

| Situation | Modèle | Exemple |
|---|---|---|
| Titre | Nom de la tâche ou de l’objet | Mon panier |
| Bouton | Verbe + objet | Valider la sortie |
| Champ | Nom court, sans deux-points | Quantité |
| Aide | Une phrase, avant la saisie | Nom, numéro ou adresse |
| Erreur | Cause. Solution | Il n’y en a que 4. Baissez la quantité. |
| Confirmation | Conséquence + deux verbes | Couper l’accès de Bo ? Couper l’accès / Garder l’accès |
| Succès | Fait + suite | C’est enregistré. Nouvelle sortie |
| Vide | Ce qui viendra ici + action | Votre panier est vide. Chercher un article |
| Sans résultat | Rappel de la recherche + action | Aucun article pour « vane ». Effacer la recherche |
| Hors ligne | Ce qui marche + ce qui est gardé | Pas de réseau. Votre panier est gardé. |
| Session expirée | Fait + reprise | Reconnectez-vous. Votre panier est gardé. |
| Maintenance | Durée + reprise | De retour vers 14 h. Rien n’est perdu. |
| Notification | Fait + action | 3 articles bientôt en rupture. Voir la liste |

## Ton

Direct, calme, vouvoiement en français professionnel. Majuscule au premier mot seulement. Pas de point d’exclamation dans un outil. Pas d’excuse en série. Une erreur ne contient ni humour ni reproche.

## Lexique

Tenir une table « mot retenu / mots interdits / sens ». Un nouveau mot y entre avant d’entrer dans l’interface.

## Traduction

Phrases entières comme unités, pas de morceaux collés ; pluriels par la bibliothèque du langage ; aucune image de texte ; tester une langue longue et une langue de droite à gauche si elle est prévue.
