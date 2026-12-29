# Règles maîtresses UX/UI

Synthèse autonome, utilisable par une personne ou par un assistant de code, quels que soient le secteur et la technologie.

## Mode d’emploi

1. Écrire : pour qui, quelle tâche principale, sur quel appareil, quelle mesure de réussite.
2. Appliquer toutes les règles P0, puis P1. Une exception s’écrit avec sa raison.
3. Dessiner le téléphone d’abord, avec les vrais textes et tous les états.
4. Construire en HTML natif, avec les tokens.
5. Vérifier en exécutant ; ne jamais déclarer testé ce qui ne l’est pas.
6. Noter avec la grille, corriger les bloquants, recommencer.

**En cas de conflit** : sécurité et données, puis accessibilité, puis réussite de la tâche, puis cohérence, puis vitesse, puis esthétique.

**Nature** : N norme · D démontré · R recommandation · E préférence. **Priorité** : P0 indispensable · P1 fortement recommandé · P2 qualité · P3 esthétique.

## Règles P0

| ID | Règle | Critère de validation | Nature |
|---|---|---|---|
| UX-01 | **Un écran, une tâche principale.** Chaque écran sert un objectif écrit en une phrase. | L’objectif tient en une phrase et une seule action est principale | R |
| UX-02 | **Supprimer avant de simplifier.** Retirer toute étape, tout champ et tout texte qui ne changent rien au résultat. | Chaque champ a un usage nommé ; sinon il part | R |
| UX-03 | **Parcours fréquent le plus court.** Le parcours le plus fréquent demande le moins d’actions. | Nombre d’appuis compté ; cible fixée avant le dessin | R |
| UX-06 | **Répondre à chaque action.** Toute action produit un changement visible. | Réponse visible en moins de 100 ms ; attente signalée dès 1 s | D |
| UX-07 | **Garder l’utilisateur maître.** Retour, annulation et sortie sont toujours possibles. | Chaque écran a une sortie ; chaque saisie importante est réversible, vérifiée ou confirmée | D |
| UX-09 | **Tester avec les vrais utilisateurs.** Observer de vraies personnes sur de vraies tâches avant et après la mise en service. | Au moins 5 personnes par profil ; réussite sans aide mesurée | D |
| NAV-02 | **Se situer sans réfléchir.** Titre, entrée active et titre de l’onglet disent où l’on est. | h1 unique, aria-current, title propre à la page | N |
| NAV-03 | **Le retour marche.** Le bouton retour ramène à l’écran précédent, au même endroit, avec les mêmes filtres. | Chaque écran a une adresse ; défilement et filtres restaurés | R |
| ERR-01 | **Empêcher avant de signaler.** Limiter, préremplir et accepter plusieurs formats. | Espaces et séparateurs ignorés quand le sens est clair | R |
| ERR-02 | **Erreur près du champ, en texte.** Dire quoi corriger, à côté du champ, et y placer le focus. | Texte lié par aria-describedby, aria-invalid, focus déplacé | N |
| ERR-03 | **Ne jamais perdre la saisie.** Après une erreur, une coupure ou une session expirée, tout est encore là. | Rechargement et coupure testés : 0 donnée perdue | N |
| ERR-05 | **Rejouer sans doublon.** Un double appui ou un nouvel essai n’enregistre qu’une fois. | Double envoi testé : un seul enregistrement | R |
| CONF-01 | **Dire l’état réel.** Afficher ce qui est enregistré, en attente ou échoué ; jamais « réussi » avant la réponse. | Chaque message correspond à un état vérifié | R |
| ETH-01 | **Refuser aussi facile qu’accepter.** Même taille, même visibilité, même nombre d’étapes. | Nombre d’étapes identique | R |
| ETH-02 | **Collecter le minimum.** Chaque donnée personnelle a un but écrit, un accès limité et une durée. | Registre : but, accès, durée par donnée | N |
| ETH-04 | **Aucun motif trompeur.** Pas de fausse urgence, de case précochée, de coût caché ni de culpabilisation. | Revue spécifique : 0 motif trompeur | R |
| UI-04 | **Jamais la couleur seule.** Doubler par un mot, une icône ou une forme. | Écran en niveaux de gris compréhensible | N |
| UI-06 | **Corps de texte assez grand.** 16 px minimum ; 18 px si le public a plus de 45 ans ou lit debout. | Corps ≥ 16 px, secondaire ≥ 14 px | R |
| PSY-02 | **Grand et proche (Fitts).** Les actions fréquentes sont grandes et près du doigt ou du contenu. | Action fréquente ≥ 48 px | D |
| PSY-08 | **Ressembler à ce qu’on fait.** Un élément actif a l’air actif ; un texte n’a pas l’air d’un bouton. | Actions identifiées par 5 personnes sur 5 sur capture | R |
| MOB-01 | **Commencer par 320 à 390 px.** Dessiner le téléphone d’abord, puis enrichir. | Aucun défilement horizontal à 320 px | N |
| MOB-02 | **Cibles tactiles de 48 px.** 48 × 48 px visés, 44 au minimum choisi, jamais sous 24. | Mesure automatique : 0 cible < 44 px hors texte | N |
| MOB-05 | **Toutes les fonctions utiles.** Le téléphone garde les fonctions ; il change leur présentation. | Chaque tâche P0 et P1 réussie à 375 px | R |
| MOB-06 | **Orientation et zones sûres.** Fonctionner en portrait et paysage ; respecter encoches et barre système. | Deux orientations testées | N |
| A11Y-01 | **Contraste du texte.** 4,5:1 ; 3:1 pour le grand texte. | Mesure automatique sur les deux thèmes | N |
| A11Y-02 | **Contraste des contrôles.** 3:1 pour contours, icônes utiles et focus. | Bord et focus ≥ 3:1 | N |
| A11Y-03 | **Tout au clavier.** Toutes les actions au clavier, dans l’ordre logique, sans piège. | Parcours principal fait sans souris | N |
| A11Y-04 | **Focus visible et dégagé.** Anneau net, jamais caché par une barre collée. | Focus visible à chaque arrêt, barres comprises | N |
| A11Y-05 | **HTML natif d’abord.** Balises natives avant ARIA ; un h1, des repères, une langue. | Contrôle automatique sans erreur + lecture d’écran | N |
| A11Y-06 | **Annoncer les changements.** Résultats, succès et erreurs passent par une zone annoncée. | Chaque message d’état a un rôle | N |
| A11Y-07 | **Texte agrandi à 200 %.** Rien n’est coupé ; unités relatives. | 200 % et espacement forcé testés | N |
| A11Y-08 | **Pas de geste obligatoire.** Glisser, pincer ou secouer ont un bouton équivalent. | Chaque geste a un équivalent | N |
| A11Y-09 | **Connexion sans épreuve.** Coller et gestionnaire de mots de passe permis ; pas d’énigme. | Remplissage automatique testé | N |
| A11Y-10 | **Temps suffisant.** Aucun message utile ne disparaît seul ; délai réglable. | Aucune action offerte dans un message minuté | N |
| A11Y-11 | **Images décrites.** Alternative utile, vide si décorative. | Chaque image classée utile ou décorative | N |
| ANI-03 | **Respecter mouvement réduit.** Supprimer les déplacements si la personne l’a demandé. | Testé avec le réglage actif | N |
| STA-01 | **Dessiner tous les états.** Initial, vide, chargement, succès, erreur, hors ligne, sans résultat, session expirée, sans droit. | Chaque écran a sa liste d’états, testée | R |
| FORM-01 | **Libellé visible au-dessus.** Toujours un libellé ; l’exemple va dans une aide. | 100 % des champs avec label visible | R |
| TXT-02 | **Mots des utilisateurs.** Employer le vocabulaire observé, un seul mot par chose. | Lexique tenu ; 0 synonyme dans l’interface | R |
| TXT-03 | **Erreur utile et sans reproche.** Ce qui se passe, puis quoi faire. Ni code, ni blague, ni « vous avez mal ». | Deux phrases au plus, une action | R |

