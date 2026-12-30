# Audit technique et sécurité

## Architecture

Un serveur Cloudflare, une base SQLite dans un seul objet durable, des pages en JavaScript simple, sans étape de construction. Pour une équipe et un dépôt, c’est adapté : les écritures passent l’une après l’autre, donc deux personnes ne peuvent pas prendre la même pièce.

## Défauts trouvés et corrigés

| Niveau | Défaut | Correction |
|---|---|---|
| P0 | Annuler une sortie antérieure à un comptage changeait le stock compté | Le comptage fixe le stock (`calc.js`, `serveur.js`) |
| P0 | Mouvements d’un même envoi à la même heure, ordre au hasard | Une heure distincte pour chacun |
| P0 | Lecteur Excel SheetJS 0.18.5, deux failles connues. Risque limité : l’administrateur devait ouvrir un fichier piégé | `excel.js`, sans dépendance, taille limitée |
| P0 | Une sauvegarde avec des quantités illisibles était acceptée | Contrôle de chaque mouvement, rien n’est chargé en cas d’erreur |
| P1 | Mouvement accepté sur un article inconnu | Refusé |
| P2 | Stock calculé à deux endroits | Fonction commune `applique` |

## Vérifié, sans défaut trouvé

- Droits contrôlés par le serveur, auteur et heure fixés par lui.
- Mots de passe hachés avec `scrypt`, essais limités même en rafale.
- Cookies `HttpOnly`, `SameSite=Strict`, origine contrôlée, politique de contenu stricte.
- Même mouvement envoyé deux fois : compté une fois.
- Textes de l’utilisateur échappés à l’écran ; formules neutralisées dans l’export CSV.
- `npm audit` : 0 faille connue dans l’outil de mise en ligne.

## Limites restantes

- **Équipe sans mot de passe** : choix assumé. Qui a le lien peut entrer sous le nom d’un collègue.
- **Croissance** : chaque téléphone charge tout l’historique. Mesuré sans gêne avec 60 000 mouvements côté calcul ; le chargement en ligne reste à mesurer.
- **Code très dense** : un autre développeur aurait besoin de temps.
- **RGPD** : l’historique contient des noms. Informez l’équipe et fixez une durée de conservation. Ceci n’est pas un avis juridique.
- **Offre gratuite** : si une limite du jour est dépassée, l’application s’arrête jusqu’au lendemain.
