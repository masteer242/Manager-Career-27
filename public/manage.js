'use strict';
/* ================= MANAGE: transfers, scouting, scenarios, board, season rollover ================= */
/* January window: the weeks dated in January (week 27 = early Jan ... week 30 = late Jan); it shuts after week 30 (31 Jan) */
var JAN_OPEN=27,JAN_CLOSE=30;
function windowOpen(){return (G.week<=5)||(G.week>=JAN_OPEN&&G.week<=JAN_CLOSE);}
function windowName(){return G.week<=5?'Summer':'January';}
function windowLeft(){return G.week<=5?5-G.week:JAN_CLOSE-G.week;}

/* ---------- views with scouting fuzz ---------- */
function bestScout(){var s=U().st.scouts;return s.length?Math.max.apply(null,s.map(function(x){return x.ab;})):1;}
function ovrView(p){
 if(p.club===G.user||p.age>=22||G.set.openPot)return {v:Math.round(p.ovr),fuzzy:false};
 var ab=clamp(bestScout(),1,5),know=G.know[p.id]||0,f=Math.pow(0.55,know);
 var half=[5,4,3,2,1][ab-1]*f;
 if(half<0.8)return {v:Math.round(p.ovr),fuzzy:false};
 var nz=(((hash(p.id+'o')%2001)/1000)-1)*half;
 return {v:Math.round(p.ovr+nz),fuzzy:true,half:Math.round(half)};
}
function ovrStr(p){var o=ovrView(p);return o.fuzzy?'~'+o.v:String(o.v);}
function potStr(p){var v=potView(p);return v.exact?String(v.lo):v.lo+'-'+v.hi;}

/* ---------- player movement ---------- */
function removeFrom(c,p){var i=c.sq.indexOf(p.id);if(i>=0)c.sq.splice(i,1);var j=c.yth.indexOf(p.id);if(j>=0)c.yth.splice(j,1);if(G.lineup){var k=G.lineup.xi.indexOf(p.id);if(k>=0)G.lineup.xi[k]=null;var b=G.lineup.bench.indexOf(p.id);if(b>=0)G.lineup.bench.splice(b,1);}
 if(G.train&&G.train.indiv){var z=G.train.indiv.indexOf(p.id);if(z>=0)G.train.indiv.splice(z,1);}}
function moveTo(p,to,fee,wage,years,notify){
 var from=p.club?C(p.club):null;
 if(from){removeFrom(from,p);from.tb+=fee*0.88;}
 else{var i=G.fa.indexOf(p.id);if(i>=0)G.fa.splice(i,1);}
 to.tb-=fee;to.sq.push(p.id);p.club=to.id;if(p.gem)delete p.gem;   /* a transfer puts a hidden gem on the map */
 p.wage=p.regen?Math.min(wage,LEGEND_WAGE_CAP):wage;p.con=years;p.loan=null;p.un=0;p.listed=0;   /* legend regens: legends.js */
 p.chem=clamp(34+(p.nat&&LG[to.lg]&&p.nat===LG[to.lg].c?9:0)+ri(0,8),20,70);p.mor=78;p.pp=0.4;p.s={a:0,g:0,as:0,r:0,m:0};p.rh=[];p.form=0;
 p.val=calcVal(p);
 var wasUser=from&&from.id===G.user,toUser=to.id===G.user;
 if(MP.on&&G.mp&&(wasUser||toUser)&&!MP.applying)(G.mp.outTr=G.mp.outTr||[]).push({p:p.id,nm:p.nm,from:from?from.id:null,to:to.id,fee:fee});
 if(notify!==false&&(p.ovr>=74||p.pot>=84||wasUser||toUser)){
  addNews('transfer',(p.ovr>=80?'DONE DEAL: ':'')+p.nm+' '+(from?'joins '+to.nm+' from '+from.nm:'signs for '+to.nm+' on a free')+(fee>=0.5?' for '+fmtM(fee):''),p.id);
 }
 var si=G.shortlist.indexOf(p.id);
 if(toUser&&si>=0)G.shortlist.splice(si,1);
}
function releaseP(p){
 var c=p.club?C(p.club):null;if(c)removeFrom(c,p);
 if(MP.on&&G.mp&&c&&c.id===G.user&&!MP.applying)(G.mp.outTr=G.mp.outTr||[]).push({p:p.id,nm:p.nm,from:c.id,to:null,fee:0});
 p.club=null;p.loan=null;G.fa.push(p.id);p.wage=Math.max(1,p.wage);
}
function sqSize(c){return c.sq.length;}

/* ---------- user offers ---------- */
function negotiate(pid,off){
 var p=P(pid),c=U(),from=p.club?C(p.club):null;
 if(!windowOpen())return {ok:false,msg:'The transfer window is closed.'};
 if(p.club===G.user)return {ok:false,msg:'Already your player.'};
 var fee=off.fee||0;
 if(from&&from.lg!==undefined&&fee>c.tb)return {ok:false,msg:'You cannot afford that fee ('+fmtM(c.tb)+' available).'};
 if(!from&&0){}
 var curW=sumWage(c);
 if(curW+off.wage>c.wb)return {ok:false,msg:'This would break your wage budget ('+fmtK(c.wb-curW)+'/wk spare).'};
 if(c.sq.length>=36)return {ok:false,msg:'Squad full (36 max). Sell or release someone first.'};
 var res={};
 if(from){
  if(p.fl.indexOf('L')>=0){return {ok:false,msg:p.nm+' will never leave '+from.nm+'.',hard:true};}
  var ask=askPrice(p,c);
  if(p.fl.indexOf('R')>=0)return {ok:false,msg:p.nm+' is playing out his career at '+from.nm+' and plans to join the coaching staff there.',hard:true};
  if(fee<ask*0.92){
   var cnt=ask*(0.97+R()*0.06);
   return {ok:false,stage:'club',counter:cnt,msg:from.nm+' rejected '+fmtM(fee)+'. They value him at around '+fmtM(cnt)+'.'};
  }
 }
 var it=interest(p,c,{wage:off.wage,role:off.role});
 if(!it.ok){return {ok:false,stage:'player',msg:p.nm+' rejected personal terms: '+it.reasons.join('; ')+'.',reasons:it.reasons,hard:it.hard,demand:it.wage};}
 /* competing bids */
 var rival=null;
 if(p.ovr>=68||p.pot>=80){
  var pRival=G.set.real==='real'?0.38:G.set.real==='arcade'?0.06:0.2;
  if(from&&R()<pRival+(p.pot>=86?0.12:0)){
   var cands=Object.keys(G.clubs).map(function(id){return G.clubs[id];}).filter(function(x){return x.id!==c.id&&x.id!==(from&&from.id)&&x.id!==G.user&&x.tb>=fee*0.9&&Math.abs(x.rep-demandRep(p))<14&&LG[x.lg].t<=LG[from.lg].t;});
   shuffle(cands);
   for(var i=0;i<Math.min(6,cands.length);i++){var rc=cands[i],ri2=interest(p,rc,{role:'key'});if(ri2.ok&&ri2.score>it.score+4&&R()<0.7){rival=rc;break;}}
  }
 }
 if(rival){
  var wg=calcWage(p,rival.lg)*1.1;
  moveTo(p,rival,Math.min(fee*1.05,rival.tb),wg,4);
  addNews('transfer','RIVALS WIN RACE: '+p.nm+' snubs '+c.nm+' and joins '+rival.nm);
  return {ok:false,stage:'rival',msg:'Gutted! '+rival.nm+' hijacked the deal and '+p.nm+' chose them over you.',rival:rival.id};
 }
 moveTo(p,c,fee,off.wage,off.years||4);
 if(off.role==='key')p.pp=0.7;
 if(off.academy){}
 return {ok:true,msg:p.nm+' has signed for '+c.nm+'!'};
}
function minOffer(p){var c=U();return {fee:askPrice(p,c),wage:wageDemand(p,c)};}
function signUnattached(pid,wage,years,academy){
 var p=P(pid),c=U();
 if(c.sq.length>=36&&!academy)return {ok:false,msg:'Squad full.'};
 if(sumWage(c)+wage>c.wb)return {ok:false,msg:'Wage budget exceeded.'};
 var it=interest(p,c,{wage:wage,role:'key'});
 if(!it.ok&&!p.un)return {ok:false,msg:p.nm+': '+it.reasons.join('; ')};
 var fee=0;
 moveTo(p,c,fee,wage,years||3,false);
 if(academy){removeFrom(c,p);c.sq.splice(c.sq.indexOf(p.id),1);c.yth.push(p.id);p.club=c.id;}
 addNews('club','You signed '+p.nm+(academy?' to the academy':''),p.id);
 return {ok:true,msg:p.nm+' signed.'};
}
function promoteYouth(pid){
 var c=U(),p=P(pid);if(c.yth.indexOf(pid)<0)return;
 c.yth.splice(c.yth.indexOf(pid),1);c.sq.push(pid);p.con=3;p.wage=Math.max(1,calcWage(p,c.lg)*0.4);p.pp=0.4;
 addNews('club','You promoted '+p.nm+' to the first team',p.id);
}
function sendToAcademy(pid){var c=U(),p=P(pid);if(p.age>20||c.sq.indexOf(pid)<0)return false;removeFrom(c,p);c.yth.push(pid);return true;}
function sellTo(pid,buyerId,fee){
 var p=P(pid),b=C(buyerId);
 moveTo(p,b,fee,calcWage(p,b.lg),ri(3,5));
}
/* new season: keep the manager's own formation, mentality, auto/manual choice, XI and bench; only fill gaps */
function keepLineup(){
 var L=G.lineup,c=U();if(!L||!c)return;
 if(L.auto||!L.xi){L.xi=autoXI(c,L.fm);L.bench=[];return;}
 var ok=function(id){var p=id&&G.players[id];return p&&p.club===c.id&&!p.loan&&c.sq.indexOf(id)>=0;};
 var used={},xi=L.xi.map(function(id){if(ok(id)&&!used[id]){used[id]=1;return id;}return null;});
 if(xi.some(function(id){return !id;})){
  var auto=autoXI(c,L.fm),pool=auto.filter(function(id){return id&&!used[id];});
  xi=xi.map(function(id,i){if(id)return id;var a=auto[i];if(a&&!used[a]){used[a]=1;return a;}var n=pool.filter(function(q){return !used[q];})[0];if(n){used[n]=1;return n;}return null;});
 }
 L.xi=xi;L.bench=(L.bench||[]).filter(function(id){return ok(id)&&!used[id];});
}
function listForSale(pid,on){var p=P(pid);p.listed=on?1:0;}
function loanOut(pid,destId){
 var p=P(pid),c=U();if(p.age>23)return {ok:false,msg:'Only players 23 or younger can go out on loan.'};
 p.loan=destId;removeFrom(c,p);c.sq.push(p.id);
 addNews('club',p.nm+' joins '+C(destId).nm+' on loan',p.id);return {ok:true};
}
function recallLoan(pid){var p=P(pid);p.loan=null;}
function renew(pid,wage,years){
 var p=P(pid),c=U();
 var it=interest(p,c,{wage:wage,role:'key'});
 var want=wageDemand(p,c)*(1+(65-p.mor)/260);if(p.regen)want=Math.min(want,LEGEND_WAGE_CAP);
 if(wage<want*0.93)return {ok:false,msg:p.nm+' wants about '+fmtK(want)+'/wk.'};
 if(!it.ok&&it.hard)return {ok:false,msg:p.nm+': '+it.reasons.join('; ')};
 if(sumWage(c)-p.wage+wage>c.wb)return {ok:false,msg:'Wage budget exceeded.'};
 p.wage=wage;p.con=years;p.mor=Math.min(100,p.mor+6);
 return {ok:true,msg:p.nm+' signed a new '+years+'-year deal.'};
}
/* extend every first-team contract by EXT_YEARS in one go (Squad screen button).
   Each player is offered what he would accept in the renew dialog (never less than his current wage),
   contracts are capped at EXT_MAX years, and players who would refuse or would bust the wage budget are skipped.
   plan only works things out; apply signs the deals. */
