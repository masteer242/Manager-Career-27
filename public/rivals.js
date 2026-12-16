'use strict';
/* ================= RIVALRIES, BOARD REQUESTS, INVITE LINKS =================
   1. Invite link: the join code becomes a link (?invite=CODE). Copy or share it from the top bar or the Friends
      screen; opening it takes the friend straight to "Join a friend's career" with the code filled in.
   2. Rivalries: real derbies (RIVAL_PAIRS) plus rivalries that grow from what happens in your career (close games,
      cup ties, red cards, transfers between the clubs, finishing next to each other, friends' clubs). Derby results
      move team spirit, morale and board confidence more than normal games, the board sets a "finish above your
      rivals" target, and selling a player to a rival angers the fans.
   3. Board requests: ask for transfer money, wages, facilities or a lower league target. The greedier the ask and
      the lower the board's confidence, the less likely they say yes; asking too often wears them down.
   Everything here is local to the manager's own world (own club, own board, own budgets) and uses its own hash
   for chance, never the shared random stream, so online worlds stay identical. */

/* ---------------- 1. invite links ---------------- */
MP.inviteUrl=function(code){
 code=code||MP.codeOf();if(!code)return '';
 var base=String(location.href).split('#')[0].split('?')[0];
 return base+'?invite='+encodeURIComponent(code);
};
function invCopy(text,done){
 function fallback(){
  var ok=false;try{var ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(ta);ta.select();ok=document.execCommand('copy');document.body.removeChild(ta);}catch(e){}
  if(ok)done(true);else{openModal('<h2>Invite link</h2><div class="mut sm" style="margin-bottom:8px">Copy this link and send it to your friend.</div><input id="invurl2" readonly value="'+esc(text)+'" style="width:100%" onfocus="this.select()">');var i=$('#invurl2');if(i){i.focus();i.select();}done(false);}
 }
 try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){done(true);},fallback);return;}}catch(e){}
 fallback();
}
Object.assign(ACT,{
 invcopy:function(){var u=MP.inviteUrl();if(!u){toast('No join code yet');return;}invCopy(u,function(ok){if(ok)toast('Invite link copied. Send it to your friends.');});},
 invshare:function(){var u=MP.inviteUrl();if(!u)return;
  if(navigator.share)navigator.share({title:'Join my career',text:'Join my football manager career ('+(U()?U().nm:'')+'). Pick a club and ask to join:',url:u}).catch(function(){});
  else ACT.invcopy();}
});
/* link card on the Friends / Online screen */
var _rvCodeCard=MP.codeCard;
MP.codeCard=function(){
 var h=_rvCodeCard.apply(this,arguments),u=MP.inviteUrl();if(!u)return h;
 var row='<div class="invrow"><input id="invurl" readonly value="'+esc(u)+'" onfocus="this.select()"><button class="btn p sm" data-a="invcopy">🔗 Copy invite link</button>'+
  (typeof navigator!=='undefined'&&navigator.share?'<button class="btn sm" data-a="invshare">Share…</button>':'')+'</div>'+
  '<div class="sm mut" style="margin-bottom:6px">Send the link to a friend. It opens the game with your code already filled in: they pick a club, ask to join, and you accept between weeks.</div>';
 return h.replace('</h3>','</h3>'+row);
};
/* opening an invite link: go straight to the join tab with the code filled in */
(function(){
 var m=/[?&]invite=([A-Za-z]{5})\b/.exec(String(location.search||''));
 if(m)UI.inviteCode=m[1].toUpperCase();
})();
var _rvJoinPanel=MP.joinPanel;
MP.joinPanel=function(){
 var h=_rvJoinPanel.apply(this,arguments),code=UI.inviteCode;
 if(!code||h.indexOf('id="mpcode"')<0)return h;
 return '<div class="card invite"><h3>You have been invited 🎉</h3><div class="sm">Join code <b class="a" style="letter-spacing:3px">'+esc(code)+'</b> is filled in. Type your name, press <b>Join career</b>, then pick the club you want to manage.</div></div>'+
  h.replace('<input id="mpcode" placeholder="Join code"','<input id="mpcode" value="'+esc(code)+'" placeholder="Join code"');
};
var _rvStart=startScreen;
startScreen=function(){
 if(UI.inviteCode&&!UI._invSeen){UI._invSeen=1;UI.setup.mode='online';}
 return _rvStart.apply(this,arguments);
};

