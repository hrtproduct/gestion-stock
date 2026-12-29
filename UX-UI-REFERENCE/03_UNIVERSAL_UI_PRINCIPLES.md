# Principes UI

### UI-01 · Hiérarchie en trois niveaux

- **Catégorie** : Visuel · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Principal, secondaire, discret : par taille, graisse, puis couleur.
- **Justification** : Le regard doit savoir où aller.
- **Source** : Wathan ; Lupton
- **Exemple** : Quantité en gras, unité normale · **Contre-exemple** : Tout en gras
- **Critère de validation** : Test de flou : l’action principale reste repérable.
- **Exceptions** : Tableau dense.

### UI-02 · Une action principale par écran

- **Catégorie** : Visuel · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Un seul bouton plein ; les autres en contour ou en texte.
- **Justification** : Von Restorff ne marche que si l’élément est seul.
- **Source** : Dannaway ; GOV.UK, boutons
- **Exemple** : « Valider la sortie » seul plein · **Contre-exemple** : Trois boutons pleins
- **Critère de validation** : ≤ 1 bouton principal par zone d’action.
- **Exceptions** : Listes : l’action répétée de chaque ligne.

### UI-03 · Couleurs par fonction

- **Catégorie** : Visuel · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Nommer et utiliser les couleurs par rôle ; la même couleur a toujours le même sens.
- **Justification** : Une couleur apprise devient un signal.
- **Source** : Kholmatova ; Stripe (couleurs accessibles)
- **Exemple** : danger, succès, primaire · **Contre-exemple** : Rouge décoratif
- **Critère de validation** : Aucune couleur codée hors des tokens.
- **Exceptions** : Illustration.

### UI-04 · Jamais la couleur seule

- **Catégorie** : Visuel · **Priorité** : P0 · **Nature** : Norme
- **Description** : Doubler par un mot, une icône ou une forme.
- **Justification** : Daltonisme, soleil, impression.
- **Source** : WCAG 1.4.1
- **Exemple** : « Rupture » écrit · **Contre-exemple** : Point rouge
- **Critère de validation** : Écran en niveaux de gris compréhensible.
- **Exceptions** : Aucune.

### UI-05 · Police lisible, deux au plus

- **Catégorie** : Visuel · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Choisir une police dont 0/O et 1/l/I se distinguent ; hauteur d’x généreuse.
- **Justification** : Les codes et numéros se confondent.
- **Source** : Lupton ; déduction
- **Exemple** : Police conçue pour la lisibilité · **Contre-exemple** : Police fine de titre partout
- **Critère de validation** : ≤ 2 familles, ≤ 3 graisses.
- **Exceptions** : Identité de marque.

### UI-06 · Corps de texte assez grand

- **Catégorie** : Visuel · **Priorité** : P0 · **Nature** : Recommandation professionnelle
- **Description** : 16 px minimum ; 18 px si le public a plus de 45 ans ou lit debout.
- **Justification** : La presbytie est la règle après 45 ans.
- **Source** : NN/g (12 points pour un public âgé, soit 16 px) ; déduction pour 18
- **Exemple** : Texte 18 px · **Contre-exemple** : 12 px gris
- **Critère de validation** : Corps ≥ 16 px, secondaire ≥ 14 px.
- **Exceptions** : Mention légale courte ≥ 14 px.

### UI-07 · Longueur et interligne

- **Catégorie** : Visuel · **Priorité** : P2 · **Nature** : Recommandation professionnelle
- **Description** : 45 à 75 caractères par ligne ; interligne d’environ 1,5 pour le texte, 1,1 à 1,3 pour les titres.
- **Justification** : Évite de perdre la ligne.
- **Source** : Convention typographique ; valeur chiffrée non démontrée ici
- **Exemple** : max-width: 68ch · **Contre-exemple** : Ligne de 1 400 px
- **Critère de validation** : Mesuré à 1440 px.
- **Exceptions** : Tableaux.

### UI-08 · Clair et sombre équivalents

- **Catégorie** : Visuel · **Priorité** : P2 · **Nature** : Recommandation professionnelle
- **Description** : Les deux thèmes suivent le système et passent les mêmes contrastes.
- **Justification** : Le confort dépend du lieu et de la personne.
- **Source** : WCAG 1.4.3 ; recommandations de plateforme
- **Exemple** : Tokens doublés · **Contre-exemple** : Inversion automatique
- **Critère de validation** : Contrastes calculés pour les deux thèmes.
- **Exceptions** : Support imprimé.

### UI-09 · Icônes avec texte

- **Catégorie** : Visuel · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Une icône accompagne un mot ; seule, elle est réservée aux usages universels.
- **Justification** : Peu d’icônes sont comprises sans texte.
- **Source** : NN/g ; Slack et Revolut (critiques)
- **Exemple** : Icône et « Panier » · **Contre-exemple** : Trois points sans nom
- **Critère de validation** : Chaque icône de navigation a un libellé visible.
- **Exceptions** : Loupe, fermer : nom accessible obligatoire.

### UI-10 · Pas de décor sans fonction

