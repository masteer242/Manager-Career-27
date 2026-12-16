'use strict';
/* ================= WORLD SETTINGS: chosen when a career (or online room) is created =================
   G.set.regens  true/false   legend regen free agents (young players named after retired greats)
   G.set.gems    true/false   hidden gems in made-up squads at smaller clubs
   G.set.talent  easy|normal|hard   how common and how pricey high-potential generated players are
   G.set.growth  high|medium|low    how fast players improve and how much their potential moves
   G.set.diff    classic|tough|hard  how much opponents raise their game against human-managed clubs
   G.set lives in the save and is the host's in an online room, so every friend's world uses the same values.
   Nothing here draws random numbers outside code that already did, so online worlds stay identical. */

var WS_DEF={regens:false,gems:false,talent:'normal',growth:'medium',diff:'hard'};
function wsGet(k){var s=(typeof G!=='undefined'&&G&&G.set)||{};return s[k]!=null?s[k]:WS_DEF[k];}
/* old saves were made with gems on, so only an explicit "off" turns them off */
function wsGems(){var s=(typeof G!=='undefined'&&G&&G.set)||{};return s.gems!==false;}

var WS_TALENT={
 easy:  {gem:1.8, val:0.7, pot:2,   wk:0.08,wkb:6},
 normal:{gem:1,   val:1,   pot:0,   wk:0,   wkb:0},
 hard:  {gem:0.45,val:1.3, pot:-2.5,wk:0,   wkb:0}
};
function wsTal(){return WS_TALENT[wsGet('talent')]||WS_TALENT.normal;}
var WS_GROWTH={high:1.3,medium:1,low:0.7};
function wsGrow(){return WS_GROWTH[wsGet('growth')]||1;}

/* ---- generated talent ---- */
/* made-up prospects (squads, intakes): easy gives bigger ceilings and an extra chance of a big one, hard smaller */
(function(){
 var gp=genProspect;
 genProspect=function(){
  var o=gp.apply(this,arguments),t=wsTal();
  if(t.pot>0){o.pot=clamp(Math.round(o.pot+t.pot+(R()<t.wk?t.wkb:0)),o.ovr+2,94);}
  else if(t.pot<0){o.pot=clamp(Math.round(o.pot+t.pot-(o.pot>=84?2:0)),o.ovr+2,94);}
  return o;
 };
})();
/* hidden gems: how often they turn up */
(function(){
 var gg=genGems;
 genGems=function(c,l,base){
  if(!wsGems())return;
  var t=wsTal(),k=GEM_KID,b=GEM_BLOOM;
  GEM_KID=k*t.gem;GEM_BLOOM=b*t.gem;
  try{gg(c,l,base);}finally{GEM_KID=k;GEM_BLOOM=b;}
 };
})();
/* prices: the potential part of a made-up player's value is cheaper on easy and dearer on hard
   (real players keep their normal prices) */
(function(){
 var cv=calcVal;
 calcVal=function(p){
  var v=cv(p),f=wsTal().val;
  if(f!==1&&!p.real){
   var gap=(typeof visGap==='function'?visGap(p):Math.max(0,p.pot-p.ovr))*(p.age<=19?0.55:p.age<=22?0.4:p.age<=25?0.2:0);
   if(gap>0)v=Math.max(0.02,v*Math.exp(0.115*gap*(f-1)));
  }
  return v;
 };
})();

/* ---- legend regens: affordable, happy to join any club in any division ---- */
function regenFree(p){return !!(p&&p.regen&&!p.club);}
/* wage asked by an unattached regen: priced on what he is now, not on his ceiling */
function regenWage(p,c){
 var v=150*Math.exp(0.115*(p.ovr-90))*ageMult(p.age);
 return Math.max(0.5,8*Math.pow(v,0.78)*wageFactor(c?c.lg:'ENG2')*0.85);
}
(function(){
 var wd=wageDemand;
 wageDemand=function(p,c){return regenFree(p)?regenWage(p,c):wd(p,c);};
 var it=interest;
 interest=function(p,c,off){
  if(!regenFree(p))return it(p,c,off);
  off=off||{};
  var w=regenWage(p,c),wo=off.wage!=null?off.wage:w,wr=wo/w;
  if(wr<0.82)return {ok:false,hard:false,score:40,reasons:['Wage offer is too low'],wage:w,dr:0};
  return {ok:true,hard:false,score:clamp(Math.round(75+(wr-1)*40),60,100),reasons:['Just wants a chance to play'],wage:w,dr:0};
 };
})();

/* ---- player growth ---- */
(function(){
 var ag=annualGrowth;
 annualGrowth=function(p,cl){var g=ag(p,cl);return g>0?g*wsGrow():g;};
 /* monthly potential creep (growMonth) */
 var gm=growMonth;
 growMonth=function(p){
  var m=wsGrow();if(m===1)return gm(p);
  var old=p.pot;gm(p);
  if(p.pot>old)p.pot=Math.max(p.ovr,Math.min(99,old+(p.pot-old)*m));
 };
 /* end-of-season potential review (potential.js): bigger rises on high growth, bigger stalls on low */
 if(typeof potReviewPlayer==='function'){
  var pr=potReviewPlayer;
  potReviewPlayer=function(p){
   var r=pr(p),m=wsGrow();
   if(r&&m!==1&&r.d)r.d=r.d>0?r.d*m:r.d/m;
   return r;
  };
 }
})();

/* ---- match difficulty ----
   Matches involving a human-managed club (yours, or a friend's online):
   - the better side is a clearer favourite: once the gap is more than a few points it gets an edge on top
     of the normal model, so a strong team usually beats a weak one (on every level, Classic included);
   - Competitive/Hard: computer clubs raise their game a little against people, and in games between two
     people the weaker side gets a small lift, so close games stay close.
   Ratings themselves are untouched. Deterministic, so every world plays a match the same way. */