/* ---------------- 2. rivalries ---------------- */
/* [club, club, derby name, intensity 3 fierce / 2 strong / 1 regional] (names as in data.js, same country) */
var RIVAL_PAIRS=[
 ['Tottenham','Arsenal','North London derby',3],['Liverpool','Everton','Merseyside derby',3],['Man United','Man City','Manchester derby',3],
 ['Man United','Liverpool','North West derby',3],['Newcastle','Sunderland','Tyne–Wear derby',3],['Chelsea','Tottenham','London derby',2],
 ['Arsenal','Chelsea','London derby',2],['West Ham','Tottenham','London derby',2],['West Ham','Millwall','East London derby',3],['Crystal Palace','Brighton','M23 derby',3],
 ['Aston Villa','Birmingham City','Second City derby',3],['Wolves','West Brom','Black Country derby',3],['Leeds','Man United','Roses rivalry',2],
 ['Nottingham Forest','Derby County','East Midlands derby',3],['Leicester','Nottingham Forest','East Midlands derby',1],['Southampton','Portsmouth','South Coast derby',3],
 ['Ipswich','Norwich','East Anglian derby',3],['Sheffield United','Sheffield Wednesday','Steel City derby',3],['Bristol City','Bristol Rovers','Bristol derby',3],
 ['Fulham','Chelsea','West London derby',1],['Brentford','QPR','West London derby',2],['Fulham','QPR','West London derby',1],['Stoke City','Port Vale','Potteries derby',3],
 ['Cardiff','Swansea','South Wales derby',3],['Middlesbrough','Sunderland','Wear–Tees derby',2],['Burnley','Blackburn','East Lancashire derby',3],
 ['Bolton','Wigan','Lancashire derby',2],['Coventry','Leicester','M69 derby',1],['Hull City','Leeds','Yorkshire derby',1],['Barnsley','Huddersfield','Yorkshire derby',1],
 ['Blackpool','Preston','West Lancashire derby',3],['Wrexham','Chester','Cross-border derby',2],['Luton','Watford','Beds–Herts derby',3],['Plymouth','Exeter','Devon derby',3],
 ['Notts County','Mansfield','Nottinghamshire derby',2],['Doncaster','Rotherham','South Yorkshire derby',1],['Bradford','Huddersfield','West Yorkshire derby',1],
 ['Real Madrid','Barcelona','El Clásico',3],['Real Madrid','Atletico Madrid','Madrid derby',3],['Barcelona','Espanyol','Derbi barceloní',3],['Sevilla','Real Betis','Seville derby',3],
 ['Athletic Club','Real Sociedad','Basque derby',3],['Valencia','Levante','Valencia derby',2],['Celta Vigo','Deportivo','Galician derby',3],['Sporting Gijon','Real Oviedo','Asturian derby',3],
 ['Getafe','Rayo Vallecano','Madrid derby',1],['Atletico Madrid','Barcelona','Big-three rivalry',1],
 ['Bayern Munich','Borussia Dortmund','Der Klassiker',3],['Borussia Dortmund','Schalke 04','Revierderby',3],['Hamburger SV','Werder Bremen','Nordderby',3],['Hamburger SV','St. Pauli','Hamburg derby',3],
 ['FC Koln','Borussia M\'gladbach','Rhine derby',3],['FC Koln','Fortuna Dusseldorf','Rhine derby',2],['Union Berlin','Hertha BSC','Berlin derby',3],['VfB Stuttgart','SC Freiburg','Baden-Württemberg derby',1],
 ['Eintracht Frankfurt','Kaiserslautern','Southwest derby',2],['Nurnberg','Greuther Furth','Franconian derby',3],['Bayern Munich','Bayer Leverkusen','Title rivalry',1],['Bayern Munich','RB Leipzig','Title rivalry',1],
 ['Inter','AC Milan','Derby della Madonnina',3],['Roma','Lazio','Derby della Capitale',3],['Juventus','Torino','Derby della Mole',3],['Juventus','Inter','Derby d\'Italia',3],
 ['Genoa','Sampdoria','Derby della Lanterna',3],['Napoli','Roma','Derby del Sole',2],['Fiorentina','Juventus','Old rivals',2],['Juventus','AC Milan','Giants\' clash',2],['Atalanta','Brescia','Lombardy derby',2],
 ['Paris Saint-Germain','Marseille','Le Classique',3],['Lyon','Saint-Etienne','Derby du Rhône',3],['Lille','Lens','Derby du Nord',3],['Nice','Monaco','Côte d\'Azur derby',2],['Rennes','Nantes','Derby breton',2],['Marseille','Lyon','Olympico',2],
 ['Ajax','Feyenoord','De Klassieker',3],['Ajax','PSV','Top Dutch rivalry',2],['PSV','Feyenoord','Top Dutch rivalry',2],['Feyenoord','Sparta Rotterdam','Rotterdam derby',2],
 ['Benfica','Sporting CP','Lisbon derby',3],['Benfica','Porto','O Clássico',3],['Porto','Sporting CP','Clássico',2],['Porto','Boavista','Porto derby',2],['Braga','Vitoria Guimaraes','Minho derby',3],
 ['Club Brugge','Anderlecht','Belgian Clásico',3],['Anderlecht','Standard Liege','Le Clasico',3],['Club Brugge','Cercle Brugge','Bruges derby',3],['Anderlecht','Union Saint-Gilloise','Brussels derby',2],
 ['Celtic','Rangers','Old Firm',3],['Hearts','Hibernian','Edinburgh derby',3],['Dundee','Dundee United','Dundee derby',3],['Aberdeen','Rangers','Old rivals',2],
 ['Galatasaray','Fenerbahce','Kıtalararası derbi',3],['Besiktas','Galatasaray','Istanbul derby',3],['Fenerbahce','Besiktas','Istanbul derby',3],['Trabzonspor','Fenerbahce','Old rivals',2],
 ['Rapid Wien','Austria Wien','Vienna derby',3],['Red Bull Salzburg','Sturm Graz','Title rivalry',1],['Basel','Zurich','Old rivals',2],['Young Boys','Basel','Title rivalry',2],['Zurich','Grasshoppers','Zurich derby',3],
 ['Olympiacos','Panathinaikos','Derby of the eternal enemies',3],['AEK Athens','Olympiacos','Athens derby',2],['PAOK','Aris','Thessaloniki derby',3],
 ['Copenhagen','Brondby','New Firm',3],['Slavia Prague','Sparta Prague','Prague derby',3],['Shakhtar Donetsk','Dynamo Kyiv','Klasychne',3],['Rosenborg','Molde','Old rivals',2],['Bodo/Glimt','Molde','Title rivalry',1],
 ['AIK','Djurgarden','Stockholm derby',3],['Hammarby','Djurgarden','Stockholm derby',3],['Malmo FF','IFK Goteborg','Old rivals',2],['Legia Warsaw','Lech Poznan','Polish classic',3],['Cracovia','Wisla Krakow','Holy War',3],
 ['Dinamo Zagreb','Hajduk Split','Eternal derby',3],['Red Star Belgrade','Partizan','Eternal derby',3],['Shamrock Rovers','Bohemians','Dublin derby',3],['Derry City','Sligo Rovers','North-west derby',1],
 ['Flamengo','Fluminense','Fla-Flu',3],['Flamengo','Vasco da Gama','Clássico dos Milhões',3],['Corinthians','Palmeiras','Derby Paulista',3],['Sao Paulo','Corinthians','Majestoso',2],['Palmeiras','Santos','Clássico da Saudade',2],
 ['Gremio','Internacional','Gre-Nal',3],['Atletico Mineiro','Cruzeiro','Clássico Mineiro',3],['Botafogo','Flamengo','Clássico da Rivalidade',2],
 ['River Plate','Boca Juniors','Superclásico',3],['Racing Club','Independiente','Avellaneda derby',3],['Rosario Central','Newells','Rosario derby',3],['San Lorenzo','Huracan','Clásico porteño',3],['Estudiantes','Gimnasia','La Plata derby',3],
 ['Penarol','Nacional','Clásico del fútbol uruguayo',3],['Atletico Nacional','Medellin','Clásico paisa',3],['Millonarios','Santa Fe','Clásico capitalino',3],['America de Cali','Deportivo Cali','Clásico vallecaucano',3],
 ['Club America','Chivas','Súper Clásico',3],['Club America','Pumas','Clásico capitalino',3],['Club America','Cruz Azul','Clásico joven',2],['Tigres','Monterrey','Clásico regio',3],['Chivas','Atlas','Clásico tapatío',3],
 ['LA Galaxy','LAFC','El Tráfico',3],['Seattle Sounders','Portland Timbers','Cascadia derby',3],['Portland Timbers','Vancouver Whitecaps','Cascadia derby',2],['NYCFC','NY Red Bulls','Hudson River derby',3],['Inter Miami','Orlando City','Florida derby',2],
 ['Al-Hilal','Al-Nassr','Riyadh derby',3],['Al-Ittihad','Al-Ahli','Jeddah derby',3],['Al-Hilal','Al-Ittihad','Saudi Clásico',2],
 ['Gamba Osaka','Cerezo Osaka','Osaka derby',3],['Urawa Reds','Kashima Antlers','Old rivals',2],['Kawasaki Frontale','FC Tokyo','Tamagawa Clásico',2],['FC Seoul','Suwon Bluewings','Super Match',3],['Ulsan HD','Pohang Steelers','East Coast derby',2],
 ['Melbourne City','Melbourne Victory','Melbourne derby',3],['Sydney FC','Western Sydney','Sydney derby',3],['Al Ahly','Zamalek','Cairo derby',3],['Orlando Pirates','Kaizer Chiefs','Soweto derby',3]
];
var RV_BASE=[0,40,62,86],RV_LVL=[['',0],['Developing',25],['Strong',50],['Fierce',80]];
var _rvMap=null,_rvMapG=null;
function rvMap(){
 if(_rvMap&&_rvMapG===G)return _rvMap;
 var m={};Object.keys(G.clubs).forEach(function(id){var c=G.clubs[id];if(!c.custom&&LG[c.lg])m[c.raw+'|'+LG[c.lg].c]=id;});
 _rvMap=m;_rvMapG=G;return m;
}
function rvStore(cid){G.rv=G.rv||{};var s=G.rv[cid=cid||G.user]=G.rv[cid]||{heat:{},h2h:{}};return s;}
function rvLevel(heat){var l=0;for(var i=1;i<RV_LVL.length;i++)if(heat>=RV_LVL[i][1])l=i;return l;}
/* all rivals of a club: [{id,heat,lvl,name,stat}] strongest first */
function rivalsOf(cid){
 cid=cid||G.user;var c=C(cid);if(!c||!LG[c.lg])return [];
 var out={},cty=LG[c.lg].c,m=rvMap();
 if(!c.custom)RIVAL_PAIRS.forEach(function(p){
  var o=p[0]===c.raw?p[1]:p[1]===c.raw?p[0]:null;if(!o)return;
  var id=m[o+'|'+cty];if(!id||id===cid)return;
  if(!out[id]||out[id].base<RV_BASE[p[3]])out[id]={id:id,base:RV_BASE[p[3]],name:p[2],stat:1};
 });
 if(typeof MP!=='undefined'&&G.mp&&G.mp.friends){
  var hum=[G.mp.me===undefined?null:null];
  var ids=G.mp.friends.map(function(f){return f.club;});if(cid!==G.user)ids.push(G.user);
  ids.forEach(function(id){if(id===cid||!G.clubs[id])return;var f=out[id]||(out[id]={id:id,base:0,name:'Friends rivalry'});f.base=Math.max(f.base,45);f.fr=1;if(!f.stat)f.name='Friends rivalry';});
 }
 var s=(G.rv&&G.rv[cid])||{heat:{}};
 Object.keys(s.heat).forEach(function(id){if(id===cid||!G.clubs[id])return;if(!out[id])out[id]={id:id,base:0,name:'Growing rivalry'};});
 return Object.keys(out).map(function(id){var r=out[id];r.heat=Math.min(100,Math.round(r.base+(s.heat[id]||0)));r.lvl=rvLevel(r.heat);return r;})
  .filter(function(r){return r.lvl>0;}).sort(function(a,b){return b.heat-a.heat;});
}
function rivalOf(oppId,cid){var l=rivalsOf(cid);for(var i=0;i<l.length;i++)if(l[i].id===oppId)return l[i];return null;}
function rvHeat(oppId,d){if(!oppId||oppId===G.user||!G.clubs[oppId])return;var s=rvStore();s.heat[oppId]=Math.max(0,Math.min(70,(s.heat[oppId]||0)+d));}
function rvTag(r){var cls=r.lvl===3?'b':r.lvl===2?'w':'';return '<span class="tag '+cls+'" title="'+esc(RV_LVL[r.lvl][0])+' rivalry">🔥 '+esc(r.name)+'</span>';}
function rvH2H(oppId){var h=rvStore().h2h[oppId];return h||[0,0,0,0,0];}