var EXT_YEARS=3,EXT_MAX=5;
function extendAllPlan(){
 var c=U(),wb=sumWage(c),rows=[];
 squad(c).forEach(function(p){
  var row={id:p.id,nm:p.nm,pos:p.pos,con:p.con,old:p.wage};
  if(p.lo){row.skip='On loan from another club';}
  else if(p.fl.indexOf('R')>=0){row.skip='Retiring at the end of the season';}
  else if(p.con>=EXT_MAX){row.skip='Already on a '+EXT_MAX+'-year deal';}
  else{
   var want=wageDemand(p,c)*(1+(65-p.mor)/260);if(p.regen)want=Math.min(want,LEGEND_WAGE_CAP);
   var wage=Math.max(p.wage,Math.ceil(want*10)/10)
   var it=interest(p,c,{wage:wage,role:'key'});
   var share=p.lsh==null?1:p.lsh;
   if(!it.ok&&it.hard)row.skip=it.reasons.join('; ');
   else if(wb+(wage-p.wage)*share>c.wb)row.skip='Would go over the wage budget';
   else{row.yrs=Math.min(EXT_MAX,p.con+EXT_YEARS);row.wage=wage;wb+=(wage-p.wage)*share;}
  }
  rows.push(row);
 });
 return {rows:rows,ok:rows.filter(function(r){return !r.skip;}),before:sumWage(c),after:wb,budget:c.wb};
}
function extendAllApply(){
 var plan=extendAllPlan();
 plan.ok.forEach(function(r){var p=P(r.id);p.wage=r.wage;p.con=r.yrs;p.mor=Math.min(100,p.mor+6);});
 if(plan.ok.length)addNews('club',U().nm+' extend '+plan.ok.length+' contracts in one go');
 return plan;
}
function releaseUser(pid){var p=P(pid);releaseP(p);}

