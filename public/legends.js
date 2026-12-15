'use strict';
/* ================= LEGEND REGENS: every EA FC Icon and Hero =================
   With "Legend regens" on in the world settings, young free agents named after the Icons and Heroes of
   EA SPORTS FC 27 and earlier FIFA / FC games appear at the start of a career (data5.js seedFreeAgents).
   Icons get the highest ceilings (86-94), Heroes a little lower (82-90).
   Legend regens never ask for more than LEGEND_WAGE_CAP a week, and they never turn a club down for being
   too small: they only care about wages and playing time. So a club that climbs the leagues can keep them.
   Old single-player saves with legend regens on get any legends they are missing when loaded. */

var LEGEND_WAGE_CAP=75;   /* £k a week */

/* name, position, I = Icon / H = Hero. Wide midfielders are listed as wingers. */
var LEGEND_MORE=[
 /* ---- EA FC 27 Icons (Class of '27 and returning) ---- */
 ['Sergio Aguero','ST','I'],['Raphael Varane','CB','I'],['Karl-Heinz Rummenigge','ST','I'],['Pepe','CB','I'],['Ruud Gullit','CAM','I'],
 ['Yaya Toure','CM','I'],['Bastian Schweinsteiger','CM','I'],['Lucio','CB','I'],['Gianluca Zambrotta','RB','I'],
 ['Christine Sinclair','ST','I'],['Formiga','CDM','I'],['Hege Riise','CM','I'],['Tobin Heath','RW','I'],['Yuki Nagasato','CAM','I'],['Ellen White','ST','I'],
 /* ---- Icons from earlier FIFA / FC games ---- */
 ['Pele','ST','I'],['Diego Maradona','CAM','I'],['Johan Cruyff','ST','I'],['Eusebio','ST','I'],['Gerd Muller','ST','I'],['Marco van Basten','ST','I'],
 ['Lev Yashin','GK','I'],['Peter Schmeichel','GK','I'],['Edwin van der Sar','GK','I'],['Oliver Kahn','GK','I'],['Petr Cech','GK','I'],
 ['Franz Beckenbauer','CB','I'],['Bobby Moore','CB','I'],['Franco Baresi','CB','I'],['Fabio Cannavaro','CB','I'],['Alessandro Nesta','CB','I'],
 ['Sol Campbell','CB','I'],['Nemanja Vidic','CB','I'],['John Terry','CB','I'],['Marcel Desailly','CB','I'],['Fernando Hierro','CB','I'],
 ['Lilian Thuram','CB','I'],['Laurent Blanc','CB','I'],['Ronald Koeman','CB','I'],['Ashley Cole','LB','I'],['Philipp Lahm','RB','I'],
 ['Javier Zanetti','RB','I'],['Carlos Alberto','RB','I'],['Frank Rijkaard','CDM','I'],['Gennaro Gattuso','CDM','I'],['Michael Essien','CM','I'],
 ['Xabi Alonso','CDM','I'],['Roy Keane','CM','I'],['Edgar Davids','CM','I'],['Paul Scholes','CM','I'],['Michael Ballack','CM','I'],
 ['Clarence Seedorf','CM','I'],['Lothar Matthaus','CM','I'],['Pavel Nedved','CM','I'],['David Beckham','RW','I'],['Luis Figo','RW','I'],
 ['Garrincha','RW','I'],['George Best','RW','I'],['Jairzinho','RW','I'],['Ryan Giggs','LW','I'],['Robert Pires','LW','I'],
 ['Franck Ribery','LW','I'],['Hristo Stoichkov','LW','I'],['Rivaldo','LW','I'],['Juan Roman Riquelme','CAM','I'],['Michael Laudrup','CAM','I'],
 ['Zico','CAM','I'],['Bobby Charlton','CAM','I'],['Francesco Totti','CAM','I'],['Alessandro Del Piero','ST','I'],['Roberto Baggio','CAM','I'],
 ['Kenny Dalglish','ST','I'],['Eric Cantona','ST','I'],['Alan Shearer','ST','I'],['Ian Wright','ST','I'],['Michael Owen','ST','I'],
 ['Gary Lineker','ST','I'],['Samuel Eto\'o','ST','I'],['Ruud van Nistelrooy','ST','I'],['Raul','ST','I'],['Filippo Inzaghi','ST','I'],
 ['Andriy Shevchenko','ST','I'],['Miroslav Klose','ST','I'],['David Villa','ST','I'],['Romario','ST','I'],['Hernan Crespo','ST','I'],
 ['Gabriel Batistuta','ST','I'],['George Weah','ST','I'],['Hugo Sanchez','ST','I'],['Christian Vieri','ST','I'],['Mia Hamm','ST','I'],
 ['Birgit Prinz','ST','I'],['Abby Wambach','ST','I'],['Sun Wen','ST','I'],['Kelly Smith','CAM','I'],['Carli Lloyd','CAM','I'],
 ['Homare Sawa','CM','I'],['Megan Rapinoe','LW','I'],['Nadine Angerer','GK','I'],['Steph Houghton','CB','I'],
 /* ---- EA FC 27 Heroes ---- */
 ['Davor Suker','ST','H'],['Gianfranco Zola','CAM','H'],['Henrik Larsson','ST','H'],['Patrick Kluivert','ST','H'],['Juan Sebastian Veron','CM','H'],
 ['Luis Hernandez','ST','H'],['David Ginola','LW','H'],['Jurgen Kohler','CB','H'],['Fernando Morientes','ST','H'],['Abedi Pele','CAM','H'],
 ['Celia Sasic','ST','H'],['Gianluca Vialli','ST','H'],['Rudi Voller','ST','H'],['Ricardo Carvalho','CB','H'],['Antonio Di Natale','ST','H'],
 ['Diego Forlan','ST','H'],['Enzo Francescoli','CAM','H'],['Paulo Futre','LW','H'],['Mario Gomez','ST','H'],['Eden Hazard','LW','H'],
 ['Nadine Kessler','CM','H'],['Vincent Kompany','CB','H'],['Simone Laudehr','CM','H'],['Jari Litmanen','CAM','H'],['Bixente Lizarazu','LB','H'],
 ['Rafael Marquez','CB','H'],['Javier Mascherano','CDM','H'],['Diego Milito','ST','H'],['Jay-Jay Okocha','CAM','H'],['Wesley Sneijder','CAM','H'],
 ['Carlos Tevez','ST','H'],['Ivan Zamorano','ST','H'],['Pablo Aimar','CAM','H'],['Tomas Brolin','ST','H'],['Jorge Campos','GK','H'],
 ['Joe Cole','RW','H'],['Ivan Cordoba','CB','H'],['Daniele De Rossi','CDM','H'],['Laura Georges','CB','H'],['Marek Hamsik','CAM','H'],
 ['Harry Kewell','LW','H'],['Claudio Marchisio','CM','H'],['Hidetoshi Nakata','CAM','H'],['Louisa Necib','CAM','H'],['Michel Salgado','RB','H'],
 ['Jaap Stam','CB','H'],['Ze Roberto','LW','H'],['Steve McManaman','RW','H'],['Rui Costa','CAM','H'],['Dimitar Berbatov','ST','H'],
 ['Sami Al-Jaber','ST','H'],['Sonia Bompastor','LB','H'],['Joan Capdevila','LB','H'],['Jamie Carragher','CB','H'],['Landon Donovan','CAM','H'],
 ['Jerzy Dudek','GK','H'],['Ludovic Giuly','RW','H'],['Sidney Govou','ST','H'],['Guti','CM','H'],['Park Ji-sung','RW','H'],
 ['Robbie Keane','ST','H'],['Dirk Kuyt','RW','H'],['Freddie Ljungberg','LW','H'],['Blaise Matuidi','CDM','H'],['Nwankwo Kanu','ST','H'],
 ['Ramires','CDM','H'],['John Arne Riise','LB','H'],['Tomas Rosicky','CAM','H'],['Euzebiusz Smolarek','ST','H'],['Ole Gunnar Solskjaer','ST','H'],
 ['Fara Williams','CM','H'],['Alex Scott','RB','H'],['Saeed Al-Owairan','RW','H'],['DaMarcus Beasley','LW','H'],['Tim Cahill','ST','H'],
 ['Peter Crouch','ST','H'],['Clint Dempsey','CAM','H'],['Jill Scott','CM','H'],['Mohammed Noor','CAM','H'],['Ricardo Quaresma','RW','H'],
 ['Tim Howard','GK','H'],
 /* ---- Heroes from earlier FC games ---- */
 ['Lucas Radebe','CB','H']
];
(function(){
 var key=function(n){return String(n).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z]/g,'');};
 var have={};LEGEND_REGENS.forEach(function(l){have[key(l[0])]=1;});
 LEGEND_MORE.forEach(function(l){if(!have[key(l[0])]){have[key(l[0])]=1;LEGEND_REGENS.push(l);}});
})();