/* after every match the user plays: head-to-head, heat, and derby-day effects */
function rvMatch(res,comp){
 if(!G||G.over||(res.h!==G.user&&res.a!==G.user))return;
 var home=res.h===G.user,opp=home?res.a:res.h,gf=home?res.gh:res.ga,ga=home?res.ga:res.gh;
 var r=rivalOf(opp),s=rvStore(),h=s.h2h[opp]=s.h2h[opp]||[0,0,0,0,0];
 h[gf>ga?0:gf===ga?1:2]++;h[3]+=gf;h[4]+=ga;
 /* heat from this game */
 var reds=(res.ev||[]).filter(function(e){return e.t==='R';}).length;
 rvHeat(opp,1.5+(Math.abs(gf-ga)<=1&&gf!==ga?2:0)+(comp==='ko'?4:0)+reds*2.5+(gf+ga>=5?1:0));
 if(!r)return;
 var c=U(),L=r.lvl,B=G.board,len=G.set.board==='lenient'?0.7:G.set.board==='demanding'?1.25:1;
 var opn=C(opp).nm,sq=squad(c);
 if(gf>ga){
  c.tc=clamp(c.tc+1.5*L,5,100);sq.forEach(function(p){p.mor=clamp((p.mor||65)+L,5,100);});if(B)B.conf=clamp(B.conf+0.8*L,0,100);
  addNews('club',U().nm+' win the '+r.name+' '+gf+'-'+ga+' against '+opn+'!');
  if(L>=2)addMsg('board','Derby day delight','Chairman: "Beating '+opn+' means everything to our supporters. The whole club is buzzing." Team spirit and morale are up, and the board are delighted.');
 }else if(gf<ga){
  c.tc=clamp(c.tc-1.5*L,5,100);sq.forEach(function(p){p.mor=clamp((p.mor||65)-L*0.8,5,100);});if(B)B.conf=clamp(B.conf-0.8*L*len,0,100);
  addNews('club',U().nm+' lose the '+r.name+' '+gf+'-'+ga+' to '+opn);
  if(L>=2)addMsg('board','Derby defeat hurts','Chairman: "Losing to '+opn+' is not acceptable at this club. The fans are furious." Team spirit, morale and board confidence have dropped.');
 }else{
  if(B)B.conf=clamp(B.conf+(L===3?0.3:0),0,100);
  addNews('club','Honours even in the '+r.name+': '+U().nm+' '+gf+'-'+ga+' '+opn);
 }
}
if(typeof applyMatch==='function'){var _rvApply=applyMatch;applyMatch=function(res,comp){var x=_rvApply.apply(this,arguments);try{rvMatch(res,comp);}catch(e){console.error(e);}return x;};}

