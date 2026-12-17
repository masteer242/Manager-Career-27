'use strict';
/* ================= SET PIECES: penalties, free kicks, corners, shots, match stats and shoot-outs =================
   Everything that changes a result draws from R(), the same number of times whatever the club or viewer,
   so online worlds stay identical. Set-piece takers are picked on the Tactics screen (G.lineup.sp);
   computer clubs (and empty picks) use their best man for the job. */

/* player attributes: p.o holds offsets from his overall (outfield PAC SHO PAS DRI DEF PHY, keepers DIV HAN KIC REF SPD POS) */
function spAt(p,i){return (p&&p.ovr||60)+((p&&p.o&&p.o[i])||0);}
var SP_KINDS=[['pen','Penalties','🎯'],['fk','Free kicks','🌀'],['cor','Corners','🚩']];
function spSkill(p,kind){
 if(!p)return 0;
 if(p.pos==='GK')return kind==='gk'?(spAt(p,0)*.45+spAt(p,3)*.4+spAt(p,5)*.15):spAt(p,1)*.3;
 if(kind==='pen')return spAt(p,1)*.65+p.ovr*.25+(p.form||0)*.4+(p.age>=27?2:0);
 if(kind==='fk')return spAt(p,1)*.45+spAt(p,2)*.35+spAt(p,3)*.2;
 if(kind==='cor')return spAt(p,2)*.7+spAt(p,3)*.3;
 if(kind==='aer')return spAt(p,5)*.6+spAt(p,4)*.15+spAt(p,1)*.25;
 return p.ovr;
}
/* the set-piece takers picked for a line-up (only the user's own and a friend's shared line-up carry any) */
function spPicks(lu){return (lu&&lu.sp)||{};}
/* who takes this one: the manager's pick if he is on the pitch, otherwise the best at it among those on */
function spTaker(pl,lu,kind){
 var want=spPicks(lu)[kind],out=pl.filter(function(x){return x.pos!=='GK'&&G.players[x.id]&&G.players[x.id].pos!=='GK';});
 if(!out.length)out=pl.slice();
 if(want){for(var i=0;i<out.length;i++)if(out[i].id===want)return out[i];}
 var best=null,bs=-1;out.forEach(function(x){var s=spSkill(G.players[x.id],kind);if(s>bs){bs=s;best=x;}});
 return best;
}
function spKeeper(pl){var g=pl.filter(function(x){return x.pos==='GK';})[0];return g||pl.slice().sort(function(a,b){return spSkill(G.players[b.id],'gk')-spSkill(G.players[a.id],'gk');})[0]||null;}
function spLast(nm){return String(nm||'').split(' ').slice(-1)[0];}

/* open-play scoring is trimmed by this much, because penalties and free kicks now add their own goals */
var SP_OPEN=0.89;
/* possession share for the home side (0-100): midfield strength plus style. No random draws. */
function spPossession(hr,ar,hl,al){
 function sty(lu){var t=tacOf(lu),m=lu&&lu.ment||'bal',v=0;
  v+=t.pass==='short'?3:t.pass==='direct'?-3:0;v+=t.tempo==='slow'?2:t.tempo==='fast'?-1:0;v+=t.press==='high'?2:t.press==='low'?-3:0;
  v+=m==='vdef'?-5:m==='def'?-2:m==='att'?2:m==='vatt'?3:0;return v;}
 return Math.round(clamp(50+((hr.mid||70)-(ar.mid||70))*0.7+sty(hl)-sty(al),28,72));
}

/* the extra match events. ctx: {S, onAt, ev, from (first minute to play), FR (share of the match left), lam:{h,a} open-play
   goal expectation, fac:{h,a} red-card factors, cnt:{h,a} goals so far (incl. this run's open-play goals), rt:{h,a} team ratings} */
