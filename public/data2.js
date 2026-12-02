/* ============ DATA 2: 2026-27 squads patch (summer 2026 window + 2026-27 league membership) ============
   Applied once at load, before the world is built. Edits LEAGUES club lists and the STARS tables.
   Ratings for newly-added players are approximate FC-style values. */
var FA_STARS=[];
(function(){
 function norm(s){return String(s).replace(/\u00f8/g,'o').replace(/\u00d8/g,'O').replace(/\u0111/g,'d').replace(/\u0142/g,'l').replace(/\u0131/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
 function L(id){for(var i=0;i<LEAGUES.length;i++)if(LEAGUES[i].id===id)return LEAGUES[i];}
 function setList(id,s){L(id).cl=s;}
 function swap(id,outs,ins){var l=L(id),a=l.cl.split(',').filter(function(x){return outs.indexOf(x)<0;});l.cl=a.concat(ins).join(',');}
 /* ---- 2026-27 league membership ---- */
 swap('ENG1',['West Ham','Wolves','Burnley'],['Coventry','Ipswich','Hull City']);
 setList('ENG2','West Ham,Wolves,Burnley,Southampton,Sheffield United,Norwich,Middlesbrough,Watford,Stoke City,Birmingham City,Blackburn,Swansea,West Brom,Derby County,Bristol City,QPR,Millwall,Portsmouth,Wrexham,Preston,Charlton,Cardiff,Bolton,Lincoln');
 setList('ENG3','Leicester,Sheffield Wednesday,Luton,Oxford United,Huddersfield,Wigan,Barnsley,Stockport,Plymouth,Reading,Peterborough,Blackpool,Bradford,Notts County,MK Dons,Mansfield,Leyton Orient,Wycombe,Doncaster,Burton,Bromley,Cambridge,AFC Wimbledon,Stevenage');
 setList('ENG4','Rotherham,Port Vale,Exeter,Northampton,Chesterfield,Walsall,Grimsby,Bristol Rovers,Crewe,Gillingham,Swindon,Colchester,Tranmere,Salford,Barnet,Cheltenham,Oldham,Rochdale,Newport,Shrewsbury,Crawley,Fleetwood,Accrington,York');
 swap('ESP1',['Girona','Mallorca','Real Oviedo'],['Racing Santander','Deportivo','Malaga']);
 swap('ESP2',['Racing Santander','Deportivo','Malaga'],['Girona','Mallorca','Real Oviedo']);
 swap('GER1',['St. Pauli','Heidenheim','Wolfsburg'],['Schalke 04','Paderborn','Elversberg']);
 swap('GER2',['Schalke 04','Paderborn','Elversberg'],['St. Pauli','Heidenheim','Wolfsburg']);
 swap('ITA1',['Pisa','Cremonese','Hellas Verona'],['Venezia','Frosinone','Monza']);
 swap('ITA2',['Venezia','Frosinone','Monza'],['Pisa','Cremonese','Hellas Verona']);
 swap('FRA1',['Metz','Nantes'],['Le Mans','Troyes']);
 setList('FRA2',L('FRA2').cl.split(',').filter(function(x){return x!=='Troyes'&&x!=='Bastia';}).concat(['Metz','Nantes']).join(','));
 /* ---- new / updated players: name -> "age,POS,ovr,pot[,flags]" ---- */
 var NEWP={
 'Piero Hincapie':'24,LB,80,84','Illan Meslier':'26,GK,76,77','Jakub Kiwior':'26,CB,77,78','Karl Hein':'24,GK,75,79','Gabriel Jesus':'29,ST,80,80',
 'Johan Manzambi':'20,CM,75,84','Zion Suzuki':'24,GK,77,81','Nicolas Jackson':'25,ST,79,82','Taylor Harwood-Bellis':'24,CB,76,79','Enzo Barrenechea':'25,CM,75,77',
 'Alvaro Rodriguez':'21,ST,71,78','Antonio Silva':'22,CB,79,85','Juanlu Sanchez':'22,RB,75,80','Hamed Traore':'26,RW,74,75','Jannik Schuster':'25,CB,73,75',
 'Mamadou Sangare':'27,CM,74,74','El Hadji Malick Diouf':'22,LB,76,82','Jordan Henderson':'36,CM,76,76','Ethan Pinnock':'32,CB,74,74','Costinha':'20,CM,70,78',
 'Zadok Yohanna':'19,ST,65,77','Rodrigo Rego':'22,CM,71,77','Michael Svoboda':'26,CB,74,76','Luka Vuskovic':'19,CB,80,90','Promise David':'24,ST,74,78',
 'Jaouen Hadjam':'21,LB,72,78','Chema Andres':'20,CB,72,80','Diego Coppola':'22,CB,72,76','Danny Welbeck':'35,ST,74,74','Carl Rushworth':'25,GK,72,75',
 'Facundo Buonanotte':'21,CAM,73,78','Igor Julio':'28,CB,73,74','Denner':'19,RW,66,78','Emmanuel Emegha':'23,ST,77,82','Marco Palestra':'21,RB,76,85',
 'Valentin Barco':'22,LB,74,80','Pep Chavarria':'19,LB,62,76','Tyrique George':'20,LW,70,80','Trevoh Chalobah':'27,CB,78,79','Benoit Badiashile':'25,CB,78,80',
 'Filip Jorgensen':'24,GK,74,77','Marc Guiu':'20,ST,74,82','Mykhailo Mudryk':'25,LW,78,80','Tosin Adarabioyo':'29,CB,77,77','Dario Essugo':'21,CM,72,80',
 'Axel Disasi':'28,CB,77,77','Aurele Amenda':'21,CB,74,80','Frank Onyeka':'29,CM,73,73','Caleb Yirenkyi':'20,CM,68,76','Gustavo Hamer':'29,CM,72,72',
 'Sidiki Cherif':'19,ST,68,76','Oscar Mingueza':'27,CB,78,78','Takehiro Tomiyasu':'27,RB,75,75','Dwight McNeil':'27,LW,74,74','Ben Chilwell':'29,LB,74,74',
 'Merlin Rohl':'24,CM,75,79','Hayden Hackney':'24,CM,74,77','Ainsley Maitland-Niles':'29,CM,70,70','Beto':'28,ST,76,76','Nathan Patterson':'25,RB,73,75',
 'Issa Diop':'29,CB,73,73','Jonah Kusi-Asare':'19,ST,70,82','Cesar Palacios':'19,CM,70,80','Shea Charles':'22,CM,73,78','David Affengruber':'25,CB,75,77',
 'Matt Targett':'31,LB,70,70','Hidemasa Morita':'31,CM,72,72','Konstantinos Tzolakis':'24,GK,70,74','Mohamed-Ali Cho':'22,RW,70,74','Ilyas Ansah':'20,ST,64,74',
 'Brooke Norton-Cuffy':'22,RB,70,74','Lucas Gourna-Douath':'22,CM,70,74','Chuba Akpom':'30,ST,72,72','Cedric Kipre':'29,CB,72,72','Abdul Fatawu':'22,LW,73,77',
 'Julio Enciso':'22,CAM,71,77','Tarik Muharemovic':'23,CB,77,81','James Trafford':'23,GK,79,82','Nico Elvedi':'29,CB,76,76','Michael Zetterer':'30,GK,74,74',
 'Karl Darlow':'36,GK,66,66','Victor Munoz':'22,RW,70,77','Andrew Robertson':'32,LB,79,79','Stefan Bajcetic':'22,CM,70,78','Harvey Elliott':'23,CAM,76,80',
 'John Stones':'32,CB,83,83','Nathan Ake':'31,CB,79,79','Savio':'22,RW,81,87','Claudio Echeverri':'20,CAM,77,86','Andre Onana':'30,GK,79,79',
 'Altay Bayindir':'28,GK,73,74','Ewen Jaouen':'21,CM,70,77','Bazoumana Toure':'20,RW,74,82','Sean Steur':'22,CM,72,78','Aladji Bamba':'22,CM,70,76',
 'Lukas Hornicek':'24,GK,75,79','Amar Dedic':'27,RB,75,76','Kevin Danso':'27,CB,77,77','Anthony Patterson':'25,GK,74,75','Alejo Veliz':'23,ST,68,72',
 'Radu Dragusin':'24,CB,76,80','Manor Solomon':'27,LW,75,75','Djed Spence':'26,RB,77,79','Souza':'19,CM,68,78','Ashley Phillips':'21,CB,72,79',
 'Mathys Tel':'21,ST,76,84','Joel Piroe':'27,ST,74,74','Sebastiaan Bornauw':'27,CB,77,77','Carlos Espi':'20,ST,73,82','Mario Martin':'21,CM,70,75',
 'Jesse Bisiwu':'19,RW,68,80','Diego Moreira':'21,RW,72,79','Randal Kolo Muani':'27,ST,78,78','Kerim Alajbegovic':'19,LW,71,80','Jhon Lucumi':'28,CB,77,77',
 'Alisson Santos':'21,RW,78,83','Konstantinos Koulierakis':'22,CB,76,80','Christ Inao Oulai':'21,CM,70,76','Arthur Atta':'23,CM,74,78','Mateo Pellegrino':'25,ST,76,78',
 'Alessandro Circati':'24,CB,74,78','Issa Doumbia':'23,CM,72,78','Miguel Gutierrez':'25,LB,77,79','Afonso Moreira':'21,RW,76,83','Guela Doue':'20,RW,78,86',
 'Matej Kovar':'26,GK,75,77','Joey Veerman':'27,CM,79,79','Joane Gadou':'20,CM,66,78','Konstantinos Karetsas':'19,CAM,74,84','Julien Duranville':'20,LW,72,80',
 'Salih Ozcan':'28,CM,77,77','Ko Itakura':'29,CB,77,77','Noel Aseko':'21,CM,68,76','Patson Daka':'27,ST,74,74','Terem Moffi':'27,ST,75,75',
 'Rocco Reitz':'24,CM,77,80','Neil El Aynaoui':'25,CM,79,80','Maximilian Wober':'28,CB,75,75','Felix Uduokhai':'29,CB,74,74','Michel Aebischer':'29,CM,74,74',
 'Leo Sauer':'20,RW,74,82','Grischa Promel':'30,CM,73,73','Bilal El Khannouss':'22,CAM,77,81','Keisuke Goto':'26,CM,74,75','Eric Martel':'24,CM,75,77',
 'Tom Krauss':'25,CM,73,74','Matthis Abline':'23,ST,73,77','Franjo Ivanovic':'22,ST,75,80','Thorgan Hazard':'33,LW,74,74','Eliezer Mayenda':'20,ST,73,80',
 'Mads Bidstrup':'25,CM,75,77','Elye Wahi':'23,ST,77,80','Laurent Abergel':'33,CM,72,72',
 /* players on the 2026-27 Spurs registered list who were not in the base data */
 'Antonin Kinsky':'23,GK,77,83','Dejan Kulusevski':'26,CAM,82,82','Rodrigo Bentancur':'29,CM,78,78','Brandon Austin':'27,GK,66,66','Jacob Knightbridge':'19,CM,58,71'
 };
 /* ---- moves: "Name>Club" (FREE = free agent pool, RET = retired, X = to a club not in the game) ---- */
 var MOVES=[
 'Bruno Guimaraes>Arsenal','Piero Hincapie>Arsenal','Illan Meslier>Arsenal','Christos Tzolis>Arsenal','Ezri Konsa>Arsenal','Jakub Kiwior>Porto','Karl Hein>Werder Bremen','Leandro Trossard>Besiktas','Christian Norgaard>Everton','Reiss Nelson>FREE','Fabio Vieira>Hamburger SV','Gabriel Jesus>Barcelona','Ethan Nwaneri>Borussia Dortmund',
 'Alejandro Garnacho>Aston Villa','Joao Gomes>Aston Villa','Johan Manzambi>Aston Villa','Matteo Ruggeri>Aston Villa','Zion Suzuki>Aston Villa','Aaron Wan-Bissaka>Aston Villa','Nicolas Jackson>Aston Villa','Leon Goretzka>Aston Villa','Ibrahim Mbaye>Aston Villa','Taylor Harwood-Bellis>Aston Villa','Donyell Malen>Roma','Enzo Barrenechea>Benfica','Youri Tielemans>Man United','Morgan Rogers>Chelsea','Lucas Digne>Paris Saint-Germain','Evann Guessand>Crystal Palace','Ollie Watkins>Al-Hilal','Emiliano Martinez>Chelsea',
 'Alvaro Rodriguez>Bournemouth','Antonio Silva>Bournemouth','Juanlu Sanchez>Bournemouth','Michele Di Gregorio>Bournemouth','Hamed Traore>Marseille','Luis Sinisterra>X','Marcos Senesi>Tottenham','Jannik Schuster>Brentford','Jaidon Anthony>Brentford','Callum Wilson>Brentford','Mamadou Sangare>Brentford','El Hadji Malick Diouf>Brentford','Jordan Henderson>Chelsea','Ethan Pinnock>Coventry',
 'Costinha>Brighton','Zadok Yohanna>Brighton','Pascal Struijk>Brighton','Rodrigo Rego>Brighton','Michael Svoboda>Brighton','Luka Vuskovic>Brighton','Promise David>Brighton','Jaouen Hadjam>Brighton','Chema Andres>Brighton','Jan Paul van Hecke>Tottenham','Solly March>FREE','Adam Webster>FREE','James Milner>RET','Joel Veltman>FREE','Brajan Gruda>RB Leipzig','Diego Coppola>Paris FC','Danny Welbeck>Chelsea','Carl Rushworth>Coventry','Facundo Buonanotte>Elche','Igor Julio>Burnley',
 'Carlos Baleba>Man United','Geovany Quenda>Chelsea','Denner>Chelsea','Emmanuel Emegha>Chelsea','Marco Palestra>Chelsea','Maxence Lacroix>Chelsea','Valentin Barco>Chelsea','Pep Chavarria>Chelsea','Marc Cucurella>Real Madrid','Tyrique George>Everton','Andrey Santos>Man United','Trevoh Chalobah>Como','Benoit Badiashile>Napoli','Filip Jorgensen>Strasbourg','Liam Delap>Nottingham Forest','Mamadou Sarr>Real Sociedad','Marc Guiu>RB Leipzig','Robert Sanchez>Como','Mykhailo Mudryk>Tottenham','Tosin Adarabioyo>Tottenham','Enzo Fernandez>Man City','Dario Essugo>Strasbourg',
 'Axel Disasi>Crystal Palace','Aurele Amenda>Coventry','Loum Tchaouna>Coventry','Frank Onyeka>Coventry','Caleb Yirenkyi>Coventry','Gustavo Hamer>Coventry','Taiwo Awoniyi>Coventry','Sidiki Cherif>Coventry','Oscar Mingueza>Crystal Palace','Takehiro Tomiyasu>Crystal Palace','Dwight McNeil>Crystal Palace','Ben Chilwell>Crystal Palace','Daniel Munoz>Nottingham Forest','Brennan Johnson>Everton','Nathaniel Clyne>FREE','Merlin Rohl>Everton','Hayden Hackney>Everton','Jack Grealish>Everton','Ainsley Maitland-Niles>Everton','Seamus Coleman>FREE','Idrissa Gueye>FREE','Beto>Fiorentina','Iliman Ndiaye>Man City','Nathan Patterson>Torino',
 'Tim Iroegbunam>Hull City','Raul Jimenez>Wolves','Harry Wilson>Leeds','Issa Diop>Ipswich','Sasa Lukic>Ipswich','Jonah Kusi-Asare>Fulham','Gonzalo Garcia>Fulham','Cesar Palacios>Fulham','Shea Charles>Fulham','Hugo Larsson>Fulham','David Affengruber>Fulham','Jack Butland>Hull City','Matt Targett>Hull City','Hidemasa Morita>Hull City','Konstantinos Tzolakis>Hull City','Mohamed-Ali Cho>Hull City','Ilyas Ansah>Hull City','Brooke Norton-Cuffy>Hull City','Lucas Gourna-Douath>Hull City',
 'Chuba Akpom>Ipswich','Cedric Kipre>Ipswich','Abdul Fatawu>Ipswich','Daizen Maeda>Ipswich','Julio Enciso>Ipswich','Exequiel Palacios>Ipswich','Zian Flemming>Ipswich','Tarik Muharemovic>Leeds','James Trafford>Leeds','Nico Elvedi>Leeds','Michael Zetterer>Leeds','Jean-Matteo Bahoya>Leeds','Karl Darlow>Man United','Jeremy Jacquet>Liverpool','Victor Munoz>Liverpool','Ronald Araujo>Liverpool','Bradley Barcola>Liverpool','Mohamed Salah>Trabzonspor','Andrew Robertson>Tottenham','Rhys Williams>FREE','Ibrahima Konate>Real Madrid','Curtis Jones>Inter','Stefan Bajcetic>Celta Vigo','Harvey Elliott>Valencia',
 'Elliot Anderson>Man City','Gerónimo Rulli>Man City','Geronimo Rulli>Man City','Ayyoub Bouaddi>Man City','Manuel Akanji>Inter','Bernardo Silva>Real Madrid','John Stones>Inter','Nathan Ake>Fenerbahce','Rodri>Barcelona','Tijjani Reijnders>Al-Qadsiah','Savio>Tottenham','Omar Marmoush>Tottenham','Nico Gonzalez>Newcastle','Claudio Echeverri>Benfica','Andre Onana>Trabzonspor','Rasmus Hojlund>Napoli','Casemiro>Inter Miami','Tyrell Malacia>FREE','Jadon Sancho>FREE','Altay Bayindir>Celta Vigo',
 'Ewen Jaouen>Newcastle','Bazoumana Toure>Newcastle','Sean Steur>Newcastle','Aladji Bamba>Newcastle','Lukas Hornicek>Newcastle','Amar Dedic>Newcastle','Anthony Gordon>Barcelona','Kieran Trippier>Wolves','Sandro Tonali>Tottenham','Nick Woltemade>Juventus','Xaver Schlager>Nottingham Forest','Ousmane Diomande>Nottingham Forest','Willy Boly>FREE','Stefan Ortega>FREE','Angus Gunn>FREE','Omari Hutchinson>AC Milan','Thomas Meunier>Sunderland','Malick Fofana>Sunderland','Kevin Danso>Sunderland','Dan Neil>FREE','Bertrand Traore>FREE','Anthony Patterson>Wrexham',
 'Mateus Fernandes>Tottenham','Martin Dubravka>Tottenham','Yves Bissouma>FREE','Alejo Veliz>Bahia','Radu Dragusin>Fiorentina','Manor Solomon>West Ham','Cristian Romero>Atletico Madrid','Djed Spence>Inter','Guglielmo Vicario>Juventus','Pape Matar Sarr>Juventus','Mikey Moore>FC Koln','Souza>Porto','Jamie Donley>Luton','Ashley Phillips>Middlesbrough','Mathys Tel>Tottenham','Joel Piroe>West Ham','Largie Ramazani>Burnley','Sebastiaan Bornauw>Hamburger SV','Wilfried Gnonto>Fiorentina',
 'Denzel Dumfries>Real Madrid','Carlos Espi>Real Madrid','Yan Diomande>Real Madrid','Dani Carvajal>FREE','David Alaba>FREE','Mario Martin>Getafe','Franco Mastantuono>Fiorentina','Karim Adeyemi>Barcelona','Jesse Bisiwu>Barcelona','Robert Lewandowski>FREE','Inaki Pena>X','Ansu Fati>Monaco','Ferran Torres>Paris Saint-Germain','Alejandro Grimaldo>Atletico Madrid',
 'Goncalo Ramos>AC Milan','Diego Moreira>AC Milan','Mario Gila>AC Milan','Rafael Leao>Galatasaray','Lois Openda>Juventus','Randal Kolo Muani>Juventus','Kerim Alajbegovic>Juventus','Jhon Lucumi>Juventus','Aleksandar Stankovic>Inter','Alisson Santos>Napoli','Santiago Castro>Roma','Rodrigo Mora>Roma','Konstantinos Koulierakis>Roma','Christ Inao Oulai>Fiorentina','Arthur Atta>Fiorentina','Mateo Pellegrino>Fiorentina','Alessandro Circati>Benfica','Issa Doumbia>Sporting CP',
 'Ismael Saibari>Bayern Munich','Nathaniel Brown>Bayern Munich','Alexander Nubel>Besiktas','Joao Palhinha>Benfica','Moussa Diaby>Bayer Leverkusen','Facundo Medina>Bayer Leverkusen','Miguel Gutierrez>Bayer Leverkusen','Afonso Moreira>Bayer Leverkusen','Guela Doue>Bayer Leverkusen','Matej Kovar>PSV','Joey Veerman>Borussia Dortmund','Joane Gadou>Borussia Dortmund','Konstantinos Karetsas>Borussia Dortmund','Julian Brandt>Ajax','Julien Duranville>Lyon','Salih Ozcan>Besiktas','Niklas Sule>RET','Ko Itakura>Borussia M\'gladbach','Nicolas Kuhn>Borussia M\'gladbach','Ellyes Skhiri>FC Koln','Raphael Onyedika>Eintracht Frankfurt','Noel Aseko>Eintracht Frankfurt','Patson Daka>Hamburger SV','Terem Moffi>Hamburger SV','Christopher Nkunku>RB Leipzig','Maxime Esteve>RB Leipzig','Rocco Reitz>RB Leipzig','Neil El Aynaoui>RB Leipzig','Hwang Hee-chan>Schalke 04','Robin Gosens>Schalke 04','Maximilian Wober>Schalke 04','Felix Uduokhai>Union Berlin','Michel Aebischer>Union Berlin','Leo Sauer>VfB Stuttgart','Grischa Promel>VfB Stuttgart','Bilal El Khannouss>VfB Stuttgart','Niclas Fullkrug>Werder Bremen','Keisuke Goto>SC Freiburg','Eric Martel>Mainz 05','Tom Krauss>Mainz 05',
 'Maghnes Akliouche>Paris Saint-Germain','Mika Godts>Paris Saint-Germain','Matthis Abline>Monaco','Franjo Ivanovic>Lens','Thorgan Hazard>Lens','Allan Saint-Maximin>FREE','Pierre-Emerick Aubameyang>X','Mason Greenwood>X','Timothy Weah>Marseille','Benjamin Pavard>X','Endrick>Real Madrid','Eliezer Mayenda>Rennes','Mads Bidstrup>Lyon','Aissa Mandi>FREE','Chancel Mbemba>FREE','Elye Wahi>Nice','Laurent Abergel>Nice',
 /* earlier window (Jan 2026) + Spurs registered squad corrections */
 'Antoine Semenyo>Man City','Marc Guehi>Man City','Conor Gallagher>Tottenham','Antonin Kinsky>Tottenham','Dejan Kulusevski>Tottenham','Rodrigo Bentancur>Tottenham','Brandon Austin>Tottenham','Jacob Knightbridge>Tottenham','Richarlison>X'
 ];
 /* ---- build club -> rows ---- */
 var T={};Object.keys(STARS).forEach(function(c){T[c]=STARS[c].split(';').filter(Boolean);});
 var where={};function reindex(){where={};Object.keys(T).forEach(function(c){T[c].forEach(function(r,i){where[norm(r.split(',')[0])]=c;});});}
 reindex();
 var alias={'savio':'savinho'};
 var clubsIn={};LEAGUES.forEach(function(l){l.cl.split(',').forEach(function(n){clubsIn[n]=1;});});
 MOVES.forEach(function(mv){
  var k=mv.lastIndexOf('>'),nm=mv.slice(0,k),dest=mv.slice(k+1),key=norm(nm);key=alias[key]||key;
  var from=where[key],row=null;
  if(from){var ix=-1;T[from].forEach(function(r,i){if(norm(r.split(',')[0])===key)ix=i;});row=T[from].splice(ix,1)[0];}
  else{var np=NEWP[nm]||null;if(!np){Object.keys(NEWP).forEach(function(z){if(norm(z)===key)np=NEWP[z];});}if(!np)return;row=NEWP_NAME(nm,key)+','+np;}
  if(dest==='RET'||dest==='X')return;
  if(dest==='FREE'){FA_STARS.push(row);return;}
  if(!clubsIn[dest])return;
  (T[dest]=T[dest]||[]).push(row);where[norm(row.split(',')[0])]=dest;
 });
 function NEWP_NAME(nm,key){return nm==='Savio'?'Savinho':nm;}
 /* players added without a move (kept at their listed club if they exist already) are covered by moves above */
 var youthOvr={
  'Archie Gray':80,'Lucas Bergvall':79,'Mateus Fernandes':79,
  'Myles Lewis-Skelly':79,'Adam Wharton':82,'Yan Diomande':81,
  'Nathaniel Brown':80,'Antonio Nusa':78,'Ibrahim Maza':78,'Can Uzun':78
 };
 Object.keys(T).forEach(function(c){STARS[c]=T[c].map(function(row){
  var fields=row.split(','),rating=youthOvr[fields[0]];
  if(!rating||rating<=+fields[3])return row;
  fields[3]=rating;fields[4]=Math.max(+fields[4],rating);
  return fields.join(',');
 }).join(';');});
})();