var WS_DIFF={
 classic:{ai:0,  h2h:0,  edge:0.8,adapt:99},
 tough:  {ai:1,  h2h:1,  edge:0.8,adapt:99},
 hard:   {ai:2,  h2h:1.5,edge:0.75,adapt:99}
};
function wsDiff(){return WS_DIFF[wsGet('diff')]||WS_DIFF.hard;}
function wsHuman(id){
 if(typeof MP!=='undefined'&&MP.on&&G.mp&&MP.isHumanId)return MP.isHumanId(id);
 return id===G.user;
}
function wsStr(r){return (r.att+r.mid+r.def)/3;}
/* before ratings are worked out: a much weaker computer club can set up to counter (off on every level for now) */
function wsMatchPrep(hc,ac,hl,al){
 var D=wsDiff();if(D.adapt>=99)return;
 var hh=wsHuman(hc.id),ah=wsHuman(ac.id);if(hh===ah)return;
 var hr=teamR(hc,hl),ar=teamR(ac,al);
 var aiLu=hh?al:hl,gap=hh?wsStr(hr)-wsStr(ar):wsStr(ar)-wsStr(hr);
 if(gap<D.adapt)return;
 var t=Object.assign({},aiLu.tac||{});t.press='low';aiLu.tac=t;
}
/* after ratings */
function wsMatchLift(hc,ac,hr,ar){
 var D=wsDiff(),hh=wsHuman(hc.id),ah=wsHuman(ac.id);if(!hh&&!ah)return;
 function add(r,x){r.att+=x;r.mid+=x;r.def+=x*0.4;}
 var gap=wsStr(hr)-wsStr(ar),g=Math.abs(gap),strong=gap>0?hr:ar,weak=gap>0?ar:hr;
 if(g>3)add(strong,Math.min(7,(g-3)*D.edge));           /* the better side is a clear favourite */
 if(hh&&ah){if(D.h2h)add(weak,clamp((g-3)*0.15,0,D.h2h));}  /* two people: keep it competitive */
 else if(D.ai)add(hh?ar:hr,D.ai);                         /* computer clubs raise their game a little */
}

/* ---- setup screen ---- */
var WS_UI=[
 ['talent','GENERATED TALENT',[['easy','Easy'],['normal','Normal'],['hard','Hard']],{
  easy:'High-potential made-up players turn up often and cost less.',
  normal:'Made-up players as they were before hidden gems were added.',
  hard:'High-potential made-up players are rare and cost more.'}],
 ['growth','PLAYER GROWTH',[['high','High'],['medium','Medium'],['low','Low']],{
  high:'Players improve faster and their potential rises more.',
  medium:'Standard development.',
  low:'Slow development: potential rises less and stalls more.'}],
 ['diff','MATCH DIFFICULTY',[['classic','Classic'],['tough','Competitive'],['hard','Hard']],{
  classic:'Matches decided by ratings and tactics. The better team is a clear favourite.',
  tough:'Computer clubs raise their game a little against you. Games against friends stay a bit closer.',
  hard:'Computer clubs raise their game against you, so big games are tight and even weaker sides need beating. The better team still usually wins.'}]
];
function wsSetupHtml(ds){
 var h='<div class="mut sm" style="margin:14px 0 8px;font-weight:600">WORLD</div>';
 WS_UI.forEach(function(q){
  var v=ds[q[0]]!=null?ds[q[0]]:WS_DEF[q[0]];
  h+='<div style="margin-bottom:12px"><div class="mut sm" style="margin-bottom:4px">'+q[1]+'</div>'+seg(q[0],v,q[2])+'<div class="mut sm" style="margin-top:4px">'+q[3][v]+'</div></div>';
 });
 h+='<label class="row sm" style="margin-bottom:6px"><input type="checkbox" data-c="wschk" data-k="allTime" '+(ds.allTime?'checked':'')+'> <span><b>All-time squads</b>: every Premier League club and 13 European giants (Real Madrid, Barcelona, Bayern, Milan, Juventus...) start with their greatest ever players at their peak. Other clubs keep their real squads.</span></label>';
 h+='<label class="row sm"><input type="checkbox" data-c="wschk" data-k="regens" '+(ds.regens?'checked':'')+'> Legend regen free agents (young players named after every EA FC Icon and Hero, about 200: wages never above £75k a week, happy to join and stay at any club)</label>';
 h+='<label class="row sm" style="margin-top:6px"><input type="checkbox" data-c="wschk" data-k="gems" '+(ds.gems?'checked':'')+'> Hidden gems (high-potential players at smaller clubs, priced low until found)</label>';
 return h;
}
function wsSummaryHtml(){
 var lab=function(k){var q=WS_UI.filter(function(x){return x[0]===k;})[0],v=wsGet(k);return q?(q[2].filter(function(o){return o[0]===v;})[0]||[0,v])[1]:v;};
 return '<span>Generated talent</span><b>'+lab('talent')+'</b><span>Player growth</span><b>'+lab('growth')+'</b><span>Match difficulty</span><b>'+lab('diff')+'</b>'+
  '<span>Squads</span><b>'+(G.set.allTime?'All-time':'2026-27')+'</b><span>Legend regens</span><b>'+(G.set.regens?'On':G.set.regens===false?'Off':'Old world')+'</b><span>Hidden gems</span><b>'+(wsGems()?'On':'Off')+'</b>';
}
document.addEventListener('change',function(e){
 var t=e.target;if(!t.dataset||t.dataset.c!=='wschk')return;
 UI.setup.set[t.dataset.k]=t.checked;
});