/* ---------- AI market ---------- */
function incomingBids(){
 if(!windowOpen())return;
 var c=U(),sq=squad(c).filter(function(p){return !p.loan&&!p.lo;});
 sq.forEach(function(p){
  var chance=0.018+(p.listed?0.18:0)+(p.ovr>=74?0.02:0);
  if(G.set.real==='arcade')chance*=0.7;
  if(p.fl.indexOf('L')>=0||p.fl.indexOf('R')>=0)chance=0;
  if(G.inbox.some(function(m){return m.type==='bid'&&!m.done&&m.data.pid===p.id;}))return;
  if(R()>chance)return;
  var cands=Object.keys(G.clubs).map(function(id){return G.clubs[id];}).filter(function(x){return x.id!==c.id&&x.tb>=p.val*0.7&&x.rep>=c.rep-18&&x.rep<=demandRep(p)+22&&interest(p,x,{role:'key',wage:calcWage(p,x.lg)*1.05}).ok;});
  if(!cands.length)return;
  var b=pick(cands),fee=Math.min(b.tb,p.val*(0.85+R()*0.55)*(p.listed?0.95:1));
  addMsg('bid','Offer for '+p.nm,b.nm+' have bid '+fmtM(fee)+' for '+p.nm+' ('+ovr(p)+' OVR, age '+p.age+').',{pid:p.id,buyer:b.id,fee:fee});
  addNews('transfer',b.nm+' bid '+fmtM(fee)+' for '+c.nm+' '+p.pos+' '+p.nm,p.id);
 });
}
function aiTransfers(){
 if(G.week===6||G.week===JAN_CLOSE+1){finishWindow();}
 if(!windowOpen())return;
 incomingBids();
 if(MP.on&&G.mp)return seeded('aix',aiTransfers2);
 aiTransfers2();
}
function aiTransfers2(){
 var rate=G.set.real==='real'?0.07:G.set.real==='arcade'?0.045:0.06;
 var all=Object.keys(G.clubs),pids=null;
 all.forEach(function(id){
  if(id===G.user||(MP.on&&MP.isFriendClub(id)))return;
  var c=G.clubs[id];
  if(R()>rate*(G.week<=3?1.5:1))return;
  if(c.sq.length>=34)return;
  var xi=autoXI(c,c.fm).filter(Boolean).map(function(i){return G.players[i];});
  if(!xi.length)return;
  var avg=xi.reduce(function(a,p){return a+p.ovr;},0)/xi.length;
  var lo=avg-3,hi=avg+9,pos=pick(POS);
  var best=null,bs=-1;
  for(var k=0;k<24;k++){
   var pid=randomPlayerId();var p=G.players[pid];if(!p||p.club===id||p.club===G.user||p.loan||(MP.on&&MP.isFriendClub(p.club)))continue;
   if(p.club&&LG[C(p.club).lg].t>LG[c.lg].t+1&&false)continue;
   if(p.ovr<lo||p.ovr>hi||p.age>34)continue;
   var ask=p.club?askPrice(p,c):0;if(ask>c.tb*0.95)continue;
   if(p.club){var sel=C(p.club);if(sel.sq.length<=21)continue;var sq2=squad(sel).sort(function(a,b){return b.ovr-a.ovr;});if(sq2.indexOf(p)<3&&R()<(G.set.real==='arcade'?0.4:0.75))continue;}
   var sc=(p.ovr-lo)+visGap(p)*0.3-ask*0.02+(p.pos===pos?6:0);
   if(sc>bs&&interest(p,c,{role:'rot',wage:null}).ok){bs=sc;best=p;}
  }
  if(best){
   var fee=best.club?askPrice(best,c)*(0.93+R()*0.1):0;
   if(best.club&&C(best.club).wb!==undefined){}
   var w=calcWage(best,c.lg)*(1+(best.amb-50)/400);
   if(sumWage(c)+w>c.wb*1.05&&c.sq.length>25)return;
   moveTo(best,c,Math.min(fee,c.tb),w,ri(2,5),true);
   if(c.sq.length>32){var w2=squad(c).sort(function(a,b){return a.ovr-b.ovr;})[0];if(w2&&w2.fl.indexOf('L')<0)releaseP(w2);}
  }
 });
 /* free agents get picked */
 G.fa.slice().forEach(function(pid){
  var p=G.players[pid];if(!p){G.fa.splice(G.fa.indexOf(pid),1);return;}
  if(p.un)return;
  if(R()<0.08){
   var cs=all.filter(function(id){var c=G.clubs[id];return id!==G.user&&!(MP.on&&MP.isFriendClub(id))&&c.sq.length<30&&interest(p,c,{role:'rot',wage:null}).ok&&c.rep+14>=demandRep(p);});
   if(cs.length){var c=G.clubs[pick(cs)];moveTo(p,c,0,calcWage(p,c.lg),ri(1,3),p.ovr>=75);}
  }
 });
}
var _pidCache=null;
function randomPlayerId(){
 if(MP.on&&G.mp&&G.mp.base)return 'p'+(1+Math.floor(R()*G.mp.base));
 if(!_pidCache||_pidCache.n!==G.pid||(G.week%2===0&&_pidCache.w!==G.week)){_pidCache={n:G.pid,w:G.week,a:Object.keys(G.players)};if(MP.on&&G.mp&&G.mp.base)_pidCache.a=_pidCache.a.filter(function(k){return +k.slice(1)<=G.mp.base;});}
 return _pidCache.a[Math.floor(R()*_pidCache.a.length)];
}
function finishWindow(){
 Object.keys(G.clubs).forEach(function(id){
  if(id===G.user||(MP.on&&MP.isFriendClub(id)))return;
  var c=G.clubs[id],l=LG[c.lg];
  while(c.sq.length<22){
   var pool=G.fa.map(function(i){return G.players[i];}).filter(function(p){return p&&!p.un&&p.ovr>=c.rep*0.4;}).sort(function(a,b){return b.ovr-a.ovr;});
   var need=['GK','CB','CM','ST','LB','RB','CDM','CAM','LW','RW'].sort(function(a,b){return squad(c).filter(function(p){return p.pos===a;}).length-squad(c).filter(function(p){return p.pos===b;}).length;})[0];
   if(pool.length&&R()<0.6){var f=pool[0];moveTo(f,c,0,calcWage(f,c.lg),2,false);}
   else{var base=40+0.5*c.rep;var o=genPlayerAt(base,need,{starter:false,pool:l.pool,lg:l.id});o.pot=o.ovr+ri(0,4);o.club=c.id;o.lg=c.lg;var p=mkP(o);c.sq.push(p.id);}
  }
  while(c.sq.length>35){var w=squad(c).filter(function(p){return p.fl.indexOf('L')<0;}).sort(function(a,b){return a.ovr+a.pot*0.2-(b.ovr+b.pot*0.2);})[0];if(!w)break;releaseP(w);}
 });
 /* decay unattached youth */
 G.fa.slice().forEach(function(pid){var p=G.players[pid];if(p&&p.un&&G.week-p.unW>10&&R()<0.5){G.fa.splice(G.fa.indexOf(pid),1);delete G.players[pid];}});
 addNews('transfer','The '+windowName()+' transfer window has closed.');
}

/* ---------- scouting ---------- */
var REGOF={England:'British Isles',Scotland:'British Isles',Ireland:'British Isles',Spain:'Iberia',Portugal:'Iberia',France:'Western Europe',Germany:'Western Europe',Netherlands:'Western Europe',Belgium:'Western Europe',Italy:'Italy & Balkans',Croatia:'Italy & Balkans',Serbia:'Italy & Balkans',Turkey:'Middle East & Turkey','Saudi Arabia':'Middle East & Turkey',Brazil:'South America',Argentina:'South America',Colombia:'South America',Uruguay:'South America',Mexico:'Central & North America',USA:'Central & North America',Japan:'East Asia','South Korea':'East Asia',Australia:'Oceania'};
function newScout(ab,cost){return {id:'s'+localIds(function(){return ++G.pid;}),nm:genName(pick(['en','es','de','it','fr','pt','nl','br','ar'])),ab:ab,reg:null,foc:'youth',pos:'any',wk:0,found:0};}
function genScoutPool(){
 G.scoutPool=[];
 for(var i=0;i<6;i++){var ab=clamp(Math.round(2.4+gauss()*1.1),1,5);var s=newScout(ab);s.cost=Math.round((0.15+ab*ab*0.09)*100)/100;G.scoutPool.push(s);}
}
function hireScout(i){
 var c=U(),s=G.scoutPool[i];if(!s)return {ok:false,msg:'Gone.'};
 if(c.st.scouts.length>=5)return {ok:false,msg:'You can employ at most 5 scouts.'};
 if(c.tb<s.cost)return {ok:false,msg:'Not enough budget.'};
 c.tb-=s.cost;c.st.scouts.push(s);G.scoutPool.splice(i,1);
 s.reg=REGOF[LG[c.lg].c]||'British Isles';return {ok:true};
}
function fireScout(id){var c=U();c.st.scouts=c.st.scouts.filter(function(s){return s.id!==id;});}
function scoutTick(){
 var c=U();if(!c.st.scouts.length)return;
 if(!G.reports)G.reports=[];
 c.st.scouts.forEach(function(s){
  if(!s.reg)return;
  if(R()>0.28+s.ab*0.09)return;
  var reg=REGIONS[s.reg];if(!reg)return;
  var lgs=LEAGUES.filter(function(l){return reg.pools.indexOf(l.pool)>=0;});
  var maxAge=s.foc==='youth'?19:s.foc==='young'?22:s.foc==='any'?34:19;
  var minAge=s.foc==='any'?16:15;
  var p=null;
  if(R()<0.62){
   var cand=[];
   lgs.forEach(function(l){G.leagues[l.id].ids.forEach(function(id){if(id===G.user)return;C(id).sq.forEach(function(pid){var q=G.players[pid];if(!q||q.age>maxAge||q.age<minAge)return;if(s.pos!=='any'&&q.pos!==s.pos)return;if(q.pot<55)return;cand.push(q);});});});
   if(cand.length){
    var smp=[];for(var i=0;i<14;i++)smp.push(pick(cand));
    p=smp.sort(function(a,b){return (b.pot+(R()*8))-(a.pot+(R()*8));})[0];
    if(s.ab<=2&&R()<0.5)p=pick(smp);
   }
  }
  if(!p){
   var pool=pick(reg.pools),nat=pick(NATS[pool]||['England']);
   var base=50+reg.q+s.ab*1.6;
   var o=genProspect(base,45+s.ab*4,pool,null,15,18,s.ab*0.9+reg.q*0.5);
   if(s.pos!=='any')o.pos=s.pos;
   o.nat=nat;o.club=null;
   p=localIds(function(){return mkP(o);});p.un=1;p.unW=G.week;p.wage=Math.max(0.5,calcWage(p,'ENG2')*0.2);p.val=calcVal(p)*0.7;G.fa.push(p.id);
  }
  if(G.reports.some(function(r){return r.pid===p.id;}))return;
  G.know[p.id]=(G.know[p.id]||0)+1;s.found++;
  G.reports.unshift({id:++G.mid,pid:p.id,w:G.week,y:G.year,sc:s.id,scn:s.nm,ab:s.ab,reg:s.reg,seen:1});
  if(G.reports.length>60)G.reports.length=60;
  addMsg('scout','Scout report: '+p.nm,s.nm+' ('+s.reg+') recommends '+p.nm+', '+p.age+', '+p.pos+'. Estimated '+ovrStr(p)+' now, potential '+potStr(p)+'.',{pid:p.id});
 });
}
function scoutMore(pid){var c=U();if(c.tb<0.05)return false;c.tb-=0.05;G.know[pid]=(G.know[pid]||0)+1;return true;}

