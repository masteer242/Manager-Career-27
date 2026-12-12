'use strict';
/* ================= YOUTH ACADEMY: investment, recruitment focus, intake preview, mentors =================
   Your own academy players exist only in your world (created inside localIds), so none of this touches
   the shared random stream in online rooms. */

var ACAD_INV=[ /* key, name, weekly cost (£m, before club size), extra players, quality, growth */
 ['low','Minimal',0,-1,-3,0.96],
 ['std','Standard',0.02,0,0,1],
 ['high','High',0.06,1,2,1.05],
 ['elite','Elite',0.15,2,4,1.1]
];
var ACAD_FOC=[['bal','Balanced'],['gk','Goalkeepers'],['def','Defenders'],['mid','Midfielders'],['att','Attackers']];
var ACAD_FPOS={gk:['GK'],def:['CB','CB','LB','RB'],mid:['CDM','CM','CM','CAM'],att:['LW','RW','ST','ST']};
var ACAD_REG=[['home','Local'],['eu','Europe'],['sa','South America'],['af','Africa'],['ww','Worldwide']];
var ACAD_RPOOL={eu:['es','de','it','fr','nl','pt'],sa:['br','ar','co'],af:['af','fr'],ww:['es','de','it','fr','nl','pt','br','ar','co','af','en','jp','kr','us']};

function ensureAcad(c){
 c=c||U();var a=c.acad=c.acad||{};
 if(!a.inv)a.inv='std';if(!a.foc)a.foc='bal';if(!a.reg)a.reg='home';if(!a.ment)a.ment={};
 return a;
}
function acadInv(c){var k=ensureAcad(c).inv;return ACAD_INV.filter(function(x){return x[0]===k;})[0]||ACAD_INV[1];}
function acadCost(c){var a=ensureAcad(c),inv=acadInv(c);return Math.round(((inv[2]+(a.reg!=='home'?0.03:0))*(0.5+c.rep/100))*1000)/1000;}
function ychOf(c){return c.st&&c.st.ych!=null?c.st.ych:(c.st&&c.st.coach)||1;}