## Règles P1

| ID | Règle | Critère de validation | Nature |
|---|---|---|---|
| UX-04 | **Reconnaître plutôt que se rappeler.** Montrer les choix, derniers éléments et valeurs connues. | Aucune étape n’exige une information vue seulement ailleurs | D |
| UX-05 | **Dévoiler progressivement.** L’essentiel d’abord ; le détail à la demande, derrière un libellé clair. | Le contenu replié n’est nécessaire à aucune tâche fréquente | R |
| UX-08 | **Annuler plutôt que confirmer.** Exécuter puis permettre d’annuler ; confirmer seulement l’irréversible. | Aucune confirmation sur une action réversible à faible effet | R |
| UX-11 | **Premier usage sans formation.** L’écran vide explique quoi faire ; pas de visite guidée obligatoire. | Tâche principale réussie au premier essai sans aide | R |
| NAV-01 | **Trois à cinq destinations.** La navigation principale tient en 3 à 5 entrées avec texte. | 3 à 5 entrées sur téléphone, toutes avec un libellé | R |
| NAV-04 | **Recherche tolérante.** Accepter accents absents, ordre libre, numéros partiels et fautes légères. | Une faute d’une lettre donne encore des résultats proches | D |
| NAV-05 | **Filtres visibles et réversibles.** Montrer les filtres actifs, le nombre de résultats et comment tout effacer. | État visible, compte affiché, effacement en un geste | R |
| ERR-04 | **Valider au bon moment.** Contrôler à l’envoi, ou en sortie de champ ; jamais pendant la première frappe. | Aucune erreur avant la fin de la saisie | D |
| CONF-02 | **Tracer qui a fait quoi.** Dans un outil partagé, montrer auteur, date et action aux personnes concernées. | Toute modification partagée a auteur et heure | R |
| ETH-03 | **Notifier seulement l’utile.** Une notification demande une action ou évite un problème ; elle se groupe et se coupe. | Fréquence maximale écrite ; désactivation en deux gestes | R |
| UI-01 | **Hiérarchie en trois niveaux.** Principal, secondaire, discret : par taille, graisse, puis couleur. | Test de flou : l’action principale reste repérable | R |
| UI-02 | **Une action principale par écran.** Un seul bouton plein ; les autres en contour ou en texte. | ≤ 1 bouton principal par zone d’action | R |
| UI-03 | **Couleurs par fonction.** Nommer et utiliser les couleurs par rôle ; la même couleur a toujours le même sens. | Aucune couleur codée hors des tokens | R |
| UI-05 | **Police lisible, deux au plus.** Choisir une police dont 0/O et 1/l/I se distinguent ; hauteur d’x généreuse. | ≤ 2 familles, ≤ 3 graisses | R |
| UI-09 | **Icônes avec texte.** Une icône accompagne un mot ; seule, elle est réservée aux usages universels. | Chaque icône de navigation a un libellé visible | R |
| LAY-01 | **Échelle d’espacement.** Utiliser une échelle : 4, 8, 12, 16, 24, 32, 48, 64. | 100 % des espacements dans l’échelle | R |
| LAY-02 | **Proximité = relation.** Ce qui va ensemble est plus proche que ce qui est séparé. | Espace interne < espace externe | D |
| LAY-05 | **Rien ne bouge au chargement.** Réserver la place des contenus à venir. | CLS ≤ 0,1 | D |
| PSY-01 | **Habitudes d’abord (Jakob).** Adopter les conventions connues sauf gain prouvé. | Toute exception est testée | R |
| PSY-04 | **Découper, sans chiffre magique (Miller).** Grouper l’information ; ne pas limiter un menu à 7. | Aucune règle « 7 ± 2 » dans la justification | D |
| PSY-06 | **Se méfier du beau.** Un écran soigné paraît plus facile ; mesurer l’usage, pas l’avis. | Mesure de réussite et de temps à chaque test | D |
| MOB-03 | **Actions près du pouce.** Action principale et navigation en bas ; rien de vital seulement en haut. | Action principale dans la moitié basse ou collée en bas | R |
| MOB-04 | **Bon clavier.** inputmode, type et autocomplete adaptés ; texte ≥ 16 px. | Chaque champ vérifié sur téléphone | N |
| MOB-07 | **Points de rupture par le contenu.** Repères 600, 840 et 1200 px ; changer quand le contenu casse. | Testé à 320, 375, 600, 840, 1280, 1920 | R |
| MOB-08 | **Graphiques lisibles au doigt.** Peu de séries, libellés directs, valeur en texte. | L’information est lisible sans survol | R |
| STA-02 | **Vide ≠ sans résultat ≠ erreur.** Trois messages différents, chacun avec une suite. | Chaque message dit la cause et une action | R |
| STA-03 | **Attente proportionnée.** Rien sous 0,3 s ; squelette ou indicateur ensuite ; progression au-delà de 10 s. | Délais mesurés en réseau lent | D |
| STA-04 | **Hors ligne expliqué.** Dire ce qui marche encore, ce qui est gardé et ce qui attend. | Coupure simulée sur chaque parcours | R |
| STA-05 | **Désactivé = expliqué.** Préférer un bouton actif qui explique ; sinon écrire la raison à côté. | 0 bouton désactivé sans texte voisin | R |
| FORM-02 | **Une colonne.** Un champ par ligne, dans l’ordre naturel. | Une colonne sous 840 px | D |
| FORM-03 | **Marquer le facultatif et l’obligatoire.** Le dire en mots pour les deux si le formulaire mélange. | Aucun champ ambigu | D |
| FORM-04 | **Quantité : boutons et champ.** Moins, champ libre et plus, assez grands. | Trois contrôles ≥ 48 px, frappe directe possible | D |
| TXT-01 | **Bouton = verbe + objet.** Le bouton dit exactement ce qui arrive. | Compréhensible sans le reste de l’écran | R |
| TXT-04 | **Court, l’important d’abord.** Une idée par phrase, 20 mots au plus. | Phrases ≤ 20 mots dans l’interface | R |
| PERF-01 | **Core Web Vitals.** LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 au 75e centile. | Trois seuils tenus au 75e centile | D |
| PERF-02 | **Budget de poids.** Fixer un budget : 170 Ko compressés de JS et CSS au départ. | Poids vérifié à chaque livraison | R |
| PERF-04 | **Longues listes par lots.** Afficher par lots avec « Afficher la suite ». | Frappe dans la recherche < 100 ms sur téléphone | R |

