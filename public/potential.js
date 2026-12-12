/* ---------- end-of-season potential review (ages up to 29) ----------
   Young players who play a lot and play well can raise their potential (POT).
   Young players who barely play (and are not regulars on the bench either) can see it slip a little.
   Called from endSeason() BEFORE stats are reset and players age.

   What counts (all from the season just finished):
   - minutes played (p.mn) and the level of the league they played in
   - average match rating (p.s.rs / p.s.rn, recorded in applyMatch)
   - goals + assists per game for attacking players
   - age (the younger, the bigger the jump), how close they are to their ceiling,
     your coaches and individual development plans
*/
var POTB={
 fullMins:2700,      /* ~30 full games = a regular starter */
 avgRating:6.35,     /* a typical regular's season average in this engine */
 minScore:0.75,      /* performance score needed for any boost */
 scale:2.4,          /* score -> potential points */
 capYoung:6,         /* most a 20-or-under can gain in one season */
 capOld:4,           /* most anyone older can gain */
 maxPot:95,          /* boosts never push potential above this (unless it already is) */
 dropMins:400        /* under this many minutes a 19-23 year old can stall */
};
/* potential can rise until 29 (growth stops at 30), with smaller jumps as players get older */
function potAgeFactor(a){return a<=18?1.35:a<=20?1.2:a<=22?1:a===23?0.85:a===24?0.7:a===25?0.6:a===26?0.5:a===27?0.4:a<=29?0.3:0;}
function potSeasonAvg(p){
 var s=p.s||{};
 if(s.rn>=5)return s.rs/s.rn;
 if(p.rh&&p.rh.length>=3)return p.rh.reduce(function(a,b){return a+b;},0)/p.rh.length;
 return null;
}
/* returns {d:change, why:text} for one player, or null for no change */
function potReviewPlayer(p){
 var age=p.age;
 var af=potAgeFactor(age);if(!af)return null;
 var cl=p.club?G.clubs[p.club]:null;if(!cl)return null;
 var pc=p.loan&&G.clubs[p.loan]?G.clubs[p.loan]:cl;   /* on loan: the level he actually played at */
 var lg=LG[pc.lg],r=lg?lg.r:60;
 var lq=clamp((r-45)/48,0.35,1.05);
 var mins=p.mn||0,share=clamp(mins/POTB.fullMins,0,1);
 var apps=(p.s&&p.s.m)||0,avg=potSeasonAvg(p);
 var gap=p.pot-p.ovr;
 var inAcademy=cl.yth&&cl.yth.indexOf(p.id)>=0;

 /* --- stalled development: young, out of the academy, hardly played --- */
 if(age>=19&&age<=23&&!inAcademy&&!(p.inv>=0.4)&&!p.loan&&mins<POTB.dropMins&&apps<8&&!(p.inj>8)&&gap>=6){
  var x=R();
  if(p.inv>=0.25){if(x<0.12)return {d:-1,why:'only reserve-team football ('+mins+' first-team mins)'};return null;}   /* regular reserve football slows a stall */
  if(x<0.10)return {d:-2,why:'barely played ('+mins+' mins)'};
  if(x<0.32)return {d:-1,why:'barely played ('+mins+' mins)'};
  return null;
 }
 if(avg===null||apps<5)return null;

 /* --- performance score --- */
 var rel=avg-POTB.avgRating;
 if(rel<0.15)return null;          /* must have been clearly better than an average regular */
 var S=clamp(rel*2,-1,2.2)*(0.3+0.7*share)+0.35*share*lq;
 var att=['ST','RW','LW','CAM'].indexOf(p.pos)>=0;
 if(att&&apps>0){var gpg=(p.s.g+0.6*p.s.as)/apps;S+=0.25*clamp(gpg/0.5,0,1);}
 S*=0.55+0.45*lq;                  /* starring in a weaker league counts for less */
 if(S<POTB.minScore)return null;
 if(age>=27&&S<1.0)return null;    /* from 27, only after a strong year */

 /* --- modifiers --- */
 var hf=gap<=3?1.3:gap>=15?0.7:1;           /* already at the ceiling? the ceiling moves */
 var pf=p.pot<80?1.1:p.pot<86?1:p.pot<90?0.75:p.pot<93?0.5:0.3;  /* harder to raise an already world-class ceiling */
 var tr=0.95+((cl.st&&cl.st.coach)||2)*0.03;
 if(cl.id===G.user&&G.train&&G.train.indiv&&G.train.indiv.indexOf(p.id)>=0)tr*=1.15;

 var b=(S-0.5)*af*hf*pf*tr*POTB.scale+gauss()*0.5;
 var breakout=age<=21&&share>=0.75&&avg>=POTB.avgRating+0.55&&lq>=0.9&&R()<0.35;
 if(breakout)b+=ri(1,2);
 var d=Math.round(b);if(d<1)return null;
 d=Math.min(d,age<=20?POTB.capYoung:POTB.capOld);
 var why=mins+' mins'+(avg?', avg rating '+avg.toFixed(2):'')+(breakout?', breakout season':'');
 return {d:d,why:why};
}
/* run for every player; returns the user's changes for the inbox / season summary */
function seasonPotentialReview(){
 var mine=[];
 /* each player draws from their own seeded stream, so online worlds with different player sets stay in step */
 (function(){
  Object.keys(G.players).forEach(function(id){
   var p=G.players[id];if(!p||!p.club)return;
   /* in online games other humans' players come from their own save */
   if(typeof MP!=='undefined'&&MP.on&&G.mp&&p.club!==G.user&&MP.isHumanId(p.club))return;
   var res=seeded('pot|'+id,function(){return potReviewPlayer(p);});if(!res)return;
   var old=p.pot,cap=Math.max(POTB.maxPot,Math.round(old));
   var nw=clamp(old+res.d,p.ovr,res.d>0?cap:99);
   var d=Math.round(nw)-Math.round(old);if(!d)return;
   p.pot=nw;
   p.potLog=(p.potLog||[]);p.potLog.push({y:G.year,d:d});if(p.potLog.length>6)p.potLog.shift();
   var cl=G.clubs[p.club];
   if(p.club===G.user)mine.push({id:id,nm:p.nm,age:p.age,pos:p.pos,d:d,pot:Math.round(nw),why:res.why});
   else if(d>=3&&nw>=85)quiet(function(){addNews('season',p.nm+' ('+cl.nm+') is tipped for the very top after a breakout season',id);});
  });
 })();
 mine.sort(function(a,b){return b.d-a.d;});
 if(mine.length){
  var up=mine.filter(function(m){return m.d>0;}),dn=mine.filter(function(m){return m.d<0;});
  var body=(up.length?'Potential up: '+up.map(function(m){return m.nm+' +'+m.d+' (now '+m.pot+'; '+m.why+')';}).join('; ')+'. ':'')+
   (dn.length?'Development stalled: '+dn.map(function(m){return m.nm+' '+m.d+' (now '+m.pot+'; '+m.why+')';}).join('; ')+'. Give young players minutes, or loan them out.':'');
  addMsg('info','Potential review '+seasonLabel(G.year),body,{pid:mine[0].id});
 }
 return mine;
}
function potTrend(p){
 var l=p.potLog&&p.potLog[p.potLog.length-1];
 if(!l||l.y<G.year-1)return '';
 return l.d>0?' <span class="g" title="Potential change after last season">▲'+l.d+'</span>':' <span class="b" title="Potential change after last season">▼'+(-l.d)+'</span>';
}