/* ---- intake ---- */
function acadGenerate(c){
 var a=ensureAcad(c),l=LG[c.lg],inv=acadInv(c),yc=ychOf(c),out=[];
 var tm=typeof acadTierMods==='function'?acadTierMods(c):{t:0,q:0,base:0,qb:0,gold:0,star:0};   /* famous academies (youth.js) */
 localIds(function(){
  var gold=R()<0.08+tm.gold;
  var q=Math.max(2,3+Math.floor(c.fac.yo/1.5)+(yc>=4?1:0)+inv[3]+(gold?1:0)+tm.q);
  var base=38+c.rep*0.35+c.fac.yo*1.4+yc*1.2+inv[4]+tm.base;
  var qb=c.fac.yo*0.6+yc*0.6+inv[4]*0.5+(a.reg!=='home'?1.5:0)+(gold?3:0)+tm.qb;
  var sk=R()<tm.star+(gold?0.2:0)?Math.floor(R()*q):-1;   /* a real wonderkid in this year's group */
  for(var i=0;i<q;i++){
   var pool=a.reg==='home'?l.pool:pick(ACAD_RPOOL[a.reg]||[l.pool]);
   var o=genProspect(base,c.rep,pool,l.id,15,17,qb);
   if(a.foc!=='bal'&&R()<0.7)o.pos=pick(ACAD_FPOS[a.foc]);
   if(a.reg==='home')o.nat=l.c&&R()<0.8?l.c:o.nat;
   o.ovr=clamp(o.ovr-8,22,58);o.pot=clamp(Math.max(o.pot,o.ovr+6),o.ovr+4,92);
   if(i===sk)o.pot=Math.max(o.pot,wkPot());
   acadFloor(c,o);
   out.push(o);
  }
  a.next={y:G.year,gold:gold,list:out};
 });
 return a.next;
}
function acadGrade(nx){
 if(!nx||!nx.list.length)return ['Weak',1];
 var top=nx.list.map(function(o){return o.pot;}).sort(function(x,y){return y-x;});
 var s=top[0]*0.6+(top[1]||top[0])*0.4;
 if(nx.gold||s>=88)return ['Golden generation',5];if(s>=80)return ['Excellent',4];if(s>=72)return ['Promising',3];if(s>=64)return ['Average',2];return ['Weak',1];
}
/* the head of youth's view of a prospect's potential: honest band, fuzzier with a weaker youth coach */
function acadPotBand(c,pot){var w=Math.max(2,9-ychOf(c)*1.4);return Math.max(30,Math.round(pot-w/2))+'-'+Math.min(99,Math.round(pot+w/2));}
/* called from endSeason for your own club */
function academyIntake(c){
 var a=ensureAcad(c),nx=a.next&&a.next.y===G.year?a.next:null; /* runs before the year rolls over */
 if(!nx)nx=acadGenerate(c);
 var got=[];
 localIds(function(){
  nx.list.forEach(function(o){o.club=c.id;var p=mkP(o);c.yth.push(p.id);p.wage=0.3;p.con=3;p.y0=p.ovr;
   if(a.reg==='home')p.chem=Math.max(p.chem,70);got.push(p);});
 });
 a.next=null;a.last={y:G.year+1,ids:got.map(function(p){return p.id;}),grade:acadGrade(nx)[0]};
 got.sort(function(x,y){return y.pot-x.pot;});
 if(got.length)addMsg('info','Youth intake: '+got.length+' new academy players','Head of youth: "'+acadGrade(nx)[0]+' intake this year. Pick of the bunch: '+got.slice(0,3).map(function(p){return p.nm+' ('+p.age+', '+p.pos+', potential '+acadPotBand(c,p.pot)+')';}).join(', ')+'."');
 /* everyone in the academy starts the season's growth count afresh */
 c.yth.forEach(function(id){var p=P(id);if(p)p.y0=p.ovr;});
 return got;
}
/* weekly: pay for the academy, mid-season intake preview, mentors */
function academyWeekly(){
 var c=U();if(!c)return;var a=ensureAcad(c),cost=acadCost(c);
 if(cost>0){if(c.tb>=cost)c.tb-=cost;else if(a.inv!=='low'){a.inv='low';addMsg('info','Academy funding cut','There was not enough transfer budget to pay for the academy, so funding has dropped to Minimal.');}}
 if(G.week===32&&!(a.next&&a.next.y===G.year)){
  var nx=acadGenerate(c),gr=acadGrade(nx),best=nx.list.slice().sort(function(x,y){return y.pot-x.pot;})[0];
  addMsg('info','Youth intake preview','Head of youth: "Next summer\'s intake looks '+gr[0].toLowerCase()+'. We expect '+nx.list.length+' youngsters'+(best?', and the best of them is a '+best.pos+' who could reach '+acadPotBand(c,best.pot):'')+'." See the Academy screen for details.');
 }
 /* mentors: drop pairs that no longer work, small morale lift for mentees */
 Object.keys(a.ment).forEach(function(mid){var me=P(mid),mo=P(a.ment[mid]);
  if(!me||!mo||mo.club!==c.id||(me.club!==c.id&&c.yth.indexOf(mid)<0)||mo.age<26){delete a.ment[mid];return;}
  me.mor=clamp((me.mor||65)+0.3,5,100);});
}
function posGroup(pos){return pos==='GK'?'gk':['CB','LB','RB'].indexOf(pos)>=0?'def':['CDM','CM','CAM'].indexOf(pos)>=0?'mid':'att';}
function mentorBoost(mentee,mentor){
 var b=1.1+(mentor.ovr>=80?0.05:0)+(posGroup(mentor.pos)===posGroup(mentee.pos)?0.05:0)+(mentor.fl&&mentor.fl.indexOf('L')>=0?0.05:0);
 return Math.round(b*100)/100;
}
/* growth multiplier used in annualGrowth for your own players */
function academyGrowthMul(p,cl){
 if(!cl||cl.id!==G.user||!cl.acad)return 1;
 var m=1,a=cl.acad;
 if(cl.yth.indexOf(p.id)>=0)m*=(0.96+cl.fac.yo*0.025+ychOf(cl)*0.015)*acadInv(cl)[5];
 var mo=a.ment&&a.ment[p.id]&&P(a.ment[p.id]);if(mo&&mo.club===cl.id)m*=mentorBoost(p,mo);
 return m;
}

