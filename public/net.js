'use strict';
/* ================= NET: online friend rooms (artifact `db` capability) =================
   Every player runs the same seeded world locally. Rooms only exchange: who is in the room, which week each
   player has reached ("ready"), each player's real match results, and - when two human clubs meet - both
   squads/line-ups so the head-to-head is played once and shared by everybody. */
Object.assign(MP,{ready:false,db:null,uid:null,name:'',code:null,room:null,members:{},results:{},xdocs:{},err:null,pend:{},subs:[],wait:null,lobby:false,busy:false,syncSeen:0});

MP.SYNC=[['week','Every week','Everyone presses Continue and waits for the others, then each week is played together.'],
         ['month','Every 4 weeks','Free-run for up to 4 weeks, then wait for everyone to catch up. Head-to-heads, cup and European ties always sync.'],
         ['meet','Only when it matters','Nobody waits unless your clubs meet, or any of you plays a cup / European tie (those are played once, with real squads, so everyone\'s knockouts stay identical).']];

MP.init=function(){
 if(MP.ready)return Promise.resolve(true);
 if(typeof claude==='undefined'||!claude||typeof claude.use!=='function'){MP.err='Online play is not available in this view.';return Promise.resolve(false);}
 return claude.use('db').then(function(db){
  if(!db){MP.err='Online rooms are unavailable in this view. Sign in to Claude and open the shared link (friends need Contributor access).';return false;}
  MP.db=db;
  return claude.use('user').then(function(us){return us?us.id():null;}).catch(function(){return null;}).then(function(id){
   if(!id){try{id=localStorage.getItem('cm27uid');}catch(e){}if(!id){id='g'+Math.random().toString(36).slice(2,10);try{localStorage.setItem('cm27uid',id);}catch(e){}}}
   MP.uid=String(id).replace(/[^A-Za-z0-9_\-.~@+:]/g,'_').slice(0,60);MP.ready=true;MP.err=null;return true;
  });
 }).catch(function(e){MP.err='Online unavailable: '+(e&&e.message||e);return false;});
};
MP.ref=function(p){return MP.db.doc('rooms/'+MP.code+(p?'/'+p:''));};
MP.col=function(p){return MP.db.collection('rooms/'+MP.code+'/'+p);};
/* All writes go through one queue, in the order they were made. Before this, two writes could race
   (e.g. "I have played week 21" and "I am ready for week 22") and the older one could land last, so a
   friend never saw you as ready and both games waited for each other forever. Queued writes also mean a
   friend who sees your "ready" flag has already got every result/transfer you wrote before it. */
MP.wq=Promise.resolve();
MP.enqueue=function(fn,what){
 var tries=0;
 var run=function(){return fn().catch(function(e){if(++tries>=4)throw e;return new Promise(function(r){setTimeout(r,400*tries+Math.random()*400);}).then(run);});};
 var job=MP.wq.then(run).then(function(v){MP.err=null;return v;},function(e){MP.err=what+' failed: '+(e&&e.message||e);if(typeof UI!=='undefined')toast(MP.err);});
 MP.wq=job;return job;
};
MP.put=function(ref,data){data=JSON.parse(JSON.stringify(data));return MP.enqueue(function(){return ref.set(data);},'Write');};
MP.upd=function(ref,data){data=JSON.parse(JSON.stringify(data));return MP.enqueue(function(){return ref.update(data);},'Update');};
MP.makeCode=function(){var a='ABCDEFGHJKLMNPQRSTUVWXYZ',s='';for(var i=0;i<5;i++)s+=a[Math.floor(Math.random()*a.length)];return s;};

