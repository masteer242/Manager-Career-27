/* ============ Calendar: look through the season and simulate until a chosen game ============ */
NAV.splice(NAV.length-2,0,['calendar','📅','Calendar']);

function calEvents(w){
 var ev=[],uc=U(),lid=uc.lg;
 G.lw[lid].forEach(function(wk,r){if(wk===w)G.fix[lid][r].forEach(function(m){if(m[0]===G.user||m[1]===G.user)ev.push({t:'lg',comp:LG[lid].n,h:m[0],a:m[1],r:r+1});});});
 var cp=G.cups[LG[lid].cup];
 if(cp&&!cp.done&&cp.alive.indexOf(G.user)>=0){
  cp.wk.forEach(function(x,i){
   if(i<cp.rnd||x!==w)return;
   var nm=cp.nm+' · '+CUPRN[8-cp.nr+i];
   if(i===cp.rnd&&cp.dr){var pr=cp.dr.pairs.filter(function(q){return q[0]===G.user||q[1]===G.user;})[0];if(pr)ev.push({t:'cup',comp:nm,h:pr[0],a:pr[1]});else ev.push({t:'cup',comp:nm,tbd:'bye'});}
   else ev.push({t:'cup',comp:nm,tbd:'if you advance'});
  });
 }
 ['ucl','uel'].forEach(function(e){
  var E=G.eu[e];if(!E||E.champ)return;
  var inGroup=E.groups&&euGroupOf(E,G.user)>=0;
  E.sched.forEach(function(s,j){
   if(j<E.i||s.w!==w)return;
   if(s.k==='g'){
    if(!inGroup||E.i>=6&&j<E.i)return;
    var gi=euGroupOf(E,G.user);(E.gfix[gi][s.i]||[]).forEach(function(pr){if(pr[0]===G.user||pr[1]===G.user)ev.push({t:e,comp:E.nm+' · Group matchday '+(s.i+1),h:pr[0],a:pr[1]});});
   }else{
    var mine=E.ties&&E.ties.some(function(t){return t.h===G.user||t.a===G.user;});
    if(j===E.i&&mine){E.ties.forEach(function(t){if(t.h!==G.user&&t.a!==G.user)return;var l=s.k==='f'?0:s.l;ev.push({t:e,comp:E.nm+' · '+E.stages[s.s]+(l?' (leg '+l+')':''),h:l===2?t.a:t.h,a:l===2?t.h:t.a});});}
    else if(inGroup||mine)ev.push({t:e,comp:E.nm+' · '+E.stages[s.s]+(s.l?' (leg '+s.l+')':''),tbd:'if you qualify'});
   }
  });
 });
 return ev;
}