/* ---------- scenarios ---------- */
function decide(kind,title,body,opts,data){var m=addMsg('decision',title,body,data||{});m.kind=kind;m.opts=opts;return m;}
function pendingDecisions(){return G.inbox.filter(function(m){return m.type==='decision'&&!m.done;});}
function keyPlayers(c){return squad(c).sort(function(a,b){return b.ovr-a.ovr;}).slice(0,6);}
function userScenarios(userRes){
 var c=U(),made=0;
 userRes.forEach(function(u){
  var res=u.res,home=res.h===G.user,gf=home?res.gh:res.ga,gag=home?res.ga:res.gh;
  var xi=home?res.xh:res.xa;
  /* sub hero */
  if(gf>=gag&&made<2){
   var heroes=res.ev.filter(function(e){return (e.t==='G'||e.as)&&e.c===G.user&&e.sub;});
   var hid=null;res.ev.forEach(function(e){if(e.c!==G.user)return;if(e.t==='G'&&e.sub)hid=e.p;});
   if(!hid)res.ev.forEach(function(e){if(e.c===G.user&&e.t==='G'&&e.as&&xi.indexOf(e.as)<0)hid=e.as;});
   var hp=hid&&P(hid);
   if(hp&&hp.club===G.user&&xi.indexOf(hid)<0&&hp.age<=24&&R()<0.9){
    var rep=squad(c).filter(function(q){return q.id!==hp.id&&(q.pos===hp.pos||posPen(q,hp.pos)<=4)&&xi.indexOf(q.id)>=0;}).sort(function(a,b){return a.ovr-b.ovr;})[0];
    decide('subhero',hp.nm+' changed the game from the bench',hp.nm+' ('+hp.age+', '+hp.pos+', '+ovr(hp)+' OVR) came off the bench and '+(res.ev.some(function(e){return e.t==='G'&&e.p===hid&&e.c===G.user;})?'scored':'set up a goal')+' in your '+(gf>gag?'win':'draw')+'. Fans are calling for him to start'+(rep?'. That would mean dropping '+rep.nm+' ('+ovr(rep)+').':'.'),
     [{t:'Start him next game',d:'Big morale boost for him; '+(rep?rep.nm+' will be unhappy.':'')},{t:'Keep him on the bench',d:'Stay with the settled XI. He may sulk.'},{t:'Praise him but rotate',d:'Small boost and he gets minutes later.'}],{pid:hid,rep:rep?rep.id:null});made++;
   }
  }
  /* form drop */
  if(made<2){
   var kp=keyPlayers(c).filter(function(p){return p.rh&&p.rh.length>=3&&!p.inj;});
   kp.forEach(function(p){
    if(made>=2)return;var l3=p.rh.slice(-3),av=l3.reduce(function(a,b){return a+b;},0)/3;
    if(av<6.0&&xi.indexOf(p.id)>=0&&!G.inbox.some(function(m){return m.kind==='formdrop'&&!m.done&&m.data.pid===p.id;})&&R()<0.7&&G.week-(p.lastDec||-9)>=5){
     p.lastDec=G.week;
     decide('formdrop',p.nm+' is struggling for form','Your best player '+p.nm+' ('+ovr(p)+') has averaged '+av.toFixed(1)+' over his last three games. The press are asking questions.',
      [{t:'Bench him next game',d:'Sends a message. Hurts his morale, may spark a response.'},{t:'Back him publicly',d:'He appreciates it. Form may recover... or not.'},{t:'Have a quiet word',d:'Low-risk morale lift.'}],{pid:p.id});made++;
    }
   });
  }
  /* injuries */
  squad(c).forEach(function(p){
   if(p.injNew&&p.inj>0){
    p.injNew=0;
    if(p.inj<2&&R()<0.7)return;
    var cands=squad(c).filter(function(q){return q.id!==p.id&&avail(q)&&(q.pos===p.pos||posPen(q,p.pos)<=7);}).sort(function(a,b){return (b.ovr-posPen(b,p.pos))-(a.ovr-posPen(a,p.pos));}).slice(0,2);
    var opts=cands.map(function(q){return {t:'Replace with '+q.nm+' ('+q.pos+', '+ovr(q)+')',d:q.pos!==p.pos?'Out of position penalty applies.':'Like-for-like swap.'};});
    opts.push({t:'Rush '+p.nm+' back',d:'Cut recovery by ~40%, but 30% risk of a setback.'});
    opts.push({t:'Let him recover fully',d:'Safe. Auto-pick a replacement.'});
    decide('injury',p.nm+' injured: '+p.injN,p.nm+' ('+p.pos+', '+ovr(p)+') is out for '+p.inj+' week'+(p.inj>1?'s':'')+'. You need to decide how to cover.',opts,{pid:p.id,c:cands.map(function(q){return q.id;})});made++;
   }
  });
  /* slump (post-match questions are in press.js) */
  var f=c.form.slice(-4);
  if(f.length>=4&&f.every(function(x){return x<=0;})&&f.filter(function(x){return x<0;}).length>=3&&!G.inbox.some(function(m){return m.kind==='slump'&&G.week-m.w<6;})){
   decide('slump','Dressing room spirit is low','Four games without a win. Staff suggest a reset. A team retreat could rebuild the bond, or you could simply bring the lads in for tougher training.',
    [{t:'Plan a team retreat',d:'Opens the retreat planner (costs budget).'},{t:'Extra team-building sessions',d:'Small spirit gain, small fatigue.'},{t:'Stay the course',d:'No change.'}],{});
  }
 });
}
function randomScenario(){
 if(G.week<2||G.week>45)return;
 if(pendingDecisions().length>=2)return;
 if(R()>0.22)return;
 var c=U(),sq=squad(c),k=pick(['clash','night','unhappy','rumour','wonder','boardoffer','fit','captain','media','charity']);
 var med=sq.slice().sort(function(a,b){return b.ovr-a.ovr;})[Math.floor(sq.length/2)];
 if(k==='clash'){var a=pick(sq.filter(function(p){return p.ovr>=med.ovr;})),b=pick(sq.filter(function(p){return p.id!==a.id&&p.pos!==a.pos;}));if(a&&b)decide('clash',a.nm+' and '+b.nm+' clash in training','A heated argument escalated at the training ground. The players are waiting for your reaction.',[{t:'Fine them both',d:'Discipline. Both morale down, team spirit up.'},{t:'Side with '+a.nm,d:b.nm+' feels hard done by.'},{t:'Laugh it off',d:'Nothing changes. Risk it festers.'}],{a:a.id,b:b.id});}
 else if(k==='night'){var p=pick(sq.filter(function(x){return x.age<=27;}));if(p)decide('night',p.nm+' spotted out late','Photos of '+p.nm+' leaving a nightclub two days before a match have appeared online.',[{t:'Fine and drop him',d:'Strong message. Board approves.'},{t:'Private warning',d:'Low drama.'},{t:'Ignore it',d:'He loves it. Others notice.'}],{pid:p.id});}
 else if(k==='unhappy'){var p2=sq.filter(function(p){return p.ovr>=med.ovr-3&&p.pp<0.35&&p.age>=21&&!p.listed;}).sort(function(a,b){return a.pp-b.pp;})[0];if(p2)decide('unhappy',p2.nm+' wants more playing time',p2.nm+' ('+ovr(p2)+') says he has barely played and asks for a talk. His agent hints at interest from elsewhere.',[{t:'Promise a run of starts',d:'Morale up. He expects to play.'},{t:'Tell him to fight for his place',d:'He may sulk.'},{t:'Put him on the transfer list',d:'Clubs will make offers.'}],{pid:p2.id});}
 else if(k==='rumour'){var st=keyPlayers(c)[0];if(st&&st.fl.indexOf('L')<0){var big=Object.keys(G.clubs).map(function(i){return G.clubs[i];}).filter(function(x){return x.rep>c.rep+8&&LG[x.lg].t===1;});if(big.length){var b2=pick(big);decide('rumour',b2.nm+' linked with '+st.nm,'Papers claim '+b2.nm+' are plotting a move for '+st.nm+'. The player has not commented.',[{t:'Reassure him he is key',d:'Morale up, loyalty up.'},{t:'Offer improved contract',d:'Wage +20%, 3 more years.'},{t:'Say nothing',d:'He may get unsettled.'}],{pid:st.id,b:b2.id});}}}
 else if(k==='wonder'){var yp=c.yth.map(P).sort(function(a,b){return b.pot-a.pot;})[0];if(yp&&yp.ovr>=45&&yp.age>=17)decide('wonder',yp.nm+' is knocking on the door','Youth coaches rave about '+yp.nm+' ('+yp.age+', '+yp.pos+', '+ovr(yp)+' OVR, pot '+potStr(yp)+') and say he is ready for senior football.',[{t:'Promote him to the first team',d:'Joins the squad.'},{t:'Loan him out',d:'Faster growth in regular games.'},{t:'Keep him in the academy',d:'Safe development.'}],{pid:yp.id});}
 else if(k==='boardoffer'){var s2=keyPlayers(c)[1];if(s2&&s2.fl.indexOf('L')<0&&G.board&&G.board.conf>30)decide('boardoffer','Board wants to cash in on '+s2.nm,'The board is tempted by a '+fmtM(s2.val*1.5)+' bid for '+s2.nm+' to balance the books. They would let you reinvest it.',[{t:'Accept and reinvest',d:'+'+fmtM(s2.val*1.4)+' transfer budget. Player leaves.'},{t:'Refuse',d:'Board confidence drops slightly.'}],{pid:s2.id});}
 else if(k==='fit'){var av=sq.reduce(function(a,p){return a+p.fit;},0)/sq.length;if(av<80)decide('fit','Fitness coach warns of fatigue','Average squad fitness is '+Math.round(av)+'%. Staff recommend a lighter week.',[{t:'Give the squad a rest week',d:'Fitness +20, morale +3.'},{t:'Keep training',d:'Fatigue stays. Injury risk up.'}],{});}
 else if(k==='captain'){var cap=keyPlayers(c).filter(function(p){return p.fl.indexOf('K')>=0})[0];if(cap)decide('captain',cap.nm+' leads a players meeting','Your senior player '+cap.nm+' asks for a clearer playing style and more say in the dressing room.',[{t:'Give the captain more say',d:'Team spirit up. Younger players feel sidelined.'},{t:'Keep control',d:'Nothing changes. He is slightly annoyed.'}],{pid:cap.id});}
 else if(k==='media'){decide('media','Interview request','A national broadcaster wants a pre-match interview. How do you play it?',[{t:'Confident and bold',d:'Players inspired; board raises eyebrows if results slip.'},{t:'Calm and neutral',d:'No change.'},{t:'Decline',d:'Media a bit cold.'}],{});}
 else if(k==='charity'){decide('charity','Charity match invitation','A local children’s charity invites your squad to a visit. It takes time away from training.',[{t:'Accept: take the whole squad',d:'Spirit and board love it. Slight fatigue.'},{t:'Send a few players',d:'Small gain.'},{t:'Decline',d:'No effect.'}],{});}
}
function resolve(mid,idx){
 var m=G.inbox.filter(function(x){return x.id===mid;})[0];if(!m||m.done)return;
 m.done=true;m.choice=idx;var c=U(),d=m.data||{},p=d.pid?P(d.pid):null,out='';
 function mor(q,x){if(q)q.mor=clamp(q.mor+x,5,100);}
 switch(m.kind){
  case 'subhero':
   if(idx===0){G.forceStart=G.forceStart||{};G.forceStart[p.id]=1;mor(p,10);if(d.rep){mor(P(d.rep),-4);}out=p.nm+' will start the next game.';}
   else if(idx===1){mor(p,-5);out=p.nm+' accepts it but is disappointed.';}
   else{mor(p,4);p.pp=Math.min(1,p.pp+0.1);out=p.nm+' appreciates the words.';}
   break;
  case 'formdrop':
   if(idx===0){G.benchNext=G.benchNext||{};G.benchNext[p.id]=1;mor(p,-5);if(R()<0.55){p.form+=3;}out=p.nm+' will be benched.';c.tc=Math.min(100,c.tc+1);}
   else if(idx===1){mor(p,6);p.form+=R()<0.55?3:-1;out='You backed '+p.nm+'.';}
   else{mor(p,3);p.form+=1.5;out='A quiet word helps.';}
   break;
  case 'injury':
   var cands=d.c||[];
   if(idx<cands.length){G.forceStart=G.forceStart||{};G.forceStart[cands[idx]]=1;out=P(cands[idx]).nm+' will cover.';}
   else if(idx===cands.length){
    if(R()<0.3){p.inj=Math.round(p.inj*1.5)+1;out='Setback! '+p.nm+' is out longer.';addNews('club','Setback for '+p.nm+' after rushing back');}
    else{p.inj=Math.max(0,Math.round(p.inj*0.6));out=p.nm+' will return sooner.';}
   }else out='Staff will pick the best cover.';
   break;
  case 'press':
   if(idx===0){squad(c).forEach(function(q){mor(q,3);});if(G.board)G.board.conf-=1;}
   else if(idx===1){if(G.board)G.board.conf+=2;c.tc=Math.min(100,c.tc+2);}
   else{if(R()<0.5){squad(c).forEach(function(q){mor(q,-3);});}else{c.tc=Math.min(100,c.tc+4);squad(c).forEach(function(q){q.form+=1;});}}
   out='Words said.';break;
  case 'slump':
   if(idx===0){m.openRetreat=1;out='Pick a destination in the Club screen.';G.openRetreat=1;}
   else if(idx===1){c.tc=Math.min(100,c.tc+5);squad(c).forEach(function(q){q.fit=Math.max(30,q.fit-5);});out='Training gets tougher.';}
   break;
  case 'clash':
   var a=P(d.a),b=P(d.b);
   if(idx===0){mor(a,-4);mor(b,-4);c.tc=Math.min(100,c.tc+3);}else if(idx===1){mor(a,3);mor(b,-7);}else{if(R()<0.4){c.tc=Math.max(0,c.tc-5);}}
   out='Handled.';break;
  case 'night':
   if(idx===0){G.benchNext=G.benchNext||{};G.benchNext[p.id]=1;mor(p,-6);G.board.conf+=1;}else if(idx===1){mor(p,1);}else{mor(p,6);c.tc=Math.max(0,c.tc-2);}
   out='Dealt with.';break;
  case 'unhappy':
   if(idx===0){G.forceStart=G.forceStart||{};G.forceStart[p.id]=1;mor(p,12);}else if(idx===1){mor(p,-6);}else{p.listed=1;mor(p,-2);}
   out='Done.';break;
  case 'rumour':
   if(idx===0){mor(p,6);p.loy=Math.min(95,p.loy+4);}else if(idx===1){p.wage*=1.2;p.con=Math.max(p.con,4);mor(p,10);}else{mor(p,-5);}
   out='Noted.';break;
  case 'wonder':
   if(idx===0)promoteYouth(p.id);else if(idx===1){promoteYouth(p.id);var ds=loanDestinations(p);if(ds.length)loanOut(p.id,ds[0].c.id,true);}else{mor(p,-2);}
   out='Done.';break;
  case 'boardoffer':
   if(idx===0){var fee=p.val*1.4;var club=pick(Object.keys(G.clubs).map(function(i){return G.clubs[i];}).filter(function(x){return x.rep>=c.rep-5&&x.id!==c.id;}));moveTo(p,club,0,p.wage,4,true);c.tb+=fee;addNews('transfer',p.nm+' sold to '+club.nm+' for '+fmtM(fee));}
   else G.board.conf-=3;
   out='Decision made.';break;
  case 'fit':
   if(idx===0){squad(c).forEach(function(q){q.fit=Math.min(100,q.fit+20);mor(q,3);});}else{squad(c).forEach(function(q){q.ip=Math.min(2,q.ip*1.0);});}
   out='Done.';break;
  case 'captain':
   if(idx===0){c.tc=Math.min(100,c.tc+4);}else{mor(p,-3);}
   out='Done.';break;
  case 'media':
   if(idx===0){squad(c).forEach(function(q){mor(q,2);});G.board.conf-=0.5;}else if(idx===2){G.board.conf-=0.5;}
   out='Done.';break;
  case 'charity':
   if(idx===0){c.tc=Math.min(100,c.tc+4);G.board.conf+=1.5;squad(c).forEach(function(q){q.fit=Math.max(30,q.fit-3);});}else if(idx===1){c.tc=Math.min(100,c.tc+1.5);}
   out='Done.';break;
 }
 m.out=out;
 return out;
}
function bidAction(mid,act){
 var m=G.inbox.filter(function(x){return x.id===mid;})[0];if(!m||m.done)return {ok:false};
 var p=P(m.data.pid),b=C(m.data.buyer);
 if(act==='accept'){
  if(p.club!==G.user){m.done=true;return {ok:false,msg:'Player no longer at club.'};}
  if(b.tb<m.data.fee){m.done=true;return {ok:false,msg:'The buyer cannot afford it anymore.'};}
  m.done=true;m.choice='accepted';moveTo(p,b,m.data.fee,calcWage(p,b.lg),ri(3,5),true);U().tb+=0;
  return {ok:true,msg:p.nm+' sold to '+b.nm+' for '+fmtM(m.data.fee)+'.'};
 }
 if(act==='counter'){
  var nf=m.data.fee*1.2;
  if(R()<0.5&&b.tb>=nf){m.data.fee=nf;m.title='Improved offer for '+p.nm;m.body=b.nm+' raised their bid to '+fmtM(nf)+'.';return {ok:true,msg:'They improved their bid to '+fmtM(nf)+'.'};}
  m.done=true;m.choice='countered';return {ok:true,msg:b.nm+' walked away.'};
 }
 m.done=true;m.choice='rejected';return {ok:true,msg:'Offer rejected.'};
}

