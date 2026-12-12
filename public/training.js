'use strict';
/* ================= TRAINING: three weekly focuses, a 1-10 suitability score for the coming gameweek =================
   Only affects your own club. Everything is deterministic (no random draws), so online rooms stay in sync. */

/* [key, name, what it boosts] */
var TR_OPTS=[
 ['apos','Attacking positioning','+Attack, builds tactical familiarity'],
 ['dpos','Defending positioning','+Defence, builds tactical familiarity'],
 ['rec','Recovery','Faster fitness recovery, fewer injuries'],
 ['set','Set pieces','+Attack and +Defence from corners and free kicks'],
 ['poss','Possession','+Midfield, best with short passing'],
 ['fin','Finishing','+Attack, slightly less defensive work'],
 ['press','Pressing','+Midfield and +Attack, best with a high press, tiring'],
 ['ctr','Counter-attacking','+Attack against stronger teams and high lines'],
 ['tac','Tactical cohesion','Tactical familiarity much faster, team spirit up'],
 ['yth','Youth development','Under-21s grow faster']
];
var TR_DEF=['apos','dpos','rec'];
var TR_NAME={};TR_OPTS.forEach(function(o){TR_NAME[o[0]]=o[1];});

function ensureTrain(){
 if(!G)return null;
 var T=G.train=G.train||{};
 if(!T.sel||!T.sel.filter){
  /* old saves had one focus: keep it as the third choice where it still exists */
  var f=T.focus,map={tac:'tac',yth:'yth',fit:'rec',att:'fin',mid:'poss',def:'dpos'};
  T.sel=TR_DEF.slice();
  if(map[f]&&T.sel.indexOf(map[f])<0)T.sel[2]=map[f];
 }
 T.sel=T.sel.filter(function(k,i,a){return TR_NAME[k]&&a.indexOf(k)===i;}).slice(0,3);
 if(!T.int)T.int='normal';
 if(!T.indiv)T.indiv=[];
 delete T.focus;
 return T;
}
function trHas(k){var T=G&&G.train;return !!(T&&T.sel&&T.sel.indexOf(k)>=0);}

/* ---- what the coming gameweek looks like ---- */
function top11(c){var s=squad(c).filter(function(p){return !p.loan;}).sort(function(a,b){return b.ovr-a.ovr;}).slice(0,11);return s.length?s.reduce(function(a,p){return a+p.ovr;},0)/s.length:50;}
function trContext(){
 var c=U(),nf=nextFixture(),ctx={c:c,opp:null,diff:0,games:0,fit:100,cmf:75,young:0};
 var xi=autoXI(c,c.fm||'4-3-3').filter(Boolean).map(P);
 ctx.fit=xi.length?xi.reduce(function(a,p){return a+p.fit;},0)/xi.length:100;
 var lu=G.lineup||{fm:c.fm||'4-3-3'};
 ctx.lu=lu;ctx.myTac=tacOf(lu);ctx.ment=lu.ment||'bal';
 ctx.cmf=comfortOf(c,{fm:lu.fm||c.fm||'4-3-3',tac:lu.tac});
 ctx.young=squad(c).filter(function(p){return p.age<=21&&p.pot-p.ovr>=8;}).length+c.yth.length*0.5;
 if(nf&&nf.f.length){
  var f=nf.f[0],oid=f.h===G.user?f.a:f.h,o=C(oid);
  ctx.opp=o;ctx.home=f.h===G.user;ctx.comp=f.comp;ctx.w=nf.w;
  ctx.diff=top11(o)-top11(c)+(ctx.home?-1:1);
  ctx.oTac=clubTac(o);
  ctx.games=userFixtureThisWeek(nf.w).length+userFixtureThisWeek(nf.w+1).length;
 }
 return ctx;
}
/* how useful each focus is this week, in score points */
function trValues(ctx){
 var d=ctx.diff,o=ctx.oTac||{},m=ctx.myTac||{},v={};
 var fitGap=Math.max(0,88-ctx.fit)/9;
 v.apos=1.0+(d<-3?0.4:0);
 v.dpos=1.0+(d>3?0.4:0);
 v.rec=0.9+fitGap+(ctx.games>=3?0.8:ctx.games>=2?0.3:0)-(ctx.fit>96?0.3:0);
 v.set=0.6+(o.press==='low'||o.line==='deep'?0.8:0)+(d>5?0.3:0);
 v.poss=0.55+(m.pass==='short'?0.6:0)+(m.tempo==='slow'?0.25:0)-(o.press==='high'?0.3:0);
 v.fin=0.65+(d<-3?0.5:0)+(o.line==='deep'?0.3:0);
 v.press=0.35+(m.press==='high'?0.9:0)-fitGap*0.8-(ctx.games>=3?0.5:0);
 v.ctr=0.35+(o.line==='high'?0.8:0)+(d>3?0.5:0)+(ctx.ment==='def'||ctx.ment==='vdef'?0.3:0);
 v.tac=0.45+Math.max(0,72-ctx.cmf)/12;
 v.yth=0.3+Math.min(0.8,ctx.young*0.12);
 return v;
}
var TR_ATT={apos:1,fin:1,ctr:1,press:1,set:1},TR_DFN={dpos:1,set:1,ctr:0};
function trScore(sel,ctx){
 ctx=ctx||trContext();var v=trValues(ctx),s=0,s0=0;
 sel.forEach(function(k){s+=v[k]||0;});TR_DEF.forEach(function(k){s0+=v[k];});
 var raw=1.3*(s-s0);
 if(sel.length<3)raw-=1.5*(3-sel.length);
 /* lopsided weeks: nobody works on defending, or a tired squad never recovers */
 if(sel.length===3&&!sel.some(function(k){return TR_DFN[k];}))raw-=0.7;
 if(sel.length===3&&!sel.some(function(k){return TR_ATT[k];}))raw-=0.5;
 if(sel.indexOf('rec')<0&&ctx.fit<82)raw-=(82-ctx.fit)/8;
 return clamp(Math.round(7+raw),1,10);
}
function trBest(ctx){
 ctx=ctx||trContext();var best=null,bs=-1,ks=TR_OPTS.map(function(o){return o[0];});
 for(var i=0;i<ks.length;i++)for(var j=i+1;j<ks.length;j++)for(var k=j+1;k<ks.length;k++){
  var sel=[ks[i],ks[j],ks[k]],s=trScore(sel,ctx);if(s>bs){bs=s;best=sel;}
 }
 return {sel:best,score:bs};
}

