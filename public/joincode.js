'use strict';
/* ================= JOIN CODES: every career can be joined by friends =================
   Each world gets a 5-letter join code when it is made (old saves get one when loaded). While the career is
   open, the game listens on that code. A friend types the code, picks a club and asks to join; the host
   accepts between weeks. The host's whole world is then uploaded (gzip, in chunks under w/) and the friend
   starts from an identical copy, even several seasons in. From then on the normal online sync in net.js keeps
   both worlds in step (seeded randomness, shared results and transfers). */
Object.assign(MP,{listening:false,jst:null,asked:{},snapBusy:false});
MP.CHUNK=500000;
MP.quiet=function(){return MP.listening&&!(G&&G.mp)&&!MP.requests().length;};
MP.myName=function(){var n='';try{n=localStorage.getItem('cm27name')||'';}catch(e){}return n||UI.mpName||'Manager';};
MP.setName=function(n){n=String(n||'').trim().slice(0,24)||'Manager';UI.mpName=n;try{localStorage.setItem('cm27name',n);}catch(e){}MP.name=n;return n;};
MP.codeOf=function(){return G?(G.mp?G.mp.code:G.code):null;};

/* ---- gzip + base64 (falls back to plain text where the browser has no CompressionStream) ---- */
MP.b64=function(u8){var s='',k=0x8000;for(var i=0;i<u8.length;i+=k)s+=String.fromCharCode.apply(null,u8.subarray(i,i+k));return btoa(s);};
MP.unb64=function(b){var s=atob(b),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
MP.gz=function(str){
 if(typeof CompressionStream==='undefined'||typeof Blob==='undefined'||!Blob.prototype.stream)return Promise.resolve({z:0,d:str});
 return new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer().then(function(b){return {z:1,d:MP.b64(new Uint8Array(b))};});
};
MP.gunzip=function(z,d){
 if(!z)return Promise.resolve(d);
 return new Response(new Blob([MP.unb64(d)]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
};

/* ---- host: listen on this career's code ---- */
MP.clubList=function(){
 var hum={};hum[G.user]=1;if(G.mp)G.mp.friends.forEach(function(f){hum[f.club]=1;});
 return Object.keys(G.clubs).filter(function(id){return !hum[id];}).map(function(id){var c=G.clubs[id];return [id,c.nm,c.lg,Math.round(c.rep||0)];});
};
MP.roomInfo=function(){
 var mgrs=[{name:MP.myName(),club:G.user,nm:U().nm}].concat(G.mp?G.mp.friends.map(function(f){return {name:f.name,club:f.club,nm:C(f.club).nm};}):[]);
 return {career:1,year:G.year,week:G.week,clubs:MP.clubList(),mgrs:mgrs,leagues:Object.keys(G.leagues).map(function(l){return [l,LG[l].n,LG[l].c,LG[l].t||0];})};
};
MP.listen=function(){
 if(!G)return Promise.resolve(false);
 if(G.mp){return Promise.resolve(true);}      /* online careers subscribe through MP.resume */
 if(!G.code)G.code=MP.makeCode();
 return MP.init().then(function(ok){
  if(!ok||!G||G.mp)return false;
  var code=G.code;MP.code=code;
  return MP.ref().get().then(function(s){
   if(!G||G.code!==code)return false;
   var d=s.exists?s.data():null;
   /* code already used by someone else's career: pick a fresh one */
   if(d&&d.host&&d.host!==MP.uid&&(d.started||d.career)){G.code=MP.makeCode();MP.code=null;return MP.listen();}
   MP.name=MP.myName();
   MP._infoY=G.year;
   return MP.put(MP.ref(),Object.assign({host:MP.uid,sync:'week',started:false,created:Date.now(),declined:{}},MP.roomInfo())).then(function(){
    MP.listening=true;MP.subscribe();MP.putMe({name:MP.name,club:G.user});return true;
   });
  });
 }).catch(function(e){MP.err='Join code offline: '+(e&&e.message||e);return false;});
};
/* keep the club list fresh for people looking at the code (season changes, promotions) */
MP.refreshInfo=function(){if(MP.isHost()&&G&&MP.code===MP.codeOf())MP.upd(MP.ref(),MP.roomInfo());};
if(typeof afterWeek==='function'){var _jcAfterWeek=afterWeek;afterWeek=function(){var r=_jcAfterWeek.apply(this,arguments);
 try{if(G&&MP.code&&MP.isHost()&&(MP._infoY!==G.year||!MP.room.career)){MP._infoY=G.year;MP.refreshInfo();}}catch(e){}return r;};}

/* ---- host: requests from friends ---- */
MP.requests=function(){
 if(!G||!MP.room||!MP.isHost())return [];
 var fr={};if(G.mp)G.mp.friends.forEach(function(f){fr[f.uid]=1;});
 var dec=MP.room.declined||{};
 return Object.keys(MP.members).map(function(u){return MP.members[u];}).filter(function(m){return m.want&&m.club&&m.uid!==MP.uid&&!fr[m.uid]&&!(dec[m.uid]&&dec[m.uid]>=(m.upd||0));});
};
MP.onRequests=function(){
 var rq=MP.requests();if(!rq.length)return;
 rq.forEach(function(m){var k=m.uid+'|'+m.club+'|'+m.upd;if(MP.asked[k])return;MP.asked[k]=1;
  if(typeof toast==='function')toast(m.name+' wants to join your career as '+(G.clubs[m.club]?G.clubs[m.club].nm:m.club));
  var mod=document.getElementById('mod');
  if(mod&&!mod.innerHTML&&!advancing&&!(UI.mq&&UI.mq.length))MP.showRequest(m);
 });
 if(typeof render==='function'&&G&&!document.getElementById('mod').innerHTML&&!advancing)render();
};
MP.showRequest=function(m){
 var c=G.clubs[m.club];
 openModal('<h2>'+esc(m.name)+' wants to join</h2><div class="sm" style="margin-bottom:10px">They would manage <b>'+(c?esc(c.nm):esc(m.club))+'</b>'+(c?' ('+esc(LG[c.lg].n)+')':'')+' in your career, starting from '+(G.week===0?'pre-season':'week '+G.week)+' of '+seasonLabel(G.year)+'. They get an exact copy of your world, and from then on you play it together.</div>'+
  '<div class="row"><button class="btn p" data-a="jcaccept" data-u="'+esc(m.uid)+'">Accept</button><button class="btn" data-a="jcdecline" data-u="'+esc(m.uid)+'">Decline</button><span class="spacer"></span><button class="btn" data-a="close">Decide later</button></div>');
};
MP.canAccept=function(){
 if(advancing||MP.wait||(UI.mq&&UI.mq.length))return 'Finish the current week first.';
 if(G.over)return 'You have been sacked in this career.';
 if(G.mp){var t=tAbs(),bad=G.mp.friends.filter(function(f){var m=MP.members[f.uid]||{};return (m.t||0)!==t;});
  if(bad.length)return 'Everyone already in the career must be on the same week as you first ('+bad.map(function(f){return f.name;}).join(', ')+' '+(bad.length>1?'are':'is')+' not).';}
 return null;
};
MP.decline=function(uid){var d=Object.assign({},(MP.room&&MP.room.declined)||{});d[uid]=Date.now();MP.upd(MP.ref(),{declined:d});if(MP.room)MP.room.declined=d;};
MP.accept=function(uid){
 var m=MP.members[uid];if(!m||!m.club||!G.clubs[m.club])return Promise.resolve(toast('That request is no longer valid.'));
 var why=MP.canAccept();if(why){toast(why);return Promise.resolve(false);}
 if(m.club===G.user||MP.isFriendClub(m.club)){toast('That club already has a manager.');return Promise.resolve(false);}
 MP.snapBusy=true;
 if(!G.mp){
  G.mp={code:G.code,seed:Math.floor(Math.random()*1e9),sync:(MP.room&&MP.room.sync)||'week',me:MP.uid,friends:[],ghost:[],real:{},applied:{},base:G.pid};
  MP.on=true;MP.listening=false;MP.keyN={};MP.pend={};
 }
 G.mp.friends.push({uid:uid,name:m.name,club:m.club});
 if(MP.wait)MP.wait.ties=MP.ties(MP.wait.t);
 /* the copy everyone starts from: the host also continues from the JSON copy, so both worlds are byte-identical */
 G.fx=null;var json=JSON.stringify(G);G=JSON.parse(json);_pidCache=null;
 var t=tAbs(),id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
 closeModal();openModal('<h2>Sending your world…</h2><div class="sm mut">Uploading '+Math.round(json.length/1e6)+' MB of career data to '+esc(m.name)+'. Keep this page open.</div>');
 return MP.gz(json).then(function(z){
  var n=Math.ceil(z.d.length/MP.CHUNK),jobs=[];
  for(var i=0;i<n;i++)jobs.push(MP.put(MP.ref('w/s_'+i),{id:id,i:i,n:n,z:z.z,d:z.d.slice(i*MP.CHUNK,(i+1)*MP.CHUNK)}));
  return Promise.all(jobs).then(function(){
   var plist=[{uid:MP.uid,name:MP.myName(),club:G.user}].concat(G.mp.friends.map(function(f){return {uid:f.uid,name:f.name,club:f.club};}));
   var w=[MP.upd(MP.ref(),Object.assign({started:true,seed:G.mp.seed,sync:G.mp.sync,plist:plist,snap:{id:id,n:n,t:t,at:Date.now()}},MP.roomInfo())),
          MP.putMe({name:MP.myName(),club:G.user,t:t,ready:t,year:G.year,week:G.week})];
   if(!MP.results[MP.uid+'_'+t])w.push(MP.put(MP.ref('r/'+MP.uid+'_'+t),{uid:MP.uid,t:t,list:[],tr:[]}));
   return Promise.all(w);
  });
 }).then(function(){
  MP.snapBusy=false;closeModal();toast(m.name+' has joined your career');
  if(typeof saveGame==='function')saveGame();
  UI.screen='online';render();return true;
 },function(e){MP.snapBusy=false;closeModal();toast('Could not send your world: '+(e&&e.message||e));return false;});
};
/* everybody already in an online career: a new manager in the room's list becomes a friend from this week on */
MP.addNewFriends=function(){
 if(!G||!G.mp||!MP.room||!MP.room.plist)return;
 var have={};G.mp.friends.forEach(function(f){have[f.uid]=1;});
 var added=0;
 MP.room.plist.forEach(function(p){if(p.uid===MP.uid||have[p.uid])return;G.mp.friends.push({uid:p.uid,name:p.name,club:p.club});added++;toast(p.name+' has joined the career as '+C(p.club).nm);});
 if(added){if(MP.wait)MP.wait.ties=MP.ties(MP.wait.t);if(typeof saveGame==='function')saveGame();}
};

/* ---- friend: join with a code ---- */
MP.joinCareer=function(code,name){
 code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 if(code.length!==5){MP.err='A join code has 5 letters.';return Promise.resolve(false);}
 return MP.init().then(function(ok){if(!ok)return false;
  MP.name=MP.setName(name);MP.code=code;MP.err=null;
  return MP.ref().get().then(function(s){
   if(!s.exists){MP.err='No career found with code '+code+'. Check it, and that your friend has the game open.';MP.code=null;return false;}
   var d=s.data();
   if(!d.career){MP.code=null;return MP.join(code,name);}    /* an older style room */
   MP.room=d;MP.jst={wait:false};MP.lobby=true;MP.subscribe();
   var mine=(d.plist||[]).some(function(p){return p.uid===MP.uid;});
   if(mine&&d.snap)MP.jst.wait=true;
   return true;
  });
 });
};
MP.askJoin=function(club){
 if(!MP.room)return;
 MP.jst.wait=true;MP.jst.club=club;
 return MP.putMe({name:MP.name,club:club,want:1});
};
MP.onCareerRoom=function(){
 if(G&&G.mp){MP.addNewFriends();MP.refresh();return;}
 if(!G&&MP.lobby&&MP.jst&&MP.room){
  var me=(MP.room.plist||[]).filter(function(p){return p.uid===MP.uid;})[0];
  if(me&&MP.room.snap&&!MP.snapBusy){MP.loadSnap(me);return;}
  var dec=(MP.room.declined||{})[MP.uid],mine=MP.members[MP.uid];
  if(dec&&mine&&dec>=(mine.upd||0)&&MP.jst.wait){MP.jst.wait=false;MP.err='The host declined your request.';}
 }
 MP.refresh();
};
MP.loadSnap=function(me){
 var r=MP.room,sn=r.snap;MP.snapBusy=true;MP.jst.loading=true;MP.refresh();
 var jobs=[];for(var i=0;i<sn.n;i++)jobs.push(MP.ref('w/s_'+i).get());
 return Promise.all(jobs).then(function(ss){
  var parts=ss.map(function(s){return s.exists?s.data():null;});
  if(parts.some(function(p){return !p||p.id!==sn.id;}))throw new Error('world copy incomplete, try again');
  return MP.gunzip(parts[0].z,parts.map(function(p){return p.d;}).join(''));
 }).then(function(json){
  var W=JSON.parse(json);
  MP.adopt(W,r,me);
  MP.snapBusy=false;
 }).catch(function(e){MP.snapBusy=false;MP.jst.loading=false;MP.err='Could not load the career: '+(e&&e.message||e);MP.refresh();});
};
/* take over my club in the host's world: keep the world, reset everything that belonged to the host's manager */
MP.adopt=function(W,r,me){
 initDefs();
 var hm=W.mp||{};
 G=W;G.fx=null;_pidCache=null;
 G.user=me.club;G.code=r.snap&&hm.code||MP.code;
 G.mp={code:MP.code,seed:r.seed,sync:r.sync||'week',me:MP.uid,friends:r.plist.filter(function(p){return p.uid!==MP.uid;}).map(function(p){return {uid:p.uid,name:p.name,club:p.club};}),
       ghost:[],real:{},applied:{},base:hm.base||G.pid,lpid:Math.max(hm.lpid||0,900000000),joinT:r.snap.t};
 MP.on=true;MP.keyN={};MP.pend={};MP.lobby=false;MP.jst=null;
 G.inbox=[];G.know={};G.shortlist=[];G.reports=[];G.cool=0;G.sl={};G.forceStart={};G.benchNext={};G.res=[];G.over=null;
 G.board=null;G.seasonSummary=null;G.lastReport=null;G.openRetreat=0;
 var c=U();
 G.train={focus:'bal',int:'normal',indiv:[]};setTrain();
 G.lineup={fm:c.fm,xi:autoXI(c,c.fm),bench:[],ment:'bal',auto:true};
 var reg=REGOF[LG[c.lg].c]||'British Isles',n=c.rep>=70?3:c.rep>=45?2:1;
 c.st=c.st||{};c.st.scouts=[];
 for(var i=0;i<n;i++){var sc=newScout(clamp(Math.round(c.rep/24+gauss()*0.5),1,5));sc.reg=i===0?reg:pick(Object.keys(REGIONS));c.st.scouts.push(sc);}
 localIds(genScoutPool);
 c.wb=Math.max(c.wb,sumWage(c)*1.2);
 setObjectives();G.board.conf=65;
 var host=r.plist.filter(function(p){return p.uid===r.host;})[0];
 addMsg('board','Welcome to '+c.nm,'Chairman: "We are delighted to appoint you. Objective for the season: '+G.board.lgTxt+(G.board.cupTxt?'. '+G.board.cupTxt:'')+(G.board.euTxt?'. '+G.board.euTxt:'')+'."');
 addMsg('info','You joined '+(host?host.name+'’s':'a friend’s')+' career','The world, tables and every squad are exactly as they are in your friend’s game. You both play on from here.');
 var t=tAbs();
 MP.put(MP.ref('r/'+MP.uid+'_'+t),{uid:MP.uid,t:t,list:[],tr:[]});
 MP.putMe({name:MP.name,club:G.user,t:t,ready:t,year:G.year,week:G.week,want:0});
 if(typeof saveGame==='function')saveGame();
 if(typeof UI!=='undefined'){UI.screen='home';UI.retOpts=null;closeModal();render();toast('Joined the career');}
};

/* ---- screens ---- */
MP.joinPanel=function(){
 var S=UI.setup;
 if(MP.lobby&&MP.jst&&MP.room&&MP.room.career){
  var r=MP.room,mg=r.mgrs||[];
  var h='<div class="card"><h3>Career <span class="a" style="letter-spacing:3px">'+esc(MP.code)+'</span></h3><div class="sm">'+mg.map(function(m){return '<b>'+esc(m.name)+'</b> manages '+esc(m.nm);}).join(' · ')+'</div><div class="mut sm">'+seasonLabel(r.year)+', '+(r.week?'week '+r.week:'pre-season')+'</div></div>';
  if(MP.jst.loading)return h+'<div class="card">Downloading the world… this can take a few seconds.</div>';
  if(MP.jst.wait){var cl=(r.clubs||[]).filter(function(x){return x[0]===MP.jst.club;})[0];
   return h+'<div class="card"><b>Asked to join'+(cl?' as '+esc(cl[1]):'')+'.</b><div class="mut sm" style="margin-top:4px">Waiting for the host to accept. Their game needs to be open.</div><div class="row" style="margin-top:10px"><button class="btn" data-a="jccancel">Pick another club</button><span class="spacer"></span><button class="btn" data-a="mpleave">Leave</button></div></div>';}
  var lgs=(r.leagues||[]).slice().sort(function(a,b){return (a[3]-b[3])||String(a[1]).localeCompare(b[1]);});
  var lg=S.jlg&&lgs.some(function(l){return l[0]===S.jlg;})?S.jlg:(lgs[0]&&lgs[0][0]);
  var rows=(r.clubs||[]).filter(function(x){return x[2]===lg;}).sort(function(a,b){return b[3]-a[3];});
  h+='<div class="card"><h3>Pick your club</h3><select data-c="jlg" style="width:100%;margin-bottom:8px">'+lgs.map(function(l){return '<option value="'+esc(l[0])+'"'+(l[0]===lg?' selected':'')+'>'+esc(l[1])+' ('+esc(l[2])+')</option>';}).join('')+'</select>'+
   '<div style="max-height:340px;overflow:auto">'+rows.map(function(x){return '<div class="clubrow '+(S.jclub===x[0]?'on':'')+'" data-a="jcpick" data-id="'+esc(x[0])+'">'+crest({cr:hueFor(x[1]),nm:x[1]},30)+'<div style="flex:1">'+esc(x[1])+'</div>'+stars(clamp(Math.round(x[3]/20),1,5))+'</div>';}).join('')+'</div>'+
   '<div class="row" style="margin-top:10px"><button class="btn p" data-a="jcask" '+(S.jclub?'':'disabled')+'>Ask to join</button><span class="spacer"></span><button class="btn" data-a="mpleave">Leave</button></div>'+(MP.err?'<div class="b sm" style="margin-top:8px">'+esc(MP.err)+'</div>':'')+'</div>';
  return h;
 }
 return '<div class="sm mut" style="margin-bottom:10px">Every career has a 5-letter join code (it is in the top bar of the game). Ask your friend for theirs to join their world, even seasons in, and manage a club alongside them. To start fresh together, one of you starts a new career and the other joins it straight away.</div>'+
  '<div class="mut sm">YOUR NAME</div><input id="mpname" value="'+esc(MP.myName()==='Manager'?'':MP.myName())+'" placeholder="Manager name" style="width:100%;margin:4px 0 12px">'+
  '<div class="row wrap"><input id="mpcode" placeholder="Join code" maxlength="5" style="width:130px;text-transform:uppercase;letter-spacing:2px"><button class="btn p" data-a="jcjoin">Join career</button></div>'+(MP.err?'<div class="b sm" style="margin-top:8px">'+esc(MP.err)+'</div>':'');
};
MP.codeCard=function(){
 var code=MP.codeOf(),rq=MP.requests();
 var h='<div class="card"><h3>Join code <span class="a" style="font-size:24px;letter-spacing:4px;margin-left:6px">'+esc(code||'-----')+'</span></h3>'+
  '<div class="sm mut">Give this code to a friend. They open the game, choose <b>Join a friend’s career</b>, pick a club and ask to join. You accept between weeks and they get an exact copy of this world.'+(MP.listening||G.mp?'':' <span class="w">Not connected right now.</span>')+'</div>'+
  '<div class="row" style="margin-top:10px"><span class="mut sm">Your name</span><input id="jcname" value="'+esc(MP.myName())+'" style="width:160px"><button class="btn sm" data-a="jcname">Save</button></div>';
 if(rq.length)h+='<div style="margin-top:12px"><b>Requests</b>'+rq.map(function(m){var c=G.clubs[m.club];return '<div class="row" style="margin:6px 0"><b>'+esc(m.name)+'</b><span class="mut sm">wants '+(c?esc(c.nm):esc(m.club))+'</span><span class="spacer"></span><button class="btn p sm" data-a="jcaccept" data-u="'+esc(m.uid)+'">Accept</button><button class="btn sm" data-a="jcdecline" data-u="'+esc(m.uid)+'">Decline</button></div>';}).join('')+'</div>';
 return h+'</div>';
};
var _scrOnline=SCR.online;
SCR.online=function(){
 if(!G.mp)return '<h2>Play with friends</h2>'+MP.codeCard()+'<div class="card mut sm">Right now this is a solo career. Once a friend joins, this screen shows both managers, head-to-heads and how often you catch up.</div>';
 return _scrOnline().replace('<div class="card">',MP.codeCard()+'<div class="card">');
};

Object.assign(ACT,{
 jcjoin:function(){var n=$('#mpname').value,c=$('#mpcode').value;toast('Looking for the career…');MP.joinCareer(c,n).then(function(ok){if(!ok)toast(MP.err||'Could not join');startScreen();});},
 jcpick:function(d){UI.setup.jclub=d.id;startScreen();},
 jcask:function(){if(!UI.setup.jclub)return;MP.err=null;MP.askJoin(UI.setup.jclub).then(function(){startScreen();});startScreen();},
 jccancel:function(){MP.jst.wait=false;MP.putMe({want:0});startScreen();},
 jcaccept:function(d){MP.accept(d.u);},
 jcdecline:function(d){MP.decline(d.u);closeModal();render();},
 jcname:function(){var n=MP.setName($('#jcname').value);MP.putMe({name:n});MP.refreshInfo();toast('Name saved');render();}
});

render();
