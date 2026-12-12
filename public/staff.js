/* ================= STAFF: coaches, physios, assistant manager, scouts; country scouting =================
   Your club's backroom team is a list of named people with 1-5 stars (c.st.team). The old single ratings
   (c.st.coach / physio / asst) stay as the average of the team, so the match engine, computer clubs and
   online snapshots keep working unchanged. Loaded after ui3.js. Everything here is local to your own club,
   so it never touches the shared random stream used in online rooms. */

var STAFF_SLOTS={
 coach:[
  {r:'att',nm:'Attacking coach',pos:['ST','LW','RW','CAM'],d:'Develops strikers, wingers and attacking midfielders'},
  {r:'mid',nm:'Midfield coach',pos:['CM','CDM','CAM'],d:'Develops central midfielders'},
  {r:'def',nm:'Defending coach',pos:['CB','LB','RB','CDM'],d:'Develops centre-backs and full-backs'},
  {r:'gk',nm:'Goalkeeping coach',pos:['GK'],d:'Develops goalkeepers'}
 ],
 physio:[
  {r:'head',nm:'Head physio',d:'Fewer injuries in matches'},
  {r:'rehab',nm:'Rehab physio',d:'Faster recovery from injuries'},
  {r:'fit',nm:'Fitness physio',d:'Fitness recovers faster between games'}
 ]
};
var MAX_SCOUTS=3;

/* talent pool of each country (1-5): how good the youngsters a scout uncovers there tend to be */
var CTY_TALENT={Brazil:5,Argentina:5,France:5,Spain:4,Portugal:4,England:4,Germany:4,Netherlands:4,Belgium:4,
 Italy:3,Croatia:3,Uruguay:3,Colombia:3,Nigeria:3,'Ivory Coast':3,Senegal:3,Ghana:3,Morocco:3,Serbia:3,Cameroon:3,
 Japan:2,'South Korea':2,USA:2,Mexico:2,Denmark:2,Norway:2,Sweden:2,Austria:2,Switzerland:2,Turkey:2,Ecuador:2,
 Poland:2,Ukraine:2,Czechia:2,Scotland:2,Mali:2,Algeria:2,Egypt:2,Ireland:2,Wales:2,Paraguay:2,Chile:2,Venezuela:2,
 Slovenia:2,Bosnia:2,Greece:2,Jamaica:2,Suriname:2,Slovakia:2,'Cape Verde':2,Angola:2,Peru:2};
function scoutCountries(){
 var s={};Object.keys(NATS).forEach(function(k){NATS[k].forEach(function(n){s[n]=1;});});
 return Object.keys(s).sort();
}
function ctyPool(cty){
 var best=null;Object.keys(NATS).forEach(function(k){var a=NATS[k];if(a[0]===cty&&!best)best=k;});
 if(best)return best;
 Object.keys(NATS).forEach(function(k){if(!best&&NATS[k].indexOf(cty)>=0)best=k;});
 return best||'en';
}
function ctyTalent(cty){return CTY_TALENT[cty]||1;}