/* ---------- retreat ---------- */
function retreatOptions(){
 var pool=RETREATS.slice();shuffle(pool);
 var base={beach:0.55,luxury:1.8,party:0.9,adventure:0.8,culture:0.6,cold:0.7};
 return pool.slice(0,4).map(function(r){var cost=Math.round(base[r[1]]*(1+R()*0.8)*100)/100*(1+U().rep/160);return {n:r[0],k:r[1],cost:Math.round(cost*100)/100};});
}
function doRetreat(o){
 var c=U();
 if(G.cool>0)return {ok:false,msg:'The squad needs time between trips ('+G.cool+' weeks).'};
 if(c.tb<o.cost)return {ok:false,msg:'Not enough budget for this trip.'};
 c.tb-=o.cost;G.cool=8;
 var gain={beach:8,luxury:10,party:7,adventure:11,culture:8,cold:9}[o.k]+ri(0,4);
 var slump=clamp((60-c.tc)/60,0,1);
 var tot=gain*(1+slump*0.9);
 c.tc=clamp(c.tc+tot,0,100);
 var msg='The squad enjoyed '+o.n+'. Team spirit +'+Math.round(tot)+'.';
 squad(c).forEach(function(p){p.mor=clamp(p.mor+6+(o.k==='luxury'?3:0),0,100);p.chem=Math.min(100,p.chem+(o.k==='adventure'||o.k==='culture'?5:3));p.fit=Math.min(100,p.fit+(o.k==='beach'||o.k==='luxury'?8:o.k==='cold'?3:0));});
 c.form=[0,0,0];
 if(o.k==='party'&&R()<0.25){var q=pick(squad(c));q.mor-=8;msg+=' But '+q.nm+' caused an embarrassing incident.';G.board.conf-=1;addNews('club',q.nm+' in the headlines after a team trip to '+o.n);}
 if(o.k==='adventure'&&R()<0.08){var q2=pick(squad(c));q2.inj=ri(1,3);q2.injN='minor tweak on excursion';msg+=' '+q2.nm+' picked up a knock on an excursion.';}
 addNews('club',c.nm+' squad fly out to '+o.n+' for a team retreat');
 return {ok:true,msg:msg};
}