/* ---- lobby ---- */
MP.create=function(name,sync,set){
 return MP.init().then(function(ok){if(!ok)return false;
  MP.name=name||'Manager';MP.code=MP.makeCode();
  return MP.put(MP.ref(),{host:MP.uid,seed:Math.floor(Math.random()*1e9),sync:sync||'week',set:set,started:false,created:Date.now()}).then(function(){MP.subscribe();return MP.putMe({name:MP.name,club:null,custom:null});}).then(function(){return true;});
 });
};
MP.join=function(code,name){
 code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 return MP.init().then(function(ok){if(!ok)return false;
  MP.name=name||'Manager';MP.code=code;
  return MP.ref().get().then(function(s){
   if(!s.exists){MP.err='Room '+code+' not found.';MP.code=null;return false;}
   var d=s.data();
   if(d.started){var mine=(d.plist||[]).some(function(p){return p.uid===MP.uid;});if(!mine){MP.err='That room has already started.';MP.code=null;return false;}}
   MP.subscribe();return MP.putMe({name:MP.name,club:null,custom:null}).then(function(){return true;});
  });
 });
};
MP.putMe=function(patch){
 var cur=MP.members[MP.uid]||{};var d=Object.assign({},cur,patch,{uid:MP.uid,v:2,upd:Math.max(Date.now(),(cur.upd||0)+1)});
 if(d.ready==null)d.ready=0;if(d.t==null)d.t=0;
 MP.members[MP.uid]=d;return MP.put(MP.ref('m/'+MP.uid),d);
};
MP.subscribe=function(){
 MP.unsub();
 var er=function(e){MP.err='Room connection: '+(e&&e.message||e);if(typeof UI!=='undefined')MP.refresh();};
 MP.subs.push(MP.ref().onSnapshot(function(s){MP.room=s.exists?s.data():null;MP.onRoom();},er));
 MP.subs.push(MP.col('m').onSnapshot(function(q){var m={};q.docs.forEach(function(d){m[d.id]=d.data();});
  /* a poll can return an older copy of my own record than the one I just wrote: keep the newer one */
  var mine=MP.members[MP.uid];if(mine&&(!m[MP.uid]||(m[MP.uid].upd||0)<(mine.upd||0)))m[MP.uid]=mine;
  MP.members=m;MP.onMembers();},er));
 MP.subs.push(MP.col('r').onSnapshot(function(q){var r={};q.docs.forEach(function(d){r[d.id]=d.data();});MP.results=r;if(G&&G.mp){MP.reconcile();MP.checkSoon();}},er));
 MP.subs.push(MP.col('x').onSnapshot(function(q){var r={};q.docs.forEach(function(d){r[d.id]=d.data();});MP.xdocs=r;MP.checkSoon();},er));
};
MP.unsub=function(){MP.subs.forEach(function(f){try{f();}catch(e){}});MP.subs=[];};
MP.leave=function(){clearInterval(MP.hb);MP.unsub();MP.on=false;MP.lobby=false;MP.listening=false;MP.jst=null;MP.code=null;MP.room=null;MP.members={};MP.wait=null;if(G)G.mp=null;};
MP.refresh=function(){if(typeof UI==='undefined')return;if(!G){if(MP.lobby)startScreen();}else if(UI.screen==='online'&&!((document.getElementById('mod')||{}).innerHTML))render();};
MP.onRoom=function(){
 if(MP.room&&MP.room.career&&MP.onCareerRoom){MP.onCareerRoom();return;}   /* join-code rooms: see joincode.js */
 if(MP.room&&MP.room.started&&!G&&MP.lobby&&!MP.busy){MP.startFromRoom();return;}
 MP.refresh();
};
/* one poll fires the room, members, results and x subscriptions one after another: check the barrier only once all
   of them have updated, or a friend's new "played week t" can be seen before the result doc that came with it */
MP.checkSoon=function(){clearTimeout(MP.ckT);MP.ckT=setTimeout(MP.check,0);};
MP.onMembers=function(){MP.checkSoon();if(MP.onRequests)MP.onRequests();MP.refresh();};
MP.isHost=function(){return !!(MP.room&&MP.room.host===MP.uid);};
MP.pickClub=function(club,custom){return MP.putMe({club:club,custom:custom||null});};
MP.setSync=function(v){if(!MP.isHost())return;MP.upd(MP.ref(),{sync:v});if(G&&G.mp)G.mp.sync=v;};
MP.taken=function(club){return Object.keys(MP.members).some(function(u){return u!==MP.uid&&MP.members[u].club===club;});};
MP.startRoom=function(){
 var ms=Object.keys(MP.members).map(function(u){return MP.members[u];}).filter(function(m){return m.club;}).sort(function(a,b){return a.uid<b.uid?-1:1;});
 if(ms.length<2){toast('Need at least two managers with a club each');return;}
 var seen={},bad=false;ms.forEach(function(m){if(seen[m.club])bad=true;seen[m.club]=1;});if(bad){toast('Two managers picked the same club');return;}
 MP.upd(MP.ref(),{started:true,plist:ms.map(function(m){return {uid:m.uid,name:m.name,club:m.club,custom:m.custom||null};})});
};
MP.startFromRoom=function(){
 var r=MP.room;if(!r||!r.plist)return;var me=null;r.plist.forEach(function(p){if(p.uid===MP.uid)me=p;});
 if(!me){MP.err='You are not in this room.';return;}
 MP.busy=true;
 setTimeout(function(){
  var customs=r.plist.filter(function(p){return p.custom;}).map(function(p){return Object.assign({},p.custom,{lg:p.club.split(':')[0],slot:+p.club.split(':')[1]});});
  newGame(Object.assign({},r.set),me.club,customs,{code:MP.code,seed:r.seed,sync:r.sync,me:MP.uid,friends:r.plist.filter(function(p){return p.uid!==MP.uid;}).map(function(p){return {uid:p.uid,name:p.name,club:p.club};})});
  MP.lobby=false;MP.busy=false;UI.screen='online';render();
 },40);
};
/* re-join after loading a save */
MP.resume=function(){
 if(!G||!G.mp){MP.on=false;return Promise.resolve();}
 return MP.init().then(function(ok){if(!ok){MP.on=false;toast('Online room could not be reached: playing this save offline.');G.mp=null;return;}
  MP.code=G.mp.code;MP.on=true;MP.subscribe();
 });
};

