'use strict';
/* ================= TACTICS: team instructions, role suitability, tactical comfort =================
   Everything here is deterministic (no random draws), so online games stay in sync. */

/* ---- mentality (5 steps) ---- */
var MENT=[['vdef','Park the bus'],['def','Defensive'],['bal','Balanced'],['att','Attacking'],['vatt','All-out attack']];
var MENTMOD={vdef:{att:-6,mid:-1,def:5.5,pace:.9},def:{att:-3,def:3,pace:.96},bal:{},att:{att:2.5,def:-3,pace:1.03},vatt:{att:5,mid:.5,def:-6.5,pace:1.07}};
function mentName(k){for(var i=0;i<MENT.length;i++)if(MENT[i][0]===k)return MENT[i][1];return 'Balanced';}

/* ---- team instructions: [key, label, [[value,label,hint],...]] - the middle value is the neutral default ---- */
var TAC_OPTS=[
 ['press','Pressing',[['low','Low block','+defence, less midfield and attack'],['mid','Mid block','Neutral'],['high','High press','+midfield and attack, -defence, tires players']]],
 ['line','Defensive line',[['deep','Deep','+defence, -attack'],['std','Standard','Neutral'],['high','High','+midfield and attack, -defence, exposed to direct play']]],
 ['width','Width',[['narrow','Narrow','+midfield, best with CAMs and two strikers'],['std','Balanced','Neutral'],['wide','Wide','+attack with wingers, -midfield, helps break down low blocks']]],
 ['tempo','Tempo',[['slow','Patient','+midfield, -attack, fewer chances for both sides'],['std','Normal','Neutral'],['fast','Fast','+attack, -midfield, more chances for both sides']]],
 ['pass','Passing',[['short','Short','+midfield (better with good passers)'],['mixed','Mixed','Neutral'],['direct','Direct','+attack, -midfield (better with a target man), beats high lines']]],
 ['tack','Tackling',[['stay','Stay on feet','Fewer cards, slightly weaker defence'],['std','Normal','Neutral'],['hard','Get stuck in','+defence, more cards']]]
];
var TAC_DEF={press:'mid',line:'std',width:'std',tempo:'std',pass:'mixed',tack:'std'};
function tacOf(lu){var t=(lu&&lu.tac)||{},o={};TAC_OPTS.forEach(function(q){var k=q[0],v=t[k];o[k]=q[2].some(function(x){return x[0]===v;})?v:TAC_DEF[k];});return o;}
function tacLabel(k,v){var q=TAC_OPTS.filter(function(x){return x[0]===k;})[0];if(!q)return v;var o=q[2].filter(function(x){return x[0]===v;})[0];return o?o[1]:v;}

/* a friend's club in an online room is managed by a person: never give it a computer style */
function humanClub(c){return !!(c&&typeof MP!=='undefined'&&MP.on&&G&&G.mp&&MP.isFriendClub&&MP.isFriendClub(c.id));}
function clubTac(c){return humanClub(c)?tacOf({}):aiTac(c);}
/* AI clubs get a fixed style from their reputation and a hash of their id */
function aiTac(c){
 var h=hash('style|'+c.id),rep=c.rep||60,strong=rep>=80,weak=rep<62;
 var press=strong?(h%4===0?'mid':'high'):weak?(h%3===0?'mid':'low'):['mid','mid','high','low'][h%4];
 var line=press==='high'?'high':press==='low'?'deep':'std';
 var width=['std','wide','narrow','std'][(h>>>3)%4];
 var tempo=['std','fast','std','slow'][(h>>>6)%4];
 var pass=strong?'short':['mixed','direct','mixed','short'][(h>>>9)%4];
 var tack=['std','std','hard','stay'][(h>>>12)%4];
 return {press:press,line:line,width:width,tempo:tempo,pass:pass,tack:tack};
}