- **Catégorie** : Visuel · **Priorité** : P3 · **Nature** : Préférence esthétique
- **Description** : Supprimer dégradé, ombre et illustration qui n’expliquent rien.
- **Justification** : Le bruit concurrence l’information.
- **Source** : Linear (réduction du bruit) ; Knaflic
- **Exemple** : Séparation par l’espace · **Contre-exemple** : Cartes dans des cartes
- **Critère de validation** : Retirer l’élément ne fait rien perdre : le retirer.
- **Exceptions** : Marque, moment de fin.

### LAY-01 · Échelle d’espacement

- **Catégorie** : Mise en page · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Utiliser une échelle : 4, 8, 12, 16, 24, 32, 48, 64.
- **Justification** : Rythme constant, décisions rapides.
- **Source** : Carbon, espacement ; Wathan
- **Exemple** : gap: 16px · **Contre-exemple** : 13 px ici, 17 px là
- **Critère de validation** : 100 % des espacements dans l’échelle.
- **Exceptions** : Alignement optique ±1 px.

### LAY-02 · Proximité = relation

- **Catégorie** : Mise en page · **Priorité** : P1 · **Nature** : Pratique démontrée
- **Description** : Ce qui va ensemble est plus proche que ce qui est séparé.
- **Justification** : Regroupement perceptif.
- **Source** : Gestalt ; Johnson
- **Exemple** : Libellé à 4 px du champ, 16 px entre champs · **Contre-exemple** : Espaces égaux partout
- **Critère de validation** : Espace interne < espace externe.
- **Exceptions** : Aucune.

### LAY-03 · Alignement à gauche

- **Catégorie** : Mise en page · **Priorité** : P2 · **Nature** : Recommandation professionnelle
- **Description** : Texte et champs alignés au début de ligne ; nombres alignés à droite dans un tableau.
- **Justification** : Un bord net se parcourt vite.
- **Source** : Dannaway ; GOV.UK
- **Exemple** : Une colonne de champs · **Contre-exemple** : Paragraphe centré
- **Critère de validation** : ≤ 2 bords d’alignement par bloc.
- **Exceptions** : Écran très court.

### LAY-04 · Peu de contours

- **Catégorie** : Mise en page · **Priorité** : P3 · **Nature** : Préférence esthétique
- **Description** : Séparer par l’espace, puis par le fond, enfin par un trait.
- **Justification** : Trop de traits fait un grillage.
- **Source** : Wathan ; Linear
- **Exemple** : Lignes de liste à trait fin · **Contre-exemple** : Cadre autour de chaque valeur
- **Critère de validation** : Pas de cadre dans un cadre.
- **Exceptions** : Tableau dense.

### LAY-05 · Rien ne bouge au chargement

- **Catégorie** : Mise en page · **Priorité** : P1 · **Nature** : Pratique démontrée
- **Description** : Réserver la place des contenus à venir.
- **Justification** : Un décalage fait toucher la mauvaise cible.
- **Source** : Core Web Vitals, CLS
- **Exemple** : Squelette de même taille · **Contre-exemple** : Bannière qui pousse la page
- **Critère de validation** : CLS ≤ 0,1.
- **Exceptions** : Action de la personne.

### ANI-01 · Animer pour expliquer

- **Catégorie** : Animation · **Priorité** : P2 · **Nature** : Recommandation professionnelle
- **Description** : Montrer d’où vient et où va un élément ; sinon ne pas animer.
- **Justification** : Le mouvement capte l’attention.
- **Source** : NN/g ; Saffer
- **Exemple** : Panneau qui monte · **Contre-exemple** : Logo qui tourne
- **Critère de validation** : Chaque animation a une raison écrite.
- **Exceptions** : Moment de marque rare.

### ANI-02 · Court et interruptible

- **Catégorie** : Animation · **Priorité** : P2 · **Nature** : Recommandation professionnelle
- **Description** : 70 à 150 ms pour un détail, 150 à 300 pour un panneau, 500 au plus.
- **Justification** : Au-delà, on attend.
- **Source** : Carbon (70 à 700 ms) ; NN/g (100 à 500 ms)
- **Exemple** : Bouton 100 ms · **Contre-exemple** : Page de 800 ms
- **Critère de validation** : Durées dans les tokens.
- **Exceptions** : Fond qui s’assombrit.

### ANI-03 · Respecter mouvement réduit

- **Catégorie** : Animation · **Priorité** : P0 · **Nature** : Norme
- **Description** : Supprimer les déplacements si la personne l’a demandé.
- **Justification** : Vertiges et nausées.
- **Source** : WCAG 2.3.3 (AAA), 2.2.2 (A)
- **Exemple** : prefers-reduced-motion · **Contre-exemple** : Parallaxe imposée
- **Critère de validation** : Testé avec le réglage actif.
- **Exceptions** : Aucune.

## Illustrations et données

- Illustration : seulement si elle explique, ou dans un état vide. Décorative : `alt` vide.
- Comparer : barres. Évoluer : ligne. Une valeur : un nombre et sa phrase. Répartition : barres triées plutôt que camembert au-delà de 3 parts.
- Titre d’un graphique : ce qu’il montre, pas seulement son sujet. Toujours une version en texte ou en tableau.