/* ---------- board ---------- */
function leagueTarget(c){
 var l=LG[c.lg],ids=G.leagues[c.lg].ids,n=ids.length;
 var byStr=ids.slice().sort(function(a,b){return clubStrength(C(b))-clubStrength(C(a));});
 var byRep=ids.slice().sort(function(a,b){return C(b).rep-C(a).rep;});
 var pr=byStr.indexOf(c.id)+1,rr=byRep.indexOf(c.id)+1;
 var T=Math.round(0.6*pr+0.4*rr);
 var last=c.hist.length?c.hist[c.hist.length-1].fin:null;
 if(last&&last<T&&G.board){T=Math.round(0.75*T+0.25*last);}
 T=Math.max(T,Math.max(1,pr-2));
 var len=G.set.board;
 if(len==='lenient')T=Math.min(n,T+Math.max(1,Math.ceil(n*0.12)));
 else if(len==='demanding')T=Math.max(1,T-Math.max(1,Math.ceil(n*0.08)));
 return clamp(T,1,n);
}
function describeLg(c,T){
 var l=LG[c.lg],n=G.leagues[c.lg].ids.length,pu=l.up?l.ud:0,rel=l.down?l.ud:0;
 if(T===1)return 'Win the league';
 if(l.up&&T<=l.ud)return 'Win promotion (top '+l.ud+')';
 if(T<=3)return 'Finish in the top 3';
 if(T<=4)return 'Finish in the top 4';
 if(T<=6)return 'Finish in the top 6';
 if(T<=Math.ceil(n/2))return 'Finish in the top half';
 if(T<=n-(rel||3))return 'Finish in a safe mid-table position';
 return 'Avoid relegation';
}
function setObjectives(){
 var c=U(),B=G.board=G.board||{conf:60,hist:[]};
 B.lg=leagueTarget(c);B.lgTxt=describeLg(c,B.lg);
 var k=LG[c.lg].cup,cp=G.cups[k];B.cup=null;
 if(cp){
  var ids=cp.alive.slice().sort(function(a,b){return C(b).rep-C(a).rep;}),rk=ids.indexOf(c.id)+1;
  var idx=Math.max(0,cp.nr-2-Math.floor(Math.log2(Math.max(1,rk)))-1);
  if(G.set.board==='lenient')idx=Math.max(0,idx-1);
  if(rk===1)idx=Math.min(idx,cp.nr-2);
  B.cup={idx:Math.min(idx,cp.nr-2),nr:cp.nr};
  B.cupTxt=idx<=0?'Progress in the '+cp.nm:'Reach the '+CUPRN[8-cp.nr+idx]+' of the '+cp.nm;
 }
 B.eu=null;
 var comp=c.cl?G.eu.ucl:c.eu?G.eu.uel:null;
 if(comp){
  var al=comp.all.slice().sort(function(a,b){return C(b).rep-C(a).rep;}),rk2=al.indexOf(c.id)+1,idx2=rk2<=4?2:rk2<=14?1:0;
  if(G.set.board==='lenient')idx2=Math.max(0,idx2-1);
  idx2=Math.min(idx2,comp.all.length>16?2:1);
  B.eu={idx:idx2,k:c.cl?'ucl':'uel'};
  B.euTxt=(idx2===0?'Make an impression in the ':'Reach the '+euRn(comp,idx2)+' of the ')+comp.nm;
 }
 B.fin=null;
 B.must=null;
 return B;
}
function boardWeekly(){
 var B=G.board,c=U();if(!B||G.over)return;
 if(G.week>=8&&G.week%3===0){
  var cur=rankOf(c.id),n=G.leagues[c.lg].ids.length;
  var d=B.lg-cur,len=G.set.board==='lenient'?0.7:G.set.board==='demanding'?1.25:1;
  var delta=d>=0?Math.min(1.6,d*0.35+0.3):Math.max(-3.2,d*0.4)*len;
  B.conf=clamp(B.conf+delta,0,100);
 }
 B.conf=clamp(B.conf,0,100);
 if(G.week===20&&B.conf<42&&G.set.sack!=='off')addMsg('board','Board warns you about results','Chairman: "Confidence in you is wavering. We expect an improvement in the second half of the season."');
 var sack=G.set.sack;
 if(sack!=='off'&&G.week>=(sack==='harsh'?10:20)){
  var thr=sack==='harsh'?22:8;
  if(B.conf<thr&&G.week%2===0)return sackManager('Results have been unacceptable and the board have lost faith.');
 }
}
function sackManager(why){
 if(G.over)return;G.over={y:G.year,w:G.week,why:why,club:U().nm};
 addNews('board',U().nm+' sack manager!');
}
function jobOffers(){
 var c=U(),out=[];
 var all=Object.keys(G.clubs).map(function(i){return G.clubs[i];}).filter(function(x){return x.id!==c.id&&x.rep<=c.rep+4&&x.rep>=Math.max(18,c.rep-28);});
 shuffle(all);return all.slice(0,6);
}
function takeJob(id){
 G.user=id;G.over=null;G.board=null;G.cool=0;G.train={sel:TR_DEF.slice(),int:'normal',indiv:[]};setTrain();
 G.lineup={fm:C(id).fm,xi:autoXI(C(id),C(id).fm),bench:[],ment:'bal',auto:true};
 var s=U().st.scouts;if(!s.length){var sc=newScout(clamp(Math.round(U().rep/32),1,4));sc.reg=REGOF[LG[U().lg].c]||'British Isles';U().st.scouts.push(sc);}
 setObjectives();G.board.conf=60;
 G.inbox=[];addMsg('board','Welcome to '+U().nm,'The board have appointed you manager. Objective: '+G.board.lgTxt+'.');
 addNews('board',U().nm+' appoint a new manager');
}
function evalSeason(){
 var c=U(),B=G.board,n=G.leagues[c.lg].ids.length;
 var rk=sortTable(c.lg),fin=rk.indexOf(c.id)+1,len=G.set.board==='lenient'?0.7:G.set.board==='demanding'?1.2:1;
 var d=B.lg-fin,delta=d>=0?Math.min(14,4+d*2.2):Math.max(-26,d*4.5)*len;
 var notes=[];
 if(fin===1&&B.lg>1)delta+=3;
 notes.push('League: finished '+fin+(fin===1?'st':fin===2?'nd':fin===3?'rd':'th')+' (target: '+B.lgTxt+').');
 var cp=G.cups[LG[c.lg].k],k=LG[c.lg].cup,cup=G.cups[k];
 var sl=G.sl||{};
 if(B.cup&&cup){var ci=sl.cup==null?0:sl.cup;if(cup.champ===c.id)ci=cup.nr;var dc=ci-B.cup.idx;delta+=dc>=0?Math.min(5,1.5+dc):Math.max(-4,dc*1.5);notes.push('Cup: '+(cup.champ===c.id?'won the '+cup.nm+'!':'knocked out in '+CUPRN[8-cup.nr+Math.min(ci,cup.nr-1)]+' (target: '+B.cupTxt+').'));}
 if(B.eu){var E=G.eu[B.eu.k],ei=sl.eu==null?0:sl.eu;if(E.champ===c.id)ei=5;var de=ei-B.eu.idx;delta+=de>=0?Math.min(6,2+de):Math.max(-5,de*2);notes.push(E.nm+': '+(E.champ===c.id?'WON!':'reached '+euRn(E,Math.min(ei,E.all.length>16?4:3))+' (target: '+B.euTxt+').'));}
 B.conf=clamp(B.conf+delta,0,100);
 c.hist.push({y:G.year,fin:fin,lg:c.lg,conf:Math.round(B.conf)});
 return {fin:fin,notes:notes,delta:delta,n:n};
}
function trophyCount(){var c=U();return c.hist.filter(function(h){return h.fin===1;}).length;}