function spMatch(ctx){
 var S=ctx.S,onAt=ctx.onAt,ev=ctx.ev,from=ctx.from,FR=ctx.FR;
 ['h','a'].forEach(function(k){
  var o=k==='h'?'a':'h',s=S[k],lu=s.lu,me=ctx.rt[k],op=ctx.rt[o];
  var edge=Math.exp(((me.att||70)-(op.def||70))/50);
  /* penalties: about 0.14 a team a game, more for sides who get into the box */
  var np=Math.min(2,poisson(0.14*edge*FR*ctx.fac[k]));
  for(var i=0;i<np;i++){
   var m=ri(from,93),pl=onAt(s,m),gk=spKeeper(onAt(S[o],m)),tk=spTaker(pl,lu,'pen'),r=R(),w=R();
   if(!tk)continue;
   var p=G.players[tk.id],g=gk?G.players[gk.id]:null,ps=clamp(0.77+(spSkill(p,'pen')-(g?spSkill(g,'gk'):60))/170,0.58,0.92);
   if(r<ps&&ctx.cnt[k]<9){ctx.cnt[k]++;ev.push({m:m,t:'G',c:s.c.id,k:k,p:p.id,pn:p.nm,as:null,asn:null,sub:!!tk.sub,how:'pen',xg:.76,txt:p.nm+' (penalty)'});}
   else{var sv=w<0.62&&g;ev.push({m:m,t:'X',c:s.c.id,k:k,p:p.id,pn:p.nm,pen:1,o:sv?'sv':w<0.9?'w':'pst',gk:sv?g.id:null,xg:.76,
    txt:sv?'Penalty saved! '+g.nm+' denies '+spLast(p.nm):w<0.9?p.nm+' misses the penalty':p.nm+' hits the post from the spot'});}
  }
  /* direct free kicks in shooting range */
  var nf=poisson(1.0*FR*ctx.fac[k]*(0.8+0.2*edge));
  for(var j=0;j<nf;j++){
   var m2=ri(from,93),pl2=onAt(s,m2),gk2=spKeeper(onAt(S[o],m2)),tk2=spTaker(pl2,lu,'fk'),r2=R(),w2=R(),w4=R();
   if(!tk2)continue;
   if(spPicks(lu).fkr==='cross'){
    /* crossed in instead of a shot: a header for the best in the air (same draws as a shot, so online worlds stay level) */
    var hd=pl2.filter(function(x){return x.pos!=='GK'&&x.id!==tk2.id;});
    if(hd.length){var tot=0,ws=hd.map(function(x){var w=Math.exp((spSkill(G.players[x.id],'aer')-70)/9)*(x.pos==='CB'||x.pos==='ST'?1.6:1);tot+=w;return w;}),acc=w4*tot,hi=0;for(;hi<hd.length-1;hi++){acc-=ws[hi];if(acc<=0)break;}
     var hp=G.players[hd[hi].id],dl=G.players[tk2.id],ph=clamp(0.045+(spSkill(hp,'aer')-72)/300+(spSkill(dl,'cor')-75)/600,0.03,0.13);
     if(r2<ph&&ctx.cnt[k]<9){ctx.cnt[k]++;ev.push({m:m2,t:'G',c:s.c.id,k:k,p:hp.id,pn:hp.nm,as:dl.id,asn:dl.nm,sub:!!hd[hi].sub,how:'hdr',xg:.09,txt:hp.nm+' (header from '+spLast(dl.nm)+'\'s free kick)'});}
     else{var oh=w2<0.3?'sv':w2<0.8?'w':'b';ev.push({m:m2,t:'X',c:s.c.id,k:k,p:hp.id,pn:hp.nm,o:oh,gk:oh==='sv'&&g2b(gk2)?gk2.id:null,xg:.09,txt:oh==='sv'?spLast(hp.nm)+' heads '+spLast(dl.nm)+'\'s free kick at the keeper':spLast(hp.nm)+' heads '+spLast(dl.nm)+'\'s free kick '+(oh==='w'?'wide':'into a crowd of bodies')});}
     continue;}
   }
   var q=G.players[tk2.id],g2=gk2?G.players[gk2.id]:null,pg=clamp(0.035+(spSkill(q,'fk')-75)/360-(g2?(spSkill(g2,'gk')-75)/900:0),0.015,0.11);
   if(r2<pg&&ctx.cnt[k]<9){ctx.cnt[k]++;ev.push({m:m2,t:'G',c:s.c.id,k:k,p:q.id,pn:q.nm,as:null,asn:null,sub:!!tk2.sub,how:'fk',xg:.07,txt:q.nm+' (free kick)'});}
   else{var oc=w2<0.36?'sv':w2<0.7?'b':w2<0.97?'w':'pst';ev.push({m:m2,t:'X',c:s.c.id,k:k,p:q.id,pn:q.nm,fk:1,o:oc,gk:oc==='sv'&&g2?g2.id:null,xg:.07,
    txt:oc==='sv'?spLast(q.nm)+'\'s free kick is tipped away by '+(g2?spLast(g2.nm):'the keeper'):oc==='b'?spLast(q.nm)+'\'s free kick hits the wall':oc==='w'?spLast(q.nm)+'\'s free kick flies just over':spLast(q.nm)+'\'s free kick crashes off the bar'});}
  }
  /* shots that did not go in: weak sides still get a few, strong ones a lot */
  var ns=poisson((2.4+ctx.lam[k]*6.2)*FR*ctx.fac[k]);
  for(var n=0;n<ns;n++){
   var m3=ri(from,94),pl3=onAt(s,m3).filter(function(x){return x.pos!=='GK';}),big=R()<0.12,w3=R(),xr=R(),gk3=spKeeper(onAt(S[o],m3));
   if(!pl3.length)continue;
   var sh=pickWeighted(pl3,function(x){var pp=G.players[x.id];return (x.pos in GW?GW[x.pos]:0.05)+0.06*(pp?Math.exp((spAt(pp,1)-72)/14):1);});
   var sp_=G.players[sh.id],oc3=w3<(big?0.42:0.3)?'sv':w3<0.74?'w':w3<0.97?'b':'pst',xg=big?0.22+xr*0.18:0.02+xr*0.06,g3=gk3?G.players[gk3.id]:null;
   var e={m:m3,t:'X',c:s.c.id,k:k,p:sp_.id,pn:sp_.nm,o:oc3,xg:Math.round(xg*100)/100,gk:oc3==='sv'&&g3?g3.id:null};
   if(big)e.big=1;
   e.txt=oc3==='sv'?(big?'Big chance! ':'')+(g3?spLast(g3.nm)+' saves from '+spLast(sp_.nm):spLast(sp_.nm)+' forces a save'):oc3==='pst'?sp_.nm+' hits the woodwork!':oc3==='b'?spLast(sp_.nm)+'\'s shot is blocked':(big?'Big chance! '+sp_.nm+' fires wide':spLast(sp_.nm)+' shoots wide');
   ev.push(e);
  }
  /* corners (stats only, they feed the headed goals in goalFor) */
  var nc=poisson((2.2+ctx.lam[k]*2.6)*FR);
  for(var z=0;z<nc;z++)ev.push({m:ri(from,94),t:'K',c:s.c.id,k:k});
 });
}

