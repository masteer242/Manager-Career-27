'use strict';
/* ================= SIM RUN: "Simulate to…" =================
   - Runs to the target without stopping for inbox decisions: the assistant answers them (simAutoDecide in ui2.js).
     The only stops are the target itself, the end of the season (before rollover), being sacked, or pressing Stop.
   - A results ticker (#simbar) shows every match you play as the run goes.
   - Online: the "Waiting for your friends" pop-up no longer flashes up every week; the ticker shows who you are waiting
     for instead. Friends get an invite to simulate along with you (or follow automatically if they ticked that), and
     the room is polled quickly while a week is waiting, so a shared run takes seconds rather than minutes.
   Nothing here touches the simulation itself: every week still goes through MP.gate + stepWeek, so worlds stay identical. */
var SIMRUN={on:false,log:[],n:0,stop:0,lbl:'',stopT:0,startT:0,showWait:0,done:null,declined:{}};

function simStopWeek(w){return w>46?46:w-1;}
function simLabel(w){return w>46?'the end of the season':dateOf(w).replace(/ 20\d\d$/,'')+' (week '+w+')';}

function simUntil(w){
 if(advancing)return;
 if(G.over){overModal();return;}
 simAutoDecide();
 if(pendingDecisions().length){toast('Answer your pending decisions first.');UI.screen='inbox';render();return;}
 if(MP.wait){MP.showWait();return;}
 if(G.week+1>=w){toast('That is already your next week.');return;}
 if(G.week>=46){toast('The season is over: press End season');return;}
 advancing=true;
 SIMRUN.on=true;SIMRUN.log=[];SIMRUN.n=0;SIMRUN.stop=0;SIMRUN.showWait=0;SIMRUN.done=null;SIMRUN.w=w;
 SIMRUN.lbl=simLabel(w);SIMRUN.startT=tAbs();SIMRUN.stopT=tAbs()-G.week+simStopWeek(w);
 if(MP.on&&G.mp&&G.mp.friends.length)MP.putMe({sim:{to:SIMRUN.stopT,from:SIMRUN.startT,at:Date.now(),lbl:SIMRUN.lbl}});
 closeModal();simBar();
 var finish=function(msg,scr){
  advancing=false;SIMRUN.on=false;SIMRUN.done=msg;
  if(MP.on&&G.mp)MP.putMe({sim:null});
  if(scr)UI.screen=scr;render();simBar();if(msg)toast(msg);
 };
 (function loop(){
  var go=function(){
   try{stepWeek();}catch(e){console.error(e);finish('Error: '+e.message);return;}
   SIMRUN.n++;simCollect();
   if(G.over||G.seasonSummary&&!G.seasonSummary.shown){finish(null);checkEnd();return;}
   simAutoDecide();
   if(G.simAuto===false&&pendingDecisions().length){finish('Stopped after '+simWk(SIMRUN.n)+': a decision needs you.','inbox');return;}
   /* a run never rolls the season over by itself: it stops after the final week so the tables and stats can be read first */
   if(G.week===46&&w>46){finish('Season finished: check the tables and stats, then press End season','league');return;}
   if(G.week+1>=w||G.week===0){finish('Simulated '+simWk(SIMRUN.n),'calendar');return;}
   if(SIMRUN.stop){finish('Stopped after '+simWk(SIMRUN.n),'calendar');return;}
   simBar();setTimeout(loop,0);
  };
  if(!MP.on){go();return;}
  MP.gate().then(function(ok){if(ok)go();else finish(SIMRUN.n?'Stopped after '+simWk(SIMRUN.n):'Simulation cancelled');});
 })();
}
function simWk(n){return n+' week'+(n===1?'':'s');}
/* this week's matches for my club (stepWeek puts them at the front of G.res) */
function simCollect(){
 G.res.filter(function(r){return r.y===G.year&&r.w===G.week&&(r.h===G.user||r.a===G.user);}).slice().reverse().forEach(function(r){SIMRUN.log.push(r);});
}
function simRecord(){
 var w=0,d=0,l=0;
 SIMRUN.log.forEach(function(r){var u=r.h===G.user,gf=u?r.gh:r.ga,ga=u?r.ga:r.gh;if(r.win?r.win===G.user:gf>ga)w++;else if(!r.win&&gf===ga)d++;else l++;});
 return 'W'+w+' D'+d+' L'+l;
}
function simBar(){
 if(typeof document==='undefined')return;
 var b=document.getElementById('simbar');
 if(!SIMRUN.on&&!SIMRUN.done){if(b)b.remove();return;}
 if(!b){b=document.createElement('div');b.id='simbar';document.body.appendChild(b);}
 var rows=SIMRUN.log.slice(-8).reverse().map(function(r){
  return '<div class="sbr">'+resChip(r)+' <span class="mut">wk '+r.w+'</span> '+esc(C(r.h).nm)+' <b>'+r.gh+'-'+r.ga+'</b> '+esc(C(r.a).nm)+(r.pens?' <span class="mut">(pens)</span>':'')+' <span class="mut">'+esc(r.comp)+'</span></div>';
 }).join('')||'<div class="mut sm">No matches yet</div>';
 var status='';
 if(SIMRUN.on&&MP.wait){
  var list=MP.waiting();
  status=list.length?'Waiting for '+list.map(function(x){var m=x.m||{};return esc(x.f.name)+' ('+(MP.online&&!MP.online(x.f.uid)?'game closed':m.sim?'simulating':m.week!=null?'at week '+m.week:'not started')+')';}).join(', '):'Syncing with friends…';
 }
 var head=SIMRUN.on?'Simulating to '+esc(SIMRUN.lbl)+' · week '+G.week+' · '+dateOf(G.week).replace(/ 20\d\d$/,''):esc(SIMRUN.done||('Simulated '+simWk(SIMRUN.n)));
 b.innerHTML='<div class="sbh"><b>'+head+'</b><span class="spacer"></span><span class="sm">'+simRecord()+'</span></div>'+
  (status?'<div class="sbs sm">'+status+'</div>':'')+'<div class="sbl">'+rows+'</div>'+
  '<div class="row" style="margin-top:6px;gap:6px">'+
  (SIMRUN.on?(MP.wait?'<button class="btn sm" data-a="simwait">Details</button>':'')+'<span class="spacer"></span><button class="btn sm d" data-a="simstop">Stop</button>'
   :'<span class="spacer"></span><button class="btn sm" data-a="simclose">Close</button>')+'</div>';
}
Object.assign(ACT,{
 simstop:function(){if(!SIMRUN.on)return;SIMRUN.stop=1;if(MP.wait){MP.cancelWait();}else toast('Stopping after this week…');},
 simclose:function(){SIMRUN.done=null;simBar();},
 simwait:function(){SIMRUN.showWait=1;MP.showWait();},
 simjoin:function(d){closeModal();if(d.f==='1')G.simFollow=true;simUntil(+d.w);},
 simno:function(d){SIMRUN.declined[d.k]=1;closeModal();}
});