/* ---- screen ---- */
SCR.academy=function(){
 var c=U(),a=ensureAcad(c),y=c.yth.map(P).filter(Boolean).sort(function(x,z){return z.pot-x.pot;}),inv=acadInv(c),yc=ychOf(c);
 var h='<h2>🎓 Youth academy</h2><div class="grid g4">'+
  '<div class="card"><h3>Facilities</h3>'+stars(c.fac.yo)+'<div style="margin-top:6px">'+(c.fac.yo<5?'<button class="btn sm" data-a="upg" data-g="fac" data-k="yo">Upgrade '+fmtM(upCost(c.fac.yo)*3)+'</button>':'<span class="mut sm">Max</span>')+'</div><div class="mut sm" style="margin-top:4px">More and better youngsters, faster growth.</div>'+(acadTier(c)?'<div class="sm" style="margin-top:6px"><span class="g">★ '+ACAD_TIER_NAME[acadTier(c)]+'</span><div class="mut sm">Known for producing players: bigger intakes, better kids, more wonderkids.</div></div>':'')+'</div>'+
  '<div class="card"><h3>Youth coaching</h3>'+stars(clamp(yc,1,5))+'<div class="mut sm" style="margin-top:4px">Better intakes and sharper potential reports.</div></div>'+
  '<div class="card"><h3>Investment</h3>'+ACAD_INV.map(function(x){return '<button class="btn sm'+(a.inv===x[0]?' p':'')+'" data-a="acinv" data-v="'+x[0]+'" style="margin:2px">'+x[1]+'</button>';}).join('')+'<div class="mut sm" style="margin-top:4px">'+(acadCost(c)>0?fmtM(acadCost(c))+' a week from the transfer budget':'Free')+' · '+(inv[3]>0?'+'+inv[3]+' players, ':inv[3]<0?inv[3]+' player, ':'')+(inv[5]!==1?(inv[5]>1?'+':'')+Math.round((inv[5]-1)*100)+'% growth':'normal growth')+'</div></div>'+
  '<div class="card"><h3>Recruitment</h3><div class="sm mut">Positions</div>'+ACAD_FOC.map(function(x){return '<button class="btn sm'+(a.foc===x[0]?' p':'')+'" data-a="acfoc" data-v="'+x[0]+'" style="margin:2px">'+x[1]+'</button>';}).join('')+'<div class="sm mut" style="margin-top:4px">Scouting region</div>'+ACAD_REG.map(function(x){return '<button class="btn sm'+(a.reg===x[0]?' p':'')+'" data-a="acreg" data-v="'+x[0]+'" style="margin:2px">'+x[1]+'</button>';}).join('')+'<div class="mut sm" style="margin-top:4px">'+(a.reg==='home'?'Local kids settle in quickly (high chemistry).':'Abroad: costs more, slightly higher ceilings.')+'</div></div>'+
 '</div>';
 /* intake */
 var nx=a.next&&a.next.y===G.year?a.next:null;
 h+='<div class="grid g2"><div class="card"><h3>Next intake</h3><div class="mut sm" style="margin-bottom:6px">Entry bar for a club of your quality: potential <b>'+acadMinPot(c)+'+</b>. Local kids who impress at trials also join during the season (up to '+ACAD_MAX+' in the academy).</div>';
 if(nx){var gr=acadGrade(nx);
  h+='<div class="row"><b>'+gr[0]+'</b>'+stars(gr[1])+'<span class="spacer"></span><span class="mut sm">'+nx.list.length+' players arrive at the end of the season</span></div><table style="margin-top:6px"><tr><th>Pos</th><th>Age</th><th>Head of youth\'s potential view</th></tr>'+nx.list.slice().sort(function(x,z){return z.pot-x.pot;}).map(function(o){return '<tr><td>'+pb(o.pos)+'</td><td>'+o.age+'</td><td>'+acadPotBand(c,o.pot)+'</td></tr>';}).join('')+'</table><div class="mut sm" style="margin-top:4px">This group is already scouted. Changes to investment and recruitment count from next year\'s intake.</div>';
 }else h+='<div class="sm">The head of youth reports on next summer\'s intake in week 32 ('+dateOf(32)+'). Investment, recruitment focus, facilities and youth coaching decide how many arrive and how good they are.</div>';
 if(a.last)h+='<div class="sm mut" style="margin-top:8px">Last intake ('+seasonLabel(a.last.y-1)+'): '+esc(a.last.grade)+', '+a.last.ids.length+' players.</div>';
 h+='</div>';
 /* mentors */
 var pairs=Object.keys(a.ment),mentees=y.concat(squad(c).filter(function(p){return p.age<=21;})).filter(function(p){return !a.ment[p.id];}),
  busy={};pairs.forEach(function(k){busy[a.ment[k]]=1;});
 var mentors=squad(c).filter(function(p){return p.age>=27&&!busy[p.id];}).sort(function(x,z){return z.ovr-x.ovr;});
 h+='<div class="card"><h3>Mentoring ('+pairs.length+'/3)</h3><div class="mut sm" style="margin-bottom:6px">Pair a youngster with an experienced pro (27+). Mentees grow 10-25% faster: more with a top player, one in the same area of the pitch, or a club legend.</div>'+
  (pairs.length?pairs.map(function(k){var me=P(k),mo=P(a.ment[k]);if(!me||!mo)return '';return '<div class="row sm" style="margin:4px 0">'+pb(me.pos)+' <b>'+esc(me.nm)+'</b> <span class="mut">learning from</span> '+pb(mo.pos)+' <b>'+esc(mo.nm)+'</b><span class="spacer"></span><span class="g">+'+Math.round((mentorBoost(me,mo)-1)*100)+'%</span> <button class="btn d sm" data-a="acunm" data-id="'+k+'">End</button></div>';}).join(''):'<div class="sm mut">No mentors yet.</div>')+
  (pairs.length<3&&mentees.length&&mentors.length?'<div class="row wrap" style="margin-top:8px"><label class="f">Youngster<select id="ac-me">'+mentees.map(function(p){return '<option value="'+p.id+'">'+esc(p.nm)+' ('+p.pos+', '+p.age+')</option>';}).join('')+'</select></label><label class="f">Mentor<select id="ac-mo">'+mentors.map(function(p){return '<option value="'+p.id+'">'+esc(p.nm)+' ('+p.pos+', '+ovr(p)+')</option>';}).join('')+'</select></label><button class="btn p sm" data-a="acmen">Pair up</button></div>':'')+
 '</div></div>';
 /* players */
 h+='<div class="card" style="padding:6px"><table><tr><th>Pos</th><th>Name</th><th>Age</th><th>OVR</th><th>POT</th><th>This season</th><th>Mentor</th><th>Growth</th><th></th></tr>'+(y.map(function(p){
  var g=p.y0!=null?Math.round((p.ovr-p.y0)*10)/10:null,mo=a.ment[p.id]&&P(a.ment[p.id]);
  return '<tr><td>'+pb(p.pos)+'</td><td><a href="#" data-a="pl" data-id="'+p.id+'">'+esc(p.nm)+'</a>'+(p.age>=20?' <span class="w sm" title="Academy players leave at 21 unless promoted">leaves in summer</span>':'')+'</td><td>'+p.age+'</td><td>'+ob(p.ovr)+'</td><td>'+potStr(p)+'</td><td>'+(g==null?'<span class="mut">-</span>':'<span class="'+(g>0?'g':'mut')+'">'+(g>0?'+':'')+g+'</span>')+'</td><td class="sm">'+(mo?esc(mo.nm):'<span class="mut">-</span>')+'</td><td>'+(p.pot-p.ovr>=18?'<span class="g">Wonderkid</span>':p.pot-p.ovr>=10?'High':'Normal')+'</td><td><button class="btn p sm" data-a="promote" data-id="'+p.id+'">Promote</button> <button class="btn sm" data-a="loanopen" data-id="'+p.id+'">Loan</button> <button class="btn d sm" data-a="release" data-id="'+p.id+'">Release</button></td></tr>';
 }).join('')||'<tr><td colspan="9" class="mut">No academy players yet. The intake arrives at the end of the season, or sign scouted youngsters to the academy.</td></tr>')+'</table></div>';
 return h;
};
Object.assign(ACT,{
 acinv:function(d){ensureAcad().inv=d.v;render();},
 acfoc:function(d){ensureAcad().foc=d.v;render();},
 acreg:function(d){ensureAcad().reg=d.v;render();},
 acmen:function(){var a=ensureAcad(),me=$('#ac-me'),mo=$('#ac-mo');if(!me||!mo)return;if(Object.keys(a.ment).length>=3){toast('Up to 3 mentors');return;}a.ment[me.value]=mo.value;toast(P(mo.value).nm+' will mentor '+P(me.value).nm);render();},
 acunm:function(d){delete ensureAcad().ment[d.id];render();}
});

