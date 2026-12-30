# Sources

**Les cinq livres n’ont pas été lus en texte intégral.** Ce qui suit vient de leurs présentations publiques, consultées par moteur de recherche le 30 décembre 2026. Les pages des éditeurs étaient bloquées par le réseau de travail. Aucune page n’est donc citée, et un chapitre ne l’est que si une présentation publique le nomme. Les formules viennent des méthodes classiques du domaine et sont vérifiées par simulation (voir `FORMULES_ET_CALCULS.md`).

## 1. Silver, Pyke et Peterson, *Inventory Management and Production Planning and Scheduling*

- **Édition** : le titre demandé est l’ancien. La 4e édition s’appelle *Inventory and Production Management in Supply Chains*, par Silver, Pyke et Thomas (CRC Press, 2017). [Routledge](https://www.routledge.com/Inventory-and-Production-Management-in-Supply-Chains/Silver-Pyke-Thomas/p/book/9781466558618)
- **Confirmé** : chapitre 1, importance des stocks ; chapitre 2, cadres de décision ; chapitre 3, prévision, dont l’écart-type des erreurs sur un délai.
- **Appliqué ici** : classes A, B, C ; position de stock ; point de commande et niveau cible.
- **Limite** : ces règles demandent une demande mesurée. Sans historique, l’application ne propose rien.

## 2. Nicolas Vandeput, *Inventory Optimization: Models and Simulations*

- **Édition** : De Gruyter, 2020. [O’Reilly](https://www.oreilly.com/library/view/inventory-optimization/9783110673999/)
- **Confirmé** : stocks de sécurité, délais aléatoires, taux de satisfaction, demande non normale, simulation, multi-échelons.
- **Appliqué ici** : stock de sécurité avec délai variable ; simulation pour contrôler les seuils.
- **Limite** : le multi-échelons ne sert à rien avec un seul dépôt.

## 3. Nicolas Vandeput, *Data Science for Supply Chain Forecasting*

- **Édition** : 2e édition, De Gruyter, 2021. [O’Reilly](https://www.oreilly.com/library/view/data-science-for/9783110671209/)
- **Confirmé** : première partie statistique, avec moyenne mobile, indicateurs d’erreur, lissage exponentiel simple et double ; puis apprentissage automatique.
- **Appliqué ici** : moyenne sur 90 jours, et refus de calculer sans recul.
- **Limite** : lissage, tendance et saison demandent un historique que vous n’avez pas encore.

## 4. Max Muller, *Essentials of Inventory Management*

- **Édition** : 3e édition, HarperCollins Leadership, 2019. [Perlego](https://www.perlego.com/book/728064/essentials-of-inventory-management-pdf)
- **Confirmé** : chapitre 1, le stock comme objet et comme information ; chapitre 2, le stock comme argent ; chapitre 3, emplacement et contrôle.
- **Appliqué ici** : adresses, mouvements tracés, comptages réguliers, écarts visibles.

## 5. Sunil Chopra, *Supply Chain Management: Strategy, Planning, and Operation*

- **Édition** : 7e édition, Pearson, 2018 (copyright 2019). [Pearson](https://www.pearson.com/en-us/subject-catalog/p/supply-chain-management-strategy-planning-and-operation/P200000005863/9780134731889)
- **Confirmé** : chapitre 11, stock de cycle et économies d’échelle, avec l’annexe 11A sur la quantité économique ; chapitre 12, stock de sécurité.
- **Appliqué ici** : quantité économique ; délai et régularité du fournisseur dans le calcul.

## Ce que les livres ont en commun, et où ils diffèrent

Selon ces présentations, Silver, Vandeput et Chopra traitent tous trois le stock de sécurité par le calcul. Muller part du terrain : adresse, comptage, discipline. Pour une équipe de dépôt qui démarre, l’ordre utile est celui de Muller d’abord : un calcul juste sur un stock faux donne une mauvaise commande.

## Autres sources

- Demande rare : la méthode de Croston est biaisée, celle de Syntetos et Boylan corrige ce biais, celle de Teunter, Syntetos et Babai suit mieux la fin de vie d’un article. [Babai et al., 2014](https://orca.cardiff.ac.uk/id/eprint/73482/)
- Valeur du stock en France : pour des articles interchangeables, coût moyen pondéré, ou premier entré, premier sorti. [BOFiP, BOI-BIC-PDSTK-20-20-10-10](https://bofip.impots.gouv.fr/doctrine/BOI-BIC-PDSTK-20-20-10-10). À confirmer avec votre comptable avant tout usage fiscal.
- Failles de SheetJS : [CVE-2024-22363](https://cdn.sheetjs.com/advisories/CVE-2024-22363.html), corrigée en 0.20.2 ; CVE-2023-30533, corrigée en 0.19.3.
- Cloudflare : [limites](https://developers.cloudflare.com/durable-objects/platform/limits) et [prix](https://developers.cloudflare.com/durable-objects/platform/pricing) des Durable Objects ; retour possible à un état des [30 derniers jours](https://blog.cloudflare.com/sqlite-in-durable-objects).
