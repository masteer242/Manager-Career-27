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
 openModal('<h2>Simulate to…</h2><div class="mut sm" style="margin-bottom:10px">Every week before the target is simulated with your current lineup, and you stop just before it so you can set up. Your assistant answers inbox decisions, so nothing stops the run except the end of the season (just before it rolls over). Your results show as it goes.'+(MP.on&&G.mp?' Online, friends are asked to simulate with you, since each shared week waits for everyone.':'')+'</div><div class="simgrid">'+simTargetBtns()+'</div>'+simAutoToggle()+'<div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" data-a="go" data-s="calendar">Open the full calendar</button></div>');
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

/* While simulating, the assistant answers inbox decisions with the safe option, so a run is never stopped by the inbox.
   The board wanting to sell a key player is refused (nobody leaves without you saying so); any kind not in this
   table gets its last option, which is always the "do nothing" one. */
var SIM_AUTO={clash:0,night:1,unhappy:1,rumour:0,wonder:2,fit:0,captain:1,media:1,charity:1,subhero:2,formdrop:2,slump:1,injury:-1,boardoffer:1};
function simAutoDecide(){
 if(G.simAuto===false)return;
 pendingDecisions().forEach(function(m){
  if(!m.opts||!m.opts.length)return;
  var i=m.kind in SIM_AUTO?SIM_AUTO[m.kind]:-1;if(i<0||i>=m.opts.length)i=m.opts.length-1;
  resolve(m.id,i);m.auto=1;
  addNews('club','Assistant: '+m.title+' → '+m.opts[i].t);
 });
}
function simAutoToggle(){return '<label class="row sm" style="gap:6px;margin-top:8px;cursor:pointer"><input type="checkbox" data-a="simauto" '+(G.simAuto===false?'':'checked')+'> Let your assistant answer inbox decisions while simulating, so the run never stops for them (it says no to the board selling your players)</label>';}
ACT.simauto=function(d,e){G.simAuto=!!(e&&e.target&&e.target.checked);};
/* simUntil (the run itself, results ticker, online invites) lives in simrun.js */
ACT.simto=function(d){if(typeof closeModal==='function')closeModal();simUntil(+d.w);};