/* ---- who is human ---- */
MP.isFriendClub=function(id){return !!(G&&G.mp&&G.mp.friends.some(function(f){return f.club===id;}));};
MP.friendIn=function(h,a){return (h!==G.user&&MP.isFriendClub(h))||(a!==G.user&&MP.isFriendClub(a))?(h!==G.user&&a!==G.user):false;};
MP.humanIn=function(h,a){return h===G.user||a===G.user||MP.isFriendClub(h)||MP.isFriendClub(a);};
MP.friendOf=function(clubId){var r=null;G.mp.friends.forEach(function(f){if(f.club===clubId)r=f;});return r;};
MP.isHumanId=function(id){return !!(G&&G.mp&&(id===G.user||MP.isFriendClub(id)));};

/* ---- barrier: when must we wait for the others? ---- */
/* every fixture (league head-to-head, cup tie, European tie) in which at least one human club plays */
MP.aiUid=function(id){return 'ai'+String(id).replace(/[^A-Za-z0-9]/g,function(c){return '_'+c.charCodeAt(0)+'_';});};
MP.ties=function(t){
 var cur=tAbs(),w=t-cur+G.week,out=[],n={};
 if(w>46)return out;
 var add=function(h,a,comp,ko){
  var hh=MP.isHumanId(h),ah=MP.isHumanId(a);if(!hh&&!ah)return;
  var me=(h===G.user||a===G.user),pk=h+'_'+a;
  if(!ko&&!(me&&hh&&ah))return;           /* league: only my own meetings with friends are shared */
  var k=ko?0:(n[pk]||0);if(!ko)n[pk]=k+1;
  var human=hh&&ah;
  var x={key:t+'_'+h+'_'+a+'_'+k,h:h,a:a,comp:comp,ko:!!ko,hh:human,me:me};
  if(human){var other=h===G.user?a:(a===G.user?h:null);x.fid=other?MP.friendOf(other).uid:null;}
  else{x.hum=hh?h:a;x.ai=hh?a:h;}
  out.push(x);
 };
 /* league (only user vs friend) */
 var lid=U().lg;
 G.lw[lid].forEach(function(wk,r){if(wk===w)G.fix[lid][r].forEach(function(m){add(m[0],m[1],LG[lid].n,false);});});
 Object.keys(G.cups).forEach(function(k){var cp=G.cups[k];if(cp.done||cp.wk[cp.rnd]!==w||!cp.dr)return;
  cp.dr.pairs.forEach(function(pr){add(pr[0],pr[1],cp.nm+' · '+CUPRN[8-cp.nr+cp.rnd],true);});});
 ['ucl','uel'].forEach(function(e){var E=G.eu[e];if(!E||E.champ||!E.sched[E.i]||E.sched[E.i].w!==w)return;var ev=E.sched[E.i];
  if(ev.k==='g'){E.gfix.forEach(function(gf){gf[ev.i].forEach(function(pr){add(pr[0],pr[1],E.nm+' · Group stage',true);});});}
  else{E.ties.forEach(function(t2){var l=ev.k==='f'?0:ev.l;add(l===2?t2.a:t2.h,l===2?t2.h:t2.a,E.nm+' · '+E.stages[ev.s],true);});}
 });
 return out;
};
/* ties between me and a friend (for the "coming up" list) */
MP.h2hAt=function(t){return MP.ties(t).filter(function(x){return x.me&&x.hh;});};
MP.needBarrier=function(t,ties){
 if(!G.mp.friends.length)return false;
 if(ties.length)return true;     /* any human match in a cup / Europe / head-to-head keeps every world identical */
 if(G.week>=46)return true;      /* season end: final tables decide promotion, relegation and Europe, so everyone must have every result first */
 var sy=G.mp.sync;
 if(sy==='week')return true;
 if(sy==='month')return t%4===0;
 return false;
};
MP.snap=function(c,isUser){
 c=c||U();if(isUser==null)isUser=(c.id===G.user);
 var lu=lineupFor(c,isUser),ids={};
 lu.xi.concat(lu.bench).forEach(function(i){if(i)ids[i]=1;});
 var pl=Object.keys(ids).map(function(id){var p=P(id);return {id:id,nm:p.nm,age:p.age,pos:p.pos,ovr:Math.round(p.ovr*10)/10,pot:p.pot,fit:p.fit,form:p.form||0,chem:p.chem,mor:p.mor,ip:p.ip,yc:p.yc||0,o:p.o,real:p.real};});
 var st=c.st||{};
 return {club:c.id,fm:lu.fm,ment:lu.ment||'bal',roles:lu.roles||[],tac:tacOf(lu),sp:lu.sp||{},cfm:famOf(c,lu.fm),ctac:tacFam(c,lu.tac),xi:lu.xi,bench:lu.bench,tc:c.tc,tr:c.tr||{att:0,mid:0,def:0},physio:st.physio||0,rep:c.rep,players:pl};
};
MP.ghost=function(snap,uid){
 var pre='U'+uid+'~',gid='GH'+uid;
 snap.players.forEach(function(p){G.players[pre+p.id]=Object.assign({},p,{id:pre+p.id,club:gid,inj:0,ban:0,loan:null,val:1,wage:1,fl:'',con:3,loy:50,amb:50,dev:1,pp:0.6,s:{a:0,g:0,as:0,r:0,m:0},rh:[],lastR:6});});
 var c={id:gid,nm:'Ghost',lg:'ENG1',rep:snap.rep,sq:snap.players.map(function(p){return pre+p.id;}),fm:snap.fm,tc:snap.tc,tr:snap.tr,st:{physio:snap.physio,coach:3,legends:[],scouts:[]},form:[],cmfFm:snap.cfm!=null?snap.cfm:75,cmfTac:snap.ctac!=null?snap.ctac:75};
 G.fx=G.fx||{};G.fx[gid]={xi:snap.xi.map(function(i){return i?pre+i:null;}),bench:snap.bench.map(function(i){return pre+i;}),fm:snap.fm,ment:snap.ment,roles:snap.roles||[],tac:snap.tac||null,sp:(function(o){var r={};Object.keys(o||{}).forEach(function(k){if(o[k])r[k]=pre+o[k];});return r;})(snap.sp)};
 return c;
};
MP.compute=function(hSnap,hUid,aSnap,aUid,key){
 var hc=MP.ghost(hSnap,hUid),ac=MP.ghost(aSnap,aUid),y0={};
 [hc,ac].forEach(function(c){c.sq.forEach(function(id){y0[id]=G.players[id].yc||0;});});
 var res=withSeed(G.mp.seed+'|h2h|'+key,function(){return playMatch(hc,ac,{ghost:1});});
 var d={};
 [[hc,hUid],[ac,aUid]].forEach(function(z){z[0].sq.forEach(function(id){var p=G.players[id];if(p&&(p.inj||p.ban||(p.yc||0)>y0[id]))d[id]={inj:p.inj||0,injN:p.injN||'',ban:p.ban||0,yc:(p.yc||0)-y0[id]};});});
 /* a drawn head-to-head: the shoot-out is taken here too, so both worlds see the same kicks (setpieces.js) */
 if(res.gh===res.ga&&typeof spShootout==='function'){var so=withSeed(G.mp.seed+'|so|'+key,function(){return spShootout(res,null);});if(so){res.so=so;res.pk=so.w;}}
 var S0=res.S;delete res.S;res.h=hSnap.club;res.a=aSnap.club;
 res.ev.forEach(function(e){e.c=e.c===hc.id?hSnap.club:aSnap.club;});
 /* what a live viewer needs to draw the match on the pitch (match day, matchday.js) */
 if(typeof mdSlim==='function')res.lv=mdSlim(Object.assign({},res,{S:S0}),true);
 res.d=d;
 if(res.gh===res.ga&&!res.pk){var pw=1/(1+Math.exp(-((hSnap.rep||50)-(aSnap.rep||50))/6));res.pk=withSeed(G.mp.seed+'|pk|'+key,function(){return R()<pw;})?'h':'a';}
 [hc,ac].forEach(function(c){c.sq.forEach(function(id){delete G.players[id];});delete G.fx[c.id];});
 return res;
};
MP.localize=function(res){
 var j=JSON.stringify(res).split('"U'+MP.uid+'~').join('"');
 j=j.replace(/"Uai[^~"]*~/g,'"');
 return JSON.parse(j);
};
MP.applyDeltas=function(res){
 var d=res.d||{};Object.keys(d).forEach(function(id){var p=G.players[id];if(!p||p.club!==G.user)return;var x=d[id];
  if(x.inj){p.inj=x.inj;p.injN=x.injN;p.injNew=1;}p.ban=(p.ban||0)+(x.ban||0);p.yc=(p.yc||0)+(x.yc||0);});
};
MP.h2h=function(hc,ac,o){
 if(!MP.on||!G.mp)return null;
 var h=hc.id,a=ac.id,tn=tAbs(),key,r;
 if(o&&o.ko){
  if(!MP.isHumanId(h)&&!MP.isHumanId(a))return null;
  key=tn+'_'+h+'_'+a+'_0';r=MP.pend[key];if(!r)return null;
 }else{
  if(!((h===G.user&&MP.isFriendClub(a))||(a===G.user&&MP.isFriendClub(h))))return null;
  var pk=tn+'_'+h+'_'+a,n=MP.keyN[pk]||0;MP.keyN[pk]=n+1;
  key=pk+'_'+n;r=MP.pend[key];if(!r)return null;
 }
 var res=MP.localize(r);MP.applyDeltas(res);delete MP.pend[key];return res;
};

