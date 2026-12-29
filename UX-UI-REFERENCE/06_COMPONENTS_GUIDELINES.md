# Composants

Tous : cible ≥ 44 px, focus visible, nom accessible, états de 05_DESIGN_SYSTEM.

| Composant | Rôle et choix | Comportement et clavier | États à prévoir | Erreurs fréquentes |
|---|---|---|---|---|
| Bouton | Faire une action. Lien = aller quelque part | Entrée et Espace ; désactivé seulement pendant l’envoi | repos, appui, en cours (libellé gardé) | « OK », plusieurs principaux |
| Carte | Regrouper un objet et ses actions | Une seule zone cliquable principale, actions séparées | repos, sélectionnée | Carte dans une carte ; tout encadrer |
| Liste | Parcourir des objets semblables | Même structure par ligne ; lots de 50 | vide, chargement, sans résultat | Ligne cliquable sans indice |
| Tableau | Comparer des valeurs | `th` et portée, tri annoncé, en-tête collé, défilement dans sa zone | vide, chargement, tri, sélection | Tableau pour une mise en page ; centrer les nombres |
| Graphique | Répondre à une question | Texte équivalent, valeurs directes | sans donnée, partiel | Couleur seule, survol obligatoire |
| Champ | Saisir une valeur | `label`, aide, `inputmode`, `autocomplete` | rempli, erreur, lecture seule | Placeholder comme libellé |
| Liste déroulante | Plus de 6 options connues | Élément natif d’abord | vide, erreur | 2 options cachées |
| Radio, segments | Un choix parmi 2 à 6 | Flèches, `fieldset` et `legend` | sélection, erreur | Présélection qui oriente une réponse |
| Case à cocher | Oui/non ou choix multiples | Espace ; libellé cliquable | cochée, mixte | Phrase négative |
| Interrupteur | Réglage à effet immédiat | Comme une case ; retour en arrière si échec | actif, en cours, échec | L’utiliser avec un bouton Enregistrer |
| Calendrier | Date proche ou relation entre jours | Champ natif ; frappe toujours possible | hors période | Calendrier pour une date de naissance |
| Quantité | Ajuster un nombre | − et + avec champ, limite annoncée | minimum, maximum | Boutons trop petits |
| Dialogue | Tâche courte qui bloque le reste | `dialog` natif : focus entrant, Échap, retour du focus | erreur, saisie non enregistrée | Dialogue sur dialogue ; page entière dans un dialogue |
| Onglets | Vues de même niveau | Flèches ; état dans l’adresse | actif, compteur | Étapes d’un parcours en onglets |
| Message de résultat | Dire ce qui vient d’arriver | `role=status` | succès, échec, avec action = persistant | Annulation qui disparaît |
| Bandeau | Problème qui touche tout | Au-dessus du titre, un seul | hors ligne, maintenance | Publicité dans ce format |
| Étiquette (badge) | État court d’un objet | Non cliquable, texte | 2 à 5 états au plus | Couleur seule ; en mettre partout |
| Info-bulle | Nommer une icône, à la souris | Focus et survol, Échap, survolable (WCAG 1.4.13) | – | Information nécessaire dedans |
| Progression | Attente mesurable | `progress`, valeur en texte | en cours, bloqué, fini | Fausse progression |
| Filtres | Réduire une liste | `aria-pressed`, compte annoncé | actif, aucun résultat | Filtre actif caché |
| Recherche | Aller droit à l’objet | `type=search`, tolérante, effaçable | aucun résultat, proche | Perdre la recherche au retour |
| Détails repliables | Information secondaire | `details` et `summary` natifs | ouvert, fermé | Cacher l’essentiel |
| Menu latéral | Plus de 5 destinations, grand écran | Repères et `aria-current` | actif, replié | Icônes seules |