/* transfers between rivals: heat, and the fans' reaction */
if(typeof moveTo==='function'){var _rvMove=moveTo;moveTo=function(p,to,fee){
 var from=p&&p.club,toId=to&&to.id,mine=G&&G.user,r=null,dir=0;
 try{if(from===mine&&toId&&toId!==mine){r=rivalOf(toId);dir=-1;}else if(toId===mine&&from&&from!==mine){r=rivalOf(from);dir=1;}}catch(e){}
 var x=_rvMove.apply(this,arguments);
 try{if(dir){var oid=dir<0?toId:from;rvHeat(oid,(p.ovr>=78?5:3));
  if(r&&r.lvl>=2){var c=U();
   if(dir<0){c.tc=clamp(c.tc-2*r.lvl,5,100);if(G.board)G.board.conf=clamp(G.board.conf-(r.lvl-1),0,100);addNews('club','Fans furious as '+p.nm+' joins rivals '+C(oid).nm);}
   else{c.tc=clamp(c.tc+r.lvl,5,100);addNews('club','Fans delighted: '+p.nm+' crosses the divide from '+C(oid).nm);}
  }}}catch(e){console.error(e);}
 return x;};}

/* board target: finish above your main rival in the same league */
function rvObjective(){
 var B=G.board,c=U();if(!B||!c)return null;
 if(B.rv!==undefined&&(!B.rv||(G.clubs[B.rv.id]&&C(B.rv.id).lg===c.lg)))return B.rv;
 var r=rivalsOf().filter(function(x){return C(x.id).lg===c.lg&&x.lvl>=2;})[0];
 B.rv=r?{id:r.id,lvl:r.lvl,txt:'Finish above '+C(r.id).nm}:null;
 return B.rv;
}
if(typeof setObjectives==='function'){var _rvSetObj=setObjectives;setObjectives=function(){var B=_rvSetObj.apply(this,arguments);try{B.rv=undefined;rvObjective();}catch(e){console.error(e);}return B;};}
if(typeof evalSeason==='function'){var _rvEval=evalSeason;evalSeason=function(){
 var ev=_rvEval.apply(this,arguments);
 try{
  var c=U(),B=G.board,o=B&&rvObjective(),rk=sortTable(c.lg),me=rk.indexOf(c.id),t=G.tab[c.lg];
  if(o&&rk.indexOf(o.id)>=0){var above=me<rk.indexOf(o.id),d=(above?2:-2.5)*o.lvl*(above?1:(G.set.board==='lenient'?0.7:1));
   B.conf=clamp(B.conf+d,0,100);ev.delta+=d;ev.notes.push('Rivals: '+(above?'finished above ':'finished below ')+C(o.id).nm+' (target: '+o.txt+').');}
  /* finishing next to a club (within 3 points) stokes a rivalry; all grown heat cools a little each summer */
  [rk[me-1],rk[me+1]].forEach(function(id){if(id&&t[id]&&t[c.id]&&Math.abs(t[id].pts-t[c.id].pts)<=3)rvHeat(id,5);});
  var s=rvStore();Object.keys(s.heat).forEach(function(id){s.heat[id]=Math.round(s.heat[id]*0.8*10)/10;if(s.heat[id]<1)delete s.heat[id];});
 }catch(e){console.error(e);}
 return ev;};}