/* ---- transfers: shared before the week they take effect, so every world moves the player at the same point ----
   Each manager's signings/sales made before week t go in x/tr_<t>_<uid> (written every week, even when empty,
   so a friend can tell "no transfers" from "not arrived yet"). Every world applies them just before it
   plays week t (in order of week, then manager), so the computer clubs' squads stay identical everywhere. */
MP.ST=['ovr','pot','age','fit','form','mor','chem','inj','injN','ban','yc','con','wage','val','dev','pp','inv','loy','amb'];
MP.sendTr=function(t){
 var tr=(G.mp.outTr||[]).slice();
 /* a player leaving my club takes his ratings, fitness and contract as they are in my world, so the computer club
    (or free-agent pool) gets exactly the same player in every friend's world */
 tr.forEach(function(x){if(x.from!==G.user)return;var p=G.players[x.p];if(!p)return;var st={};MP.ST.forEach(function(k){if(p[k]!==undefined)st[k]=p[k];});x.st=st;});
 G.mp.outTr=[];G.mp.myTr={t:t,tr:tr};
 return MP.put(MP.ref('x/tr_'+t+'_'+MP.uid),{t:t,uid:MP.uid,tr:tr});
};
MP.applyTrList=function(list){
 (list||[]).forEach(function(x){
  var p=G.players[x.p];if(!p||p.nm!==x.nm||x.to===G.user||x.from===G.user)return;
  if((p.club||null)!==(x.from||null))return;
  MP.applying=true;try{if(x.to&&G.clubs[x.to])moveTo(p,G.clubs[x.to],x.fee||0,calcWage(p,G.clubs[x.to].lg),3,false);else if(!x.to)releaseP(p);}finally{MP.applying=false;}
  if(x.st)Object.assign(p,x.st);
 });
};
MP.applyTr=function(t){
 if(!G||!G.mp)return;
 var docs=Object.keys(MP.xdocs).map(function(k){return MP.xdocs[k];}).filter(function(d){return d&&d.tr&&d.uid&&d.uid!==MP.uid&&d.t<=t&&d.t>(G.mp.joinT||0)&&!G.mp.applied['tr_'+d.t+'_'+d.uid];});
 docs.sort(function(a,b){return a.t-b.t||(a.uid<b.uid?-1:a.uid>b.uid?1:0);});
 var touched={};
 docs.forEach(function(d){G.mp.applied['tr_'+d.t+'_'+d.uid]=1;MP.applyTrList(d.tr);(d.tr||[]).forEach(function(x){touched[x.from]=1;touched[x.to]=1;});});
 if(G.mp.myTr&&G.mp.myTr.t===t)G.mp.myTr.tr.forEach(function(x){touched[x.from]=1;touched[x.to]=1;});
 /* My own moves happened straight away, a friend's only now, so the same week's moves land in a different order in each
    world. Put the lists they touch back into one fixed order (by player id) so every world reads them the same way. */
 var byId=function(a,b){return (+String(a).slice(1))-(+String(b).slice(1));};
 Object.keys(touched).forEach(function(id){var c=G.clubs[id];if(c&&id!==G.user&&!MP.isFriendClub(id))c.sq.sort(byId);});
 G.fa.sort(byId);
};

