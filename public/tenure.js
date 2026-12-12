/* ============ TENURE: years at the club, starting chemistry and real contract lengths ============
   Loaded after data.js and before data2.js, so STARS0 keeps the 2025-26 squads (who was already at each club).
   Chemistry at the start of a career now depends on how long a player has been at his club,
   and contract lengths come from real expiry dates where we have them, otherwise from age and tenure.
   Everything here is worked out from hashes of names, never from the shared random stream,
   so online rooms stay in step and other random draws are not shifted.
   Edit freely: CLUB_TENURE['Club'] = { 'Player name': [year joined, contract expiry year] }.
   A January signing is written as the season's start year + 0.5 (January 2025 = 2024.5). */
var STARS0={};(function(){for(var k in STARS)STARS0[k]=STARS[k];})();
var TEN_START=2026;   /* careers start in July 2026 */
var CLUB_TENURE={
 /* Tottenham: expiries from footballtransfers.com / psrwatch.com, Dec 2026 */
 'Tottenham':{
  'Antonin Kinsky':[2024.5,2031],'Martin Dubravka':[2026,2027],'Brandon Austin':[2017,2029],
  'Andrew Robertson':[2026,2030],'Jan Paul van Hecke':[2026,2030],'Tosin Adarabioyo':[2026,2029],
  'Archie Gray':[2024,2030],'Destiny Udogie':[2023,2030],'Micky van de Ven':[2023,2031],'Ben Davies':[2014,2027],
  'Marcos Senesi':[2026,2030],'Pedro Porro':[2023,2031],'Luca Williams-Barnett':[2022,2031],
  'Rodrigo Bentancur':[2022,2029],'Sandro Tonali':[2026,2032],'James Maddison':[2023,2028],'Xavi Simons':[2025,2030],
  'Lucas Bergvall':[2024,2031],'Dejan Kulusevski':[2022,2028],'Conor Gallagher':[2025.5,2031],'Mateus Fernandes':[2026,2031],
  'Mathys Tel':[2024.5,2031],'Richarlison':[2022,2027],'Dominic Solanke':[2024,2030],'Omar Marmoush':[2026,2027],
  'Mykhailo Mudryk':[2026,2027],'Mohammed Kudus':[2025,2031],'Savinho':[2026,2031],'Savio':[2026,2031],'Wilson Odobert':[2024,2029],
  "Jun'ai Byfield":[2021,2028],'Kota Takai':[2025,2030],'Pape Matar Sarr':[2022,2030],'Radu Dragusin':[2023.5,2030],
  'Guglielmo Vicario':[2023,2028],'Kevin Danso':[2024.5,2030],'Souza':[2025.5,2031],'Mikey Moore':[2020,2028],'Djed Spence':[2022,2029],
  'Cristian Romero':[2021,2029],'Joao Palhinha':[2025,2026]
 },
 /* well-known long-servers elsewhere (joined year only; contract left to the age rule) */
 'Arsenal':{'Viktor Gyokeres':[2025],'Martin Zubimendi':[2025],'Noni Madueke':[2025],'Eberechi Eze':[2025],'Cristhian Mosquera':[2025],'Piero Hincapie':[2025],'Kepa Arrizabalaga':[2025],'Myles Lewis-Skelly':[2023],'Max Dowman':[2025],'Bukayo Saka':[2018],'Martin Odegaard':[2021],'William Saliba':[2022],'Gabriel Magalhaes':[2020],'Gabriel':[2020],'Ben White':[2021],'Declan Rice':[2023],'Gabriel Martinelli':[2019],'David Raya':[2023],'Kai Havertz':[2023],'Jurrien Timber':[2023],'Riccardo Calafiori':[2024],'Mikel Merino':[2024],'Leandro Trossard':[2023]},
 'Liverpool':{'Virgil van Dijk':[2018],'Alisson':[2018],'Alisson Becker':[2018],'Dominik Szoboszlai':[2023],'Alexis Mac Allister':[2023],'Cody Gakpo':[2023],'Ryan Gravenberch':[2023],'Conor Bradley':[2021],'Florian Wirtz':[2025],'Alexander Isak':[2025]},
 'Man City':{'Erling Haaland':[2022],'Ruben Dias':[2020],'Phil Foden':[2017],'Josko Gvardiol':[2023],'Rico Lewis':[2022],"Nico O'Reilly":[2023]},
 'Man United':{'Bruno Fernandes':[2020],'Harry Maguire':[2019],'Luke Shaw':[2014],'Diogo Dalot':[2018],'Lisandro Martinez':[2022],'Kobbie Mainoo':[2022],'Amad Diallo':[2021]},
 'Chelsea':{'Reece James':[2019],'Moises Caicedo':[2023],'Cole Palmer':[2023],'Levi Colwill':[2022]},
 'Newcastle':{'Bruno Guimaraes':[2022],'Sven Botman':[2022],'Dan Burn':[2022],'Nick Pope':[2022],'Fabian Schar':[2018],'Joelinton':[2019]},
 'Aston Villa':{'John McGinn':[2018],'Ezri Konsa':[2019],'Emiliano Martinez':[2020],'Ollie Watkins':[2020],'Matty Cash':[2020],'Youri Tielemans':[2023],'Boubacar Kamara':[2022]},
 'Real Madrid':{'Vinicius Junior':[2018],'Vinicius Jr':[2018],'Federico Valverde':[2018],'Thibaut Courtois':[2018],'Rodrygo':[2019],'Eder Militao':[2019],'Dani Carvajal':[2013],'Jude Bellingham':[2023],'Kylian Mbappe':[2024],'Aurelien Tchouameni':[2022],'Eduardo Camavinga':[2021]},
 'Barcelona':{'Lamine Yamal':[2023],'Pedri':[2020],'Gavi':[2021],'Frenkie de Jong':[2019],'Raphinha':[2022],'Robert Lewandowski':[2022],'Jules Kounde':[2022],'Marc-Andre ter Stegen':[2014]},
 'Bayern Munich':{'Joshua Kimmich':[2015],'Manuel Neuer':[2011],'Harry Kane':[2023],'Jamal Musiala':[2020],'Dayot Upamecano':[2021],'Alphonso Davies':[2019],'Leon Goretzka':[2018]}
};
function tnKey(s){return String(s).replace(/ø/g,'o').replace(/đ/g,'d').replace(/ł/g,'l').replace(/ı/g,'i').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z]/g,'');}
var _tnIdx=null;
function tnIndex(){
 if(_tnIdx)return _tnIdx;_tnIdx={tab:{},was:{}};
 Object.keys(CLUB_TENURE).forEach(function(c){var t=CLUB_TENURE[c];Object.keys(t).forEach(function(n){_tnIdx.tab[tnKey(c)+'|'+tnKey(n)]=t[n];});});
 Object.keys(STARS0).forEach(function(c){String(STARS0[c]).split(';').forEach(function(r){var n=r.split(',')[0];if(n)_tnIdx.was[tnKey(c)+'|'+tnKey(n)]=1;});});
 return _tnIdx;
}
function tnRand(s){return (hash(s)%100003)/100003;}
/* years at the club when the career starts */
function tenureAt(p,clubRaw){
 var ix=tnIndex(),k=tnKey(clubRaw)+'|'+tnKey(p.nm),row=ix.tab[k],fl=p.fl||'';
 if(row)return Math.max(0,TEN_START-row[0]);
 if(fl.indexOf('L')>=0)return Math.max(6,Math.min(12,p.age-20));
 if(fl.indexOf('A')>=0)return clamp(p.age-17,1,6);
 var room=clamp(p.age-19,1,6);
 if(ix.was[k])return 1+Math.floor(Math.pow(tnRand(p.nm+'|ten'),1.6)*room);   /* already there in 2025-26 */
 if(p.real)return 0;                                          /* real player new to this club in summer 2026 */
 return Math.floor(tnRand(p.nm+'|ten')*(room+1));             /* made-up squad filler */
}
var TEN_CHEM=[45,64,77,86,92,95];
function chemForTenure(t,p){
 var i=Math.min(TEN_CHEM.length-1,Math.floor(t)),f=t-i,v=i>=TEN_CHEM.length-1?TEN_CHEM[i]:TEN_CHEM[i]+(TEN_CHEM[i+1]-TEN_CHEM[i])*f;
 if((p.fl||'').indexOf('K')>=0)v+=3;
 v+=tnRand(p.nm+'|chem')*6-3;
 return clamp(Math.round(v),35,98);
}
/* seasons left on the contract when the career starts (1 = final season) */
function contractAtStart(p,clubRaw,t){
 var row=tnIndex().tab[tnKey(clubRaw)+'|'+tnKey(p.nm)];
 if(row&&row[1])return Math.max(1,row[1]-TEN_START);
 var a=p.age,h=tnRand(p.nm+'|con'),arr;
 if((p.fl||'').indexOf('A')>=0&&a<=20)arr=[2,3,3,4];
 else if(t<1)arr=a<=24?[4,5,5]:a<=29?[3,4,4,5]:a<=32?[2,2,3]:[1,2];   /* recent signings sign long deals */
 else arr=a<=21?[2,3,3,4,4,5]:a<=27?[2,2,3,3,4,4,5]:a<=30?[1,2,2,3,3,4]:a<=33?[1,1,2,2,3]:[1,1,2];
 var n=arr[Math.floor(h*arr.length)];
 if(p.ovr>=80&&a<=30)n=Math.max(n,2);   /* clubs tie their best players down */
 return n;
}
/* new career: called by genSquad once the club's squad is built */
function applyTenure(c){
 squad(c).forEach(function(p){
  var t=tenureAt(p,c.raw);
  p.chem=chemForTenure(t,p);
  p.con=contractAtStart(p,c.raw,t);
  p.val=calcVal(p);p.wage=calcWage(p,c.lg);
 });
}
/* old saves: lift chemistry and contracts of players still at the club they started the career at */
function migrateTenure(){
 if(G.tenV)return;G.tenV=1;
 var gone=Math.max(0,G.year-TEN_START),el=gone+(G.week||0)/46;
 Object.keys(G.clubs).forEach(function(id){
  if(typeof MP!=='undefined'&&MP.isFriendClub&&MP.isFriendClub(id))return;
  var c=G.clubs[id],start={};parseStars(c.raw).forEach(function(r){start[tnKey(r.nm)]=1;});
  squad(c).forEach(function(p){
   if(!p.real||!start[tnKey(p.nm)])return;
   var t=tenureAt(p,c.raw);
   p.chem=Math.max(p.chem||0,chemForTenure(t+el,p));
   var cn=contractAtStart(p,c.raw,t)-gone;
   if(cn>p.con){p.con=cn;p.val=calcVal(p);}
  });
 });
}
