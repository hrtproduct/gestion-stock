// Contenu de la page Étude (texte fixe).
self.ETUDE = {
  livres: [
    { t: 'Inventory and Production Management in Supply Chains', a: 'Silver, Pyke et Thomas, 4e édition, CRC Press', r: 'La référence complète, plus de 800 pages.',
      p: ['Tous les articles ne méritent pas la même attention : les classer A, B, C.', 'Quatre grandes familles de règles de commande : surveillance continue ou périodique, quantité fixe ou niveau à recompléter.', 'La décision se prend sur la position de stock : le physique plus ce qui est déjà en commande.'],
      u: 'https://books.google.com/books/about/Inventory_and_Production_Management_in_S.html?id=uY2ODwAAQBAJ' },
    { t: 'Essentials of Inventory Management', a: 'Max Muller, 3e édition, HarperCollins Leadership', r: 'Le livre de terrain, pour le magasin au quotidien.',
      p: ['Le stock est à la fois un objet physique et une information : les deux doivent rester d’accord.', 'Quand le système se trompe, chercher la cause : souvent un mouvement non noté, ou noté trop tard.', 'Mesurer l’exactitude des quantités et rechercher la cause des écarts.'],
      u: 'https://books.google.com/books/about/Essentials_of_Inventory_Management.html?id=flItS9398m0C' },
    { t: 'Inventory Optimization: Models and Simulations', a: 'Nicolas Vandeput, De Gruyter, 2020', r: 'Le livre moderne sur le stock de sécurité.',
      p: ['Le stock de sécurité couvre deux risques : la demande qui varie et le fournisseur en retard.', 'Un taux de service de 95 % signifie 19 cycles sur 20 sans rupture. Il ne dit pas combien il manquera la 20e fois.', 'Les formules sont un point de départ : la simulation permet d’aller plus loin.'],
      u: 'https://www.sack.de/vandeput-inventory-optimization/9783110673913' }
  ],
  regles: [
    ['Noter chaque mouvement', 'Entrée, sortie, inventaire : date, quantité, motif et personne. On n’efface jamais, on annule, et l’annulation reste visible.'],
    ['Distinguer la vente de la casse', 'Seules les sorties « consommation ou vente » servent à prévoir la demande. La casse ne gonfle pas les seuils.'],
    ['Classer A, B, C', 'Les articles qui font les premiers 80 % de la valeur consommée sont A, les 15 % suivants B, le reste C. Le classement se refait tout seul.'],
    ['Raisonner sur la position de stock', 'Ce qui est déjà commandé compte, ce qui est réservé pour un chantier se retire : l’application ne propose pas deux fois la même commande.'],
    ['Alerter avant la rupture', 'L’alerte « À commander » part au point de commande, avec le temps du délai fournisseur devant soi.'],
    ['Compter un peu, souvent', 'Inventaire tournant : A tous les 30 jours, B tous les 90, C tous les 180. L’exactitude du stock est affichée.'],
    ['Repérer l’argent immobile', 'Articles sans sortie depuis 90 jours, articles non rachetés depuis 2 ans et surstocks sont signalés.']
  ],
  formules: [
    ['Stock de sécurité', 'z × √( délai × écart-type de la demande² + demande moyenne² × écart du délai² )', 'z dépend du taux de service : 1,28 pour 90 %, 1,65 pour 95 %, 2,05 pour 98 %.'],
    ['Point de commande', 'demande moyenne par jour × délai + stock de sécurité', 'Si vous commandez à jour fixe, l’intervalle entre deux commandes s’ajoute au délai.'],
    ['Quantité économique', '√( 2 × demande annuelle × coût d’une commande ÷ coût annuel de possession d’une unité )', 'Équilibre entre commander trop souvent et stocker trop.'],
    ['Quantité proposée', 'point de commande + quantité économique − position de stock (en stock + commandé − réservé)', 'Arrondie au conditionnement du fournisseur.']
  ],
  limites: ['Cette étude s’appuie sur les présentations et sommaires publics des trois livres et sur les méthodes classiques du domaine. Les livres n’ont pas été lus en texte intégral.',
    'Les seuils 80/95 %, les taux de service par classe et les rythmes d’inventaire sont des choix de départ, modifiables dans Réglages.',
    'La formule du stock de sécurité suppose une demande assez régulière. Pour un article vendu rarement ou très saisonnier, fixez les seuils à la main dans sa fiche.',
    'Tant que moins de la moitié des articles ont une demande connue, les classes A, B, C se basent sur la valeur en stock.',
    'Pendant les 28 premiers jours, les calculs utilisent votre estimation de consommation mensuelle, avec une variabilité supposée de 50 % par jour. Sans estimation, l’historique sert dès 7 jours.']
};
