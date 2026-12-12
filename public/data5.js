/* ============ DATA 5: squad corrections, Dec 2026 (applied after data4.js) ============
   1. Removes stale copies of players who appear at two clubs (the real club, checked against Dec 2026 news, keeps him).
   2. Re-rates namesakes that the Golviva sync gave a star's rating (e.g. a 22-year-old "Mohamed Salah" at Casa Pia rated 88).
   3. Replaces out-of-date Celtic and Rangers squads and adds a real squad for OH Leuven.
   4. Brings 2026-27 league membership up to date for Turkey, Scotland and Belgium.
   5. Splits Portuguese "Nacional" from Uruguayan "Nacional" (they were sharing one squad).
   6. Moves the Alaves squad back to Alaves (the sync had put "Deportivo Alaves" under Deportivo) and gives Deportivo
      de La Coruna its real 2026-27 squad.
   Row format is the same as data.js: "Name,age,POS,ovr,pot,flags". Edit freely. */
(function(){
 function L(id){for(var i=0;i<LEAGUES.length;i++)if(LEAGUES[i].id===id)return LEAGUES[i];}
 function rows(c){return (STARS[c]||'').split(';').filter(Boolean);}
 function save(c,a){STARS[c]=a.join(';');}
 function swap(id,outs,ins){var l=L(id);if(!l)return;var a=l.cl.split(',').filter(function(x){return outs.indexOf(x)<0;});ins.forEach(function(x){if(a.indexOf(x)<0)a.push(x);});l.cl=a.join(',');}

 /* ---- 5. Nacional (Portugal) gets its own key ---- */
 if(STARS['Nacional']){STARS['CD Nacional']=STARS['Nacional'];delete STARS['Nacional'];}
 (function(){var l=L('POR1');l.cl=l.cl.split(',').map(function(x){return x==='Nacional'?'CD Nacional':x;}).join(',');})();

 /* ---- 6. Alaves / Deportivo mix-up ---- */
 STARS['Alaves']=STARS['Deportivo'];
 STARS['Deportivo']=[ /* 2026-27 squad after promotion: Wikipedia + summer 2026 signings (Roman, Gimenez, Casado, Aubameyang, Adama...) */
  'Leo Roman,26,GK,75,77,','Alvaro Fernandez,28,GK,71,72,','German Parreno,33,GK,69,69,',
  'Adria Altimira,25,RB,73,75,','Ximo Navarro,36,RB,70,70,','Jose Maria Gimenez,31,CB,79,79,K','Lucas Noubi,22,CB,73,78,',
  'Miguel Loureiro,30,CB,72,72,','Bright Ede,19,CB,68,79,','Angelino,29,LB,76,76,','Giacomo Quagliata,26,LB,73,74,',
  'Marc Casado,23,CDM,78,82,','Lorenzo Amatucci,22,CM,72,78,','Diego Villares,30,CM,74,74,L','Riki Rodriguez,28,CM,73,73,',
  'Mario Soriano,24,CAM,76,79,','Jonathan Asp Jensen,20,CAM,70,79,','Noe Carrillo,20,CM,66,75,',
  'Yeremay Hernandez,24,LW,78,83,','Luismi Cruz,25,RW,74,76,','David Mella,21,RW,72,79,','Adama Traore,30,RW,76,76,',
  'Pierre-Emerick Aubameyang,37,ST,76,76,','Zakaria Eddahchouri,26,ST,72,73,','Bil Nsongo,22,ST,70,77,'
 ].join(';');

 /* ---- 4. 2026-27 league membership ---- */
 swap('TUR1',['Antalyaspor','Kayserispor','Bodrum'],['Erzurumspor','Amedspor','Corum']);
 swap('SCO1',['Livingston'],['St Johnstone']);
 swap('BEL1',['Dender'],['Zulte Waregem','Kortrijk','Beveren','La Louviere','Lommel']);

 /* ---- 1. stale copies (player has since moved; his real club keeps him) ---- */
 var REMOVE={
  'Barcelona':['Marc-Andre ter Stegen','Dro Fernandez'],   /* ter Stegen on loan at Ajax, Dro sold to PSG (Jan 2026) */
  'Al-Hilal':['Joao Cancelo'],                              /* joined Barcelona permanently, Aug 2026 */
  'Al-Ittihad':["N'Golo Kante",'Fabinho'],                  /* Kante -> Fenerbahce, Fabinho -> Trabzonspor */
  'Al-Ahli':['Franck Kessie'],                              /* back at Atalanta, Aug 2026 */
  'Lazio':['Ivan Provedel'],                                /* joined Inter, Jul 2026 */
  'Juventus':['Vasilije Adzic'],                            /* on loan at Sassuolo */
  'Brentford':['Mark Flekken'],                             /* at Leverkusen */
  'Flamengo':['Wesley'],                                    /* at Roma */
  'Venezia':['Toni Fernandez']
 };
 Object.keys(REMOVE).forEach(function(c){save(c,rows(c).filter(function(r){return REMOVE[c].indexOf(r.split(',')[0])<0;}));});

 /* ---- 2. namesakes: set explicitly, or re-rate from the rest of their club ---- */
 var SET={ /* club|name : [newName, age, pos, ovr, pot, flags] */
  'Fenerbahce|Ederson':['Ederson',33,'GK',79,79,''],
  'Genoa|Vitinha':['Vitinha',26,'ST',75,76,''],
  'Portsmouth|Jacob Murphy':['Josh Murphy',31,'LW',71,71,''],
  'Lazio|Lorenzo Pellegrini':['Luca Pellegrini',27,'LB',75,75,''],
  'Inter Miami|Luis Suarez':['Luis Suarez',39,'ST',75,75,'K'],
  'Man City|Allan':['Allan',22,'CM',68,76,'A'],
  'Atletico Madrid|David Martinez':['David Martinez',22,'RW',68,75,''],
  'Barcelona|Toni Fernandez':['Toni Fernandez',18,'ST',64,82,'A']
 };
 var RERATE={ /* club : names whose rating was copied from a more famous namesake */
  'Porto':['Mateus Fernandes'],'Bolton':['Xavi Simons','Ben Davies'],'Cardiff':['Andrew Robertson'],
  'Lorient':['Boubacar Kamara','Ferland Mendy','Manu Kone'],'Arouca':['Costinha','Juanlu Sanchez'],
  'Famalicao':['Gonzalo Garcia'],'Eintracht Frankfurt':['Nathan Collins'],'Stoke City':['Brennan Johnson'],
  'Alaves':['Alvaro Rodriguez','Ayoze Perez'],'Go Ahead Eagles':['Daniel James'],'Royal Antwerp':['Malick Fofana'],
  'Bristol City':['Dan Ballard'],'Sheffield United':['Brahim Diaz'],'Levante':['Toni Fernandez','Isaac Romero','Nehuen Perez'],
  'Torino':['Giuliano Simeone'],'Villarreal':['Cristian Romero'],'Rizespor':['Youssouf Fofana'],
  'Casa Pia':['Fabio Silva','Mohamed Salah','Angel Gomes'],'Maritimo':['Fabio Silva'],'Racing Santander':['Ibrahim Maza'],
  'Gil Vicente':['Afonso Moreira'],'Getafe':['Aleix Garcia'],'Rayo Vallecano':['Aleix Garcia'],
  'Venezia':['Amir Rrahmani','Angel Gomes'],'CD Nacional':['Rafa Marin'],'Charleroi':['Manu Kone'],
  'Elche':['Robert Sanchez'],'Estoril':['Robert Sanchez'],'PSV':['Nacho Fernandez'],'KAA Gent':['Tomas Araujo'],
  'Mainz 05':['Diogo Costa'],'Eyupspor':['Diogo Costa'],'Paris FC':['Rabbi Matondo','Hamed Traore'],
  'SC Freiburg':['Baris Alper Yilmaz'],'Willem II':['Thomas Muller'],'Elversberg':['Frank Onyeka'],
  'Trabzonspor':['Sergej Milinkovic-Savic'],'Academico Viseu':['Paulinho']
 };
 Object.keys(STARS).forEach(function(c){
  var a=rows(c),bad=RERATE[c]||[],changed=false;
  var others=a.map(function(r){return r.split(',');}).filter(function(p){return bad.indexOf(p[0])<0;}).map(function(p){return +p[3];}).sort(function(x,y){return x-y;});
  var med=others.length?others[Math.floor(others.length/2)]:70;
  a=a.map(function(r){
   var p=r.split(','),k=c+'|'+p[0];
   if(SET[k]){changed=true;return SET[k].join(',');}
   if(bad.indexOf(p[0])>=0){
    changed=true;var age=+p[1];
    var ov=Math.round(med-1-(age<=19?5:age<=21?3:age>=33?2:0));
    var gap=age<=19?9:age<=21?6:age<=23?4:age<=26?1:0;
    p[3]=String(ov);p[4]=String(ov+gap);if(p.length<6)p[5]='';
    return p.join(',');
   }
   return r;
  });
  if(changed)save(c,a);
 });

 /* ---- 3. squads that were out of date or missing ---- */
 STARS['Celtic']=[ /* Wikipedia first-team list, Sep 2026; Maeda, Engels, Hatate, Kuhn, Iheanacho gone */
  'Viljami Sinisalo,25,GK,74,77,','Sam Johnstone,33,GK,74,74,','Ross Doohan,28,GK,66,67,',
  'Alistair Johnston,28,RB,76,76,','Anthony Ralston,27,RB,70,70,','Colby Donovan,19,RB,64,74,',
  'Cameron Carter-Vickers,28,CB,77,77,','Auston Trusty,28,CB,75,75,','Liam Scales,28,CB,74,74,','Dane Murray,23,CB,66,72,',
  'Kieran Tierney,29,LB,75,75,','Jordan Lotomba,28,LB,72,72,',
  'Callum McGregor,33,CM,77,77,LK','Benjamin Nygren,25,CAM,76,77,','Luke McCowan,28,CM,73,73,','Oliver Sorensen,21,CM,72,79,',
  'Mika Baur,22,CM,72,78,','Landon Emenalo,20,CDM,68,78,','Alex Oxlade-Chamberlain,33,CM,72,72,',
  'Jota,27,RW,77,77,','Yang Hyun-jun,24,RW,73,76,','Sebastian Tounekti,24,LW,73,77,','James Forrest,35,RW,70,70,L',
  'Haissem Hassan,24,RW,73,76,','Kasper Hogh,25,ST,75,78,','Camilo Duran,24,ST,73,77,','Callum Osmand,20,ST,65,74,','Shim Mheuka,18,LW,64,77,'
 ].join(';');
 STARS['Rangers']=[ /* Wikipedia first-team list, Sep 2026; Tavernier, Butland, Igamane, Aasgaard, Barron gone */
  'Ivor Pandur,26,GK,74,77,','Liam Kelly,30,GK,68,68,',
  'Ross McCrorie,28,RB,72,72,','Dujon Sterling,26,RB,71,72,','Kosta Nedeljkovic,20,RB,70,78,',
  'Ben Godfrey,28,CB,73,73,','John Souttar,30,CB,72,72,','Emmanuel Fernandez,24,CB,72,76,','Olwethu Makhanya,22,CB,69,75,','Clinton Nsiala,22,CB,68,74,',
  'James Penrice,27,LB,71,72,','Tuur Rommens,23,LB,70,74,',
  'Nicolas Raskin,25,CM,75,77,','Dan Neil,24,CM,73,76,','Jose Cifuentes,27,CM,73,73,','Cammy Devlin,28,CDM,72,72,',
  'Vanja Dragojevic,21,CDM,70,77,','Tochi Chukwuani,23,CM,71,75,','Findlay Curtis,20,LW,66,75,',
  'Djeidi Gassama,23,LW,74,77,','Daisuke Yokota,26,RW,73,74,','Kim Min-su,20,LW,70,78,','Badredine Bouanani,21,RW,71,77,','Ross McCausland,23,RW,67,71,',
  'Lawrence Shankland,31,ST,73,73,K','Youssef Chermiti,22,ST,73,77,','Bojan Miovski,27,ST,72,72,','Kevin Kelsy,21,ST,70,77,','Ryan Naderi,23,ST,69,74,'
 ].join(';');
 STARS['OH Leuven']=[ /* Wikipedia first-team list, Sep 2026 */
  'Dani van den Heuvel,23,GK,70,75,','Kiany Vroman,20,GK,62,72,',
  'Noe Dussenne,34,CB,70,70,K','Jamie Lawrence,23,CB,70,74,','Viktor Damjanic,22,CB,67,73,',
  'Birger Verstraete,32,CDM,71,71,','Wouter George,21,CM,70,77,','Emmanuel Addai,25,CM,71,73,','Siebe Schrijvers,30,CAM,71,71,',
  'Thibaud Verlinden,27,LW,71,72,','Henok Teklab,23,RW,70,74,','William Balikwisha,27,RW,71,71,',
  'Shin Yamada,26,ST,71,72,','Chukwubuikem Ikwuemesi,24,ST,70,73,','Robin Mirisola,22,ST,69,75,','Abdoul Karim Traore,20,ST,67,75,','Kyan Vaesen,25,ST,68,71,'
 ].join(';');

 /* ---- Tottenham: ratings/potential re-tuned for Dec 2026 (ovr, pot), ages and captains corrected ---- */
 var SPURS={ /* Dec 2026 re-tune: best XI averages 85.5 (Arsenal ~86) */
  'Sandro Tonali':[88,89],'Micky van de Ven':[87,89],'Xavi Simons':[87,90],'Pedro Porro':[86,87],'Jan Paul van Hecke':[85,86],
  'Omar Marmoush':[85,86],'Mohammed Kudus':[85,87],'James Maddison':[85,85],'Dejan Kulusevski':[85,86],'Savinho':[84,89],
  'Destiny Udogie':[84,87],'Antonin Kinsky':[83,88],'Lucas Bergvall':[83,90],'Archie Gray':[83,90],'Wilson Odobert':[82,88],
  'Conor Gallagher':[82,83],'Dominic Solanke':[81,82],'Mateus Fernandes':[81,87],'Mathys Tel':[81,88],'Andrew Robertson':[80,80],
  'Mykhailo Mudryk':[79,82],'Rodrigo Bentancur':[79,80],'Marcos Senesi':[78,79],'Tosin Adarabioyo':[78,79],'Richarlison':[78,79],
  'Martin Dubravka':[75,75],'Luca Williams-Barnett':[72,89],'Junai Byfield':[70,88]
 };
 save('Tottenham',rows('Tottenham').map(function(r){var p=r.split(','),t=SPURS[p[0]];
  if(t){p[3]=String(t[0]);p[4]=String(Math.max(t[0],t[1]));}
  if(p[0]==='Luca Williams-Barnett'){p[1]='17';p[2]='LW';}
  if(p[0]==='Junai Byfield'){p[0]="Jun'ai Byfield";p[1]='18';}
  if(p.length<6)p[5]='';
  if((p[0]==='Micky van de Ven'||p[0]==='Pedro Porro')&&p[5].indexOf('K')<0)p[5]+='K';
  return p.join(',');}));

 /* ---- Man United: 19th in the Premier League in Dec 2026, so rated as a mid/lower-table side (about -3) ---- */
 save('Man United',rows('Man United').map(function(r){var p=r.split(','),age=+p[1],d=age>=24?3:2;
  p[3]=String(+p[3]-d);p[4]=String(age>29?+p[3]:Math.max(+p[3],+p[4]-2));return p.join(',');}));

 /* ---- other leagues: nudge clubs that are rated far from their real 2026-27 form (league tables, autumn 2026).
    + = playing above their squad ratings, - = struggling. Same idea as the Man United fix, but smaller. ---- */
 var FORM={
  /* La Liga */ 'Barcelona':1,'Real Madrid':-1,'Real Betis':1,'Sevilla':1,'Alaves':1,'Deportivo':1,'Celta Vigo':-1,'Valencia':-1,
  /* Bundesliga */ 'Borussia Dortmund':1,'SC Freiburg':1,'Werder Bremen':1,'Elversberg':2,"Borussia M'gladbach":-2,'Schalke 04':-1,'Union Berlin':-1,
  /* Serie A */ 'Lazio':2,'Como':1,'Frosinone':1,'Torino':1,'Cagliari':1,'Napoli':-1,'Fiorentina':-2,'Parma':-1,'Udinese':-1,
  /* Ligue 1 (early table, so only small changes) */ 'Monaco':1,'Lyon':1,'Paris FC':1,'Marseille':-1
 };
 Object.keys(FORM).forEach(function(c){var d=FORM[c];if(!STARS[c])return;save(c,rows(c).map(function(r){var p=r.split(','),age=+p[1];
  p[3]=String(+p[3]+d);p[4]=String(d>0?Math.min(95,+p[4]+d):(age>29?Math.min(+p[4],+p[3]):Math.max(+p[3],+p[4]+d)));return p.join(',');}));});

 /* ---- prime-age players were given no room to grow (pot = ovr): give everyone 29 or under a small minimum (players grow until 29) ---- */
 function minGap(age){return age<=19?8:age<=21?6:age<=23?5:age<=25?4:age<=27?3:age<=29?2:0;}
 Object.keys(STARS).forEach(function(c){save(c,rows(c).map(function(r){var p=r.split(','),age=+p[1],ov=+p[3],pot=+p[4],g=minGap(age);
  if(g&&pot<ov+g){p[4]=String(Math.min(95,ov+g));}return p.join(',');}));});
})();