/* ---------- season rollover ---------- */
function endSeason(){
 var c=U(),B=G.board;
 G.lastRank={};
 Object.keys(G.leagues).forEach(function(lid){G.lastRank[lid]=sortTable(lid);});
 /* champions news */
 Object.keys(G.leagues).forEach(function(lid){var l=LG[lid];if(l.t===1&&(l.r>=62||lid===c.lg)){addNews('season',C(G.lastRank[lid][0]).nm+' are '+l.n+' champions!');}});
 var ev=quiet(evalSeason);
 /* top players news */
 var all=Object.keys(G.players).map(function(i){return G.players[i];}).filter(function(p){return p.club;});
 var best=all.slice().sort(function(a,b){return (b.s.g*1.0+b.s.as*0.5+b.ovr*0.15)-(a.s.g*1.0+a.s.as*0.5+a.ovr*0.15);})[0];
 var gb=all.filter(function(p){return p.age<=21;}).sort(function(a,b){return (b.s.g+b.s.as*0.5+b.ovr*0.2)-(a.s.g+a.s.as*0.5+a.ovr*0.2);})[0];
 if(best)addNews('season','Player of the Year: '+best.nm+' ('+C(best.club).nm+')',best.id);
 if(gb)addNews('season','Golden Boy: '+gb.nm+' ('+C(gb.club).nm+')',gb.id);
 var summary={y:G.year,ev:ev,champ:C(G.lastRank[c.lg][0]).nm,tm:c.nm,pos:ev.fin};
 /* promotions / relegations */
 var moves=[];
 Object.keys(G.leagues).forEach(function(lid){
  var l=LG[lid];if(!l.down)return;var d=LG[l.down];
  var rel=G.lastRank[lid].slice(-l.ud),pro=G.lastRank[l.down].slice(0,l.ud);
  rel.forEach(function(id){C(id).lg=l.down;});pro.forEach(function(id){C(id).lg=lid;});
  G.leagues[lid].ids=G.leagues[lid].ids.filter(function(id){return rel.indexOf(id)<0;}).concat(pro);
  G.leagues[l.down].ids=G.leagues[l.down].ids.filter(function(id){return pro.indexOf(id)<0;}).concat(rel);
  if(lid===c.lg||l.down===c.lg||l.r>=80){rel.forEach(function(id){addNews('season',C(id).nm+' relegated from the '+l.n);});pro.forEach(function(id){addNews('season',C(id).nm+' promoted to the '+l.n);});}
 });
 if(rankInLeagueMoved(c)){}
 /* potential review: uses this season's minutes and ratings, so it runs before stats reset */
 summary.pot=seasonPotentialReview();
 /* retire */
 retirements();
 /* ageing + contracts + stats */
 Object.keys(G.players).forEach(function(id){seeded('age|'+id,function(){
  var p=G.players[id];
  p.age++;p.s={a:0,g:0,as:0,r:0,m:0};p.mn=0;p.yc=0;p.rh=[];p.form=0;p.fit=100;p.lastDec=-9;
  var cl=p.club?G.clubs[p.club]:null;
  if(p.age>=31&&p.age<=36){p.ovr=Math.max(25,p.ovr-0.4);}
  if(p.club)p.con--;
  if(p.loan){p.loan=null;}
  if(p.inj>4)p.inj=Math.max(0,p.inj-12);else p.inj=0;
  if(p.club&&p.con<=0){
   if(p.club===G.user){
    p.con=0;
   }else if(MP.on&&MP.isFriendClub(p.club)){
    p.con=1;   /* a friend's player: their own world decides, and any release reaches us as a shared transfer */
   }else{
    if(R()<(p.ovr>=cl.rep*0.5+10?0.82:0.65)&&p.age<35){p.con=ri(2,4);p.wage=calcWage(p,cl.lg)*(1+(p.amb-50)/500);if(p.regen)p.wage=Math.min(p.wage,LEGEND_WAGE_CAP);}
    else{releaseP(p);}
   }
  }
  p.val=calcVal(p);
  if(p.un)p.unW=-99;
 });});
 /* user expiries */
 var leaving=squad(c).filter(function(p){return p.con<=0;});
 leaving.forEach(function(p){addNews('club',p.nm+' leaves on a free as his contract expires');releaseP(p);});
 /* youth intake */
 Object.keys(G.clubs).forEach(function(id){
  var cl=G.clubs[id],l=LG[cl.lg];
  if(id===G.user){localIds(function(){
   academyIntake(cl);
   /* release 21+ academy that are poor */
   cl.yth.slice().forEach(function(pid){var p=P(pid);if(p.age>=21){cl.yth.splice(cl.yth.indexOf(pid),1);p.club=null;G.fa.push(pid);}});
  });}else if(MP.on&&MP.isFriendClub(id)){
   /* a friend's academy intake happens in their own world */
  }else seeded('yi|'+id,function(){aiYouthIntake(cl,l,id);});   /* youth.js: famous academies produce more and better */
 });
 /* staff + legends (R-flag players become coaches) */
 /* budgets */
 Object.keys(G.clubs).forEach(function(id){
  var cl=G.clubs[id];var sv=sumVal(cl);cl.sv=sv;
  cl.tb=Math.max(cl.tb,0)+sv*0.07+cl.rep*0.015;
  if(id===G.user){
   var pr=ev.fin<=3?1.4:ev.fin<=ev.n/2?1.0:0.75;var bc=G.board.conf/100;
   cl.tb+=sv*0.04*pr*(0.7+bc);
   cl.wb=Math.max(cl.wb*0.98,sumWage(cl)*1.07)*(1+(ev.fin<=3?0.06:ev.fin>ev.n-4?-0.02:0.02));
  }else cl.wb=Math.max(cl.wb,sumWage(cl)*1.05);
 });
 G.year++;G.week=0;G.sl={};G.forceStart={};G.benchNext={};G.cool=0;
 /* AI formation drift */
 setupSeason();setObjectives();
 G.scoutPool=null;localIds(genScoutPool);
 keepLineup();
 /* sack check */
 var sack=G.set.sack,thr=sack==='harsh'?35:sack==='normal'?14:-1;
 if(sack!=='off'&&G.board.conf<thr){sackManager('The board decided to part ways after a disappointing season ('+summary.pos+'th in the '+LG[ev.n?U().lg:U().lg].n+').');}
 G.seasonSummary=summary;
 addMsg('board','Season review '+seasonLabel(G.year-1),ev.notes.join(' ')+' Board confidence now '+Math.round(G.board.conf)+'%. New objective: '+G.board.lgTxt+(G.board.cupTxt?'; '+G.board.cupTxt:'')+(G.board.euTxt?'; '+G.board.euTxt:'')+'.');
 addNews('season','The '+seasonLabel(G.year)+' season begins. Summer window is open.');
 return null;
}
function rankInLeagueMoved(c){return false;}
function retirements(){
 Object.keys(G.players).forEach(function(id){seeded('ret|'+id,function(){
  var p=G.players[id];if(!p.club&&!p.un&&p.age<33)return;
  if(MP.on&&p.club&&MP.isFriendClub(p.club))return;
  var chance=0;
  var fl=p.fl||'';
  var age=p.age+1;
  if(fl.indexOf('R')>=0&&p.club){chance=1;}
  else{
   if(age>=34)chance=(age-33)*0.12+(p.ovr<65?0.15:0);
   if(p.pos==='GK')chance*=0.5;
   if(age>=40)chance=0.85;
   if(fl.indexOf('L')>=0&&age>=37)chance=Math.max(chance,0.45);
   if(p.club&&LG[C(p.club).lg].id==='SAU1')chance*=0.6;
  }
  if(!p.club&&age>=33)chance=Math.max(chance,0.35);
  if(R()<chance){
   var cl=p.club?C(p.club):null;
   if(cl){
    removeFrom(cl,p);
    if(p.ovr>=72||(fl.indexOf('R')>=0)||fl.indexOf('L')>=0){
     addNews('season',p.nm+' retires at '+age+(fl.indexOf('R')>=0||fl.indexOf('L')>=0?' and joins '+cl.nm+' coaching staff':''),p.id);
     if(fl.indexOf('R')>=0||fl.indexOf('L')>=0){cl.st.legends.push({nm:p.nm,y:G.year});}
    }
   }
   var fi=G.fa.indexOf(id);if(fi>=0)G.fa.splice(fi,1);
   delete G.players[id];
  }
 });});
}

