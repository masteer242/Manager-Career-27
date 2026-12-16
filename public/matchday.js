'use strict';
/* ============ MATCH DAY: kick-off times, live scores bar, watching friends' games ============
   Every league game gets a kick-off slot (Friday night to Monday night) from a hash of the fixture, so every world
   agrees on it without touching the shared random stream.
   When you kick off, the rest of the week's league games are played straight away and kept in MDPRE (playMatch hands
   them back when stepWeek reaches them, same seed and same squads), so the bar above the pitch can show them live.
   Online, in a shared week (everyone pressed Continue), the human games are shown slot by slot: a friend's game at an
   earlier time can be watched by everyone, games at the same time can't be watched by each other, and anyone without
   a game in a slot picks which one to watch. A manager's own game against a computer club is played in their world,
   so they post it for the watchers as x/<t>_lv_<uid>: the first half at kick-off, the full match after half time. */
var KO=[['Fri','20:00',1],['Sat','12:30',3],['Sat','15:00',8],['Sat','17:30',3],['Sun','14:00',3],['Sun','16:30',2],['Mon','20:00',1]];
function koSlot(lid,w,h,a){
 var tot=0,i;for(i=0;i<KO.length;i++)tot+=KO[i][2];
 var r=hash(G.year+'|ko|'+lid+'|'+w+'|'+h+'|'+a)%tot;
 for(i=0;i<KO.length;i++){r-=KO[i][2];if(r<0)return i;}return 2;
}
function koName(i){return KO[i]?KO[i][0]+' '+KO[i][1]:'';}
function lgWeekGames(lid,w){
 var out=[];if(!G.lw[lid])return out;
 G.lw[lid].forEach(function(wk,r){if(wk===w)G.fix[lid][r].forEach(function(m){out.push({lid:lid,h:m[0],a:m[1],r:r+1,slot:koSlot(lid,w,m[0],m[1])});});});
 return out;
}
/* kick-off time of one of the user's fixtures (league games only; cups and Europe stay midweek evenings) */
function koOf(f,w){return f&&f.t==='lg'?koName(koSlot(U().lg,w==null?G.week+1:w,f.h,f.a)):f&&f.t!=='lg'?(f.t==='cup'?'Tue 19:45':'Wed 20:00'):'';}

/* ---- what a viewer needs to draw a match it did not play itself ---- */
function mdSlim(res){
 var nm={},S={};
 ['h','a'].forEach(function(k){var s=res.S[k];
  S[k]={on:s.on.map(function(x){var p=G.players[x.id];if(p)nm[x.id]=[p.nm,Math.round(p.ovr),p.pos];return {id:x.id,pos:x.pos,si:x.si,from:x.from,to:x.to};}),lu:{ment:(s.lu&&s.lu.ment)||'bal'}};});
 var r3=function(r){return r?{att:r.att,mid:r.mid,def:r.def}:null;};
 return {S:S,nm:nm,fh:res.fh,fa:res.fa,fm2:res.fm2,rh:r3(res.rh),ra:r3(res.ra),pos:res.pos};
}
/* a friend's players carry a "U<uid>~" prefix in shared results: drop it so names and ids line up */
function mdStrip(o){return JSON.parse(JSON.stringify(o).replace(/"U[^~"]*~/g,'"'));}
function mdView(res){
 if(!res)return null;
 if(res.S)return res;
 if(!res.lv)return null;
 return mdStrip(Object.assign({},res.lv,{h:res.h,a:res.a,ev:res.ev,gh:res.gh,ga:res.ga}));
}
/* the match as far as minute upTo (only what can no longer change is sent) */
function mdPack(res,upTo){
 var v=mdSlim(res);v.h=res.h;v.a=res.a;
 v.ev=res.ev.filter(function(e){return e.m<=upTo;}).map(function(e){return {m:e.m,t:e.t,c:e.c,k:e.k,p:e.p,pn:e.pn,asn:e.asn||null,txt:e.txt,o:e.o,big:e.big,pen:e.pen,fk:e.fk,how:e.how,xg:e.xg,gk:e.gk};});
 if(upTo>=95){v.gh=res.gh;v.ga=res.ga;}
 return v;
}