/* ---- gate: called before every simulated week ---- */
MP.gate=function(){
 if(!MP.on||!G.mp)return Promise.resolve(true);
 var t=tAbs()+1;if(MP.applyKicks)MP.applyKicks(t);
 var ties=MP.ties(t);
 if(!MP.needBarrier(t,ties)){
  MP.sendTr(t);MP.applyTr(t);
  return Promise.resolve(true);
 }
 if(MP.wait)return Promise.resolve(false);
 var jobs=[MP.sendTr(t),MP.putMe({ready:t,t:tAbs(),year:G.year,week:G.week})];
 var mine=ties.filter(function(x){return x.me;});
 if(mine.length){
  var snap=MP.snap(U(),true);
  mine.forEach(function(x){
   if(x.hh){jobs.push(MP.put(MP.ref('x/'+x.key+'_'+MP.uid),{key:x.key,uid:MP.uid,snap:JSON.stringify(snap)}));}
   else if(!MP.pend[x.key]){
    /* my club against a computer-run club: I am the one who plays it, everybody else reads the result */
    var ai=MP.snap(C(x.ai),false),au=MP.aiUid(x.ai);
    var res=x.h===G.user?MP.compute(snap,MP.uid,ai,au,x.key):MP.compute(ai,au,snap,MP.uid,x.key);
    MP.pend[x.key]=res;
    jobs.push(MP.put(MP.ref('x/'+x.key+'_res'),{key:x.key,json:JSON.stringify(res)}));
   }
  });
 }
 return Promise.all(jobs).then(function(){
  return new Promise(function(resolve){
   MP.wait={t:t,ties:ties,resolve:resolve,since:Date.now()};
   clearInterval(MP.hb);MP.hb=setInterval(function(){if(!MP.wait){clearInterval(MP.hb);return;}MP.putMe({});MP.check();},8000);
   MP.showWait();MP.check();
  });
 });
};
/* oldest week any manager in the room still needs documents for (the room service skips older ones) */
MP.minT=function(){
 if(!G||!G.mp||!MP.on)return undefined;
 var lo=tAbs();G.mp.friends.forEach(function(f){var m=MP.members[f.uid];lo=Math.min(lo,m?(m.t||0):0);});
 return Math.max(0,lo-3);
};
MP.ownerOf=function(clubId){if(clubId===G.user)return MP.uid;var f=MP.friendOf(clubId);return f?f.uid:null;};
MP.passed=function(uid,t){var m=MP.members[uid]||{};return (m.t||0)>=t;};
/* only fall back once the owner has been past this week for a while without the doc turning up */
MP.TIE_GRACE=20000;
MP.gaveUp=function(w,x,uid){
 if(!MP.passed(uid,w.t)){delete w['p'+x.key];return false;}
 if(!w['p'+x.key])w['p'+x.key]=Date.now();
 return Date.now()-w['p'+x.key]>=MP.TIE_GRACE;
};
MP.localTie=function(x){
 var side=function(id){var u=MP.ownerOf(id);return {snap:MP.snap(C(id),id===G.user),uid:u||MP.aiUid(id)};};
 var h=side(x.h),a=side(x.a);
 MP.pend[x.key]=MP.compute(h.snap,h.uid,a.snap,a.uid,x.key);
};
MP.waiting=function(){
 var w=MP.wait;if(!w)return [];
 var out=[];
 G.mp.friends.forEach(function(f){var m=MP.members[f.uid]||{};if(!((m.ready||0)>=w.t||(m.t||0)>=w.t))out.push({f:f,m:m});});
 return out;
};
MP.check=function(){
 var w=MP.wait;if(!w){return;}
 if(MP.applyKicks&&MP.applyKicks(w.t))w.ties=MP.ties(w.t);
 if(MP.waiting().length){MP.showWait();return;}
 /* every friend has written their transfers for this week (and their result for last week) before marking
    ready, but those can reach us a moment after the "ready" flag itself: wait until they have arrived */
 var lagging=G.mp.friends.some(function(f){var m=MP.members[f.uid]||{};if(!(m.v>=2))return false;
  if(!MP.xdocs['tr_'+w.t+'_'+f.uid])return true;
  return G.week>=1&&!MP.results[f.uid+'_'+(w.t-1)];});
 if(lagging){MP.showWait(true);return;}
 /* all friends are ready: resolve the shared matches */
 var need=false;
 w.ties.forEach(function(x){
  if(MP.pend[x.key])return;
  var resDoc=MP.xdocs[x.key+'_res'];
  if(resDoc){MP.pend[x.key]=JSON.parse(resDoc.json);return;}
  if(x.me&&x.hh&&x.h===G.user){
   var fd=MP.xdocs[x.key+'_'+x.fid];if(!fd){if(MP.gaveUp(w,x,x.fid))MP.localTie(x);else need=true;return;}
   var my=MP.xdocs[x.key+'_'+MP.uid];var mySnap=my?JSON.parse(my.snap):MP.snap(U(),true);
   if(!w['c'+x.key]){w['c'+x.key]=1;
    var res=MP.compute(mySnap,MP.uid,JSON.parse(fd.snap),x.fid,x.key);
    MP.pend[x.key]=res;
    MP.put(MP.ref('x/'+x.key+'_res'),{key:x.key,json:JSON.stringify(res)});
   }
  }else{
   /* whoever plays this tie posts the result; if they have already played past this week without posting it, the
      tie never existed in their world (only possible after the worlds drifted in a catch-up mode): play it here
      rather than wait forever */
   var resp=MP.ownerOf(x.hh?x.h:x.hum);
   if(resp&&resp!==MP.uid&&MP.gaveUp(w,x,resp))MP.localTie(x);else need=true;
  }
 });
 if(need){MP.showWait(true);return;}
 MP.reconcile();MP.applyTr(w.t);
 var rs=w.resolve;MP.wait=null;clearInterval(MP.hb);if(typeof closeModal==='function')closeModal();rs(true);
};
MP.cancelWait=function(){
 var w=MP.wait;if(!w)return;MP.wait=null;clearInterval(MP.hb);MP.putMe({ready:tAbs()});closeModal();w.resolve(false);
};
MP.showWait=function(h2hStage){
 var w=MP.wait;if(!w||typeof openModal!=='function')return;
 var list=MP.waiting();
 var body=list.length?list.map(function(x){var m=x.m,beh=m.t!=null?(tAbs()-(m.t||0)):0;return '<div class="row" style="margin:6px 0"><b>'+esc(x.f.name)+'</b><span class="mut sm">'+esc(C(x.f.club).nm)+'</span><span class="spacer"></span><span class="sm '+((m.week!=null)?'':'mut')+'">'+(m.week!=null?'at '+(m.year===G.year?'week '+m.week:'season '+seasonLabel(m.year)+' week '+m.week):'not started')+'</span></div>';}).join(''):'<div class="sm">Everyone is ready. '+(h2hStage?'Waiting for the match result…':'Starting…')+'</div>';
 openModal('<h2>Waiting for your friends</h2><div class="mut sm" style="margin-bottom:8px">Sync mode: <b>'+esc((MP.SYNC.filter(function(s){return s[0]===G.mp.sync;})[0]||[0,''])[1])+'</b>. The week is played as soon as everybody has pressed Continue.'+(w.ties.some(function(x){return x.hh&&x.me;})?' <b>Your clubs meet this week</b> - both line-ups are locked in.':(w.ties.length?' A friend plays a cup / European tie this week - it is played once and shared so every world matches.':''))+'</div>'+body+'<div class="row" style="margin-top:14px"><span class="spacer"></span><button class="btn" data-a="mpcancel">Cancel and keep editing</button></div>');
 var mx=document.querySelector('#mod .mx');if(mx)mx.style.display='none';
};