/* ---- staff, facilities and starting scouts for elite clubs (1-5 stars). Applied in initFinance / newGame.
   st = head coach, physio, assistant, youth coach; fac = training ground and academy; sc = starting scouts' ability. ---- */
var CLUB_INFRA={
 'Tottenham':{st:5,fac:5,sc:[5,5,4]},
 'Arsenal':{st:5,fac:5,sc:[5,4,4]},'Man City':{st:5,fac:5,sc:[5,5,4]},'Liverpool':{st:5,fac:5,sc:[5,4,4]},
 'Chelsea':{st:5,fac:5,sc:[5,4,4]},'Man United':{st:4,fac:5,sc:[4,4,4]},'Newcastle':{st:4,fac:4,sc:[4,4,3]},'Aston Villa':{st:4,fac:4,sc:[4,4,3]},
 'Real Madrid':{st:5,fac:5,sc:[5,5,4]},'Barcelona':{st:5,fac:5,sc:[5,5,4]},'Atletico Madrid':{st:5,fac:5,sc:[4,4,4]},
 'Bayern Munich':{st:5,fac:5,sc:[5,5,4]},'Borussia Dortmund':{st:4,fac:5,sc:[5,4,4]},'Bayer Leverkusen':{st:4,fac:5,sc:[4,4,4]},'RB Leipzig':{st:4,fac:5,sc:[5,4,4]},
 'Paris Saint-Germain':{st:5,fac:5,sc:[5,5,4]},'Inter':{st:5,fac:4,sc:[4,4,4]},'Juventus':{st:4,fac:5,sc:[4,4,4]},'AC Milan':{st:4,fac:4,sc:[4,4,4]},'Napoli':{st:4,fac:4,sc:[4,4,3]},
 'Benfica':{st:4,fac:5,sc:[5,4,4]},'Porto':{st:4,fac:4,sc:[4,4,4]},'Sporting CP':{st:4,fac:5,sc:[4,4,4]},'Ajax':{st:4,fac:5,sc:[4,4,4]},'PSV':{st:4,fac:4,sc:[4,4,3]}
};

