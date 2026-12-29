# Design system universel

Valeurs par défaut prêtes à l’emploi. **Norme** : seuils de contraste et de cible. **Recommandation** : échelles. **Préférence** : teintes, police, rayons ; elles se remplacent par celles de la marque à condition de repasser les contrôles.

## Nommage

`famille-rôle-variante-état` : `couleur-danger-fond`, `bouton-principal-survol`. Trois étages : valeur brute (`bleu-700`), rôle (`primaire`), composant (`bouton-principal-fond`). Le code n’utilise que rôles et composants.

## Couleurs

| Rôle | Clair | Sombre | Usage |
|---|---|---|---|
| `fond` | #F1F4F7 | #0F161D | Page |
| `surface` | #FFFFFF | #1A242E | Panneau, champ, dialogue |
| `texte` | #14202B | #EEF2F5 | Texte principal |
| `texte-doux` | #455463 | #B4C0CB | Texte secondaire |
| `trait` | #D3DAE1 | #354351 | Séparateur décoratif |
| `bord` | #6B7A88 | #8696A5 | Contour de contrôle |
| `primaire` | #0B57A4 | #8CC2FF | Action principale, lien, focus |
| `primaire-fort` | #083F78 | #B5D7FF | Survol, appui |
| `sur-primaire` | #FFFFFF | #06233F | Texte sur primaire |
| `danger` | #B3261E | #FFB4AB | Erreur, rupture, suppression |
| `danger-fond` | #FCEBE9 | #4A1512 | Fond d’erreur |
| `sur-danger` | #FFFFFF | #3B0805 | Texte sur danger |
| `attention` | #6B4300 | #FFD08A | Avertissement |
| `attention-fond` | #FFF1CF | #3D2A00 | Fond d’avertissement |
| `succes` | #17633A | #93D9AC | Réussite |
| `succes-fond` | #E3F4E9 | #0F3320 | Fond de réussite |

### Contrastes calculés (formule WCAG 2)

| Paire | Seuil | Clair | Sombre |
|---|---|---|---|
| texte / fond | 4.5:1 | 15.0 | 16.2 |
| texte / surface | 4.5:1 | 16.5 | 14.0 |
| texte-doux / fond | 4.5:1 | 7.0 | 9.8 |
| texte-doux / surface | 4.5:1 | 7.8 | 8.5 |
| primaire / surface | 4.5:1 | 7.2 | 8.4 |
| primaire / fond | 4.5:1 | 6.5 | 9.8 |
| sur-primaire / primaire | 4.5:1 | 7.2 | 8.5 |
| bord / surface | 3:1 | 4.4 | 5.2 |
| bord / fond | 3:1 | 4.0 | 6.0 |
| danger / surface | 4.5:1 | 6.5 | 9.3 |
| danger / danger-fond | 4.5:1 | 5.7 | 8.8 |
| sur-danger / danger | 4.5:1 | 6.5 | 10.1 |
| attention / attention-fond | 4.5:1 | 7.7 | 9.6 |
| succes / succes-fond | 4.5:1 | 6.4 | 8.4 |
| succes / surface | 4.5:1 | 7.3 | 9.6 |

Le `trait` est décoratif : il ne porte jamais seul une information.

## Typographie

| Token | Taille | Interligne | Graisse | Usage |
|---|---|---|---|---|
| `t1` | 0,875rem (14) | 1,4 | 400/700 | Mention courte |
| `t2` | 1rem (16) | 1,5 | 400 | Secondaire |
| `t3` | 1,125rem (18) | 1,5 | 400 | Corps par défaut, public 45 ans et plus |
| `t4` | 1,25rem (20) | 1,3 | 700 | Titre d’élément |
| `t5` | 1,5rem (24) | 1,25 | 700 | Titre de section |
| `t6` | 2rem (32) | 1,15 | 700 | Titre de page, grand nombre |

Unités `rem`. Police par défaut : une famille conçue pour la lisibilité, ou celle du système.

## Espacement, formes, profondeur

- **Espacement** : 4, 8, 12, 16, 24, 32, 48, 64.
- **Rayons** : 4 (étiquette), 8 (bouton, champ), 12 (panneau), 999 (pastille ronde). Rayon intérieur ≤ extérieur.
- **Ombres** : 0 pour le contenu ; une ombre pour ce qui flotte (dialogue, barre collée). En sombre : fond plus clair plutôt qu’ombre.
- **Durées** : 100 ms (retour), 200 ms (petit panneau), 300 ms (grand panneau). Courbe d’entrée `cubic-bezier(.2,0,0,1)`. 0 en mouvement réduit.
- **Couches** : contenu 0, collé 10, navigation 20, message 30 ; dialogue natif dans la couche supérieure du navigateur.

## Grille et points de rupture

| Largeur | Colonnes | Marge | Navigation |
|---|---|---|---|
| 320 à 599 | 4 | 16 | barre basse |
| 600 à 839 | 8 | 24 | barre basse ou rail |
| 840 à 1199 | 12 | 24 | barre latérale |
| 1200 et plus | 12, contenu ≤ 1240 | 32 | barre latérale |

Texte courant ≤ 68 caractères, même sur très grand écran.

## Tailles des composants

| Composant | Hauteur min | Marge interne |
|---|---|---|
| Bouton, champ | 48 px (44 au plus bas) | 8 × 16 |
| Action principale mobile | 56 px | 12 × 16 |
| Ligne de liste | 56 px | 12 × 16 |
| Entrée de navigation | 56 px | 8 |
| Étiquette | 24 px, non cliquable | 2 × 8 |

## États obligatoires

Repos, survol (pointeur fin seulement), appui, focus, sélectionné, désactivé expliqué, en cours, erreur. Survol et appui augmentent le contraste. Le focus est un anneau de 3 px, décalé de 2 px.

## Tokens CSS

```css
:root {
  color-scheme: light dark;
  --fond: light-dark(#F1F4F7, #0F161D);
  --surface: light-dark(#FFFFFF, #1A242E);
  --texte: light-dark(#14202B, #EEF2F5);
  --texte-doux: light-dark(#455463, #B4C0CB);
  --trait: light-dark(#D3DAE1, #354351);
  --bord: light-dark(#6B7A88, #8696A5);
  --primaire: light-dark(#0B57A4, #8CC2FF);
  --primaire-fort: light-dark(#083F78, #B5D7FF);
  --sur-primaire: light-dark(#FFFFFF, #06233F);
  --danger: light-dark(#B3261E, #FFB4AB);
  --danger-fond: light-dark(#FCEBE9, #4A1512);
  --sur-danger: light-dark(#FFFFFF, #3B0805);
  --attention: light-dark(#6B4300, #FFD08A);
  --attention-fond: light-dark(#FFF1CF, #3D2A00);
  --succes: light-dark(#17633A, #93D9AC);
  --succes-fond: light-dark(#E3F4E9, #0F3320);
  --e1: .25rem; --e2: .5rem; --e3: .75rem; --e4: 1rem; --e5: 1.5rem; --e6: 2rem; --e7: 3rem; --e8: 4rem;
  --t1: .875rem; --t2: 1rem; --t3: 1.125rem; --t4: 1.25rem; --t5: 1.5rem; --t6: 2rem;
  --r1: 4px; --r2: 8px; --r3: 12px;
  --d1: 100ms; --d2: 200ms; --d3: 300ms;
}
```

## Documentation d’un composant

Rôle · quand l’utiliser, quand non · anatomie · états · clavier · annonce vocale · textes · exemples bon et mauvais · version. Un composant entre dans le système à son troisième usage ; il en sort avec une date et un remplaçant.
