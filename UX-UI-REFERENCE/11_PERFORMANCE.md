# Performance

### PERF-01 · Core Web Vitals

- **Catégorie** : Performance · **Priorité** : P1 · **Nature** : Pratique démontrée
- **Description** : LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 au 75e centile.
- **Justification** : Seuils publiés, mesurables.
- **Source** : web.dev ; bibliothèque web-vitals
- **Exemple** : Mesure sur appareils réels · **Contre-exemple** : Mesure sur un poste rapide
- **Critère de validation** : Trois seuils tenus au 75e centile.
- **Exceptions** : Aucune.

### PERF-02 · Budget de poids

- **Catégorie** : Performance · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Fixer un budget : 170 Ko compressés de JS et CSS au départ.
- **Justification** : Le téléphone moyen et le réseau faible décident.
- **Source** : Budget choisi par ce référentiel
- **Exemple** : Outil rare chargé à la demande · **Contre-exemple** : Bibliothèque pour un bouton
- **Critère de validation** : Poids vérifié à chaque livraison.
- **Exceptions** : Éditeur lourd annoncé.

### PERF-03 · Polices et images sobres

- **Catégorie** : Performance · **Priorité** : P2 · **Nature** : Recommandation professionnelle
- **Description** : Polices hébergées, sous-ensemble, font-display ; images dimensionnées.
- **Justification** : Moins de requêtes tierces, pas de saut.
- **Source** : Web Interface Guidelines ; web.dev
- **Exemple** : woff2 local · **Contre-exemple** : Cinq graisses distantes
- **Critère de validation** : ≤ 2 fichiers de police au premier affichage.
- **Exceptions** : Écritures larges.

### PERF-04 · Longues listes par lots

- **Catégorie** : Performance · **Priorité** : P1 · **Nature** : Recommandation professionnelle
- **Description** : Afficher par lots avec « Afficher la suite ».
- **Justification** : Le navigateur et la personne s’y perdent.
- **Source** : NN/g, défilement infini
- **Exemple** : 50 puis la suite · **Contre-exemple** : 2 000 lignes d’un coup
- **Critère de validation** : Frappe dans la recherche < 100 ms sur téléphone.
- **Exceptions** : Flux de découverte.

## Objectifs

| Mesure | Bon | Moyen | À corriger |
|---|---|---|---|
| LCP | ≤ 2,5 s | ≤ 4 s | > 4 s |
| INP | ≤ 200 ms | ≤ 500 ms | > 500 ms |
| CLS | ≤ 0,1 | ≤ 0,25 | > 0,25 |
| Retour à l’appui | ≤ 100 ms | ≤ 300 ms | > 300 ms |
| Enregistrement | ≤ 500 ms | ≤ 1 s | > 1 s sans indicateur |

INP a remplacé FID dans les Core Web Vitals en mars 2024 : tout document qui parle encore de FID est dépassé.

## Réel et perçu

Réel : moins d’octets, moins de requêtes, moins de travail. Perçu : réponse immédiate à l’appui, contenu partiel utile, squelette fidèle. Le perçu ne remplace pas le réel : un squelette de 8 s reste 8 s d’attente.

## Méthode

1. Mesurer sur un téléphone moyen, réseau limité.
2. Retirer, puis différer, puis compresser.
3. Mettre en cache les fichiers versionnés ; ne jamais mettre en cache une donnée privée sans l’avoir décidé.
4. Revérifier à chaque livraison ; suivre le 75e centile réel.