## Règles P2

| ID | Règle | Critère de validation | Nature |
|---|---|---|---|
| UX-10 | **Personnaliser sans déplacer.** Ajouter des raccourcis personnels sans changer la place du reste. | Aucun élément permanent ne bouge sans action de la personne | R |
| NAV-06 | **Fil d’Ariane si profond.** L’utiliser dès trois niveaux ; sinon un lien de retour nommé. | Présent si profondeur ≥ 3 | R |
| UI-07 | **Longueur et interligne.** 45 à 75 caractères par ligne ; interligne d’environ 1,5 pour le texte, 1,1 à 1,3 pour les titres. | Mesuré à 1440 px | R |
| UI-08 | **Clair et sombre équivalents.** Les deux thèmes suivent le système et passent les mêmes contrastes. | Contrastes calculés pour les deux thèmes | R |
| LAY-03 | **Alignement à gauche.** Texte et champs alignés au début de ligne ; nombres alignés à droite dans un tableau. | ≤ 2 bords d’alignement par bloc | R |
| PSY-03 | **Réduire les choix à décider (Hick).** Réduire les choix équiprobables ; ne pas cacher une liste connue ou triée. | Une valeur par défaut existe quand un cas domine | R |
| PSY-05 | **Un seul élément à part (Von Restorff).** Distinguer ce qui compte, et cela seulement. | ≤ 1 accent fort par bloc | R |
| PSY-07 | **Soigner la fin (Peak-End).** La fin d’une tâche est claire, calme et complète. | Chaque parcours a un écran ou message de fin | D |
| ANI-01 | **Animer pour expliquer.** Montrer d’où vient et où va un élément ; sinon ne pas animer. | Chaque animation a une raison écrite | R |
| ANI-02 | **Court et interruptible.** 70 à 150 ms pour un détail, 150 à 300 pour un panneau, 500 au plus. | Durées dans les tokens | R |
| FORM-05 | **Radios avant liste déroulante.** Jusqu’à 5 ou 6 options, les montrer. | Liste déroulante seulement au-delà de 6 options | D |
| TXT-05 | **Formats locaux et traduction.** Dates, nombres et unités au format local ; prévoir 30 à 40 % de texte en plus. | Test avec textes allongés | R |
| PERF-03 | **Polices et images sobres.** Polices hébergées, sous-ensemble, font-display ; images dimensionnées. | ≤ 2 fichiers de police au premier affichage | R |

