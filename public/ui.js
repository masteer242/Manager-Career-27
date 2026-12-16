'use strict';
/* ================= UI ================= */
var UI={screen:'home',tab:{},sort:{k:'ovr',d:-1},posf:'ALL',newsf:'all',selSlot:null,setup:{lg:'ENG2',club:4,q:'',set:{real:'balanced',board:'normal',sack:'normal',openPot:false,regens:false,allTime:false,gems:false,talent:'normal',growth:'medium',diff:'hard'}},ts:{q:'',pos:'ALL',minO:'',maxAge:'',lg:'ALL',maxFee:'',sort:'ovr'},mq:[],retOpts:null,lgView:null,anim:null};
function $(s){return document.querySelector(s);}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function oc(v){return v>=90?'o9':v>=80?'o8':v>=70?'o7':v>=60?'o6':v>=50?'o5':'o4';}
function ob(v,t){return '<span class="ovr '+oc(v)+'">'+(t!=null?t:Math.round(v))+'</span>';}
function pb(p){return '<span class="pos p'+p+'">'+p+'</span>';}
function crest(c,sz){sz=sz||36;return '<div class="crest" style="background:'+c.cr+';width:'+sz+'px;height:'+sz+'px;font-size:'+Math.round(sz/3.2)+'px">'+esc(initials(c.nm))+'</div>';}
function bar(v,col){v=clamp(v,0,100);col=col||(v>=70?'var(--good)':v>=45?'var(--warn)':'var(--bad)');return '<div class="bar"><div style="width:'+v+'%;background:'+col+'"></div></div>';}
function stars(n){n=clamp(Math.round(n||0),0,5);return '<span class="stars">'+'★'.repeat(n)+'<span class="mut">'+'★'.repeat(5-n)+'</span></span>';}
var toastT=null;
function toast(m){var t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t);}t.textContent=m;t.style.display='block';clearTimeout(toastT);toastT=setTimeout(function(){t.style.display='none';},3200);}
function openModal(h){var m=$('#mod');if(!m){m=document.createElement('div');m.id='mod';document.body.appendChild(m);}m.innerHTML='<div class="modal"><div class="mbox"><button class="mx" data-a="close">×</button>'+h+'</div></div>';}
function closeModal(){var m=$('#mod');if(m)m.innerHTML='';UI.anim&&clearInterval(UI.anim);UI.anim=null;}
function flagTxt(p){var o=[];if(p.fl.indexOf('L')>=0)o.push('<span class="tag a" title="Loves his club. Will never leave">♥ Club legend</span>');if(p.fl.indexOf('R')>=0)o.push('<span class="tag w" title="Playing his final season, then joins the coaching staff">🎓 Final season</span>');if(p.fl.indexOf('K')>=0)o.push('<span class="tag">Leader</span>');if(p.fl.indexOf('I')>=0)o.push('<span class="tag b">Injury prone</span>');return o.join(' ');}