/* screens: derby badge on Home, Rivals card on Club, rivals target on Board */
var _rvHome=SCR.home;
SCR.home=function(){
 var h=_rvHome.apply(this,arguments);
 try{var nf=nextFixture();if(nf){var tags=[];nf.f.forEach(function(f){if(!f.h)return;var r=rivalOf(f.h===G.user?f.a:f.h);if(r)tags.push(rvTag(r));});
  if(tags.length)h=h.replace('<h3>Next up</h3>','<h3>Next up '+tags.join(' ')+'</h3>');}
  var o=rvObjective();if(o&&G.board)h=h.replace('<span>Position</span>','<span>Rivals</span><span>'+esc(o.txt)+' ('+rankOf(o.id)+')</span><span>Position</span>');
 }catch(e){console.error(e);}
 return h;
};
function rivalsCard(){
 var l=rivalsOf();
 var rows=l.map(function(r){var o=C(r.id),h=rvH2H(r.id);return '<tr class="'+(r.lvl===3?'rvf':'')+'"><td>'+crest(o,22)+'</td><td><b>'+esc(o.nm)+'</b><div class="mut sm">'+esc(r.name)+(r.fr?' · your friend\'s club':'')+'</div></td><td><span class="sm">'+RV_LVL[r.lvl][0]+'</span>'+bar(r.heat,r.lvl===3?'var(--bad)':r.lvl===2?'var(--warn)':'var(--good)')+'</td><td class="c">'+h[0]+'-'+h[1]+'-'+h[2]+'<div class="mut sm">'+h[3]+':'+h[4]+'</div></td><td class="c">'+(G.leagues[o.lg]&&o.lg===U().lg?rankOf(o.id):'<span class="mut sm">'+esc(LG[o.lg].n)+'</span>')+'</td></tr>';}).join('');
 return '<div class="card"><h3>🔥 Rivalries</h3>'+(rows?'<table><tr><th></th><th>Club</th><th>Rivalry</th><th class="c">W-D-L</th><th class="c">Pos</th></tr>'+rows+'</table>':'<div class="mut sm">No rivals yet.</div>')+
  '<div class="mut sm" style="margin-top:8px">Derby wins lift team spirit, morale and board confidence; defeats hurt more than normal. Rivalries grow from tight games, cup ties, red cards, transfers between the clubs and finishing close in the table, and cool off a little every summer. Selling to a rival angers your fans.</div></div>';
}
var _rvClub=SCR.club;
SCR.club=function(){return _rvClub.apply(this,arguments)+rivalsCard();};

