/* ============ DATA 4: hand-tuned ratings for top prospects (applied after data3.js) ============
   name: [overall, potential]. Edit freely. */
(function(){
var YOUNG={
'Max Dowman':[75,92],'Myles Lewis-Skelly':[80,88],'Ethan Nwaneri':[79,89],
'Archie Gray':[80,89],'Lucas Bergvall':[80,89],'Luca Williams-Barnett':[71,89],'Wilson Odobert':[78,85],'Junai Byfield':[68,86],'Mikey Moore':[78,87],'Alfie Devine':[72,83],'Jamie Donley':[72,82],'Mathys Tel':[78,87],
'Rio Ngumoha':[76,90],'Giovanni Leoni':[76,85],'Trey Nyoni':[70,84],'Kobbie Mainoo':[82,89],
'Estevao':[82,92],'Geovany Quenda':[79,89],'Jorrel Hato':[79,87],'Josh Acheampong':[77,86],
'Pau Cubarsi':[84,92],'Marc Bernal':[77,88],'Dro Fernandez':[70,86],'Xavi Espart':[76,85],
'Endrick':[79,91],'Franco Mastantuono':[80,92],'Dean Huijsen':[82,90],'Yan Diomande':[78,89],
'Lennart Karl':[79,91],'Warren Zaire-Emery':[83,90],'Senny Mayulu':[79,88],'Ibrahim Mbaye':[74,88],'Desire Doue':[86,92],'Joao Neves':[85,90],
'Jobe Bellingham':[80,89],'Kenan Yildiz':[85,92],'Ayyoub Bouaddi':[76,88],'Vitor Reis':[77,86],
'Christian Kofane':[74,86],'Lewis Miley':[77,87],'Chris Rigg':[74,86],'Tyler Dibling':[75,86],
'Ayden Heaven':[74,85],'Leny Yoro':[79,89],'Luka Vuskovic':[81,91],'Charalampos Kostoulas':[72,86],
'Rodrigo Mora':[77,88],'Junior Kroupi':[79,87],'Rayan':[79,87],'Said El Mala':[78,86],'Claudio Echeverri':[78,87],'Joao Simoes':[74,86],
'Alejandro Balde':[83,87],'Gavi':[83,89],'Pedri':[88,91],'Jamal Musiala':[88,92],'Florian Wirtz':[86,91]
};
function norm(s){return String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[-'.]/g,' ').replace(/\s+/g,' ').toLowerCase().trim();}
var Y={};Object.keys(YOUNG).forEach(function(k){Y[norm(k)]=YOUNG[k];});
Object.keys(STARS).forEach(function(c){
 STARS[c]=STARS[c].split(';').map(function(s){
  if(!s)return s;var p=s.split(','),y=Y[norm(p[0])];
  if(y){p[3]=String(y[0]);p[4]=String(Math.max(y[1],y[0]));}
  return p.join(',');
 }).join(';');
});
})();
