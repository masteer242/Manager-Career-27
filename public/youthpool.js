'use strict';
/* ================= YOUTH ACADEMY: filters + "All youth players" page =================
   1) My academy: position filter on the academy list (and every column sorts, lists.js).
   2) All youth players: a market of unattached 15-17 year olds from around the world that you sign straight
      into your academy for a small fee, no buying kids from other clubs. Filter by position, region, age and
      potential, and sort by potential to find the best. The head of youth's potential view is a band: the
      better your youth coaching, the tighter and more honest it is.
      The list is renewed every pre-season and topped up in January. Other academies snap kids up as the
      weeks go by, so the best ones don't wait forever.
   These players exist only in your world (localIds + quiet), so online rooms stay identical. */

var YP_SIZE=48,YP_TOPUP=16,YP_GONE=0.015;
var YP_REG=[['all','All regions'],['home','Your country'],['eu','Europe'],['sa','South America'],['af','Africa'],['ww','Rest of the world']];
var YP_RPOOL={eu:['es','de','it','fr','nl','pt','en'],sa:['br','ar','co'],af:['af'],ww:['jp','kr','us']};
var YP_POS={ALL:null,GK:['GK'],DEF:['CB','LB','RB'],MID:['CDM','CM','CAM'],ATT:['LW','RW','ST']};
UI.yp=UI.yp||{pos:'ALL',reg:'all',minP:'',age:'all',sort:'pot'};
UI.acpos=UI.acpos||'ALL';

function ypFee(p){
 var c=U(),f=0.05*Math.pow(1.15,Math.max(0,p.pot-60))*(1+(p.age-15)*0.15)*(0.6+(c?c.rep:50)/100);
 return Math.max(0.05,Math.round(f*100)/100);
}
/* the head of youth's view: a band around a stable (per-player) guess that gets better with youth coaching */
function ypBand(p){
 var c=U(),yc=clamp(ychOf(c),1,5),w=Math.max(3,12-yc*1.8);
 var err=((hash(p.id+'|yp')%1000)/1000-0.5)*(7-yc)*1.6;   /* 5★ head of youth: within about ±1.6 */
 var mid=p.pot+err,lo=Math.max(p.ovr+2,Math.round(mid-w/2)),hi=Math.min(95,Math.round(mid+w/2));
 return {lo:lo,hi:Math.max(lo,hi),mid:(lo+Math.max(lo,hi))/2};
}
function ypMake(n){
 var c=U(),l=LG[c.lg],yc=ychOf(c),out=[];
 localIds(function(){quiet(function(){
  for(var i=0;i<n;i++){
   var x=R(),reg=x<0.3?'home':x<0.68?'eu':x<0.86?'sa':x<0.95?'af':'ww';
   var pool=reg==='home'?l.pool:pick(YP_RPOOL[reg]);
   var o=genProspect(40+c.rep*0.25+yc*1.0,c.rep*0.6,pool,null,15,17,yc*0.5);
   o.ovr=clamp(o.ovr-6,22,60);o.pot=clamp(Math.max(o.pot,o.ovr+6),o.ovr+4,92);
   if(R()<0.045)o.pot=Math.max(o.pot,wkPot());   /* now and then a real wonderkid */
   if(reg==='home'&&l.c)o.nat=l.c;
   o.club=null;
   var p=mkP(o);p.un=1;p.yp=reg;p.wage=0.3;p.con=3;p.val=ypFee(p);
   out.push(p.id);
  }
 });});
 return out;
}
function ypDrop(id){
 var p=P(id);if(!p||p.club||!p.yp)return;
 if(G.shortlist&&G.shortlist.indexOf(id)>=0){delete p.yp;return;}   /* shortlisted: keep him, he just leaves the list */
 delete G.players[id];if(G.know)delete G.know[id];
}
function ypEnsure(){
 if(!U())return null;
 if(!G.ypool||G.ypool.y!==G.year){
  if(G.ypool)G.ypool.ids.forEach(ypDrop);
  G.ypool={y:G.year,top:0,ids:ypMake(YP_SIZE)};
 }
 G.ypool.ids=G.ypool.ids.filter(function(id){var p=P(id);return p&&!p.club&&p.yp;});
 return G.ypool;
}
function ypWeekly(){
 var Y=ypEnsure();if(!Y)return;
 /* other academies sign some of them */
 quiet(function(){Y.ids=Y.ids.filter(function(id){if(Math.random()<YP_GONE){ypDrop(id);return false;}return true;});});
 if(G.week>=27&&!Y.top){Y.top=1;Y.ids=Y.ids.concat(ypMake(YP_TOPUP));
  addMsg('info','New youngsters available','Head of youth: "A fresh group of unattached youngsters is looking for an academy. Have a look in Academy → All youth players."');}
}
function ypSign(id){
 var c=U(),p=P(id),Y=ypEnsure();
 if(!p||p.club||!p.yp)return {ok:false,msg:'He has already joined another academy.'};
 if(c.yth.length>=ACAD_MAX)return {ok:false,msg:'Your academy is full ('+ACAD_MAX+'). Promote, loan or release someone first.'};
 var fee=ypFee(p);if(c.tb<fee)return {ok:false,msg:'Not enough transfer budget ('+fmtM(fee)+' needed).'};
 c.tb-=fee;p.club=c.id;delete p.un;delete p.yp;p.wage=0.3;p.con=3;p.y0=p.ovr;p.val=calcVal(p);
 if(c.yth.indexOf(id)<0)c.yth.push(id);
 G.know[id]=(G.know[id]||0)+1;
 Y.ids=Y.ids.filter(function(x){return x!==id;});
 return {ok:true,msg:p.nm+' has joined your academy.'};
}

