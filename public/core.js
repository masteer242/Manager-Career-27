'use strict';
/* ================= CORE: utils, players, clubs, world ================= */
var G=null;
var MP={on:false,keyN:{}};
var LG={};
var R=Math.random;
function ri(a,b){return a+Math.floor(R()*(b-a+1));}
function pick(a){return a[Math.floor(R()*a.length)];}
function gauss(){var u=0,v=0;while(!u)u=R();while(!v)v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185307*v);}
function clamp(x,a,b){return x<a?a:x>b?b:x;}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function withSeed(key,fn){var o=R;R=mulberry32(hash(key));try{return fn();}finally{R=o;}}
/* run cosmetic code (news wording) without touching the shared seeded random stream */
function quiet(fn){var o=R;R=Math.random;try{return fn();}finally{R=o;}}
function tAbs(){return (G.year-2026)*47+G.week;}
function seeded(key,fn){if(typeof MP!=='undefined'&&MP.on&&G.mp)return withSeed(G.mp.seed+'|'+tAbs()+'|'+key,fn);return fn();}
/* online rooms: players/scouts that exist only in this manager's world (own youth intake, scouted wonderkids,
   scouts) get ids from a separate local range and never touch the shared random stream, so the ids and draws of
   everything shared (computer clubs' youth, regens) stay identical in every friend's world */
