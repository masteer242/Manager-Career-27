/* ============ Live match: 2D pitch, players move with the flow of the game, half-time team talk ============ */
var LV=null;
/* match length (real seconds for the whole 90 minutes) and the optional half-time pause: kept per career */
function mdOpt(){if(!G.md)G.md={len:60,htp:true};return G.md;}
/* game minutes per 40ms frame: each half gets its share of the chosen length, and the pauses for goals come out
   of that time too, so the whole match takes the length that was picked (changing it mid-match works) */
function lvRate(){var end=LV.ph<2?45:95,bud=mdOpt().len*25*(LV.ph<2?45:50)/95;return Math.max(0.02,(end-LV.m)/Math.max(6,bud-LV.hf));}
/* a watched friend's match can show players that only exist in their world: use the names sent with it */
function lvP(id){var n=LV&&LV.nm&&LV.nm[id];if(n)return {nm:n[0],ovr:n[1],pos:n[2]};return G.players[id]||{nm:'?',ovr:60,pos:'CM'};}
function mdSettingsHtml(){var o=mdOpt();return '<span class="row" style="gap:6px"><span class="mut sm">Match length</span><input type="range" min="30" max="90" step="5" value="'+o.len+'" data-c="mdlen" style="width:110px"><b class="sm" id="mdlenv">'+o.len+'s</b></span><label class="sm row" style="gap:5px;cursor:pointer"><input type="checkbox" data-c="mdhtp" '+(o.htp?'checked':'')+'> Pause at half time</label>';}
function lvHue(c){var m=/hsl\((\d+)/.exec(c.cr||'');return m?+m[1]:200;}
function lvSlot(fm,si){var rows=YPOS[fm]||YPOS['4-3-3'],idx=0,r,k;for(r=0;r<rows.length;r++){for(k=0;k<rows[r];k++){if(idx===si)return {d:rows.length>1?r/(rows.length-1):0,l:(k+1)/(rows[r]+1)};idx++;}}return {d:.5,l:.5};}
function lvField(){
 var s='<rect x="0" y="0" width="105" height="68" fill="#17402a"/>';
 for(var i=0;i<10;i++)s+='<rect x="'+(i*10.5)+'" y="0" width="10.5" height="68" fill="'+(i%2?'#17402a':'#1a4a30')+'"/>';
 s+='<g fill="none" stroke="#e8f0ea" stroke-opacity=".7" stroke-width=".35"><rect x="1" y="1" width="103" height="66"/><line x1="52.5" y1="1" x2="52.5" y2="67"/><circle cx="52.5" cy="34" r="9.15"/><rect x="1" y="13.8" width="16.5" height="40.3"/><rect x="87.5" y="13.8" width="16.5" height="40.3"/><rect x="1" y="24.8" width="5.5" height="18.3"/><rect x="98.5" y="24.8" width="5.5" height="18.3"/></g><g fill="#fff" fill-opacity=".8"><circle cx="52.5" cy="34" r=".5"/><rect x="-.6" y="30.5" width="1.6" height="7" /><rect x="104" y="30.5" width="1.6" height="7"/></g>';
 return s;
}
function lvHead(hc,ac,comp){
 var hh=lvHue(hc),ah=lvHue(ac),acol=Math.abs(hh-ah)<28||Math.abs(hh-ah)>332?'#e9edf2':ac.cr;
 return '<div class="mdbar" id="mdbar"></div><div class="c mut sm" id="lvcomp">'+esc(comp)+'</div>'+
 '<div class="lvsb" style="--hc:'+hc.cr+';--ac:'+acol+'"><div class="lvt h">'+crest(hc,46)+'<div><b>'+esc(hc.nm)+'</b><div class="lvsc" id="lvsh"></div></div></div>'+
 '<div class="lvmid"><div class="score"><span id="sh">0</span><i>-</i><span id="sa">0</span></div><span class="pill" id="clk">0\'</span></div>'+
 '<div class="lvt a"><div><b>'+esc(ac.nm)+'</b><div class="lvsc" id="lvsa"></div></div>'+crest(ac,46)+'</div></div>'+
 '<div class="lvmom" title="Momentum"><i id="lvmo"></i></div>'+
 '<div class="lvp"><div class="lvgo" id="lvgo"></div><svg id="lvs" viewBox="-2 -2 109 72" xmlns="http://www.w3.org/2000/svg">'+lvField()+'<g id="lvd"></g><circle id="lvb" r="1.15" cx="52.5" cy="34" fill="#fff" stroke="#111" stroke-width=".25"/></svg><div class="lvbn" id="lvbn"></div></div><div id="lvc" class="c" style="margin:8px 0"></div>'+
 '<div class="lvlow"><div><div class="lvh">Commentary</div><div class="tl" id="tl"></div></div><div><div class="lvtabs"><button class="on" data-a="lvtab" data-v="st">Match stats</button><button data-a="lvtab" data-v="rt">Player ratings</button></div><div id="lvst">'+(typeof spStatsHtml==='function'?spStatsHtml({ev:[]},0,50):'')+'</div><div id="lvrt" style="display:none"></div></div></div>';
}
/* live stats, scorers under each team and the momentum bar */
function lvStatsNow(mi){
 var st=$('#lvst');if(st&&typeof spStatsHtml==='function'){var pc=LV.pc||{h:0,a:0},t=pc.h+pc.a,base=LV.res.pos!=null?LV.res.pos:50,ph=t>4?Math.round(base*.5+(pc.h/t*100)*.5):base;st.innerHTML=spStatsHtml(LV.res,mi,ph);}
 ['h','a'].forEach(function(k){var el=$(k==='h'?'#lvsh':'#lvsa');if(!el)return;var cid=k==='h'?LV.hc.id:LV.ac.id;
  el.innerHTML=LV.res.ev.filter(function(e){return e.t==='G'&&e.k===k&&e.m<=mi;}).map(function(e){return esc(spLast(lvP(e.p).nm||e.pn))+' '+e.m+'\''+(e.how==='pen'?' (P)':e.how==='fk'?' (FK)':'');}).concat(LV.res.ev.filter(function(e){return e.t==='R'&&e.c===cid&&e.m<=mi;}).map(function(e){return '🟥 '+esc(spLast(e.pn));})).join(' · ');});
 /* live ratings: badge on every player on the pitch, and the ratings panel */
 if(typeof liveRatings==='function'){var RT=liveRatings(LV.res,LV.ph===3?95:mi,lvP);LV.rt=RT;
  Object.keys(LV.dots).forEach(function(id){var d=LV.dots[id],x=RT[id];if(!d.rb){var g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('transform','translate(1.6,-2.3)');g.innerHTML='<rect x="-1.75" y="-1.05" width="3.5" height="2.1" rx=".6"/><text text-anchor="middle" y=".62" font-size="1.55" font-weight="800"></text>';d.el.appendChild(g);d.rb=g;}
   if(x){d.rb.setAttribute('class','lrd '+lrCls(x.r));d.rb.lastChild.textContent=x.r.toFixed(1);d.rb.style.display='';}else d.rb.style.display='none';});
  var rp=$('#lvrt');if(rp&&rp.style.display!=='none')rp.innerHTML=lrPanelHtml(LV.res,RT,LV.hc,LV.ac,lvP);}
 var mo=$('#lvmo');if(mo){var v=Math.round(50+LV.mom*45);mo.style.left=Math.min(v,50)+'%';mo.style.width=Math.abs(v-50)+'%';mo.style.background=v>=50?LV.col.h:LV.col.a;}
}
function lvStart(cfg){
 if(LV&&LV.timer){clearInterval(LV.timer);LV.timer=null;}
 var hc=cfg.hc,ac=cfg.ac,hh=lvHue(hc),ah=lvHue(ac);
 LV={cfg:cfg,hc:hc,ac:ac,A:cfg.A,res:cfg.A,nm:cfg.nm||null,sc:{h:0,a:0},pc:{h:0,a:0},spre:{},hf:0,goT:0,htT:0,m:0,ph:0,ei:0,mom:0,poss:'h',hold:0,passAcc:0,dots:{},ball:{x:.5,y:.5,tx:.5,ty:.5},hl:{},
  col:{h:hc.cr,a:Math.abs(hh-ah)<28||Math.abs(hh-ah)>332?'#e9edf2':ac.cr},last:-1,hs:null,t:0};
 LV.us=hc.id===G.user?'h':ac.id===G.user?'a':null;
 lvControls();
 if(LV.timer)clearInterval(LV.timer);
 LV.timer=setInterval(lvFrame,40);
}
function lvStop(){if(LV&&LV.timer){clearInterval(LV.timer);LV.timer=null;}}
/* does this half time stop for the team talk? Only your own match, and only when the pause is switched on */
function lvTalk(){return !!(LV.cfg.L&&mdOpt().htp);}
/* one-click mentality presets: a mentality plus the team instructions that go with it */
var LVPRE=[
 ['bus','Park the bus','vdef',{press:'low',line:'deep',tempo:'slow',width:'narrow',tack:'hard'}],
 ['hold','Hold the lead','def',{press:'mid',line:'deep',tempo:'slow'}],
 ['bal','Balanced','bal',null],
 ['push','Push forward','att',{press:'high',tempo:'fast'}],
 ['allout','All-out attack','vatt',{press:'high',line:'high',tempo:'fast',pass:'direct',width:'wide'}]
];
var LVSH=[['enc','📣 Encourage','Keep pushing'],['dem','😤 Demand more','We need goals'],['pra','👏 Praise','Good job, keep it up'],['calm','🧊 Calm down','Too many cards'],['foc','🎯 Focus','Shore up the defence']];
function lvPresetOf(res,k){var lu=res.S[k].lu||{},t=tacOf(lu),out='';LVPRE.forEach(function(q){if(q[2]===(lu.ment||'bal')&&(!q[3]||Object.keys(q[3]).every(function(x){return t[x]===q[3][x];})))out=q[0];});return out;}
function lvPresetTac(q){var base=tacOf(G.lineup);return q[3]?Object.assign({},base,q[3]):base;}
function lvControls(){
 var c=$('#lvc');if(!c||!LV)return;
 if(LV.pause||(LV.ph===1&&lvTalk())){c.innerHTML=lvHTHtml();return;}
 if(LV.ph===1){
  c.innerHTML='<div class="card"><b>Half time</b><div class="mut sm" style="margin:6px 0">'+(LV.cfg.L?'The half-time pause is off, so the second half starts straight away.':LV.cfg.htTxt||'The second half starts in a moment.')+'</div><button class="btn p" data-a="lv2nd">Second half ▶</button></div>';return;
 }
 var own='';
 if(LV.cfg.L&&LV.ph!==3){
  var cur=lvPresetOf(LV.res,LV.us);
  own='<div class="lvctl"><div class="row wrap" style="justify-content:center;gap:6px"><span class="mut sm">Mentality</span>'+LVPRE.map(function(q){return '<button class="btn sm '+(cur===q[0]?'p':'')+'" data-a="lvpre" data-v="'+q[0]+'">'+q[1]+'</button>';}).join('')+'</div>'+
   '<div class="row wrap" style="justify-content:center;gap:6px;margin-top:6px"><span class="mut sm">Touchline</span>'+LVSH.map(function(q){return '<button class="btn sm '+(LV.shout===q[0]?'p':'')+'" data-a="lvshout" data-v="'+q[0]+'" title="'+q[2]+'">'+q[1]+'</button>';}).join('')+'</div>'+
   '<div class="row wrap" style="justify-content:center;gap:6px;margin-top:6px"><button class="btn sm" data-a="lvpause">⏸ Subs, shape &amp; roles</button></div></div>';
 }
 c.innerHTML=own+'<div class="row wrap" style="justify-content:center;gap:14px;margin-top:8px">'+mdSettingsHtml()+'<button class="btn sm" data-a="lvskip">'+(LV.ph===0?'Skip to half time ▶▶':'Skip to full time ▶▶')+'</button></div><div class="mut sm" id="lvwait"></div>';
}
function lvOn(k,mi){var res=LV.res;return res.S[k].on.filter(function(x){return x.from<=mi&&x.to>mi;});}
function lvFm(k){return LV.res.fm2?LV.res.fm2[k]:(k==='h'?LV.A.fh:LV.A.fa);}
/* where every player wants to be right now */
function lvTargets(mi){
 var b=LV.ball,out=[];
 ['h','a'].forEach(function(k){
  var fm=lvFm(k),B=k==='h'?b.x:1-b.x,ment=LV.res.S[k].lu.ment,sh=ment==='vatt'?.06:ment==='att'?.035:ment==='def'?-.035:ment==='vdef'?-.06:0;
  lvOn(k,mi).forEach(function(x){
   var sl=lvSlot(fm,x.si==null?5:x.si);
   var xo=.045+sl.d*.5+(B-.5)*.32*(.2+.8*sl.d)+sh*sl.d;
   if(x.pos==='GK')xo=.03+Math.max(0,B-.7)*.12;
   xo=Math.max(.025,Math.min(.975,xo));
   var yo=sl.l+(.5-sl.l)*(B>.6?.12*sl.d:0);
   var px=k==='h'?xo:1-xo,py=k==='h'?yo:1-yo;
   py+=(b.y-py)*.07*(x.pos==='GK'?0:1);
   out.push({id:x.id,k:k,x:px,y:py,pos:x.pos});
  });
 });
 return out;
}
function lvSync(mi){
 var tg=lvTargets(mi),g=$('#lvd'),seen={};
 tg.forEach(function(t){
  seen[t.id]=1;var d=LV.dots[t.id];
  if(!d){
   var p=lvP(t.id),nm=p.nm.split(' ').slice(-1)[0];if(nm.length>9)nm=nm.slice(0,9);
   var el=document.createElementNS('http://www.w3.org/2000/svg','g');
   var mine=(t.k==='h'?LV.hc:LV.ac).id===G.user;
   el.innerHTML='<circle r="1.9" fill="'+LV.col[t.k]+'" stroke="'+(mine?'#ffd24a':'#fff')+'" stroke-width="'+(mine?.5:.3)+'"/><text y="4.4" text-anchor="middle" font-size="2.1" fill="#fff" stroke="#000" stroke-width=".35" paint-order="stroke" font-weight="600">'+esc(nm)+'</text><text y=".75" text-anchor="middle" font-size="1.9" font-weight="800" fill="'+(LV.col[t.k]==='#e9edf2'?'#111':'#fff')+'">'+Math.round(p.ovr)+'</text>';
   g.appendChild(el);
   d=LV.dots[t.id]={el:el,x:t.x,y:t.y,tx:t.x,ty:t.y,ph:Math.random()*6};
  }
  d.tx=t.x;d.ty=t.y;d.k=t.k;
 });
 Object.keys(LV.dots).forEach(function(id){if(!seen[id]){var d=LV.dots[id];if(d.el.parentNode)d.el.parentNode.removeChild(d.el);delete LV.dots[id];}});
}
function lvPass(mi){
 var cand=Object.keys(LV.dots).filter(function(id){return LV.dots[id].k===LV.poss&&lvP(id).pos!=='GK';});
 if(!cand.length)return;
 var want=LV.poss==='h'?LV.ball.x:1-LV.ball.x,best=null,bs=-9;
 cand.forEach(function(id){var d=LV.dots[id],xo=LV.poss==='h'?d.tx:1-d.tx,s=-Math.abs(xo-(.5+(want-.5)*1.15))*4+Math.random()*1.1;if(s>bs){bs=s;best=d;}});
 if(best){LV.ball.tx=Math.max(.02,Math.min(.98,best.tx+(LV.poss==='h'?.012:-.012)));LV.ball.ty=best.ty;}
}
/* one game minute */
function lvMinute(mi){
 var res=LV.res,evs=res.ev,hi=LV.ph<2?45:99;
 /* momentum drifts with team strength and is pulled towards the next goal */
 var rh=res.rh||{att:70,mid:70,def:70},ra=res.ra||{att:70,mid:70,def:70};
 var bias=Math.max(-.2,Math.min(.2,((rh.att+rh.mid*.5)-(ra.att+ra.mid*.5)+(ra.def-rh.def)*.2)/90));
 var nextG=null;for(var q=LV.ei;q<evs.length;q++){if(evs[q].m>mi+3)break;if(evs[q].t==='G'&&evs[q].m>mi){nextG=evs[q];break;}}
 LV.mom=LV.mom*.78+bias*.5+(Math.random()-.5)*.55;
 if(nextG)LV.mom=LV.mom*.4+(nextG.k==='h'?.8:-.8);
 LV.mom=Math.max(-1,Math.min(1,LV.mom));
 var pb_=res.pos!=null?(res.pos-50)/100:0;
 LV.poss=Math.random()<.5+pb_*.9+.3*LV.mom?'h':'a';LV.pc[LV.poss]++;
 LV.ball.tx=.5+.34*LV.mom;
 /* events */
 while(LV.ei<evs.length&&evs[LV.ei].m<=mi&&evs[LV.ei].m<=hi){
  var e0=evs[LV.ei];
  /* your own penalty in a live match: you pick the spot (setpieces.js) */
  if(LV.cfg.L&&!LV.skipping&&e0.c===G.user&&(e0.pen||e0.how==='pen')&&!e0._pk&&typeof pkAsk==='function'){LV.ball.tx=e0.k==='h'?.895:.105;LV.ball.ty=.5;LV.keep=1;pkAsk(e0);break;}
  /* build-up before a penalty or a free kick: banner and the ball on the spot, then the kick next time round */
  if(!LV.skipping&&(e0.pen||e0.fk||e0.how==='pen'||e0.how==='fk')&&!LV.spre[LV.ei]){
   LV.spre[LV.ei]=1;var att=e0.k==='h',tk=spLast(lvP(e0.p).nm||e0.pn);
   if(e0.pen||e0.how==='pen'){LV.ball.tx=att?.895:.105;LV.ball.ty=.5;LV.mom=att?1:-1;lvBanner('🎯 PENALTY! '+tk+' steps up',e0.c===G.user);LV.hold=34;}
   else{LV.ball.tx=att?.77:.23;LV.ball.ty=.32+Math.random()*.36;LV.mom=att?.8:-.8;lvBanner('🌀 Free kick in range · '+tk+' stands over it',e0.c===G.user);LV.hold=26;}
   LV.keep=1;break;
  }
  var e=evs[LV.ei++];LV.cfg.addEv(e);if(e.t==='Y'&&e.c===G.user)LV.yc=(LV.yc||0)+1;
  if(e.t==='G'){LV.sc[e.k]++;LV.mom=e.k==='h'?1:-1;LV.ball.tx=e.k==='h'?1:0;LV.ball.ty=e.z?(e.z[1]==='L'?(e.k==='h'?.455:.545):e.z[1]==='R'?(e.k==='h'?.545:.455):.5):.5;LV.ball.x=LV.ball.tx;if(!LV.skipping){LV.hold=72;lvGoal(e);}}
  else if(e.t==='X'&&!LV.skipping&&(e.big||e.pen||e.fk||e.o==='pst')){
   LV.ball.tx=e.k==='h'?(e.o==='w'?1.01:.985):(e.o==='w'?-.01:.015);LV.ball.ty=e.o==='w'?(Math.random()<.5?.38:.62):.5;
   lvBanner((e.pen?(e.o==='sv'?'🧤 SAVED! ':'❌ MISSED! '):e.o==='pst'?'🥅 Off the woodwork! ':e.o==='sv'?'🧤 Great save! ':'😱 Big chance missed! ')+spLast(lvP(e.p).nm||e.pn),e.c===G.user);LV.hold=e.pen?30:14;}
  else if(e.t==='R'){LV.hold=LV.skipping?0:24;lvBanner('🟥 '+e.pn+' sent off',e.c===G.user);}
  else if(e.t==='I'&&e.c===G.user)lvBanner('🩹 '+e.pn+' injured',true);
 }
 LV.pm=mi;
 lvSync(mi);if(!LV.hold)lvPass(mi);lvStatsNow(mi);
}
/* big GOAL! splash, then the new score */
function lvGoal(e){
 var o=$('#lvgo');if(!o)return;
 var mine=e.c===G.user,col=LV.col[e.k];
 o.innerHTML='<div class="g1" style="--gc:'+col+'">GOALLL!</div><div class="g2"><div class="gs"><span>'+esc(LV.hc.nm)+'</span><b>'+LV.sc.h+' - '+LV.sc.a+'</b><span>'+esc(LV.ac.nm)+'</span></div><small>⚽ '+esc(e.pn)+' '+e.m+"'"+(e.how==='pen'?' · penalty':e.how==='fk'?' · free kick':e.how==='hdr'?' · header':e.how==='long'?' · long range':'')+(e.asn?' · assist '+esc(e.asn):'')+'</small></div>';
 o.className='lvgo on'+(mine?' me':'');LV.goT=72;
}
function lvBanner(t,mine){var b=$('#lvbn');if(!b)return;b.textContent=t;b.className='lvbn on'+(mine?' me':'');clearTimeout(LV.bt);LV.bt=setTimeout(function(){var q=$('#lvbn');if(q)q.className='lvbn';},1500);}
function lvClock(){
 var m=LV.m,t;
 if(LV.ph===1)t='HT';else if(LV.ph===3)t='FT';else if(m>=90)t='90+'+Math.max(1,Math.ceil(m-90))+"'";else t=Math.floor(m)+"'";
 var c=$('#clk');if(c)c.textContent=t;
}
function lvFrame(){
 if(!LV)return;
 if(!$('#lvs')){lvStop();return;}
 LV.t+=.04;
 lvFeed();
 var run=(LV.ph===0||LV.ph===2)&&!LV.pause&&!LV.pk;
 if(run)LV.hf++;
 if(run&&LV.hold>0){LV.hold--;if(LV.hold===0){if(LV.keep)LV.keep=0;else{LV.mom=0;LV.ball.tx=.5;LV.ball.ty=.5;}}}
 else if(run){
  var prev=Math.floor(LV.m),cap=lvCap();LV.m=Math.min(LV.m+lvRate(),cap);
  for(var mi=prev+1;mi<=Math.floor(LV.m);mi++){
   if(LV.ph===0&&mi>45)break;
   lvMinute(mi);
   if(LV.hold>0)break;
  }
  if(LV.ph===0&&LV.m>=45){LV.m=45;LV.ph=1;LV.htT=0;lvControls();}
  else if(LV.ph===2&&LV.m>=95){LV.m=95;LV.ph=3;lvFull();return;}
 }
 if(LV.goT>0){LV.goT--;var go=$('#lvgo');if(go){if(LV.goT===34)go.classList.add('s2');if(!LV.goT)go.className='lvgo';}}
 if(LV.ph===1&&!lvTalk()){LV.htT++;if(LV.htT>=75){ACT.lv2nd();}}   /* no team talk: a short break */
 if(LV.cfg.tick)LV.cfg.tick(LV.m,LV.ph);
 lvClock();
 /* ease everything toward its target */
 var b=LV.ball;b.x+=(b.tx-b.x)*.2;b.y+=(b.ty-b.y)*.2;
 var be=$('#lvb');if(be){be.setAttribute('cx',(b.x*105).toFixed(2));be.setAttribute('cy',(1+b.y*66).toFixed(2));}
 Object.keys(LV.dots).forEach(function(id){
  var d=LV.dots[id];d.x+=(d.tx-d.x)*.07;d.y+=(d.ty-d.y)*.07;
  var wx=Math.sin(LV.t*1.7+d.ph)*.004,wy=Math.cos(LV.t*1.3+d.ph)*.006;
  d.el.setAttribute('transform','translate('+((d.x+wx)*105).toFixed(2)+','+(1+(d.y+wy)*66).toFixed(2)+')');
 });
}
function lvFull(){
 lvStop();lvClock();
 if(LV.cfg.L)LV.res=liveFinish(LV.cfg.L);   /* injuries and cards are written to the players at the final whistle */
 var c=$('#lvc');if(c&&LV.cfg.L)c.innerHTML='';
 try{lvStatsNow(95);}catch(e){}
 var f=LV.cfg.end;if(f)f(LV.res);
}
/* ---- watching a friend's match: it arrives bit by bit (feed), and the clock never runs past what has arrived ---- */
function lvFeed(){
 var F=LV.cfg.feed;if(!F)return;
 var d=F();if(!d)return;
 var key=d.upTo+'|'+(d.fin?1:0)+'|'+d.v.ev.length;
 if(key!==LV.fk){LV.fk=key;LV.fd=d;LV.fat=Date.now();lvReplace(d.v);}
 var w=$('#lvwait');if(w){var stuck=!d.fin&&LV.m>=d.upTo&&(LV.ph===0||LV.ph===2);w.textContent=stuck?(LV.cfg.waitTxt||'Waiting for the next part of the match…'):'';}
 /* never stuck: if nothing new arrives for two minutes, the match ends where it got to */
 if(!d.fin&&Date.now()-LV.fat>120000){d.fin=1;}
}
function lvCap(){var d=LV.fd;if(!LV.cfg.feed||!d||d.fin)return 99;return Math.max(LV.m,Math.min(99,d.upTo));}
/* swap in a newer version of the match: everything up to the minute already shown stays as it was */
function lvReplace(res){
 var pm=LV.pm||0;LV.res=res;if(res.nm)LV.nm=res.nm;
 LV.ei=0;LV.sc={h:0,a:0};
 while(LV.ei<res.ev.length&&res.ev[LV.ei].m<=pm){if(res.ev[LV.ei].t==='G')LV.sc[res.ev[LV.ei].k]++;LV.ei++;}
 LV.spre={};lvStatsNow(pm);
}
/* ---- changes during the match: at half time, or any time after pausing ---- */
function lvNowM(){return LV.ph===1?45:(LV.pm||0);}
function lvHTState(){
 if(LV.hs)return LV.hs;
 var res=LV.res,k=LV.us,lu=res.S[k].lu||{},fm=res.fm2?res.fm2[k]:(k==='h'?res.fh:res.fa);
 var r=[];for(var i=0;i<11;i++)r.push((lu.roles||[])[i]||null);
 var pre=lvPresetOf(res,k);
 LV.hs={subs:[],sel:null,fm:fm,fm0:fm,ment:lu.ment||'bal',ment0:lu.ment||'bal',tac:null,pre:pre,pre0:pre,roles:r,roles0:r.slice()};
 return LV.hs;
}
function lvPitchNow(){
 var hs=lvHTState(),k=LV.us,cur={},M=lvNowM();
 LV.res.S[k].on.forEach(function(x){if(x.from<=M&&x.to>M)cur[x.si]={id:x.id,pos:x.pos,si:x.si};});
 hs.subs.forEach(function(s){Object.keys(cur).forEach(function(si){if(cur[si].id===s.out)cur[si]={id:s.in,pos:cur[si].pos,si:+si,sub:1};});});
 return cur;
}
function lvSubsUsed(){var M=lvNowM(),n=0;LV.res.S[LV.us].on.forEach(function(x){if(x.sub&&x.from<=M)n++;});return n;}
function lvHTHtml(){
 var hs=lvHTState(),k=LV.us,res=LV.res,M=lvNowM(),cur=lvPitchNow();
 var left=5-lvSubsUsed()-hs.subs.length;
 var booked={};res.ev.forEach(function(e){if(e.m<=M&&e.t==='Y'&&e.c===G.user)booked[e.p]=1;});
 var lu=res[k==='h'?'bh':'ba'],onIds={};res.S[k].on.forEach(function(x){if(x.from<=M)onIds[x.id]=1;});
 hs.subs.forEach(function(s){onIds[s.in]=1;});
 var bench=lu.filter(function(id){return !onIds[id];});
 var sl=FORM[hs.fm],fmSame=hs.fm===hs.fm0;
 var sis=Object.keys(cur).map(Number).sort(function(a,b){return a-b;});
 var xi=sis.map(function(si){var q=cur[si],p=P(q.id),pend=hs.subs.some(function(s){return s.in===q.id;}),sel=' data-a="lvsel" data-id="'+q.id+'"';
  return '<tr class="cl '+(hs.sel===q.id?'sel':'')+'"><td'+sel+'>'+pb(q.pos)+'</td><td'+sel+'>'+esc(p.nm)+(booked[q.id]?' 🟨':'')+(pend?' <span class="g">▲ on</span>':'')+'</td><td'+sel+'>'+ob(p.ovr)+'</td><td'+sel+'>'+bar(p.fit)+'</td><td>'+(fmSame?'<select data-c="lvrole" data-i="'+si+'">'+roleKeys(sl[si]).map(function(rk){return '<option value="'+rk+'" '+((hs.roles[si]||roleKeys(sl[si])[0])===rk?'selected':'')+'>'+roleName(sl[si],rk)+'</option>';}).join('')+'</select>':'<span class="mut sm">—</span>')+'</td></tr>';}).join('');
 var bn=bench.map(function(id){var p=P(id);return '<tr class="cl" data-a="lvin" data-id="'+id+'"><td>'+pb(p.pos)+'</td><td>'+esc(p.nm)+'</td><td>'+ob(p.ovr)+'</td><td>'+bar(p.fit)+'</td></tr>';}).join('');
 var ht=LV.ph===1;
 return '<div class="card" style="text-align:left"><h3 style="margin:0 0 6px">'+(ht?'Half time · team talk':'Paused at '+M+'\' · make changes')+'</h3>'+
  '<div class="row wrap" style="margin-bottom:8px;gap:6px"><select data-c="lvfm">'+Object.keys(FORM).map(function(f){return '<option value="'+f+'" '+(f===hs.fm?'selected':'')+'>'+f+'</option>';}).join('')+'</select>'+LVPRE.map(function(q){return '<button class="btn sm '+(hs.pre===q[0]?'p':'')+'" data-a="lvhpre" data-v="'+q[0]+'">'+q[1]+'</button>';}).join('')+'</div>'+
  '<div class="grid g2"><div><b class="sm">On the pitch</b> <span class="mut sm">(click a player to take off, use the box to change his role)</span><table style="margin-top:4px">'+xi+'</table></div><div><b class="sm">Bench</b> <span class="mut sm">(substitutions left: '+left+')</span><table style="margin-top:4px">'+(bn||'<tr><td class="mut">Bench is empty</td></tr>')+'</table>'+
  (hs.subs.length?'<div style="margin-top:8px"><b class="sm">Planned</b>'+hs.subs.map(function(s,i){return '<div class="sm">'+esc(P(s.out).nm)+' ➜ '+esc(P(s.in).nm)+' <button class="btn sm" data-a="lvundo" data-i="'+i+'">✕</button></div>';}).join('')+'</div>':'')+'</div></div>'+
  '<div class="row" style="margin-top:10px"><span class="mut sm">'+(fmSame?'':'New shape: roles reset to default. ')+'Changes count from the '+(ht?'start of the second half':M+1+'th minute')+'.</span><span class="spacer"></span><button class="btn p" data-a="lv2nd">'+(ht?'Second half ▶':'Resume ▶')+'</button></div></div>';
}
/* apply changes at minute M: the match from there on is played again */
function lvApply(ch){
 var L=LV.cfg.L,M=lvNowM();
 if(!L)return false;
 if(M>=88){toast('Too late in the game to change anything');return false;}
 ch.at=M;ch.sh=LV.shMods||null;
 var res;try{res=liveChange(L,ch);}catch(e){console.error(e);toast('Change failed: '+e.message);return false;}
 LV.pm=M;lvReplace(res);
 if(LV.cfg.onChange)LV.cfg.onChange(res,M);
 lvSync(Math.max(1,M));
 return true;
}
/* touchline shouts: how well they land depends on the score and the cards */
function lvShoutFx(k){
 var M=lvNowM(),us=LV.us,g={h:0,a:0},last={h:-99,a:-99},lead=0,maxLead=0,yc=0,red=0;
 LV.res.ev.forEach(function(e){if(e.m>M)return;if(e.t==='G'){g[e.k]++;last[e.k]=e.m;var d=g[us]-g[us==='h'?'a':'h'];maxLead=Math.max(maxLead,d);}if(e.c===G.user){if(e.t==='Y')yc++;if(e.t==='R')red++;}});
 var them=us==='h'?'a':'h',diff=g[us]-g[them],scored=M-last[us]<=10,conceded=M-last[them]<=10;
 if(k==='enc')return Math.abs(diff)<=1?{sh:{att:1,mid:1,def:1},ok:1,txt:'The players lift their heads and keep pushing'}:{sh:{att:.4,mid:.4,def:.4},ok:0,txt:'A few nods, but it doesn\'t change much'};
 if(k==='dem')return diff<0?{sh:{att:3,mid:1.5,card:1.1},ok:1,txt:'They\'re fired up and go looking for goals'}:diff===0?{sh:{att:1.5,mid:.5},ok:1,txt:'They push on in search of a winner'}:{sh:{att:-1,mid:-1,def:-1},ok:0,txt:'They think it\'s harsh when they\'re winning. Heads drop'};
 if(k==='pra')return scored||diff>0?{sh:{att:1.5,mid:1.5,def:1.5},ok:1,txt:'They love it and keep it going'}:diff<0?{sh:{att:-.5,mid:-.5,def:-.5},ok:0,txt:'Praise while losing? They look confused'}:{sh:{att:.5,mid:.5,def:.5},ok:1,txt:'A little boost of confidence'};
 if(k==='calm')return yc>=2||red?{sh:{card:.5,def:.5},ok:1,txt:'They calm down and stay on their feet'}:{sh:{card:.75,att:-.5},ok:0,txt:'They ease off, but there was no real need'};
 if(k==='foc')return (diff>=0&&conceded&&maxLead>diff)||(diff>0&&conceded)?{sh:{def:3,mid:1},ok:1,txt:'They tighten up at the back'}:{sh:{def:1},ok:1,txt:'They concentrate a bit harder'};
 return null;
}
ACT.lvshout=function(d){
 if(!LV||!LV.cfg.L||LV.ph===3)return;
 var M=lvNowM();if(LV.shAt!=null&&M-LV.shAt<5&&LV.ph!==1){toast('Give the last shout a few minutes to sink in');return;}
 var fx=lvShoutFx(d.v);if(!fx)return;
 var old=LV.shMods;LV.shMods=fx.sh;
 if(!lvApply({})){LV.shMods=old;return;}
 LV.shout=d.v;LV.shAt=M;lvBanner((fx.ok?'👍 ':'👎 ')+fx.txt,fx.ok);lvControls();
};
ACT.lvpre=function(d){
 if(!LV||!LV.cfg.L||LV.ph===3)return;
 var q=LVPRE.filter(function(x){return x[0]===d.v;})[0];if(!q)return;
 if(lvApply({ment:q[2],tac:lvPresetTac(q)})){lvBanner(q[1]+'!',true);lvControls();}
};
ACT.lvhpre=function(d){var hs=lvHTState();hs.pre=d.v;lvControls();};
ACT.lvpause=function(){if(!LV||!LV.cfg.L||LV.ph===1||LV.ph===3||LV.pk)return;LV.pause=true;LV.hs=null;lvControls();};
ACT.lvskip=function(){
 if(!LV||LV.ph===1||LV.ph===3||LV.pause||LV.pk)return;
 LV.skipping=true;LV.hold=0;LV.goT=0;var go=$('#lvgo');if(go)go.className='lvgo';
 var to=LV.ph===0?45:95,lim=Math.min(to,lvCap());
 for(var mi=Math.floor(LV.m)+1;mi<=Math.min(lim,94);mi++)lvMinute(mi);
 LV.skipping=false;
 if(lim<to){LV.m=Math.max(LV.m,lim);lvClock();if(LV.cfg.tick)LV.cfg.tick(LV.m,LV.ph);return;}
 if(LV.ph===2){LV.m=95;LV.ph=3;if(LV.cfg.tick)LV.cfg.tick(LV.m,LV.ph);lvFull();return;}
 LV.m=45;LV.ph=1;LV.htT=0;LV.hs=null;lvControls();lvClock();if(LV.cfg.tick)LV.cfg.tick(LV.m,LV.ph);
};
ACT.lvsel=function(d){var hs=lvHTState();hs.sel=hs.sel===d.id?null:d.id;lvControls();};
ACT.lvin=function(d){
 var hs=lvHTState();if(!hs.sel){toast('Click the player you want to take off first');return;}
 if(lvSubsUsed()+hs.subs.length>=5){toast('No substitutions left');return;}
 hs.subs.push({out:hs.sel,in:d.id});hs.sel=null;lvControls();
};
ACT.lvundo=function(d){var hs=lvHTState();hs.subs.splice(+d.i,1);lvControls();};
/* leave the team talk / pause: apply whatever was changed, then play on */
ACT.lv2nd=function(){
 if(!LV||!(LV.ph===1||LV.pause))return;
 if(LV.cfg.L&&(LV.pause||lvTalk())&&LV.hs){
  var hs=LV.hs,roles=[];for(var i=0;i<11;i++)roles.push(hs.roles[i]||null);
  var ch={subs:hs.subs.slice()},any=hs.subs.length>0;
  if(hs.fm!==hs.fm0){ch.fm=hs.fm;any=true;}
  if(hs.pre!==hs.pre0){var q=LVPRE.filter(function(x){return x[0]===hs.pre;})[0];if(q){ch.ment=q[2];ch.tac=lvPresetTac(q);any=true;}}
  if(hs.fm===hs.fm0&&JSON.stringify(roles)!==JSON.stringify(hs.roles0)){ch.roles=roles;any=true;}
  if(any&&!lvApply(ch))return;
 }
 LV.hs=null;
 if(LV.pause){LV.pause=false;lvControls();return;}
 if(LV.cfg.onHalf)LV.cfg.onHalf(LV.res);
 LV.ph=2;LV.hf=0;LV.pm=45;lvReplace(LV.res);
 LV.mom=0;LV.ball.tx=.5;LV.ball.ty=.5;LV.hold=0;
 lvControls();lvSync(46);
};
document.addEventListener('input',function(e){
 var t=e.target,c=t.dataset&&t.dataset.c;if(c!=='mdlen'||!G)return;
 mdOpt().len=Math.max(30,Math.min(90,+t.value||60));document.querySelectorAll('#mdlenv').forEach(function(x){x.textContent=G.md.len+'s';});
});
document.addEventListener('change',function(e){
 var t=e.target,c=t.dataset&&t.dataset.c;
 if(c==='mdhtp'&&G){mdOpt().htp=!!t.checked;return;}
 if(!c||c.indexOf('lv')!==0||!LV||!LV.cfg.L)return;
 var hs=lvHTState();
 if(c==='lvfm'){hs.fm=t.value;if(hs.fm!==hs.fm0)hs.roles=[];else hs.roles=hs.roles0.slice();lvControls();}
 else if(c==='lvrole'){hs.roles[+t.dataset.i]=t.value;return;}
 else if(c==='lvrole'){hs.roles[+t.dataset.i]=t.value;}
});
/* live league matches start from the kick-off button: see matchday.js (mdStart) */

ACT.lvtab=function(d){var st=$('#lvst'),rt=$('#lvrt');if(!st||!rt)return;var r=d.v==='rt';st.style.display=r?'none':'';rt.style.display=r?'':'none';
 document.querySelectorAll('[data-a=lvtab]').forEach(function(b){b.className=b.dataset.v===d.v?'on':'';});
 if(r&&LV&&typeof liveRatings==='function')rt.innerHTML=lrPanelHtml(LV.res,liveRatings(LV.res,LV.ph===3?95:(LV.pm||0),lvP),LV.hc,LV.ac,lvP);};
