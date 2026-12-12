'use strict';
/* ================= LOANS + BUDGET CONVERTER =================
   Loans out: a player goes to a computer-run club for the rest of the season (or until you recall him). He stays
   on your books, but plays for the loan club: each week that club has a league game he gets appearances,
   minutes, ratings and goals based on how he would rank in their squad (starter / rotation / squad player), and
   that playing time drives his growth and his end-of-season potential review. The loan club pays part of his wage.
   Only your own player is touched, so nothing here changes the shared world in online rooms.

   Loans in: borrow a fringe player from a computer-run club until the end of the season. This is a real move
   (the player leaves that club), so it goes through moveTo() and is shared with friends like a transfer. He goes
   back at the end of week 46, also as a shared move, so every friend's world has him back before the season ends.

   Budget converter: move money between the transfer budget and the wage budget, both ways. */

var LOAN_RATE=10;          /* £1m of transfer budget = £10k/wk of wage budget (about two seasons of wages) */
var LOAN_MAX_OUT=10,LOAN_MAX_IN=5;

/* the loan club, or null */
function loanClub(p){return p&&p.loan?G.clubs[p.loan]:null;}
function isLoanIn(p){return !!(p&&p.lo&&p.club===G.user);}
/* wages: a player out on loan costs you only your share; a player in on loan costs only the share you agreed to pay */
sumWage=function(c){return squad(c).reduce(function(a,p){return a+p.wage*(p.lsh==null?1:p.lsh);},0);};

/* how a player would fit in at a club: 'start' (first choice), 'rot' (rotation) or 'squad' (mostly on the bench) */
function loanRole(p,c){
 var fm=FORM[c.fm||'4-3-3']||FORM['4-3-3'];
 var slots=fm.filter(function(s){return posPen(p,s)<=4;}).length||1;
 var better=c.sq.filter(function(id){var q=G.players[id];return q&&q.id!==p.id&&!q.loan&&posPen(q,p.pos)<=4&&q.ovr>=p.ovr;}).length;
 return better<slots?'start':better<slots*2?'rot':'squad';
}
var LOAN_ROLE_TXT={start:'First choice',rot:'Rotation',squad:'Squad player'};
var LOAN_ROLE_INV={start:1,rot:0.72,squad:0.4};
function clubXIavg(c){return top11(c);}

/* ---------- loans out ---------- */
function loanDestOk(p,x){
 if(!x||x.id===G.user||(MP.on&&MP.isFriendClub(x.id)))return {ok:false,why:'Not available'};
 if(x.sq.length>=34)return {ok:false,why:'Squad is full'};
 if(p.ovr<clubXIavg(x)-12)return {ok:false,why:'Not good enough for them yet'};
 return {ok:true};
}
/* share of his wage the loan club pays: what they could afford, more if he will play a lot for them */
function loanTheyPay(p,x,role){
 var afford=clamp(calcWage(p,x.lg)/Math.max(0.3,p.wage),0,1);
 return Math.round(afford*({start:1,rot:0.8,squad:0.55}[role||loanRole(p,x)])*20)/20;
}
function loanDestinations(p){
 var out=[];
 Object.keys(G.clubs).forEach(function(id){
  var x=G.clubs[id];if(!loanDestOk(p,x).ok)return;
  var role=loanRole(p,x);if(role==='squad')return;
  var l=LG[x.lg];
  out.push({c:x,role:role,pay:loanTheyPay(p,x,role),sc:l.r+(role==='start'?6:0)+(x.lg===U().lg?1:0)});
 });
 out.sort(function(a,b){return b.sc-a.sc||(a.c.id<b.c.id?-1:1);});
 return out.slice(0,18);
}
function loansOut(){var c=U();return c.sq.concat(c.yth).map(P).filter(function(p){return p&&p.loan;});}
function loansIn(){return squad(U()).filter(function(p){return p.lo;});}
loanOut=function(pid,destId,force){
 var p=P(pid),c=U(),x=C(destId);
 if(!p||p.club!==c.id)return {ok:false,msg:'Not your player.'};
 if(p.lo)return {ok:false,msg:'He is only here on loan himself.'};
 if(p.loan)return {ok:false,msg:'He is already out on loan.'};
 if(!windowOpen()&&!force)return {ok:false,msg:'Loans can only be agreed while a transfer window is open.'};
 if(loansOut().length>=LOAN_MAX_OUT)return {ok:false,msg:'You can have up to '+LOAN_MAX_OUT+' players out on loan.'};
 var ok=loanDestOk(p,x);if(!ok.ok)return {ok:false,msg:x.nm+': '+ok.why+'.'};
 var role=loanRole(p,x),pay=loanTheyPay(p,x,role);
 /* take him out of your line-up and training plans, but keep him in the same list (first team or academy) */
 var inY=c.yth.indexOf(pid)>=0;removeFrom(c,p);(inY?c.yth:c.sq).push(pid);
 p.loan=destId;p.lsh=Math.round((1-pay)*100)/100;p.lrole=role;p.ls={c:destId,m:0,g:0,as:0,rs:0,rn:0,mn:0,w:G.week,y:G.year};
 addNews('club',p.nm+' joins '+x.nm+' on loan until the end of the season',p.id);
 return {ok:true,msg:p.nm+' joins '+x.nm+' on loan ('+LOAN_ROLE_TXT[role].toLowerCase()+', they pay '+Math.round(pay*100)+'% of his wages).'};
};
recallLoan=function(pid){
 var p=P(pid);if(!p||!p.loan)return;var x=C(p.loan);
 p.loan=null;p.lsh=null;p.lrole=null;
 addNews('club',p.nm+' has been recalled from his loan at '+(x?x.nm:'his loan club'),p.id);
};