/* ---- the day ---- */
var MD=null;
function mdCanLive(){var f=userFixtureThisWeek(G.week+1);return f.length===1&&f[0].t==='lg';}
function mdHuman(id){return id===G.user||!!(MP.on&&G.mp&&MP.isFriendClub(id));}
function mdShared(t){return !!(MP.on&&G.mp&&G.mp.friends.length&&MP.needBarrier(t,MP.ties(t)));}
/* the day's games: your league, plus the friends' games in other leagues on a shared week */
function mdGames(w,shared){
 var lid=U().lg,lids={},games=[];lids[lid]=1;
 if(shared)G.mp.friends.forEach(function(fr){var c=G.clubs[fr.club];if(c)lids[c.lg]=1;});
 Object.keys(lids).forEach(function(l){lgWeekGames(l,w).forEach(function(g){if(l!==lid&&!mdHuman(g.h)&&!mdHuman(g.a))return;games.push(g);});});
 games.forEach(function(g){
  g.me=g.h===G.user||g.a===G.user;g.hum=mdHuman(g.h)||mdHuman(g.a);g.hh=mdHuman(g.h)&&mdHuman(g.a);
  if(g.hum&&!g.me&&MP.on&&G.mp){var fc=MP.isFriendClub(g.h)?g.h:g.a,fr=MP.friendOf(fc);g.uid=fr?fr.uid:null;g.who=fr?fr.name:'Friend';}
 });
 games.sort(function(x,y){return x.slot-y.slot||(y.me?1:0)-(x.me?1:0)||(y.hum?1:0)-(x.hum?1:0)||(C(y.h).rep-C(x.h).rep);});
 return games;
}
function mdPrecompute(w,games){
 var w0=G.week;G.week=w;MDPRE={};
 try{
  games.forEach(function(g){
   if(g.hum)return;
   var hc=C(g.h),ac=C(g.a),sn=liveSnap(hc.sq.concat(ac.sq).filter(function(id){return G.players[id];}));
   var sm=function(){return playMatch0(hc,ac,{});};
   var res=(MP.on&&G.mp)?withSeed(G.mp.seed+'|'+tAbs()+'|lg|'+g.h+'|'+g.a,sm):sm();
   liveRestore(sn);
   MDPRE[g.h+'|'+g.a]=res;g.pre=res;
  });
 }finally{G.week=w0;}
}
/* starts the live day after the week's gate has opened; false = play the week the old way */
function mdStart(){
 if(!mdCanLive())return false;
 var f=userFixtureThisWeek(G.week+1)[0],w=G.week+1,t=tAbs()+1,shared=mdShared(t);
 var games=mdGames(w,shared),mine=games.filter(function(g){return g.me;})[0];
 if(!mine)return false;
 var L=null,h2h=null;
 try{
  if(mine.hh){var pk=t+'_'+mine.h+'_'+mine.a+'_0';h2h=MP.pend&&MP.pend[pk]?mdView(MP.localize(MP.pend[pk])):null;if(!h2h)return false;}
  mdPrecompute(w,games);
  if(!mine.hh)L=liveStart({h:f.h,a:f.a});
 }catch(e){console.error(e);MDPRE=null;LIVEPRE=null;return false;}
 var slots=[];games.forEach(function(g){if((shared?g.hum:g.me)&&slots.indexOf(g.slot)<0)slots.push(g.slot);});
 slots.sort(function(a,b){return a-b;});
 MD={w:w,t:t,f:f,games:games,mine:mine,L:L,h2h:h2h,shared:shared,slots:slots,si:-1,cur:mine.slot,m:0,ph:0,docs:{},timer:null};
 mdNext();
 return true;
}
function mdClearTimer(){if(MD&&MD.timer){clearInterval(MD.timer);MD.timer=null;}}
function mdNext(){
 mdClearTimer();
 MD.si++;
 if(MD.si>=MD.slots.length){mdFinish();return;}
 var s=MD.slots[MD.si];MD.cur=s;MD.m=0;MD.ph=0;
 if(MD.mine.slot===s){mdPlayMine();return;}
 var can=MD.games.filter(function(g){return g.slot===s&&g.hum&&!g.me;});
 if(!can.length){mdNext();return;}
 if(can.length===1){mdWatch(can[0]);return;}
 mdPick(can);
}
function mdCompTxt(g){return LG[g.lid].n+' · Round '+g.r+' · '+koName(g.slot);}
function mdAddEv(){
 return function(e){
  var ic=spIcon(e),mine=e.c===G.user,tl=$('#tl');
  if(e.t==='G'){var s=$(e.k==='h'?'#sh':'#sa');if(s)s.textContent=(+s.textContent)+1;}
  if(!spShow(e))return;
  if(tl)tl.insertAdjacentHTML('afterbegin','<div class="ev ev'+e.t+(e.how?' ev'+e.how:'')+'"><b>'+e.m+'\'</b><span>'+ic+' <span class="'+(mine?'a':'')+'">'+esc(spEvTxt(e))+'</span> <span class="mut sm">'+esc((C(e.c)||{nm:''}).nm)+'</span></div>');
 };
}
function mdOpen(g,extra){
 openModal(lvHead(C(g.h),C(g.a),mdCompTxt(g)+(extra?' · '+extra:'')));
 var mx=$('.mx');if(mx)mx.style.display='none';
 MD.view=g;mdBar(true);
}
function mdTick(m,ph){if(!MD)return;MD.m=m;MD.ph=ph;mdBar();}
function mdPlayMine(){
 var g=MD.mine;
 mdOpen(g);
 var post=MD.shared&&!g.hh;
 var end=function(res){g.res=res;mdAfter(g);};
 if(g.hh){
  lvStart({hc:C(g.h),ac:C(g.a),A:MD.h2h,L:null,nm:MD.h2h.nm,addEv:mdAddEv(),tick:mdTick,end:end,htTxt:'You are playing a friend, so both line-ups are locked in. The second half starts in a moment.'});
  return;
 }
 /* watchers get the match in parts: everything up to the minute I have reached (changes can only alter what comes later) */
 var lp=-1,send=function(res,upTo,fin){if(!post)return;lp=upTo;MP.put(MP.ref('x/'+MD.t+'_lv_'+MP.uid),{t:MD.t,uid:MP.uid,upTo:upTo,fin:fin?1:0,v:mdPack(res,fin?95:upTo)});};
 send(MD.L.A,0,false);
 lvStart({hc:C(g.h),ac:C(g.a),A:MD.L.A,L:MD.L,addEv:mdAddEv(),end:function(res){send(res,95,true);end(res);},
  tick:function(m,ph){mdTick(m,ph);var u=LV.pm||0;if(ph!==3&&(u>=lp+5||(ph===1&&lp<45)))send(LV.res,ph===1?45:u,false);},
  onChange:function(res,M){send(res,M,false);}});
}
/* a friend's game: from the shared head-to-head result, or from what its manager posted */
function mdDoc(g){
 if(!MP.xdocs)return null;
 if(g.hh){
  var d=MP.xdocs[MD.t+'_'+g.h+'_'+g.a+'_0_res'];if(!d)return null;
  if(!MD.docs[g.h])MD.docs[g.h]={fin:1,upTo:95,v:mdView(JSON.parse(d.json))};
  return MD.docs[g.h];
 }
 var x=MP.xdocs[MD.t+'_lv_'+g.uid];if(!x||!x.v)return null;
 var c=MD.docs[g.h];
 if(!c||(!c.fin&&(x.fin||x.upTo!==c.upTo||x.v.ev.length!==c.v.ev.length)))c=MD.docs[g.h]={fin:!!x.fin,upTo:x.fin?95:(x.upTo||0),v:x.v};
 if(!c.fin&&mdGone(g))c.fin=true;   /* they have played the week without sending the rest */
 return c;
}
function mdGone(g){return !!(g.uid&&MP.passed&&MP.passed(g.uid,MD.t));}
function mdWatch(g){
 var d=mdDoc(g);
 if(!d){
  openModal('<div class="mdbar" id="mdbar"></div><h2>'+koName(g.slot)+' · '+esc(C(g.h).nm)+' v '+esc(C(g.a).nm)+'</h2><div class="mut" style="margin:6px 0 12px">Waiting for '+esc(g.who||'your friend')+' to kick off…</div><div class="row"><span class="spacer"></span><button class="btn" data-a="mdskip">Skip this game ▶▶</button></div>');
  var mx=$('.mx');if(mx)mx.style.display='none';
  MD.view=null;mdBar(true);
  var waited=0;
  mdClearTimer();
  /* a friend who plays without the live view (or has already played the week) never posts the game: move on */
  MD.timer=setInterval(function(){waited++;if(mdDoc(g)){mdClearTimer();mdWatch(g);}else if(mdGone(g)||waited>=75){mdClearTimer();toast((g.who||'Your friend')+'\'s game isn\'t being shown live.');mdNext();}},400);
  return;
 }
 mdOpen(g,'watching '+(g.who||'your friend'));
 var cfg={hc:C(g.h),ac:C(g.a),A:d.v,L:null,nm:d.v.nm,addEv:mdAddEv(),tick:mdTick,end:function(res){g.res=res;mdAfter(g);},
  feed:function(){return mdDoc(g);},waitTxt:'Waiting for '+(g.who||'your friend')+' (making changes, or a moment behind)…'};
 lvStart(cfg);
}
function mdPick(list){
 openModal('<div class="mdbar" id="mdbar"></div><h2>'+koName(list[0].slot)+' · which game do you want to watch?</h2><div class="mut sm" style="margin-bottom:10px">These kick off at the same time, so you can only watch one.</div>'+
  list.map(function(g){return '<div class="clubrow" data-a="mdpick" data-h="'+esc(g.h)+'">'+crest(C(g.h),30)+'<b>'+esc(C(g.h).nm)+'</b><span class="mut">v</span><b>'+esc(C(g.a).nm)+'</b>'+crest(C(g.a),30)+'<span class="spacer"></span><span class="pill">'+esc(g.who||'')+'</span></div>';}).join('')+
  '<div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" data-a="mdskip">Skip ▶▶</button></div>');
 var mx=$('.mx');if(mx)mx.style.display='none';
 MD.view=null;mdBar(true);
}
/* after a game: short pause on full time, then the next slot (or the end of the day) */
function mdAfter(g){
 var last=MD.si>=MD.slots.length-1,c=$('#lvc');
 if(last&&g.me){setTimeout(mdFinish,900);return;}
 var nx=last?'See your result':'Next: '+koName(MD.slots[MD.si+1]);
 if(c)c.innerHTML='<div class="row" style="justify-content:center"><b>Full time</b><button class="btn p" data-a="mdnext">'+nx+' ▶</button></div>';
 mdClearTimer();var n=0;MD.timer=setInterval(function(){if(++n>=10){mdClearTimer();mdNext();}},400);
}
function mdFinish(){
 mdClearTimer();if(typeof lvStop==='function')lvStop();
 MD=null;advancing=true;
 setTimeout(function(){
  var out;try{out=stepWeek();}catch(e){console.error(e);toast('Error: '+e.message);advancing=false;LIVEPRE=null;MDPRE=null;closeModal();render();return;}
  LIVEPRE=null;MDPRE=null;advancing=false;
  if(G.over&&!(out&&out.length)){closeModal();render();checkEnd();return;}
  if(out&&out.length){UI.mq=out.slice();UI.fast=1;render();showMatch();}else{closeModal();afterWeek();}
 },300);
}
ACT.mdnext=function(){if(MD){mdClearTimer();mdNext();}};
ACT.mdskip=function(){if(MD){mdClearTimer();if(typeof lvStop==='function')lvStop();mdNext();}};
ACT.mdpick=function(d){if(!MD)return;var g=MD.games.filter(function(x){return x.h===d.h&&x.slot===MD.cur;})[0];if(g)mdWatch(g);};

