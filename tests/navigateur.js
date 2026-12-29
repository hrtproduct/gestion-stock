const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'..'),out=require('os').tmpdir()+'/';
const srv=http.createServer((q,s)=>{const f=path.join(dir,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){s.statusCode=404;return s.end()}s.setHeader('content-type',{'.html':'text/html','.css':'text/css','.js':'text/javascript'}[path.extname(f)]);s.end(fs.readFileSync(f))}).listen(8123);
const store={},pages=[];const fus=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?fus(o[k]||{},b[k]):b[k];return o};
const mock=(id,name)=>`(()=>{const subs=[];const snap=(i,d)=>({id:i,exists:!!d,data:()=>d,metadata:{fromCache:false}});
const fire=async(c)=>{const all=await __all(c);subs.filter(s=>s.c===c).forEach(s=>s.n({docs:Object.entries(all).map(([i,d])=>snap(i,d)),metadata:{fromCache:false}}))};window.__fire=fire;
const doc=p=>({get:async()=>snap(p.split('/')[1],await __get(p)),set:v=>__set(p,v,false),update:v=>__set(p,v,true)});
const db={doc,collection:c=>({limit:()=>({onSnapshot:n=>{subs.push({c,n});fire(c)}})})};
const user={me:async()=>({id:${JSON.stringify(id)},name:${JSON.stringify(name)}}),can:async()=>null,profiles:async ids=>Object.fromEntries(ids.map(i=>[i,{name:''}]))};
window.claude={use:async n=>({db,user})[n]||null}})()`;
(async()=>{const b=await chromium.launch();const errs=[];
const mk=async(o,init)=>{const c=await b.newContext(o);const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push(e.message));if(init){await p.exposeFunction('__all',c=>Object.fromEntries(Object.entries(store).filter(([k])=>k.startsWith(c+'/')).map(([k,v])=>[k.split('/')[1],v])));await p.exposeFunction('__get',k=>store[k]||null);await p.exposeFunction('__set',async(k,v,m)=>{store[k]=m?fus(store[k],v):JSON.parse(JSON.stringify(v));for(const q of pages)q.evaluate(c=>__fire(c),k.split('/')[0]).catch(()=>{})});await p.addInitScript(init);pages.push(p)}await p.goto('http://localhost:8123/');return p};
// exemple, trois largeurs
for(const [w,h,t] of [[1280,900,'light'],[375,800,'light'],[320,700,'dark'],[720,900,'dark']]){const p=await mk({viewport:{width:w,height:h},colorScheme:t});await p.click('text=Voir un exemple rempli');for(const v of ['accueil','articles','commandes','journal','equipe','etude','reglages']){await p.evaluate(v=>location.hash=v,v);await p.waitForTimeout(80);const sw=await p.evaluate(()=>document.documentElement.scrollWidth);if(sw>w)console.log('DEBORDE',w,v,sw);if((w===1280&&['accueil','equipe','etude'].includes(v))||(w===375&&v==='accueil')||(w===720&&v==='accueil'))await p.screenshot({path:out+`s-${w}-${v}.png`})}
await p.evaluate(()=>location.hash='articles');await p.waitForTimeout(80);await p.click('#a-a4');await p.waitForTimeout(80);if(w<=375)await p.screenshot({path:out+`s-${w}-fiche.png`});const d=await p.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollWidth-d.clientWidth});if(d>0)console.log('dialog deborde',w,d);await p.click('dialog button:has-text("Fermer")');
await p.evaluate(()=>location.hash='accueil');await p.waitForTimeout(80);await p.click('#corps [data-a=preparer] >> nth=0');await p.waitForSelector('dialog [name=prevue]');if(w===375)0;await p.click('text=Marquer comme envoyée >> nth=-1');await p.waitForTimeout(100);
await p.click('#bandeau button');await p.waitForSelector('text=Connexion impossible');}
// deux utilisateurs
const A=await mk({viewport:{width:1100,height:800}},mock('u_a','Alix')),B=await mk({viewport:{width:375,height:800}},mock('u_b',''));
await A.waitForSelector('#e-nom');console.log('nom proposé',await A.inputValue('#e-nom'));await A.click('text=Se connecter');await A.waitForSelector('text=Votre stock est vide');
await B.fill('#e-nom','alix');await B.click('text=Se connecter');await B.waitForSelector('text=déjà utilisé');await B.fill('#e-nom','<b>Bo</b>');await B.click('text=Se connecter');await B.waitForSelector('text=Votre stock est vide');
await A.click('text=Ajouter un article');await A.fill('#f-nom','Vis <i>M6</i>');await A.fill('#f-stock','100');await A.fill('#f-prix','0,10');await A.fill('#f-consoMois','300');await A.selectOption('#f-four','+');await A.fill('#f-nfour','Quinca');await A.click('text=Ajouter l’article');
await B.waitForSelector('.pr');
const mv=async(P,t,q)=>{await P.click('nav .mv');if(t!=='S')await P.click(`label:has(#f-t${t})`);await P.fill('#f-rech','vis');await P.click('#choix button');await P.fill('#f-q',q);await P.click('dialog button:has-text("Enregistrer") >> nth=0')};
await Promise.all([mv(A,'S','30'),mv(B,'S','20')]);await A.waitForTimeout(300);
const st=async P=>{await P.evaluate(()=>location.hash='articles');await P.waitForTimeout(150);return P.textContent('.pr .q')};
console.log('A',await st(A),'B',await st(B),'(attendu 50)');
await mv(B,'S','500');console.log('refus:',await B.textContent('dialog .err'));await B.click('dialog button:has-text("Fermer")');
await mv(B,'I','48');await B.waitForTimeout(200);console.log('inventaire',await st(A));await B.click('#toast button');await B.waitForTimeout(300);console.log('annulé',await st(A));
await A.click('text=Importer un fichier >> nth=0');await A.fill('#f-txt','Nom\tRéférence\tStock\tPrix\tFournisseur\tConso\nÉcrou\tE1\t1 200\t0,05\tQuinca\t90\nRondelle\tR1\t10\t0,02\tAutre\t90');await A.click('text=Importer les articles');await A.waitForTimeout(500);console.log('articles',await A.locator('.pr').count(),'fourn',Object.keys(store).filter(k=>k.startsWith('fourn')).length);
await A.evaluate(()=>location.hash='accueil');await A.waitForTimeout(150);await A.click('[data-a=preparer] >> nth=0');await A.waitForSelector('[name=prevue]');await A.click('dialog button:has-text("Marquer")');await A.waitForTimeout(150);
await B.evaluate(()=>location.hash='commandes');await B.waitForTimeout(150);await B.click('.cd');await B.click('text=Enregistrer la réception');await B.waitForTimeout(200);console.log('commande',await B.textContent('.cd .et'));
await A.evaluate(()=>location.hash='equipe');await A.waitForTimeout(200);console.log(await A.evaluate(()=>document.querySelectorAll('main b,main i:not(.en)').length),'balises injectées');
await A.reload();await A.waitForSelector('nav:not([hidden])');await A.evaluate(()=>location.hash='');await A.waitForTimeout(150);if(!await A.locator('.pr').count())throw Error('accueil attendu : articles');await A.click('.pr .es button >> nth=0');if(!/Adresse|En stock/.test(await A.textContent('#apercu')))throw Error('sortie directe');console.log('session gardée après rechargement');console.log('erreurs',errs);await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