/* ---- the bar for getting into the academy rises with the first team's quality ----
   A club whose best XI averages 85 only takes kids who could become 73+; a lower-league side takes 50+. */
function acadMinPot(c){return Math.round(clamp(top11(c)-12,50,80));}
function acadFloor(c,o){var f=acadMinPot(c);if(o.pot<f)o.pot=Math.min(92,f+Math.round(Math.abs(gauss())*3));if(o.pot<o.ovr+4)o.pot=o.ovr+4;return o;}

/* ---- the academy also fills up a little during the season: local kids who impress at trials ----
   Local-only (localIds), so online rooms are untouched. */
var ACAD_TRIAL_WEEKS=[8,16,24,34,40],ACAD_MAX=18;
function academyTrials(w){
 if(ACAD_TRIAL_WEEKS.indexOf(w)<0)return;
 var c=U();if(!c||!c.fac)return;var a=ensureAcad(c),inv=acadInv(c);
 if(c.yth.length>=ACAD_MAX)return;
 var got=[];
 localIds(function(){
  var ch=0.2+c.fac.yo*0.05+inv[3]*0.08+(acadTier(c)?0.05:0);   /* about 1-3 trialists a season */
  var n=R()<ch?1:0;if(n&&inv[3]>=2&&R()<0.3)n=2;
  var l=LG[c.lg],yc=ychOf(c),tm=typeof acadTierMods==='function'?acadTierMods(c):{base:0,qb:0};
  var base=38+c.rep*0.35+c.fac.yo*1.4+yc*1.2+inv[4]+tm.base,qb=c.fac.yo*0.6+yc*0.6+inv[4]*0.5+tm.qb;
  for(var i=0;i<n&&c.yth.length<ACAD_MAX;i++){
   var o=genProspect(base,c.rep,l.pool,l.id,15,16,qb);
   if(a.foc!=='bal'&&R()<0.7)o.pos=pick(ACAD_FPOS[a.foc]);
   o.nat=l.c&&R()<0.85?l.c:o.nat;
   o.ovr=clamp(o.ovr-8,22,58);o.pot=clamp(Math.max(o.pot,o.ovr+6),o.ovr+4,92);
   acadFloor(c,o);
   o.club=c.id;var p=mkP(o);c.yth.push(p.id);p.wage=0.3;p.con=3;p.y0=p.ovr;p.chem=Math.max(p.chem,70);got.push(p);
  }
 });
 if(got.length)addMsg('info','Academy: '+got.length+' new trialist'+(got.length>1?'s':'')+' signed','Head of youth: "'+got.map(function(p){return p.nm+' ('+p.age+', '+p.pos+', potential '+acadPotBand(c,p.pot)+')';}).join(' and ')+' impressed at a trial, so we have taken '+(got.length>1?'them':'him')+' on. We only take kids who could reach about '+acadMinPot(c)+'+ at a club of our level."');
}
