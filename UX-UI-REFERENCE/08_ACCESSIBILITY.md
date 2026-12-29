# Accessibilité

**Cible : WCAG 2.2, niveaux A et AA.** WCAG 2.2 est aussi la norme ISO/IEC 40500:2025. WCAG 3 est encore un brouillon et ne sert pas à déclarer une conformité. En Europe, l’acte sur l’accessibilité s’applique depuis le 28 juin 2025 à certains produits et services ; la norme EN 301 549 dans sa version 3.2.1 repose sur WCAG 2.1 AA, et sa version 4.1.1, publiée en septembre 2026 selon des sources secondaires, passe à WCAG 2.2. Sa citation au Journal officiel n’a pas pu être confirmée. **À faire vérifier par un juriste.**

### A11Y-01 · Contraste du texte

- **Catégorie** : Accessibilité · **Priorité** : P0 · **Nature** : Norme
- **Description** : 4,5:1 ; 3:1 pour le grand texte.
- **Justification** : Lisibilité à basse vision et au soleil.
- **Source** : WCAG 1.4.3 (AA)
- **Exemple** : Texte doux à 7:1 · **Contre-exemple** : Gris clair sur blanc
- **Critère de validation** : Mesure automatique sur les deux thèmes.
- **Exceptions** : Élément inactif, logo.

### A11Y-02 · Contraste des contrôles

- **Catégorie** : Accessibilité · **Priorité** : P0 · **Nature** : Norme
- **Description** : 3:1 pour contours, icônes utiles et focus.
- **Justification** : Voir où agir.
- **Source** : WCAG 1.4.11 (AA)
- **Exemple** : Bord de champ foncé · **Contre-exemple** : Champ à trait gris pâle
- **Critère de validation** : Bord et focus ≥ 3:1.
- **Exceptions** : Élément inactif.

### A11Y-03 · Tout au clavier

- **Catégorie** : Accessibilité · **Priorité** : P0 · **Nature** : Norme
- **Description** : Toutes les actions au clavier, dans l’ordre logique, sans piège.
- **Justification** : Clavier, commande vocale, contacteur.
- **Source** : WCAG 2.1.1, 2.1.2, 2.4.3
- **Exemple** : button et a natifs · **Contre-exemple** : div cliquable
- **Critère de validation** : Parcours principal fait sans souris.
- **Exceptions** : Dessin à main levée.

### A11Y-04 · Focus visible et dégagé

- **Catégorie** : Accessibilité · **Priorité** : P0 · **Nature** : Norme
- **Description** : Anneau net, jamais caché par une barre collée.
- **Justification** : Savoir où l’on est.
- **Source** : WCAG 2.4.7 et 2.4.11
- **Exemple** : outline 3px · **Contre-exemple** : outline: none
- **Critère de validation** : Focus visible à chaque arrêt, barres comprises.
- **Exceptions** : Aucune.

### A11Y-05 · HTML natif d’abord

- **Catégorie** : Accessibilité · **Priorité** : P0 · **Nature** : Norme
- **Description** : Balises natives avant ARIA ; un h1, des repères, une langue.
- **Justification** : Le natif apporte clavier et annonces.
- **Source** : Pickering ; APG ; WCAG 4.1.2
- **Exemple** : dialog, details, label · **Contre-exemple** : role="button" sur div
- **Critère de validation** : Contrôle automatique sans erreur + lecture d’écran.
- **Exceptions** : Composant sans équivalent.

### A11Y-06 · Annoncer les changements

- **Catégorie** : Accessibilité · **Priorité** : P0 · **Nature** : Norme
- **Description** : Résultats, succès et erreurs passent par une zone annoncée.
- **Justification** : On n’entend pas un changement visuel.
- **Source** : WCAG 4.1.3 (AA)
- **Exemple** : role="status" · **Contre-exemple** : Compte qui change en silence
- **Critère de validation** : Chaque message d’état a un rôle.
- **Exceptions** : Changement avec prise de focus.

### A11Y-07 · Texte agrandi à 200 %

- **Catégorie** : Accessibilité · **Priorité** : P0 · **Nature** : Norme
- **Description** : Rien n’est coupé ; unités relatives.
- **Justification** : Réglage courant après 45 ans.
- **Source** : WCAG 1.4.4 et 1.4.12
- **Exemple** : rem · **Contre-exemple** : Hauteur fixe sur un texte
- **Critère de validation** : 200 % et espacement forcé testés.
- **Exceptions** : Sous-titres.

### A11Y-08 · Pas de geste obligatoire

- **Catégorie** : Accessibilité · **Priorité** : P0 · **Nature** : Norme
- **Description** : Glisser, pincer ou secouer ont un bouton équivalent.
- **Justification** : Motricité, mains occupées.
- **Source** : WCAG 2.5.7 et 2.5.4
- **Exemple** : Boutons monter et descendre · **Contre-exemple** : Glisser pour supprimer, seul
- **Critère de validation** : Chaque geste a un équivalent.
- **Exceptions** : Geste essentiel.