/* ---- after each simulated week ---- */
MP.afterWeek=function(t,userRes){
 var list=userRes.map(function(u){return {comp:u.comp,t:u.t,h:u.res.h,a:u.res.a,gh:u.res.gh,ga:u.res.ga,pens:u.pens||null};});
 MP.put(MP.ref('r/'+MP.uid+'_'+t),{uid:MP.uid,t:t,list:list,tr:[]});
 MP.putMe({t:t,year:G.year,week:G.week,club:G.user,last:list.length?list[list.length-1]:null});
 MP.reconcile();
};
MP.recGhost=function(t,h,a,gh,ga){G.mp.ghost.push({t:t,h:h,a:a,gh:gh,ga:ga});if(G.mp.ghost.length>400)G.mp.ghost.shift();};
MP.real=function(t,h,a){var k=t+'|'+h+'|'+a,r=G.mp.real[k];if(r){delete G.mp.real[k];return r;}return null;};
MP.reconcile=function(){
 if(!G||!G.mp)return;
 Object.keys(MP.results).forEach(function(id){
  var d=MP.results[id];if(!d||d.uid===MP.uid||G.mp.applied[id])return;
  if(G.mp.joinT&&d.t<=G.mp.joinT)return;   /* joined a running career: everything up to the join is already in the copied world */
  G.mp.applied[id]=1;
  MP.applyTrList(d.tr);   /* rooms started before transfers moved to x/tr_ docs */
  (d.list||[]).forEach(function(it){
   if(it.t!=='lg'||it.h===G.user||it.a===G.user)return;
   if(!G.clubs[it.h]||!G.clubs[it.a])return;
   var gi=-1;G.mp.ghost.forEach(function(g,i){if(gi<0&&g.t===d.t&&g.h===it.h&&g.a===it.a)gi=i;});
   if(gi>=0){var g=G.mp.ghost.splice(gi,1)[0];tableAdd(C(it.h).lg,it.h,it.a,g.gh,g.ga,-1);tableAdd(C(it.h).lg,it.h,it.a,it.gh,it.ga,1);}
   else if(d.t>tAbs()){G.mp.real[d.t+'|'+it.h+'|'+it.a]={gh:it.gh,ga:it.ga};}
  });
 });
 if(typeof UI!=='undefined'&&UI.screen==='league'&&document.getElementById('mod')&&!document.getElementById('mod').innerHTML)render();
};

