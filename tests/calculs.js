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
console.log('calculs ok');