/* weekly: loanees play for their loan clubs (league games). Only your own players, with cosmetic randomness. */
var LOAN_GPM={ST:0.42,LW:0.27,RW:0.27,CAM:0.25,CM:0.11,CDM:0.05,LB:0.04,RB:0.04,CB:0.05,GK:0};
var LOAN_APM={ST:0.14,LW:0.24,RW:0.24,CAM:0.28,CM:0.16,CDM:0.08,LB:0.12,RB:0.12,CB:0.03,GK:0.005};
function loanPlaysThisWeek(x,w){
 var lid=x.lg,n=0;if(!G.lw[lid])return 0;
 G.lw[lid].forEach(function(wk,r){if(wk===w)G.fix[lid][r].forEach(function(m){if(m[0]===x.id||m[1]===x.id)n++;});});
 return n;
}
function loanWeek(w){
 loansOut().forEach(function(p){
  var x=loanClub(p);if(!x)return;
  var games=loanPlaysThisWeek(x,w);if(!games)return;
  quiet(function(){
   for(var g=0;g<games;g++){
    var role=p.lrole=loanRole(p,x),v=0;
    var fit=!p.inj&&!p.ban&&p.fit>=50;
    var r0=R(),st=role==='start'?0.86:role==='rot'?0.45:0.15,sb=role==='start'?0.08:role==='rot'?0.3:0.25;
    var mn=0;
    if(fit&&r0<st){mn=R()<0.75?90:ri(60,85);v=1;}
    else if(fit&&r0<st+sb){mn=ri(8,32);v=0.75;}
    else v=fit?0.3:0;   /* left out: reserve-team football at the loan club */
    p.inv=(p.inv==null?0.5:p.inv)*0.88+v*0.12;
    if(!mn)continue;
    var diff=p.ovr-clubXIavg(x);
    var rat=clamp(Math.round((6.45+diff*0.05+gauss()*0.62)*10)/10,4.5,9.6);
    var f=mn/90,gl=0,as=0;
    var gr=(LOAN_GPM[p.pos]||0.05)*clamp(1+diff*0.04,0.4,2)*f,ar=(LOAN_APM[p.pos]||0.05)*clamp(1+diff*0.03,0.5,1.8)*f;
    while(R()<gr&&gl<4){gl++;gr*=0.35;}
    if(R()<ar)as=1;
    if(gl)rat=Math.min(9.8,rat+gl*0.6);if(as)rat=Math.min(9.8,rat+0.3);
    p.s.m++;p.s.g+=gl;p.s.as+=as;p.mn=(p.mn||0)+mn;
    if(mn>=20){p.s.rs=(p.s.rs||0)+rat;p.s.rn=(p.s.rn||0)+1;}
    p.rh=p.rh||[];p.rh.push(rat);if(p.rh.length>5)p.rh.shift();
    p.form=clamp((p.rh.reduce(function(a,b){return a+b;},0)/p.rh.length-6.5)*3.4,-9,9);
    p.fit=clamp(p.fit-(v===1?11:4),12,100);
    var ls=p.ls=p.ls||{c:x.id,m:0,g:0,as:0,rs:0,rn:0,mn:0};
    ls.m++;ls.g+=gl;ls.as+=as;ls.mn+=mn;if(mn>=20){ls.rs+=rat;ls.rn++;}
    if(v===1&&R()<0.012){p.inj=ri(1,5);p.injN='Knock';addNews('club',p.nm+' picked up a knock on loan at '+x.nm+' ('+p.inj+'w)',p.id);}
    if(gl>=2)addNews('club',p.nm+' scored '+(gl===2?'twice':'a hat-trick')+' on loan at '+x.nm,p.id);
   }
  });
 });
}
function loanSummary(p){var s=p.ls;if(!s)return '';return s.m+' apps · '+s.g+' G · '+s.as+' A'+(s.rn?' · avg '+(s.rs/s.rn).toFixed(2):'');}