/* a goal from open play gets a little story: header from a corner, long shot, or a normal finish. Returns {sc,as,how} or null to keep the old pick */
function spGoalShape(s,pl,lu){
 var r=R();
 var hs=spPicks(lu).corr==='short'?0.1:0.16;
 if(r<hs){
  var tk=spTaker(pl,lu,'cor'),rt=spPicks(lu).corr,cand=pl.filter(function(x){return x.pos!=='GK'&&(!tk||x.id!==tk.id);});
  if(!cand.length)return null;
  var sc=pickWeighted(cand,function(x){var p=G.players[x.id];return (rt==='near'?(x.pos==='ST'||x.pos==='CAM'?1.8:x.pos==='CB'?1.1:0.6):rt==='far'?(x.pos==='CB'?2:x.pos==='ST'?1.3:0.5):(x.pos==='CB'||x.pos==='ST'?1.6:x.pos==='CDM'?1:0.55))*Math.exp((spSkill(p,'aer')-70)/9);});
  return {sc:sc,as:tk,how:'hdr'};
 }
 return r<(spPicks(lu).corr==='short'?0.24:0.27)?{how:'long'}:null;
}

/* match stats from the events up to minute upTo (live view and full time) */
function spStats(res,upTo){
 var st={h:{g:0,sh:0,sot:0,xg:0,cor:0,y:0,r:0,big:0},a:{g:0,sh:0,sot:0,xg:0,cor:0,y:0,r:0,big:0}};
 (res.ev||[]).forEach(function(e){
  if(upTo!=null&&e.m>upTo)return;
  var k=e.k||(e.c===res.h?'h':e.c===res.a?'a':null);if(!k||!st[k])return;var x=st[k];
  if(e.t==='G'){x.g++;x.sh++;x.sot++;x.xg+=e.xg!=null?e.xg:0.3;if(e.big||e.how==='pen')x.big++;}
  else if(e.t==='X'){x.sh++;if(e.o==='sv')x.sot++;x.xg+=e.xg||0.05;if(e.big||e.pen)x.big++;}
  else if(e.t==='K')x.cor++;
  else if(e.t==='Y')x.y++;
  else if(e.t==='R')x.r++;
 });
 st.h.xg=Math.round(st.h.xg*10)/10;st.a.xg=Math.round(st.a.xg*10)/10;
 return st;
}
function spStatsHtml(res,upTo,posH){
 var st=spStats(res,upTo),ph=posH!=null?posH:(res.pos!=null?res.pos:50);
 var row=function(lbl,h,a,fmt){var t=(+h)+(+a),wh=t?Math.round(h/t*100):50;return '<div class="strow"><b>'+(fmt?fmt(h):h)+'</b><div class="stmid"><div class="stl">'+lbl+'</div><div class="stbar"><i style="width:'+wh+'%"></i></div></div><b>'+(fmt?fmt(a):a)+'</b></div>';};
 return '<div class="stbox">'+row('Possession %',ph,100-ph)+row('Shots',st.h.sh,st.a.sh)+row('On target',st.h.sot,st.a.sot)+row('Expected goals (xG)',st.h.xg,st.a.xg,function(v){return v.toFixed(1);})+row('Big chances',st.h.big,st.a.big)+row('Corners',st.h.cor,st.a.cor)+row('Cards',st.h.y+st.h.r,st.a.y+st.a.r)+'</div>';
}
/* timeline: which events are worth a line (all shots still count in the stats) */
function spShow(e){return e.t==='G'||e.t==='Y'||e.t==='R'||e.t==='I'||e.t==='S'||(e.t==='X'&&(e.big||e.pen||e.fk||e.o==='pst'));}
function spIcon(e){
 if(e.t==='G')return e.how==='pen'?'⚽🎯':e.how==='fk'?'⚽🌀':'⚽';
 if(e.t==='X')return e.pen?'❌🎯':e.fk?'🌀':e.o==='pst'?'🥅':e.o==='sv'?'🧤':'💨';
 return {Y:'🟨',R:'🟥',I:'🩹',S:'🔁',K:'🚩'}[e.t]||'•';
}
function spEvTxt(e){return e.t==='G'&&e.how==='hdr'&&e.txt.indexOf('header')<0?e.txt+' · header':e.t==='G'&&e.how==='long'&&e.txt.indexOf('long range')<0?e.txt+' · from long range':e.txt;}

/* ---- penalty shoot-outs ----
   res: the drawn match (res.S gives who finished on the pitch). want: 'h'/'a' when the winner is already settled
   (online ties involving a person use a shared seeded decision), so the kicks are drawn to fit it. */