/* ---------- new game ---------- */
function applyCustom(cu){
 var id=cu.lg+':'+cu.slot,c=G.clubs[id];if(!c)return null;
 c.sq.forEach(function(pid){delete G.players[pid];});c.sq=[];
 c.nm=cu.name;c.raw='~custom~'+id;c.custom=1;c.cr='hsl('+(cu.hue||210)+',62%,42%)';
 genSquad(c,LG[cu.lg]);initFinance(c);
 var f=cu.fund==='rich'?2.6:cu.fund==='low'?0.55:1;c.tb=Math.max(0.3,c.tb*f);c.wb=Math.max(c.wb,sumWage(c)*1.2);
 return c;
}
function newGame(set,clubId,customs,mp){
 initDefs();
 G={set:set,year:2026,week:0,tenV:1,code:mp?mp.code:MP.makeCode(),user:clubId,players:{},clubs:{},leagues:{},pid:0,nid:0,mid:0,news:[],inbox:[],know:{},shortlist:[],fa:[],reports:[],cool:0,sl:{},forceStart:{},benchNext:{},eventsOn:true,over:null,board:null};
 _pidCache=null;
 if(mp){G.mp={code:mp.code,seed:mp.seed,sync:mp.sync,me:mp.me,friends:mp.friends||[],ghost:[],real:{},applied:{}};MP.on=true;R=mulberry32(hash(String(mp.seed)));}else{MP.on=false;}
 buildWorld();
 (customs||[]).forEach(applyCustom);
 (typeof FA_STARS!=='undefined'?FA_STARS:[]).forEach(function(r){var o=parseStarRow(r);o.club=null;o.lg='ENG2';G.fa.push(mkP(o).id);});
 if(typeof seedFreeAgents==='function')seedFreeAgents();   /* data5.js */
 setupSeason();
 if(mp){R=Math.random;G.mp.base=G.pid;}
 var c=U();
 G.train={sel:TR_DEF.slice(),int:'normal',indiv:[]};setTrain();
 G.lineup={fm:c.fm,xi:autoXI(c,c.fm),bench:[],ment:'bal',auto:true};
 var reg=REGOF[LG[c.lg].c]||'British Isles';
 var n=c.rep>=70?3:c.rep>=45?2:1;if(typeof CLUB_INFRA!=='undefined'&&CLUB_INFRA[c.raw]&&CLUB_INFRA[c.raw].sc)n=Math.max(n,CLUB_INFRA[c.raw].sc.length);
 c.st.scouts=[];for(var i=0;i<n;i++){var ab=clamp(Math.round(c.rep/24+gauss()*0.5),1,5),inf=(typeof CLUB_INFRA!=='undefined')&&CLUB_INFRA[c.raw];if(inf&&inf.sc&&inf.sc[i])ab=Math.max(ab,inf.sc[i]);var sc=newScout(ab);sc.reg=i===0?reg:pick(Object.keys(REGIONS));c.st.scouts.push(sc);}
 localIds(genScoutPool);
 c.wb=Math.max(c.wb,sumWage(c)*1.2);
 setObjectives();G.board.conf=65;
 addMsg('board','Welcome to '+c.nm,'Chairman: "We are delighted to appoint you. Objective for the season: '+G.board.lgTxt+(G.board.cupTxt?'. '+G.board.cupTxt:'')+(G.board.euTxt?'. '+G.board.euTxt:'')+'."');
 addMsg('info','How to get started','Check your squad, scout reports and the transfer market while the summer window is open. Then press Continue to play your first fixture.');
 addNews('season','The '+seasonLabel(G.year)+' season is about to begin');
 /* a few headline rumours */
 for(var j=0;j<4;j++){var big=Object.keys(G.players).map(function(k){return G.players[k];}).filter(function(p){return p.ovr>=84&&p.club;});if(big.length){var pp=pick(big);addNews('rumour',C(pp.club).nm+'’s '+pp.nm+' is a summer transfer target for several clubs',pp.id);}}
 return G;
}
function newsMatch(res,l){
 var d=Math.abs(res.gh-res.ga),t=res.gh+res.ga;
 var imp=l.t===1&&l.r>=70;
 if(!(imp&&(d>=4||t>=6||R()<0.03)))return;
 addNews('result',C(res.h).nm+' '+res.gh+'-'+res.ga+' '+C(res.a).nm+(d>=4?' in a rout':''));
}
function newsCup(cp,rn,res,w){
 var l=C(w===res.h?res.a:res.h);
 addNews('cup',cp.nm+' '+rn+': '+C(res.h).nm+' '+res.gh+'-'+res.ga+' '+C(res.a).nm+(res.pens?' (pens)':''));
}