var LOCALIDS=0;
function localIds(fn){
 if(LOCALIDS||typeof MP==='undefined'||!MP.on||!G||!G.mp)return fn();
 var s=G.pid;G.pid=G.mp.lpid||900000000;LOCALIDS=1;
 try{return quiet(fn);}finally{LOCALIDS=0;G.mp.lpid=G.pid;G.pid=s;}
}
function hash(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function fmtM(m){if(m>=1000)return '£'+(m/1000).toFixed(2)+'bn';if(m>=100)return '£'+Math.round(m)+'m';if(m>=10)return '£'+m.toFixed(1)+'m';if(m>=1)return '£'+m.toFixed(2)+'m';return '£'+Math.round(m*1000)+'k';}
function fmtK(k){return k>=1000?'£'+(k/1000).toFixed(2)+'m':'£'+Math.round(k)+'k';}
function seasonLabel(y){return y+'/'+String(y+1).slice(2);}
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function dateOf(week,year){var d=new Date(Date.UTC(year==null?G.year:year,6,1)+week*7*86400000);return d.getUTCDate()+' '+MON[d.getUTCMonth()]+' '+d.getUTCFullYear();}
function weekOfDate(week){return dateOf(week);}
var POS=['GK','CB','LB','RB','CDM','CM','CAM','LW','RW','ST'];
var FORM={
'4-3-3':['GK','LB','CB','CB','RB','CM','CM','CM','LW','ST','RW'],
'4-2-3-1':['GK','LB','CB','CB','RB','CDM','CDM','LW','CAM','RW','ST'],
'4-4-2':['GK','LB','CB','CB','RB','LW','CM','CM','RW','ST','ST'],
'3-5-2':['GK','CB','CB','CB','LB','CDM','CM','CAM','RB','ST','ST'],
'4-1-4-1':['GK','LB','CB','CB','RB','CDM','LW','CM','CM','RW','ST'],
'5-3-2':['GK','LB','CB','CB','CB','RB','CM','CM','CM','ST','ST'],
'3-4-3':['GK','CB','CB','CB','LB','CM','CM','RB','LW','ST','RW'],
'4-3-2-1':['GK','LB','CB','CB','RB','CM','CDM','CM','CAM','CAM','ST'],
'4-3-3 (holding)':['GK','LB','CB','CB','RB','CM','CDM','CM','LW','ST','RW'],
'4-4-2 (diamond)':['GK','LB','CB','CB','RB','CDM','CM','CM','CAM','ST','ST'],
'4-4-1-1':['GK','LB','CB','CB','RB','LW','CM','CM','RW','CAM','ST'],
'4-5-1':['GK','LB','CB','CB','RB','LW','CM','CDM','CM','RW','ST'],
'4-2-2-2':['GK','LB','CB','CB','RB','CDM','CDM','CAM','CAM','ST','ST'],
'4-3-1-2':['GK','LB','CB','CB','RB','CM','CDM','CM','CAM','ST','ST'],
'4-2-4':['GK','LB','CB','CB','RB','CM','CM','LW','ST','ST','RW'],
'3-4-2-1':['GK','CB','CB','CB','LB','CM','CM','RB','CAM','CAM','ST'],
'3-4-1-2':['GK','CB','CB','CB','LB','CM','CM','RB','CAM','ST','ST'],
'3-1-4-2':['GK','CB','CB','CB','CDM','LB','CM','CM','RB','ST','ST'],
'5-4-1':['GK','LB','CB','CB','CB','RB','LW','CM','CM','RW','ST'],
'5-2-3':['GK','LB','CB','CB','CB','RB','CM','CM','LW','ST','RW'],
'5-2-1-2':['GK','LB','CB','CB','CB','RB','CDM','CDM','CAM','ST','ST']};
var PEN={GK:{GK:0},
CB:{CB:0,CDM:5,LB:7,RB:7,CM:12},LB:{LB:0,RB:4,CB:6,LW:6,CDM:9,CM:11},RB:{RB:0,LB:4,CB:6,RW:6,CDM:9,CM:11},
CDM:{CDM:0,CM:3,CB:5,CAM:8,LB:10,RB:10},CM:{CM:0,CDM:2,CAM:3,LW:7,RW:7,LB:12,RB:12,CB:12},
CAM:{CAM:0,CM:3,ST:5,LW:4,RW:4,CDM:7},LW:{LW:0,RW:4,ST:5,CAM:4,CM:8,LB:10},RW:{RW:0,LW:4,ST:5,CAM:4,CM:8,RB:10},ST:{ST:0,CAM:6,LW:6,RW:6,CM:12}};
function pen(pp,sp){if(pp==='GK'||sp==='GK')return pp===sp?0:60;var r=PEN[pp];return r&&r[sp]!=null?r[sp]:30;}
/* a player's penalty in a slot: position table, or his own secondary positions (p.alt, from ALT_POS in data5.js) */
function posPen(p,sp){var b=pen(p.pos,sp);if(p.alt&&p.alt[sp]!=null&&p.alt[sp]<b)b=p.alt[sp];return b;}
function altFor(nm){var t=(typeof ALT_POS!=='undefined')&&ALT_POS[nm];if(!t)return null;var o={};t.split(',').forEach(function(x){var k=x.split(':');o[k[0]]=+k[1];});return o;}
var OFFS={ST:[1,4,-8,-1,-32,3],LW:[8,0,-3,6,-30,-8],RW:[8,0,-3,6,-30,-8],CAM:[0,2,6,5,-24,-8],CM:[-2,-4,6,2,-8,0],CDM:[-6,-12,3,-4,6,6],CB:[-6,-24,-8,-14,6,6],LB:[3,-18,-2,0,0,0],RB:[3,-18,-2,0,0,0],GK:[0,0,0,0,0,0]};
var ATTL={GK:['DIV','HAN','KIC','REF','SPD','POS'],def:['PAC','SHO','PAS','DRI','DEF','PHY']};
var NATS={en:['England','England','England','Wales','Scotland','Ireland','Jamaica','Nigeria'],es:['Spain'],de:['Germany','Turkey','Poland'],it:['Italy'],fr:['France','France','Algeria','Senegal','Morocco','Cameroon','Mali'],nl:['Netherlands','Belgium','Suriname'],pt:['Portugal','Brazil','Cape Verde','Angola'],br:['Brazil'],ar:['Argentina','Paraguay'],tr:['Turkey'],jp:['Japan'],kr:['South Korea'],sa:['Saudi Arabia','Egypt','Morocco'],mx:['Mexico','USA'],pl:['Poland'],cs:['Czechia','Slovakia'],sl:['Croatia','Serbia','Slovenia','Bosnia','Montenegro'],ua:['Ukraine'],gr:['Greece','Albania'],no:['Norway','Sweden','Denmark','Iceland','Finland'],at:['Austria','Switzerland'],us:['USA','Canada'],au:['Australia','New Zealand'],af:['Ghana','Nigeria','Senegal','Ivory Coast','Egypt','South Africa','Cameroon','Mali','Morocco'],co:['Colombia','Uruguay','Ecuador','Venezuela','Chile','Peru']};

function initDefs(){LEAGUES.forEach(function(l){l.names=l.cl.split(',');LG[l.id]=l;});}
function genName(pool){var n=NAMES[pool]||NAMES.en;return pick(n[0])+' '+pick(n[1]);}
function offs(pos){return OFFS[pos].map(function(x){return Math.round(x+gauss()*3);});}
function ageMult(a){return a<=18?1.25:a<=21?1.2:a<=24?1.1:a<=27?1:a<=29?0.85:a<=31?0.6:a<=33?0.38:0.2;}
function calcVal(p){var eff=p.ovr+(typeof visGap==="function"?visGap(p):Math.max(0,p.pot-p.ovr))*(p.age<=19?0.55:p.age<=22?0.4:p.age<=25?0.2:0);var v=150*Math.exp(0.115*(eff-90))*ageMult(p.age);if(p.con<=1)v*=0.65;return Math.max(0.02,v);}
function wageFactor(lg){var l=LG[lg];if(!l)return 0.5;if(lg==='SAU1')return 1.3;return 0.15+0.85*Math.pow(l.r/93,2);}
function calcWage(p,lg){var v=calcVal(p);return Math.max(0.5,8*Math.pow(v,0.78)*wageFactor(lg||'ENG2'));}
function ovr(p){return Math.round(p.ovr);}
function potOf(p){return Math.round(p.pot);}

function mkP(o){
 var fl=o.fl||'';
 var p={id:'p'+(++G.pid),nm:o.nm,age:o.age,pos:o.pos,ovr:o.ovr,pot:Math.max(o.pot,o.ovr),club:o.club||null,fl:fl,nat:o.nat||'',con:o.con||ri(1,5),
  loy:fl.indexOf('L')>=0?100:(o.loy!=null?o.loy:ri(20,90)),amb:o.amb!=null?o.amb:ri(25,95),dev:clamp(1+gauss()*0.18,0.65,1.4),
  ip:fl.indexOf('I')>=0?1.7:(R()<0.1?1.4:1),chem:o.chem!=null?o.chem:ri(55,75),mor:ri(60,75),form:0,fit:100,inj:0,ban:0,yc:0,
  s:{a:0,g:0,as:0,r:0,m:0},pp:0.6,o:offs(o.pos),real:o.real?1:0};
 var alt=altFor(o.nm);if(alt)p.alt=alt;
 p.val=calcVal(p);p.wage=calcWage(p,o.lg);
 G.players[p.id]=p;return p;
}
function hueFor(nm){var h=hash(nm)%360;return 'hsl('+h+',55%,42%)';}
function P(id){return G.players[id];}
function C(id){return G.clubs[id];}
function U(){return G.clubs[G.user];}
function leagueOf(c){return LG[c.lg];}
function squad(c){return c.sq.map(function(i){return G.players[i];}).filter(Boolean);}

function genPlayerAt(base,pos,opts){
 opts=opts||{};
 var starter=opts.starter;
 var age=opts.age||(starter?ri(22,32):ri(19,34));
 var o=starter?base+gauss()*3:base-5-Math.abs(gauss())*3.5;
 return {nm:genName(opts.pool||'en'),age:age,pos:pos,ovr:clamp(Math.round(o),28,95),pot:0,nat:pick(NATS[opts.pool||'en']||['England']),lg:opts.lg};
}
function genProspect(base,rep,pool,lg,minAge,maxAge,qBonus){
 var age=ri(minAge==null?16:minAge,maxAge==null?20:maxAge);
 var pos=pick(['GK','CB','CB','LB','RB','CDM','CM','CM','CAM','LW','RW','ST','ST']);
 var ov=clamp(Math.round(36+(age-15)*3.5+(base-40)*0.28+gauss()*4),22,Math.max(30,base-3));
 var gap=7+Math.abs(gauss())*9+(R()<0.07?12:0)+rep*0.04+(qBonus||0);
 var pot=clamp(Math.round(ov+gap),ov+2,94);
 return {nm:genName(pool||'en'),age:age,pos:pos,ovr:ov,pot:pot,nat:pick(NATS[pool||'en']||['England']),lg:lg,fl:'A'};
}
function parseStarRow(t){var a=t.split(',');return {nm:a[0],age:+a[1],pos:a[2],ovr:+a[3],pot:+a[4],fl:a[5]||'',real:1};}
function parseStars(name){
 var s=STARS[name];if(!s)return [];
 return s.split(';').filter(Boolean).map(parseStarRow);
}
function genSquad(c,l){
 var s=c.rep,base=40+0.5*s+(l.t>=3?2:0);
 var need={GK:3,CB:5,LB:2,RB:2,CDM:2,CM:3,CAM:2,LW:2,RW:2,ST:3};
 var real=parseStars(c.raw);
 if(real.length>5){var top=real.map(function(r){return r.ovr;}).sort(function(a,b){return b-a;}).slice(0,8);base=Math.max(base,top.reduce(function(a,b){return a+b;},0)/top.length-5);}
 var have={};
 real.forEach(function(r){r.club=c.id;r.lg=l.id;if(r.age>=36&&r.fl.indexOf('L')<0&&R()<0.3)r.fl+='';var p=mkP(r);p.nat=l.c;c.sq.push(p.id);have[r.pos]=(have[r.pos]||0)+1;});
 var full=real.length>=22||(c.at&&real.length>=20);   /* clubs with a full real squad (or an all-time one, alltime.js) get no made-up fillers or prospects (data5.js) */
 POS.forEach(function(pos){
  var n=full?0:Math.max(0,need[pos]-(have[pos]||0));
  for(var i=0;i<n;i++){
   var o=genPlayerAt(base,pos,{starter:!have[pos]&&i<(pos==='CB'||pos==='CM'?2:1),pool:l.pool,lg:l.id});
   if(real.length>10)o.ovr=Math.min(o.ovr,Math.round(base-3));   /* gap-fillers at real-squad clubs never outshine the real players */
   var a=o.age;o.pot=Math.max(o.ovr,Math.round(o.ovr+(a<=23?Math.abs(gauss())*6+2:a<=26?Math.abs(gauss())*2:0)));
   o.club=c.id;var p=mkP(o);c.sq.push(p.id);
  }
 });
 var np=full?0:(l.t===1&&c.rep>55)?3:2;
 for(var k=0;k<np;k++){var o=genProspect(base,c.rep,l.pool,l.id);o.club=c.id;var p=mkP(o);c.sq.push(p.id);}
 if(!full&&R()<0.35){var o2=genProspect(base+2,c.rep,l.pool,l.id,17,19);o2.club=c.id;c.sq.push(mkP(o2).id);}
 if(!full&&c.rep<72&&typeof genGems==='function')genGems(c,l,base);   /* rare hidden gems at smaller clubs (youth.js) */
 if(typeof applyTenure==='function')applyTenure(c);   /* chemistry from years at the club, realistic contracts (tenure.js) */
}
function sumVal(c){return squad(c).reduce(function(a,p){return a+p.val;},0);}
function sumWage(c){return squad(c).reduce(function(a,p){return a+p.wage;},0);}
function initFinance(c){
 var sv=sumVal(c),sw=sumWage(c);
 c.sv=sv;c.tb=Math.max(0.8,sv*0.14);c.wb=Math.max(5,sw*1.07);c.ops=1.5+Math.min(25,sv*0.012);c.rev=8+sv*0.07;
 var r=c.rep;c.st={coach:clamp(Math.round(r/25+gauss()*0.6),1,5),physio:clamp(Math.round(r/25+gauss()*0.6),1,5),asst:clamp(Math.round(r/25+gauss()*0.6),1,5),ych:clamp(Math.round(r/26+gauss()*0.7),1,5),scouts:[],legends:[]};
 c.fac={tr:clamp(Math.round(r/22),1,5),yo:clamp(Math.round(r/22),1,5)};
 var inf=(typeof CLUB_INFRA!=='undefined')&&CLUB_INFRA[c.raw];   /* elite clubs: see data5.js */
 if(inf){['coach','physio','asst','ych'].forEach(function(k){c.st[k]=Math.max(c.st[k],inf.st);});c.fac.tr=Math.max(c.fac.tr,inf.fac);c.fac.yo=Math.max(c.fac.yo,inf.fac);}
 if(typeof acadInfra==='function')acadInfra(c);   /* famous academies (youth.js) */
}
function buildWorld(){
 var seen={};
 LEAGUES.forEach(function(l){l.names.forEach(function(n){seen[n]=(seen[n]||0)+1;});});
 LEAGUES.forEach(function(l){
  var n=l.names.length,ids=[];
  l.names.forEach(function(nm,i){
   var id=l.id+':'+i,rep=l.bot+(l.top-l.bot)*Math.pow(1-(n>1?i/(n-1):0),1.15);
   var c={id:id,nm:seen[nm]>1?nm+' ('+l.c+')':nm,raw:nm,lg:l.id,rep:Math.round(rep),sq:[],yth:[],fm:(function(f){return (typeof CLUB_FM!=='undefined'&&CLUB_FM[nm])||f;})(pick(['4-3-3','4-2-3-1','4-4-2','4-3-3','4-2-3-1','3-5-2','4-1-4-1'])),   /* CLUB_FM in data5.js; pick() still runs so online worlds stay in step */
   tc:62,tr:{att:0,mid:0,def:0},cr:hueFor(nm),form:[],cl:0,clLast:0,hist:[]};
   G.clubs[id]=c;ids.push(id);
  });
  G.leagues[l.id]={id:l.id,ids:ids};
 });
 LEAGUES.forEach(function(l){l.names.forEach(function(nm,i){genSquad(G.clubs[l.id+':'+i],l);});});
 Object.keys(G.clubs).forEach(function(id){initFinance(G.clubs[id]);});
}
function initials(nm){var w=nm.replace(/[()]/g,'').split(' ').filter(Boolean);if(w.length===1)return w[0].slice(0,3).toUpperCase();return (w[0][0]+w[1][0]+(w[2]?w[2][0]:'')).toUpperCase();}

/* effective rating */
function avail(p){return !p.inj&&!p.ban&&p.fit>=35&&!p.loan;}
function eff(p,pos,c,role){
 var e=p.ovr-posPen(p,pos)+(role&&typeof roleAdj==='function'?roleAdj(p,pos,role):0);
 e+=(p.form||0)*0.22;
 e+=((p.chem==null?60:p.chem)-60)*0.04;
 e+=((p.mor==null?65:p.mor)-65)*0.035;
 var f=p.fit==null?100:p.fit;if(f<90)e-=(90-f)*0.11;
 if(c)e+=(c.tc-60)*0.03;
 return e;
}
var SLOTPRIO={GK:0,CB:1,ST:2,LB:3,RB:3,LW:4,RW:4,CM:5,CDM:5,CAM:6};
function autoXI(c,fm,exclude,roles){
 var pool=squad(c).filter(function(p){return avail(p)&&!(exclude&&exclude[p.id]);});
 var slots=FORM[fm],used={},res=new Array(11);
 var order=slots.map(function(s,i){return i;}).sort(function(a,b){return SLOTPRIO[slots[a]]-SLOTPRIO[slots[b]];});
 order.forEach(function(i){
  var pos=slots[i],best=null,bv=-999;
  for(var k=0;k<pool.length;k++){var p=pool[k];if(used[p.id])continue;var v=eff(p,pos,c,roles&&roles[i]);if(v>bv){bv=v;best=p;}}
  if(best){used[best.id]=1;res[i]=best.id;}
 });
 for(var i2=0;i2<11;i2++){if(!res[i2]){var any=squad(c).filter(function(p){return !used[p.id]&&!p.inj&&!p.loan;}).sort(function(a,b){return b.ovr-a.ovr;})[0];if(any){used[any.id]=1;res[i2]=any.id;}else{res[i2]=null;}}}
 return res;
}
function autoBench(c,xi,n){
 var inx={};xi.forEach(function(i){if(i)inx[i]=1;});
 var pool=squad(c).filter(function(p){return avail(p)&&!inx[p.id];}).sort(function(a,b){return b.ovr-a.ovr;});
 var b=[],gk=pool.filter(function(p){return p.pos==='GK';})[0];
 if(gk)b.push(gk.id);
 pool.forEach(function(p){if(b.length<(n||7)&&b.indexOf(p.id)<0)b.push(p.id);});
 return b;
}
var SW={GK:{d:1},CB:{d:1},LB:{d:.7,m:.1,a:.2},RB:{d:.7,m:.1,a:.2},CDM:{d:.45,m:.55},CM:{d:.2,m:.7,a:.1},CAM:{m:.35,a:.65},LW:{a:.8,m:.2},RW:{a:.8,m:.2},ST:{a:1}};
/* player roles: shift the slot's att/mid/def weights and goal/assist odds */
var ROLES={
 GK:{gk:['Goalkeeper',{}],sw:['Sweeper keeper',{d:-.1,m:.1,aw:2}]},
 CB:{cb:['Centre-back',{}],bp:['Ball-playing CB',{d:-.15,m:.15,aw:1.8}],st:['Stopper',{d:.1,gw:1.2}]},
 LB:{fb:['Full-back',{}],wb:['Wing-back',{d:-.25,a:.25,aw:1.6,gw:1.6}],ib:['Inverted full-back',{d:-.1,m:.25,a:-.1}],df:['Defensive full-back',{d:.2,a:-.15,aw:.6}]},
 CDM:{hold:['Holding midfielder',{}],dlp:['Deep playmaker',{d:-.15,m:.2,aw:2}],anc:['Anchor',{d:.25,m:-.2,aw:.6}],b2b:['Ball-winning mid',{d:.1,a:.1,gw:1.5}]},
 CM:{cm:['Central midfielder',{}],b2b:['Box-to-box',{d:.1,a:.15,gw:1.6,aw:1.1}],pm:['Playmaker',{m:.2,d:-.1,aw:1.9}],dm:['Defensive mid',{d:.25,a:-.1,aw:.7}],am:['Advanced playmaker',{a:.2,d:-.2,gw:1.5,aw:1.5}]},
 CAM:{cam:['Attacking mid',{}],pm:['Playmaker',{m:.2,a:-.1,aw:1.7}],sh:['Shadow striker',{a:.25,m:-.2,gw:1.7,aw:.8}],hw:['Half-winger',{a:.1,gw:1.2}]},
 LW:{w:['Winger',{}],if:['Inside forward',{a:.15,m:-.1,gw:1.7,aw:.8}],pw:['Playmaker winger',{a:-.3,m:.3,gw:.7,aw:1.8}],wm:['Wide midfielder',{a:-.3,m:.3,d:.1,gw:.6,aw:1.1}],tw:['Traditional winger',{a:.05,gw:.8,aw:1.7}]},
 ST:{af:['Advanced forward',{}],po:['Poacher',{a:.05,m:-.1,gw:1.4,aw:.5}],tm:['Target man',{m:.1,gw:.95,aw:1.3}],f9:['False 9',{a:-.2,m:.3,gw:.8,aw:1.8}],dlf:['Deep-lying forward',{a:-.1,m:.2,gw:.85,aw:1.5}],pf:['Pressing forward',{a:-.05,d:.1,gw:1.1}]}
};
ROLES.RB=ROLES.LB;ROLES.RW=ROLES.LW;
function roleDef(pos,key){var t=ROLES[pos];if(!t)return null;if(key&&t[key])return t[key];return t[Object.keys(t)[0]];}
function roleKeys(pos){return Object.keys(ROLES[pos]||{});}
function roleName(pos,key){var r=roleDef(pos,key);return r?r[0]:'';}
function roleMod(pos,key){var r=roleDef(pos,key);return r?r[1]:{};}
function slotW(pos,key){
 var b=SW[pos],o=roleMod(pos,key),w={};
 ['a','m','d'].forEach(function(k){var v=(b[k]||0)+(o[k]||0);if(v>0.001)w[k]=v;});
 return w;
}
function teamRatings(effs,slots,roles){
 var a=0,aw=0,m=0,mw=0,d=0,dw=0;
 for(var i=0;i<11;i++){var w=slotW(slots[i],roles&&roles[i]),e=effs[i];if(e==null)continue;if(w.a){a+=w.a*e;aw+=w.a;}if(w.m){m+=w.m*e;mw+=w.m;}if(w.d){d+=w.d*e;dw+=w.d;}}
 return {att:aw?a/aw:30,mid:mw?m/mw:30,def:dw?d/dw:30};
}
function clubStrength(c){
 var xi=autoXI(c,c.fm||'4-3-3'),sl=FORM[c.fm||'4-3-3'];
 var effs=xi.map(function(id,i){return id?P(id).ovr-posPen(P(id),sl[i]):30;});
 var r=teamRatings(effs,sl);
 return (r.att+r.mid+r.def)/3;
}
function avgXI(c){var xi=autoXI(c,c.fm||'4-3-3');var s=0,n=0;xi.forEach(function(id){if(id){s+=P(id).ovr;n++;}});return n?s/n:0;}

/* ===== value / interest ===== */
function demandRep(p){
 var r=(0.5*p.ovr+0.5*Math.max(p.ovr,p.pot)-48)*1.75;
 if(p.age>=33)r-=10;else if(p.age>=31)r-=4;
 return clamp(r,0,92);
}
function clubRep(c){return c.rep+(c.cl?3:0)+(c.clLast?1.5:0);}
function wageDemand(p,c){var f=1+(p.amb-50)/400;var lf=c?wageFactor(c.lg)/Math.max(0.2,wageFactor(p.club&&G.clubs[p.club]?G.clubs[p.club].lg:c.lg)):1;return Math.max(1,calcWage(p,c?c.lg:'ENG1')*f*(c&&c.lg==='SAU1'?1.15:1)*(1+Math.max(0,(p.loy-50)/600)));}
function squadRankAt(p,c){
 var s=squad(c).filter(function(q){return q.id!==p.id&&(q.pos===p.pos||posPen(q,p.pos)<=4);}).sort(function(a,b){return b.ovr-a.ovr;});
 var better=s.filter(function(q){return q.ovr>=p.ovr-1;}).length;
 return better;
}
/* returns {ok:bool, score:int(0-100 interest), reasons:[], hard:bool} */
function interest(p,c,off){
 off=off||{};
 var reasons=[],ok=true,hard=false;
 var dr=demandRep(p);
 var set=G.set||{},strict=set.real==='real'?1.2:set.real==='arcade'?0.8:1.0;
 var l=LG[c.lg],cur=p.club?G.clubs[p.club]:null;
 var cr=clubRep(c);
 if(p.fl.indexOf('L')>=0&&cur&&cur.id!==c.id){return {ok:false,hard:true,score:0,reasons:['Loves his club and will never leave']};}
 if(p.fl.indexOf('R')>=0&&cur&&cur.id!==c.id){return {ok:false,hard:true,score:0,reasons:['Wants to retire at his club and join the coaching staff']};}
 var wd=wageDemand(p,c),wo=off.wage!=null?off.wage:wd;
 var wr=wo/wd,bonus=0;
 if(wr>=1)bonus+=Math.min(7,(wr-1)*14);else{bonus-=(1-wr)*30;if(wr<0.82){ok=false;reasons.push('Wage offer is too low');}}
 var gather=p.ovr>=68||p.pot>=80;
 if(gather&&l.t>1){ok=false;hard=true;reasons.push('Wants top-division football');}
 if(dr>=72&&!(c.cl||c.clLast)){bonus-=6;if(cr+bonus<dr+4*(strict-0.8)||wr<1.35){ok=false;hard=true;reasons.push('Wants Champions League football');}}
 else if(dr>=60&&!(c.cl||c.clLast||c.eu)){bonus-=2;}
 if(cr+bonus<dr*strict-0.5){ok=false;if(!hard)hard=cr<dr*strict-8;reasons.push(cr<dr*strict-8?'Club is not big enough for his ambitions':'Slightly below his ambitions');}
 if(cur&&p.amb>=75&&c.rep<cur.rep-6&&p.ovr>=65){ok=false;hard=true;reasons.push('Ambitious: will not step down in level');}
 if(cur&&p.loy>=92&&cur.id!==c.id&&Math.abs(c.rep-cur.rep)<18&&p.ovr>=60){ok=false;reasons.push('Deeply loyal to his current club');}
 var rk=squadRankAt(p,c);
 var prom=off.role||'rot';
 if(rk>=3&&p.ovr>=65&&prom!=='key'&&p.age>=22){ok=false;reasons.push('Does not see a place in your starting XI');}
 else if(rk>=2&&p.ovr>=72&&p.age>=24&&prom==='bench'){ok=false;reasons.push('Wants a guaranteed starting spot');}
 if(prom==='key'&&rk>=3&&p.ovr>=65)bonus-=2;
 var score=clamp(Math.round(50+(cr+bonus-dr)*2.2),0,100);
 if(!ok)score=Math.min(score,44);
 if(ok&&!reasons.length)reasons.push(score>=80?'Excited by the project':'Open to joining');
 return {ok:ok,hard:hard,score:score,reasons:reasons,wage:wd,dr:dr};
}
function askPrice(p,c){
 var set=G.set||{},mult=set.real==='real'?1.38:set.real==='arcade'?1.0:1.18;
 var f=mult*(1+Math.max(0,p.loy-60)/260);
 var cur=p.club?G.clubs[p.club]:null;
 if(cur){var sq=squad(cur).sort(function(a,b){return b.ovr-a.ovr;});var rank=sq.indexOf(p);if(rank>=0&&rank<3&&(set.real==='real'))f*=1.25;if(rank>=0&&rank<2&&set.real==='balanced')f*=1.1;}
 if(p.con<=1&&set.real!=='arcade')f*=0.85;
 return Math.max(0.01,p.val*f);
}
function potView(p){
 var inY=U().yth.indexOf(p.id)>=0;
 var own=p.club===G.user&&!inY;
 if(own||p.age>=27||G.set&&G.set.openPot)return {lo:Math.round(p.pot),hi:Math.round(p.pot),exact:true};
 var ab=inY?U().st.ych:(U().st.scouts.length?Math.max.apply(null,U().st.scouts.map(function(s){return s.ab;})):2);
 ab=clamp(ab,1,5);
 var know=G.know[p.id]||0,f=Math.pow(0.55,know);
 var half=[12,9,6.5,4.5,3][ab-1]*f*(p.age>=24?0.6:1),cen=[9,7,5,3.2,1.8][ab-1]*f;
 var nz=(((hash(p.id)%2001)/1000)-1)*cen;
 var c=p.pot+nz;
 var lo=Math.max(Math.round(p.ovr),Math.round(c-half)),hi=Math.min(99,Math.round(c+half));
 if(hi<lo)hi=lo;
 return {lo:lo,hi:hi,exact:lo===hi};
}
function roleOf(p,c){
 var sq=squad(c).filter(function(q){return q.id!==p.id;});
 var better=sq.filter(function(q){return (q.pos===p.pos||posPen(q,p.pos)<=4)&&q.ovr>p.ovr+1;}).length;
 var xi=autoXI(c,c.fm||'4-3-3');var inXI=xi.indexOf(p.id)>=0;
 if(p.age<=21&&!inXI&&better>=1)return 'Prospect';
 if(better===0&&p.ovr>=avgXI(c)-1)return 'Key Player';
 if(inXI)return 'First Team';
 if(better<=2)return 'Rotation';
 return 'Backup';
}
function addNews(cat,txt,pid){
 G.news.unshift({w:G.week,y:G.year,c:cat,t:txt,p:pid||null,id:++G.nid});
 if(G.news.length>160)G.news.length=160;
}
function addMsg(type,title,body,data){
 var m={id:++G.mid,w:G.week,y:G.year,type:type,title:title,body:body,data:data||{},done:false,read:false};
 G.inbox.unshift(m);if(G.inbox.length>80)G.inbox.length=80;return m;
}