/* ---------- building and syncing the staff list ---------- */
function staffName(seed){return quiet(function(){return genName(pick(['en','es','de','it','fr','pt','nl','br','ar']));});}
function ensureStaff(c){
 if(!c||!c.st)return;
 if(c.st.team){syncStaff(c);return;}
 var base=function(v){return clamp(Math.round(v||2),1,5);};
 var mk=function(slot,i,b,key){var off=[0,0,-1,1][hash(c.id+'|'+key+i)%4];return {id:key+i,r:slot.r,nm:staffName(),ab:clamp(b+(b>=5&&off>0?0:off),1,5)};};
 c.st.team={
  coach:STAFF_SLOTS.coach.map(function(s,i){return mk(s,i,base(c.st.coach),'c');}),
  physio:STAFF_SLOTS.physio.map(function(s,i){return mk(s,i,base(c.st.physio),'p');}),
  asst:{id:'a0',nm:staffName(),ab:base(c.st.asst)}
 };
 syncStaff(c);
}
function avgAb(a){return Math.round(a.reduce(function(s,x){return s+x.ab;},0)/a.length*10)/10;}
function syncStaff(c){
 var t=c.st.team;if(!t)return;
 c.st.coach=avgAb(t.coach);c.st.physio=avgAb(t.physio);c.st.asst=t.asst.ab;
}
/* the coach who looks after a position: specialist counts for 60%, the rest of the coaching team 40% */
function coachFor(c,pos){
 var t=c&&c.st&&c.st.team;if(!t)return c&&c.st?c.st.coach:2;
 var sp=t.coach.filter(function(x,i){return STAFF_SLOTS.coach[i].pos.indexOf(pos)>=0;});
 if(!sp.length)return c.st.coach;
 return 0.6*Math.max.apply(null,sp.map(function(x){return x.ab;}))+0.4*c.st.coach;
}
function staffUpCost(grp,l){var b=typeof upCost==='function'?upCost(l):(l*0.9+0.6);return Math.round(b*({coach:1,physio:0.8,asst:1.5,scout:0.7}[grp]||1)*10)/10;}
function upgradeStaff(grp,i){
 var c=U();ensureStaff(c);
 var who=grp==='scout'?c.st.scouts[i]:grp==='asst'?c.st.team.asst:c.st.team[grp][i];
 if(!who)return {ok:false,msg:'Nobody in that role.'};
 if(who.ab>=5)return {ok:false,msg:who.nm+' is already 5 stars.'};
 var cost=staffUpCost(grp,who.ab);
 if(c.tb<cost)return {ok:false,msg:'Not enough transfer budget ('+fmtM(cost)+' needed).'};
 c.tb-=cost;who.ab++;syncStaff(c);
 return {ok:true,msg:who.nm+' upgraded to '+who.ab+' stars.'};
}

/* ---------- effects ---------- */
/* coaches: player growth depends on the specialist coach for his position */
(function(){
 var ag=annualGrowth;
 annualGrowth=function(p,cl){
  var g=ag(p,cl);
  if(g>0&&cl&&cl.id===G.user&&cl.st&&cl.st.team){g*=(0.92+coachFor(cl,p.pos)*0.04)/(0.92+cl.st.coach*0.04);}
  return g;
 };
})();
/* assistant manager: the squad learns new formations and instructions faster */
(function(){
 var lt=learnTactics;
 learnTactics=function(c,fm,tac,mult){
  if(c&&c.id===G.user&&c.st&&c.st.asst)mult=(mult||1)*(0.85+c.st.asst*0.06);
  return lt(c,fm,tac,mult);
 };
})();
/* fitness physio: a little extra fitness back each week */
function physioWeek(c){
 var t=c.st.team;if(!t)return;
 var f=t.physio[2]?t.physio[2].ab:c.st.physio;
 squad(c).forEach(function(p){if(p.fit<100)p.fit=Math.min(100,p.fit+(f-1)*0.5);});
}

