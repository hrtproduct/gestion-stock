const {calcule,JOUR}=require('../public/calc.js');const assert=require('assert');const now=new Date(2026,11,29,12).getTime();
const four={f:{delai:4,ecart:1}},it=x=>({a:{nom:'a',four:'f',prix:10,...x}});const mk=l=>l.map((m,k)=>({id:'m'+k,u:'u',i:'a',d:now-k,...m}));
let r=calcule({items:it({consoMois:300,svc:95}),fours:four,cdes:{},mvts:mk([{t:'E',q:50,r:'initial'}]),conf:{}},now).R.a;
// d=10 sd=5 : ss=ceil(1.645*sqrt(4*25+100))=24 ; dépassement=(25+100)/20=6,25 ; rop=ceil(40+24+6,25)=71 ; qec=round(sqrt(2*3650*15/2))=234
assert.deepEqual([r.ss,r.rop,r.qec,r.cible,r.acmd,r.etat],[24,71,234,305,255,'commander']);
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
const j0=(q,j,x={})=>({t:'S',i:'a',q:-q,d:now-j*JOUR,r:'conso',...x}),un=(l,o={})=>calcule({items:it(o),fours:four,cdes:{},mvts:l.map((m,k)=>({id:'n'+k,...m})),conf:{}},now).R.a,debut=j=>({t:'E',i:'a',q:500,d:now-j*JOUR,r:'initial'});
// le comptage fait foi : annuler ensuite une sortie plus ancienne ne change pas ce qui a été compté ; annuler le comptage, si
{ const L=[{id:'1',t:'E',i:'a',q:10,d:now-9,r:'achat'},{id:'2',t:'S',i:'a',q:-3,d:now-8,r:'conso'},{id:'3',t:'I',i:'a',q:-1,n:6,d:now-7},{id:'4',t:'E',i:'a',q:2,d:now-6,r:'achat'}],go=a=>calcule({items:it({}),fours:four,cdes:{},mvts:[...L,...a.map((x,k)=>({id:'x'+k,t:'X',a:x,i:'a',q:0,d:now-1}))],conf:{}},now).R.a.stock;assert.equal(go([]),8);assert.equal(go(['2']),8);assert.equal(go(['3']),9);assert.equal(go(['3','2']),12);assert.equal(go(['4']),6); }
// trop peu de recul : aucun seuil, jamais une fausse précision ; assez : seuil
assert.equal(un([debut(8),j0(20,3)]).regle,false);assert.equal(un([debut(60),j0(20,30)]).regle,false);assert.equal(un([debut(60),j0(20,30),j0(5,20)]).regle,false);assert.equal(un([debut(60),j0(20,30),j0(5,20),j0(5,9)]).regle,true);
assert.equal(un([debut(10),...[1,2,3,4].map(j=>j0(2,j))]).regle,false);assert.equal(un([debut(10),...[1,2,3,4,5].map(j=>j0(2,j))]).regle,true);assert.equal(un([debut(60),j0(20,30)],{consoMois:30}).source,'estimation');assert.equal(un([]).stock,0);
// retour de chantier : retiré des dernières sorties, jamais en dessous de zéro
{ const r=un([debut(60),j0(10,30),j0(10,20),j0(10,10),{t:'E',i:'a',q:14,d:now-5*JOUR,r:'retour'}]);assert.equal(r.stock,484);assert.equal(Object.values(r.parJour).reduce((a,x)=>a+x,0),16);const s=un([debut(60),j0(5,9),{t:'E',i:'a',q:14,d:now-5*JOUR,r:'retour'}]);assert.equal(Object.values(s.parJour).reduce((a,x)=>a+x,0),0);assert.equal(s.d,0); }
// consommation qui double, fournisseur plus lent ou moins régulier : le seuil monte
{ const L=q=>[debut(60),...Array.from({length:59},(_,k)=>j0(q,k+1))],a=un(L(2)),b=un(L(4)),c=un(L(2),{delai:12}),d=un(L(2),{ecart:4});assert(b.rop>a.rop&&c.rop>a.rop&&d.rop>a.rop);assert.equal(un([debut(60),...Array.from({length:59},(_,k)=>j0(k%2?1:3,k+1))]).etat,'surstock'); }
// classes : sans prix, d’après les jours de sortie ; avec prix, d’après la valeur consommée
{ const items={a:{nom:'a'},b:{nom:'b'},c:{nom:'c'}},m=[];for(const i in items){m.push({id:'e'+i,t:'E',i,q:500,d:now-60*JOUR,r:'initial'});}for(let j=1;j<41;j++)m.push({id:'a'+j,t:'S',i:'a',q:-1,d:now-j*JOUR,r:'conso'});for(let j=1;j<5;j++)m.push({id:'b'+j,t:'S',i:'b',q:-50,d:now-j*JOUR,r:'conso'});
const k=calcule({items,fours:{},cdes:{},mvts:m,conf:{}},now);assert.equal(k.base,'sorties');assert.deepEqual(['a','b','c'].map(i=>k.R[i].abc),['A','B','C']);for(const i in items)items[i].prix=1;const p=calcule({items,fours:{},cdes:{},mvts:m,conf:{}},now);assert.equal(p.base,'conso');assert.equal(p.R.b.abc,'A'); }
// 95 % demandés : la simulation doit en tenir au moins 92 % pour des sorties régulières ou irrégulières, avec 90 jours de recul
{ const {DEMANDE,regles,simule}=require('./simulation.js');for(const n of ['reguliere','intermittente']){let c=0,f=0,N=0;for(let x=0;x<60;x++){const r=regles(DEMANDE[n],90);if(!r.regle)continue;const s=simule(DEMANDE[n],r,4000);c+=s.cycle;f+=s.satisfait;N++;}assert(c/N>.92,n+' '+c/N);assert(f/N>.98,n+' '+f/N);} }
// lignes pour l’ERP : jamais deux fois la même, et une saisie annulée après son départ repart en sens inverse
{ const j=d=>new Date(d).toISOString().slice(0,10),D=k=>Date.UTC(2026,0,k,10),m=[{id:'s1',t:'S',i:'a',q:-3,d:D(5),r:'conso'},{id:'r1',t:'E',i:'a',q:1,d:D(6),r:'retour'},{id:'e1',t:'E',i:'a',q:9,d:D(6)+1,r:'achat'},{id:'d1',t:'E',i:'a',q:50,d:D(1),r:'initial'},{id:'i1',t:'I',i:'a',n:2,q:-4,d:D(7),r:'compte'},{id:'z',t:'S',i:'a',q:-8,d:D(7)+1,r:'conso'},{id:'zx',t:'X',a:'z',i:'a',q:0,d:D(7)+2}],o={du:'2026-01-05',au:'2026-01-07',t:'SR'},q=r=>r.L.map(l=>l.q);
let r=Calc.erp(m,[],o,j);assert.deepEqual([q(r),r.deja,r.avant],[[-3,1],0,0]);assert.deepEqual(q(Calc.erp(m,[],{...o,t:'SREI'},j)),[-3,1,9,-4]);assert.equal(Calc.erp(m,[],{...o,du:'2026-01-06'},j).avant,1);
const f=[{d:D(7)+2,du:o.du,au:o.au,t:'SR'}];r=Calc.erp(m,f,o,j);assert.deepEqual([q(r),r.deja],[[],2]);assert.deepEqual(q(Calc.erp(m,f,{...o,t:'SRE'},j)),[9]);
// même jour, après l’export : seule la nouvelle saisie part ; puis annulation de s1, une seule fois
m.push({id:'s2',t:'S',i:'a',q:-2,d:D(7)+9,r:'conso'},{id:'x1',t:'X',a:'s1',i:'a',q:0,d:D(8)});assert.deepEqual(q(Calc.erp(m,f,o,j)),[-2]);const o2={...o,au:'2026-01-08'};assert.deepEqual(q(Calc.erp(m,f,o2,j)),[-2,3]);f.push({d:D(8),du:o.du,au:o2.au,t:'SR'});assert.deepEqual(q(Calc.erp(m,f,o2,j)),[]);f.pop();assert.deepEqual(q(Calc.erp(m,f,o2,j)),[-2,3]); }
// volume : 5 000 articles et 60 000 mouvements
{ const items={},m=[];for(let i=0;i<5000;i++)items['i'+i]={nom:'n'+i};for(let k=0;k<60000;k++)m.push({id:'m'+k,t:k%3?'S':'E',i:'i'+k%5000,q:k%3?-1:3,d:now-(60000-k)*3e5,r:k%3?'conso':'achat'});const t=Date.now();calcule({items,fours:{},cdes:{},mvts:m,conf:{}},now);const ms=Date.now()-t;assert(ms<2500,ms+' ms');console.log('volume : '+ms+' ms'); }
console.log('calculs ok');