/* ---- turn the choices into boosts (called every week and whenever the choice changes) ---- */
function setTrain(){
 var T=ensureTrain(),c=U();if(!T||!c)return;
 var tr={att:0,mid:0,def:0},ctx=trContext(),sc=trScore(T.sel,ctx);
 function add(a,m,d){tr.att+=a;tr.mid+=m;tr.def+=d;}
 var famMul=1,rec=0,inj=1,tc=0,fat=0,yth=1;
 T.sel.forEach(function(k){
  if(k==='apos'){add(0.6,0,0);famMul+=0.15;}
  else if(k==='dpos'){add(0,0,0.6);famMul+=0.15;}
  else if(k==='rec'){rec+=2.5;inj*=0.85;}
  else if(k==='set'){add(0.45+(ctx.oTac&&(ctx.oTac.line==='deep'||ctx.oTac.press==='low')?0.35:0),0,0.35);}
  else if(k==='poss'){add(0,0.7+(ctx.myTac.pass==='short'?0.4:0),0);}
  else if(k==='fin'){add(0.85,0,-0.2);}
  else if(k==='press'){add(0.3,0.4+(ctx.myTac.press==='high'?0.5:0),0);fat+=1.5;}
  else if(k==='ctr'){add((ctx.diff>3?0.9:0.3)+(ctx.oTac&&ctx.oTac.line==='high'?0.4:0),-0.2,0.2);}
  else if(k==='tac'){add(0.25,0.25,0.25);famMul+=0.6;tc+=0.5;}
  else if(k==='yth'){yth=1.12;}
 });
 /* a well-judged week is worth a little extra on every line, a poor one costs */
 var wk=(sc-7)*0.22;add(wk,wk,wk);
 c.tr={att:Math.round(tr.att*100)/100,mid:Math.round(tr.mid*100)/100,def:Math.round(tr.def*100)/100};
 T.score=sc;T.famMul=famMul;T.tcWk=tc;T.fatWk=fat;T.yth=yth;
 T.injMul=inj*(T.int==='light'?0.65:T.int==='hard'?1.4:1);
 T.rec=rec+(T.int==='light'?3:T.int==='hard'?-3:0);
 T.gmul=(T.int==='light'?0.9:T.int==='hard'?1.15:1)*(yth>1?1.05:1);
}
/* weekly effects that are not match ratings */
function trainWeekly(){
 var T=ensureTrain(),c=U();if(!T)return;
 if(T.tcWk)c.tc=Math.min(100,c.tc+T.tcWk);
 if(T.fatWk)squad(c).forEach(function(p){p.fit=clamp(p.fit-T.fatWk,10,100);});
 if(T.int==='hard')squad(c).forEach(function(p){p.fit=clamp(p.fit-2.5,10,100);});
}