/* ---- free agents: generated players of all levels plus "legend regens" (young players named after retired greats).
   Called from newGame while the world's random generator is still the room's seeded one, so every friend in an
   online room gets the same free agents. AI clubs can sign them too. ---- */
var LEGEND_REGENS=[ /* name, position */
 ['Thierry Henry','ST'],['Zinedine Zidane','CAM'],['Ronaldinho','LW'],['Paolo Maldini','CB'],['Ledley King','CB'],['Gareth Bale','RW'],
 ['Kaka','CAM'],['Andrea Pirlo','CM'],['Xavi Hernandez','CM'],['Andres Iniesta','CM'],['Steven Gerrard','CM'],['Frank Lampard','CAM'],
 ['Wayne Rooney','ST'],['Didier Drogba','ST'],['Fernando Torres','ST'],['Rio Ferdinand','CB'],['Patrick Vieira','CDM'],['Dennis Bergkamp','CAM'],
 ['Ronaldo Nazario','ST'],['Gianluigi Buffon','GK'],['Iker Casillas','GK'],['Glenn Hoddle','CAM'],['Paul Gascoigne','CM'],['Jurgen Klinsmann','ST'],
 ['Roberto Carlos','LB'],['Cafu','RB'],['Carles Puyol','CB'],['Arjen Robben','RW'],['Zlatan Ibrahimovic','ST'],['Claude Makelele','CDM']
];
function seedFreeAgents(){
 var lg='ENG2',pool=['en','es','de','it','fr','pt','nl','br','ar'],POSL=['GK','CB','CB','LB','RB','CDM','CM','CM','CAM','LW','RW','ST','ST'];
 for(var i=0;i<140;i++){ /* journeymen to near-internationals: mostly 58-72, a few up to ~80 */
  var tier=R(),base=tier<0.5?62:tier<0.8?68:tier<0.95?73:78,pos=pick(POSL);
  var o=genPlayerAt(base,pos,{starter:true,pool:pick(pool),lg:lg});
  o.age=ri(18,34);var a=o.age;o.pot=Math.max(o.ovr,Math.round(o.ovr+(a<=21?4+R()*10:a<=25?1+R()*5:a<=29?R()*3:0)));
  o.club=null;o.lg=lg;G.fa.push(mkP(o).id);
 }
 if(G.set&&G.set.regens)LEGEND_REGENS.forEach(function(l){   /* only when chosen in the world settings (worldset.js) */
  var age=ri(16,18),ov=Math.round(60+R()*9+(age-16)*2),pot=Math.round(86+R()*8);
  var p=mkP({nm:l[0],age:age,pos:l[1],ovr:ov,pot:pot,fl:'A',club:null,lg:lg});p.regen=1;G.fa.push(p.id);
 });
}