## Règles P3

| ID | Règle | Critère de validation | Nature |
|---|---|---|---|
| UI-10 | **Pas de décor sans fonction.** Supprimer dégradé, ombre et illustration qui n’expliquent rien. | Retirer l’élément ne fait rien perdre : le retirer | E |
| LAY-04 | **Peu de contours.** Séparer par l’espace, puis par le fond, enfin par un trait. | Pas de cadre dans un cadre | E |

## Valeurs par défaut

- Texte 18 px (16 minimum), secondaire ≥ 14 ; interligne 1,5 ; lignes ≤ 68 caractères.
- Espaces 4, 8, 12, 16, 24, 32, 48, 64 ; rayons 4, 8, 12.
- Cibles 48 px, action principale mobile 56, écart 8.
- Contraste 4,5:1 texte, 3:1 contrôles ; viser 7:1 pour le corps.
- Durées 100, 200, 300 ms ; 0 en mouvement réduit.
- Largeurs à tester : 320, 375, 600, 840, 1280, 1920.
- LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1.

## États à livrer par écran

Initial · vide · chargement · partiel · succès · erreur · sans résultat · hors ligne · réseau lent · session expirée · sans droit · maintenance · donnée indisponible · élément désactivé expliqué.

## Interdits

Placeholder comme seul libellé · couleur seule · `outline: none` · div cliquable · zoom bloqué · message utile minuté · bouton « OK » · succès avant réponse · saisie effacée après erreur · geste sans bouton · case précochée · fausse urgence · icône de navigation sans texte · unité px pour la taille du texte.

## Bloquants avant mise en service

Tâche principale impossible sur téléphone · perte ou doublon de données · faux succès · parcours impossible au clavier · texte essentiel sous 4,5:1 · irréversible sans avertissement · motif trompeur · donnée privée exposée.
