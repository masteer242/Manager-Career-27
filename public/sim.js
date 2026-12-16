'use strict';
/* ================= SIM: matches, season, training, growth ================= */
var CUPW=[3,8,13,18,24,30,36,42,45];
var EUW=[9,17,25,33,41];
var EURL=['ENG1','ESP1','GER1','ITA1','FRA1','NED1','POR1','BEL1','SCO1','TUR1','AUT1','SUI1','GRE1','DEN1','CZE1','UKR1','NOR1','SWE1','POL1','CRO1','SRB1'];
var CUPRN=['Round 1','Round 2','Round 3','Round 4','Round of 16','Quarter-finals','Semi-finals','Final'];
function pow2down(n){var p=1;while(p*2<=n)p*=2;return p;}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(R()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function poisson(l){var L=Math.exp(-l),k=0,p=1;do{k++;p*=R();}while(p>L);return k-1;}

function rrFixtures(ids){
 var t=ids.slice();if(t.length%2)t.push(null);var n=t.length,rounds=[];
 for(var r=0;r<n-1;r++){var m=[];for(var i=0;i<n/2;i++){var a=t[i],b=t[n-1-i];if(a&&b)m.push(r%2?[b,a]:[a,b]);}rounds.push(m);t.splice(1,0,t.pop());}
 var back=rounds.map(function(rd){return rd.map(function(x){return [x[1],x[0]];});});
 shuffle(rounds);
 return rounds.concat(back);
}
function blankRow(){return {p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0};}
function setupSeason(){
 G.fix={};G.lw={};G.tab={};G.cups={};G.eu={ucl:null,uel:null};G.res=[];G.pos={};
 Object.keys(G.leagues).forEach(function(lid){
  var ids=G.leagues[lid].ids,R_=rrFixtures(ids),n=R_.length;
  G.fix[lid]=R_;G.lw[lid]=R_.map(function(_,r){return 1+Math.floor(r*45/Math.max(1,n-1));});
  var t={};ids.forEach(function(id){t[id]=blankRow();});G.tab[lid]=t;
 });
 var groups={};
 Object.keys(G.clubs).forEach(function(id){var c=G.clubs[id],k=LG[c.lg].cup;if(!k)return;(groups[k]=groups[k]||[]).push(id);});
 Object.keys(groups).forEach(function(k){
  var teams=groups[k],P=1;while(P<teams.length)P*=2;var nr=Math.log2(P);
  G.cups[k]={k:k,nm:CUPS[k]||(LG[G.clubs[teams[0]].lg].c+' Cup'),alive:teams.slice(),rnd:0,nr:nr,wk:CUPW.slice(CUPW.length-nr),done:false,champ:null,log:[]};
  G.cups[k].dr=drawRound(G.cups[k].alive);
 });
 setupEurope();
 G.cl=null;
 G.mon=0;
}
function setupEurope(){
 /* Places are earned by league finish. When there are more qualifiers than places, the cut is made by
    league strength (LG.r) and then finishing position, never by club reputation, so a promoted
    small club that wins its league always gets in. Reputation is only used to seed the pots. */
 var ucl=[],uel=[],seen={},extra=[];
 var key=function(lid,pos){return {lid:lid,r:LG[lid].r||0,pos:pos};};
 var byPrio=function(a,b){return b.r-a.r||a.pos-b.pos||(a.lid<b.lid?-1:a.lid>b.lid?1:0);};
 EURL.forEach(function(lid){
  var l=LG[lid];if(!l||!G.leagues[lid])return;
  var ids=G.leagues[lid].ids.slice();
  var rk=G.lastRank&&G.lastRank[lid]?G.lastRank[lid]:ids.slice().sort(function(a,b){return G.clubs[b].rep-G.clubs[a].rep;});
  var u=l.ucl||1,e=u>=3?2:1;
  rk.forEach(function(id,i){var k=key(lid,i);k.id=id;if(i<u)ucl.push(k);else if(i<u+e)uel.push(k);else if(i<u+e+2)extra.push(k);});
 });
 ucl.sort(byPrio);uel.sort(byPrio);extra.sort(byPrio);
 var left=ucl.slice(32);ucl=ucl.slice(0,32);
 /* Champions League drop-outs go straight into the Europa League, ahead of its own qualifiers */
 uel=left.concat(uel);
 var size=uel.length>16?32:uel.length>8?16:8;
 uel=uel.slice(0,size);
 for(var x=0;uel.length<size&&x<extra.length;x++)uel.push(extra[x]);
 var ids=function(arr){return arr.map(function(k){seen[k.id]=1;return k.id;});};
 var seed=function(a,b){return G.clubs[b].rep-G.clubs[a].rep||(a<b?-1:a>b?1:0);};
 ucl=ids(ucl).sort(seed);uel=ids(uel).sort(seed);
 Object.keys(G.clubs).forEach(function(id){G.clubs[id].cl=0;G.clubs[id].eu=0;});
 ucl.forEach(function(id){G.clubs[id].cl=1;});uel.forEach(function(id){G.clubs[id].eu=1;});
 G.eu.ucl=mkEuComp('Champions League',ucl);
 G.eu.uel=mkEuComp('Europa League',uel);
}
var EU_GW=[7,10,13,17,21,24],EU_KW=[[28,30],[33,35],[38,40]],EU_FW=44;
function mkEuComp(nm,ids){
 var n=ids.length,ng=n/4,pots=[],groups=[],g,k;
 for(k=0;k<4;k++)pots.push(shuffle(ids.slice(k*ng,(k+1)*ng)));
 for(g=0;g<ng;g++)groups.push([pots[0][g],pots[1][g],pots[2][g],pots[3][g]]);
 var gt={};ids.forEach(function(id){gt[id]=blankRow();});
 var qual=2*ng,names=qual>=16?['Round of 16','Quarter-finals','Semi-finals','Final']:qual===8?['Quarter-finals','Semi-finals','Final']:['Semi-finals','Final'];
 var stages=['Group stage'].concat(names),sched=[];
 for(k=0;k<6;k++)sched.push({w:EU_GW[k],k:'g',i:k});
 var kw=EU_KW.slice(EU_KW.length-(names.length-1));
 for(k=1;k<names.length;k++){sched.push({w:kw[k-1][0],k:'l',s:k,l:1});sched.push({w:kw[k-1][1],k:'l',s:k,l:2});}
 sched.push({w:EU_FW,k:'f',s:names.length});
 return {nm:nm,all:ids.slice(),alive:ids.slice(),groups:groups,gt:gt,gfix:groups.map(function(gr){return rrFixtures(gr);}),
  stages:stages,sched:sched,i:0,ties:[],hist:[],champ:null,rnd:0};
}
function euRn(comp,idx){return comp.stages[Math.max(0,Math.min(idx,comp.stages.length-1))];}
function euGroupOf(E,id){for(var g=0;g<E.groups.length;g++)if(E.groups[g].indexOf(id)>=0)return g;return -1;}
function euTable(E,g){return E.groups[g].slice().sort(function(a,b){var x=E.gt[a],y=E.gt[b];return y.pts-x.pts||(y.gf-y.ga)-(x.gf-x.ga)||y.gf-x.gf||C(b).rep-C(a).rep;});}
function euDrawKO(E,stage,fromGroups){
 var ties=[],i;
 if(fromGroups){
  var W=[],Rr=[];E.groups.forEach(function(_,g){var t=euTable(E,g);W.push(t[0]);Rr.push(t[1]);});
  var ok=false,tries=0;
  while(!ok&&tries++<200){shuffle(Rr);ok=true;for(i=0;i<W.length;i++)if(euGroupOf(E,W[i])===euGroupOf(E,Rr[i])){ok=false;break;}}
  for(i=0;i<W.length;i++)ties.push({h:Rr[i],a:W[i],r:[null,null]});
 }else{
  var al=shuffle(E.alive.slice());for(i=0;i+1<al.length;i+=2)ties.push({h:al[i],a:al[i+1],r:[null,null]});
 }
 E.ties=ties;E.stageNow=stage;
 if(ties.some(function(t){return t.h===G.user||t.a===G.user;}))addNews('eu',E.nm+' '+E.stages[stage]+' draw: '+ties.filter(function(t){return t.h===G.user||t.a===G.user;}).map(function(t){return C(t.h).nm+' v '+C(t.a).nm;}).join(', '));
}
function stepEuro(E,key,userRes){
 var ev=E.sched[E.i];if(!ev)return;E.i++;
 var big=function(res){return C(res.h).rep>82||C(res.a).rep>82;};
 if(ev.k==='g'){
  E.gfix.forEach(function(gf,gi){gf[ev.i].forEach(function(pr){
   var res=playMatch(C(pr[0]),C(pr[1]),{ko:1});applyMatch(res,'ko');
   var H=E.gt[pr[0]],A=E.gt[pr[1]];H.p++;A.p++;H.gf+=res.gh;H.ga+=res.ga;A.gf+=res.ga;A.ga+=res.gh;
   if(res.gh>res.ga){H.w++;A.l++;H.pts+=3;}else if(res.gh<res.ga){A.w++;H.l++;A.pts+=3;}else{H.d++;A.d++;H.pts++;A.pts++;}
   if(pr[0]===G.user||pr[1]===G.user)userRes.push({comp:E.nm+' · Group stage, matchday '+(ev.i+1),res:res,t:key,idx:0});
   else if(big(res)&&(MP.on?hash(pr[0]+pr[1]+tAbs())%2===0:R()<0.5))quiet(function(){addNews('eu',E.nm+' MD'+(ev.i+1)+': '+C(pr[0]).nm+' '+res.gh+'-'+res.ga+' '+C(pr[1]).nm);});
  });});
  if(ev.i===5){
   var q=[];E.groups.forEach(function(_,g){var t=euTable(E,g);q.push(t[0],t[1]);});
   E.alive=q;E.rnd=1;
   addNews('eu',E.nm+' group stage over: '+C(q[0]).nm+' and '+(q.length-1)+' others reach the '+E.stages[1]+'.');
   euDrawKO(E,1,true);
  }
 }else if(ev.k==='l'){
  E.ties.forEach(function(t){
   var h=ev.l===1?t.h:t.a,a=ev.l===1?t.a:t.h;
   var res=playMatch(C(h),C(a),{ko:1});applyMatch(res,'ko');
   t.r[ev.l-1]=ev.l===1?[res.gh,res.ga]:[res.ga,res.gh];
   var dec=null,pens=null,txt='';
   if(ev.l===2){
    var hg=t.r[0][0]+t.r[1][0],ag=t.r[0][1]+t.r[1][1];
    if(hg!==ag)dec=hg>ag?t.h:t.a;
    else{dec=spDecide(res,h,a,'e');pens=dec===h?'h':'a';res.pens=pens;t.pens=1;}
    t.w=dec;t.agg=hg+'-'+ag;
   }
   if(t.h===G.user||t.a===G.user){
    var me=G.user,mine=ev.l===2?(t.w===me):null;
    var u={comp:E.nm+' · '+E.stages[ev.s]+' (leg '+ev.l+' of 2)',res:res,t:key,idx:ev.s};
    if(ev.l===1)u.agg='First leg - second leg to come';
    else{u.agg='Aggregate '+t.agg+(t.pens?' (pens)':'')+' · '+(mine?'You go through!':'You are knocked out');if(pens){u.pens=pens;u.w=t.w;}}
    userRes.push(u);
   }else if(ev.l===2&&(big(res)||E.stages[ev.s]!=='Round of 16'))addNews('eu',E.nm+' '+E.stages[ev.s]+': '+C(t.h).nm+' '+t.agg+' '+C(t.a).nm+' on aggregate'+(t.pens?' (pens)':'')+' - '+C(t.w).nm+' through');
  });
  if(ev.l===2){
   E.alive=E.ties.map(function(t){return t.w;});E.hist.push({s:ev.s,ties:E.ties});E.rnd=ev.s+1;
   euDrawKO(E,ev.s+1,false);
  }
 }else{
  var t=E.ties[0],r=knock(t.h,t.a,true);E.champ=r.w;E.alive=[r.w];t.w=r.w;t.agg=r.res.gh+'-'+r.res.ga;if(r.res.pens)t.pens=1;E.hist.push({s:ev.s,ties:E.ties});
  if(t.h===G.user||t.a===G.user)userRes.push({comp:E.nm+' · Final',res:r.res,t:key,w:r.w,pens:r.res.pens,idx:ev.s});
  addNews('eu',C(r.w).nm+' win the '+E.nm+'! Final: '+C(t.h).nm+' '+r.res.gh+'-'+r.res.ga+' '+C(t.a).nm+(r.res.pens?' (pens)':''));
 }
}

/* ---------- match sim ---------- */
var BENCH_N=9;  /* substitutes named for each match */
var GW={ST:1.0,LW:.62,RW:.62,CAM:.55,CM:.22,CDM:.1,LB:.1,RB:.1,CB:.07,GK:0};
function lineupFor(c,isUser,wk){
 if(G.fx&&G.fx[c.id])return G.fx[c.id];
 if(isUser&&G.lineup){
  var L=G.lineup;
  if(L.auto){L.fm=c.fm;}
  var xi=L.xi.slice(),used={};
  if(L.auto){var ex={};Object.keys(G.benchNext||{}).forEach(function(k){ex[k]=1;});xi=autoXI(c,L.fm,ex,L.roles);}
  Object.keys(G.forceStart||{}).forEach(function(fid){var fp=G.players[fid];if(!fp||fp.club!==c.id||!avail(fp)||xi.indexOf(fid)>=0)return;
   var slots2=FORM[L.fm],bi=-1,bv=-99;xi.forEach(function(id,i){var q=id&&G.players[id];if(!q)return;var v=-posPen(fp,slots2[i])-(q.ovr>fp.ovr+6?5:0);if(slots2[i]!=='GK'&&v>bv){bv=v;bi=i;}});if(bi>=0)xi[bi]=fid;});
  var res=[];
  var fixed=xi.map(function(id){var p=id&&G.players[id];return p&&p.club===c.id&&avail(p)&&!used[id]&&(used[id]=1)?id:null;});
  var sl=FORM[L.fm];
  fixed=fixed.map(function(id,i){if(id)return id;var cand=autoXI(c,L.fm,used,L.roles)[i];if(cand)used[cand]=1;return cand;});
  var bench=(L.bench||[]).filter(function(id){var p=G.players[id];return p&&p.club===c.id&&avail(p)&&!used[id];});
  bench=bench.slice(0,BENCH_N);
  if(bench.length<BENCH_N){var ab=autoBench(c,fixed,BENCH_N);ab.forEach(function(id){if(bench.length<BENCH_N&&bench.indexOf(id)<0)bench.push(id);});}
  return {xi:fixed,bench:bench,fm:L.fm,ment:L.ment||'bal',roles:(L.roles||[]).slice(),tac:tacOf(L),sp:Object.assign({},L.sp||{})};
 }
 var fm=c.fm||'4-3-3',x=autoXI(c,fm);
 return {xi:x,bench:autoBench(c,x,BENCH_N),fm:fm,ment:'bal',tac:clubTac(c)};
}
function teamR(c,lu,effsO){
 var sl=FORM[lu.fm],effs=effsO||lu.xi.map(function(id,i){return id?eff(G.players[id],sl[i],c,lu.roles&&lu.roles[i]):25;});
 var r=teamRatings(effs,sl,lu.roles);
 var t=c.tr||{att:0,mid:0,def:0};
 r.att+=t.att;r.mid+=t.mid;r.def+=t.def;
 applyTactics(r,c,lu);
 return r;
}
function pickWeighted(items,wf){
 var tot=0,ws=items.map(function(x){var w=Math.max(0.0001,wf(x));tot+=w;return w;});
 var r=R()*tot;for(var i=0;i<items.length;i++){r-=ws[i];if(r<=0)return items[i];}return items[items.length-1];
}
/* ---- live matches: first half is played, the user can change things at half time, then the rest is played ---- */
var LIVEPRE=null;
/* match day: the other league games of the week are played when the day starts (for the live scores bar) and
   handed back here when stepWeek reaches them. Same seed and same squads, so online worlds stay identical. */
var MDPRE=null;
function liveSnap(ids){return ids.map(function(id){var p=G.players[id];return [p,p.inj,p.injN,p.ban,p.yc,p.injNew];});}
function liveRestore(sn){sn.forEach(function(k){var p=k[0];p.inj=k[1];p.injN=k[2];p.ban=k[3];p.yc=k[4];p.injNew=k[5];});}
function mutateFrom(evs){evs.forEach(function(e){var p=G.players[e.p];if(!p)return;
 if(e.t==='Y'){p.yc=(p.yc||0)+1;if(!e.sy&&p.yc%5===0)p.ban=(p.ban||0)+1;}
 else if(e.t==='R')p.ban=(p.ban||0)+(e.bn||0);
 else if(e.t==='I'){p.injNew=1;p.inj=e.iw;p.injN=e.in;}});}
function liveStart(f){
 var hc=C(f.h),ac=C(f.a),sn=liveSnap(hc.sq.concat(ac.sq).filter(function(id){return G.players[id];}));
 var A=playMatch0(hc,ac,{});
 liveRestore(sn);
 return {A:A,cur:A,h:f.h,a:f.a};
}
/* a change during the match (subs, shape, mentality, instructions, roles, a touchline shout) at minute ht.at:
   everything up to that minute is kept exactly, the rest is played again. Nothing is written to the players
   until the final whistle (liveFinish), so several changes in one match never count an injury or card twice. */
function liveChange(L,ht){
 var hc=C(L.h),ac=C(L.a),sn=liveSnap(hc.sq.concat(ac.sq).filter(function(id){return G.players[id];}));
 var o={A:L.cur,us:1,at:ht.at,subs:ht.subs,fm:ht.fm,ment:ht.ment,roles:ht.roles,tac:ht.tac,sh:ht.sh};
 var res;try{res=playMatch0(hc,ac,{ht:o});}finally{liveRestore(sn);}
 L.cur=res;return res;
}
function liveFinish(L){
 var res=L.cur||L.A;
 /* online, a computer club's injuries and cards from my match stay out of the shared world (as in playMatch) */
 mutateFrom(res.ev.filter(function(e){return !(MP.on&&G.mp)||e.c===G.user;}));
 LIVEPRE={h:L.h,a:L.a,res:res};
 return res;
}
function playMatch(hc,ac,o){
 o=o||{};
 if(LIVEPRE&&(!o.ko||LIVEPRE.ko)&&LIVEPRE.h===hc.id&&LIVEPRE.a===ac.id){var pr=LIVEPRE.res;LIVEPRE=null;return pr;}
 if(MDPRE&&!o.ko&&!o.ghost){var mk=hc.id+'|'+ac.id,mp_=MDPRE[mk];if(mp_){delete MDPRE[mk];mutateFrom(mp_.ev);return mp_;}}
 if(MP.on&&G.mp&&!o.ghost){
  var hx=MP.h2h(hc,ac,o);if(hx)return hx;
  var hh=MP.isHumanId(hc.id),ah=MP.isHumanId(ac.id);
  if(hh!==ah){var aic=hh?ac:hc,keep=aic.sq.map(function(id){var q=G.players[id];return q?[q,q.inj,q.injN,q.ban,q.yc]:null;});
   var rr=playMatch0(hc,ac,o);keep.forEach(function(k){if(k){k[0].inj=k[1];k[0].injN=k[2];k[0].ban=k[3];k[0].yc=k[4];}});return rr;}
 }
 return playMatch0(hc,ac,o);
}
function playMatch0(hc,ac,o){
 o=o||{};
 var hu=hc.id===G.user,au=ac.id===G.user;
 var HT=o.ht,M=HT?Math.max(1,Math.min(88,HT.at||45)):0,FR=(90-M)/90;   /* re-simulated from minute M: FR of the game is left */
 var hl=lineupFor(hc,hu),al=lineupFor(ac,au);
 if(HT){
  /* carry on from the match as it stands (it may already have been changed earlier) */
  var luOf=function(k,xi,bn,fm0,l0){var sl=HT.A.S&&HT.A.S[k]&&HT.A.S[k].lu||{};return {xi:xi,bench:bn,fm:HT.A.fm2?HT.A.fm2[k]:fm0,ment:sl.ment||l0.ment,roles:sl.roles||l0.roles,tac:sl.tac||l0.tac,sp:sl.sp||l0.sp};};
  hl=luOf('h',HT.A.xh,HT.A.bh,HT.A.fh,hl);al=luOf('a',HT.A.xa,HT.A.ba,HT.A.fa,al);
 }
 if(!HT&&typeof wsMatchPrep==='function')wsMatchPrep(hc,ac,hl,al);   /* worldset.js: computer clubs set up to frustrate strong human teams */
 var neutral=o.neutral;
 var ev=HT?HT.A.ev.filter(function(e){return e.m<=M;}):[],rat={},mins={},state={};
 function side(c,lu,cl){
  var slots=FORM[lu.fm],on=[];
  lu.xi.forEach(function(id,i){if(id)on.push({id:id,pos:slots[i],from:0,to:95,role:lu.roles&&lu.roles[i],si:i});});
  var s={c:c,lu:lu,on:on,bench:lu.bench.slice(),subs:0,out:{}};
  planSubs(s);return s;
 }
 /* second half after a half-time pause: first-half events are kept exactly, the rest is re-simulated */
 function htSide(k,c,lu){
  var Ao=HT.A.S[k],us=c.id===G.user&&HT.us,on=[],ids={};
  Ao.on.forEach(function(x){if(x.from<=M){on.push({id:x.id,pos:x.pos,from:x.from,to:x.to>M?95:x.to,sub:x.sub,po:x.po,role:x.role,si:x.si});ids[x.id]=1;}});
  var s={c:c,lu:{xi:lu.xi,bench:lu.bench,fm:lu.fm,ment:lu.ment,roles:lu.roles,tac:lu.tac,sp:lu.sp},on:on,bench:lu.bench.filter(function(id){return !ids[id];}),subs:0,out:{}};
  on.forEach(function(x){if(x.sub)s.subs++;});
  var userSubs=0;
  if(us){
   (HT.subs||[]).forEach(function(sb){
    var ent=on.filter(function(x){return x.id===sb.out&&x.to===95;})[0],bi=s.bench.indexOf(sb.in);
    if(!ent||bi<0||s.subs>=5)return;
    ent.to=M+1;s.bench.splice(bi,1);on.push({id:sb.in,pos:ent.pos,from:M+1,to:95,sub:1,po:ent.id,si:ent.si});s.subs++;userSubs++;
    ev.push({m:M+1,t:'S',c:c.id,p:sb.in,pn:G.players[sb.in].nm,po:ent.id,pon:G.players[ent.id].nm,txt:G.players[sb.in].nm+' replaces '+G.players[ent.id].nm});
   });
   if(HT.fm&&HT.fm!==lu.fm){
    var cur=on.filter(function(x){return x.to===95;}),sN=FORM[HT.fm],free=cur.slice();
    var ord=sN.map(function(p,i){return i;}).sort(function(a,b){return (sN[a]==='GK'?0:1)-(sN[b]==='GK'?0:1);});
    ord.forEach(function(i){if(!free.length)return;var best=free.slice().sort(function(a,b){return posPen(G.players[a.id],sN[i])-posPen(G.players[b.id],sN[i])||G.players[b.id].ovr-G.players[a.id].ovr;})[0];free.splice(free.indexOf(best),1);best.pos=sN[i];best.si=i;});
    s.lu.fm=HT.fm;s.lu.roles=[];
   }
   if(HT.ment)s.lu.ment=HT.ment;
   if(HT.tac)s.lu.tac=HT.tac;
   if(HT.roles&&(!HT.fm||HT.fm===lu.fm))s.lu.roles=HT.roles.slice();
   on.forEach(function(x){if(x.to===95)x.role=s.lu.roles&&s.lu.roles[x.si];});
  }
  if(!userSubs)planSubs(s);
  return s;
 }
 function ht11(s){var sl=FORM[s.lu.fm],e=[],i;for(i=0;i<11;i++)e.push(null);s.on.forEach(function(x){if(x.to===95&&x.si!=null)e[x.si]=eff(G.players[x.id],sl[x.si],s.c,x.role);});return e;}
 function planSubs(s){
  var on=s.on,bench=s.bench,c=s.c;
  var wants=[ri(55,68),ri(62,75),ri(70,82)];
  wants.forEach(function(mn){
   if(HT){if(mn<=M)mn=M+1+Math.floor((mn-55)/4);if(mn>88)return;}   /* re-simulated: only later changes */
   if(s.subs>=3||!bench.length)return;
   var cand=on.filter(function(x){return x.to===95&&x.pos!=='GK';});
   if(!cand.length)return;
   var out=cand.slice().sort(function(a,b){return (G.players[a.id].fit-G.players[b.id].fit)+(G.players[a.id].ovr-G.players[b.id].ovr)*0.4;})[ri(0,Math.min(2,cand.length-1))];
   var opts=bench.filter(function(id){return G.players[id].pos!=='GK';});if(!opts.length)return;
   var best=opts.slice().sort(function(a,b){return posPen(G.players[a],out.pos)-posPen(G.players[b],out.pos)||G.players[b].ovr-G.players[a].ovr;})[0];
   out.to=mn;bench.splice(bench.indexOf(best),1);on.push({id:best,pos:out.pos,from:mn,to:95,sub:1,po:out.id,si:out.si,role:out.role});s.subs++;
   ev.push({m:mn,t:'S',c:c.id,p:best,pn:G.players[best].nm,po:out.id,pon:G.players[out.id].nm,txt:G.players[best].nm+' replaces '+G.players[out.id].nm});
  });
 }
 var S=HT?{h:htSide('h',hc,hl),a:htSide('a',ac,al)}:{h:side(hc,hl),a:side(ac,al)};
 var hr=HT?teamR(hc,S.h.lu,ht11(S.h)):teamR(hc,hl),ar=HT?teamR(ac,S.a.lu,ht11(S.a)):teamR(ac,al);
 if(HT&&HT.us&&HT.sh){var ur=hu?hr:au?ar:null,sh=HT.sh;if(ur){ur.att+=sh.att||0;ur.mid+=sh.mid||0;ur.def+=sh.def||0;ur.card=(ur.card||1)*(sh.card||1);}}
 if(typeof wsMatchLift==='function')wsMatchLift(hc,ac,hr,ar);   /* worldset.js: opponents raise their game against people */
 var htac=hr.tac,atac=ar.tac;tacMatchup(hr,htac,atac);tacMatchup(ar,atac,htac);
 var pace=(hr.pace||1)*(ar.pace||1);
 var lh=1.16*Math.exp((hr.att-ar.def)/31+(hr.mid-ar.mid)/90)*(neutral?1:1.1);
 var la=1.16*Math.exp((ar.att-hr.def)/31+(ar.mid-hr.mid)/90)*(neutral?1:0.92);
 lh*=pace;la*=pace;
 lh*=SP_OPEN;la*=SP_OPEN;   /* setpieces.js: penalties and free kicks add their own goals */
 if(HT){lh*=FR;la*=FR;}
 function onAt(s,m){return s.on.filter(function(x){return x.from<=m&&x.to>m;});}
 /* injuries */
 ['h','a'].forEach(function(k){
  var s=S[k];s.on.slice().forEach(function(x){
   if(HT&&x.to<=M+1)return;
   var p=G.players[x.id];var pr=(HT?FR:1)*0.0085*p.ip*(1+(100-p.fit)/140)*(s.c.id===G.user?(G.train?G.train.injMul:1):1)*(1-(s.c.st.physio-1)*0.05);
   if(R()<pr){
    var m=ri(Math.max(HT?M+2:1,x.from+1),90);if(m>=x.to)return;
    var rem=x.to;x.to=m;p.injNew=1;
    var len=pickInj();ev.push({m:m,t:'I',c:s.c.id,p:p.id,pn:p.nm,len:len.w,iw:len.w,in:len.n,txt:p.nm+' goes off injured ('+len.n+')'});
    p.inj=len.w;p.injN=len.n;
    var opts=s.bench.filter(function(id){return G.players[id].pos!=='GK'||p.pos==='GK';});
    if(opts.length&&s.subs<5){var best=opts.slice().sort(function(a,b){return posPen(G.players[a],x.pos)-posPen(G.players[b],x.pos)||G.players[b].ovr-G.players[a].ovr;})[0];s.bench.splice(s.bench.indexOf(best),1);s.on.push({id:best,pos:x.pos,from:m,to:rem,sub:1,po:p.id,si:x.si,role:x.role});s.subs++;ev.push({m:m,t:'S',c:s.c.id,p:best,pn:G.players[best].nm,po:p.id,pon:p.nm,txt:G.players[best].nm+' replaces '+p.nm});}
   }
  });
 });
 /* cards (chronological: nobody is booked after going off, one red per player) */
 var redAt={h:null,a:null},sentOff={};
 var cardList=[];
 ['h','a'].forEach(function(k){
  var n=poisson((HT?1.7*FR:1.7)*((k==='h'?hr:ar).card||1));for(var q=0;q<n;q++)cardList.push({k:k,m:ri(HT?M+1:5,92),t:'Y'});
  if(R()<(HT?0.03*FR:0.03)*((k==='h'?hr:ar).card||1))cardList.push({k:k,m:ri(HT?M+1:10,90),t:'X'});
 });
 cardList.sort(function(x,y){return x.m-y.m;});
 var booked={};
 if(HT)ev.forEach(function(e){if(e.t==='Y'&&!e.sy)booked[e.p]=e.m;if(e.t==='R'){sentOff[e.p]=1;var kk=e.c===hc.id?'h':'a';if(redAt[kk]==null)redAt[kk]=e.m;}});
 cardList.forEach(function(cd){
  var k=cd.k,m=cd.m,pl=onAt(S[k],m).filter(function(z){return !sentOff[z.id];});
  if(cd.t==='X')pl=pl.filter(function(z){return z.pos!=='GK';});
  if(!pl.length)return;
  var x=cd.t==='X'?pick(pl):pickWeighted(pl,function(z){return (z.pos==='CB'||z.pos==='CDM'?1.6:z.pos==='GK'?0.15:1)*(booked[z.id]?0.25:1);}),p=G.players[x.id];
  var s_=S[k];
  function dismiss(txt,ban){
   ev.push({m:m,t:'R',c:s_.c.id,p:p.id,pn:p.nm,txt:txt,bn:ban});p.ban=(p.ban||0)+ban;sentOff[p.id]=1;x.to=Math.min(x.to,m);
   if(redAt[k]==null)redAt[k]=m;
   /* cancel any planned substitution of this player after the dismissal */
   for(var ei=ev.length-1;ei>=0;ei--){var e=ev[ei];if(e.t==='S'&&e.po===p.id&&e.m>=m){ev.splice(ei,1);var oi=s_.on.findIndex(function(o){return o.po===p.id&&o.from>=m;});if(oi>=0){var rid=s_.on[oi].id;s_.on.splice(oi,1);s_.bench.push(rid);s_.subs--;}}}
  }
  if(booked[p.id]&&m<=booked[p.id]){m=booked[p.id]+ri(1,5);if(m>94||m>=x.to)return;}
  if(cd.t==='X'){dismiss(p.nm+' sent off (straight red)',ri(1,3));return;}
  if(booked[p.id]){if(m<=booked[p.id]){m=booked[p.id]+ri(2,6);if(m>94)return;}ev.push({m:m,t:'Y',c:s_.c.id,p:p.id,pn:p.nm,txt:p.nm+' booked (second yellow)',sy:1});p.yc++;dismiss(p.nm+' sent off (second yellow)',1);}
  else{booked[p.id]=m;ev.push({m:m,t:'Y',c:s_.c.id,p:p.id,pn:p.nm,txt:p.nm+' booked'});p.yc++;if(p.yc%5===0)p.ban=(p.ban||0)+1;}
 });
 /* scoreline - a red card costs the side a chunk of its strength for the rest of the game */
 var fh=1,fa=1;
 if(redAt.h!=null){fh*=1-0.30*(95-redAt.h)/95;fa*=1+0.30*(95-redAt.h)/95;}
 if(redAt.a!=null){fa*=1-0.30*(95-redAt.a)/95;fh*=1+0.30*(95-redAt.a)/95;}
 var g1={h:0,a:0};if(HT)ev.forEach(function(e){if(e.t==='G')g1[e.k]++;});
 var gh=g1.h+Math.min(Math.max(0,9-g1.h),poisson(lh*fh)),ga=g1.a+Math.min(Math.max(0,9-g1.a),poisson(la*fa));
 /* goals */
 var gl={h:[],a:[]};
 function goalFor(k,m){
  var s=S[k],pl=onAt(s,m);if(!pl.length)return;
  /* goalkeepers never score: the keeper's slot and any natural keeper are left out (GW.GK is 0, which ||0.05 used to turn into a small chance) */
  var sp=pl.filter(function(x){return x.pos!=='GK'&&G.players[x.id].pos!=='GK';});if(!sp.length)sp=pl;
  var shp=spGoalShape(s,pl,s.lu)||{};
  var sc=shp.sc||pickWeighted(sp,function(x){var p=G.players[x.id];return (x.pos in GW?GW[x.pos]:0.05)*(roleMod(x.pos,x.role).gw||1)*Math.exp((p.ovr-72)/11)*(1+(p.form||0)*0.03);});
  var as=shp.as||pickWeighted(pl.filter(function(x){return x.id!==sc.id;}),function(x){var p=G.players[x.id];return (0.15+(GW[x.pos]||0.05)*(x.pos==='CAM'||x.pos==='LW'||x.pos==='RW'?1.4:0.7)+(x.pos==='CM'?0.25:0)+(x.pos==='LB'||x.pos==='RB'?0.12:0))*(roleMod(x.pos,x.role).aw||1)*Math.exp((p.ovr-72)/14);});
  var own=R()<0.03;
  var p=G.players[sc.id],a=(shp.how==='hdr'||R()<0.72)&&as?G.players[as.id]:null,xg=Math.round((shp.how==='long'?0.04+R()*0.06:shp.how==='hdr'?0.12+R()*0.2:0.1+R()*0.45)*100)/100;
  ev.push({m:m,t:'G',c:s.c.id,k:k,p:sc.id,pn:p.nm,as:a?a.id:null,asn:a?a.nm:null,sub:!!sc.sub,how:shp.how||null,xg:xg,txt:p.nm+(shp.how==='hdr'?' (header'+(a?' from '+spLast(a.nm)+'\'s corner':'')+')':shp.how==='long'?' (long range'+(a?', assist: '+a.nm:'')+')':(a?' (assist: '+a.nm+')':''))});
  gl[k].push(m);
 }
 for(var i=g1.h;i<gh;i++)goalFor('h',ri(HT?M+1:1,94));
 for(var j=g1.a;j<ga;j++)goalFor('a',ri(HT?M+1:1,94));
 /* setpieces.js: penalties, direct free kicks, the shots that missed and corners */
 var spc={S:S,onAt:onAt,ev:ev,from:HT?M+1:1,FR:HT?FR:1,lam:{h:lh/(HT?FR:1),a:la/(HT?FR:1)},fac:{h:fh,a:fa},cnt:{h:gh,a:ga},rt:{h:hr,a:ar}};
 spMatch(spc);gh=spc.cnt.h;ga=spc.cnt.a;
 ev.sort(function(a,b){return a.m-b.m;});
 /* ratings */
 var cs={h:ga===0,a:gh===0};
 ['h','a'].forEach(function(k){
  var gf=k==='h'?gh:ga,gag=k==='h'?ga:gh,res=gf>gag?0.35:gf<gag?-0.35:0;
  S[k].on.forEach(function(x){
   var p=G.players[x.id],dur=(x.to-x.from)/90;
   var r=6.3+res+gauss()*0.42+(p.ovr-68)*0.012+(p.form||0)*0.03;
   if(x.pos==='GK'||x.pos==='CB'||x.pos==='LB'||x.pos==='RB'||x.pos==='CDM'){if(gag===0)r+=0.55;else r-=Math.min(0.9,gag*0.18);}
   rat[x.id]=r;mins[x.id]=Math.round(dur*90);
  });
 });
 ev.forEach(function(e){if(e.t==='X'&&rat[e.p]!=null){if(e.pen)rat[e.p]-=0.45;else if(e.big&&e.o!=='sv')rat[e.p]-=0.12;}if(e.t==='X'&&e.gk&&rat[e.gk]!=null)rat[e.gk]+=e.pen?0.7:e.big?0.25:0.1;if(e.t==='G'){rat[e.p]+=0.95;if(e.as&&rat[e.as]!=null)rat[e.as]+=0.55;}if(e.t==='R'&&rat[e.p]!=null)rat[e.p]-=1.3;if(e.t==='Y'&&rat[e.p]!=null)rat[e.p]-=0.25;});
 var motm=null,mb=0;
 Object.keys(rat).forEach(function(id){var v=clamp(rat[id],3.2,10),mn=mins[id];if(mn<20){rat[id]=clamp(6+(rat[id]-6)*0.5,5,8.5);}else rat[id]=v;if(rat[id]>mb&&mn>=45){mb=rat[id];motm=id;}});
 var out={h:hc.id,a:ac.id,gh:gh,ga:ga,ev:ev,rat:rat,mins:mins,xh:hl.xi,xa:al.xi,bh:hl.bench,ba:al.bench,fh:hl.fm,fa:al.fm,motm:motm,rh:hr,ra:ar,sh:S.h.on.map(function(x){return x.id;}),sa:S.a.on.map(function(x){return x.id;}),S:S,fm2:{h:S.h.lu.fm,a:S.a.lu.fm},tc2:{h:tacOf(S.h.lu),a:tacOf(S.a.lu)},fat:{h:hr.fat||0,a:ar.fat||0},pos:spPossession(hr,ar,S.h.lu,S.a.lu)};
 return out;
}
function pickInj(){
 var r=R();
 if(r<0.45)return {w:ri(1,2),n:pick(['knock','muscle strain','bruised ankle','dead leg'])};
 if(r<0.75)return {w:ri(3,6),n:pick(['hamstring strain','ankle sprain','calf injury','groin strain'])};
 if(r<0.93)return {w:ri(7,14),n:pick(['torn muscle','knee ligament sprain','fractured toe','stress reaction'])};
 return {w:ri(18,40),n:pick(['ACL rupture','broken leg','Achilles injury','major knee surgery'])};
}
function applyMatch(res,comp,o){
 o=o||{};
 var hc=C(res.h),ac=C(res.a);
 var all=[['h',res.sh,hc,ac],['a',res.sa,ac,hc]];
 all.forEach(function(t){
  var k=t[0],ids=t[1],c=t[2],gf=k==='h'?res.gh:res.ga,gag=k==='h'?res.ga:res.gh;
  if(MP.on&&G.mp&&!MP.isHumanId(c.id)&&MP.isHumanId(t[3].id))return;
  var start=k==='h'?res.xh:res.xa;
  ids.forEach(function(id){
   var p=G.players[id];if(!p)return;var mn=res.mins[id]||0;var isStart=start.indexOf(id)>=0;
   p.s.m++;p.mn=(p.mn||0)+mn;
   p.fit=clamp(p.fit-(isStart?(10+ (p.age>=31?5:0)+(100-(p.fit))*0.05+(res.fat?res.fat[k]||0:0)):(mn>5?4:1)),12,100);
   var r=res.rat[id];p.rh=(p.rh||[]);p.rh.push(r);if(p.rh.length>5)p.rh.shift();
   if(mn>=20&&r){p.s.rs=(p.s.rs||0)+r;p.s.rn=(p.s.rn||0)+1;}
   var avg=p.rh.reduce(function(a,b){return a+b;},0)/p.rh.length;
   p.form=clamp((avg-6.5)*3.4,-9,9);
   p.chem=Math.min(100,(p.chem||50)+(isStart?2.0:1.0));
   p.mor=clamp((p.mor||65)+(gf>gag?3:gf<gag?-2.5:0.3)+(isStart?1:0),5,100);
   p.pp=clamp((p.pp||0.5)*0.9+(isStart?0.1:mn>10?0.04:0),0,1);
   p.lastR=r;
   if(p.ban>0&&false){}
  });
  /* match involvement (p.inv, 0-1) drives monthly growth: starters 1, used subs 0.75, unused bench 0.45, reserves 0.3 (0.15 over 23) */
  var used={},bn={};ids.forEach(function(id){used[id]=1;});((k==='h'?res.bh:res.ba)||[]).forEach(function(id){bn[id]=1;});
  if(c.sq)c.sq.forEach(function(id){var p=G.players[id];if(!p||p.loan)return;
   /* left out of the matchday squad: reserve-team football, worth about a third of a start for 23 and under */
   var v=start.indexOf(id)>=0?1:used[id]?0.75:bn[id]?0.45:(p.age<=23?0.3:0.15);
   p.inv=(p.inv==null?0.5:p.inv)*0.88+v*0.12;
  });
 });
 res.ev.forEach(function(e){
  if(e.t==='G'){var p=G.players[e.p];if(p)p.s.g++;if(e.as&&G.players[e.as])G.players[e.as].s.as++;}
  if(e.t==='R'){var q=G.players[e.p];if(q)q.s.r++;}
  if(e.t==='I'){var z=G.players[e.p];}
 });
 /* suspensions are served match by match (only for the club's own games) */
 [hc,ac].forEach(function(c){if(MP.on&&G.mp&&!MP.isHumanId(c.id)&&MP.isHumanId((c===hc?ac:hc).id))return;var inM={};(c===hc?res.sh:res.sa).forEach(function(i){inM[i]=1;});c.sq.forEach(function(id){var q=G.players[id];if(q&&q.ban>0&&!inM[id])q.ban--;});});
 /* team morale/chem */
 [[hc,res.gh,res.ga],[ac,res.ga,res.gh]].forEach(function(z){
  var c=z[0],w=z[1]>z[2]?1:z[1]<z[2]?-1:0;
  if(MP.on&&G.mp&&!MP.isHumanId(c.id)&&MP.isHumanId((c===hc?ac:hc).id))return;
  c.form.push(w);if(c.form.length>8)c.form.shift();
  var streak=0;for(var i=c.form.length-1;i>=0;i--){if(c.form[i]<0)streak++;else break;}
  c.tc=clamp(c.tc+(w>0?1.8:w<0?-2.4:0)-(streak>=3?2.5:0),5,100);
  var kk=c===hc?'h':'a',fm=res.fm2?res.fm2[kk]:(kk==='h'?res.fh:res.fa);
  learnTactics(c,fm,res.tc2?res.tc2[kk]:null,c.id===G.user&&G.train&&G.train.famMul||1);
 });
 if(comp==='lg')tableAdd(hc.lg,hc.id,ac.id,res.gh,res.ga,1);
}
function tableAdd(lid,h,a,gh,ga,sg){
 var t=G.tab[lid];if(!t||!t[h]||!t[a])return;var H=t[h],A=t[a];
 H.p+=sg;A.p+=sg;H.gf+=sg*gh;H.ga+=sg*ga;A.gf+=sg*ga;A.ga+=sg*gh;
 if(gh>ga){H.w+=sg;A.l+=sg;H.pts+=3*sg;}else if(gh<ga){A.w+=sg;H.l+=sg;A.pts+=3*sg;}else{H.d+=sg;A.d+=sg;H.pts+=sg;A.pts+=sg;}
}

/* ---------- ordering ---------- */
function sortTable(lid){
 var t=G.tab[lid];
 return G.leagues[lid].ids.slice().sort(function(a,b){var x=t[a],y=t[b];return y.pts-x.pts||(y.gf-y.ga)-(x.gf-x.ga)||y.gf-x.gf||C(b).rep-C(a).rep;});
}
function rankOf(cid){var r=sortTable(C(cid).lg);return r.indexOf(cid)+1;}

/* ---------- weekly flow ---------- */
function matchesForWeek(w){
 var list=[];
 Object.keys(G.fix).forEach(function(lid){G.lw[lid].forEach(function(wk,r){if(wk===w)G.fix[lid][r].forEach(function(m){list.push({t:'lg',lid:lid,h:m[0],a:m[1],r:r+1});});});});
 Object.keys(G.cups).forEach(function(k){var cp=G.cups[k];if(!cp.done&&cp.wk[cp.rnd]===w)list.push({t:'cup',k:k});});
 ['ucl','uel'].forEach(function(k){var e=G.eu[k];if(e&&!e.champ&&e.sched[e.i]&&e.sched[e.i].w===w)list.push({t:k});});
 return list;
}
function userFixtureThisWeek(w){
 w=w==null?G.week+1:w;var out=[];
 var uc=U();
 var lid=uc.lg;
 G.lw[lid].forEach(function(wk,r){if(wk===w)G.fix[lid][r].forEach(function(m){if(m[0]===G.user||m[1]===G.user)out.push({comp:LG[lid].n,t:'lg',h:m[0],a:m[1],r:r+1});});});
 var k=LG[lid].cup,cp=G.cups[k];
 if(cp&&!cp.done&&cp.wk[cp.rnd]===w&&cp.dr){cp.dr.pairs.forEach(function(pr){if(pr[0]===G.user||pr[1]===G.user)out.push({comp:cp.nm+' · '+CUPRN[8-cp.nr+cp.rnd],t:'cup',h:pr[0],a:pr[1]});});}
 ['ucl','uel'].forEach(function(e){var E=G.eu[e];if(!E||E.champ||!E.sched[E.i]||E.sched[E.i].w!==w)return;var ev=E.sched[E.i];
  if(ev.k==='g'){var gi=euGroupOf(E,G.user);if(gi<0)return;E.gfix[gi][ev.i].forEach(function(pr){if(pr[0]===G.user||pr[1]===G.user)out.push({comp:E.nm+' · Group stage, matchday '+(ev.i+1),t:e,h:pr[0],a:pr[1]});});}
  else{E.ties.forEach(function(t){if(t.h!==G.user&&t.a!==G.user)return;var l=ev.k==='f'?0:ev.l;out.push({comp:E.nm+' · '+E.stages[ev.s]+(l?' (leg '+l+' of 2)':''),t:e,h:l===2?t.a:t.h,a:l===2?t.h:t.a});});}
 });
 return out;
}
function nextFixture(){
 for(var w=G.week+1;w<=46;w++){var f=userFixtureThisWeek(w);if(f.length){return {w:w,f:f};}}
 return null;
}
function drawRound(alive,seed){
 var n=alive.length,P=pow2down(n),k=n-P;
 var s=alive.slice().sort(function(a,b){return C(b).rep-C(a).rep;});
 var byes=s.slice(0,n-2*k),play=shuffle(s.slice(n-2*k));
 if(k===0){byes=[];play=shuffle(s.slice());}
 var pairs=[];for(var i=0;i<play.length;i+=2)pairs.push([play[i],play[i+1]]);
 return {byes:byes,pairs:pairs};
}
function koWin(h,a,tag){
 if(MP.on&&G.mp&&(MP.isHumanId(h)||MP.isHumanId(a))){var pw=1/(1+Math.exp(-(C(h).rep-C(a).rep)/6));return withSeed(G.mp.seed+'|pk|'+tag+'|'+h+'|'+a+'|'+tAbs(),function(){return R()<pw;});}
 var sh=clubStrength(C(h)),sa=clubStrength(C(a));return R()<1/(1+Math.exp(-(sh-sa)/12));
}
/* a drawn knockout tie goes to penalties (setpieces.js spShootout). Online, a tie with a person in it is settled by a
   shared seeded decision first (koWin / the head-to-head result's pk) and the kicks are drawn to fit it.
   h,a: the clubs as they played this match (res.h / res.a). */
function spDecide(res,h,a,tag){
 if(res.so&&res.pk)return res.pk==='h'?h:a;
 var want=res.pk||null;
 if(!want&&MP.on&&G.mp&&(MP.isHumanId(h)||MP.isHumanId(a)))want=koWin(h,a,tag)?'h':'a';
 var so=null;
 try{so=want?withSeed((G.mp?G.mp.seed:'')+'|so|'+tag+'|'+h+'|'+a+'|'+tAbs(),function(){return spShootout(res,want);}):spShootout(res,null);}catch(e){so=null;}
 if(so){res.so=so;return so.w==='h'?h:a;}
 return want?(want==='h'?h:a):(koWin(h,a,tag)?h:a);
}
function knock(h,a,neutral){
 var res=playMatch(C(h),C(a),{neutral:neutral,ko:1});applyMatch(res,'ko');
 var w;
 if(res.gh!==res.ga){w=res.gh>res.ga?h:a;}
 else{
  w=spDecide(res,h,a,'k');res.pens=w===h?'h':'a';
 }
 return {res:res,w:w};
}
var WK={};
function stepWeek(userMatch){
 var w=G.week+1;
 if(w>46)return seeded('end',endSeason);
 setTrain();
 G.week=w;
 var rep=[];
 var ml=matchesForWeek(w);
 var userRes=[];
 var needFlags={};
 var tn=tAbs();if(MP.on)MP.keyN={};
 ml.forEach(function(m){
  if(m.t==='lg'){
   var fr=MP.on&&MP.friendIn(m.h,m.a),real=fr?MP.real(tn,m.h,m.a):null;
   if(real){tableAdd(C(m.h).lg,m.h,m.a,real.gh,real.ga,1);G.pos[m.h]=0;return;}
   var sm=function(){return playMatch(C(m.h),C(m.a));};
   var res=(MP.on&&!MP.humanIn(m.h,m.a))?withSeed(G.mp.seed+'|'+tn+'|lg|'+m.h+'|'+m.a,sm):sm();
   applyMatch(res,'lg');
   if(fr)MP.recGhost(tn,m.h,m.a,res.gh,res.ga);
   if(m.h===G.user||m.a===G.user){userRes.push({comp:LG[C(m.h).lg].n,res:res,round:m.r,t:'lg'});}
   G.pos[m.h]=0;
   if(m.h!==G.user&&m.a!==G.user)newsMatch(res,LG[C(m.h).lg]);
  }else if(m.t==='cup'){seeded('cup'+m.k,function(){
   var cp=G.cups[m.k],dr=cp.dr||drawRound(cp.alive);var nxt=dr.byes.slice();
   var rn=CUPRN[8-cp.nr+cp.rnd],rec=[];
   dr.pairs.forEach(function(pr){
    var r=knock(pr[0],pr[1]);nxt.push(r.w);rec.push({h:pr[0],a:pr[1],gh:r.res.gh,ga:r.res.ga,pens:r.res.pens,w:r.w});
    if(pr[0]===G.user||pr[1]===G.user)userRes.push({comp:cp.nm+' · '+rn,res:r.res,t:'cup',w:r.w,pens:r.res.pens,idx:cp.rnd});
    else if(cp.rnd>=cp.nr-3||(C(pr[0]).rep>=60&&C(pr[1]).rep<C(pr[0]).rep-12&&r.w===pr[1]))quiet(function(){newsCup(cp,rn,r.res,r.w);});
   });
   cp.log.push({rn:rn,res:rec,byes:dr.byes.length});
   cp.alive=nxt;cp.rnd++;
   if(cp.rnd>=cp.nr||cp.alive.length===1){cp.done=true;cp.dr=null;cp.champ=cp.alive[0];addNews('cup',C(cp.champ).nm+' win the '+cp.nm+'!');}
   else{cp.dr=drawRound(cp.alive);var nr_=CUPRN[8-cp.nr+cp.rnd];addNews('cup',cp.nm+' '+nr_+' draw made'+(cp.alive.indexOf(G.user)>=0?': '+(cp.dr.pairs.filter(function(p){return p[0]===G.user||p[1]===G.user;}).map(function(p){return C(p[0]).nm+' v '+C(p[1]).nm;})[0]||'you have a bye'):'.'));}
  });}else{
   seeded('eu'+m.t,function(){stepEuro(G.eu[m.t],m.t,userRes);});
  }
 });
 /* non-playing recovery */
 weeklyUpkeep();
 /* user report */
 G.lastReport=userRes;
 G.sl=G.sl||{};
 userRes.forEach(function(u){if(u.t==='cup'){G.sl.cup=u.idx;}else if(u.t==='ucl'||u.t==='uel'){G.sl.eu=u.idx;}});
 userRes.forEach(function(u){G.res.unshift({w:w,y:G.year,comp:u.comp,h:u.res.h,a:u.res.a,gh:u.res.gh,ga:u.res.ga,pens:u.pens,win:u.w});});
 if(G.res.length>80)G.res.length=80;
 if(userRes.length)userScenarios(userRes);
 if(userRes.length&&typeof pressAfter==='function')pressAfter(userRes);
 weeklyUser();
 if(G.eventsOn)randomScenario();
 seeded('ai',aiTransfers);
 boardWeekly();
 Object.keys(G.players).forEach(function(id){G.players[id].injNew=0;});
 if(userRes.length){G.forceStart={};G.benchNext={};}
 if(MP.on)MP.afterWeek(tn,userRes);
 MDPRE=null;
 return userRes;
}
function weeklyUpkeep(){
 var userRested={};
 Object.keys(G.players).forEach(function(id){
  var p=G.players[id];if(!p.club)return;
  var c=G.clubs[p.club];
  if(p.inj>0){
   p.inj--;if(p.inj<=0){p.inj=0;p.fit=Math.min(p.fit,60);if(p.club===G.user)addNews('club',p.nm+' returns from injury');}
  }
  if(p.ban>0&&G.lastBanW!==G.week){}
  var rec=7+(c.st.physio-1)*1.2+(c.id===G.user&&G.train?G.train.rec:0);
  if(p.age>=32)rec-=1.5;
  p.fit=clamp(p.fit+rec,0,100);
  if(p.inj)p.fit=Math.min(p.fit,55);
  if(!p.rh||!p.rh.length){}
  p.chem=Math.min(100,(p.chem||50)+0.35);
  p.mor=clamp(p.mor+(65-p.mor)*0.04,5,100);
  if(p.form)p.form*=0.9;
 });
 /* bans tick for those who missed a match: simplified: tick each league week */
 /* team spirit drift */
 Object.keys(G.clubs).forEach(function(id){
  var c=G.clubs[id];var xi=autoXI(c,c.fm).filter(Boolean).map(function(i){return G.players[i];});
  if(!xi.length)return;
  var ch=0,mo=0;xi.forEach(function(p){ch+=p.chem;mo+=p.mor;});ch/=xi.length;mo/=xi.length;
  var target=ch*0.55+mo*0.45;
  c.tc=clamp(c.tc+(target-c.tc)*0.08,5,100);
 });
}
function weeklyUser(){
 trainWeekly();
 if(typeof academyWeekly==='function')academyWeekly();
 /* income */

 /* monthly growth */
 /* each player gets their own seeded draw: one extra local player can no longer shift every other player's growth */
 if(G.week%4===0){Object.keys(G.players).forEach(function(id){seeded('grow|'+id,function(){growMonth(G.players[id]);});});}
 if(G.week%4===0){Object.keys(G.players).forEach(function(id){var p=G.players[id];p.val=calcVal(p);});}
 if(G.cool>0)G.cool--;
 scoutTick();
}
function annualGrowth(p,cl){
 var dev=p.dev,age=p.age,gap=p.pot-p.ovr,g;
 /* players keep improving towards their potential until 29; decline starts at 30 */
 if(age<=21)g=gap*0.30*dev;else if(age<=24)g=gap*0.2*dev;else if(age<=27)g=gap*0.14*dev;
 else if(age<=29)g=gap>0?gap*0.1*dev:-0.1;else if(age===30)g=-0.9;else if(age===31)g=-1.3;else if(age===32)g=-1.9;else g=-2.4-(age-33)*0.3;
 if(p.pos==='GK'&&age>=30)g*=0.6;
 if(g>0){
  var mul=1;
  /* playing time: regular starters grow fastest, bench players a bit slower but still clearly, players left out of matchday squads slowest */
  var inv=p.inv==null?0.5:p.inv;   /* loanees: set by their games at the loan club (loans.js) */
  mul*=age<=22?0.6+0.65*inv:0.8+0.25*inv;
  var train=1;
  if(cl&&cl.id===G.user&&G.train){train=G.train.gmul*(0.92+cl.st.coach*0.04)*(G.train.indiv&&G.train.indiv.indexOf(p.id)>=0?1.25:1);if(G.train.yth>1&&age<=21)train*=G.train.yth;if(typeof academyGrowthMul==='function')train*=academyGrowthMul(p,cl);train*=1+(cl.st.legends.length?0.03:0);}
  else if(cl){train=0.92+cl.st.coach*0.04;}
  g*=mul*train;
 }else{g*=1-(cl&&cl.st.physio?(cl.st.physio-1)*0.04:0);}
 return g;
}
function growMonth(p){
 var cl=p.club?G.clubs[p.club]:null;
 if(p.loan&&G.clubs[p.loan])cl=G.clubs[p.loan];   /* on loan: trained by the loan club's coaches */
 var g=annualGrowth(p,cl)/11.5+gauss()*0.12;
 if(p.age<=22&&R()<0.012)g+=ri(1,3);
 p.ovr=clamp(p.ovr+g,25,p.age<=23?Math.max(p.pot,p.ovr):Math.max(p.pot,p.ovr)+1);
 if(p.age<=29&&p.ovr>p.pot-0.4&&R()<(p.age<=24?0.15:0.08))p.pot=Math.min(99,p.pot+R()*1.2);
 if(p.age<=23&&R()<0.04)p.pot=clamp(p.pot+gauss()*2.2,p.ovr,99);
 if(p.ovr>p.pot)p.pot=p.ovr;
}