/* ---------------- 3. board requests ---------------- */
var BREQ={
 tb:{nm:'More transfer money',ic:'💷',money:1,desc:'Extra money added to your transfer budget.'},
 wb:{nm:'Higher wage budget',ic:'💰',money:1,desc:'Extra weekly wage budget for new signings and renewals.'},
 tr:{nm:'Upgrade the training ground',ic:'🏋️',desc:'One more star for the training ground: faster player growth.'},
 yo:{nm:'Upgrade the academy',ic:'🎓',desc:'One more star for academy facilities: better youth intakes.'},
 pat:{nm:'Lower this season\'s target',ic:'🙏',desc:'Ask the board to accept a lower league finish this season.'}
};
function breqState(){var B=G.board;B.req=B.req||{log:[],cd:{}};return B.req;}
function breqRange(k){
 var c=U(),sv=c.sv||sumVal(c);
 if(k==='tb'){var mx=Math.max(3,sv*0.12);return {min:mx/40,max:mx,step:mx/40,ref:Math.max(2,sv*0.06),def:mx/8};}
 if(k==='wb'){var mw=Math.max(15,c.wb*0.35);return {min:mw/35,max:mw,step:mw/35,ref:Math.max(5,c.wb*0.1),def:mw/7};}
 if(k==='pat')return {min:1,max:2,step:1,def:1};
 return null;
}
function breqAmt(k){var r=breqRange(k);if(!r)return 0;UI.breqAmt=UI.breqAmt||{};var v=UI.breqAmt[k];if(v==null)v=r.def;return clamp(v,r.min,r.max);}
function breqFmt(k,v){return k==='tb'?fmtM(v):k==='wb'?fmtK(v)+'/wk':k==='pat'?v+(v>1?' places':' place'):'';}
/* how greedy is this ask? about 1 = a big but reasonable ask */
function breqGreed(k,v){
 var c=U(),r=breqRange(k);
 if(k==='tb'||k==='wb')return v/r.ref;
 if(k==='tr'||k==='yo'){var l=c.fac[k];return 0.35+0.22*l;}
 if(k==='pat')return v===1?0.7:1.5;
 return 1;
}
function breqBlock(k){
 var c=U(),B=G.board,S=breqState(),now=tAbs(),cd=S.cd[k];
 if(cd&&now<cd)return 'The board won\'t discuss this again until '+(cd-now)+' more week'+(cd-now>1?'s':'')+' have passed.';
 if((k==='tr'||k==='yo')&&c.fac[k]>=5)return 'Already at the top level.';
 if(k==='pat'){if(G.week>=30)return 'Too late in the season: the board want to see it through.';if(B.patY===G.year)return 'You already asked for patience this season.';if(B.lg>=G.leagues[c.lg].ids.length)return 'The target cannot go any lower.';}
 return null;
}
function breqChance(k,v){
 var B=G.board,S=breqState(),now=tAbs();
 var cf=clamp((B.conf-10)/60,0,1.25);                          /* faith in you: 10% none, 70% full */
 var g=breqGreed(k,v),gf=1/(1+Math.pow(g/0.6,2));               /* greed */
 var recent=S.log.filter(function(x){return now-x.t<8;}).length,fat=Math.pow(0.7,recent);   /* pestering */
 return clamp(0.98*cf*gf*fat,0.01,0.95);
}
function breqWord(p){return p>=0.75?['Very likely','g']:p>=0.5?['Likely','g']:p>=0.3?['Could go either way','w']:p>=0.12?['Unlikely','w']:['Very unlikely','b'];}
/* local-only chance: a hash of this career, week and request, never the shared random stream */
function breqRoll(k){var s=[G.code||(G.mp&&G.mp.code)||'',G.user,G.year,G.week,k].join('|'),h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
 h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);h^=h>>>16;return (h>>>0)/4294967296;}