/* ---- screens ---- */
MP.lobbyHTML=function(){
 var r=MP.room||{},ms=Object.keys(MP.members).map(function(u){return MP.members[u];}).sort(function(a,b){return (a.upd||0)-(b.upd||0);});
 var h='<div class="card"><h3>Room <span class="a" style="font-size:22px;letter-spacing:3px">'+esc(MP.code)+'</span></h3><div class="sm mut">Send friends the game link and this code. Everyone picks a club; the host starts the career.</div>';
 h+='<div style="margin:10px 0">'+ms.map(function(m){return '<div class="row" style="margin:5px 0">'+(m.club?crest(clubInfo(m),28):'<span class="pill">?</span>')+'<b>'+esc(m.name)+(m.uid===r.host?' <span class="tag">host</span>':'')+(m.uid===MP.uid?' <span class="tag a">you</span>':'')+'</b><span class="mut sm">'+(m.club?esc(clubInfo(m).nm)+' · '+esc(LG[m.club.split(':')[0]].n):'choosing a club…')+'</span></div>';}).join('')+'</div>';
 h+='<div class="mut sm" style="margin-bottom:6px">CATCH-UP FREQUENCY'+(MP.isHost()?'':' (host decides)')+'</div><div class="seg" style="min-width:260px">'+MP.SYNC.map(function(s){return '<button '+(MP.isHost()?'data-a="mpsync" data-v="'+s[0]+'"':'disabled')+' class="'+((r.sync||'week')===s[0]?'on':'')+'">'+s[1]+'</button>';}).join('')+'</div><div class="mut sm" style="margin-top:4px">'+esc((MP.SYNC.filter(function(s){return s[0]===(r.sync||'week');})[0]||[0,0,''])[2])+'</div>';
 h+='<div class="row" style="margin-top:14px">'+(MP.isHost()?'<button class="btn p" data-a="mpstart" style="padding:10px 20px">Start career together</button>':'<span class="mut sm">Waiting for the host to start…</span>')+'<span class="spacer"></span><button class="btn" data-a="mpleave">Leave room</button></div></div>';
 return h;
};
function clubInfo(m){var id=m.club,c=G&&G.clubs[id];if(c)return c;var lg=id.split(':')[0],i=+id.split(':')[1],l=LG[lg];var nm=m.custom&&m.custom.name?m.custom.name:l.names[i];return {nm:nm,cr:m.custom?'hsl('+(m.custom.hue||210)+',62%,42%)':hueFor(nm)};}