/* ---- preferred formations (otherwise a club's shape is random) ---- */
var CLUB_FM={'Tottenham':'4-2-3-1',
 'Arsenal':'4-3-3','Man City':'4-2-3-1','Liverpool':'4-2-3-1','Chelsea':'4-2-3-1','Newcastle':'4-3-3','Aston Villa':'4-2-3-1','Brighton':'4-2-3-1','Crystal Palace':'3-4-2-1',
 'Real Madrid':'4-3-3','Barcelona':'4-2-3-1','Atletico Madrid':'4-4-2','Athletic Club':'4-2-3-1','Villarreal':'4-4-2','Real Sociedad':'4-3-3',
 'Bayern Munich':'4-2-3-1','Borussia Dortmund':'3-4-2-1','Bayer Leverkusen':'3-4-2-1','SC Freiburg':'4-2-3-1',
 'Inter':'3-5-2','Juventus':'3-4-2-1','AC Milan':'3-5-2','Atalanta':'3-4-2-1','Roma':'3-4-2-1','Lazio':'4-3-3','Como':'4-2-3-1','Bologna':'4-2-3-1',
 'Paris Saint-Germain':'4-3-3','Ajax':'4-3-3','PSV':'4-3-3','Feyenoord':'4-3-3','Galatasaray':'4-2-3-1','Celtic':'4-3-3'};

