window.__TEST_RENDU=true;
window.__go=m=>{const R={onSnapshot:()=>()=>{},get:async()=>({exists:false,docs:[]}),doc:()=>R,set:async()=>{},update:async()=>{},delete:async()=>{}};S.db={doc:()=>R,collection:()=>R};
document.getElementById("logout").hidden=false;S.fiches=demoData();S.equipes=demoEquipes();S.loaded=true;
const k=Object.keys(S.fiches).filter(f=>groupOf(S.fiches[f])==="U19");S.seances={s1:{groupe:"U19",date:today(),type:"Entraînement",heure:"19:00",dit:{[k[0]]:true,[k[1]]:false}}};
S.inscriptions={u9:{nom:"Reda BENALI",email:"reda@exemple.fr",groupe:"U19",poste:"Ailier droit"}};S.coachs={me:{nom:"Nico",email:"n@x"}};S.me="me";
if(m==="login"){S.loginMode="up";S.signGroupe="U10";__cb(null);return;}
if(m==="login19"){S.loginMode="up";S.signGroupe="U19";__cb(null);return;}
if(m==="p10"){const k10=Object.keys(S.fiches).filter(f=>groupOf(S.fiches[f])==="U10");S.me=k10[0];S.myFiche=S.fiches[k10[0]];S.psub="fiche";render();return;}
if(m==="jradar"){const f=S.fiches[k[0]];S.autos[k[0]]=[{id:"a1",date:"2026-11-06",type:"Semaine",crit:{int:3,app:5,qtec:4,info:5,att:5}},{id:"a2",date:"2026-11-07",type:"Match",crit:{role:4,tac:4,imp:3,ment:4,vol:5}}];}if(m==="eq"||m==="jeq"){S.champ={equipe:"USM ENDOUME CATALANS",titre:"U19 D2 · Poule A",majAt:"2026-11-10",classement:[{rang:1,t:"AS GEMENOS",pts:16,j:6,v:5,n:1,d:0,bp:18,bc:5},{rang:2,t:"USM ENDOUME CATALANS",pts:13,j:6,v:4,n:1,d:1,bp:14,bc:7},{rang:3,t:"SIMIANE",pts:10,j:6,v:3,n:1,d:2,bp:10,bc:9}],matchs:[{j:6,date:"2026-11-07",h:"USM ENDOUME CATALANS",a:"SIMIANE",score:[2,1]},{j:7,date:"2026-11-14",heure:"15:00",h:"AS GEMENOS",a:"USM ENDOUME CATALANS"}]};const E=S.equipes.U19;E.hommes=[...(E.hommes||[]),{date:"2026-11-08",fid:"ex3",nom:"Joueur exemple C",titre:"J6 · St Julien – Endoume"}];}if(m==="dash"){let i=0;for(const [fid,f] of Object.entries(S.fiches)){if(groupOf(f)!=="U19"||!f.notes||!f.notes.length)continue;const n=f.notes[f.notes.length-1];const c={};for(const k of Object.keys(n.crit||{}))c[k]=Math.max(1,Math.min(5,n.crit[k]+(i%3===0?2:i%3===1?1:0)));f.notesAdj=[{id:"x"+i,date:n.date,type:n.type,crit:c,par:"seb",parNom:"Sébastien"}];if(++i>5)break;}}if(m==="jauto"){const f=S.fiches[k[0]];f.notes=[{id:"n1",date:"2026-11-03",type:"Entraînement",crit:{int:3,app:4,qtec:3,info:3,att:4}},{id:"n2",date:"2026-11-05",type:"Entraînement",crit:{int:4,app:4,qtec:3,info:2,att:4}},{id:"n3",date:"2026-11-07",type:"Match",crit:{role:3,tac:3,imp:4,ment:3,vol:3}},{id:"n4",date:"2026-11-10",type:"Entraînement",crit:{int:4,app:3,qtec:3,info:3,att:4}}];S.autos[k[0]]=[];}
if(m==="jacc"){S.me=k[0];S.myFiche=S.fiches[k[0]];S.psub="accueil";render();return;}
if(m==="jferme"){S.admin=false;S.me="gb-x";S.ferme=true;S.myFiche=null;render();return;}
if(m==="jradar"){S.me=k[0];S.myFiche=S.fiches[k[0]];S.psub="fiche";render();return;}
if(m.startsWith("j")){S.me=k[0];S.myFiche=S.fiches[k[0]];S.psub=m==="jeq"?"equipe":"fiche";render();return;}
S.admin=true;S.demo=true;
if(m==="list")S.sub="joueurs"; if(m==="pres")S.sub="presences"; if(m==="eq")S.sub="equipe"; if(m==="acces"){S.sub="acces";S.demo=false;}
if(m==="list"||m==="saisie"||m.startsWith("saisie")||m==="pres"||m==="eq"||m==="acces")S.dash=false;if(m==="saisie"){S.view="saisie";S.saisie={date:today(),type:"Entraînement",rows:Object.fromEntries(k.map(x=>[x,{present:true,crit:{},com:""}])),msg:""};}
if(m==="saisieenr"){S.view="saisie";S.saisie={date:today(),type:"Entraînement",rows:Object.fromEntries(k.map(x=>[x,{present:true,st:"p",crit:{int:4,app:3},com:"test"}])),msg:""};render();setTimeout(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.textContent==="Enregistrer la séance");if(b)b.click();else throw new Error("bouton Enregistrer introuvable");},300);return;}
render();};
setTimeout(()=>__go(location.hash.slice(1)),50);
