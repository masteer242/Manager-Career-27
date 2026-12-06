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

SCR.calendar=function(){
 var nxt=G.week+1,rows='',played=G.res.filter(function(r){return r.y===G.year;}),sum=0;
 for(var w=1;w<=46;w++){
  var past=w<=G.week,cur=w===nxt,evs=calEvents(w),cells='';
  if(past){
   var rs=played.filter(function(r){return r.w===w;});
   cells=rs.map(function(r){return resChip(r)+' <span class="sm">'+esc(C(r.h).nm)+' '+r.gh+'-'+r.ga+' '+esc(C(r.a).nm)+'</span> <span class="mut sm">'+esc(r.comp)+'</span>';}).join('<br>');
   if(!cells)cells='<span class="mut sm">—</span>';
  }else{
   cells=evs.map(function(e){
    if(e.tbd)return '<span class="mut sm">'+esc(e.comp)+' — '+e.tbd+'</span>';
    var home=e.h===G.user,opp=C(home?e.a:e.h);
    return '<span class="pill">'+(home?'H':'A')+'</span> <b>'+esc(opp.nm)+'</b> <span class="mut sm">'+esc(e.comp)+(e.r?' · R'+e.r:'')+'</span>';
   }).join('<br>')||'<span class="mut sm">no match</span>';
  }
  var btn='';
  if(!past&&!cur)btn='<button class="btn sm" data-a="simto" data-w="'+w+'">Sim until here</button>';
  if(cur)btn='<span class="tag" style="color:var(--acc)">next</span>';
  rows+='<tr'+(cur?' class="me"':'')+(past?' style="opacity:.6"':'')+'><td><b>'+w+'</b><div class="mut sm">'+dateOf(w).replace(/ 20\d\d$/,'')+'</div></td><td>'+cells+'</td><td class="r">'+btn+'</td></tr>';
 }
 var h='<h2>Calendar · season '+G.year+'/'+String((G.year+1)%100).padStart(2,'0')+'</h2><div class="row wrap" style="margin-bottom:12px"><span class="mut sm">Pick a game and press <b>Sim until here</b>: every week before it is simulated (your matches use your current lineup) and you stop right before it.</span><span class="spacer"></span>'
  +'<button class="btn" data-a="simto" data-w="'+(nxt+4)+'">+4 weeks</button><button class="btn" data-a="simto" data-w="'+(nxt+12)+'">+12 weeks</button><button class="btn d" data-a="simto" data-w="99">To end of season</button></div>';
 return h+'<div class="card" style="padding:6px"><table><tr><th>Wk</th><th>Your matches</th><th></th></tr>'+rows+'</table></div>';
};

function simUntil(w){
 if(advancing)return;
 if(G.over){overModal();return;}
 if(pendingDecisions().length){toast('Answer your pending decisions first.');UI.screen='inbox';render();return;}
 if(MP.wait){MP.showWait();return;}
 if(G.week+1>=w){toast('That is already your next week.');return;}
 advancing=true;var n=0;
 (function loop(){
  stepGated(function(){
   try{stepWeek();}catch(e){console.error(e);toast('Error: '+e.message);advancing=false;render();return;}
   n++;
   if(G.over||G.seasonSummary&&!G.seasonSummary.shown){advancing=false;render();checkEnd();return;}
   if(pendingDecisions().length){advancing=false;toast('Stopped after '+n+' week'+(n>1?'s':'')+': a decision needs you.');UI.screen='inbox';render();return;}
   if(G.week+1>=w||G.week===0){advancing=false;UI.screen='calendar';render();toast('Simulated '+n+' week'+(n>1?'s':''));return;}
   setTimeout(loop,0);
  });
 })();
}
ACT.simto=function(d){simUntil(+d.w);};
