'use strict';
/* ================= YOUTH: famous academies + hidden gems =================
   1) ACADEMY_REP: clubs famous for producing players get better youth facilities and coaches from day one,
      bigger and better yearly intakes (AI clubs and your own), and a real chance of a wonderkid each year.
   2) Hidden gems: made-up squads at smaller clubs now and then include a high-potential teenager or a mid-20s
      late bloomer. Selling clubs (and computer clubs shopping) don't see the ceiling yet, so the price only
      reflects a small potential gap until the player is found out (a transfer, 76+ OVR, or age 27).
   Everything here runs inside buildWorld/genSquad or the seeded 'yi|<club>' intake, so online worlds stay identical. */

/* 3 = world-famous production line, 2 = renowned, 1 = good. Names as in the league lists (c.raw). */
var ACADEMY_REP={
 /* tier 3 */
 'Ajax':3,'Benfica':3,'Sporting CP':3,'Barcelona':3,'Athletic Club':3,'Southampton':3,'Lyon':3,'Rennes':3,
 'Red Bull Salzburg':3,'Dinamo Zagreb':3,'Genk':3,'Anderlecht':3,'Chelsea':3,'Atalanta':3,'Boca Juniors':3,'River Plate':3,
 'Santos':3,'Fluminense':3,'Nordsjaelland':3,
 /* tier 2 */
 'Borussia Dortmund':2,'Porto':2,'PSV':2,'Feyenoord':2,'Real Sociedad':2,'Monaco':2,'Partizan':2,'Red Star':2,'Red Star Belgrade':2,
 'Club Brugge':2,'Shakhtar Donetsk':2,'Dynamo Kyiv':2,'Man United':2,'Man City':2,'Arsenal':2,'West Ham':2,
 'Crewe':2,'VfB Stuttgart':2,'Saint-Etienne':2,'Bordeaux':2,'Lens':2,'Hajduk Split':2,'Velez Sarsfield':2,'Independiente':2,'Flamengo':2,'Sao Paulo':2,
 'Palmeiras':2,'Gremio':2,'Internacional':2,'Midtjylland':2,'Copenhagen':2,'Real Madrid':2,'Bayern Munich':2,'SC Freiburg':2,
 'Lille':2,'Nantes':2,'Sochaux':2,'Auxerre':2,'Villarreal':2,'Valencia':2,'Brighton':2,'Schalke 04':2,'Empoli':2,'Basel':2,
 'AZ Alkmaar':2,'Standard Liege':2,'Nacional':2,'Penarol':2,'Pachuca':2,'Espanyol':2,
 /* tier 1 */
 'Everton':1,'Leicester':1,'Middlesbrough':1,'Aston Villa':1,'Hoffenheim':1,"Borussia M'gladbach":1,'Hertha BSC':1,'Inter':1,
 'Juventus':1,'AC Milan':1,'Roma':1,'Celtic':1,'Hearts':1,'Hibernian':1,'Dundee United':1,'Grasshoppers':1,'Zurich':1,
 'Young Boys':1,'Rapid Wien':1,'Sturm Graz':1,'FC Twente':1,'Heerenveen':1,'Sparta Prague':1,'Slavia Prague':1,'Legia Warsaw':1,
 'Malmo FF':1,'Rosenborg':1,'Molde':1,'Atletico Nacional':1,'Monterrey':1,'Chivas':1,'Kashima Antlers':1,'Gamba Osaka':1,
 'Cerezo Osaka':1,'Mamelodi Sundowns':1,'Al Ahly':1,'Celta Vigo':1,'Real Betis':1,'Sevilla':1,'Olympiacos':1,'Fenerbahce':1,
 'Galatasaray':1,'Shamrock Rovers':1,'MK Dons':1,'Stoke City':1
};
function acadTier(c){return (c&&ACADEMY_REP[c.raw])||0;}
var ACAD_TIER_NAME=['','Good academy','Renowned academy','World-famous academy'];

/* initFinance: famous academies start with the facilities and coaches to match */
function acadInfra(c){
 var t=acadTier(c);if(!t)return;
 c.fac.yo=Math.max(c.fac.yo,Math.min(5,2+t));
 c.st.ych=Math.max(c.st.ych,Math.min(5,2+t));
}