/* ---------- scouts: assigned to a country, for a position or any position ---------- */
newScout=function(ab){return {id:'s'+localIds(function(){return ++G.pid;}),nm:quiet(function(){return genName(pick(['en','es','de','it','fr','pt','nl','br','ar']));}),ab:ab,cty:null,foc:'youth',pos:'any',wk:0,found:0};};
hireScout=function(i){
 var c=U(),s=G.scoutPool[i];if(!s)return {ok:false,msg:'Gone.'};
 if(c.st.scouts.length>=MAX_SCOUTS)return {ok:false,msg:'You can employ '+MAX_SCOUTS+' scouts. Dismiss one first.'};
 if(c.tb<s.cost)return {ok:false,msg:'Not enough budget.'};
 c.tb-=s.cost;c.st.scouts.push(s);G.scoutPool.splice(i,1);
 s.cty=null;s.wk=0;return {ok:true};
};
/* old saves: region-based scouts keep working until reassigned, but must pick a country to keep finding players */
function migrateScouts(c){
 var told=false;
 c.st.scouts.forEach(function(s){if(s.cty===undefined){s.cty=null;s.wk=0;told=true;}});
 if(told&&!G.scoutCtyMsg){G.scoutCtyMsg=1;addMsg('scout','Scouts now work by country','Your scouts no longer cover whole regions. Open Scouting and send each one to a country, for a position or any position. A scout without a country finds nobody.');}
}
scoutTick=function(){
 var c=U();if(!c||!c.st)return;
 ensureStaff(c);migrateScouts(c);physioWeek(c);
 if(!c.st.scouts.length)return;
 if(!G.reports)G.reports=[];
 quiet(function(){c.st.scouts.forEach(function(s){
  if(!s.cty)return;
  s.wk=(s.wk||0)+1;
  /* scouts get to know a country: up to +10% find rate after ten weeks there */
  if(R()>0.28+s.ab*0.09+Math.min(0.1,s.wk*0.01))return;
  var cty=s.cty,tal=ctyTalent(cty);
  var maxAge=s.foc==='youth'?19:s.foc==='young'?22:34,minAge=s.foc==='any'?16:15;
  var seen={};G.reports.forEach(function(r){seen[r.pid]=1;});
  var p=null;
  if(R()<0.62){
   var cand=[];
   Object.keys(G.players).forEach(function(id){var q=G.players[id];
    if(!q||q.nat!==cty||q.club===G.user||seen[id]||q.age>maxAge||q.age<minAge||q.pot<55)return;
    if(s.pos!=='any'&&q.pos!==s.pos)return;cand.push(q);});
   if(cand.length){
    var smp=[];for(var i=0;i<14;i++)smp.push(pick(cand));
    p=smp.sort(function(a,b){return (b.pot+R()*8)-(a.pot+R()*8);})[0];
    if(s.ab<=2&&R()<0.5)p=pick(smp);
   }
  }
  if(!p){
   var pool=ctyPool(cty);
   var o=genProspect(50+(tal-2)*1.5+s.ab*1.6,45+s.ab*4,pool,null,15,18,s.ab*0.9+(tal-2)*0.8);
   if(s.pos!=='any')o.pos=s.pos;
   o.nat=cty;o.club=null;
   p=localIds(function(){return mkP(o);});p.un=1;p.unW=G.week;p.wage=Math.max(0.5,calcWage(p,'ENG2')*0.2);p.val=calcVal(p)*0.7;G.fa.push(p.id);
  }
  if(seen[p.id])return;
  G.know[p.id]=(G.know[p.id]||0)+1;s.found++;
  G.reports.unshift({id:++G.mid,pid:p.id,w:G.week,y:G.year,sc:s.id,scn:s.nm,ab:s.ab,reg:cty+(s.pos!=='any'?', '+s.pos:''),seen:1});
  if(G.reports.length>60)G.reports.length=60;
  addMsg('scout','Scout report: '+p.nm,s.nm+' ('+cty+(s.pos!=='any'?', looking for a '+s.pos:'')+') recommends '+p.nm+', '+p.age+', '+p.pos+'. Estimated '+ovrStr(p)+' now, potential '+potStr(p)+'.'+(typeof gemHidden==='function'&&gemHidden(p)&&p.club?' "Nobody else seems to have noticed him yet, so '+C(p.club).nm+' will not be asking much."':''),{pid:p.id});
 });});
};

/* new careers: starting scouts wait for a country, and the welcome message says so */
(function(){
 var ng=newGame;
 newGame=function(){
  var r=ng.apply(this,arguments);
  var c=U();if(c){c.st.scouts.length=Math.min(c.st.scouts.length,MAX_SCOUTS);c.st.scouts.forEach(function(s){s.cty=null;s.wk=0;});ensureStaff(c);G.scoutCtyMsg=1;
   addMsg('scout','Send your scouts out','Your scouts are waiting for orders. Open Scouting, pick a country for each one and choose a position or any position. Countries with a bigger talent pool turn up better youngsters.');}
  return r;
 };
 var tj=takeJob;
 takeJob=function(id){var r=tj.apply(this,arguments);var c=U();if(c){c.st.scouts.forEach(function(s){if(s.cty===undefined)s.cty=null;});ensureStaff(c);}return r;};
})();