/* ---- live scores bar ---- */
function mdGoalsTo(r,m){var s={h:0,a:0};(r&&r.ev||[]).forEach(function(e){if(e.t==='G'&&e.m<=m)s[e.k]++;});return s;}
function mdKnown(g){
 if(g.res)return {r:g.res,fin:1};
 if(g.pre)return {r:g.pre,fin:1};
 if(MD.view===g&&LV)return {r:LV.res,fin:0,upTo:LV.pm||0};
 if(g.me)return MD.h2h?{r:MD.h2h,fin:1,upTo:95}:null;
 var d=mdDoc(g);return d?{r:d.v,fin:d.fin,upTo:d.upTo}:null;
}
function mdChip(g){
 var st,sc='v',cls='mdg'+(g.me?' me':'')+(g.hum&&!g.me?' fr':'')+(MD.view===g?' on':'');
 var k=mdKnown(g);
 if(g.slot<MD.cur){
  if(k&&k.fin){var z=mdGoalsTo(k.r,99);sc=z.h+'-'+z.a;st='FT';}else{st=g.me?'Later':'FT';sc='?';}
 }else if(g.slot===MD.cur){
  var mm=Math.floor(MD.m),cap=MD.ph<2?45:95;
  if(k){var y=mdGoalsTo(k.r,Math.min(mm,cap,k.fin?99:k.upTo));sc=y.h+'-'+y.a;}else sc='–';
  st=MD.ph===1?'HT':MD.ph===3?'FT':(mm>=90?'90+\'':mm+'\'');cls+=MD.ph===3?'':' live';
 }else{st=koName(g.slot);}
 var nm=function(id){var c=C(id);return esc(c.nm.length>13?c.nm.slice(0,12)+'…':c.nm);};
 return '<div class="'+cls+'" title="'+esc(C(g.h).nm+' v '+C(g.a).nm)+(g.who?' ('+esc(g.who)+')':'')+'"><span class="st">'+st+'</span><span class="tm">'+nm(g.h)+'</span><b>'+sc+'</b><span class="tm">'+nm(g.a)+'</span></div>';
}
function mdBar(force){
 if(!MD)return;
 var el=$('#mdbar');if(!el)return;
 MD.bt=(MD.bt||0)+1;if(!force&&MD.bt%6)return;
 var h='',last=-1;
 MD.games.forEach(function(g){if(g.slot!==last){h+='<span class="mdk">'+koName(g.slot)+'</span>';last=g.slot;}h+=mdChip(g);});
 if(h!==MD.bh||force){var sl=el.scrollLeft;el.innerHTML=h;el.scrollLeft=sl;MD.bh=h;
  if(force){var on=el.querySelector('.mdg.on')||el.querySelector('.mdg.me');if(on)el.scrollLeft=Math.max(0,on.offsetLeft-el.clientWidth/2+on.clientWidth/2);}}
}