function spShootout(res,want){
 function side(k){
  var s=res.S&&res.S[k];if(!s)return null;
  var on=s.on.filter(function(x){return x.to>=90&&G.players[x.id];});if(!on.length)on=s.on.filter(function(x){return G.players[x.id];});
  var gk=spKeeper(on),pk=spPicks(s.lu).pen;
  var takers=on.filter(function(x){return !gk||x.id!==gk.id;}).sort(function(a,b){return (b.id===pk?99:0)-(a.id===pk?99:0)||spSkill(G.players[b.id],'pen')-spSkill(G.players[a.id],'pen');});
  if(gk)takers.push(gk);
  return {tk:takers,gk:gk};
 }
 var H=side('h'),A=side('a');if(!H||!A||!H.tk.length||!A.tk.length)return null;
 function run(){
  var kicks=[],sc={h:0,a:0},n={h:0,a:0},i;
  function kick(k){
   var me=k==='h'?H:A,op=k==='h'?A:H,x=me.tk[n[k]%me.tk.length],p=G.players[x.id],g=op.gk?G.players[op.gk.id]:null;n[k]++;
   var ps=clamp(0.75+(spSkill(p,'pen')-(g?spSkill(g,'gk'):60))/190-(n[k]>5?0.03:0),0.5,0.9),r=R(),ok=r<ps;
   if(ok)sc[k]++;kicks.push({k:k,p:p.id,pn:p.nm,ok:ok?1:0,sv:!ok&&R()<0.65&&g?1:0});
  }
  var done=function(){return sc.h>sc.a+(5-Math.min(5,n.a))||sc.a>sc.h+(5-Math.min(5,n.h));};
  for(i=0;i<5;i++){kick('h');if(done())break;kick('a');if(done())break;}
  var sd=0;while(sc.h===sc.a&&sd<30){kick('h');kick('a');sd++;}
  if(sc.h===sc.a){for(i=kicks.length-1;i>=0;i--)if(kicks[i].k==='h'&&!kicks[i].ok){kicks[i].ok=1;kicks[i].sv=0;sc.h++;break;}}
  return {k:kicks,h:sc.h,a:sc.a,w:sc.h>sc.a?'h':'a'};
 }
 var out=run(),tries=0;
 while(want&&out.w!==want&&tries<40){out=run();tries++;}
 if(want&&out.w!==want){var t=out.h;out.h=out.a;out.a=t;out.w=want;out.k.forEach(function(q){q.ok=0;q.sv=0;});var need={h:out.h,a:out.a};out.k.forEach(function(q){if(need[q.k]>0){q.ok=1;need[q.k]--;}});}
 return out;
}
function spShootoutHtml(res,hc,ac){
 var so=res.so;if(!so)return '';
 var row=function(k){var l=so.k.filter(function(q){return q.k===k;});return l.map(function(q,i){return '<span class="pk '+(q.ok?'ok':'no')+'" title="'+esc(q.pn)+(q.ok?' scores':q.sv?' saved':' misses')+'" style="animation-delay:'+((i*2+(k==='a'?1:0))*0.45)+'s">'+(q.ok?'●':'✕')+'</span>';}).join('');};
 var list=so.k.map(function(q,i){return '<div class="ev" style="animation-delay:'+(i*0.45)+'s"><b>'+(q.k==='h'?esc(hc.nm):esc(ac.nm))+'</b><span>'+(q.ok?'⚽ '+esc(q.pn)+' scores':q.sv?'🧤 '+esc(q.pn)+'\'s penalty is saved':'❌ '+esc(q.pn)+' misses')+'</span></div>';}).join('');
 return '<div class="card sobox"><h3 class="c">Penalty shoot-out · '+so.h+' - '+so.a+'</h3><div class="sorow"><span>'+esc(hc.nm)+'</span><div>'+row('h')+'</div></div><div class="sorow"><span>'+esc(ac.nm)+'</span><div>'+row('a')+'</div></div><div class="tl sotl">'+list+'</div></div>';
}

/* ---- tactics: set-piece takers ---- */
function g2b(g){return !!g;}
/* corner and free-kick routines: a small choice above the taker box */
function spRoutine(k,cur,opts){return '<select data-c="sptk" data-k="'+k+'" style="width:100%;margin-top:4px">'+opts.map(function(o){return '<option value="'+(o[0]==='mix'||o[0]==='shoot'?'':o[0])+'" '+(cur===o[0]?'selected':'')+'>Routine: '+o[1]+'</option>';}).join('')+'</select>';}
function spCardHtml(c,xi){
 var L=G.lineup,sp=L.sp||{},pl=xi.filter(Boolean).map(function(id){return {id:id,pos:P(id).pos};});
 var opts=xi.filter(Boolean).map(function(id){return P(id);}).filter(function(p){return p.pos!=='GK';});
 return '<div class="card" style="padding:10px;margin-top:10px"><div class="row wrap"><b>Set pieces</b><span class="spacer"></span><span class="mut sm">Auto picks your best man on the pitch</span></div>'+
  '<div class="mut sm" style="margin:4px 0 8px">Penalties depend on shooting and composure, free kicks on shooting, passing and technique, corners on passing. Free kicks can be shot at goal or crossed in for your best headers; corners can go to the near post (strikers), the far post (centre-backs) or be played short (fewer headers, more shots from outside the box). Headers from corners go to your tallest, strongest players. If your pick is not on the pitch, the best man left takes it. Your penalty taker also goes first in a shoot-out.</div>'+
  '<div class="grid g3">'+SP_KINDS.map(function(q){var k=q[0],cur=sp[k]||'',au=spTaker(pl,{},k),ap=au?P(au.id):null;
   return '<div><div class="sm"><b>'+q[2]+' '+q[1]+'</b></div>'+(k==='fk'?spRoutine('fkr',sp.fkr||'shoot',[['shoot','Shoot'],['cross','Cross it in']]):k==='cor'?spRoutine('corr',sp.corr||'mix',[['mix','Mixed'],['near','Near post'],['far','Far post'],['short','Short']]):'<div class="mut sm" style="margin-top:4px">Taker</div>')+'<select data-c="sptk" data-k="'+k+'" style="width:100%;margin-top:4px"><option value="">Auto'+(ap?' ('+esc(ap.nm)+', '+Math.round(spSkill(ap,k))+')':'')+'</option>'+
    opts.slice().sort(function(a,b){return spSkill(b,k)-spSkill(a,k);}).map(function(p){return '<option value="'+p.id+'" '+(cur===p.id?'selected':'')+'>'+esc(p.nm)+' · '+Math.round(spSkill(p,k))+'</option>';}).join('')+'</select>'+
    (cur&&xi.indexOf(cur)<0?'<div class="w sm">Not in your XI: auto takes over</div>':'')+'</div>';}).join('')+'</div></div>';
}
document.addEventListener('change',function(e){
 var t=e.target;if(!t||!t.dataset||t.dataset.c!=='sptk'||!G||!G.lineup)return;
 var L=G.lineup;L.sp=L.sp||{};if(t.value)L.sp[t.dataset.k]=t.value;else delete L.sp[t.dataset.k];render();
});