/* ---- role suitability: attribute weights per role (outfield: PAC SHO PAS DRI DEF PHY; GK: DIV HAN KIC REF SPD POS) ---- */
var ATTW={
 GK:{gk:[.25,.2,.05,.3,0,.2],sw:[.1,.1,.35,.15,.2,.1]},
 CB:{cb:[.1,0,.05,0,.6,.25],bp:[.05,0,.35,.1,.4,.1],st:[.05,0,0,0,.55,.4]},
 LB:{fb:[.25,0,.15,.1,.4,.1],wb:[.35,.05,.2,.25,.1,.05],ib:[.1,0,.4,.15,.3,.05],df:[.15,0,.05,0,.6,.2]},
 CDM:{hold:[.05,0,.25,.05,.45,.2],dlp:[0,.05,.55,.15,.2,.05],anc:[0,0,.1,0,.6,.3],b2b:[.15,.05,.15,.05,.35,.25]},
 CM:{cm:[.1,.1,.4,.2,.1,.1],b2b:[.2,.15,.2,.1,.15,.2],pm:[0,.05,.6,.25,.05,.05],dm:[.05,0,.25,.05,.45,.2],am:[.05,.25,.35,.3,0,.05]},
 CAM:{cam:[.1,.3,.3,.3,0,0],pm:[0,.1,.55,.3,0,.05],sh:[.2,.5,.05,.2,0,.05],hw:[.25,.2,.2,.35,0,0]},
 LW:{w:[.35,.2,.15,.3,0,0],if:[.25,.4,.05,.3,0,0],pw:[.1,.1,.45,.35,0,0],wm:[.2,.05,.3,.2,.15,.1],tw:[.45,.05,.3,.2,0,0]},
 ST:{af:[.25,.45,.05,.2,0,.05],po:[.15,.65,0,.15,0,.05],tm:[0,.4,.1,.05,0,.45],f9:[.05,.2,.4,.35,0,0],dlf:[.05,.3,.3,.15,0,.2],pf:[.25,.3,0,.1,.1,.25]}
};
ATTW.RB=ATTW.LB;ATTW.RW=ATTW.LW;
/* how much better or worse a player is in this role than in the slot's standard role.
   Compares his attribute profile with a typical player of that slot, so a CM used as a deep-lying
   playmaker in a CDM slot loses less than one used as an anchor, and a natural winger suits wing-back. */
function roleAdj(p,slot,role){
 var t=ATTW[slot];if(!t||!role||!p||!p.o)return 0;
 var w=t[role],keys=Object.keys(t),w0=t[keys[0]];if(!w||role===keys[0])return 0;
 var base=OFFS[slot]||[0,0,0,0,0,0],d=0;
 for(var i=0;i<6;i++)d+=(w[i]-w0[i])*((p.o[i]||0)-base[i]);
 return clamp(d*0.6,-5,5);
}

/* ---- tactical comfort: how used the club is to its formation and instructions (0-100) ---- */
function fmSim(a,b){
 if(a===b)return 1;var A=FORM[a],B=FORM[b];if(!A||!B)return 0;
 var cnt={},n=0;A.forEach(function(s){cnt[s]=(cnt[s]||0)+1;});B.forEach(function(s){if(cnt[s]>0){cnt[s]--;n++;}});
 return n/11;
}
function tfDefault(k,v){return v===TAC_DEF[k]?80:45;}
function ensureFam(c){
 if(!c||c.fam)return;
 c.fam={};c.fam[c.fm||'4-3-3']=85;
 if(G&&c.id===G.user&&G.lineup&&G.lineup.fm&&!c.fam[G.lineup.fm])c.fam[G.lineup.fm]=85;
 c.tf={};
 if(!(G&&c.id===G.user)&&!humanClub(c)){var t=aiTac(c);Object.keys(t).forEach(function(k){c.tf[k+':'+t[k]]=85;});}
}
function famOf(c,fm){
 if(c.cmfFm!=null)return c.cmfFm;
 ensureFam(c);var best=c.fam[fm]||0;
 Object.keys(c.fam).forEach(function(k){if(k!==fm&&FORM[k])best=Math.max(best,c.fam[k]*Math.pow(fmSim(k,fm),2));});
 return Math.round(Math.max(25,Math.min(100,best)));
}
function tacFam(c,tac){
 if(c.cmfTac!=null)return c.cmfTac;
 ensureFam(c);var t=tacOf({tac:tac}),s=0;
 TAC_OPTS.forEach(function(q){var k=q[0],v=t[k],f=c.tf[k+':'+v];s+=f!=null?f:tfDefault(k,v);});
 return Math.round(s/TAC_OPTS.length);
}
function comfortOf(c,lu){return Math.round(0.6*famOf(c,lu.fm)+0.4*tacFam(c,lu.tac));}
/* after each match the shape and instructions used get more familiar; unused ones fade slowly */
function learnTactics(c,fm,tac,mult){
 if(!c||!FORM[fm]||c.cmfFm!=null)return;ensureFam(c);mult=mult||1;
 var cur=c.fam[fm]!=null?c.fam[fm]:famOf(c,fm);
 Object.keys(c.fam).forEach(function(k){if(k!==fm)c.fam[k]=Math.max(20,c.fam[k]-0.5);});
 c.fam[fm]=Math.min(100,cur+(100-cur)*0.035*mult);
 var t=tacOf({tac:tac});
 TAC_OPTS.forEach(function(q){var k=q[0];q[2].forEach(function(o){var key=k+':'+o[0],d=tfDefault(k,o[0]),f=c.tf[key]!=null?c.tf[key]:d;
  if(o[0]===t[k])f=Math.min(100,f+(100-f)*0.045*mult);else if(f>d)f=Math.max(d,f-0.4);
  if(f!==d||c.tf[key]!=null)c.tf[key]=Math.round(f*10)/10;});});
}