/* ---- pre-match card: kick-off time, match settings and (online) who plays when ---- */
function mdPreHtml(){
 var w=G.week+1,t=tAbs()+1,shared=mdShared(t),h='';
 if(shared&&mdCanLive()){
  var hum=mdGames(w,true).filter(function(g){return g.hum;});
  if(hum.length>1){
   var my=hum.filter(function(g){return g.me;})[0];
   h='<div class="sm" style="margin-top:8px"><b>Your friends this week</b>'+hum.map(function(g){
    var note=g.me?'<span class="a">your game</span>':my&&g.slot===my.slot?'<span class="mut">same time as yours, can\'t watch</span>':g.slot<(my?my.slot:99)?'<span class="g">before yours, everyone watches</span>':'<span class="mut">after yours, you can watch</span>';
    return '<div class="row" style="gap:8px;margin-top:3px"><span class="pill">'+koName(g.slot)+'</span>'+esc(C(g.h).nm)+' v '+esc(C(g.a).nm)+(g.who?' <span class="mut">('+esc(g.who)+')</span>':'')+' · '+note+'</div>';}).join('')+'</div>';
  }
 }
 return '<div class="card"><h3>Match day</h3><div class="row wrap" style="gap:16px">'+mdSettingsHtml()+'</div><div class="mut sm" style="margin-top:6px">The match length is how long the whole 90 minutes takes to watch. With the half-time pause on, the game stops at half time so you can make changes.</div>'+h+'</div>';
}