/* ================= PICK YOUR SPOT: your own penalties in a live match =================
   The match stops and you choose where your taker shoots (6 spots). The keeper dives left, middle or right.
   The outcome is drawn from a seed made of the match, the minute and your choice, then the rest of the
   match is played again from that minute (liveChange), exactly as for any other change during a match. */
var PK_Z=[['TL','Top left'],['TC','Top middle'],['TR','Top right'],['BL','Bottom left'],['BC','Bottom middle'],['BR','Bottom right']];
var PK_HINT={TL:'Unstoppable if it goes in, but it can fly over',TR:'Unstoppable if it goes in, but it can fly over',TC:'Beats a diving keeper; risky if he stays',BC:'Cheeky: scores if he dives, an easy save if he stays',BL:'Safe and reliable, savable if he guesses right',BR:'Safe and reliable, savable if he guesses right'};
var PK_SECS=10;
function pk20(v){return clamp((v-40)/3.4,1,20);}   /* our 0-100 skills on the 1-20 scale the spot model uses */
function pkAutoZone(){return pickWeighted(PK_Z.map(function(z){return z[0];}),function(z){return {TL:.15,TC:.08,TR:.15,BL:.25,BC:.12,BR:.25}[z];});}
function pkResolve(z,taker,keeper){
 var top=z[0]==='T',col=z[1],h=pk20(spSkill(taker,'pen')),kr=keeper?pk20(spSkill(keeper,'gk')):8;
 var miss=clamp((top?(col==='C'?.12:.17):(col==='C'?.03:.05))+(12-h)*.012,.01,.4);
 var dive=pickWeighted(['L','C','R'],function(d){return d==='C'?.24:.38;});
 if(R()<miss)return {r:'miss',dive:dive};
 var sv=dive===col?(top?(col==='C'?.45:.2):(col==='C'?.9:.55))*clamp(1+(kr-12)*.03,.7,1.3):.02;
 return {r:R()<sv?'save':'goal',dive:dive};
}
function pkAsk(e){
 var o=e.k==='h'?'a':'h',gk=spKeeper(lvOn(o,e.m)),kp=gk?lvP(gk.id):null,tk=lvP(e.p);
 LV.pk={e:e,gk:gk?gk.id:null,left:PK_SECS};
 lvBanner('🎯 PENALTY!',true);
 var box=$('#lvpk');if(!box){box=document.createElement('div');box.id='lvpk';box.className='lvpk';var p=$('.lvp');if(p)p.appendChild(box);}
 box.innerHTML='<div class="pkc"><div class="pkt">🎯 PENALTY!</div><div class="pkq">Where should <b>'+esc(tk.nm)+'</b> shoot?</div><div class="mut sm">'+(kp?esc(kp.nm)+' is in goal. ':'')+'Pick a spot. If you don\'t choose in <b id="pks">'+PK_SECS+'s</b>, '+esc(spLast(tk.nm))+' decides himself.</div>'+
  '<div class="pkgoal">'+PK_Z.map(function(z){return '<button class="pkz" data-a="pkshoot" data-z="'+z[0]+'" title="'+esc(PK_HINT[z[0]])+'"><b>'+z[1]+'</b><small>'+esc(PK_HINT[z[0]])+'</small></button>';}).join('')+'</div></div>';
 box.style.display='flex';
 clearInterval(LV.pkT);LV.pkT=setInterval(function(){if(!LV||!LV.pk){clearInterval(LV&&LV.pkT);return;}LV.pk.left--;var s=$('#pks');if(s)s.textContent=Math.max(0,LV.pk.left)+'s';if(LV.pk.left<=0)pkShoot(null);},1000);
}
function pkShoot(z){
 if(!LV||!LV.pk)return;
 clearInterval(LV.pkT);
 var P0=LV.pk,e=P0.e,L=LV.cfg.L,res=LV.res,mine=!z;
 var tk=G.players[e.p],gk=P0.gk?G.players[P0.gk]:null;
 var key=(G.mp?G.mp.seed:'solo')+'|pk|'+res.h+'|'+res.a+'|'+e.m+'|'+(z||'auto');
 var out=withSeed(key,function(){if(!z)z=pkAutoZone();return pkResolve(z,tk,gk);});
 var zn=PK_Z.filter(function(q){return q[0]===z;})[0][1].toLowerCase(),kn=gk?spLast(gk.nm):'the keeper';
 var kd=out.dive==='C'?kn+' stays big in the middle':out.dive===z[1]?kn+' guesses right':kn+' dives the wrong way';
 var was=e.t==='G',now=out.r==='goal';
 e._pk=1;e.z=z;e.dv=out.dive;e.xg=.76;
 if(now){e.t='G';e.how='pen';e.as=null;e.asn=null;delete e.o;delete e.pen;delete e.gk;e.txt=tk.nm+' (penalty, '+zn+')';}
 else{e.t='X';e.pen=1;e.o=out.r==='save'?'sv':'w';e.gk=out.r==='save'&&gk?gk.id:null;delete e.how;e.txt=out.r==='save'?'Penalty saved! '+kn+' denies '+spLast(tk.nm)+' ('+zn+')':spLast(tk.nm)+' puts his penalty '+(z[0]==='T'?'over the bar':'wide')+' ('+zn+')';}
 var box=$('#lvpk');if(box){box.style.display='none';box.innerHTML='';}
 LV.pk=null;
 lvBanner(spLast(tk.nm)+' goes '+zn+(mine?' (his own choice)':'')+' · '+kd,true);
 /* play the rest of the match again from the penalty (late penalties just change the score) */
 if(was!==now){
  if(e.m<=88&&L){
   var nr;try{nr=liveChange(L,{at:e.m,sh:LV.shMods||null});}catch(er){console.error(er);nr=null;}
   if(nr){LV.res=nr;if(nr.nm)LV.nm=nr.nm;var idx=nr.ev.indexOf(e);if(idx<0)idx=nr.ev.length;LV.ei=idx;LV.sc={h:0,a:0};nr.ev.slice(0,idx).forEach(function(q){if(q.t==='G')LV.sc[q.k]++;});LV.pm=e.m-1;if(LV.cfg.onChange)LV.cfg.onChange(nr,e.m-1);}
  }else{var d=now?1:-1;if(e.k==='h')res.gh+=d;else res.ga+=d;if(res.rat[e.p]!=null)res.rat[e.p]+=now?1.4:-1.4;}
 }
 LV.hold=8;
}
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-a=pkshoot]');if(!b)return;ev.preventDefault();ev.stopPropagation();pkShoot(b.dataset.z);},true);