function breqGrant(k,v,partial){
 var c=U(),B=G.board;
 if(k==='tb'){c.tb+=v;}
 else if(k==='wb'){c.wb+=v;}
 else if(k==='tr'||k==='yo'){c.fac[k]=Math.min(5,c.fac[k]+1);}
 else if(k==='pat'){var n=G.leagues[c.lg].ids.length;B.lg=Math.min(n,B.lg+v);B.lgTxt=describeLg(c,B.lg);B.patY=G.year;}
 var txt=k==='tb'?fmtM(v)+' added to the transfer budget':k==='wb'?fmtK(v)+'/wk added to the wage budget':k==='tr'?'Training ground upgraded to '+c.fac.tr+' stars':k==='yo'?'Academy facilities upgraded to '+c.fac.yo+' stars':'League target lowered to: '+B.lgTxt;
 return txt;
}
function breqAsk(k){
 var c=U(),B=G.board,S=breqState(),bl=breqBlock(k);if(bl){toast(bl);return;}
 var v=breqAmt(k),p=breqChance(k,v),g=breqGreed(k,v),u=breqRoll(k),now=tAbs(),q=BREQ[k];
 var ok=u<p,counter=!ok&&q.money&&u<Math.min(0.97,p*1.8+0.12)&&g>0.4;
 S.log.push({t:now,y:G.year,w:G.week,k:k,v:v,ok:ok?1:counter?2:0});if(S.log.length>12)S.log.shift();
 var h;
 if(ok){
  S.cd[k]=now+(k==='pat'?99:8);
  var txt=breqGrant(k,v);if(g>1.1)B.conf=clamp(B.conf-1,0,100);
  addMsg('board','Board request approved',q.nm+' ('+(breqFmt(k,v)||'approved')+'): '+txt+'.'+(g>1.1?' Chairman: "We have backed you. We expect a return."':''));
  addNews('board',c.nm+' board back their manager: '+txt.toLowerCase());
  h='<h2>✅ The board say yes</h2><div>'+esc(txt)+'.</div>'+(g>1.1?'<div class="mut sm" style="margin-top:6px">It was a big ask: "We have backed you. We expect a return." Confidence −1.</div>':'');
 }else if(counter){
  S.cd[k]=now+4;var half=Math.round(v*0.5*100)/100;UI.breqCounter={k:k,v:half,t:now};
  h='<h2>🤝 The board make a counter-offer</h2><div>Chairman: "'+breqFmt(k,v)+' is too much. We can find <b>'+breqFmt(k,half)+'</b>, and that is our final word."</div><div class="row" style="margin-top:12px"><button class="btn p" data-a="breqtake">Accept '+breqFmt(k,half)+'</button><button class="btn" data-a="close">No thanks</button></div>';
 }else{
  S.cd[k]=now+(p<0.15?6:4);
  var loss=Math.round((0.5+1.5*Math.min(g,2))*10)/10;B.conf=clamp(B.conf-loss,0,100);
  var why=B.conf<35?'"Frankly, you are not in a position to be asking for anything."':g>1.3?'"That request is unreasonable."':recentN()>1?'"You keep coming to us with requests. Focus on the football."':'"Not at this time."';
  addMsg('board','Board request refused',q.nm+(breqFmt(k,v)?' ('+breqFmt(k,v)+')':'')+': the board said no. Chairman: '+why+' Board confidence −'+loss+'.');
  h='<h2>❌ The board say no</h2><div>Chairman: '+esc(why)+'</div><div class="mut sm" style="margin-top:6px">Board confidence −'+loss+'. Smaller requests, better results and asking less often all help.</div>';
 }
 openModal(h);render();
 function recentN(){return S.log.filter(function(x){return now-x.t<8;}).length;}
}
function breqCard(){
 var B=G.board,k=UI.breqK||'tb',q=BREQ[k],r=breqRange(k),v=breqAmt(k),bl=breqBlock(k),S=breqState();
 var p=breqChance(k,v),w=breqWord(p);
 var h='<div class="card breq"><h3>Ask the board</h3><div class="mut sm" style="margin-bottom:8px">The greedier the request and the lower their confidence in you ('+Math.round(B.conf)+'%), the less likely the board say yes. Pestering them lowers your chances, and a refusal costs a little confidence.</div>'+
  '<div class="breqk">'+Object.keys(BREQ).map(function(x){return '<button class="'+(x===k?'on':'')+'" data-a="breqk" data-k="'+x+'"><i>'+BREQ[x].ic+'</i>'+esc(BREQ[x].nm)+'</button>';}).join('')+'</div>'+
  '<div class="sm" style="margin:10px 0 6px">'+esc(q.desc)+((k==='tr'||k==='yo')?' Now: '+stars(U().fac[k]):'')+(k==='pat'?' Now: '+esc(B.lgTxt)+' (position '+B.lg+')':'')+'</div>';
 if(r&&k!=='pat')h+='<div class="row"><input type="range" data-c="breqamt" min="'+r.min+'" max="'+r.max+'" step="'+r.step+'" value="'+v+'" style="flex:1"><b id="breqv" style="min-width:96px;text-align:right">'+breqFmt(k,v)+'</b></div>';
 if(k==='pat')h+='<div class="seg">'+[1,2].map(function(n){return '<button data-a="breqpat" data-v="'+n+'" class="'+(v===n?'on':'')+'">'+n+(n>1?' places':' place')+'</button>';}).join('')+'</div>';
 h+='<div class="row" style="margin-top:10px"><span class="sm">Chance</span><b id="breqw" class="'+w[1]+'">'+w[0]+'</b><span class="mut sm" id="breqp">about '+Math.round(p*20)*5+'%</span><span class="spacer"></span><button class="btn p" data-a="breqask" '+(bl?'disabled':'')+'>Ask the board</button></div>'+
  (bl?'<div class="w sm" style="margin-top:6px">'+esc(bl)+'</div>':'');
 if(S.log.length)h+='<div class="mut sm" style="margin-top:10px">Recent requests: '+S.log.slice(-4).reverse().map(function(x){return esc(BREQ[x.k].nm)+(breqFmt(x.k,x.v)?' '+breqFmt(x.k,x.v):'')+' ('+seasonLabel(x.y).slice(-5)+' wk '+x.w+') '+(x.ok===1?'<span class="g">yes</span>':x.ok===2?'<span class="w">counter</span>':'<span class="b">no</span>');}).join(' · ')+'</div>';
 return h+'</div>';
}
function breqPaint(){
 var k=UI.breqK||'tb',v=breqAmt(k),p=breqChance(k,v),w=breqWord(p);
 var a=$('#breqv'),b=$('#breqw'),c=$('#breqp');if(a)a.textContent=breqFmt(k,v);if(b){b.textContent=w[0];b.className=w[1];}if(c)c.textContent='about '+Math.round(p*20)*5+'%';
}
Object.assign(ACT,{
 breqk:function(d){UI.breqK=d.k;render();},
 breqpat:function(d){UI.breqAmt=UI.breqAmt||{};UI.breqAmt.pat=+d.v;render();},
 breqask:function(){breqAsk(UI.breqK||'tb');},
 breqtake:function(){var x=UI.breqCounter;UI.breqCounter=null;if(!x||x.t!==tAbs()){closeModal();return;}
  var txt=breqGrant(x.k,x.v);var S=breqState();S.cd[x.k]=tAbs()+8;var last=S.log[S.log.length-1];if(last&&last.k===x.k)last.v=x.v;
  addMsg('board','Board counter-offer accepted',txt+'.');openModal('<h2>✅ Deal done</h2><div>'+esc(txt)+'.</div>');render();}
});
document.addEventListener('input',function(e){var t=e.target;if(!t.dataset||t.dataset.c!=='breqamt'||!G)return;UI.breqAmt=UI.breqAmt||{};UI.breqAmt[UI.breqK||'tb']=+t.value;breqPaint();});
var _rvBoard=SCR.board;
SCR.board=function(){
 var h=_rvBoard.apply(this,arguments),o=null;try{o=rvObjective();}catch(e){}
 if(o)h=h.replace('<span>Current position</span>','<span>Rivals</span><b>'+esc(o.txt)+' (they are '+rankOf(o.id)+')</b><span>Current position</span>');
 var i=h.indexOf('<div class="card"><h3>History</h3>');
 return i>=0?h.slice(0,i)+breqCard()+h.slice(i):h+breqCard();
};

