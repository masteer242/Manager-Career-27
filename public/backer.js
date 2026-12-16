/* ---------- club owners: pick a wealthy backer when you start a career ----------
   Your owner only tops up YOUR club's budgets. Budgets are never shared online and AI clubs never buy
   from or sell to human clubs, so this draws no random numbers and online worlds stay identical. */
var BACKERS={
 none:{n:'Normal owner',d:'Budgets come from the club\'s own size and income, like before.',tb:0,wk:0,yr:0},
 ambitious:{n:'Ambitious owner',d:'At least £60m to spend and £250k/wk of extra wage room, plus £25m every summer.',tb:60,wk:250,yr:25},
 wealthy:{n:'Wealthy backer',d:'A billionaire owner: at least £200m to spend and £900k/wk of extra wage room (about 12 legends at £75k), plus £80m every summer.',tb:200,wk:900,yr:80}
};
function backerOf(c){var b=G&&G.backer;return b&&c&&b.club===c.id?BACKERS[b.lvl]:null;}
/* first appointment: lift the budgets to the owner's floor and remember the wage budget it set */
function backerApply(lvl){
 var B=BACKERS[lvl],c=U();
 if(!B||!c||!B.tb){G.backer=null;return;}
 c.tb=Math.max(c.tb,B.tb);
 c.wb=Math.max(c.wb,sumWage(c)+B.wk);
 G.backer={lvl:lvl,club:c.id,wb:c.wb,y0:G.year};
 addMsg('board','Your owner\'s backing','The owner has put serious money in: '+fmtM(c.tb)+' to spend and a wage budget of '+fmtK(c.wb)+'/wk. More money arrives every summer while you stay at the club.');
}
/* every summer: fresh money, and the wage budget never drops below what the owner set (+3% a year) */
function backerSeason(){
 var c=U(),B=backerOf(c);if(!B)return;
 c.tb+=B.yr;
 var floor=G.backer.wb*Math.pow(1.03,Math.max(0,G.year-G.backer.y0));
 c.wb=Math.max(c.wb,floor);
 addMsg('board','The owner tops up the budget','Your owner has added '+fmtM(B.yr)+' to the transfer budget. Wage budget: '+fmtK(c.wb)+'/wk.');
}
function backerSetupHtml(S,mode){
 var v=S.backer||'none',opts=Object.keys(BACKERS).map(function(k){return [k,BACKERS[k].n];});
 return '<div style="margin:14px 0 12px"><div class="mut sm" style="margin-bottom:4px;font-weight:600">CLUB OWNER'+(mode==='online'?' (your club only)':'')+'</div>'+
  seg('backer',v,opts).replace(/data-a="set"/g,'data-a="backer"')+'<div class="mut sm" style="margin-top:4px">'+esc(BACKERS[v].d)+'</div></div>';
}

(function(){
 var ng=newGame;
 newGame=function(){
  var r=ng.apply(this,arguments);
  G.backer=null;
  backerApply(UI.setup.backer||'none');   /* after the shared world is built, so nothing random moves */
  return r;
 };
 var es=endSeason;
 endSeason=function(){var r=es.apply(this,arguments);if(!G.over)backerSeason();return r;};
 /* joining a friend's career with a join code: the copy of their world brings their owner, so set yours */
 if(typeof MP!=='undefined'&&MP.adopt){
  var ad=MP.adopt;
  MP.adopt=function(){var r=ad.apply(this,arguments);if(G){G.backer=null;backerApply(UI.setup.backer||'none');}return r;};
 }
 var club=SCR.club;
 SCR.club=function(){
  var h=club.apply(this,arguments),c=U(),B=backerOf(c);
  return h.replace('<span>Squad value</span>','<span>Owner</span><b class="'+(B?'a':'')+'">'+(B?B.n:'Normal owner')+'</b><span>Squad value</span>');
 };
 Object.assign(ACT,{backer:function(d){UI.setup.backer=d.v;startScreen();}});
})();