/* your own intake (academy.js acadGenerate): extra players, better base, more golden generations */
function acadTierMods(c){
 var t=acadTier(c);
 return {t:t,q:t>=3?1:0,base:t*1.5,qb:t*0.8,gold:t*0.03,star:[0,0.08,0.15,0.25][t]};
}

/* a wonderkid: potential 84-93, with the very top rare */
function wkPot(){var x=Math.abs(gauss());return Math.round(clamp(84+x*3.2,84,93));}

/* computer clubs' yearly intake (endSeason, inside seeded('yi|'+id)) */
function aiYouthIntake(cl,l,id){
 var t=acadTier(cl);
 if(!(l.t<=2||t||R()<0.4))return;
 var nn=(cl.rep>=60?2:1)+(t>=2?1:0);
 var star=[0.03,0.12,0.22,0.35][t];   /* chance one of this year's kids is a real wonderkid */
 var sk=R()<star?Math.floor(R()*nn):-1;
 for(var k=0;k<nn;k++){
  var o2=genProspect(36+cl.rep*0.4+t*2.5,cl.rep,l.pool,l.id,16,17,t*1.8);
  o2.ovr=clamp(o2.ovr-6,22,60);o2.pot=Math.max(o2.pot,o2.ovr+5);
  if(k===sk){o2.pot=Math.max(o2.pot,wkPot());if(cl.rep<60&&(typeof wsGems!=='function'||wsGems()))o2.gem=1;}
  o2.club=id;var p2=mkP(o2);if(o2.gem){p2.gem=1;p2.val=calcVal(p2);p2.wage=calcWage(p2,l.id);}cl.sq.push(p2.id);
 }
}

/* ---- hidden gems in made-up squads ---- */
/* per made-up squad: ~6.5% get a wonderkid teen, ~3.5% a late bloomer (about 65 gems worldwide at the start) */
var GEM_KID=0.065,GEM_BLOOM=0.035;
function genGems(c,l,base){
 var r=R();
 if(r<GEM_KID){   /* teenager with a big ceiling, priced like an ordinary prospect */
  var age=ri(16,19),pos=pick(['GK','CB','CB','LB','RB','CDM','CM','CM','CAM','LW','RW','ST','ST']);
  var ov=clamp(Math.round(Math.min(base-4,40+(age-16)*4+(base-40)*0.35)+gauss()*2.5),34,70);
  var o={nm:genName(l.pool),age:age,pos:pos,ovr:ov,pot:wkPot(),nat:pick(NATS[l.pool]||['England']),lg:l.id,fl:'A',club:c.id};
  var p=mkP(o);p.gem=1;p.dev=Math.max(p.dev,1.02);p.val=calcVal(p);p.wage=calcWage(p,l.id);c.sq.push(p.id);
 }else if(r<GEM_KID+GEM_BLOOM&&base>=55){   /* mid-20s late bloomer: decent already, can become very good */
  var age2=ri(21,25),pos2=pick(['CB','LB','RB','CDM','CM','CAM','LW','RW','ST','ST','GK']);
  var ov2=Math.round(clamp(base+3+R()*5,60,78));   /* a good player for his level, not a star yet */
  var pot2=Math.round(clamp(ov2+9+Math.abs(gauss())*4,80,89));
  var o2={nm:genName(l.pool),age:age2,pos:pos2,ovr:ov2,pot:pot2,nat:pick(NATS[l.pool]||['England']),lg:l.id,club:c.id};
  var p2=mkP(o2);p2.gem=1;p2.dev=Math.max(p2.dev,1.05);p2.val=calcVal(p2);p2.wage=calcWage(p2,l.id);c.sq.push(p2.id);
 }
}
/* the market only sees a small potential gap while a gem is under the radar */
function gemHidden(p){return !!(p.gem&&p.ovr<76&&p.age<27);}
function visGap(p){var g=Math.max(0,p.pot-p.ovr);return gemHidden(p)?Math.min(g,5):g;}