/* ---- secondary positions: "POS:penalty" (0 = as good as his main position, 2-3 = very comfortable, 4-5 = can do a job).
   Without an entry a player uses the general position table (e.g. a CM at CB loses 12). ---- */
var ALT_POS={
 /* Tottenham */
 'Archie Gray':'CDM:0,CB:2,RB:2,LB:4','Micky van de Ven':'LB:3','Ben Davies':'LB:0','Pedro Porro':'RW:3','Destiny Udogie':'LW:4',
 'Tosin Adarabioyo':'RB:4','Marcos Senesi':'LB:3','Rodrigo Bentancur':'CDM:0','Conor Gallagher':'CDM:1','Sandro Tonali':'CDM:0',
 'Lucas Bergvall':'CAM:1','Mateus Fernandes':'CDM:1','James Maddison':'CM:2','Dejan Kulusevski':'RW:0,CM:3','Xavi Simons':'LW:1,ST:3',
 'Mohammed Kudus':'CAM:1,CM:4','Savinho':'LW:1','Wilson Odobert':'RW:1','Mathys Tel':'LW:1','Omar Marmoush':'LW:2','Richarlison':'LW:3',
 'Andrew Robertson':'CB:5',"Jun'ai Byfield":'RB:4','Junai Byfield':'RB:4','Luca Williams-Barnett':'CAM:1,RW:2',
 /* Arsenal */
 'Ben White':'CB:1','Jurrien Timber':'CB:1,LB:2','Riccardo Calafiori':'CB:1','Myles Lewis-Skelly':'CDM:3,CM:3','Piero Hincapie':'CB:1',
 'Declan Rice':'CM:0,CB:5','Kai Havertz':'CAM:2','Mikel Merino':'CDM:1,ST:4','Bukayo Saka':'LW:3','Eberechi Eze':'LW:1',
 'Martin Odegaard':'CM:2','Martin Zubimendi':'CM:1','Max Dowman':'RW:1','Ezri Konsa':'RB:2',
 /* Man City */
 'Josko Gvardiol':'LB:0','Rico Lewis':'CM:2,CDM:2','Nico O\'Reilly':'CM:3','Matheus Nunes':'CM:1','Phil Foden':'LW:1,CM:2','Abdukodir Khusanov':'RB:3',
 'Rayan Cherki':'RW:1','Bernardo Silva':'CM:1,RW:1',
 /* Liverpool */
 'Dominik Szoboszlai':'CM:0,RB:5','Ryan Gravenberch':'CDM:0','Alexis Mac Allister':'CDM:0','Cody Gakpo':'ST:2','Jeremie Frimpong':'RW:2',
 'Joe Gomez':'RB:1,LB:2','Florian Wirtz':'LW:2','Conor Bradley':'RW:4',
 /* Chelsea */
 'Reece James':'CDM:2,CB:4','Moises Caicedo':'CM:0,RB:4','Levi Colwill':'LB:2','Jorrel Hato':'LB:0','Cole Palmer':'RW:1','Pedro Neto':'LW:0',
 'Malo Gusto':'RW:5','Enzo Fernandez':'CAM:2,CDM:2',
 /* Man United */
 'Diogo Dalot':'LB:2','Noussair Mazraoui':'LB:2','Lisandro Martinez':'LB:4','Kobbie Mainoo':'CDM:1,CAM:3','Amad Diallo':'RB:4',
 'Mason Mount':'CM:1','Matheus Cunha':'ST:2,CAM:1','Bryan Mbeumo':'ST:3',
 /* elsewhere */
 'Joshua Kimmich':'RB:1,CM:0','Joao Cancelo':'LB:0,RW:4','Achraf Hakimi':'RW:4','Rodri':'CM:0,CB:4','Alessandro Bastoni':'LB:3',
 'Marcos Llorente':'RB:0,RW:2','Federico Valverde':'CM:0,RB:3,RW:2','Aurelien Tchouameni':'CB:3','Eduardo Camavinga':'CM:0,LB:3',
 'Jamal Musiala':'LW:2','Jude Bellingham':'CM:0','Pedri':'CAM:1','Raphinha':'RW:0,CAM:3','Lamine Yamal':'CAM:3','Vitinha':'CDM:0',
 'Joao Neves':'CDM:0','Warren Zaire-Emery':'RB:3','Ousmane Dembele':'ST:2','Kylian Mbappe':'LW:0','Rafael Leao':'ST:3','Frenkie de Jong':'CDM:0,CB:4',
 'Jules Kounde':'CB:0','Nuno Mendes':'LW:4','Theo Hernandez':'LW:4','Bruno Guimaraes':'CDM:0','Elliot Anderson':'CDM:1,CAM:2',
 /* Bundesliga */
 'Konrad Laimer':'CDM:1,CM:2,LB:2','Aleksandar Pavlovic':'CDM:0','Michael Olise':'CAM:2,LW:3','Serge Gnabry':'LW:1,CAM:3','Alphonso Davies':'LW:4',
 'Josip Stanisic':'CB:1,LB:2','Luis Diaz':'ST:3,RW:2','Felix Nmecha':'CDM:1,CAM:3','Julian Ryerson':'LB:1','Ramy Bensebaini':'CB:2','Marcel Sabitzer':'CDM:1,CAM:3',
 /* La Liga */
 'Arda Guler':'CM:2,RW:2','Trent Alexander-Arnold':'CM:4','Vinicius Junior':'ST:3','Rodrygo':'LW:1,ST:3','Brahim Diaz':'RW:1,LW:2',
 'Fermin Lopez':'CM:1,LW:3','Dani Olmo':'CM:2,LW:2','Gavi':'CAM:2,CDM:3','Eric Garcia':'RB:2,CDM:2','Alejandro Balde':'LW:4','Karim Adeyemi':'ST:2,RW:1',
 'Koke':'CDM:0','Pablo Barrios':'CDM:1,CAM:3','Giuliano Simeone':'RB:3','Julian Alvarez':'CAM:3','Alejandro Grimaldo':'LW:3','Morten Hjulmand':'CM:1',
 'Denzel Dumfries':'RW:3','Marc Casado':'CM:1','Nico Williams':'RW:1','Mikel Oyarzabal':'LW:1,CAM:3','Dani Ceballos':'CAM:2',
 /* Serie A */
 'Federico Dimarco':'LW:3,CB:4','Nicolo Barella':'CDM:2,CAM:3','Henrikh Mkhitaryan':'CAM:1','Hakan Calhanoglu':'CDM:0','Carlos Augusto':'CB:2,LW:4',
 'Scott McTominay':'CAM:1,CDM:2','Giovanni Di Lorenzo':'CB:2','Matteo Politano':'RB:4','Frank Anguissa':'CDM:0','Kevin De Bruyne':'CM:1',
 'Weston McKennie':'RB:3,CAM:2,RW:4','Andrea Cambiaso':'RB:0,LW:4','Teun Koopmeiners':'CAM:0,CDM:2','Kenan Yildiz':'CAM:2,ST:3','Manuel Locatelli':'CDM:0',
 'Pierre Kalulu':'RB:1','Ruben Loftus-Cheek':'CAM:1','Christian Pulisic':'CAM:2,LW:1','Luka Modric':'CDM:2,CAM:2','Alexis Saelemaekers':'RB:2,LW:2',
 'Kenneth Taylor':'CAM:2',
 /* Ligue 1 and elsewhere */
 'Fabian Ruiz':'CDM:2','Desire Doue':'CAM:1,LW:1','Khvicha Kvaratskhelia':'CAM:4','Lucas Beraldo':'LB:3,CDM:4','Bradley Barcola':'ST:3,RW:2',
 'Fredrik Aursnes':'RB:1,CDM:1,LB:3','Gabriel Sara':'CM:1','Leroy Sane':'LW:1,CAM:3','Federico Chiesa':'LW:1,ST:3','Joao Felix':'ST:2,LW:2','Julian Brandt':'CM:3,LW:3'
};
