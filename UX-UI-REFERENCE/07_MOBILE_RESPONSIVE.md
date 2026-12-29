# Mobile et responsive

### MOB-01 · Commencer par 320 à 390 px

- **Catégorie** : Mobile · **Priorité** : P0 · **Nature** : Norme
- **Description** : Dessiner le téléphone d’abord, puis enrichir.
- **Justification** : La contrainte force à choisir.
- **Source** : Wroblewski ; WCAG 1.4.10
- **Exemple** : Une colonne · **Contre-exemple** : Bureau réduit
- **Critère de validation** : Aucun défilement horizontal à 320 px.
- **Exceptions** : Tableau de données dans sa propre zone.

### MOB-02 · Cibles tactiles de 48 px

- **Catégorie** : Mobile · **Priorité** : P0 · **Nature** : Norme
- **Description** : 48 × 48 px visés, 44 au minimum choisi, jamais sous 24.
- **Justification** : Le doigt est moins précis que la souris.
- **Source** : WCAG 2.5.8 (24, AA) ; 2.5.5 (44, AAA) ; Material 48 dp ; Apple 44 pt
- **Exemple** : Bouton de 48 px, 8 px d’écart · **Contre-exemple** : Icône de 20 px
- **Critère de validation** : Mesure automatique : 0 cible < 44 px hors texte.
- **Exceptions** : Lien dans une phrase.

### MOB-03 · Actions près du pouce

- **Catégorie** : Mobile · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Action principale et navigation en bas ; rien de vital seulement en haut.
- **Justification** : Le haut est difficile à atteindre d’une main.
- **Source** : Material ; forum Revolut (critique)
- **Exemple** : Barre basse · **Contre-exemple** : Valider en haut à droite
- **Critère de validation** : Action principale dans la moitié basse ou collée en bas.
- **Exceptions** : Tablette posée, clavier ouvert.

### MOB-04 · Bon clavier

- **Catégorie** : Mobile · **Priorité** : P1 · **Nature** : Norme
- **Description** : inputmode, type et autocomplete adaptés ; texte ≥ 16 px.
- **Justification** : Évite le mauvais clavier et le zoom d’iOS.
- **Source** : Web Interface Guidelines ; WCAG 1.3.5
- **Exemple** : inputmode="decimal" · **Contre-exemple** : Clavier de lettres pour une quantité
- **Critère de validation** : Chaque champ vérifié sur téléphone.
- **Exceptions** : Aucune.

### MOB-05 · Toutes les fonctions utiles

- **Catégorie** : Mobile · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : Le téléphone garde les fonctions ; il change leur présentation.
- **Justification** : Beaucoup n’ont que le téléphone.
- **Source** : Wroblewski ; WCAG 1.4.10
- **Exemple** : Tableau devenu liste · **Contre-exemple** : « Utilisez un ordinateur »
- **Critère de validation** : Chaque tâche P0 et P1 réussie à 375 px.
- **Exceptions** : Édition lourde, avec explication.

### MOB-06 · Orientation et zones sûres

- **Catégorie** : Mobile · **Priorité** : P0 · **Nature** : Norme
- **Description** : Fonctionner en portrait et paysage ; respecter encoches et barre système.
- **Justification** : Appareil fixé, étui, encoche.
- **Source** : WCAG 1.3.4
- **Exemple** : env(safe-area-inset-*) · **Contre-exemple** : Portrait imposé
- **Critère de validation** : Deux orientations testées.
- **Exceptions** : Orientation essentielle.

### MOB-07 · Points de rupture par le contenu

- **Catégorie** : Mobile · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Repères 600, 840 et 1200 px ; changer quand le contenu casse.
- **Justification** : Les appareils changent, le contenu reste.
- **Source** : Android, classes de fenêtre
- **Exemple** : Liste + fiche dès 840 · **Contre-exemple** : Un style par modèle
- **Critère de validation** : Testé à 320, 375, 600, 840, 1280, 1920.
- **Exceptions** : Aucune.

### MOB-08 · Graphiques lisibles au doigt

- **Catégorie** : Mobile · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Peu de séries, libellés directs, valeur en texte.
- **Justification** : Pas de survol sur écran tactile.
- **Source** : Knaflic
- **Exemple** : Phrase + mini-barre · **Contre-exemple** : Info-bulle au survol seulement
- **Critère de validation** : L’information est lisible sans survol.
- **Exceptions** : Aucune.

## Transformer selon la largeur

| Élément | Téléphone | Tablette | Grand écran |
|---|---|---|---|
| Liste et fiche | deux pages | deux pages ou panneau | côte à côte |
| Tableau | liste de lignes ou défilement interne | colonnes essentielles | toutes les colonnes |
| Formulaire | une colonne, bouton en bas | une colonne centrée | une colonne ≤ 640 px |
| Navigation | barre basse 3 à 5 | barre basse ou rail | barre latérale |
| Dialogue | feuille en bas ou plein écran | centré | centré ≤ 680 px |
| Graphique | une série, valeurs | deux séries | complet |

## Vérifier sur un vrai téléphone

Clavier ouvert, une main, plein soleil, texte système agrandi, réseau coupé, paysage, application installée. Un émulateur ne montre ni le reflet, ni le pouce, ni la lenteur.