SCR.online=function(){
 if(!G.mp)return '<h2>Online</h2><div class="card mut">This career is not in an online room.</div>';
 var h='<h2>Online room <span class="a" style="letter-spacing:3px">'+esc(G.mp.code)+'</span></h2>';
 var sy=G.mp.sync,isHost=MP.isHost();
 h+='<div class="card"><h3>Catch-up frequency</h3><div class="seg" style="min-width:260px">'+MP.SYNC.map(function(s){return '<button '+(isHost?'data-a="mpsync" data-v="'+s[0]+'"':'disabled')+' class="'+(sy===s[0]?'on':'')+'">'+s[1]+'</button>';}).join('')+'</div><div class="mut sm" style="margin-top:6px">'+esc(MP.SYNC.filter(function(s){return s[0]===sy;})[0][2])+(isHost?'':' (only the host can change this)')+'</div></div>';
 var rows=[{name:(MP.members[MP.uid]&&MP.members[MP.uid].name)||MP.name||'You',club:G.user,me:1}].concat(G.mp.friends.map(function(f){return {name:f.name,club:f.club,uid:f.uid};}));
 h+='<div class="card"><h3>Managers</h3><table><tr><th>Manager</th><th>Club</th><th>League</th><th>Pos</th><th>Pts</th><th>Reached</th><th>Last result</th></tr>'+rows.map(function(x){
  var c=C(x.club),m=x.me?{t:tAbs(),week:G.week,year:G.year}:(MP.members[x.uid]||{}),tb=G.tab[c.lg]&&G.tab[c.lg][c.id],pos=sortTable(c.lg).indexOf(c.id)+1;
  var last=x.me?(G.res[0]?G.res[0]:null):(m.last?m.last:null);
  var lt=last?(x.me?C(last.h).nm+' '+last.gh+'-'+last.ga+' '+C(last.a).nm:(G.clubs[last.h]?C(last.h).nm+' '+last.gh+'-'+last.ga+' '+C(last.a).nm:'')):'-';
  return '<tr class="'+(x.me?'me':'')+'"><td><b>'+esc(x.name)+'</b>'+(x.uid&&MP.members[x.uid]&&MP.room&&MP.room.host===x.uid?' <span class="tag">host</span>':'')+'</td><td>'+crest(c,22)+' '+esc(c.nm)+'</td><td>'+esc(LG[c.lg].n)+'</td><td>'+pos+'</td><td>'+(tb?tb.pts:'-')+'</td><td>'+(m.week!=null?(m.year===G.year?'Wk '+m.week:seasonLabel(m.year||G.year)+' wk '+m.week):'-')+'</td><td class="sm">'+esc(lt)+'</td></tr>';}).join('')+'</table></div>';
 var up=[];
 for(var w=G.week+1;w<=46&&up.length<4;w++){var fx=MP.h2hAt(tAbs()+(w-G.week));fx.forEach(function(x){up.push('<div class="sm">Week '+w+': <b>'+esc(C(x.h).nm)+' v '+esc(C(x.a).nm)+'</b> <span class="mut">· '+esc(x.comp)+'</span></div>');});}
 h+='<div class="card"><h3>Head-to-heads coming up</h3>'+(up.join('')||'<div class="mut sm">None this season yet (clubs in the same league or cup draw meet).</div>')+'</div>';
 h+='<div class="card"><div class="mut sm">Between catch-up points your friends\' clubs are run by the game AI in your world for transfers and league fixtures against other computer clubs. Whenever a friend plays a cup or European tie, or your clubs meet, the real squads and line-ups are used and the one result is shared with everyone. '+(sy==='week'?'League tables are kept in step each week.':'')+'</div><div class="row" style="margin-top:8px"><button class="btn d" data-a="mpleave2">Leave online room</button></div></div>';
 return h;
};
Object.assign(ACT,{
 mpcancel:function(){MP.cancelWait();},
 mpsync:function(d){MP.setSync(d.v);if(G)render();else startScreen();},
 mpstart:function(){MP.startRoom();},
 mpleave:function(){MP.leave();UI.setup.mode='online';startScreen();},
 mpleave2:function(){if(twice('mpl','Press again to leave the room (your career continues offline).')){MP.leave();G.code=MP.makeCode();MP.listen();UI.screen='home';render();}},
 mpcreate:function(){var n=$('#mpname').value.trim()||'Manager';UI.mpName=n;toast('Creating room…');MP.create(n,UI.setup.sync||'week',Object.assign({},UI.setup.set)).then(function(ok){if(ok){MP.lobby=true;startScreen();}else{toast(MP.err||'Could not create room');startScreen();}});},
 mpjoin:function(){var n=$('#mpname').value.trim()||'Manager',c=$('#mpcode').value;UI.mpName=n;toast('Joining…');MP.join(c,n).then(function(ok){if(ok){MP.lobby=true;startScreen();}else{toast(MP.err||'Could not join');startScreen();}});}
});