/* ---------- loans in ---------- */
function loanInTerms(p){
 var c=U(),from=p.club?G.clubs[p.club]:null,why=null;
 if(!from)return {ok:false,why:'Free agents sign normally: make him an offer instead.'};
 if(MP.on&&MP.isFriendClub(from.id))return {ok:false,why:'He belongs to a friend: they decide about their own players.'};
 if(p.loan)return {ok:false,why:'He is already out on loan.'};
 if(p.fl.indexOf('L')>=0||p.fl.indexOf('R')>=0)why=from.nm+' will not let him go, even on loan.';
 var sq=squad(from).filter(function(q){return !q.loan;}).sort(function(a,b){return b.ovr-a.ovr;}),rank=sq.indexOf(p);
 var avg=clubXIavg(from);
 if(!why&&rank>=0&&rank<11&&!(p.age<=21&&p.ovr<avg-4))why=from.nm+': he is in their first XI, so they will not loan him out.';
 if(!why&&from.sq.length<=20)why=from.nm+' do not have the numbers to let anyone go.';
 if(!why){
  var mine=loanRole(p,c),dr=demandRep(p),cr=clubRep(c);
  if(mine==='squad'&&cr<dr-6)why=p.nm+' would not get games at your club and is not tempted by the move.';
  else if(cr<dr-18)why=p.nm+' thinks your club is too small for him, even on loan.';
 }
 var share=clamp(0.5+(p.ovr-avg+6)*0.05,0.5,1);share=Math.round(share*20)/20;
 var fee=Math.max(0.05,Math.round(p.val*0.05*100)/100);
 return {ok:!why,why:why,share:share,fee:fee,wk:p.wage*share,role:loanRole(p,c)};
}
function loanIn(pid){
 var p=P(pid),c=U();
 if(!windowOpen())return {ok:false,msg:'Loans can only be agreed while a transfer window is open.'};
 if(loansIn().length>=LOAN_MAX_IN)return {ok:false,msg:'You can have up to '+LOAN_MAX_IN+' players in on loan.'};
 if(c.sq.length>=36)return {ok:false,msg:'Squad full (36 max).'};
 var t=loanInTerms(p);if(!t.ok)return {ok:false,msg:t.why};
 if(t.fee>c.tb)return {ok:false,msg:'The loan fee is '+fmtM(t.fee)+' and you have '+fmtM(c.tb)+'.'};
 if(sumWage(c)+t.wk>c.wb)return {ok:false,msg:'Your share of his wages ('+fmtK(t.wk)+'/wk) would break the wage budget ('+fmtK(c.wb-sumWage(c))+'/wk spare).'};
 var from=C(p.club),w0=p.wage,con0=p.con;
 quiet(function(){moveTo(p,c,t.fee,w0,con0,false);});
 p.lo={c:from.id,w:w0,con:con0,y:G.year};p.lsh=t.share;
 addNews('transfer',p.nm+' joins '+c.nm+' on loan from '+from.nm+' until the end of the season',p.id);
 return {ok:true,msg:p.nm+' joins on loan from '+from.nm+'. You pay '+Math.round(t.share*100)+'% of his wages ('+fmtK(t.wk)+'/wk) and a '+fmtM(t.fee)+' fee.'};
}
/* send a loanee back to his club: a shared move, so friends' worlds give the player back too */
function loanInEnd(pid,why){
 var p=P(pid);if(!p||!p.lo)return false;
 var lo=p.lo,home=G.clubs[lo.c];
 if(!home){p.lo=null;p.lsh=null;return false;}
 quiet(function(){moveTo(p,home,0,lo.w,Math.max(1,lo.con),false);});
 p.lo=null;p.lsh=null;
 addNews('transfer',p.nm+' returns to '+home.nm+(why?' '+why:''),p.id);
 return true;
}
function loanInReturnAll(){loansIn().forEach(function(p){loanInEnd(p.id,'at the end of his loan');});}