/* while a run is going, the waiting pop-up stays hidden (the ticker shows it) unless Details was pressed */
var _srShowWait=MP.showWait;
MP.showWait=function(){
 if(SIMRUN.on&&!SIMRUN.showWait){simBar();return;}
 return _srShowWait.apply(this,arguments);
};
var _srCheck=MP.check;
MP.check=function(){var r=_srCheck.apply(this,arguments);if(!MP.wait)SIMRUN.showWait=0;if(SIMRUN.on)simBar();return r;};

/* ---- invites: a friend started a run, ask to join it (or follow automatically) ---- */
MP.simInvite=function(){
 if(!MP.on||!G||!G.mp||!G.mp.friends.length||SIMRUN.on||advancing||MP.wait||G.over)return;
 if(UI.mq&&UI.mq.length||(typeof MD!=='undefined'&&MD)||G.seasonSummary&&!G.seasonSummary.shown)return;
 var md=document.getElementById('mod');if(md&&md.innerHTML)return;
 var now=tAbs(),best=null;
 G.mp.friends.forEach(function(f){var m=MP.members[f.uid],s=m&&m.sim;
  if(!s||!(s.to>now)||Date.now()-(s.at||0)>15*60000||(m.t||0)<now-1)return;
  var k=f.uid+'|'+s.at;if(SIMRUN.declined[k])return;
  if(!best||s.to>best.s.to)best={f:f,s:s,k:k};});
 if(!best)return;
 var w=G.week+(best.s.to-now)+1;if(w>47)w=47;
 if(G.simFollow){toast(best.f.name+' is simulating: following along');simUntil(w);return;}
 openModal('<h2>'+esc(best.f.name)+' is simulating</h2><div class="mut sm" style="margin-bottom:10px">'+esc(best.f.name)+' is simulating to '+esc(simLabel(w))+'. Online, every week waits until everyone has played it, so their run only moves as fast as yours. Join in to simulate together, with your current lineup.</div>'+
  '<label class="row sm" style="gap:6px;cursor:pointer"><input type="checkbox" id="simfol"> Always join my friends’ simulations automatically</label>'+
  '<div class="row" style="margin-top:12px;gap:8px"><button class="btn p" data-a="simjoin" data-w="'+w+'" data-f="0" id="simjoinb">Simulate with them</button><span class="spacer"></span><button class="btn" data-a="simno" data-k="'+esc(best.k)+'">Not now</button></div>');
 var cb=document.getElementById('simfol'),jb=document.getElementById('simjoinb');
 if(cb&&jb)cb.addEventListener('change',function(){jb.dataset.f=cb.checked?'1':'0';});
};
var _srOnMembers=MP.onMembers;
MP.onMembers=function(){var r=_srOnMembers.apply(this,arguments);setTimeout(MP.simInvite,0);return r;};
if(typeof afterWeek==='function'){var _srAW=afterWeek;afterWeek=function(){var r=_srAW.apply(this,arguments);setTimeout(MP.simInvite,100);return r;};}