### A11Y-09 · Connexion sans épreuve

- **Catégorie** : Accessibilité · **Priorité** : P0 · **Nature** : Norme
- **Description** : Coller et gestionnaire de mots de passe permis ; pas d’énigme.
- **Justification** : Mémoire et recopie sont des obstacles.
- **Source** : WCAG 3.3.8 (AA)
- **Exemple** : autocomplete="current-password", afficher · **Contre-exemple** : Collage bloqué
- **Critère de validation** : Remplissage automatique testé.
- **Exceptions** : Reconnaissance d’objet admise en AA.

### A11Y-10 · Temps suffisant

- **Catégorie** : Accessibilité · **Priorité** : P0 · **Nature** : Norme
- **Description** : Aucun message utile ne disparaît seul ; délai réglable.
- **Justification** : Lecture lente, lecteur d’écran.
- **Source** : WCAG 2.2.1 ; Primer (toasts)
- **Exemple** : Annulation qui reste · **Contre-exemple** : Bouton « Annuler » visible 5 s
- **Critère de validation** : Aucune action offerte dans un message minuté.
- **Exceptions** : Temps réel, 20 heures et plus.

### A11Y-11 · Images décrites

- **Catégorie** : Accessibilité · **Priorité** : P0 · **Nature** : Norme
- **Description** : Alternative utile, vide si décorative.
- **Justification** : Même information pour tous.
- **Source** : WCAG 1.1.1
- **Exemple** : alt="Plan du dépôt, allée B" · **Contre-exemple** : alt="image1"
- **Critère de validation** : Chaque image classée utile ou décorative.
- **Exceptions** : Aucune.

## Critères utiles et règle liée

| Critère | Niveau | En clair | Règle |
|---|---|---|---|
| 1.1.1 | A | Images et contrôles non textuels décrits | A11Y-11 |
| 1.2.x | A/AA | Sous-titres et transcription des médias | – |
| 1.3.1 | A | Structure dans le code | A11Y-05 |
| 1.3.4 | AA | Orientation libre | MOB-06 |
| 1.3.5 | AA | But des champs personnels déclaré | MOB-04 |
| 1.4.1 | A | Pas la couleur seule | UI-04 |
| 1.4.3 | AA | Contraste du texte | A11Y-01 |
| 1.4.4 | AA | Texte à 200 % | A11Y-07 |
| 1.4.10 | AA | Réagencement à 320 px | MOB-01 |
| 1.4.11 | AA | Contraste des contrôles | A11Y-02 |
| 1.4.12 | AA | Espacement du texte modifiable | A11Y-07 |
| 1.4.13 | AA | Contenu au survol contrôlable | 06 |
| 2.1.1, 2.1.2 | A | Clavier, sans piège | A11Y-03 |
| 2.2.1, 2.2.2 | A | Temps et mouvement réglables | A11Y-10, ANI-03 |
| 2.4.1 | A | Lien d’évitement ou repères | A11Y-05 |
| 2.4.2, 2.4.3, 2.4.4 | A | Titre, ordre du focus, but des liens | NAV-02 |
| 2.4.5, 2.4.6 | AA | Plusieurs accès, titres clairs | NAV-04 |
| 2.4.7 | AA | Focus visible | A11Y-04 |
| 2.4.11 | AA, 2.2 | Focus non masqué | A11Y-04 |
| 2.5.1 à 2.5.4 | A | Gestes simples, annulation, libellé dans le nom | A11Y-08 |
| 2.5.7 | AA, 2.2 | Alternative au glisser | A11Y-08 |
| 2.5.8 | AA, 2.2 | Cible ≥ 24 px ou espacée | MOB-02 |
| 3.1.1 | A | Langue déclarée | A11Y-05 |
| 3.2.1 à 3.2.4 | A/AA | Comportement prévisible et cohérent | UX-10 |
| 3.2.6 | A, 2.2 | Aide à la même place | – |
| 3.3.1 à 3.3.4 | A/AA | Erreurs dites, libellés, suggestions, prévention | ERR-02 |
| 3.3.7 | A, 2.2 | Pas de ressaisie | ERR-03 |
| 3.3.8 | AA, 2.2 | Connexion sans épreuve de mémoire | A11Y-09 |
| 4.1.2 | A | Nom, rôle, valeur | A11Y-05 |
| 4.1.3 | AA | Messages d’état annoncés | A11Y-06 |

Le critère 4.1.1 a été retiré de WCAG 2.2. Cette table résume : le texte de référence reste celui du W3C.

## Méthode de contrôle

1. Outil automatique : il trouve une partie seulement des défauts.
2. Clavier : parcours principal sans souris.
3. Texte à 200 % puis 320 px de large.
4. Niveaux de gris.
5. Lecteur d’écran : VoiceOver ou TalkBack sur téléphone, NVDA sur PC.
6. Personnes concernées.