/* one legend regen as a young free agent. Same three random draws as before, so seeded online worlds match. */
function mkLegendRegen(l,lg){
 var age=ri(16,18),ov=Math.round(60+R()*9+(age-16)*2),pot=l[2]==='H'?Math.round(82+R()*8):Math.round(86+R()*8);
 var p=mkP({nm:l[0],age:age,pos:l[1],ovr:ov,pot:pot,fl:'A',club:null,lg:lg});p.regen=1;G.fa.push(p.id);return p;
}

/* ---- wages: capped for every legend regen, wherever he plays ---- */
(function(){
 var wd=wageDemand;
 wageDemand=function(p,c){var w=wd(p,c);return p&&p.regen?Math.min(w,LEGEND_WAGE_CAP):w;};
 var cw=calcWage;   /* what computer clubs pay him when they sign or renew him */
 calcWage=function(p,lg){var w=cw(p,lg);return p&&p.regen?Math.min(w,LEGEND_WAGE_CAP):w;};
})();

/* ---- interest: club size, Champions League, division and ambition never matter to a legend regen ---- */
var LEGEND_IGNORE=/ambitions|Champions League|top-division|step down|loyal to his current/i;
(function(){
 var it=interest;
 interest=function(p,c,off){
  var r=it(p,c,off);
  if(!p||!p.regen||r.ok)return r;
  if(p.fl.indexOf('L')>=0||p.fl.indexOf('R')>=0)return r;
  var left=r.reasons.filter(function(x){return !LEGEND_IGNORE.test(x);});
  if(left.length){r.reasons=left;r.hard=false;return r;}
  return {ok:true,hard:false,score:Math.max(r.score,70),reasons:['Happy to be part of the project'],wage:r.wage,dr:r.dr};
 };
})();

/* ---- old single-player saves: add the legends that world does not have yet ---- */
function migrateLegends(){
 if(!G||G.legV>=2)return;
 if(!(G.set&&G.set.regens)||G.mp){G.legV=2;return;}   /* online worlds must stay identical, so they are left alone */
 var key=function(n){return String(n).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z]/g,'');};
 var have={};Object.keys(G.players).forEach(function(id){var p=G.players[id];if(p&&p.regen)have[key(p.nm)]=1;});
 Object.keys(G.players).forEach(function(id){var p=G.players[id];if(p&&p.regen&&p.wage>LEGEND_WAGE_CAP)p.wage=LEGEND_WAGE_CAP;});   /* the cap applies to deals already signed */
 var added=0;
 LEGEND_REGENS.forEach(function(l){if(have[key(l[0])])return;mkLegendRegen(l,'ENG2');added++;});
 G.legV=2;
 if(added&&typeof addNews==='function')addNews('club',added+' new legend regens are available as free agents');
}