/* ---------- budget converter ---------- */
function budgetMove(dir,m){
 var c=U();m=Math.round((+m||0)*100)/100;
 if(!(m>0))return {ok:false,msg:'Enter an amount first.'};
 if(dir==='w'){
  if(m>c.tb)return {ok:false,msg:'You only have '+fmtM(c.tb)+' in the transfer budget.'};
  c.tb-=m;c.wb+=m*LOAN_RATE;return {ok:true,msg:fmtM(m)+' moved: wage budget up '+fmtK(m*LOAN_RATE)+'/wk.'};
 }
 var spare=c.wb-sumWage(c);
 if(m*LOAN_RATE>spare+1e-6)return {ok:false,msg:'You only have '+fmtK(Math.max(0,spare))+'/wk of wage space, worth '+fmtM(Math.max(0,spare)/LOAN_RATE)+'.'};
 c.wb-=m*LOAN_RATE;c.tb+=m;return {ok:true,msg:fmtK(m*LOAN_RATE)+'/wk of wage budget moved: transfer budget up '+fmtM(m)+'.'};
}
function budgetCard(){
 var c=U(),spare=Math.max(0,c.wb-sumWage(c));
 return '<div class="card"><h3>💱 Budget converter</h3><div class="mut sm" style="margin-bottom:8px">Move money between your transfer budget and your wage budget. <b>£1m of transfer budget = '+fmtK(LOAN_RATE)+'/wk of wage budget</b> (about two seasons of wages), both ways. The change carries over into next season.</div>'+
  '<div class="row wrap"><label class="f">Amount (£m)<input id="bc-amt" type="number" min="0" step="0.5" value="'+(Math.min(5,Math.floor(c.tb*2)/2)||1)+'" style="width:100px"></label>'+
  '<button class="btn p sm" data-a="bcmove" data-d="w">Transfer → wages</button><button class="btn sm" data-a="bcmove" data-d="t">Wages → transfer</button></div>'+
  '<div class="mut sm" style="margin-top:6px">Available: '+fmtM(c.tb)+' transfer budget · '+fmtK(spare)+'/wk wage space (worth '+fmtM(spare/LOAN_RATE)+'). <a href="#" data-a="bcall">Use all wage space</a></div></div>';
}