/* ---- "simulate to" targets: January window, deadline day, next PvP game, next cup / European tie, end of season ---- */
function calOpp(e){return e.h===G.user?e.a:e.h;}
function calIsPvp(e){return !!(MP.on&&G.mp&&e&&!e.tbd&&MP.isFriendClub(calOpp(e)));}
function calFind(test,from){for(var w=from||G.week+1;w<=46;w++){if(calEvents(w).some(test))return w;}return 0;}
function calMarks(w){
 var m=[];
 if(w===1)m.push('🔁 Summer window open (closes after week 5)');
 if(w===5)m.push('🔁 Summer deadline day');
 if(w===JAN_OPEN)m.push('🔁 January window opens');
 if(w===JAN_CLOSE)m.push('🔁 January deadline day (window shuts 31 Jan)');
 if(w===46)m.push('🏁 Final week of the season');
 return m;
}
function simTargets(){
 var nxt=G.week+1,t=[],online=!!(MP.on&&G.mp&&G.mp.friends&&G.mp.friends.length);
 var add=function(ic,lbl,w,why){
  var ok=w&&w>nxt&&!why;
  if(!why&&w===nxt)why='It is your next week: just press Continue';
  t.push({ic:ic,lbl:lbl,w:w,ok:ok,why:why||'',when:ok?(w>46?'Stops after the final game, before '+seasonLabel(G.year)+' rolls over':'Stops at week '+(w-1)+' · '+dateOf(w-1).replace(/ 20\d\d$/,'')):''});
 };
 /* next game against a friend (league meetings are known all season; cup / European meetings once drawn) */
 var pw=online?calFind(calIsPvp,nxt):0;
 add('🆚','Next PvP game',pw,!online?'Only in an online room with friends':(!pw?'No game against a friend scheduled yet':''));
 /* windows: open while G.week is JAN_OPEN..JAN_CLOSE; stop on the first open week / on deadline day */
 add('🔁','January window opens',JAN_OPEN+1,G.week>=JAN_OPEN?(G.week<=JAN_CLOSE?'The January window is open now':'Already passed this season'):'');
 add('⏰','January deadline day',JAN_CLOSE+1,G.week>=JAN_CLOSE?(G.week===JAN_CLOSE?'It is deadline day now':'Already passed this season'):'');
 add('🏆','Next cup tie',calFind(function(e){return e.t==='cup'&&e.tbd!=='bye';},nxt),'');
 if(!t[t.length-1].w)t[t.length-1].why='No cup tie left this season';
 add('⭐','Next European game',calFind(function(e){return e.t==='ucl'||e.t==='uel';},nxt),'');
 if(!t[t.length-1].w)t[t.length-1].why='No European game left this season';
 add('🏁','End of season',99,G.week>=46?'The season is over: press End season':'');
 return t;
}
function simTargetBtns(cls){
 return simTargets().map(function(x){
  return '<button class="btn '+(cls||'')+'" '+(x.ok?'data-a="simto" data-w="'+x.w+'"':'disabled')+' title="'+esc(x.ok?x.when:x.why)+'">'+x.ic+' '+esc(x.lbl)+(x.ok?'<div class="mut sm">'+esc(x.when)+'</div>':'<div class="mut sm">'+esc(x.why)+'</div>')+'</button>';
 }).join('');
}
ACT.simmenu=function(){
 openModal('<h2>Simulate to…</h2><div class="mut sm" style="margin-bottom:10px">Every week before the target is simulated with your current lineup, and you stop just before it so you can set up. Your assistant handles routine inbox decisions; a big decision, or the end of the season, stops the run early.'+(MP.on&&G.mp?' Online, you still wait for friends at sync points along the way.':'')+'</div><div class="simgrid">'+simTargetBtns()+'</div>'+simAutoToggle()+'<div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" data-a="go" data-s="calendar">Open the full calendar</button></div>');
};

SCR.calendar=function(){
 var nxt=G.week+1,rows='',played=G.res.filter(function(r){return r.y===G.year;}),sum=0;
 for(var w=1;w<=46;w++){
  var past=w<=G.week,cur=w===nxt,evs=calEvents(w),cells='',pvp=false;
  if(past){
   var rs=played.filter(function(r){return r.w===w;});
   cells=rs.map(function(r){return resChip(r)+' <span class="sm">'+esc(C(r.h).nm)+' '+r.gh+'-'+r.ga+' '+esc(C(r.a).nm)+'</span> <span class="mut sm">'+esc(r.comp)+'</span>';}).join('<br>');
   if(!cells)cells='<span class="mut sm">—</span>';
  }else{
   cells=evs.map(function(e){
    if(e.tbd)return '<span class="mut sm">'+esc(e.comp)+' — '+e.tbd+'</span>';
    var home=e.h===G.user,opp=C(home?e.a:e.h),pv=calIsPvp(e);if(pv)pvp=true;
    return '<span class="pill">'+(home?'H':'A')+'</span> <b>'+esc(opp.nm)+'</b>'+(pv?' <span class="tag pvp">PvP · '+esc(MP.friendOf(opp.id).name)+'</span>':'')+' <span class="mut sm">'+esc(e.comp)+(e.r?' · R'+e.r:'')+'</span>';
   }).join('<br>')||'<span class="mut sm">no match</span>';
  }
  var mk=calMarks(w);
  if(mk.length)cells+='<div class="calmark">'+mk.map(esc).join(' · ')+'</div>';
  var btn='';
  if(!past&&!cur)btn='<button class="btn sm" data-a="simto" data-w="'+w+'">Sim until here</button>';
  if(cur)btn='<span class="tag" style="color:var(--acc)">next</span>';
  var cl=(cur?'me ':'')+(pvp&&!past?'pvprow':'');
  rows+='<tr'+(cl?' class="'+cl.trim()+'"':'')+(past?' style="opacity:.6"':'')+'><td><b>'+w+'</b><div class="mut sm">'+dateOf(w).replace(/ 20\d\d$/,'')+'</div></td><td>'+cells+'</td><td class="r">'+btn+'</td></tr>';
 }
 var h='<h2>Calendar · season '+G.year+'/'+String((G.year+1)%100).padStart(2,'0')+'</h2>'
  +'<div class="card"><h3 style="margin-top:0">Simulate to…</h3><div class="simgrid">'+simTargetBtns()+'</div>'+simAutoToggle()
  +'<div class="row wrap" style="margin-top:10px"><span class="mut sm" style="flex:1 1 320px">Or pick any week below and press <b>Sim until here</b>. You stop right before it; your matches use your current lineup.</span><span class="spacer"></span>'
  +'<button class="btn" data-a="simto" data-w="'+(nxt+4)+'">+4 weeks</button><button class="btn" data-a="simto" data-w="'+(nxt+12)+'">+12 weeks</button></div></div>';
 return h+'<div class="card" style="padding:6px"><table><tr><th>Wk</th><th>Your matches</th><th></th></tr>'+rows+'</table></div>';
};