/* ---- applying tactics to team ratings ---- */
function countSlots(sl,list){var n=0;sl.forEach(function(s){if(list.indexOf(s)>=0)n++;});return n;}
function applyTactics(r,c,lu){
 var sl=FORM[lu.fm]||FORM['4-3-3'],t=tacOf(lu),m=MENTMOD[lu.ment||'bal']||{},pace=m.pace||1,card=1,fat=0;
 function add(a,mi,d){r.att+=a;r.mid+=mi;r.def+=d;}
 add(m.att||0,m.mid||0,m.def||0);
 if(t.press==='low'){add(-1,-1,1.5);pace*=.97;fat-=1;}else if(t.press==='high'){add(.5,2,-1.5);pace*=1.02;fat+=4;}
 if(t.line==='deep'){add(-1.5,0,1.5);pace*=.97;}else if(t.line==='high'){add(1,.5,-1.5);pace*=1.02;}
 if(t.press==='high'&&t.line==='high')add(0,.5,0);else if(t.press==='low'&&t.line==='deep')add(0,0,.5);
 else if((t.press==='high'&&t.line==='deep')||(t.press==='low'&&t.line==='high'))add(0,0,-1);
 var wingers=countSlots(sl,['LW','RW']),central=countSlots(sl,['CAM','ST']);
 if(t.width==='wide'){add(.6*wingers,-1,-.2);}else if(t.width==='narrow'){add(central>=3?-.2:-1,1,0);}
 if(t.tempo==='slow'){add(-1,1.5,0);pace*=.93;}else if(t.tempo==='fast'){add(1.5,-2.5,0);pace*=1.06;}
 if(t.pass==='short'||t.pass==='direct'){
  var pas=0,n=0,tm=0;
  lu.xi.forEach(function(id,i){var p=id&&G.players[id];if(!p||sl[i]==='GK'||!p.o)return;pas+=p.o[2]-(OFFS[sl[i]]||[0,0,0])[2];n++;if(sl[i]==='ST'&&lu.roles&&lu.roles[i]==='tm')tm=1;});
  pas=n?pas/n:0;
  if(t.pass==='short')add(-.6,clamp(1+pas*.15,.3,2),0);else add(1+(tm?.7:0),-1.5,0);
 }
 if(t.tack==='hard'){add(0,0,.6);card=1.35;}else if(t.tack==='stay'){add(0,0,-.4);card=.7;}
 var cmf=comfortOf(c,lu),d=(cmf-75)*0.07;add(d,d,d);
 r.pace=pace;r.card=card;r.fat=fat;r.cmf=cmf;r.tac=t;
 return r;
}
/* style against style: direct/fast play exploits a high line, low blocks frustrate short-passing teams */
function tacMatchup(r,t,ot){
 if(!t||!ot)return;
 if(ot.line==='high'&&(t.pass==='direct'||t.tempo==='fast'))r.att+=1.5;
 if(ot.press==='low'&&ot.line==='deep'&&t.pass==='short'&&t.width!=='wide')r.att-=1;
 if(ot.press==='high'&&t.pass==='direct')r.mid+=.5;
}
function tacSummary(r){return 'ATT '+Math.round(r.att)+' · MID '+Math.round(r.mid)+' · DEF '+Math.round(r.def);}