function ypHtml(){
 var c=U(),Y=ypEnsure(),f=UI.yp;
 var list=Y.ids.map(P).filter(Boolean).filter(function(p){
  if(YP_POS[f.pos]&&YP_POS[f.pos].indexOf(p.pos)<0)return false;
  if(f.reg!=='all'&&p.yp!==f.reg)return false;
  if(f.age!=='all'&&p.age!==+f.age)return false;
  if(f.minP&&ypBand(p).mid<+f.minP)return false;
  return true;
 });
 var key={pot:function(p){return -ypBand(p).mid;},ovr:function(p){return -p.ovr;},age:function(p){return p.age;},fee:function(p){return ypFee(p);}}[f.sort]||function(p){return -ypBand(p).mid;};
 list.sort(function(a,b){return key(a)-key(b);});
 var h='<div class="card"><div class="mut sm" style="margin-bottom:8px">Unattached youngsters looking for an academy. Sign them straight into yours for a small fee, no club to deal with. Potential is your head of youth\'s view ('+stars(clamp(ychOf(c),1,5))+'): better youth coaching gives tighter, more accurate bands. Other academies snap kids up every week. New faces arrive each pre-season and in January.</div>'+
  '<div class="row wrap" style="gap:8px"><div class="tabs" style="margin:0">'+Object.keys(YP_POS).map(function(k){return '<button class="tab '+(f.pos===k?'on':'')+'" data-a="ypf" data-k="pos" data-v="'+k+'">'+k+'</button>';}).join('')+'</div>'+
  '<label class="f">Region<select data-c="yp" data-k="reg">'+YP_REG.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===f.reg?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label>'+
  '<label class="f">Age<select data-c="yp" data-k="age">'+[['all','Any'],['15','15'],['16','16'],['17','17']].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===String(f.age)?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label>'+
  '<label class="f">Min potential<input data-c="yp" data-k="minP" type="number" min="40" max="95" value="'+esc(f.minP)+'" style="width:70px"></label>'+
  '<label class="f">Sort by<select data-c="yp" data-k="sort">'+[['pot','Potential (best first)'],['ovr','Current rating'],['age','Youngest'],['fee','Cheapest']].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===f.sort?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label></div>'+
  '<div class="mut sm" style="margin-top:6px">'+list.length+' of '+Y.ids.length+' shown · academy '+c.yth.length+'/'+ACAD_MAX+' · transfer budget <b class="a">'+fmtM(c.tb)+'</b></div></div>';
 h+='<div class="card" style="padding:6px"><table><tr><th>Pos</th><th>Name</th><th>Age</th><th>Nation</th><th>OVR</th><th>POT</th><th>Fee</th><th></th></tr>'+(list.map(function(p){
  var b=ypBand(p),wk=b.mid>=84;
  return '<tr><td>'+pb(p.pos)+'</td><td><a href="#" data-a="pl" data-id="'+p.id+'">'+esc(p.nm)+'</a>'+(wk?' <span class="g sm">Wonderkid?</span>':'')+'</td><td>'+p.age+'</td><td class="sm">'+esc(p.nat)+'</td><td>'+ob(p.ovr)+'</td><td data-v="'+b.mid+'"><b class="a">'+b.lo+'-'+b.hi+'</b></td><td data-v="'+ypFee(p)+'">'+fmtM(ypFee(p))+'</td><td><button class="btn p sm" data-a="ypsign" data-id="'+p.id+'"'+(c.yth.length>=ACAD_MAX?' disabled':'')+'>Sign to academy</button></td></tr>';
 }).join('')||'<tr><td colspan="8" class="mut">Nobody matches those filters.</td></tr>')+'</table></div>';
 return h;
}