/* ---------- screens ---------- */
function loansCard(){
 var out=loansOut(),inn=loansIn();
 var h='<div class="card"><h3>🔄 Loans</h3><div class="mut sm" style="margin-bottom:6px">Send players who would only sit on your bench out on loan: they play for the loan club, and those minutes count towards their growth and potential review. They come back at the end of the season, or recall them any time. To borrow a player, open him and press <b>Loan him in</b> (fringe players at computer-run clubs, while a window is open).</div>';
 h+='<table><tr><th>Out on loan</th><th>Club</th><th>Role</th><th>This loan</th><th>You pay</th><th></th></tr>'+(out.map(function(p){var x=loanClub(p);return '<tr><td>'+pb(p.pos)+' <a href="#" data-a="pl" data-id="'+p.id+'">'+esc(p.nm)+'</a> <span class="mut sm">'+p.age+' · '+ovr(p)+'</span></td><td>'+(x?crest(x,20)+' '+esc(x.nm):'')+'</td><td class="sm">'+(LOAN_ROLE_TXT[p.lrole]||'')+'</td><td class="sm">'+loanSummary(p)+'</td><td class="sm">'+Math.round((p.lsh==null?1:p.lsh)*100)+'%</td><td><button class="btn sm" data-a="recall" data-id="'+p.id+'">Recall</button></td></tr>';}).join('')||'<tr><td colspan="6" class="mut sm">Nobody out on loan.</td></tr>')+'</table>';
 h+='<table style="margin-top:8px"><tr><th>In on loan</th><th>From</th><th>Season</th><th>You pay</th><th></th></tr>'+(inn.map(function(p){var f=C(p.lo.c);return '<tr><td>'+pb(p.pos)+' <a href="#" data-a="pl" data-id="'+p.id+'">'+esc(p.nm)+'</a> <span class="mut sm">'+p.age+' · '+ovr(p)+'</span></td><td>'+(f?crest(f,20)+' '+esc(f.nm):'')+'</td><td class="sm">'+p.s.m+' apps · '+p.s.g+' G</td><td class="sm">'+Math.round((p.lsh==null?1:p.lsh)*100)+'% ('+fmtK(p.wage*(p.lsh==null?1:p.lsh))+'/wk)</td><td>'+(windowOpen()?'<button class="btn sm" data-a="loanend" data-id="'+p.id+'">Send back</button>':'<span class="mut sm">until summer</span>')+'</td></tr>';}).join('')||'<tr><td colspan="5" class="mut sm">Nobody in on loan.</td></tr>')+'</table></div>';
 return h;
}
function loanOutModal(pid){
 var p=P(pid),d=loanDestinations(p);
 var h='<h2>Loan out '+esc(p.nm)+'</h2><div class="mut sm" style="margin-bottom:8px">'+pb(p.pos)+' '+p.age+' · OVR '+ovr(p)+'. He plays for the loan club until the end of the season (you can recall him any time). Starters get the most out of a loan. Clubs below only show if he would start or rotate for them.</div>';
 if(!windowOpen())h+='<div class="card b sm">The transfer window is closed: loans can be agreed in the summer window or in January.</div>';
 h+=d.length?d.map(function(o){var x=o.c;return '<div class="clubrow" data-a="loanto" data-id="'+pid+'" data-c="'+x.id+'">'+crest(x,30)+'<div style="flex:1"><b>'+esc(x.nm)+'</b><div class="mut sm">'+esc(LG[x.lg].n)+' · team rating '+Math.round(clubXIavg(x))+'</div></div><span class="sm '+(o.role==='start'?'g':'')+'" style="width:110px">'+LOAN_ROLE_TXT[o.role]+'</span><span class="mut sm" style="width:120px">they pay '+Math.round(o.pay*100)+'% of wages</span></div>';}).join(''):'<div class="mut">No club would give him regular football right now.</div>';
 openModal(h);
}
function loanInCard(p){
 var t=loanInTerms(p);
 if(!t.ok&&/Free agents|friend/.test(t.why||''))return '';
 return '<div class="card"><h3>Loan him in</h3>'+(t.ok?'<div class="sm">Until the end of the season · loan fee <b>'+fmtM(t.fee)+'</b> · you pay <b>'+Math.round(t.share*100)+'%</b> of his wages ('+fmtK(t.wk)+'/wk) · at your club: '+LOAN_ROLE_TXT[t.role].toLowerCase()+'</div><div class="row" style="margin-top:8px"><button class="btn p" data-a="loanin" data-id="'+p.id+'" '+(windowOpen()?'':'disabled')+'>Loan him in</button>'+(windowOpen()?'':'<span class="mut sm">Window closed</span>')+'</div>':'<div class="sm b">'+esc(t.why)+'</div>')+'<div id="li-res" class="sm" style="margin-top:6px"></div></div>';
}
function loanOwnCard(p){
 if(p.lo){var f=C(p.lo.c);return '<div class="card sm">🔄 On loan from <b>'+esc(f?f.nm:'?')+'</b> until the end of the season. You pay '+Math.round((p.lsh==null?1:p.lsh)*100)+'% of his wages.'+(windowOpen()?' <button class="btn sm" data-a="loanend" data-id="'+p.id+'">Send him back</button>':'')+'</div>';}
 if(p.loan){var x=loanClub(p);return '<div class="card sm">🔄 On loan at <b>'+esc(x?x.nm:'?')+'</b> ('+(LOAN_ROLE_TXT[p.lrole]||'').toLowerCase()+'): '+loanSummary(p)+'. <button class="btn sm" data-a="recall" data-id="'+p.id+'">Recall</button></div>';}
 return '<div class="row" style="margin:6px 0"><button class="btn sm" data-a="loanopen" data-id="'+p.id+'">🔄 Loan out</button><span class="mut sm">Regular football at another club, back in the summer.</span></div>';
}
(function(){
 var club=SCR.club;
 SCR.club=function(){var h=club.apply(this,arguments);return h.replace('<h2>Club</h2>','<h2>Club</h2>'+budgetCard());};
 var tr=SCR.transfers;
 SCR.transfers=function(){var h=tr.apply(this,arguments);return (UI.tab.tr==='sell')?h+loansCard():h;};
})();
Object.assign(ACT,{
 loanopen:function(d){loanOutModal(d.id);},
 loanto:function(d){var r=loanOut(d.id,d.c);toast(r.msg);if(r.ok)closeModal();render();},
 recall:function(d){recallLoan(d.id);closeModal();render();},
 loanin:function(d){var r=loanIn(d.id),b=$('#li-res');if(b)b.innerHTML='<b class="'+(r.ok?'g':'b')+'">'+esc(r.msg)+'</b>';if(r.ok){setTimeout(function(){closeModal();render();toast(r.msg);},900);}},
 loanend:function(d){if(!windowOpen()){toast('Loans can only be ended while a window is open.');return;}if(twice('le'+d.id,'Press again to send him back to his club.')){loanInEnd(d.id,'after his loan was cut short');closeModal();render();}},
 bcmove:function(d){var el=$('#bc-amt'),r=budgetMove(d.d,el?el.value:0);toast(r.msg);if(r.ok)render();},
 bcall:function(d,e){if(e&&e.preventDefault)e.preventDefault();var c=U(),sp=Math.max(0,c.wb-sumWage(c));var r=budgetMove('t',Math.floor(sp/LOAN_RATE*100)/100);toast(r.msg);if(r.ok)render();}
});

