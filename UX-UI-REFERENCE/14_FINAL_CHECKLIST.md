# Liste finale

Cocher seulement ce qui a été vérifié. Noter « non testé » plutôt que cocher par confiance.

## P0 · Indispensable : tout doit être coché

- [ ] **UX-01** L’objectif tient en une phrase et une seule action est principale
- [ ] **UX-02** Chaque champ a un usage nommé ; sinon il part
- [ ] **UX-03** Nombre d’appuis compté ; cible fixée avant le dessin
- [ ] **UX-06** Réponse visible en moins de 100 ms ; attente signalée dès 1 s
- [ ] **UX-07** Chaque écran a une sortie ; chaque saisie importante est réversible, vérifiée ou confirmée
- [ ] **UX-09** Au moins 5 personnes par profil ; réussite sans aide mesurée
- [ ] **NAV-02** h1 unique, aria-current, title propre à la page
- [ ] **NAV-03** Chaque écran a une adresse ; défilement et filtres restaurés
- [ ] **ERR-01** Espaces et séparateurs ignorés quand le sens est clair
- [ ] **ERR-02** Texte lié par aria-describedby, aria-invalid, focus déplacé
- [ ] **ERR-03** Rechargement et coupure testés : 0 donnée perdue
- [ ] **ERR-05** Double envoi testé : un seul enregistrement
- [ ] **CONF-01** Chaque message correspond à un état vérifié
- [ ] **ETH-01** Nombre d’étapes identique
- [ ] **ETH-02** Registre : but, accès, durée par donnée
- [ ] **ETH-04** Revue spécifique : 0 motif trompeur
- [ ] **UI-04** Écran en niveaux de gris compréhensible
- [ ] **UI-06** Corps ≥ 16 px, secondaire ≥ 14 px
- [ ] **PSY-02** Action fréquente ≥ 48 px
- [ ] **PSY-08** Actions identifiées par 5 personnes sur 5 sur capture
- [ ] **MOB-01** Aucun défilement horizontal à 320 px
- [ ] **MOB-02** Mesure automatique : 0 cible < 44 px hors texte
- [ ] **MOB-05** Chaque tâche P0 et P1 réussie à 375 px
- [ ] **MOB-06** Deux orientations testées
- [ ] **A11Y-01** Mesure automatique sur les deux thèmes
- [ ] **A11Y-02** Bord et focus ≥ 3:1
- [ ] **A11Y-03** Parcours principal fait sans souris
- [ ] **A11Y-04** Focus visible à chaque arrêt, barres comprises
- [ ] **A11Y-05** Contrôle automatique sans erreur + lecture d’écran
- [ ] **A11Y-06** Chaque message d’état a un rôle
- [ ] **A11Y-07** 200 % et espacement forcé testés
- [ ] **A11Y-08** Chaque geste a un équivalent
- [ ] **A11Y-09** Remplissage automatique testé
- [ ] **A11Y-10** Aucune action offerte dans un message minuté
- [ ] **A11Y-11** Chaque image classée utile ou décorative
- [ ] **ANI-03** Testé avec le réglage actif
- [ ] **STA-01** Chaque écran a sa liste d’états, testée
- [ ] **FORM-01** 100 % des champs avec label visible
- [ ] **TXT-02** Lexique tenu ; 0 synonyme dans l’interface
- [ ] **TXT-03** Deux phrases au plus, une action

## P1 · Fortement recommandé : toute exception est écrite

- [ ] **UX-04** Aucune étape n’exige une information vue seulement ailleurs
- [ ] **UX-05** Le contenu replié n’est nécessaire à aucune tâche fréquente
- [ ] **UX-08** Aucune confirmation sur une action réversible à faible effet
- [ ] **UX-11** Tâche principale réussie au premier essai sans aide
- [ ] **NAV-01** 3 à 5 entrées sur téléphone, toutes avec un libellé
- [ ] **NAV-04** Une faute d’une lettre donne encore des résultats proches
- [ ] **NAV-05** État visible, compte affiché, effacement en un geste
- [ ] **ERR-04** Aucune erreur avant la fin de la saisie
- [ ] **CONF-02** Toute modification partagée a auteur et heure
- [ ] **ETH-03** Fréquence maximale écrite ; désactivation en deux gestes
- [ ] **UI-01** Test de flou : l’action principale reste repérable
- [ ] **UI-02** ≤ 1 bouton principal par zone d’action
- [ ] **UI-03** Aucune couleur codée hors des tokens
- [ ] **UI-05** ≤ 2 familles, ≤ 3 graisses
- [ ] **UI-09** Chaque icône de navigation a un libellé visible
- [ ] **LAY-01** 100 % des espacements dans l’échelle
- [ ] **LAY-02** Espace interne < espace externe
- [ ] **LAY-05** CLS ≤ 0,1
- [ ] **PSY-01** Toute exception est testée
- [ ] **PSY-04** Aucune règle « 7 ± 2 » dans la justification
- [ ] **PSY-06** Mesure de réussite et de temps à chaque test
- [ ] **MOB-03** Action principale dans la moitié basse ou collée en bas
- [ ] **MOB-04** Chaque champ vérifié sur téléphone
- [ ] **MOB-07** Testé à 320, 375, 600, 840, 1280, 1920
- [ ] **MOB-08** L’information est lisible sans survol
- [ ] **STA-02** Chaque message dit la cause et une action
- [ ] **STA-03** Délais mesurés en réseau lent
- [ ] **STA-04** Coupure simulée sur chaque parcours
- [ ] **STA-05** 0 bouton désactivé sans texte voisin
- [ ] **FORM-02** Une colonne sous 840 px
- [ ] **FORM-03** Aucun champ ambigu
- [ ] **FORM-04** Trois contrôles ≥ 48 px, frappe directe possible
- [ ] **TXT-01** Compréhensible sans le reste de l’écran
- [ ] **TXT-04** Phrases ≤ 20 mots dans l’interface
- [ ] **PERF-01** Trois seuils tenus au 75e centile
- [ ] **PERF-02** Poids vérifié à chaque livraison
- [ ] **PERF-04** Frappe dans la recherche < 100 ms sur téléphone

## P2 · Qualité

- [ ] **UX-10** Aucun élément permanent ne bouge sans action de la personne
- [ ] **NAV-06** Présent si profondeur ≥ 3
- [ ] **UI-07** Mesuré à 1440 px
- [ ] **UI-08** Contrastes calculés pour les deux thèmes
- [ ] **LAY-03** ≤ 2 bords d’alignement par bloc
- [ ] **PSY-03** Une valeur par défaut existe quand un cas domine
- [ ] **PSY-05** ≤ 1 accent fort par bloc
- [ ] **PSY-07** Chaque parcours a un écran ou message de fin
- [ ] **ANI-01** Chaque animation a une raison écrite
- [ ] **ANI-02** Durées dans les tokens
- [ ] **FORM-05** Liste déroulante seulement au-delà de 6 options
- [ ] **TXT-05** Test avec textes allongés
- [ ] **PERF-03** ≤ 2 fichiers de police au premier affichage

## P3 · Esthétique, selon le contexte

- [ ] **UI-10** Retirer l’élément ne fait rien perdre : le retirer
- [ ] **LAY-04** Pas de cadre dans un cadre

## Mise en service

- [ ] Sauvegarde faite et restauration essayée
- [ ] Retour à la version précédente possible
- [ ] Un vrai téléphone Android et un iPhone essayés
- [ ] Une personne de chaque profil a réussi la tâche principale
- [ ] Contact d’aide indiqué