(function(){
 var base=SCR.academy;
 SCR.academy=function(){
  var tab=UI.tab.academy||'mine',c=U();
  var n=(ypEnsure()||{ids:[]}).ids.length;
  var tabs='<div class="tabs">'+[['mine','My academy ('+c.yth.length+')'],['pool','All youth players ('+n+')']].map(function(t){return '<button class="tab '+(tab===t[0]?'on':'')+'" data-a="actab" data-t="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>';
  if(tab==='pool')return '<h2>🎓 Youth academy</h2>'+tabs+ypHtml();
  /* position filter: show only that group in the player list (the rest of the screen is unchanged) */
  var g=YP_POS[UI.acpos],keep=c.yth,h;
  if(g){c.yth=keep.filter(function(id){var p=P(id);return p&&g.indexOf(p.pos)>=0;});}
  try{h=base.apply(this,arguments);}finally{c.yth=keep;}
  h=h.replace('<h2>🎓 Youth academy</h2>','<h2>🎓 Youth academy</h2>'+tabs);
  var fbar='<div class="row wrap" style="margin:4px 0 6px"><span class="mut sm">Show</span><div class="tabs" style="margin:0">'+Object.keys(YP_POS).map(function(k){return '<button class="tab '+(UI.acpos===k?'on':'')+'" data-a="acpos" data-v="'+k+'">'+k+'</button>';}).join('')+'</div><span class="mut sm">Click POT, OVR or any heading to sort.</span></div>';
  var tag='<div class="card" style="padding:6px"><table><tr><th>Pos</th><th>Name</th><th>Age</th><th>OVR</th><th>POT</th>';
  var i=h.lastIndexOf(tag);if(i>=0)h=h.slice(0,i)+fbar+h.slice(i);
  return h;
 };
 var aw=academyWeekly;
 academyWeekly=function(){var r=aw.apply(this,arguments);try{ypWeekly();}catch(e){}return r;};
})();
Object.assign(ACT,{
 actab:function(d){UI.tab.academy=d.t;render();},
 acpos:function(d){UI.acpos=d.v;render();},
 ypf:function(d){UI.yp[d.k]=d.v;render();},
 ypsign:function(d){var r=ypSign(d.id);toast(r.msg);render();}
});
document.addEventListener('change',function(e){
 var t=e.target;if(t.dataset.c!=='yp')return;
 UI.yp[t.dataset.k]=t.value;render();
});