/* top bar: copy-link button next to the join code; drop ?invite= from the address once a career is open */
var _rvRender=render;
render=function(){
 var x=_rvRender.apply(this,arguments);
 try{
  if(G){var st=document.querySelector('#top .stat[data-s="online"]');if(st&&!st.querySelector('.invb')){var b=document.createElement('button');b.className='invb';b.setAttribute('data-a','invcopy');b.title='Copy invite link';b.textContent='🔗 Copy link';st.appendChild(b);}
   if(UI.inviteCode){UI.inviteCode=null;try{history.replaceState(null,'',String(location.href).split('?')[0]);}catch(e){}}}
 }catch(e){}
 return x;
};
(function(){var css='.invrow{display:flex;gap:6px;align-items:center;margin:4px 0 8px;flex-wrap:wrap}.invrow input{flex:1;min-width:180px;font-size:12px}'+
 '#top .stat .invb{margin-top:3px;font-size:10px;padding:2px 6px;border-radius:6px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:inherit;cursor:pointer}#top .stat .invb:hover{background:rgba(255,255,255,.14)}'+
 '.card.invite{border:1px solid var(--club,#2ee6a6)}'+
 '.breqk{display:flex;flex-wrap:wrap;gap:6px}.breqk button{flex:1 1 140px;display:flex;align-items:center;gap:6px;padding:8px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:inherit;cursor:pointer;font-size:13px;text-align:left}.breqk button.on{border-color:var(--club,#2ee6a6);background:rgba(46,230,166,.12)}.breqk i{font-style:normal}'+
 'tr.rvf td{background:rgba(255,80,80,.06)}';
 var s=document.createElement('style');s.textContent=css;document.head.appendChild(s);})();
if(!G)startScreen();