/* ================= LIVE CUP AND EUROPEAN MATCHES, PICK-YOUR-SPOT SHOOT-OUTS =================
   Solo careers: your cup or European match is played live like a league match (pick your spot for penalties).
   If it ends level (or level on aggregate), you take the shoot-out yourself: pick a spot for each of your
   kicks; the other side's kicks are taken automatically. The result is handed to the week (LIVEPRE) and the
   tie is decided by the shoot-out you took (res.so / res.pk, read by spDecide).
   Online rooms keep the automatic version: cup ties with people in them are settled before kick-off. */
function cupLiveFixture(){
 if(MP.on&&G.mp)return null;
 /* the week's cup or European match (a league game the same week is played instantly) */
 var f=userFixtureThisWeek(G.week+1).filter(function(x){return x.t!=='lg';});
 return f.length===1?f[0]:null;
}
function cupCanLive(){return !!cupLiveFixture();}
/* does this result go to penalties? cup: level; Europe: level on aggregate in the second leg, or a level final */
function cupNeedsPens(f,res){
 if(f.t==='cup')return res.gh===res.ga;
 var E=G.eu[f.t];if(!E)return false;var ev=E.sched[E.i];if(!ev||ev.k==='g')return false;
 if(ev.k==='f')return res.gh===res.ga;
 if(ev.l!==2)return false;
 var t=E.ties.filter(function(x){return x.h===G.user||x.a===G.user;})[0];if(!t||!t.r||!t.r[0])return false;
 /* second leg: home side is t.a */
 return t.r[0][0]+res.ga===t.r[0][1]+res.gh;
}
function cupLiveStart(){
 var f=cupLiveFixture();if(!f)return false;
 var L;try{L=liveStart({h:f.h,a:f.a});}catch(e){console.error(e);LIVEPRE=null;return false;}
 var hc=C(f.h),ac=C(f.a);
 openModal(lvHead(hc,ac,f.comp));var mx=$('.mx');if(mx)mx.style.display='none';
 lvStart({hc:hc,ac:ac,A:L.A,L:L,addEv:mdAddEv(),end:function(res){
  if(LIVEPRE)LIVEPRE.ko=1;
  var go=function(){setTimeout(mdFinish,900);};
  if(cupNeedsPens(f,res)){var c=$('#lvc');if(c)c.innerHTML='<div class="card"><b>Full time</b><div class="mut sm">Still level. It goes to penalties!</div></div>';setTimeout(function(){soLive(res,function(so){res.so=so;res.pk=so.w;go();});},1400);}
  else go();
 }});
 return true;
}
/* the takers and keepers as the match finished */
function spSoSides(res,side){
 var s=res.S&&res.S[side];if(!s)return null;
 var on=s.on.filter(function(x){return x.to>=90&&G.players[x.id];});if(!on.length)on=s.on.filter(function(x){return G.players[x.id];});
 var gk=spKeeper(on),pk=spPicks(s.lu).pen;
 var takers=on.filter(function(x){return !gk||x.id!==gk.id;}).sort(function(a,b){return (b.id===pk?99:0)-(a.id===pk?99:0)||spSkill(G.players[b.id],'pen')-spSkill(G.players[a.id],'pen');});
 if(gk)takers.push(gk);
 return {tk:takers,gk:gk};
}
function soLive(res,done){
 var us=LV.us||'h',S={h:spSoSides(res,'h'),a:spSoSides(res,'a')};
 if(!S.h||!S.a){done(spShootout(res,null));return;}
 var so={k:[],h:0,a:0,w:null},n={h:0,a:0},turn='h',base=(G.mp?G.mp.seed:'solo')+'|so|'+res.h+'|'+res.a+'|'+tAbs();
 var decided=function(){if(n.h<=5&&n.a<=5){if(so.h>so.a+(5-n.a)||so.a>so.h+(5-n.h))return true;if(n.h<5||n.a<5)return false;}return n.h===n.a&&so.h!==so.a;};
 var box=$('#lvpk');if(!box){box=document.createElement('div');box.id='lvpk';box.className='lvpk';var p=$('.lvp');if(p)p.appendChild(box);}
 box.style.display='flex';
 var nm=function(k){return k==='h'?LV.hc.nm:LV.ac.nm;};
 var dots=function(k){var l=so.k.filter(function(q){return q.k===k;});var h=l.map(function(q){return '<span class="pk '+(q.ok?'ok':'no')+'" style="opacity:1;animation:none">'+(q.ok?'●':'✕')+'</span>';}).join('');for(var i=l.length;i<5;i++)h+='<span class="pk" style="opacity:.35;animation:none;border:1px solid #5b6a86">·</span>';return h;};
 var head=function(msg){return '<div class="pkt">PENALTY SHOOT-OUT · '+so.h+' - '+so.a+'</div><div class="sorow"><span>'+esc(nm('h'))+'</span><div>'+dots('h')+'</div></div><div class="sorow"><span>'+esc(nm('a'))+'</span><div>'+dots('a')+'</div></div>'+(msg?'<div class="pkq" style="font-size:15px">'+msg+'</div>':'');};
 var last='';
 function kick(k,z){
  var me=S[k],op=S[k==='h'?'a':'h'],x=me.tk[n[k]%me.tk.length],p=G.players[x.id],g=op.gk?G.players[op.gk.id]:null,idx=so.k.length;
  var out=withSeed(base+'|'+idx+'|'+(z||'cpu'),function(){
   if(z){var r=pkResolve(z,p,g);return {ok:r.r==='goal',sv:r.r==='save',dive:r.dive};}
   var ps=clamp(0.75+(spSkill(p,'pen')-(g?spSkill(g,'gk'):60))/190-(n[k]>=5?0.03:0),0.5,0.9),ok=R()<ps;return {ok:ok,sv:!ok&&R()<0.65&&!!g};
  });
  n[k]++;if(out.ok)so[k]++;
  so.k.push({k:k,p:p.id,pn:p.nm,ok:out.ok?1:0,sv:out.sv?1:0,z:z||null});
  var zn=z?PK_Z.filter(function(q){return q[0]===z;})[0][1].toLowerCase():null,kn=g?spLast(g.nm):'the keeper';
  last=esc(spLast(p.nm))+(zn?' goes '+zn+' · '+(out.dive==='C'?kn+' stays in the middle':z&&out.dive===z[1]?kn+' guesses right':kn+' dives the wrong way'):'')+' · '+(out.ok?'<span class="g">SCORES!</span>':out.sv?'<span class="b">SAVED!</span>':'<span class="b">MISSES!</span>');
  turn=k==='h'?'a':'h';
  setTimeout(next,1100);
 }
 function next(){
  if(decided()){so.w=so.h>so.a?'h':'a';box.innerHTML='<div class="pkc">'+head(last+'<br>'+(so.w===us?'<span class="g">You win the shoot-out!</span>':'<span class="b">You lose the shoot-out.</span>'))+'</div>';setTimeout(function(){box.style.display='none';box.innerHTML='';done(so);},2600);return;}
  var k=turn,me=S[k],x=me.tk[n[k]%me.tk.length],p=G.players[x.id];
  if(k===us){
   var left=PK_SECS;
   box.innerHTML='<div class="pkc">'+head(last)+'<div class="pkq">Where should <b>'+esc(p.nm)+'</b> shoot?</div><div class="mut sm">Kick '+(n[k]+1)+(n[k]>=5?' · sudden death':'')+' · <b id="pks">'+left+'s</b>, then he decides himself.</div><div class="pkgoal">'+PK_Z.map(function(z){return '<button class="pkz" data-a="soshoot" data-z="'+z[0]+'" title="'+esc(PK_HINT[z[0]])+'"><b>'+z[1]+'</b><small>'+esc(PK_HINT[z[0]])+'</small></button>';}).join('')+'</div></div>';
   LV.so={pick:function(z){clearInterval(LV.soT);LV.so=null;kick(k,z||withSeed(base+'|auto|'+so.k.length,pkAutoZone));}};
   clearInterval(LV.soT);LV.soT=setInterval(function(){left--;var s=$('#pks');if(s)s.textContent=Math.max(0,left)+'s';if(left<=0&&LV.so)LV.so.pick(null);},1000);
  }else{
   box.innerHTML='<div class="pkc">'+head(last)+'<div class="pkq">'+esc(p.nm)+' steps up for '+esc(nm(k))+'…</div></div>';
   setTimeout(function(){kick(k,null);},900);
  }
 }
 next();
}
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-a=soshoot]');if(!b||!LV||!LV.so)return;ev.preventDefault();ev.stopPropagation();LV.so.pick(b.dataset.z);},true);