/* ---------- start screen ---------- */
function approxRep(l,i){var n=l.cl.split(',').length;return Math.round(l.bot+(l.top-l.bot)*Math.pow(1-(n>1?i/(n-1):0),1.15));}
function seg(name,cur,opts){return '<div class="seg">'+opts.map(function(o){return '<button data-a="set" data-k="'+name+'" data-v="'+o[0]+'" class="'+(cur===o[0]?'on':'')+'">'+o[1]+'</button>';}).join('')+'</div>';}
function startScreen(){
 initDefs();var S=UI.setup;S.mode=S.mode||'pick';S.cu=S.cu||{name:'',hue:210,lg:'ENG4',slot:23,fund:'std'};
 var mode=S.mode,ds=S.set;
 var tabs='<div class="tabs" style="margin-bottom:14px">'+[['pick','Choose a club'],['create','Create a club'],['online','Join a friend’s career']].map(function(t){return '<button class="tab '+(mode===t[0]?'on':'')+'" data-a="smode" data-m="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>';
 var left='',startBtn='';
 function pickPanel(){
  var l=LG[S.lg],q=S.q.toLowerCase(),leagues=LEAGUES.slice().sort(function(a,b){return b.r-a.r;});
  var rows=l.names.map(function(n,i){return {n:n,i:i,rep:approxRep(l,i)};}).filter(function(r){return !q||r.n.toLowerCase().indexOf(q)>=0;});
  return '<div class="row wrap" style="margin-bottom:8px"><select data-c="slg" style="flex:1">'+leagues.map(function(x){return '<option value="'+x.id+'"'+(x.id===S.lg?' selected':'')+'>'+esc(x.n)+' ('+esc(x.c)+')</option>';}).join('')+'</select><input id="sq" data-c="sq" placeholder="Search club..." value="'+esc(S.q)+'" style="flex:1"></div>'+
  '<div id="clist" style="max-height:380px;overflow:auto">'+rows.map(function(r){var fake={cr:hueFor(r.n),nm:r.n};return '<div class="clubrow '+(r.i===S.club?'on':'')+'" data-a="pickclub" data-i="'+r.i+'">'+crest(fake,30)+'<div style="flex:1">'+esc(r.n)+'</div>'+stars(clamp(Math.round(r.rep/20),1,5))+'</div>';}).join('')+'</div>';
 }
 function createPanel(){
  var cu=S.cu,l=LG[cu.lg],leagues=LEAGUES.slice().sort(function(a,b){return a.t-b.t||b.r-a.r;});
  var hues=[0,20,45,95,150,175,205,230,265,300,330];
  var fake={cr:'hsl('+cu.hue+',62%,42%)',nm:cu.name||'My Club'};
  var path=cu.lg.slice(0,3)==='ENG'?'<div class="sm mut" style="margin-top:6px">Your journey: League Two → League One → Championship → Premier League → Europe.</div>':'';
  return '<div class="row" style="margin-bottom:12px">'+crest(fake,54)+'<div style="flex:1"><div class="mut sm">CLUB NAME</div><input data-c="cname" id="cname" placeholder="e.g. Riverside United" value="'+esc(cu.name)+'" style="width:100%"></div></div>'+
  '<div class="mut sm">BADGE COLOUR</div><div class="row wrap" style="margin:4px 0 12px">'+hues.map(function(hh){return '<button data-a="chue" data-v="'+hh+'" title="colour" style="width:28px;height:28px;border-radius:50%;border:2px solid '+(cu.hue===hh?'#fff':'transparent')+';background:hsl('+hh+',62%,42%);cursor:pointer"></button>';}).join('')+'</div>'+
  '<div class="mut sm">STARTING DIVISION</div><select data-c="clg" style="width:100%;margin:4px 0 4px">'+leagues.map(function(x){return '<option value="'+x.id+'"'+(x.id===cu.lg?' selected':'')+'>'+esc(x.n)+' ('+esc(x.c)+')</option>';}).join('')+'</select>'+path+
  '<div class="mut sm" style="margin-top:10px">YOU TAKE THE PLACE OF</div><select data-c="cslot" style="width:100%;margin:4px 0">'+l.names.map(function(n,i){return '<option value="'+i+'"'+(i===+cu.slot?' selected':'')+'>'+esc(n)+' ('+stars(clamp(Math.round(approxRep(l,i)/20),1,5)).replace(/<[^>]*>/g,'')+')</option>';}).join('')+'</select><div class="sm mut">That club is replaced by yours: a brand-new squad, your name and colours. The weakest slot is the classic "build from nothing" start.</div>'+
  '<div class="mut sm" style="margin-top:10px">FOUNDING FUNDS</div>'+seg('fund',cu.fund,[['low','Shoestring'],['std','Standard'],['rich','Rich backer']]).replace(/data-a="set"/g,'data-a="cset"').replace('data-k="fund"','data-k="fund"');
 }
 function onlinePanel(){
  /* join codes: every career can be joined; old-style rooms (already in a lobby) keep the panel below */
  if(!MP.code||(MP.room&&MP.room.career)||MP.jst)return MP.joinPanel();
  if(!MP.code){
   return '<div class="sm mut" style="margin-bottom:10px">Play a shared world with friends. Everyone manages their own club; you choose how often you catch up (every week, every 4 weeks, or only when your clubs play each other).</div>'+
   '<div class="mut sm">YOUR NAME</div><input id="mpname" value="'+esc(UI.mpName||'')+'" placeholder="Manager name" style="width:100%;margin:4px 0 12px">'+
   '<div class="mut sm">CATCH-UP FREQUENCY (when you create a room)</div><div class="seg" style="min-width:260px;margin:4px 0">'+MP.SYNC.map(function(s){return '<button data-a="ssync" data-v="'+s[0]+'" class="'+((S.sync||'week')===s[0]?'on':'')+'">'+s[1]+'</button>';}).join('')+'</div><div class="mut sm" style="margin-bottom:12px">'+esc(MP.SYNC.filter(function(s){return s[0]===(S.sync||'week');})[0][2])+'</div>'+
   '<div class="row wrap"><button class="btn p" data-a="mpcreate">Create room</button><span class="mut">or</span><input id="mpcode" placeholder="Room code" maxlength="5" style="width:110px;text-transform:uppercase"><button class="btn" data-a="mpjoin">Join room</button></div>'+(MP.err?'<div class="b sm" style="margin-top:8px">'+esc(MP.err)+'</div>':'')+
   '<div class="mut sm" style="margin-top:12px">Friends need the link to this page, must be signed in to Claude, and the page must be shared with <b>Contributor</b> access so everyone can write to the room.</div>';
  }
  var me=MP.members[MP.uid]||{},src=S.olsrc||'pick';
  var h=MP.lobbyHTML();
  h+='<div class="card"><h3>Your club</h3><div class="tabs">'+[['pick','Existing club'],['create','Create a club']].map(function(t){return '<button class="tab '+(src===t[0]?'on':'')+'" data-a="olsrc" data-v="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>'+(src==='pick'?pickPanel():createPanel())+
  '<div class="row" style="margin-top:10px"><button class="btn p" data-a="mplock">Lock in this club</button>'+(me.club?'<span class="sm g">Locked: '+esc(clubInfo(me).nm)+'</span>':'')+'</div></div>';
  return h;
 }
 left=mode==='pick'?pickPanel():mode==='create'?createPanel():onlinePanel();
 var sel,rep,diff,bigName,lgName;
 if(mode==='create'){var cu=S.cu,ll=LG[cu.lg];sel=cu.name||'Your club';rep=approxRep(ll,+cu.slot);lgName=ll.n;}else{var l2=LG[S.lg];sel=l2.names[S.club];rep=approxRep(l2,S.club);lgName=l2.n;}
 diff=rep>=80?'Elite: huge expectations, huge budget':rep>=62?'Big club: title/Europe push':rep>=45?'Established: mid-table, can dream':rep>=32?'Underdog: build patiently':'Minnows: a long road';
 var selCr=mode==='create'?'hsl('+S.cu.hue+',62%,42%)':hueFor(sel);
 var settings='<div class="card"><h3>'+(mode==='online'?'Career settings (host\'s settings are used)':'Career settings')+'</h3><div style="margin-bottom:12px"><div class="mut sm" style="margin-bottom:4px">TRANSFER REALISM</div>'+seg('real',ds.real,[['arcade','Arcade'],['balanced','Balanced'],['real','Realistic']])+'<div class="mut sm" style="margin-top:4px">'+({arcade:'Fair prices, few rivals, players easy to sign.',balanced:'Moderate prices and rival bids. Stars need ambition fit.',real:'Inflated fees, hijacked deals, stars demand top clubs and CL football.'}[ds.real])+'</div></div>'+
 '<div style="margin-bottom:12px"><div class="mut sm" style="margin-bottom:4px">BOARD OBJECTIVES</div>'+seg('board',ds.board,[['lenient','Lenient'],['normal','Standard'],['demanding','Demanding']])+'<div class="mut sm" style="margin-top:4px">'+({lenient:'Targets set below what your squad can achieve. Confidence drops slowly.',normal:'Targets match your squad strength and club size.',demanding:'Aim higher than your squad suggests. Confidence swings are bigger.'}[ds.board])+'</div></div>'+
 '<div style="margin-bottom:12px"><div class="mut sm" style="margin-bottom:4px">SACKING</div>'+seg('sack',ds.sack,[['off','Off'],['normal','Normal'],['harsh','Harsh']])+'<div class="mut sm" style="margin-top:4px">'+({off:'You cannot be sacked.',normal:'Sacked only after sustained failure.',harsh:'Sacked mid-season or at season end if the board loses faith.'}[ds.sack])+'</div></div>'+
 '<label class="row sm"><input type="checkbox" data-c="openpot" '+(ds.openPot?'checked':'')+'> Show exact potential for every player (disables scouting uncertainty)</label>'+(typeof wsSetupHtml==='function'?wsSetupHtml(ds):'')+(typeof backerSetupHtml==='function'?backerSetupHtml(S,mode):'');
 if(mode!=='online')settings+='<hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><div class="row">'+crest({cr:selCr,nm:sel},44)+'<div><b style="font-size:16px">'+esc(sel)+'</b><div class="mut sm">'+esc(lgName)+' · '+diff+'</div></div></div>'+
 '<div class="row" style="margin-top:14px"><button class="btn p" data-a="start" style="flex:1;padding:12px;font-size:15px">Start career</button><button class="btn" data-a="loadgame">Load save</button></div><div class="mut sm" style="margin-top:8px" id="gen"></div>';
 else settings+='<div class="row" style="margin-top:14px"><button class="btn" data-a="loadgame">Load save</button></div>';
 settings+='</div>';
 if(mode==='online'&&(!MP.code||MP.jst))settings='<div class="card"><h3>How joining works</h3><div class="sm">1. Your friend opens their career and reads you the join code from the top bar.<br>2. Type it here, pick any club that has no manager and ask to join.<br>3. They press Accept between weeks. You get an exact copy of their world, however many seasons in, and from then on you play it together.</div><div class="mut sm" style="margin-top:8px">The career keeps the host\'s settings. Your friend\'s game needs to be open when you join.</div>'+(typeof backerSetupHtml==='function'?backerSetupHtml(S,mode):'')+'<div class="row" style="margin-top:14px"><button class="btn" data-a="loadgame">Load save</button></div></div>';
 var tot=LEAGUES.reduce(function(a,x){return a+x.cl.split(',').length;},0);
 $('#root').innerHTML='<div class="start"><div class="logo">CAREER <span>MODE</span> 27</div><div class="mut" style="margin-bottom:14px">Manager career simulator · '+LEAGUES.length+' leagues · '+tot+' clubs · 2026-27 squads &amp; rising talents</div>'+tabs+
 '<div class="grid g2"><div class="card"><h3>'+(mode==='pick'?'1 · Choose your club':mode==='create'?'1 · Build your club':(MP.code&&!MP.jst?'1 · Online room':'1 · Join with a code'))+'</h3>'+left+'</div>'+settings+'</div></div>';
}

/* ---------- shell ---------- */
var NAV=[['home','🏠','Home'],['inbox','✉️','Inbox'],['squad','👥','Squad'],['tactics','📋','Tactics'],['training','🏃','Training'],['transfers','🔁','Transfers'],['scouting','🔭','Scouting'],['academy','🎓','Academy'],['club','🏟️','Club'],['league','📊','Leagues'],['comps','🏆','Competitions'],['board','👔','Board'],['menu','⚙️','Menu']];
function render(){
 if(!G){startScreen();return;}
 var c=U(),B=G.board,pd=pendingDecisions().length,unread=G.inbox.filter(function(m){return !m.done&&m.type!=='decision'&&!m.read;}).length;
 var wages=sumWage(c),sp=c.wb-wages,nf=nextFixture(),cont='Continue';
 var nfNext=userFixtureThisWeek(G.week+1);
 if(G.over)cont='Sacked';else if(pd)cont='Decisions ('+pd+')';else if(nfNext.length)cont='Play match';else if(nf)cont='Continue';else cont=G.week>=46?'End season':'Continue';
 var h='<div id="app" style="--club:'+esc(c.cr||'#2ee6a6')+'"><div id="top">'+crest(c,38)+'<div><b>'+esc(c.nm)+'</b><div class="mut sm">'+esc(LG[c.lg].n)+' · '+seasonLabel(G.year)+'</div></div>'+
 '<div class="stat hd"><b>'+(G.week===0?'Pre-season':dateOf(G.week))+'</b><span>Week '+G.week+'/46</span></div>'+
 '<div class="stat"><b class="a">'+fmtM(c.tb)+'</b><span>Transfer budget</span></div>'+
 '<div class="stat hd"><b class="'+(sp<0?'b':'')+'">'+fmtK(sp)+'/wk</b><span>Wage space</span></div>'+
 '<div class="stat hd" style="width:96px"><b>'+Math.round(B.conf)+'%</b><span>Board</span>'+bar(B.conf)+'</div>'+
 '<div class="stat hd" style="width:96px"><b>'+Math.round(c.tc)+'</b><span>Team spirit</span>'+bar(c.tc)+'</div>'+
 '<div class="stat hd"><b class="'+(windowOpen()?'g':'mut')+'">'+(windowOpen()?windowName()+' window ('+windowLeft()+'w left)':'Window closed')+'</b><span>Transfers</span></div>'+
 '<div class="stat hd" data-a="go" data-s="online" style="cursor:pointer" title="Friends can join this career with this code"><b class="a" style="letter-spacing:2px">'+esc(MP.codeOf()||'-----')+'</b><span>Join code'+(MP.requests().length?' <span class="badge" style="position:static">'+MP.requests().length+'</span>':'')+'</span></div>'+
 '<div class="spacer"></div><button class="btn" data-a="simmenu" title="Simulate to the January window, your next PvP game, end of season…" style="padding:9px 12px;font-size:15px">⏩ Sim to…</button><button class="btn p" data-a="cont" style="padding:9px 18px;font-size:15px">'+cont+' ▶</button></div>';
 h+='<div id="nav">'+NAV.concat([['online','🌐',G.mp?'Online':'Friends']]).map(function(n){var b=n[0]==='inbox'?(pd||unread):n[0]==='online'?MP.requests().length:n[0]==='press'?(typeof pressPending==='function'&&pressPending()?1:0):0;return '<button class="nb '+(UI.screen===n[0]?'on':'')+'" data-a="go" data-s="'+n[0]+'"><i>'+n[1]+'</i><span>'+n[2]+'</span>'+(b?'<span class="badge">'+b+'</span>':'')+'</button>';}).join('')+'</div>';
 h+='<div id="main">'+SCR[UI.screen]()+'</div><div id="side">'+newsPanel()+'</div></div>';
 /* keep the scroll position when the same screen is redrawn (e.g. clicking options on the tactics page) */
 var mo=document.getElementById('main'),so=document.getElementById('side'),same=UI.lastScr===UI.screen,ms=same&&mo?mo.scrollTop:0,ss=so?so.scrollTop:0,ws=same?(window.scrollY||0):0,ts=same?document.querySelector('.tacpool'):null,tps=ts?ts.scrollTop:0;
 $('#root').innerHTML=h;UI.lastScr=UI.screen;
 if(same){var m2=document.getElementById('main');if(m2)m2.scrollTop=ms;if(ws&&window.scrollTo)window.scrollTo(0,ws);var t2=document.querySelector('.tacpool');if(t2&&tps)t2.scrollTop=tps;}
 var s2=document.getElementById('side');if(s2)s2.scrollTop=ss;
 var tp=document.getElementById('top');if(tp)document.documentElement.style.setProperty('--toph',tp.offsetHeight+'px');
}
function newsPanel(){
 var ic={transfer:'🔁',result:'⚽',cup:'🏆',eu:'⭐',club:'🏠',season:'📅',board:'👔',rumour:'💬'};
 var f=UI.newsf,list=G.news.filter(function(n){return f==='all'||(f==='tr'&&(n.c==='transfer'||n.c==='rumour'))||(f==='cl'&&(n.c==='club'||n.c==='board'))||(f==='rs'&&(n.c==='result'||n.c==='cup'||n.c==='eu'||n.c==='season'));}).slice(0,60);
 return '<div class="row" style="margin-bottom:8px"><h3 style="margin:0">Football news</h3></div><div class="tabs">'+[['all','All'],['tr','Transfers'],['cl','Club'],['rs','Results']].map(function(t){return '<button class="tab '+(f===t[0]?'on':'')+'" data-a="nf" data-f="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>'+
 list.map(function(n){return '<div class="news '+(n.p?'pl':'')+'" '+(n.p&&G.players[n.p]?'data-a="pl" data-id="'+n.p+'"':'')+'><div class="ic">'+(ic[n.c]||'📰')+'</div><div>'+esc(n.t)+'<small>'+dateOf(n.w,n.y)+'</small></div></div>';}).join('')||'<div class="mut">No news yet.</div>';
}

/* ---------- screens ---------- */
var SCR={};
function resChip(r){var u=r.h===G.user,gf=u?r.gh:r.ga,ga=u?r.ga:r.gh,w=r.win?r.win===G.user:gf>ga,d=!r.win&&gf===ga;return '<span class="pill" style="background:'+(d?'#3a3216':w?'#12352a':'#3a1820')+'" title="'+esc(C(r.h).nm+' '+r.gh+'-'+r.ga+' '+C(r.a).nm+' ('+r.comp+')')+'">'+(d?'D':w?'W':'L')+' '+r.gh+'-'+r.ga+'</span>';}
SCR.home=function(){
 var c=U(),B=G.board,nf=nextFixture(),h='<div class="grid g2">';
 /* next fixture */
 h+='<div class="card"><h3>Next up</h3>';
 if(nf){h+='<div class="mut sm">'+(nf.w===G.week+1?'This coming week':'Week '+nf.w)+' · '+dateOf(nf.w)+'</div>'+nf.f.map(function(f){
   if(f.h){var opp=C(f.h===G.user?f.a:f.h);return '<div class="row" style="margin:8px 0">'+crest(opp,40)+'<div><b>'+(f.h===G.user?'vs ':'@ ')+esc(opp.nm)+'</b><div class="mut sm">'+esc(f.comp)+' · Round '+f.r+' · '+(f.h===G.user?'Home':'Away')+' · Pos '+rankOf(opp.id)+'</div></div><div class="spacer"></div><div class="c"><div class="sm mut">Strength</div><b>'+Math.round(clubStrength(opp))+'</b></div></div>';}
   return '<div style="margin:8px 0"><b>'+esc(f.comp)+'</b></div>';}).join('');}
 else h+='<div class="mut">No more fixtures this season. Press Continue to end the season.</div>';
 var rs=G.res.slice(0,5);h+='<div class="row wrap" style="margin-top:8px"><span class="mut sm">Form</span>'+(rs.map(resChip).join(' ')||'<span class="mut sm">no games yet</span>')+'</div></div>';
 /* board */
 h+='<div class="card"><h3>Board expectations</h3><div class="kv"><span>League</span><span>'+esc(B.lgTxt)+'</span>'+(B.cupTxt?'<span>Cup</span><span>'+esc(B.cupTxt)+'</span>':'')+(B.euTxt?'<span>Europe</span><span>'+esc(B.euTxt)+'</span>':'')+'<span>Position</span><span>'+rankOf(c.id)+' (target '+B.lg+')</span><span>Confidence</span><span>'+Math.round(B.conf)+'% '+bar(B.conf)+'</span></div>'+
  (B.conf<40&&G.set.sack!=='off'?'<div class="b sm" style="margin-top:8px">⚠ The board are losing patience. '+(G.set.sack==='harsh'?'Sacking is possible soon.':'')+'</div>':'')+'</div>';
 /* table */
 var tb=sortTable(c.lg),i=tb.indexOf(c.id),lo=clamp(i-3,0,Math.max(0,tb.length-7)),t=G.tab[c.lg];
 h+='<div class="card"><h3>'+esc(LG[c.lg].n)+'</h3><table><tr><th>#</th><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr>'+tb.slice(lo,lo+7).map(function(id,k){var r=t[id];return '<tr class="'+(id===c.id?'me':'')+'"><td>'+(lo+k+1)+'</td><td>'+esc(C(id).nm)+'</td><td>'+r.p+'</td><td>'+(r.gf-r.ga)+'</td><td><b>'+r.pts+'</b></td></tr>';}).join('')+'</table><button class="btn sm" style="margin-top:8px" data-a="go" data-s="league">Full table</button></div>';
 /* alerts */
 var sq=squad(c),inj=sq.filter(function(p){return p.inj;}),ban=sq.filter(function(p){return p.ban;}),exp=sq.filter(function(p){return p.con<=1;});
 h+='<div class="card"><h3>Squad status</h3>'+
  (inj.length?'<div class="sm"><b class="b">Injured:</b> '+inj.map(function(p){return '<a href="#" data-a="pl" data-id="'+p.id+'">'+esc(p.nm)+' ('+p.inj+'w)</a>';}).join(', ')+'</div>':'<div class="sm g">No injuries</div>')+
  (ban.length?'<div class="sm"><b class="w">Suspended:</b> '+ban.map(function(p){return esc(p.nm);}).join(', ')+'</div>':'')+
  (exp.length?'<div class="sm"><b class="w">Contracts expiring:</b> '+exp.slice(0,6).map(function(p){return '<a href="#" data-a="pl" data-id="'+p.id+'">'+esc(p.nm)+'</a>';}).join(', ')+'</div>':'')+
  '<div class="sm" style="margin-top:6px">Avg fitness '+Math.round(sq.reduce(function(a,p){return a+p.fit;},0)/sq.length)+'% · Avg morale '+Math.round(sq.reduce(function(a,p){return a+p.mor;},0)/sq.length)+'</div></div>';
 /* stars */
 var top=sq.slice().sort(function(a,b){return b.ovr-a.ovr;}).slice(0,6);
 h+='<div class="card"><h3>Key players</h3><table>'+top.map(function(p){return '<tr class="cl" data-a="pl" data-id="'+p.id+'"><td>'+pb(p.pos)+'</td><td>'+esc(p.nm)+'</td><td>'+ob(p.ovr)+'</td><td>'+(p.form>=3?'<span class="g">▲</span>':p.form<=-3?'<span class="b">▼</span>':'●')+'</td></tr>';}).join('')+'</table></div>';
 var scorers=sq.filter(function(p){return p.s.g||p.s.as;}).sort(function(a,b){return b.s.g*2+b.s.as-(a.s.g*2+a.s.as);}).slice(0,5);
 h+='<div class="card"><h3>Top contributors</h3>'+(scorers.length?'<table><tr><th>Player</th><th>Apps</th><th>G</th><th>A</th></tr>'+scorers.map(function(p){return '<tr><td>'+esc(p.nm)+'</td><td>'+p.s.m+'</td><td>'+p.s.g+'</td><td>'+p.s.as+'</td></tr>';}).join('')+'</table>':'<div class="mut">Season has not started.</div>')+'</div>';
 var inb=G.inbox.slice(0,4);
 h+='<div class="card" style="grid-column:1/3"><h3>Latest messages</h3>'+inb.map(function(m){return '<div class="msg '+(m.type==='decision'&&!m.done?'dec':'')+'"><b>'+esc(m.title)+'</b><div class="sm mut">'+esc(m.body).slice(0,180)+'</div></div>';}).join('')+'<button class="btn sm" data-a="go" data-s="inbox">Open inbox</button></div></div>';
 return h;
};
SCR.inbox=function(){
 var h='<h2>Inbox</h2>',pd=pendingDecisions();
 if(pd.length)h+='<div class="card" style="border-color:var(--warn)"><b class="w">'+pd.length+' decision'+(pd.length>1?'s':'')+' need your attention before you can continue.</b></div>';
 G.inbox.forEach(function(m){if(m.type!=='decision')m.read=true;});
 h+=G.inbox.slice(0,50).map(function(m){
  var s='<div class="msg '+(m.type==='decision'&&!m.done?'dec':'')+(m.done?' done':'')+'"><div class="row"><b>'+esc(m.title)+'</b><span class="mut sm">'+dateOf(m.w,m.y)+'</span></div><div class="sm" style="margin:4px 0">'+esc(m.body)+'</div>';
  if(m.type==='decision'&&!m.done)s+=m.opts.map(function(o,i){return '<button class="opt" data-a="dec" data-m="'+m.id+'" data-i="'+i+'">'+esc(o.t)+'<small>'+esc(o.d)+'</small></button>';}).join('');
  else if(m.type==='decision')s+='<div class="sm a">→ '+esc(m.opts[m.choice].t)+(m.out?' · '+esc(m.out):'')+'</div>';
  if(m.type==='bid'&&!m.done)s+='<div class="row" style="margin-top:6px"><button class="btn p sm" data-a="bid" data-m="'+m.id+'" data-v="accept">Accept '+fmtM(m.data.fee)+'</button><button class="btn sm" data-a="bid" data-m="'+m.id+'" data-v="counter">Ask for +20%</button><button class="btn d sm" data-a="bid" data-m="'+m.id+'" data-v="reject">Reject</button><button class="btn sm" data-a="pl" data-id="'+m.data.pid+'">View player</button></div>';
  else if(m.type==='bid')s+='<div class="sm mut">'+esc(m.choice||'')+'</div>';
  if(m.type==='scout'&&m.data&&G.players[m.data.pid])s+='<button class="btn sm" data-a="pl" data-id="'+m.data.pid+'">View report</button>';
  return s+'</div>';}).join('');
 return h;
};
function sortBy(list,k,d){
 var get={ovr:function(p){return p.ovr;},pot:function(p){return p.pot;},age:function(p){return p.age;},nm:function(p){return p.nm;},pos:function(p){return POS.indexOf(p.pos);},fit:function(p){return p.fit;},mor:function(p){return p.mor;},chem:function(p){return p.chem;},con:function(p){return p.con;},wage:function(p){return p.wage;},val:function(p){return p.val;},form:function(p){return p.form;}}[k]||function(p){return p.ovr;};
 return list.sort(function(a,b){var x=get(a),y=get(b);return (x>y?1:x<y?-1:0)*d;});
}
function th(k,l){return '<th class="s" data-a="sort" data-k="'+k+'">'+l+(UI.sort.k===k?(UI.sort.d>0?' ▲':' ▼'):'')+'</th>';}
SCR.squad=function(){
 var c=U(),sq=squad(c);
 var h='<h2>First team squad ('+sq.length+'/36)</h2><div class="tabs">'+['ALL','GK','DEF','MID','ATT','DEPTH'].map(function(f){return '<button class="tab '+(UI.posf===f?'on':'')+'" data-a="posf" data-f="'+f+'">'+(f==='DEPTH'?'Squad depth':f)+'</button>';}).join('')+'<button class="btn sm" style="margin-left:auto" data-a="extall">Extend all contracts (+'+EXT_YEARS+'y)</button></div>';
 if(UI.posf==='DEPTH')return h+depthHtml(c);
 var gr={GK:['GK'],DEF:['CB','LB','RB'],MID:['CDM','CM','CAM'],ATT:['LW','RW','ST']};
 if(UI.posf!=='ALL')sq=sq.filter(function(p){return gr[UI.posf].indexOf(p.pos)>=0;});
 sq=sortBy(sq,UI.sort.k,UI.sort.d);
 h+='<div class="card" style="padding:6px"><table><tr>'+th('pos','Pos')+th('nm','Name')+th('age','Age')+th('ovr','OVR')+th('pot','POT')+'<th>Role</th>'+th('form','Form')+th('fit','Fit')+th('mor','Morale')+th('chem','Chem')+th('con','Con.')+th('wage','Wage')+th('val','Value')+'<th>Status</th><th></th></tr>'+
 sq.map(function(p){var st=p.inj?'<span class="b">Inj '+p.inj+'w</span>':p.ban?'<span class="w">Banned</span>':p.loan?'<span class="mut">On loan</span>':p.listed?'<span class="w">Listed</span>':'';
  return '<tr class="cl" data-a="pl" data-id="'+p.id+'"><td>'+pb(p.pos)+'</td><td>'+esc(p.nm)+' '+(p.fl.indexOf('L')>=0?'<span class="a" title="Club legend">♥</span>':'')+(p.fl.indexOf('R')>=0?'<span class="w" title="Final season">🎓</span>':'')+'</td><td>'+p.age+'</td><td>'+ob(p.ovr)+'</td><td class="mut">'+potStr(p)+potTrend(p)+'</td><td class="sm">'+roleOf(p,c)+'</td><td>'+(p.form>=3?'<span class="g">▲</span>':p.form<=-3?'<span class="b">▼</span>':'●')+' '+(p.rh&&p.rh.length?p.rh[p.rh.length-1].toFixed(1):'')+'</td><td>'+bar(p.fit)+'</td><td>'+bar(p.mor)+'</td><td>'+bar(p.chem)+'</td><td class="'+(p.con<=1?'w':'')+'">'+p.con+'y</td><td>'+fmtK(p.wage)+'</td><td>'+fmtM(p.val)+'</td><td>'+st+'</td><td>'+(p.lo?'':'<button class="btn d sm" data-a="release" data-id="'+p.id+'" title="Release on a free (press twice)">Release</button>')+'</td></tr>';}).join('')+'</table></div>';
 return h;
};
/* squad depth: one row per position in the current XI, the starter first, then the best backups for that slot.
   Players already starting somewhere else in the XI are left out. */
function depthHtml(c){
 var lu=lineupFor(c,true),xi=lu.xi,sl=FORM[lu.fm],L=G.lineup,inx={},onB={};
 xi.forEach(function(i){if(i)inx[i]=1;});(lu.bench||[]).forEach(function(i){onB[i]=1;});
 var sq=squad(c).filter(function(p){return !inx[p.id];});
 var tag=function(p){return p.inj?' <span class="b sm">Inj '+p.inj+'w</span>':p.ban?' <span class="w sm">Banned</span>':p.loan?' <span class="mut sm">On loan</span>':onB[p.id]?' <span class="a sm">Bench</span>':'';};
 var rows=sl.map(function(pos,i){
  var role=L.roles&&L.roles[i],st=xi[i]?P(xi[i]):null;
  var cand=sq.filter(function(p){return posPen(p,pos)<=12;}).sort(function(a,b){return eff(b,pos,c,role)-eff(a,pos,c,role);});
  if(cand.length<2)cand=cand.concat(sq.filter(function(p){return cand.indexOf(p)<0&&(pos==='GK')===(p.pos==='GK');}).sort(function(a,b){return eff(b,pos,c,role)-eff(a,pos,c,role);}).slice(0,2-cand.length));
  cand=cand.slice(0,5);
  var cell=function(p,first){var e=Math.round(eff(p,pos,c,role));return '<div class="dpl cl'+(first?' dst':'')+'" data-a="pl" data-id="'+p.id+'">'+(first?'':'<span class="mut sm">'+pb(p.pos)+'</span> ')+'<b>'+e+'</b> '+esc(p.nm)+' <span class="mut sm">'+p.age+'</span>'+tag(p)+'</div>';};
  return '<tr><td style="vertical-align:top">'+pb(pos)+'<div class="mut sm">'+esc(role?roleName(pos,role):'')+'</div></td><td style="vertical-align:top">'+(st?cell(st,true):'<span class="mut">empty</span>')+'</td><td>'+(cand.length?cand.map(function(p){return cell(p,false);}).join(''):'<span class="b sm">No cover</span>')+'</td></tr>';
 }).join('');
 return '<div class="card" style="padding:6px"><div class="sm" style="padding:4px 6px"><b>Squad depth · '+esc(lu.fm)+'</b> <span class="mut">· number = effective rating in that slot and role · players starting elsewhere are not listed</span></div><table class="depth"><tr><th>Pos</th><th>Starting</th><th>Backups (best first)</th></tr>'+rows+'</table></div>';
}
var YPOS={'4-3-3':[1,4,3,3],'4-2-3-1':[1,4,2,3,1],'4-4-2':[1,4,4,2],'3-5-2':[1,3,5,2],'4-1-4-1':[1,4,1,4,1],'5-3-2':[1,5,3,2],'3-4-3':[1,3,4,3],'4-3-2-1':[1,4,3,2,1],'4-3-3 (holding)':[1,4,3,3],'4-4-2 (diamond)':[1,4,1,2,1,2],'4-4-1-1':[1,4,4,1,1],'4-5-1':[1,4,5,1],'4-2-2-2':[1,4,2,2,2],'4-3-1-2':[1,4,3,1,2],'4-2-4':[1,4,2,4],'3-4-2-1':[1,3,4,2,1],'3-4-1-2':[1,3,4,1,2],'3-1-4-2':[1,3,1,4,2],'5-4-1':[1,5,4,1],'5-2-3':[1,5,2,3],'5-2-1-2':[1,5,2,1,2]};
SCR.tactics=function(){
 var c=U(),L=G.lineup,fm=L.fm,rows=YPOS[fm],xi=lineupFor(c,true).xi;if(L.auto)L.xi=xi.slice();
 var slots=FORM[fm],h='<h2>Tactics &amp; lineup</h2><div class="row wrap" style="margin-bottom:10px"><select data-c="fm">'+Object.keys(FORM).map(function(f){return '<option value="'+f+'" '+(f===fm?'selected':'')+'>'+f+' · comfort '+famOf(c,f)+'%</option>';}).join('')+'</select>'+seg2('ment',L.ment||'bal',MENT)+'<button class="btn '+(L.auto?'p':'')+'" data-a="auto">'+(L.auto?'Auto-pick ON':'Auto-pick XI')+'</button></div>';
 var pits='',idx=0;
 rows.forEach(function(n,r){for(var k=0;k<n;k++){var i=idx++,y=92-r*(80/(rows.length-1)),x=(k+1)/(n+1)*100,p=xi[i]?P(xi[i]):null,e=p?Math.round(eff(p,slots[i],c,L.roles&&L.roles[i])):0;
  pits+='<div class="slot '+(UI.selSlot===i?'sel':'')+'" style="left:'+x+'%;top:'+y+'%" data-a="slot" data-i="'+i+'"><div class="dot" style="'+(p&&posPen(p,slots[i])>5?'border-color:var(--warn)':'')+'">'+(p?Math.round(p.ovr):'?')+'</div><div class="nm">'+(p?esc(p.nm.split(' ').slice(-1)[0]):'empty')+'</div><div class="nm mut">'+(L.roles&&L.roles[i]?roleName(slots[i],L.roles[i]):slots[i])+(p?' · eff '+e:'')+'</div></div>';}});
 var tr=teamR(c,{xi:xi,fm:fm,ment:L.ment||'bal',roles:L.roles,tac:tacOf(L)});
 var left='<div class="pitch">'+pits+'</div><div class="row wrap"><span class="pill">ATT '+Math.round(tr.att)+'</span><span class="pill">MID '+Math.round(tr.mid)+'</span><span class="pill">DEF '+Math.round(tr.def)+'</span><span class="pill">Team spirit '+Math.round(c.tc)+'</span><span class="pill" title="How used the squad is to this formation and these instructions">Tactical comfort '+tr.cmf+'%</span></div>';
 /* right-hand column: roles for the whole XI, or (with a slot picked) that slot's roles and the players for it */
 var right='';
 if(UI.selSlot==null){
  right='<div class="card tacside"><div class="row"><b>Starting XI &amp; roles</b><span class="spacer"></span><span class="mut sm">Click a slot or a row to change the player</span></div><table>'+slots.map(function(s,i){var p=xi[i]?P(xi[i]):null,cr=(L.roles||[])[i]||roleKeys(s)[0];
   return '<tr><td class="cl" data-a="slot" data-i="'+i+'">'+pb(s)+'</td><td class="cl" data-a="slot" data-i="'+i+'">'+(p?esc(p.nm):'<span class="mut">empty</span>')+'</td><td>'+(p?ob(Math.round(eff(p,s,c,cr))):'')+'</td><td><select data-c="xrole" data-i="'+i+'">'+roleKeys(s).map(function(k){return '<option value="'+k+'" '+(cr===k?'selected':'')+'>'+roleName(s,k)+(p?' ('+Math.round(eff(p,s,c,k))+')':'')+'</option>';}).join('')+'</select></td></tr>';}).join('')+'</table><div class="mut sm" style="margin-top:6px">The number is the player\'s effective rating in that role: it depends on his attributes (pace, shooting, passing, dribbling, defending, physical).</div></div>';
 }else{
  var sp=slots[UI.selSlot],cr=(L.roles||[])[UI.selSlot]||roleKeys(sp)[0],sp_p=xi[UI.selSlot]?P(xi[UI.selSlot]):null;
  right='<div class="card tacside"><div class="row"><b>'+sp+' slot</b><span class="mut sm">'+(sp_p?esc(sp_p.nm):'empty')+'</span><span class="spacer"></span><button class="btn sm" data-a="slot" data-i="'+UI.selSlot+'">Done ✕</button></div>'+
   '<div class="sm" style="margin-top:8px"><b>Role</b>'+(sp_p?' <span class="mut">· his rating in each role</span>':'')+'</div><div class="row wrap" style="margin-top:4px">'+roleKeys(sp).map(function(k){return '<button class="btn sm '+(cr===k?'p':'')+'" data-a="role" data-k="'+k+'">'+roleName(sp,k)+(sp_p?' <b>'+Math.round(eff(sp_p,sp,c,k))+'</b>':'')+'</button>';}).join('')+'</div><div class="mut sm" style="margin:4px 0 8px">'+roleHint(roleMod(sp,cr))+'</div>';
  var inx={};xi.forEach(function(i){if(i)inx[i]=1;});
  var pool=squad(c).sort(function(a,b){return eff(b,sp,c,cr)-eff(a,sp,c,cr);});
  right+='<div class="sm"><b>Pick a player</b> <span class="mut">· sorted by rating as '+esc(roleName(sp,cr))+'</span></div><div class="tacpool"><table><tr><th>Pos</th><th>Name</th><th>OVR</th><th>As '+sp+'</th><th>Fit</th><th></th></tr>'+pool.map(function(p){var ok=avail(p);return '<tr class="'+(ok?'cl':'')+(xi[UI.selSlot]===p.id?' sel':'')+'" '+(ok?'data-a="assign" data-id="'+p.id+'"':'style="opacity:.45"')+'><td>'+pb(p.pos)+'</td><td>'+esc(p.nm)+'</td><td>'+ob(p.ovr)+'</td><td><b>'+Math.round(eff(p,sp,c,cr))+'</b></td><td>'+bar(p.fit)+'</td><td class="sm">'+(xi[UI.selSlot]===p.id?'<span class="a">Here</span>':inx[p.id]?'<span class="a">Starting</span>':p.inj?'<span class="b">Injured</span>':p.ban?'<span class="w">Banned</span>':p.fit<35?'Exhausted':'')+'</td></tr>';}).join('')+'</table></div></div>';
 }
 h+='<div class="tacgrid"><div>'+left+'</div><div>'+right+'</div></div>';
 h+=benchHtml(c,xi);
 var T=tacOf(L);
 h+='<div class="card" style="padding:10px;margin-top:10px"><div class="row wrap"><b>Team instructions</b><span class="spacer"></span><span class="sm">Formation comfort <b>'+famOf(c,fm)+'%</b> · Instruction comfort <b>'+tacFam(c,L.tac)+'%</b></span></div>'+
  '<div class="mut sm" style="margin:4px 0 8px">Comfort grows every match you play with the same shape and instructions (faster with Tactical cohesion training) and fades slowly for ones you stop using. Similar formations share some comfort. Low comfort costs up to 3-4 points on every line; full comfort adds about 2.</div>'+
  '<div class="grid g2">'+TAC_OPTS.map(function(q){var k=q[0],cur=T[k],o=q[2].filter(function(x){return x[0]===cur;})[0];
   return '<div><div class="sm"><b>'+q[1]+'</b></div><div class="seg" style="margin:4px 0">'+q[2].map(function(x){var f=(c.tf&&c.tf[k+':'+x[0]]!=null)?c.tf[k+':'+x[0]]:tfDefault(k,x[0]);return '<button data-a="tac" data-k="'+k+'" data-v="'+x[0]+'" class="'+(cur===x[0]?'on':'')+'" title="Comfort '+Math.round(f)+'%">'+x[1]+'</button>';}).join('')+'</div><div class="mut sm">'+o[2]+'</div></div>';}).join('')+'</div></div>';
 if(typeof spCardHtml==='function')h+=spCardHtml(c,xi);
 var inx2={};xi.forEach(function(i){if(i)inx2[i]=1;});var bn2={};lineupFor(c,true).bench.forEach(function(i){bn2[i]=1;});
 h+='<div class="card" style="padding:6px;margin-top:10px"><div class="sm" style="padding:4px 6px"><b>Full squad</b></div><table><tr><th>Pos</th><th>Name</th><th>OVR</th><th>Fit</th><th>Form</th><th>Chem</th><th></th></tr>'+squad(c).sort(function(a,b){return b.ovr-a.ovr;}).map(function(p){return '<tr class="cl" data-a="pl" data-id="'+p.id+'"><td>'+pb(p.pos)+'</td><td>'+esc(p.nm)+'</td><td>'+ob(p.ovr)+'</td><td>'+bar(p.fit)+'</td><td>'+(p.form>=3?'<span class="g">▲</span>':p.form<=-3?'<span class="b">▼</span>':'●')+'</td><td>'+bar(p.chem)+'</td><td class="sm">'+(inx2[p.id]?'<span class="a">Starting</span>':bn2[p.id]?'<span class="mut">Bench</span>':p.inj?'<span class="b">Injured</span>':p.ban?'<span class="w">Banned</span>':p.fit<35?'Exhausted':'')+'</td></tr>';}).join('')+'</table></div>';
 return h;
};
/* substitutes bench: BENCH_N players picked by the manager; empty places are filled automatically on match day */
function benchHtml(c,xi){
 var L=G.lineup,lu=lineupFor(c,true),bench=lu.bench,mine={},inx={},onB={};
 (L.bench||[]).forEach(function(i){mine[i]=1;});xi.forEach(function(i){if(i)inx[i]=1;});bench.forEach(function(i){onB[i]=1;});
 var gk=bench.some(function(i){return P(i).pos==='GK';});
 var rows=bench.map(function(id,i){var p=P(id);return '<tr><td class="mut sm">'+(i+1)+'</td><td>'+pb(p.pos)+'</td><td class="cl" data-a="pl" data-id="'+id+'">'+esc(p.nm)+'</td><td>'+ob(p.ovr)+'</td><td>'+bar(p.fit)+'</td><td class="sm">'+(mine[id]?'<button class="btn sm" data-a="bout" data-id="'+id+'">Remove</button>':'<span class="mut" title="Filled automatically. Pick your own players to replace">auto</span>')+'</td></tr>';}).join('');
 var pool=squad(c).filter(function(p){return !inx[p.id]&&!mine[p.id];}).sort(function(a,b){return POS.indexOf(a.pos)-POS.indexOf(b.pos)||b.ovr-a.ovr;});
 var add=pool.map(function(p){var ok=avail(p);return '<tr class="'+(ok?'cl':'')+'" '+(ok?'data-a="bin" data-id="'+p.id+'"':'style="opacity:.45"')+'><td>'+pb(p.pos)+'</td><td>'+esc(p.nm)+'</td><td>'+ob(p.ovr)+'</td><td>'+bar(p.fit)+'</td><td class="sm">'+(p.inj?'<span class="b">Injured</span>':p.ban?'<span class="w">Banned</span>':p.loan?'<span class="mut">On loan</span>':onB[p.id]?'<span class="mut">auto pick</span>':'+ Add')+'</td></tr>';}).join('');
 return '<div class="card" style="padding:10px;margin-top:10px"><div class="row wrap"><b>Substitutes bench ('+(L.bench||[]).filter(function(i){return onB[i];}).length+'/'+BENCH_N+' picked)</b><span class="spacer"></span><button class="btn sm" data-a="bauto">Auto-pick bench</button><button class="btn sm" data-a="bclear">Clear</button></div>'+
  '<div class="mut sm" style="margin:4px 0 8px">These '+BENCH_N+' are your options for substitutions during matches. Empty places are filled automatically with your best available players. Bench players grow a little slower than starters but still develop, much faster than players left out of the matchday squad.'+(gk?'':' <span class="w">No goalkeeper on the bench.</span>')+'</div>'+
  '<div class="grid g2"><div><table>'+(rows||'<tr><td class="mut">Bench is empty</td></tr>')+'</table></div><div><div class="sm"><b>Add a player</b></div><div class="tacpool"><table>'+add+'</table></div></div></div></div>';
}
function roleHint(o){var t=[];if(o.a)t.push((o.a>0?'+':'')+'attack');if(o.m)t.push((o.m>0?'+':'')+'midfield');if(o.d)t.push((o.d>0?'+':'')+'defence');if(o.gw)t.push(o.gw>1?'more goals':'fewer goals');if(o.aw)t.push(o.aw>1?'more assists':'fewer assists');return t.length?'Effect: '+t.join(', '):'Standard role, no changes.';}
function seg2(name,cur,opts){return '<div class="seg" style="min-width:260px">'+opts.map(function(o){return '<button data-a="seg2" data-k="'+name+'" data-v="'+o[0]+'" class="'+(cur===o[0]?'on':'')+'">'+o[1]+'</button>';}).join('')+'</div>';}
function playerRow(p,extra){
 var ov=ovrView(p),it=p.club===G.user?null:interest(p,U(),{role:'rot'}),cl=p.club?C(p.club):null;
 return '<tr class="cl" data-a="pl" data-id="'+p.id+'"><td>'+pb(p.pos)+'</td><td>'+esc(p.nm)+' '+(p.fl.indexOf('L')>=0?'<span class="a">♥</span>':'')+(p.fl.indexOf('R')>=0?'<span class="w">🎓</span>':'')+'</td><td>'+p.age+'</td><td>'+ob(ov.v,(ov.fuzzy?'~':'')+ov.v)+'</td><td class="mut">'+potStr(p)+'</td><td>'+(cl?esc(cl.nm):'<span class="a">Free agent</span>')+'</td><td class="sm mut">'+(cl?esc(LG[cl.lg].n):'')+'</td><td>'+(p.club?fmtM(askPrice(p,U())):'Free')+'</td><td>'+fmtK(wageDemand(p,U()))+'</td><td>'+(it?(it.ok?'<span class="g" title="'+esc(it.reasons.join('; '))+'">● '+it.score+'</span>':'<span class="b" title="'+esc(it.reasons.join('; '))+'">✕ '+esc(it.reasons[0]||'')+'</span>'):'')+'</td></tr>';
}
function playerTable(list){return '<table class="ptab"><tr><th>Pos</th><th>Name</th><th>Age</th><th>OVR</th><th>POT</th><th>Club</th><th>League</th><th>Price</th><th>Wage</th><th>Interest</th></tr>'+list.map(playerRow).join('')+'</table>';}
function searchPlayers(){
 var f=UI.ts,q=f.q.toLowerCase(),out=[];
 var gr={GK:['GK'],RB:['RB'],CB:['CB'],LB:['LB'],CDM:['CDM'],CM:['CM'],CAM:['CAM'],RW:['RW'],LW:['LW'],ST:['ST'],DEF:['CB','LB','RB'],FB:['LB','RB'],MID:['CDM','CM','CAM'],WING:['LW','RW'],ATT:['LW','RW','ST','CAM']};
 Object.keys(G.players).forEach(function(id){
  var p=G.players[id];if(p.club===G.user||(p.un&&!G.know[id])||p.loan)return;
  if(q&&p.nm.toLowerCase().indexOf(q)<0)return;
  if(f.pos!=='ALL'&&gr[f.pos].indexOf(p.pos)<0)return;
  if(f.minO&&p.ovr<+f.minO)return;if(f.maxAge&&p.age>+f.maxAge)return;
  if(f.lg==='LEG'){if(!p.regen)return;}   /* legend regens (legends.js), wherever they play */
  else if(f.lg!=='ALL'){var cl=p.club&&C(p.club);if(!cl||cl.lg!==f.lg)return;}
  if(f.maxFee&&p.club&&askPrice(p,U())>+f.maxFee)return;
  out.push(p);
 });
 out.sort(function(a,b){return f.sort==='pot'?b.pot-a.pot:f.sort==='val'?b.val-a.val:f.sort==='age'?a.age-b.age:b.ovr-a.ovr;});
 return out.slice(0,f.lg==='LEG'?260:60);
}
SCR.transfers=function(){
 var tab=UI.tab.tr||'search',c=U();
 var h='<h2>Transfers</h2><div class="card" style="padding:10px"><b class="'+(windowOpen()?'g':'b')+'">'+(windowOpen()?windowName()+' window open · '+windowLeft()+' week(s) left':'Window closed')+'</b> <span class="mut sm">· Transfer budget '+fmtM(c.tb)+' · Wage space '+fmtK(c.wb-sumWage(c))+'/wk (wages never reduce your transfer budget)</span></div>';
 var bids=G.inbox.filter(function(m){return m.type==='bid'&&!m.done;}).length;
 h+='<div class="tabs">'+[['search','Search'],['short','Shortlist ('+G.shortlist.length+')'],['sell','Sell / Loan'],['free','Free agents']].concat(Object.keys(G.players).some(function(id){return G.players[id].regen;})?[['legends','★ Legends']]:[]).concat([['bids','Offers received'+(bids?' ('+bids+')':'')]]).map(function(t){return '<button class="tab '+(tab===t[0]?'on':'')+'" data-a="ttab" data-t="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>';
 if(tab==='search'){var f=UI.ts;
  h+='<div class="card"><div class="row wrap"><label class="f">Name<input data-c="ts" data-k="q" value="'+esc(f.q)+'" placeholder="Player name"></label><label class="f">Position<select data-c="ts" data-k="pos">'+['ALL','GK','RB','CB','LB','CDM','CM','CAM','RW','LW','ST','DEF','FB','MID','WING','ATT'].map(function(x){return '<option '+(x===f.pos?'selected':'')+'>'+x+'</option>';}).join('')+'</select></label><label class="f">Min OVR<input data-c="ts" data-k="minO" type="number" value="'+f.minO+'" style="width:70px"></label><label class="f">Max age<input data-c="ts" data-k="maxAge" type="number" value="'+f.maxAge+'" style="width:70px"></label><label class="f">Max price £m<input data-c="ts" data-k="maxFee" type="number" value="'+f.maxFee+'" style="width:90px"></label><label class="f">League<select data-c="ts" data-k="lg"><option value="ALL">All leagues</option>'+(Object.keys(G.players).some(function(id){return G.players[id].regen;})?'<option value="LEG" '+(f.lg==='LEG'?'selected':'')+'>★ Legends (Icons and Heroes)</option>':'')+LEAGUES.map(function(l){return '<option value="'+l.id+'" '+(l.id===f.lg?'selected':'')+'>'+esc(l.n)+'</option>';}).join('')+'</select></label><label class="f">Sort<select data-c="ts" data-k="sort">'+[['ovr','Overall'],['pot','Potential'],['val','Value'],['age','Youngest']].map(function(o){return '<option value="'+o[0]+'" '+(o[0]===f.sort?'selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label></div></div><div class="card" style="padding:6px" id="tres">'+playerTable(searchPlayers())+'</div><div class="mut sm">Interest: ● = would join you right now. ✕ shows why not (ambition, CL football, division, wages, playing time...). Potential brackets depend on your scouts. Ratings under 22 are approximate.</div>';}
 else if(tab==='short'){h+='<div class="card" style="padding:6px">'+(G.shortlist.length?playerTable(G.shortlist.map(P).filter(Boolean)):'<div class="mut" style="padding:10px">Shortlist is empty. Open a player and press "Shortlist".</div>')+'</div>';}
 else if(tab==='legends'){var lgs=Object.keys(G.players).map(P).filter(function(p){return p&&p.regen&&p.club!==G.user;}).sort(function(a,b){return b.pot-a.pot||b.ovr-a.ovr;});h+='<div class="mut sm" style="margin:6px 0">Every Icon and Hero legend regen in this world that is not at your club ('+lgs.length+'), highest potential first. Free agents cost no fee.</div><div class="card" style="padding:6px">'+playerTable(lgs)+'</div>';}
 else if(tab==='free'){var fa=G.fa.map(P).filter(function(p){return p&&(!p.un||G.know[p.id]);}).sort(function(a,b){return b.ovr-a.ovr;}).slice(0,50);h+='<div class="card" style="padding:6px">'+playerTable(fa)+'</div>';}
 else if(tab==='bids'){var ms=G.inbox.filter(function(m){return m.type==='bid';}).slice(0,20);h+=ms.length?ms.map(function(m){return '<div class="msg '+(m.done?'done':'')+'"><b>'+esc(m.title)+'</b><div class="sm">'+esc(m.body)+'</div>'+(!m.done?'<div class="row" style="margin-top:6px"><button class="btn p sm" data-a="bid" data-m="'+m.id+'" data-v="accept">Accept '+fmtM(m.data.fee)+'</button><button class="btn sm" data-a="bid" data-m="'+m.id+'" data-v="counter">Ask +20%</button><button class="btn d sm" data-a="bid" data-m="'+m.id+'" data-v="reject">Reject</button></div>':'<div class="sm mut">'+esc(m.choice||'')+'</div>')+'</div>';}).join(''):'<div class="mut">No offers yet. List players for sale to attract bids.</div>';}
 else{var sq=squad(c).sort(function(a,b){return b.val-a.val;});h+='<div class="card" style="padding:6px"><table><tr><th>Pos</th><th>Name</th><th>Age</th><th>OVR</th><th>Value</th><th>Wage</th><th>Con.</th><th></th></tr>'+sq.map(function(p){return '<tr><td>'+pb(p.pos)+'</td><td><a href="#" data-a="pl" data-id="'+p.id+'">'+esc(p.nm)+'</a></td><td>'+p.age+'</td><td>'+ob(p.ovr)+'</td><td>'+fmtM(p.val)+'</td><td>'+fmtK(p.wage)+'</td><td>'+p.con+'y</td><td>'+(p.lo?'<span class="mut sm">On loan from '+esc(C(p.lo.c).nm)+'</span>':p.fl.indexOf('L')>=0||p.fl.indexOf('R')>=0?'<span class="mut sm">Untouchable</span>':'<button class="btn sm" data-a="list" data-id="'+p.id+'">'+(p.listed?'Unlist':'List for sale')+'</button>')+(p.loan?' <button class="btn sm" data-a="recall" data-id="'+p.id+'">Recall (loan: '+esc(C(p.loan).nm)+')</button>':p.lo?'':' <button class="btn sm" data-a="loanopen" data-id="'+p.id+'">Loan out</button>')+'</td></tr>';}).join('')+'</table></div>';}
 return h;
};
SCR.scouting=function(){
 var c=U(),sc=c.st.scouts;
 var h='<h2>Scouting network</h2><div class="mut sm" style="margin-bottom:10px">Better scouts give tighter current-rating estimates and narrower potential brackets, and find better talent. Repeated reports on the same player sharpen the picture. Scouts also uncover unsigned youngsters.</div><div class="grid g2">';
 h+='<div><h3>Your scouts ('+sc.length+'/5)</h3>'+(sc.map(function(s){return '<div class="card"><div class="row"><b>'+esc(s.nm)+'</b>'+stars(s.ab)+'<span class="spacer"></span><span class="mut sm">'+s.found+' reports</span><button class="btn d sm" data-a="fire" data-id="'+s.id+'">Dismiss</button></div><div class="row wrap" style="margin-top:8px"><label class="f">Region<select data-c="sc" data-id="'+s.id+'" data-k="reg">'+Object.keys(REGIONS).map(function(r){return '<option '+(r===s.reg?'selected':'')+'>'+esc(r)+'</option>';}).join('')+'</select></label><label class="f">Focus<select data-c="sc" data-id="'+s.id+'" data-k="foc">'+[['youth','Youth (15-19)'],['young','Young (up to 22)'],['any','Any age']].map(function(o){return '<option value="'+o[0]+'" '+(o[0]===s.foc?'selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label><label class="f">Position<select data-c="sc" data-id="'+s.id+'" data-k="pos">'+['any'].concat(POS).map(function(x){return '<option '+(x===s.pos?'selected':'')+'>'+x+'</option>';}).join('')+'</select></label></div><div class="mut sm" style="margin-top:6px">Rating accuracy ±'+[5,4,3,2,1][s.ab-1]+' · Potential bracket width ~'+[24,18,13,9,6][s.ab-1]+'</div></div>';}).join('')||'<div class="mut">No scouts. Hire one.</div>')+
 '<h3 style="margin-top:14px">Available scouts</h3>'+G.scoutPool.map(function(s,i){return '<div class="card row"><div><b>'+esc(s.nm)+'</b><div>'+stars(s.ab)+'</div></div><span class="spacer"></span><button class="btn p sm" data-a="hire" data-i="'+i+'">Hire · '+fmtM(s.cost)+'</button></div>';}).join('')+'</div>';
 h+='<div><h3>Recent reports</h3>'+((G.reports||[]).slice(0,18).map(function(r){var p=G.players[r.pid];if(!p)return '';var ov=ovrView(p);return '<div class="card" style="padding:10px"><div class="row">'+pb(p.pos)+'<b>'+esc(p.nm)+'</b><span class="mut sm">'+p.age+' · '+esc(p.nat)+' · '+(p.club?esc(C(p.club).nm):'<span class="a">Unattached</span>')+'</span></div><div class="row wrap" style="margin-top:6px"><span>Now '+ob(ov.v,(ov.fuzzy?'~':'')+ov.v)+'</span><span>Potential <b class="a">'+potStr(p)+'</b></span><span class="mut sm">via '+esc(r.scn)+' ('+esc(r.reg)+')</span></div><div class="row wrap" style="margin-top:6px"><button class="btn sm" data-a="pl" data-id="'+p.id+'">Open</button><button class="btn sm" data-a="short" data-id="'+p.id+'">Shortlist</button><button class="btn sm" data-a="scoutmore" data-id="'+p.id+'">Scout further · £50k</button></div></div>';}).join('')||'<div class="mut">No reports yet. Assign regions and keep playing weeks.</div>')+'</div></div>';
 return h;
};
function upCost(l){return Math.round((l*0.9+0.6)*10)/10;}
SCR.club=function(){
 var c=U(),sq=squad(c),w=sumWage(c);
 var h='<h2>Club</h2><div class="grid g2"><div class="card"><h3>Finances</h3><div class="kv"><span>Transfer budget</span><b class="a">'+fmtM(c.tb)+'</b><span>Wage budget</span><b>'+fmtK(c.wb)+'/wk</b><span>Current wage bill</span><b>'+fmtK(w)+'/wk</b><span>Wage space</span><b class="'+(c.wb-w<0?'b':'g')+'">'+fmtK(c.wb-w)+'/wk</b><span>Squad value</span><b>'+fmtM(sumVal(c))+'</b></div><div class="mut sm" style="margin-top:8px">Wages are covered by a separate wage budget, so they never eat into transfer funds. Retreats, scouts and upgrades are paid from the transfer budget.</div></div>';
 var staff=[['ych','Youth coach',c.st.ych,c.st]];   /* coaches, physios, assistant and scouts: Staff screen (staff.js) */
 var fac=[['tr','Training ground',c.fac.tr,c.fac],['yo','Academy facilities',c.fac.yo,c.fac]];
 h+='<div class="card"><h3>Staff &amp; facilities</h3><div class="row" style="margin-bottom:6px"><span class="mut sm">Coaches, physios, assistant manager and scouts</span><span class="spacer"></span><button class="btn sm" data-a="go" data-s="staff">Open Staff →</button></div><table>'+staff.map(function(s){return '<tr><td>'+s[1]+'</td><td>'+stars(s[2])+'</td><td class="r">'+(s[2]<5?'<button class="btn sm" data-a="upg" data-g="st" data-k="'+s[0]+'">Upgrade '+fmtM(upCost(s[2]))+'</button>':'<span class="mut sm">Max</span>')+'</td></tr>';}).join('')+fac.map(function(s){return '<tr><td>'+s[1]+'</td><td>'+stars(s[2])+'</td><td class="r">'+(s[2]<5?'<button class="btn sm" data-a="upg" data-g="fac" data-k="'+s[0]+'">Upgrade '+fmtM(upCost(s[2])*3)+'</button>':'<span class="mut sm">Max</span>')+'</td></tr>';}).join('')+'</table></div></div>';
 var low=sq.slice().sort(function(a,b){return a.chem-b.chem;}).slice(0,6),xi=autoXI(c,c.fm).filter(Boolean).map(P),ac=xi.reduce(function(a,p){return a+p.chem;},0)/Math.max(1,xi.length);
 h+='<div class="grid g2"><div class="card"><h3>Chemistry</h3><div class="kv"><span>Team spirit</span><span>'+Math.round(c.tc)+' '+bar(c.tc)+'</span><span>Avg starting-XI chemistry</span><span>'+Math.round(ac)+' '+bar(ac)+'</span><span>Recent form</span><span>'+c.form.map(function(x){return x>0?'<span class="g">W</span>':x<0?'<span class="b">L</span>':'<span class="w">D</span>';}).join(' ')+'</span></div><div class="mut sm" style="margin:8px 0">New signings start with low chemistry and build it the more they play. Team spirit rises with wins and retreats, and falls after losing streaks.</div><h3>Lowest player chemistry</h3>'+low.map(function(p){return '<div class="row sm"><span style="width:150px">'+esc(p.nm)+'</span>'+bar(p.chem)+'<span>'+Math.round(p.chem)+'</span></div>';}).join('')+'</div>';
 if(!UI.retOpts)UI.retOpts=retreatOptions();
 var ic={beach:'🏖️',luxury:'🥂',party:'🎉',adventure:'🧗',culture:'🏛️',cold:'❄️'};
 h+='<div class="card"><h3>Team retreat</h3><div class="mut sm" style="margin-bottom:8px">Fly the squad somewhere for a few days. Costs transfer budget, boosts spirit and morale, and helps most after a slump. '+(G.cool>0?'<b class="w">Available again in '+G.cool+' weeks.</b>':'')+'</div>'+UI.retOpts.map(function(o,i){return '<button class="opt" data-a="retreat" data-i="'+i+'" '+(G.cool>0?'disabled':'')+'>'+ic[o.k]+' '+esc(o.n)+' <b style="float:right">'+fmtM(o.cost)+'</b><small>'+({beach:'Relaxing: spirit &amp; fitness',luxury:'Luxury: big morale &amp; fitness boost',party:'Social: good spirit, risk of incidents',adventure:'Team-building: big chemistry boost, small injury risk',culture:'Cultural trip: steady spirit &amp; chemistry',cold:'Training camp: spirit and cohesion'}[o.k])+'</small></button>';}).join('')+'<button class="btn sm" data-a="retnew">Other destinations</button></div></div>';
 h+='<div class="card"><h3>Club legends</h3>'+(c.st.legends.length?c.st.legends.map(function(l){return '<div>'+esc(l.nm)+' <span class="mut sm">retired '+l.y+' and joined the staff</span></div>';}).join(''):'<span class="mut sm">Players who love the club retire here and join the coaching staff.</span>')+'</div>';
 return h;
};
SCR.league=function(){
 var lid=UI.lgView||U().lg,l=LG[lid],tb=sortTable(lid),t=G.tab[lid],n=tb.length;
 var h='<h2>'+esc(l.n)+'</h2><div class="row wrap" style="margin-bottom:10px"><select data-c="lgv">'+LEAGUES.map(function(x){return '<option value="'+x.id+'" '+(x.id===lid?'selected':'')+'>'+esc(x.n)+' ('+esc(x.c)+')</option>';}).join('')+'</select></div>';
 h+='<div class="grid g2"><div class="card" style="padding:6px"><table><tr><th>#</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>'+tb.map(function(id,i){var r=t[id],z=l.ucl&&i<l.ucl?'box-shadow:inset 3px 0 0 var(--acc2)':l.up&&i<l.ud?'box-shadow:inset 3px 0 0 var(--good)':l.down&&i>=n-l.ud?'box-shadow:inset 3px 0 0 var(--bad)':'';return '<tr class="'+(id===G.user?'me':'')+'"><td style="'+z+'">'+(i+1)+'</td><td>'+esc(C(id).nm)+'</td><td>'+r.p+'</td><td>'+r.w+'</td><td>'+r.d+'</td><td>'+r.l+'</td><td>'+(r.gf-r.ga)+'</td><td><b>'+r.pts+'</b></td></tr>';}).join('')+'</table><div class="mut sm" style="padding:6px"><span style="color:var(--acc2)">▌</span>Champions League <span style="color:var(--good)">▌</span>Promotion <span style="color:var(--bad)">▌</span>Relegation</div></div>';
 var pl=[];G.leagues[lid].ids.forEach(function(id){C(id).sq.forEach(function(pid){var p=G.players[pid];if(p&&p.s.g>0)pl.push(p);});});pl.sort(function(a,b){return b.s.g-a.s.g||b.s.as-a.s.as;});
 h+='<div><div class="card" style="padding:6px"><h3 style="padding:6px">Top scorers</h3><table><tr><th>Player</th><th>Club</th><th>G</th><th>A</th></tr>'+pl.slice(0,12).map(function(p){return '<tr class="cl" data-a="pl" data-id="'+p.id+'"><td>'+esc(p.nm)+'</td><td>'+esc(C(p.club).nm)+'</td><td><b>'+p.s.g+'</b></td><td>'+p.s.as+'</td></tr>';}).join('')+'</table></div>';
 var nr=0;G.lw[lid].forEach(function(w,r){if(!nr&&w>G.week)nr=r+1;});
 if(nr){h+='<div class="card" style="padding:10px"><h3>Next round (R'+nr+')</h3>'+G.fix[lid][nr-1].map(function(m){return '<div class="sm">'+esc(C(m[0]).nm)+' v '+esc(C(m[1]).nm)+'</div>';}).join('')+'</div>';}
 return h+'</div></div>';
};
SCR.comps=function(){
 var c=U(),tab=UI.ctab||'cup',h='<h2>Competitions</h2>';
 var ck=LG[c.lg].cup,cp=G.cups[ck];
 var tabs=[];if(cp)tabs.push(['cup',cp.nm]);
 ['ucl','uel'].forEach(function(k){if(G.eu[k])tabs.push([k,G.eu[k].nm]);});
 if(!tabs.some(function(t){return t[0]===tab;}))tab=tabs[0]?tabs[0][0]:'cup';
 h+='<div class="tabs">'+tabs.map(function(t){return '<button class="tab'+(t[0]===tab?' on':'')+'" data-a="ctab" data-id="'+t[0]+'">'+esc(t[1])+'</button>';}).join('')+'</div>';
 function nm(id){return '<span class="'+(id===G.user?'a':'')+'">'+esc(C(id).nm)+'</span>';}
 if(tab==='cup'&&cp){
  h+='<div class="card"><h3>'+esc(cp.nm)+'</h3><div class="sm">'+(cp.done?'Winner: <b class="a">'+esc(C(cp.champ).nm)+'</b>':CUPRN[8-cp.nr+cp.rnd]+' next · '+cp.alive.length+' clubs left')+'</div><div class="sm" style="margin:6px 0">'+(cp.alive.indexOf(G.user)>=0?'<b class="g">You are still in!</b>':'<span class="b">You are out.</span>')+'</div></div>';
  if(cp.dr&&!cp.done){var wkn=cp.wk[cp.rnd];h+='<div class="card"><h3>Draw · '+CUPRN[8-cp.nr+cp.rnd]+' (week '+wkn+')</h3>'+(cp.dr.byes.length?'<div class="sm mut" style="margin-bottom:6px">'+cp.dr.byes.length+' seeded clubs have a bye.'+(cp.dr.byes.indexOf(G.user)>=0?' <b class="g">That includes you.</b>':'')+'</div>':'')+'<div class="grid g2">'+cp.dr.pairs.map(function(p){return '<div class="sm">'+nm(p[0])+' v '+nm(p[1])+'</div>';}).join('')+'</div></div>';}
  cp.log.slice().reverse().forEach(function(l){h+='<div class="card"><h3>'+esc(l.rn)+' · results</h3><div class="grid g2">'+l.res.map(function(r){return '<div class="sm">'+nm(r.h)+' <b>'+r.gh+'-'+r.ga+'</b> '+nm(r.a)+(r.pens?' <span class="mut">(pens, '+esc(C(r.w).nm)+')</span>':'')+'</div>';}).join('')+'</div></div>';});
 }else if(G.eu[tab]){
  var E=G.eu[tab];
  var nx=E.sched[E.i];
  h+='<div class="card"><h3>'+esc(E.nm)+'</h3><div class="sm">'+(E.champ?'Winner: <b class="a">'+esc(C(E.champ).nm)+'</b>':nx?(nx.k==='g'?'Group stage, matchday '+(nx.i+1):E.stages[nx.s]+(nx.k==='l'?' (leg '+nx.l+')':''))+' next, week '+nx.w:'Finished')+'</div><div class="sm" style="margin:6px 0">'+(E.all.indexOf(G.user)<0?'<span class="mut">Your club did not qualify.</span>':E.alive.indexOf(G.user)>=0?'<b class="g">You are still in!</b>':'<span class="b">You are out.</span>')+'</div></div>';
  if(E.ties.length&&!E.champ){h+='<div class="card"><h3>'+esc(E.stages[E.stageNow])+' · ties</h3><div class="grid g2">'+E.ties.map(function(t){return '<div class="sm">'+nm(t.h)+' v '+nm(t.a)+(t.r[0]?' <span class="mut">· 1st leg '+t.r[0][0]+'-'+t.r[0][1]+'</span>':'')+'</div>';}).join('')+'</div></div>';}
  E.hist.slice().reverse().forEach(function(x){h+='<div class="card"><h3>'+esc(E.stages[x.s])+' · results</h3><div class="grid g2">'+x.ties.map(function(t){return '<div class="sm">'+nm(t.h)+' v '+nm(t.a)+' <b>'+(x.s===E.stages.length-1?t.agg:t.r[0][0]+'-'+t.r[0][1]+', '+t.r[1][1]+'-'+t.r[1][0]+' (agg '+t.agg+')')+'</b>'+(t.pens?' pens':'')+' → '+nm(t.w)+'</div>';}).join('')+'</div></div>';});
  h+='<div class="grid g2">'+E.groups.map(function(_,g){var tb=euTable(E,g);return '<div class="card" style="padding:10px"><h3>Group '+String.fromCharCode(65+g)+'</h3><table><tr><th></th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>'+tb.map(function(id,i){var r=E.gt[id];return '<tr class="'+(id===G.user?'me':'')+'"><td>'+(i<2?'<span class="g">▲</span> ':'')+esc(C(id).nm)+'</td><td>'+r.p+'</td><td>'+r.w+'</td><td>'+r.d+'</td><td>'+r.l+'</td><td>'+(r.gf-r.ga)+'</td><td><b>'+r.pts+'</b></td></tr>';}).join('')+'</table></div>';}).join('')+'</div>';
 }
 return h;
};
SCR.board=function(){
 var c=U(),B=G.board,h='<h2>Board &amp; expectations</h2><div class="grid g2"><div class="card"><h3>This season</h3><div class="kv"><span>League</span><b>'+esc(B.lgTxt)+'</b>'+(B.cupTxt?'<span>Cup</span><b>'+esc(B.cupTxt)+'</b>':'')+(B.euTxt?'<span>Europe</span><b>'+esc(B.euTxt)+'</b>':'')+'<span>Current position</span><b>'+rankOf(c.id)+'</b><span>Confidence</span><b>'+Math.round(B.conf)+'% '+bar(B.conf)+'</b></div><div class="mut sm" style="margin-top:10px">Objectives are based on your squad strength compared with the rest of the league and your club\'s standing. Success nudges expectations up gradually, never into demanding every trophy.</div></div>';
 h+='<div class="card"><h3>Settings</h3><div class="kv"><span>Transfer realism</span><b>'+G.set.real+'</b><span>Board objectives</span><b>'+G.set.board+'</b><span>Sacking</span><b>'+G.set.sack+'</b>'+(typeof wsSummaryHtml==='function'?wsSummaryHtml():'')+'</div></div></div>';
 h+='<div class="card"><h3>History</h3><table><tr><th>Season</th><th>League</th><th>Finish</th><th>Board</th></tr>'+(c.hist.slice().reverse().map(function(r){return '<tr><td>'+seasonLabel(r.y)+'</td><td>'+esc(LG[r.lg].n)+'</td><td>'+r.fin+'</td><td>'+r.conf+'%</td></tr>';}).join('')||'<tr><td colspan="4" class="mut">First season in charge.</td></tr>')+'</table></div>';
 return h;
};
SCR.menu=function(){
 return '<h2>Menu</h2><div class="card"><div class="row wrap"><button class="btn p" data-a="save">💾 Save game</button><button class="btn" data-a="loadgame">📂 Load save</button><button class="btn d" data-a="newgame">New career</button></div><div class="mut sm" style="margin-top:8px">Saves are stored in your browser (IndexedDB).</div></div><div class="card"><h3>How things work</h3><ul class="sm"><li><b>Player interest:</b> big names want Champions League football, a top division and a club of their standing. Money alone is not enough.</li><li><b>Club-loving players</b> (♥) never leave; 🎓 players are on their final season and will join the coaching staff.</li><li><b>Scouts</b> give approximate ratings for under-22s and a potential bracket. Better scouts narrow it.</li><li><b>Decisions</b> pop up after matches and during the week. You must answer them before continuing.</li></ul></div>';
};

/* ---------- player modal ---------- */
function plModal(id){
 var p=P(id);if(!p)return;var c=U(),own=p.club===G.user||c.yth.indexOf(id)>=0,cl=p.club?C(p.club):null,ov=ovrView(p);
 var lbl=p.pos==='GK'?['DIV','HAN','KIC','REF','SPD','POS']:['PAC','SHO','PAS','DRI','DEF','PHY'];
 var h='<div class="row">'+(cl?crest(cl,46):'<div class="crest" style="background:#445;width:46px;height:46px">FA</div>')+'<div><h2 style="margin:0">'+esc(p.nm)+'</h2><div class="mut sm">'+pb(p.pos)+(p.alt?' <span title="Also plays here">'+Object.keys(p.alt).filter(function(k){return p.alt[k]<=4;}).map(pb).join(' ')+'</span>':'')+' '+p.age+' yrs · '+esc(p.nat)+' · '+(cl?esc(cl.nm):'Unattached')+' '+flagTxt(p)+'</div></div><div class="spacer"></div><div class="c"><div class="mut sm">OVR</div>'+ob(ov.v,(ov.fuzzy?'~':'')+ov.v)+'</div><div class="c"><div class="mut sm">POT</div><b class="a" style="font-size:17px">'+potStr(p)+'</b>'+potTrend(p)+'</div></div>';
 h+='<div class="grid g3" style="margin-top:12px"><div class="card"><h3>Attributes</h3>'+lbl.map(function(a,i){var v=clamp(Math.round(p.ovr+p.o[i]),15,99);return '<div class="row sm"><span style="width:34px">'+a+'</span>'+bar(v,'var(--acc2)')+'<b>'+v+'</b></div>';}).join('')+'</div>'+
 '<div class="card"><h3>Condition</h3><div class="kv sm"><span>Fitness</span><span>'+Math.round(p.fit)+'%</span><span>Morale</span><span>'+Math.round(p.mor)+'</span><span>Chemistry</span><span>'+Math.round(p.chem)+(p.chem<45?' <span class="w">(settling in)</span>':'')+'</span><span>Form</span><span>'+(p.form>=3?'<span class="g">Hot</span>':p.form<=-3?'<span class="b">Poor</span>':'Average')+'</span>'+(p.inj?'<span>Injury</span><span class="b">'+esc(p.injN||'injured')+' ('+p.inj+'w)</span>':'')+'</div></div>'+
 '<div class="card"><h3>Contract &amp; value</h3><div class="kv sm"><span>Value</span><span>'+fmtM(p.val)+'</span><span>Wage</span><span>'+fmtK(p.wage)+'/wk</span><span>Contract</span><span>'+p.con+' yr'+(p.con>1?'s':'')+'</span><span>Season</span><span>'+p.s.m+' apps · '+p.s.g+' G · '+p.s.as+' A</span>'+(own?'<span>Role</span><span>'+roleOf(p,c)+'</span>':'')+'</div></div></div>';
 if(p.fl.indexOf('L')>=0)h+='<div class="card sm a">♥ '+esc(p.nm)+' is devoted to '+(cl?esc(cl.nm):'his club')+' and will never leave.</div>';
 if(p.fl.indexOf('R')>=0)h+='<div class="card sm w">🎓 '+esc(p.nm)+' is playing this season out to retire at '+(cl?esc(cl.nm):'his club')+' and join the coaching staff.</div>';
 if(!own){
  var it=interest(p,c,{role:'rot'});
  h+='<div class="card"><h3>Interest in joining you</h3><div class="row"><b class="'+(it.ok?'g':'b')+'">'+(it.ok?'Interested':'Not interested')+'</b>'+bar(it.score)+'<span>'+it.score+'</span></div><div class="sm mut" style="margin-top:4px">'+it.reasons.map(esc).join(' · ')+'</div></div>';
  var fa=!p.club;
  h+='<div class="card"><h3>Make an offer</h3><div class="row wrap">'+(fa?'':'<label class="f">Fee (£m)<input id="of-fee" type="number" step="0.1" value="'+(askPrice(p,c)).toFixed(1)+'" style="width:100px"></label>')+'<label class="f">Wage (£k/wk)<input id="of-wage" type="number" step="5" value="'+Math.round(wageDemand(p,c))+'" style="width:100px"></label><label class="f">Years<select id="of-yrs">'+[1,2,3,4,5].map(function(y){return '<option '+(y===4?'selected':'')+'>'+y+'</option>';}).join('')+'</select></label><label class="f">Promised role<select id="of-role"><option value="key">Key player</option><option value="rot" selected>Rotation</option><option value="bench">Backup</option></select></label><button class="btn p" data-a="offer" data-id="'+id+'" '+(windowOpen()?'':'disabled')+'>Submit offer</button></div><div id="of-res" class="sm" style="margin-top:8px"></div></div>';
  if(typeof loanInCard==='function')h+=loanInCard(p);
 }else if(p.lo&&typeof loanOwnCard==='function'){
  h+=loanOwnCard(p);   /* in on loan: his own club still owns him (loans.js) */
 }else{
  if(typeof loanOwnCard==='function')h+=loanOwnCard(p);
  h+='<div class="card"><h3>Manage</h3><div class="row wrap">'+(c.yth.indexOf(id)>=0?'<button class="btn p" data-a="promote" data-id="'+id+'">Promote to first team</button>':'')+
  '<label class="f">New wage<input id="rn-wage" type="number" value="'+Math.round(p.regen?wageDemand(p,c):Math.max(p.wage,wageDemand(p,c)))+'" style="width:90px"></label><label class="f">Years<select id="rn-yrs">'+[1,2,3,4,5].map(function(y){return '<option '+(y===3?'selected':'')+'>'+y+'</option>';}).join('')+'</select></label><button class="btn" data-a="renew" data-id="'+id+'">Offer new contract</button>'+(p.fl.indexOf('L')<0&&p.fl.indexOf('R')<0?'<button class="btn" data-a="list" data-id="'+id+'">'+(p.listed?'Remove from list':'List for sale')+'</button>':'')+(p.age<=20&&c.yth.indexOf(id)<0?'<button class="btn" data-a="toacad" data-id="'+id+'">Send to academy</button>':'')+'<button class="btn d" data-a="release" data-id="'+id+'">Release</button></div><div id="of-res" class="sm" style="margin-top:8px"></div></div>';
 }
 h+='<div class="row wrap"><button class="btn" data-a="short" data-id="'+id+'">'+(G.shortlist.indexOf(id)>=0?'★ Shortlisted':'☆ Shortlist')+'</button>'+(!own?'<button class="btn" data-a="scoutmore" data-id="'+id+'">Scout further (£50k) · '+(G.know[id]||0)+' report(s)</button>':'')+'</div>';
 openModal(h);
}

/* ---------- match flow ---------- */
function preMatch(){
 var c=U(),fx=userFixtureThisWeek(G.week+1);var L=G.lineup;
 var h='<h2>Match day · week '+(G.week+1)+'</h2>'+fx.map(function(f){
  if(f.h){var oid=f.h===G.user?f.a:f.h,o=C(oid);return '<div class="card"><div class="row">'+crest(c,40)+'<b>'+esc(c.nm)+'</b><span class="mut">vs</span>'+crest(o,40)+'<b>'+esc(o.nm)+'</b></div><div class="sm mut" style="margin-top:6px">'+esc(f.comp)+' · '+(f.h===G.user?'Home':'Away')+(typeof koOf==='function'?' · Kick-off <b>'+koOf(f)+'</b>':'')+'</div><div class="row wrap sm" style="margin-top:6px"><span>Your strength <b>'+Math.round(clubStrength(c))+'</b></span><span>Opponent <b>'+Math.round(clubStrength(o))+'</b></span><span>Their form '+o.form.slice(-5).map(function(x){return x>0?'<span class="g">W</span>':x<0?'<span class="b">L</span>':'<span class="w">D</span>';}).join(' ')+'</span></div></div>';}
  return '<div class="card"><b>'+esc(f.comp)+'</b></div>';}).join('');
 var xi=lineupFor(c,true).xi,miss=xi.filter(function(i){return !i;}).length;
 h+='<div class="card"><h3>Your setup</h3><div class="row wrap"><span class="pill">'+L.fm+'</span><span class="pill">'+mentName(L.ment||'bal')+'</span><span class="pill">Comfort '+comfortOf(c,{fm:L.fm,tac:L.tac})+'%</span><span class="pill">'+(L.auto?'Auto-pick':'Manual XI')+'</span><span class="pill">Spirit '+Math.round(c.tc)+'</span></div><div class="sm mut" style="margin-top:6px">'+xi.map(function(i){return i?P(i).nm.split(' ').slice(-1)[0]:'?';}).join(', ')+'</div>'+(miss?'<div class="b sm">Not enough fit players!</div>':'')+'</div>';
 if(typeof mdPreHtml==='function'&&UI.live!==false)h+=mdPreHtml();
 h+='<div class="row"><button class="btn" data-a="close" data-g="tactics">Edit lineup</button><span class="spacer"></span><button class="btn p" data-a="kickoff" style="padding:10px 22px;font-size:15px">Kick off ▶</button></div>';
 openModal(h);
}
function showMatch(){
 if(!UI.mq.length){closeModal();afterWeek();return;}
 var u=UI.mq.shift(),res=u.res,hc=C(res.h),ac=C(res.a);
 var ev=res.ev.filter(function(e){return e.t!=='Y'||true;});
 var h='<div class="c mut sm">'+esc(u.comp)+(u.round?' · Round '+u.round:'')+'</div><div class="row" style="justify-content:center;gap:20px;margin:10px 0">'+crest(hc,50)+'<div class="score"><span id="sh">0</span> - <span id="sa">0</span></div>'+crest(ac,50)+'</div><div class="row" style="justify-content:center"><b>'+esc(hc.nm)+'</b><span class="mut">·</span><b>'+esc(ac.nm)+'</b></div><div class="c"><span class="pill" id="clk">0\'</span> <button class="btn sm" data-a="skip">Skip ▶▶</button></div><div class="tl" id="tl"></div><div id="after"></div>';
 var fast=UI.fast;UI.fast=0;
 if(!fast&&res.S)h=lvHead(hc,ac,u.comp+(u.round?' · Round '+u.round:''))+'<div id="after"></div>';
 openModal(h);
 var m=0,i=0,gh=0,ga=0,tl=$('#tl');
 function end(){
  clearInterval(UI.anim);UI.anim=null;if(typeof lvStop==='function')lvStop();var lc=$('#lvc');if(lc)lc.innerHTML='';
  while(i<ev.length){addEv(ev[i++]);}
  $('#sh').textContent=res.gh;$('#sa').textContent=res.ga;$('#clk').textContent='FT';
  var mine=res.h===G.user?res.sh:res.sa,rows=mine.map(function(id){return {id:id,r:res.rat[id],mn:res.mins[id]};}).sort(function(a,b){return b.r-a.r;});
  var wl=res.gh===res.ga?(u.pens&&u.w?(u.w===G.user?'You win on penalties':'You lose on penalties'):'Draw'):((res.gh>res.ga)===(res.h===G.user)?'<span class="g">Victory</span>':'<span class="b">Defeat</span>');
  var mo=res.motm?P(res.motm):null;
  var lst=$('#lvst');if(lst&&typeof spStatsHtml==='function')lst.innerHTML=spStatsHtml(res,99);
  $('#after').innerHTML=(typeof spShootoutHtml==='function'?spShootoutHtml(res,hc,ac):'')+'<h3 class="c" style="margin-top:12px">'+wl+'</h3>'+(u.agg?'<div class="c"><b>'+esc(u.agg)+'</b></div>':'')+(mo?'<div class="c sm">Man of the match: <b>'+esc(mo.nm)+'</b> ('+res.rat[res.motm].toFixed(1)+')</div>':'')+'<table style="margin-top:8px"><tr><th>Player</th><th>Mins</th><th>Rating</th></tr>'+rows.map(function(r){var p=P(r.id);return '<tr><td>'+pb(p.pos)+' '+esc(p.nm)+(p.inj&&p.injNew?' <span class="b">🩹</span>':'')+'</td><td>'+r.mn+'\'</td><td>'+ob(r.r*10,r.r.toFixed(1)).replace(/o\d/,r.r>=8?'o8':r.r>=7?'o7':r.r>=6?'o6':'o5')+'</td></tr>';}).join('')+'</table>'+(!lst&&typeof spStatsHtml==='function'?'<h3 style="margin-top:10px">Match stats</h3>'+spStatsHtml(res,99):'')+'<div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn p" data-a="mnext">'+(UI.mq.length?'Next match ▶':'Continue ▶')+'</button></div>';
 }
 function addEv(e){
  var ic=spIcon(e),mine=e.c===G.user;
  if(e.t==='G'){if(e.k==='h')gh++;else ga++;$('#sh').textContent=gh;$('#sa').textContent=ga;}
  if(!spShow(e))return;
  tl.insertAdjacentHTML('afterbegin','<div class="ev ev'+e.t+(e.how?' ev'+e.how:'')+'"><b>'+e.m+'\'</b><span>'+ic+' <span class="'+(mine?'a':'')+'">'+esc(spEvTxt(e))+'</span> <span class="mut sm">'+esc(C(e.c).nm)+'</span></div>');
 }
 if(fast){end();UI.skip=null;return;}
 if(res.S&&$('#lvs')){UI.skip=end;lvStart({hc:hc,ac:ac,A:res,L:null,addEv:function(e){addEv(e);i++;},end:end});return;}
 UI.anim=setInterval(function(){
  m++;$('#clk').textContent=Math.min(m,90)+'\'';
  while(i<ev.length&&ev[i].m<=m)addEv(ev[i++]);
  if(m>=95)end();
 },55);
 UI.skip=end;
}
function afterWeek(){
 render();
 var pd=pendingDecisions().length;
 if(pd){toast('You have '+pd+' decision'+(pd>1?'s':'')+' to make.');UI.screen='inbox';render();}
 checkEnd();
 /* the Press room opens after a match, unless decisions are waiting (its menu badge reminds you then) */
 if(typeof pressPending==='function'&&pressPending()&&pressPending().w===G.week&&!pd&&!$('#mod .modal')){UI.screen='press';render();}
}
function checkEnd(){
 if(G.over){overModal();return;}
 if(G.seasonSummary&&!G.seasonSummary.shown){G.seasonSummary.shown=1;var s=G.seasonSummary;openModal('<h2>Season '+seasonLabel(s.y)+' complete</h2><div class="card"><div class="kv"><span>Champions</span><b>'+esc(s.champ)+'</b><span>Your finish</span><b>'+s.pos+'</b><span>Board confidence</span><b>'+Math.round(G.board.conf)+'%</b></div>'+s.ev.notes.map(function(n){return '<div class="sm">'+esc(n)+'</div>';}).join('')+'</div>'+(s.pot&&s.pot.length?'<div class="card"><h3>Potential review</h3><table><tr><th>Player</th><th>Age</th><th>Change</th><th>New POT</th><th class="mut">Why</th></tr>'+s.pot.map(function(m){return '<tr><td>'+pb(m.pos)+' '+esc(m.nm)+'</td><td>'+m.age+'</td><td>'+(m.d>0?'<span class="g">+'+m.d+'</span>':'<span class="b">'+m.d+'</span>')+'</td><td>'+m.pot+'</td><td class="mut sm">'+esc(m.why)+'</td></tr>';}).join('')+'</table></div>':'')+'<div class="mut sm">Players have aged, contracts rolled over, new youth have arrived and the summer window is open.</div><button class="btn p" data-a="close">On to '+seasonLabel(G.year)+'</button>');}
}
function overModal(){
 var offs=jobOffers();
 openModal('<h2 class="b">You have been sacked</h2><div class="card">'+esc(G.over.club)+': '+esc(G.over.why)+'</div><h3>Job offers</h3>'+(offs.map(function(x){return '<div class="clubrow" data-a="takejob" data-id="'+x.id+'">'+crest(x,34)+'<div style="flex:1"><b>'+esc(x.nm)+'</b><div class="mut sm">'+esc(LG[x.lg].n)+'</div></div>'+stars(clamp(Math.round(x.rep/20),1,5))+'</div>';}).join('')||'<div class="mut">No offers.</div>')+'<div class="row" style="margin-top:12px"><button class="btn d" data-a="newgame">Start a brand new career</button></div>');
 $('.mx').style.display='none';
}
var advancing=false;
function stepGated(cb){
 if(!MP.on){cb();return;}
 MP.gate().then(function(ok){if(ok)cb();else{advancing=false;render();}});
}
function advance(){
 if(advancing)return;
 if(G.over){overModal();return;}
 if(pendingDecisions().length){toast('Answer your pending decisions first.');UI.screen='inbox';render();return;}
 if(MP.wait){MP.showWait();return;}
 if(userFixtureThisWeek(G.week+1).length){preMatch();return;}
 advancing=true;var n=0;
 (function loop(){
  stepGated(function(){
   var out;try{out=stepWeek();}catch(e){console.error(e);toast('Error: '+e.message);advancing=false;render();return;}
   n++;
   if(G.over||G.seasonSummary&&!G.seasonSummary.shown){advancing=false;render();checkEnd();return;}
   if(out&&out.length){advancing=false;UI.mq=out.slice();showMatch();return;}
   if(pendingDecisions().length||userFixtureThisWeek(G.week+1).length||n>=10||G.week===0||G.week===46){advancing=false;afterWeek();return;}
   setTimeout(loop,0);
  });
 })();
}
function kickoff(){
 closeModal();
 var live=UI.live!==false&&typeof mdCanLive==='function'&&mdCanLive();
 advancing=true;
 stepGated(function(){
  /* league match day: watched live on the 2D pitch, with the other games in the scores bar (matchday.js) */
  if(live){var ok=false;try{ok=mdStart();}catch(e){console.error(e);MDPRE=null;LIVEPRE=null;}if(ok)return;}
  setTimeout(function(){
   var out;try{out=stepWeek();}catch(e){console.error(e);toast('Error: '+e.message);advancing=false;render();return;}
   advancing=false;
   if(G.over&&!(out&&out.length)){render();checkEnd();return;}
   if(out&&out.length){UI.mq=out.slice();render();showMatch();}else afterWeek();
  },30);
 });
}
function idb(){return new Promise(function(res,rej){var r=indexedDB.open('cm27',1);r.onupgradeneeded=function(){r.result.createObjectStore('s');};r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};});}
function saveGame(){
 return idb().then(function(db){return new Promise(function(res,rej){var tx=db.transaction('s','readwrite');tx.objectStore('s').put(JSON.stringify(G),'slot1');tx.oncomplete=function(){res();};tx.onerror=function(){rej(tx.error);};});}).then(function(){toast('Game saved');}).catch(function(e){toast('Save failed: '+e);});
}
function loadGame(){
 return idb().then(function(db){return new Promise(function(res,rej){var r=db.transaction('s').objectStore('s').get('slot1');r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};});}).then(function(s){
  if(!s){toast('No save found');return;}initDefs();if(MP.code)MP.leave();G=JSON.parse(s);G.fx=null;_pidCache=null;MP.on=false;if(!G.code)G.code=G.mp?G.mp.code:MP.makeCode();if(G.mp)MP.resume();else MP.listen();if(typeof migrateTenure==='function')migrateTenure();if(typeof migrateLegends==='function')migrateLegends();UI.screen='home';UI.retOpts=null;closeModal();render();toast('Save loaded');
 }).catch(function(e){toast('Load failed: '+e);});
}

/* ---------- events ---------- */
function twice(key,msg){if(UI.cf===key){UI.cf=null;return true;}UI.cf=key;toast(msg);setTimeout(function(){if(UI.cf===key)UI.cf=null;},4000);return false;}
var ACT={
 close:function(d){closeModal();if(d.g){UI.screen=d.g;render();}},
 go:function(d){UI.screen=d.s;render();},
 nf:function(d){UI.newsf=d.f;render();},
 ctab:function(d){UI.ctab=d.id;render();},
 cont:function(){advance();},
 set:function(d){UI.setup.set[d.k]=d.v;startScreen();},
 pickclub:function(d){UI.setup.club=+d.i;startScreen();},
 smode:function(d){UI.setup.mode=d.m;startScreen();},
 ssync:function(d){UI.setup.sync=d.v;startScreen();},
 olsrc:function(d){UI.setup.olsrc=d.v;startScreen();},
 chue:function(d){UI.setup.cu.hue=+d.v;startScreen();},
 cset:function(d){UI.setup.cu[d.k]=d.v;startScreen();},
 mplock:function(){
  var S=UI.setup,src=S.olsrc||'pick',club,cust=null;
  if(src==='pick'){club=S.lg+':'+S.club;}else{var cu=S.cu;club=cu.lg+':'+cu.slot;cust={name:(cu.name||'').trim()||'My Club FC',hue:cu.hue,fund:cu.fund};}
  if(MP.taken(club)){toast('A friend already picked that club');return;}
  MP.pickClub(club,cust).then(function(){toast('Club locked in');startScreen();});
 },
 start:function(){
  var S=UI.setup;$('#gen').textContent='Generating world...';
  setTimeout(function(){
   if(S.mode==='create'){var cu=S.cu;newGame(Object.assign({},S.set),cu.lg+':'+cu.slot,[{lg:cu.lg,slot:+cu.slot,name:(cu.name||'').trim()||'My Club FC',hue:cu.hue,fund:cu.fund}]);}
   else newGame(Object.assign({},S.set),S.lg+':'+S.club);
   UI.screen='home';UI.retOpts=null;render();MP.listen();
  },40);
 },
 loadgame:function(){loadGame();},save:function(){saveGame();},
 newgame:function(){if(twice('new','Press again to confirm: unsaved progress will be lost.')){if(MP.on||MP.code)MP.leave();G=null;closeModal();render();}},
 sort:function(d){if(UI.sort.k===d.k)UI.sort.d*=-1;else{UI.sort.k=d.k;UI.sort.d=d.k==='nm'||d.k==='age'||d.k==='con'?1:-1;}render();},
 posf:function(d){UI.posf=d.f;render();},
 pl:function(d,e){if(e&&e.preventDefault)e.preventDefault();plModal(d.id);},
 dec:function(d){resolve(+d.m,+d.i);if(G.openRetreat){G.openRetreat=0;UI.screen='club';}render();},
 bid:function(d){var r=bidAction(+d.m,d.v);if(r&&r.msg)toast(r.msg);render();},
 role:function(d){var L=G.lineup;if(!L.roles)L.roles=[];L.roles[UI.selSlot]=d.k;render();},
 slot:function(d){UI.selSlot=UI.selSlot===+d.i?null:+d.i;render();},
 assign:function(d){
  if(UI.selSlot==null){toast('Pick a slot on the pitch first');return;}
  var L=G.lineup,c=U(),xi=lineupFor(c,true).xi.slice(),pid=d.id,from=xi.indexOf(pid);
  var cur=xi[UI.selSlot];xi[UI.selSlot]=pid;if(from>=0)xi[from]=cur;
  L.xi=xi;L.auto=false;UI.selSlot=null;
  if(L.bench){var bi=L.bench.indexOf(pid);if(bi>=0)L.bench.splice(bi,1);if(cur&&from<0&&L.bench.length<BENCH_N&&avail(P(cur)))L.bench.push(cur);}
  render();
 },
 bin:function(d){var L=G.lineup;L.bench=L.bench||[];if(L.bench.indexOf(d.id)>=0)return;if(L.bench.length>=BENCH_N){toast('The bench is full ('+BENCH_N+'). Remove someone first');return;}L.bench.push(d.id);render();},
 bout:function(d){var L=G.lineup,i=(L.bench||[]).indexOf(d.id);if(i>=0)L.bench.splice(i,1);render();},
 bauto:function(){var c=U();G.lineup.bench=autoBench(c,lineupFor(c,true).xi,BENCH_N);render();},
 bclear:function(){G.lineup.bench=[];render();},
 auto:function(){var L=G.lineup;L.auto=!L.auto;if(L.auto){L.xi=autoXI(U(),L.fm);}render();},
 seg2:function(d){G.lineup[d.k]=d.v;render();},
 tac:function(d){var L=G.lineup;L.tac=tacOf(L);L.tac[d.k]=d.v;render();},
 ttab:function(d){UI.tab.tr=d.t;render();},
 offer:function(d){
  var id=d.id,p=P(id),fe=$('#of-fee'),fee=fe?+fe.value:0,wage=+$('#of-wage').value,yrs=+$('#of-yrs').value,role=$('#of-role').value;
  var r=p.club?negotiate(id,{fee:fee,wage:wage,years:yrs,role:role}):signUnattached(id,wage,yrs,false);
  var box=$('#of-res');box.innerHTML='<b class="'+(r.ok?'g':'b')+'">'+esc(r.msg)+'</b>'+(r.counter?' <button class="btn sm" data-a="usecounter" data-v="'+r.counter.toFixed(1)+'">Match their price</button>':'')+(r.demand?' <button class="btn sm" data-a="usewage" data-v="'+Math.round(r.demand*1.05)+'">Raise wage offer</button>':'');
  if(r.ok){setTimeout(function(){closeModal();render();toast(r.msg);},900);}else if(r.stage==='rival'){render();}
 },
 usecounter:function(d){$('#of-fee').value=d.v;},usewage:function(d){$('#of-wage').value=d.v;},
 extall:function(){
  var pl=extendAllPlan(),rows=pl.rows.slice().sort(function(a,b){return (a.skip?1:0)-(b.skip?1:0)||POS.indexOf(a.pos)-POS.indexOf(b.pos);});
  openModal('<h3>Extend all contracts by '+EXT_YEARS+' years</h3><p class="sm mut">Each player gets the wage he would accept (never less than now). Deals are capped at '+EXT_MAX+' years.</p>'+
   '<p>'+pl.ok.length+' of '+pl.rows.length+' players will sign. Wage bill '+fmtK(pl.before)+' → <b>'+fmtK(pl.after)+'</b> / '+fmtK(pl.budget)+' a week.</p>'+
   '<div style="max-height:50vh;overflow:auto"><table><tr><th>Pos</th><th>Name</th><th>Contract</th><th>Wage</th><th></th></tr>'+
   rows.map(function(r){return '<tr><td>'+pb(r.pos)+'</td><td>'+esc(r.nm)+'</td>'+(r.skip?'<td>'+r.con+'y</td><td>'+fmtK(r.old)+'</td><td class="sm mut">'+esc(r.skip)+'</td>':'<td>'+r.con+'y → <b class="g">'+r.yrs+'y</b></td><td>'+fmtK(r.old)+(r.wage>r.old?' → <b>'+fmtK(r.wage)+'</b>':'')+'</td><td></td>')+'</tr>';}).join('')+'</table></div>'+
   '<div style="margin-top:10px;display:flex;gap:8px"><button class="btn p" data-a="extallgo"'+(pl.ok.length?'':' disabled')+'>Sign '+pl.ok.length+' new deals</button><button class="btn" data-a="close">Cancel</button></div>');
 },
 extallgo:function(){var r=extendAllApply();closeModal();render();toast(r.ok.length+' players signed new deals.');},
 renew:function(d){var r=renew(d.id,+$('#rn-wage').value,+$('#rn-yrs').value);$('#of-res').innerHTML='<b class="'+(r.ok?'g':'b')+'">'+esc(r.msg)+'</b>';if(r.ok)render();},
 short:function(d){var i=G.shortlist.indexOf(d.id);if(i>=0)G.shortlist.splice(i,1);else G.shortlist.push(d.id);toast(i>=0?'Removed from shortlist':'Added to shortlist');if($('.mbox'))plModal(d.id);else render();},
 scoutmore:function(d){if(scoutMore(d.id)){toast('Scouts watched him again. The report is sharper.');if($('.mbox'))plModal(d.id);render();}else toast('Not enough budget');},
 list:function(d){var p=P(d.id);p.listed=p.listed?0:1;toast(p.listed?p.nm+' listed. Expect offers.':'Removed from list');if($('.mbox'))plModal(d.id);render();},
 release:function(d){var p=P(d.id);if(p.lo){toast('He is only here on loan.');return;}if(twice('rel'+d.id,'Press Release again to confirm. '+p.nm+' leaves on a free.')){releaseP(p);closeModal();render();}},
 promote:function(d){promoteYouth(d.id);closeModal();render();},
 toacad:function(d){if(sendToAcademy(d.id)){closeModal();render();}},
 loanopen:function(d){
  var p=P(d.id),c=U(),cs=Object.keys(G.clubs).map(function(i){return G.clubs[i];}).filter(function(x){return x.id!==c.id&&LG[x.lg].t>=LG[c.lg].t&&x.lg===c.lg||(LG[x.lg].t===LG[c.lg].t+1&&G.clubs[x.id].lg.slice(0,3)===c.lg.slice(0,3));}).slice(0,24);
  openModal('<h2>Loan out '+esc(p.nm)+'</h2><div class="mut sm">Regular football speeds up growth. He returns at season end.</div>'+cs.map(function(x){return '<div class="clubrow" data-a="loanto" data-id="'+d.id+'" data-c="'+x.id+'">'+crest(x,30)+'<div style="flex:1">'+esc(x.nm)+'</div><span class="mut sm">'+esc(LG[x.lg].n)+'</span></div>';}).join(''));
 },
 loanto:function(d){var r=loanOut(d.id,d.c);if(r.ok)toast('Loan agreed');else toast(r.msg);closeModal();render();},
 recall:function(d){recallLoan(d.id);render();},
 hire:function(d){var r=hireScout(+d.i);toast(r.ok?'Scout hired':r.msg);render();},
 fire:function(d){fireScout(d.id);render();},
 upg:function(d){var c=U(),o=d.g==='st'?c.st:c.fac,l=o[d.k],cost=upCost(l)*(d.g==='fac'?3:1);if(c.tb<cost){toast('Not enough budget');return;}c.tb-=cost;o[d.k]=l+1;toast('Upgraded');render();},
 retreat:function(d){var r=doRetreat(UI.retOpts[+d.i]);toast(r.msg);if(r.ok)UI.retOpts=retreatOptions();render();},
 retnew:function(){UI.retOpts=retreatOptions();render();},
 skip:function(){if(UI.skip)UI.skip();},
 mnext:function(){showMatch();},
 kickoff:function(){kickoff();},
 takejob:function(d){takeJob(d.id);closeModal();UI.screen='home';render();}
};
document.addEventListener('click',function(e){var t=e.target.closest('[data-a]');if(!t||t.disabled)return;var f=ACT[t.dataset.a];if(f){if(t.tagName==='A')e.preventDefault();f(t.dataset,e);}});
document.addEventListener('change',function(e){
 var t=e.target,c=t.dataset.c;if(!c)return;
 if(c==='slg'){UI.setup.lg=t.value;UI.setup.club=0;UI.setup.q='';startScreen();}
 else if(c==='jlg'){UI.setup.jlg=t.value;UI.setup.jclub=null;startScreen();}
 else if(c==='clg'){var cu0=UI.setup.cu;cu0.lg=t.value;cu0.slot=LG[t.value].cl.split(',').length-1;startScreen();}
 else if(c==='cslot'){UI.setup.cu.slot=+t.value;startScreen();}
 else if(c==='cname'){UI.setup.cu.name=t.value;}
 else if(c==='openpot'){UI.setup.set.openPot=t.checked;}
 else if(c==='xrole'){var L=G.lineup;if(!L.roles)L.roles=[];L.roles[+t.dataset.i]=t.value;render();}
 else if(c==='fm'){var L=G.lineup;L.fm=t.value;U().fm=t.value;L.roles=[];L.xi=autoXI(U(),t.value);render();}
 else if(c==='ts'){if(UI.ts[t.dataset.k]===t.value)return;UI.ts[t.dataset.k]=t.value;var r=$('#tres');if(r)r.innerHTML=playerTable(searchPlayers());}
 else if(c==='lgv'){UI.lgView=t.value;render();}
 else if(c==='indiv'){var T=G.train,i=T.indiv.indexOf(t.dataset.id);if(t.checked&&i<0){if(T.indiv.length>=5){toast('Max 5 development plans');t.checked=false;return;}T.indiv.push(t.dataset.id);}else if(!t.checked&&i>=0)T.indiv.splice(i,1);render();}
 else if(c==='sc'){var s=U().st.scouts.filter(function(x){return x.id===t.dataset.id;})[0];if(s)s[t.dataset.k]=t.value;}
});
document.addEventListener('input',function(e){
 var t=e.target;
 if(t.dataset.c==='cname'){UI.setup.cu.name=t.value;return;}
 if(t.dataset.c==='sq'){UI.setup.q=t.value;var l=LG[UI.setup.lg],q=t.value.toLowerCase();$('#clist').innerHTML=l.names.map(function(n,i){return {n:n,i:i,rep:approxRep(l,i)};}).filter(function(r){return !q||r.n.toLowerCase().indexOf(q)>=0;}).map(function(r){return '<div class="clubrow '+(r.i===UI.setup.club?'on':'')+'" data-a="pickclub" data-i="'+r.i+'">'+crest({cr:hueFor(r.n),nm:r.n},30)+'<div style="flex:1">'+esc(r.n)+'</div>'+stars(clamp(Math.round(r.rep/20),1,5))+'</div>';}).join('');}
 else if(t.dataset.c==='ts'&&t.tagName==='INPUT'){UI.ts[t.dataset.k]=t.value;var r=$('#tres');if(r)r.innerHTML=playerTable(searchPlayers());}
});