/* ---- screen ---- */
function trCol(s){return s>=8?'var(--good)':s>=6?'var(--acc)':s>=4?'var(--warn)':'var(--bad)';}
SCR.training=function(){
 var c=U(),T=ensureTrain(),sq=squad(c);setTrain();
 var ctx=trContext(),v=trValues(ctx),sc=T.score,best=trBest(ctx),v0=(v.apos+v.dpos+v.rec)/3;
 var opp=ctx.opp;
 var h='<h2>Training</h2>';
 /* suitability panel */
 h+='<div class="card" style="border-color:'+trCol(sc)+'"><div class="row wrap" style="gap:18px;align-items:center">'+
  '<div class="c" style="min-width:110px"><div style="font-size:44px;font-weight:800;line-height:1;color:'+trCol(sc)+'">'+sc+'<span class="mut" style="font-size:20px">/10</span></div><div class="mut sm">Suitability this week</div></div>'+
  '<div style="flex:1;min-width:220px"><div class="row" style="gap:4px;margin-bottom:8px">'+[1,2,3,4,5,6,7,8,9,10].map(function(i){return '<div style="flex:1;height:10px;border-radius:3px;background:'+(i<=sc?trCol(sc):'var(--bg3)')+'"></div>';}).join('')+'</div>'+
  '<div class="sm">'+(opp?'Next: <b>'+esc(opp.nm)+'</b> ('+(ctx.home?'home':'away')+', '+esc(ctx.comp)+') · '+(ctx.diff>3?'<span class="w">stronger side</span>':ctx.diff<-3?'<span class="g">you are favourites</span>':'evenly matched')+(ctx.oTac?' · they play '+(ctx.oTac.press==='low'||ctx.oTac.line==='deep'?'a low block':ctx.oTac.line==='high'?'a high line':'a mid block'):''):'No fixture coming up')+'</div>'+
  '<div class="sm mut" style="margin-top:3px">Squad fitness '+Math.round(ctx.fit)+'% · Tactical comfort '+ctx.cmf+(ctx.games>=3?' · <span class="w">busy fortnight ('+ctx.games+' games)</span>':'')+'</div>'+
  '<div class="sm" style="margin-top:6px">The default week (attacking and defending positioning with recovery) always scores 7. Fit the week to the opponent to go higher: each point above 7 adds a little to every line on match day, each point below costs.</div></div>'+
  '<div style="min-width:180px"><button class="btn" data-a="trdef" style="width:100%;margin-bottom:6px">Default week (7/10)</button>'+(best.score>sc?'<button class="btn p" data-a="trbest" style="width:100%">Staff suggestion ('+best.score+'/10)</button><div class="mut sm" style="margin-top:3px">'+best.sel.map(function(k){return TR_NAME[k];}).join(', ')+'</div>':'<div class="sm g c">This is the best plan for the week.</div>')+'</div>'+
 '</div></div>';
 /* the three slots */
 h+='<div class="card"><h3>This week\'s focuses ('+T.sel.length+'/3)</h3><div class="grid g3">'+[0,1,2].map(function(i){var k=T.sel[i];return '<div class="opt" style="margin:0;'+(k?'border-color:var(--acc);background:#10261f':'opacity:.6')+'">'+(k?'<b>'+(i+1)+'. '+TR_NAME[k]+'</b>'+(TR_DEF.indexOf(k)>=0?' <span class="mut sm">default</span>':'')+'<small>'+TR_OPTS.filter(function(o){return o[0]===k;})[0][2]+'</small>':'<b>'+(i+1)+'. Empty</b><small>Pick a focus below</small>')+'</div>';}).join('')+'</div>'+
 '<div class="mut sm" style="margin-top:6px">Click a focus to add or remove it. You can change the plan every gameweek.</div></div>';
 /* all options */
 h+='<div class="grid g2"><div class="card"><h3>Focuses</h3>'+TR_OPTS.map(function(o){
  var on=T.sel.indexOf(o[0])>=0,d=(v[o[0]]||0)-v0,fit=d>0.45?'<span class="g">▲▲ great this week</span>':d>0.1?'<span class="g">▲ good this week</span>':d>-0.3?'<span class="mut">● fine</span>':'<span class="b">▼ poor fit this week</span>';
  return '<button class="opt" style="'+(on?'border-color:var(--acc);background:#10261f':'')+'" data-a="trsel" data-v="'+o[0]+'">'+(on?'✓ ':'')+o[1]+' <span class="sm" style="float:right">'+fit+'</span><small>'+o[2]+'</small></button>';
 }).join('')+'</div>';
 h+='<div><div class="card"><h3>Intensity</h3>'+seg('tint',T.int,[['light','Light'],['normal','Normal'],['hard','Intense']]).replace(/data-a="set"/g,'data-a="tint"')+'<div class="mut sm" style="margin-top:4px">Light: fewer injuries, slower growth. Intense: faster growth, more injuries and fatigue.</div></div>'+
 '<div class="card"><h3>Boosts this week</h3><div class="kv"><span>Attack</span><b>'+sgn(c.tr.att)+'</b><span>Midfield</span><b>'+sgn(c.tr.mid)+'</b><span>Defence</span><b>'+sgn(c.tr.def)+'</b><span>Tactical familiarity</span><b>'+(T.famMul>1?'+'+Math.round((T.famMul-1)*100)+'% faster':'normal')+'</b><span>Fitness recovery</span><b>'+(T.rec?(T.rec>0?'+':'')+T.rec+'/week':'normal')+'</b><span>Injury risk</span><b>'+(Math.round((T.injMul-1)*100)?(T.injMul<1?'-':'+')+Math.abs(Math.round((T.injMul-1)*100))+'%':'normal')+'</b>'+(T.yth>1?'<span>Under-21 growth</span><b>+12%</b>':'')+(T.tcWk?'<span>Team spirit</span><b>+'+T.tcWk+'/week</b>':'')+'</div></div>'+
 '<div class="card"><h3>Coaching staff</h3><div class="kv"><span>Coaches</span><span>'+stars(c.st.coach)+'</span><span>Physios</span><span>'+stars(c.st.physio)+'</span><span>Assistant</span><span>'+stars(c.st.asst)+'</span><span>Training facilities</span><span>'+stars(c.fac.tr)+'</span></div><div class="row" style="margin-top:6px"><span class="mut sm">Better coaches speed up player growth.</span><span class="spacer"></span>'+(SCR.staff?'<button class="btn sm" data-a="go" data-s="staff">Open Staff →</button>':'')+'</div></div></div></div>';
 h+='<div class="card"><h3>Individual development plans ('+T.indiv.length+'/5)</h3><div class="mut sm" style="margin-bottom:8px">Selected players grow ~25% faster. Best used on high-potential youngsters.</div><table><tr><th>Plan</th><th>Pos</th><th>Name</th><th>Age</th><th>OVR</th><th>POT</th><th>Growth room</th></tr>'+sq.slice().sort(function(a,b){return (b.pot-b.ovr)-(a.pot-a.ovr);}).slice(0,16).map(function(p){var on=T.indiv.indexOf(p.id)>=0;return '<tr><td><input type="checkbox" data-c="indiv" data-id="'+p.id+'" '+(on?'checked':'')+'></td><td>'+pb(p.pos)+'</td><td>'+esc(p.nm)+'</td><td>'+p.age+'</td><td>'+ob(p.ovr)+'</td><td>'+potStr(p)+'</td><td>+'+Math.max(0,Math.round(p.pot-p.ovr))+'</td></tr>';}).join('')+'</table></div>';
 return h;
};
function sgn(x){x=Math.round(x*10)/10;return (x>0?'+':'')+x;}
Object.assign(ACT,{
 trsel:function(d){var T=ensureTrain(),i=T.sel.indexOf(d.v);if(i>=0)T.sel.splice(i,1);else if(T.sel.length>=3){toast('You can pick 3 focuses. Remove one first.');return;}else T.sel.push(d.v);setTrain();render();},
 trdef:function(){ensureTrain().sel=TR_DEF.slice();setTrain();render();},
 trbest:function(){var b=trBest();ensureTrain().sel=b.sel.slice();setTrain();render();},
 tint:function(d){ensureTrain().int=d.v;setTrain();render();}
});
