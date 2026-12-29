const {calcule,JOUR}=require('../public/calc.js');const assert=require('assert');const now=new Date(2026,11,29,12).getTime();
const four={f:{delai:4,ecart:1}},it=x=>({a:{nom:'a',four:'f',prix:10,...x}});const mk=l=>l.map((m,k)=>({id:'m'+k,u:'u',i:'a',d:now-k,...m}));
let r=calcule({items:it({consoMois:300,svc:95}),fours:four,cdes:{},mvts:mk([{t:'E',q:50,r:'initial'}]),conf:{}},now).R.a;
// d=10 sd=5 : ss=ceil(1.645*sqrt(4*25+100))=24 ; rop=64 ; qec=round(sqrt(2*3650*15/2))=234
assert.deepEqual([r.ss,r.rop,r.qec,r.cible,r.acmd,r.etat],[24,64,234,298,248,'commander']);
// en commande compte, arrondi au lot
r=calcule({items:it({consoMois:300,svc:95,lot:100}),fours:four,cdes:{},mvts:mk([{t:'E',q:50}]),conf:{}},now).R.a;assert.equal(r.acmd,300);
const cd={o:{statut:'envoyee',prevue:now-3*JOUR,lignes:{a:{q:100,p:10}}}};
let k=calcule({items:it({consoMois:300,svc:95}),fours:four,cdes:cd,mvts:mk([{t:'E',q:50}]),conf:{}},now);assert.equal(k.R.a.acmd,0);assert(k.O.o.retard);assert.equal(k.R.a.encours,100);
// reception partielle, cout moyen, annulation double
let m=[{id:'1',t:'E',i:'a',q:50,d:now-9,r:'initial'},{id:'2',t:'E',i:'a',q:50,d:now-8,p:20,o:'o'},{id:'3',t:'S',i:'a',q:-10,d:now-7,r:'conso'},{id:'4',t:'X',a:'3',i:'a',q:0,d:now-6},{id:'5',t:'X',a:'3',i:'a',q:0,d:now-6}];
k=calcule({items:it({}),fours:four,cdes:cd,mvts:m,conf:{}},now);assert.equal(k.R.a.stock,100);assert.equal(k.R.a.pmp,15);assert.equal(k.R.a.encours,50);assert.equal(k.O.o.st,'partielle');
// casse exclue de la demande, manuel
k=calcule({items:it({mode:'manuel',ss:5,mini:10,maxi:40}),fours:{},cdes:{},mvts:[{id:'1',t:'E',i:'a',q:20,d:now-40*JOUR},{id:'2',t:'S',i:'a',q:-12,d:now-JOUR,r:'perte'}],conf:{}},now);assert.equal(k.R.a.d,0);assert.equal(k.R.a.acmd,32);
// alerte : besoin de 4 par jour, délai 4 jours, conditionnement par 25
{ const {alerte}=require('../public/calc.js'),L=[{id:'e',t:'E',i:'a',q:200,d:now-40*JOUR,r:'initial'}];for(let j=39;j>0;j--)L.push({id:'s'+j,t:'S',i:'a',q:-4,d:now-j*JOUR,r:'conso'});const go=(q,cdes={})=>calcule({items:it({lot:25}),fours:four,cdes,mvts:[...L,{id:'z',t:'I',i:'a',q,d:now-1000}],conf:{}},now).R.a;
const bas=go(-24),haut=go(100),zero=go(-44),cde=go(-24,{o:{statut:'envoyee',lignes:{a:{q:300,p:1}}}});assert.equal(bas.stock,20);assert.equal(alerte(bas),'bientot');assert.equal(bas.acmd%25,0);assert.equal(alerte(haut),null);assert.equal(alerte(zero),'rupture');assert.equal(cde.acmd,0); }
// sortie au-delà du stock affiché : stock à 0, consommation entière, à recompter jusqu’au comptage ; l’annulation remet tout
{ const L=[{id:'1',t:'E',i:'a',q:2,d:now-9,r:'initial'},{id:'2',t:'S',i:'a',q:-5,k:3,d:now-8,r:'conso',u:'u'}],go=l=>calcule({items:it({}),fours:four,cdes:{},mvts:l,conf:{}},now).R.a;let x=go(L);assert.equal(x.stock,0);assert.equal(x.verif.id,'2');assert.equal(Object.values(x.parJour)[0],5);
x=go([...L,{id:'3',t:'E',i:'a',q:10,d:now-7,r:'achat'}]);assert.equal(x.stock,10);assert(x.verif);x=go([...L,{id:'4',t:'I',i:'a',q:4,n:4,d:now-6}]);assert.equal(x.stock,4);assert.equal(x.verif,null);x=go([...L,{id:'5',t:'X',a:'2',i:'a',q:0,d:now-5}]);assert.equal(x.stock,2);assert.equal(x.verif,null); }
console.log('calculs ok');