/* ================= LIVE PLAYER RATINGS =================
   Ratings during a match, worked out only from what has happened up to that minute, so nothing gives the
   result away. Everyone starts at 6.0 and moves with goals, assists, shots, saves, cards, goals conceded and
   how the game is going. At full time the match's real ratings take over (res.rat). Display only: no random draws. */
var LR_DEF={GK:1,CB:1,LB:1,RB:1,CDM:.6};
function lrNoise(id,salt){return ((hash(id+'|'+salt)%1000)/1000-.5);}
function liveRatings(res,upTo,nmOf){
 var out={},on={},gl={h:0,a:0},mins={};
 if(!res||!res.S)return out;
 if(upTo>=95&&res.rat)Object.keys(res.rat).forEach(function(id){out[id]={r:res.rat[id],k:null};});
 ['h','a'].forEach(function(k){(res.S[k].on||[]).forEach(function(x){if(x.from>upTo)return;var end=Math.min(x.to,upTo);
  var p=nmOf?nmOf(x.id):G.players[x.id],ov=p&&p.ovr||68,pl=Math.max(0,end-x.from)/90;
  mins[x.id]=end-x.from;on[x.id]={k:k,pos:x.pos,from:x.from,to:x.to,off:x.to<=upTo&&x.to<90};
  if(!out[x.id])out[x.id]={r:6.0+(ov-68)*0.012*Math.min(1,pl*2)+lrNoise(x.id,res.h+res.a)*0.5*pl,k:k};
  out[x.id].k=k;out[x.id].pos=x.pos;out[x.id].off=on[x.id].off;out[x.id].sub=!!x.sub;out[x.id].m=Math.round(end-x.from);});});
 if(upTo>=95&&res.rat)return out;
 var add=function(id,v){if(out[id])out[id].r+=v;};
 (res.ev||[]).forEach(function(e){
  if(e.m>upTo)return;
  if(e.t==='G'){gl[e.k]++;add(e.p,0.95);if(e.as)add(e.as,0.55);
   var o=e.k==='h'?'a':'h';Object.keys(on).forEach(function(id){var x=on[id];if(x.k===o&&x.from<=e.m&&x.to>e.m&&LR_DEF[x.pos])add(id,-0.2*LR_DEF[x.pos]);});}
  else if(e.t==='X'){if(e.pen)add(e.p,-0.45);else if(e.big&&e.o!=='sv')add(e.p,-0.12);else if(e.o==='sv'||e.o==='pst')add(e.p,0.06);
   if(e.gk)add(e.gk,e.pen?0.7:e.big?0.25:0.1);}
  else if(e.t==='Y')add(e.p,-0.25);
  else if(e.t==='R')add(e.p,-1.3);
 });
 /* the game so far: winning sides drift up, a clean sheet builds for the back line */
 Object.keys(on).forEach(function(id){var x=on[id],k=x.k,o=k==='h'?'a':'h',pl=Math.min(1,(mins[id]||0)/90),d=gl[k]-gl[o];
  add(id,clamp(d,-2,2)*0.17*pl);
  if(LR_DEF[x.pos]&&gl[o]===0)add(id,0.55*LR_DEF[x.pos]*Math.min(1,(Math.min(x.to,upTo)-x.from)/90));});
 Object.keys(out).forEach(function(id){out[id].r=clamp(out[id].r,3.5,10);});
 return out;
}
function lrCls(r){return r>=8?'r8':r>=7?'r7':r>=6.5?'r6':r>=6?'r5':'r4';}
function lrBadge(r){return '<span class="lrb '+lrCls(r)+'">'+r.toFixed(1)+'</span>';}
/* the panel next to the stats: both teams, best first, with the man of the match so far */
function lrPanelHtml(res,R,hc,ac,nmOf){
 var col=function(k,c){var l=Object.keys(R).filter(function(id){return R[id].k===k;}).sort(function(a,b){return R[b].r-R[a].r;});
  return '<div><div class="lrt">'+esc(c.nm)+'</div>'+l.map(function(id){var p=nmOf(id),x=R[id];return '<div class="lrr'+(x.off?' off':'')+(c.id===G.user?' me':'')+'"><span class="pos p'+(x.pos||p.pos)+'">'+(x.pos||p.pos)+'</span><span class="lrn">'+esc(spLast(p.nm))+(x.sub?' <i title="Came on">↑</i>':'')+(x.off?' <i title="Off">↓</i>':'')+'</span>'+lrBadge(x.r)+'</div>';}).join('')+'</div>';};
 var best=null,bs=0;Object.keys(R).forEach(function(id){if(R[id].r>bs&&(R[id].m||0)>=10){bs=R[id].r;best=id;}});
 return (best?'<div class="lrbest">⭐ Best so far: <b>'+esc(nmOf(best).nm)+'</b> '+lrBadge(bs)+'</div>':'')+'<div class="lrgrid">'+col('h',hc)+col('a',ac)+'</div>';
}