/* ---------- hooks into the week and the season ---------- */
(function(){
 var sw=stepWeek;
 stepWeek=function(){
  var w0=G.week,y0=G.year,out=sw.apply(this,arguments);
  if(G.year===y0&&G.week===w0+1){
   loanWeek(G.week);
   if(typeof academyTrials==='function')academyTrials(G.week);
   /* the season's last week: loan players go back now, as shared moves, so friends' worlds have them back
      before anyone's season rolls over */
   if(G.week===46){
    loanInReturnAll();
    addMsg('info','Final day: the season is over','That was the last round of the season. Take a look at the tables, stats and awards race: nothing has rolled over yet. Press End season when you are ready, and the new season (ageing, contracts, youth intake, promotions) begins.');
   }
  }
  return out;
 };
 var es=endSeason;
 endSeason=function(){
  var c=U(),back=loansOut().map(function(p){var x=loanClub(p);return p.nm+' ('+(x?x.nm:'loan')+': '+loanSummary(p)+')';});
  quiet(loanInReturnAll);   /* normally already done in week 46; this is only a safety net, kept off the shared random stream */
  loansOut().forEach(function(p){p.lsh=null;p.lrole=null;p.lastLoan=p.ls;p.ls=null;});
  var r=es.apply(this,arguments);
  if(back.length)addMsg('info','Loan players are back','Back from loan for pre-season: '+back.join('; ')+'.');
  return r;
 };
})();