/* While simulating, the assistant answers routine inbox decisions with the safe option, so a run is not stopped every few weeks.
   Anything not in this table (e.g. the board wanting to sell a key player) still stops the run. */
var SIM_AUTO={clash:0,night:1,unhappy:1,rumour:0,wonder:2,fit:0,captain:1,media:1,charity:1,subhero:2,formdrop:2,slump:1,injury:-1};
function simAutoDecide(){
 if(G.simAuto===false)return;
 pendingDecisions().forEach(function(m){
  if(!(m.kind in SIM_AUTO)||!m.opts||!m.opts.length)return;
  var i=SIM_AUTO[m.kind];if(i<0||i>=m.opts.length)i=m.opts.length-1;
  resolve(m.id,i);m.auto=1;
  addNews('club','Assistant: '+m.title+' → '+m.opts[i].t);
 });
}
function simAutoToggle(){return '<label class="row sm" style="gap:6px;margin-top:8px;cursor:pointer"><input type="checkbox" data-a="simauto" '+(G.simAuto===false?'':'checked')+'> Let your assistant answer routine inbox decisions while simulating (big ones, like the board selling a key player, still stop the run)</label>';}
ACT.simauto=function(d,e){G.simAuto=!!(e&&e.target&&e.target.checked);};
function simUntil(w){
 if(advancing)return;
 if(G.over){overModal();return;}
 simAutoDecide();
 if(pendingDecisions().length){toast('Answer your pending decisions first.');UI.screen='inbox';render();return;}
 if(MP.wait){MP.showWait();return;}
 if(G.week+1>=w){toast('That is already your next week.');return;}
 advancing=true;var n=0;
 (function loop(){
  stepGated(function(){
   try{stepWeek();}catch(e){console.error(e);toast('Error: '+e.message);advancing=false;render();return;}
   n++;
   if(G.over||G.seasonSummary&&!G.seasonSummary.shown){advancing=false;render();checkEnd();return;}
   simAutoDecide();
   if(pendingDecisions().length){advancing=false;toast('Stopped after '+n+' week'+(n>1?'s':'')+': a decision needs you.');UI.screen='inbox';render();return;}
   /* a run never rolls the season over by itself: it stops after the final week so the tables and stats can be read first */
   if(G.week===46&&w>46){advancing=false;UI.screen='league';render();toast('Season finished: check the tables and stats, then press End season');return;}
   if(G.week+1>=w||G.week===0){advancing=false;UI.screen='calendar';render();toast('Simulated '+n+' week'+(n>1?'s':''));return;}
   setTimeout(loop,0);
  });
 })();
}
ACT.simto=function(d){if(typeof closeModal==='function')closeModal();simUntil(+d.w);};