/* ---------- screens ---------- */
/* one tile per person: wraps onto as many rows as the screen needs, so nothing scrolls sideways */
var STAFF_IC={att:'⚽',mid:'🎯',def:'🛡️',gk:'🧤',head:'🩺',rehab:'🩹',fit:'💪'};
function staffTile(grp,i,who,role,desc,ic,col){
 var cost=who.ab<5?staffUpCost(grp,who.ab):0;
 return '<div class="stf" style="--sc:'+col+'"><div class="row" style="gap:8px"><span class="ic">'+ic+'</span><span class="role">'+esc(role)+'</span></div>'+
  '<div class="nm">'+esc(who.nm)+'</div><div class="d">'+(desc||'')+'</div><div class="ft">'+stars(who.ab)+
  (who.ab<5?'<button class="btn sm" data-a="supg" data-g="'+grp+'" data-i="'+i+'">Upgrade · '+fmtM(cost)+'</button>':'<span class="tag" style="margin-left:auto">Max</span>')+'</div></div>';
}
SCR.staff=function(){
 var c=U();ensureStaff(c);var t=c.st.team,sc=c.st.scouts;
 var h='<h2>Staff</h2><div class="mut sm" style="margin-bottom:12px">Your backroom team. Stars show quality. Spend transfer budget to send someone on courses and raise their stars (up to 5).</div>';
 h+='<div class="stsum"><div><span>Coaching</span><b>'+stars(c.st.coach)+'</b><span>avg '+c.st.coach.toFixed(1)+'★</span></div><div><span>Medical</span><b>'+stars(c.st.physio)+'</b><span>avg '+c.st.physio.toFixed(1)+'★</span></div><div><span>Assistant</span><b>'+stars(t.asst.ab)+'</b><span>'+t.asst.ab+'★</span></div><div><span>Transfer budget</span><b class="a">'+fmtM(c.tb)+'</b><span>pays for upgrades</span></div></div>';
 h+='<div class="card" style="--ca:#34d399"><h3>Coaches</h3><div class="stgrid">'+t.coach.map(function(x,i){var sl=STAFF_SLOTS.coach[i];return staffTile('coach',i,x,sl.nm,esc(sl.d),STAFF_IC[sl.r],'#34d399');}).join('')+'</div><div class="mut sm" style="margin-top:8px">Each player grows faster with a better coach for his position.</div></div>';
 h+='<div class="card" style="--ca:#f472b6"><h3>Medical team</h3><div class="stgrid">'+t.physio.map(function(x,i){var sl=STAFF_SLOTS.physio[i];return staffTile('physio',i,x,sl.nm,esc(sl.d),STAFF_IC[sl.r],'#f472b6');}).join('')+'</div><div class="mut sm" style="margin-top:8px">The team average cuts match injuries and speeds up recovery.</div></div>';
 var sp=Math.round((0.85+t.asst.ab*0.06-1)*100);
 h+='<div class="grid g2"><div class="card" style="--ca:#a78bfa"><h3>Assistant manager</h3>'+staffTile('asst',0,t.asst,'Assistant manager','Squad learns formations and instructions '+Math.abs(sp)+'% '+(sp>=0?'faster':'slower')+' than normal','📋','#a78bfa')+'</div>';
 h+='<div class="card" style="--ca:#60a5fa"><h3>Scouts ('+sc.length+'/'+MAX_SCOUTS+')</h3><div class="stgrid">'+(sc.map(function(s,i){return staffTile('scout',i,s,'Scout',s.cty?('In '+esc(s.cty)+' · '+(s.pos==='any'?'any position':s.pos)):'<b class="w">⚠ No country yet</b>','🔭','#60a5fa');}).join('')||'<div class="mut">No scouts. Hire one in Scouting.</div>')+'</div><div class="row" style="margin-top:10px"><button class="btn p sm" data-a="go" data-s="scouting">Send scouts out →</button></div></div></div>';
 return h;
};
SCR.scouting=function(){
 var c=U();ensureStaff(c);var sc=c.st.scouts,ctys=scoutCountries();
 var h='<h2>Scouting network</h2><div class="mut sm" style="margin-bottom:10px">Send each scout to a country. They only find players once they have one. Pick a position to look for, or any position. Better scouts give tighter estimates and find better talent, and they get better at a country the longer they stay there.</div><div class="grid g2">';
 h+='<div><h3>Your scouts ('+sc.length+'/'+MAX_SCOUTS+')</h3>'+(sc.map(function(s,i){
  return '<div class="card'+(s.cty?'':' w')+'"><div class="row"><b>'+esc(s.nm)+'</b>'+stars(s.ab)+'<span class="spacer"></span><span class="mut sm">'+s.found+' reports</span>'+(s.ab<5?'<button class="btn sm" data-a="supg" data-g="scout" data-i="'+i+'">Upgrade · '+fmtM(staffUpCost('scout',s.ab))+'</button>':'')+'<button class="btn d sm" data-a="fire" data-id="'+s.id+'">Dismiss</button></div>'+
  '<div class="row wrap" style="margin-top:8px"><label class="f">Country<select data-c="sc" data-id="'+s.id+'" data-k="cty"><option value=""'+(s.cty?'':' selected')+'>Choose a country…</option>'+ctys.map(function(n){return '<option value="'+esc(n)+'" '+(n===s.cty?'selected':'')+'>'+esc(n)+' '+'★'.repeat(ctyTalent(n))+'</option>';}).join('')+'</select></label>'+
  '<label class="f">Position<select data-c="sc" data-id="'+s.id+'" data-k="pos">'+['any'].concat(POS).map(function(x){return '<option value="'+x+'" '+(x===s.pos?'selected':'')+'>'+(x==='any'?'Any position':x)+'</option>';}).join('')+'</select></label>'+
  '<label class="f">Age<select data-c="sc" data-id="'+s.id+'" data-k="foc">'+[['youth','Youth (15-19)'],['young','Young (up to 22)'],['any','Any age']].map(function(o){return '<option value="'+o[0]+'" '+(o[0]===s.foc?'selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label></div>'+
  '<div class="mut sm" style="margin-top:6px">'+(s.cty?'In '+esc(s.cty)+' for '+(s.wk||0)+' week'+(s.wk===1?'':'s')+' · talent pool '+'★'.repeat(ctyTalent(s.cty))+' · ':'<b class="w">Choose a country to start scouting.</b> ')+'Rating accuracy ±'+[5,4,3,2,1][s.ab-1]+' · Potential bracket ~'+[24,18,13,9,6][s.ab-1]+'</div></div>';
 }).join('')||'<div class="mut">No scouts. Hire one.</div>');
 h+='<h3 style="margin-top:14px">Available scouts</h3>'+(sc.length>=MAX_SCOUTS?'<div class="mut sm">Your scouting team is full ('+MAX_SCOUTS+'). Dismiss someone to hire.</div>':'')+(G.scoutPool||[]).map(function(s,i){return '<div class="card row"><div><b>'+esc(s.nm)+'</b><div>'+stars(s.ab)+'</div></div><span class="spacer"></span><button class="btn p sm" data-a="hire" data-i="'+i+'"'+(sc.length>=MAX_SCOUTS?' disabled':'')+'>Hire · '+fmtM(s.cost)+'</button></div>';}).join('')+'</div>';
 h+='<div><h3>Recent reports</h3>'+((G.reports||[]).slice(0,18).map(function(r){var p=G.players[r.pid];if(!p)return '';var ov=ovrView(p);return '<div class="card" style="padding:10px"><div class="row">'+pb(p.pos)+'<b>'+esc(p.nm)+'</b><span class="mut sm">'+p.age+' · '+esc(p.nat)+' · '+(p.club?esc(C(p.club).nm):'<span class="a">Unattached</span>')+'</span></div><div class="row wrap" style="margin-top:6px"><span>Now '+ob(ov.v,(ov.fuzzy?'~':'')+ov.v)+'</span><span>Potential <b class="a">'+potStr(p)+'</b></span><span class="mut sm">via '+esc(r.scn)+' ('+esc(r.reg)+')</span></div><div class="row wrap" style="margin-top:6px"><button class="btn sm" data-a="pl" data-id="'+p.id+'">Open</button><button class="btn sm" data-a="short" data-id="'+p.id+'">Shortlist</button><button class="btn sm" data-a="scoutmore" data-id="'+p.id+'">Scout further · £50k</button></div></div>';}).join('')||'<div class="mut">No reports yet. Send your scouts to a country and keep playing weeks.</div>')+'</div></div>';
 return h;
};
ACT.supg=function(d){var r=upgradeStaff(d.g,+d.i);toast(r.msg);render();};
/* changing a scout's country restarts his time there; ui.js stores the value first */
document.addEventListener('change',function(e){
 var t=e.target;if(t.dataset.c!=='sc'||t.dataset.k!=='cty')return;
 var s=U().st.scouts.filter(function(x){return x.id===t.dataset.id;})[0];
 if(s){s.cty=t.value||null;s.wk=0;render();}
});
/* Staff in the menu, next to Scouting */
(function(){var i=-1;NAV.forEach(function(n,k){if(n[0]==='scouting')i=k;});NAV.splice(i>=0?i:NAV.length,0,['staff','🧑‍🏫','Staff']);})();
(function(){var r=render;render=function(){if(G&&G.user&&G.clubs&&U())ensureStaff(U());return r.apply(this,arguments);};})();
