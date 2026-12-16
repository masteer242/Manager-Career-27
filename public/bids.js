'use strict';
/* ================= BIDS: transfer negotiations that take time =================
   Your bids for other clubs' players are no longer answered on the spot. You send a bid (fee + personal terms)
   and the selling club replies after the next week is played (Continue or Simulate):
     - they accept: the player answers your personal terms at the same time and, if he agrees, he signs.
     - they want more: they name their price. Pay it (instant, they already named it) or send a new bid.
     - the player turns your terms down: the fee stays agreed, improve the terms and send them again.
   Bids for your players work the same way: counter with your own price and the buying club answers after the
   next week. They pay it if it is within what they are prepared to spend, move up towards it if it is close,
   or walk away if it is far off.
   Replies that arrive on deadline day can still be settled in the week after the window shuts (grace week);
   anything left open after that lapses.
   Online rooms: all of this is local to your club, uses Math.random (quiet) and never touches the shared stream.
   Your completed deals still go through moveTo, which shares them with friends as before.
   Also moves the budget converter (loans.js) from the Club screen into Transfers. */

var BID_ACCEPT=0.92;      /* a club takes a bid of 92%+ of its asking price */
var BID_ROUNDS=2;         /* buyers walk away after this many counters above what they will pay */

function obList(){return G.obids||(G.obids=[]);}
function obById(id){return obList().filter(function(b){return b.id===id;})[0];}
function obOpen(pid){return obList().filter(function(b){return b.pid===pid&&b.st!=='done';})[0];}
function graceWeek(){return G.week===6||G.week===JAN_CLOSE+1;}
function canSettle(){return windowOpen()||graceWeek();}
function obNote(b,title,body){var m=addMsg('obid',title,body,{b:b.id,pid:b.pid,k:++b.k});m.read=false;return m;}
function obDone(b,res,title,body){b.st='done';b.res=res;b.y=G.year;obNote(b,title,body);}

/* ---------- your bids ---------- */
var negotiate0=negotiate;
negotiate=function(pid,off){
 var p=P(pid),c=U(),from=p&&p.club?C(p.club):null;
 if(!from)return negotiate0(pid,off);
 if(!windowOpen())return {ok:false,msg:'The transfer window is closed.'};
 if(p.club===G.user)return {ok:false,msg:'Already your player.'};
 var fee=Math.round((+off.fee||0)*100)/100,wage=+off.wage||0;
 if(!(fee>0))return {ok:false,msg:'Enter a fee.'};
 if(fee>c.tb)return {ok:false,msg:'You cannot afford that fee ('+fmtM(c.tb)+' available).'};
 if(sumWage(c)+wage>c.wb)return {ok:false,msg:'This would break your wage budget ('+fmtK(c.wb-sumWage(c))+'/wk spare).'};
 if(c.sq.length>=36)return {ok:false,msg:'Squad full (36 max). Sell or release someone first.'};
 if(p.fl.indexOf('L')>=0)return {ok:false,msg:p.nm+' will never leave '+from.nm+'.',hard:true};
 if(p.fl.indexOf('R')>=0)return {ok:false,msg:p.nm+' is playing out his career at '+from.nm+' and plans to join the coaching staff there.',hard:true};
 var b=obOpen(pid),upd=!!b;
 if(!b){G.obn=(G.obn||0)+1;b={id:G.obn,pid:pid,club:from.id,k:0,n:0};obList().unshift(b);}
 if(b.club!==from.id){b.club=from.id;b.ask=null;b.agreed=null;}
 b.fee=fee;b.wage=wage;b.yrs=off.years||4;b.role=off.role||'rot';b.st='wait';b.sent=G.week;b.y=G.year;b.n++;b.res=null;
 var terms=b.agreed&&fee>=b.agreed-1e-6;
 return {ok:true,pending:true,msg:(upd?'New bid sent: ':'Bid sent: ')+fmtM(fee)+' for '+p.nm+'. '+(terms?p.nm+"'s agent":from.nm)+' will reply after the next week is played.'};
};

/* the club's (and then the player's) answer, worked out when the next week is played */
function obResolve(b){
 var p=P(b.pid),s=C(b.club),c=U();
 if(!p||p.club!==b.club){obDone(b,'gone','Bid for '+(p?p.nm:'player')+' off',(p?p.nm:'The player')+' is no longer at '+(s?s.nm:'that club')+'.');return;}
 if(!(b.agreed&&b.fee>=b.agreed-1e-6)){
  var ask=askPrice(p,c),ok=b.ask?b.fee>=b.ask-1e-6:b.fee>=ask*BID_ACCEPT;
  if(!ok){
   var low=!b.ask&&b.fee<ask*0.55;
   if(!b.ask)b.ask=Math.round(ask*(0.97+R()*0.06)*(low?1.05:1)*10)/10;
   b.st='counter';
   obNote(b,s.nm+' want more for '+p.nm,s.nm+' rejected your '+fmtM(b.fee)+' bid'+(low?' and were not impressed by it':'')+'. They will let him go for '+fmtM(b.ask)+'. Pay it, or send a new bid.');
   return;
  }
  b.agreed=b.fee;
 }
 obTerms(b,false);
}
/* fee agreed: does the player take your personal terms? then sign him */
function obTerms(b,paid){
 var p=P(b.pid),s=C(b.club),c=U();
 var it=interest(p,c,{wage:b.wage,role:b.role});
 if(!it.ok){
  if(it.hard){obDone(b,'refused',p.nm+' will not join',s.nm+' accepted '+fmtM(b.agreed)+', but '+p.nm+' will not join you: '+it.reasons.join('; ')+'.');return {ok:false,msg:p.nm+' will not join you.'};}
  b.st='terms';b.demand=it.wage;
  obNote(b,p.nm+' rejected your terms',s.nm+' accepted '+fmtM(b.agreed)+', but '+p.nm+' turned down '+fmtK(b.wage)+'/wk: '+it.reasons.join('; ')+'. The fee stays agreed: improve the terms and send them again.');
  return {ok:false,msg:p.nm+' rejected your personal terms.'};
 }
 /* another club swoops in (offline only: an AI-to-AI move is not shared with friends) */
 if(!paid&&!(MP.on&&G.mp)&&(p.ovr>=68||p.pot>=80)){
  var pRival=G.set.real==='real'?0.38:G.set.real==='arcade'?0.06:0.2;
  if(R()<pRival+(p.pot>=86?0.12:0)){
   var cands=Object.keys(G.clubs).map(function(id){return G.clubs[id];}).filter(function(x){return x.id!==c.id&&x.id!==s.id&&x.tb>=b.agreed*0.9&&Math.abs(x.rep-demandRep(p))<14&&LG[x.lg].t<=LG[s.lg].t;});
   shuffle(cands);
   for(var i=0;i<Math.min(6,cands.length);i++){var rc=cands[i],r2=interest(p,rc,{role:'key'});if(r2.ok&&r2.score>it.score+4&&R()<0.7){
    moveTo(p,rc,Math.min(b.agreed*1.05,rc.tb),calcWage(p,rc.lg)*1.1,4);
    addNews('transfer','RIVALS WIN RACE: '+p.nm+' snubs '+c.nm+' and joins '+rc.nm);
    obDone(b,'rival','Gutted! '+p.nm+' chose '+rc.nm,rc.nm+' hijacked the deal and '+p.nm+' chose them over you.');
    return {ok:false,msg:rc.nm+' hijacked the deal.'};
   }}
  }
 }
 var why=b.agreed>c.tb?'you no longer have '+fmtM(b.agreed)+' in the transfer budget':sumWage(c)+b.wage>c.wb?'his wages no longer fit your wage budget':c.sq.length>=36?'your squad is full (36)':'';
 if(why){
  if(paid)return {ok:false,msg:'Cannot complete: '+why+'.'};
  b.st='counter';b.ask=b.agreed;
  obNote(b,p.nm+' deal on hold',s.nm+' and '+p.nm+' agreed, but '+why+'. Free up room, then press Pay to complete.');
  return {ok:false};
 }
 moveTo(p,c,b.agreed,b.wage,b.yrs||4);
 if(b.role==='key')p.pp=0.7;
 obDone(b,'signed','Signed: '+p.nm,p.nm+' joins from '+s.nm+' for '+fmtM(b.agreed)+' on '+fmtK(b.wage)+'/wk ('+b.yrs+' years).');
 return {ok:true,msg:p.nm+' has signed for '+c.nm+'!'};
}
/* pay the price the selling club named: they take it straight away */
function obPay(id){
 var b=obById(id);if(!b||b.st!=='counter')return {ok:false,msg:'That bid is no longer open.'};
 if(!canSettle())return {ok:false,msg:'The transfer window is closed.'};
 var p=P(b.pid),c=U();
 if(!p||p.club!==b.club){obDone(b,'gone','Bid off',(p?p.nm:'The player')+' has left.');return {ok:false,msg:'He has already left.'};}
 if(b.ask>c.tb)return {ok:false,msg:'You only have '+fmtM(c.tb)+' in the transfer budget.'};
 b.fee=b.ask;b.agreed=b.ask;
 return obTerms(b,true);
}
function obWithdraw(id){var b=obById(id);if(b&&b.st!=='done'){b.st='done';b.res='withdrawn';}}

/* ---------- bids for your players ---------- */
function bidMax(m){
 if(m.data.max==null){var p=P(m.data.pid),b=C(m.data.buyer);
  m.data.max=quiet(function(){return Math.max(m.data.fee,Math.min(b.tb,p.val*(1.05+R()*0.5)*(p.listed?0.92:1)));});}
 return m.data.max;
}
function bidCounter(mid,amt){
 var m=G.inbox.filter(function(x){return x.id===mid;})[0];if(!m||m.done)return {ok:false,msg:'That offer is no longer open.'};
 if(!windowOpen())return {ok:false,msg:'The window has shut: accept or reject what is on the table.'};
 amt=Math.round((+amt||0)*100)/100;
 if(!(amt>m.data.fee))return {ok:false,msg:'Your counter must be above their '+fmtM(m.data.fee)+' bid.'};
 bidMax(m);m.data.pend=amt;m.choice='You asked for '+fmtM(amt)+'. Waiting for their reply.';
 return {ok:true,msg:'Counter sent: '+fmtM(amt)+'. '+C(m.data.buyer).nm+' will reply after the next week is played.'};
}
function bidResolve(m){
 var p=P(m.data.pid),b=C(m.data.buyer),amt=m.data.pend,max=bidMax(m);m.data.pend=null;
 if(!p||p.club!==G.user||p.loan){m.done=true;m.choice='Off: he is no longer available.';return;}
 m.data.r=(m.data.r||0)+1;
 if(amt<=max+1e-6&&b.tb>=amt){
  m.done=true;m.choice='Sold for '+fmtM(amt)+' after your counter.';
  moveTo(p,b,amt,calcWage(p,b.lg),ri(3,5),true);
  addMsg('obid','Counter accepted: '+p.nm+' sold',b.nm+' agreed to your '+fmtM(amt)+' and '+p.nm+' has joined them.',{pid:p.id});
  return;
 }
 if(m.data.r>BID_ROUNDS||amt>max*1.35||max<=m.data.fee+0.01&&m.data.r>1){
  m.done=true;m.choice='They walked away after your '+fmtM(amt)+' counter.';
  addMsg('obid',b.nm+' walk away from '+p.nm,b.nm+' will not pay '+fmtM(amt)+' and have pulled out.',{pid:p.id});
  return;
 }
 var old=m.data.fee,nf=Math.max(old,Math.round(Math.min(max,(old+amt)/2+(max-old)*0.5)*100)/100),fin=nf>=max-0.01;
 m.data.fee=nf;m.read=false;m.title=(fin?'Final offer for ':'Improved offer for ')+p.nm;
 m.body=b.nm+' will not pay '+fmtM(amt)+(nf>old+0.001?'. They have raised their bid to '+fmtM(nf):'. They are staying at '+fmtM(nf))+(fin?', and say that is as high as they will go.':'.');
 m.choice='';
 G.inbox.splice(G.inbox.indexOf(m),1);G.inbox.unshift(m);
}
var bidAction0=bidAction;
bidAction=function(mid,act,amt){
 var m=G.inbox.filter(function(x){return x.id===mid;})[0];
 if(m&&!m.done&&act==='accept'&&!canSettle()){m.done=true;m.choice='Lapsed when the window shut.';return {ok:false,msg:'The window has shut.'};}
 if(act==='counter')return bidCounter(mid,amt);
 if(m&&act!=='accept')m.data.pend=null;
 return bidAction0(mid,act);
};

/* ---------- the week ---------- */
function bidsWeek(){
 if(!G)return;
 quiet(function(){
  if(graceWeek()){   /* the week after deadline day: whatever is still open lapses now */
   obList().forEach(function(b){if(b.st!=='done'){b.st='done';b.res='lapsed';}});
   G.inbox.forEach(function(m){if(m.type==='bid'&&!m.done){m.done=true;m.choice=m.choice||'Lapsed when the window shut.';}});
   return;
  }
  obList().filter(function(b){return b.st==='wait';}).forEach(obResolve);
  G.inbox.filter(function(m){return m.type==='bid'&&!m.done&&m.data.pend;}).forEach(bidResolve);
 });
 /* keep a short history */
 var ob=obList(),keep=ob.filter(function(b){return b.st!=='done';}).concat(ob.filter(function(b){return b.st==='done';}).slice(0,25));
 G.obids=ob.filter(function(b){return keep.indexOf(b)>=0;});
}
/* once per week, before it is played. Online this runs in MP.gate, before this week's transfer list is sent,
   so friends move the player at the same point as you do */
function bidsTick(){if(!G||G.week>=46)return;var t=tAbs();if(G.obT===t)return;G.obT=t;bidsWeek();}
(function(){
 var sw=stepWeek;
 stepWeek=function(){bidsTick();return sw.apply(this,arguments);};
 if(typeof MP!=='undefined'){
  if(MP.gate){var gt=MP.gate;MP.gate=function(){if(MP.on&&G&&G.mp&&!MP.wait)bidsTick();return gt.apply(this,arguments);};}
  if(MP.adopt){var ad=MP.adopt;MP.adopt=function(){var r=ad.apply(this,arguments);if(G){G.obids=[];G.obT=null;}return r;};}
 }
 /* computer clubs only: a friend's club cannot answer an inbox bid */
 var ib=incomingBids;
 incomingBids=function(){
  var n=G.mid,r=ib.apply(this,arguments);
  if(MP.on&&G.mp)G.inbox.forEach(function(m){if(m.id>n&&m.type==='bid'&&MP.isFriendClub(m.data.buyer)){m.done=true;m.choice='';m.hide=1;}});
  if(MP.on&&G.mp)G.inbox=G.inbox.filter(function(m){return !m.hide;});
  return r;
 };
})();

/* ---------- screens ---------- */
var OB_ST={wait:['Waiting for a reply','a'],counter:['They want more','w'],terms:['Terms rejected','w'],done:['','mut']};
var OB_RES={signed:['Signed','g'],gone:['Player left','mut'],refused:['Player refused','b'],rival:['Hijacked','b'],withdrawn:['Withdrawn','mut'],lapsed:['Lapsed (window shut)','mut'],replaced:['Replaced','mut']};
function obActions(b){
 if(b.st==='counter'&&canSettle())return '<button class="btn p sm" data-a="obpay" data-id="'+b.id+'">Pay '+fmtM(b.ask)+'</button>'+(windowOpen()?'<button class="btn sm" data-a="obre" data-id="'+b.id+'">Make a new bid</button>':'')+'<button class="btn d sm" data-a="obwd" data-id="'+b.id+'">Walk away</button>';
 if(b.st==='terms'&&windowOpen())return '<button class="btn p sm" data-a="obre" data-id="'+b.id+'">Improve terms</button><button class="btn d sm" data-a="obwd" data-id="'+b.id+'">Walk away</button>';
 if(b.st==='wait')return '<button class="btn sm" data-a="obre" data-id="'+b.id+'">Change bid</button><button class="btn d sm" data-a="obwd" data-id="'+b.id+'">Withdraw</button>';
 return '';
}
function obStatus(b){
 var p=P(b.pid),s=C(b.club),t=b.st==='done'?(OB_RES[b.res]||['Closed','mut']):OB_ST[b.st];
 var line=b.st==='wait'?'Your bid: '+fmtM(b.fee)+' + '+fmtK(b.wage)+'/wk. Reply after the next week.':
  b.st==='counter'?'You bid '+fmtM(b.fee)+'. They want '+fmtM(b.ask)+'.':
  b.st==='terms'?'Fee agreed at '+fmtM(b.agreed)+'. He wants about '+fmtK(b.demand||0)+'/wk.':
  b.res==='signed'?'Signed for '+fmtM(b.agreed)+'.':'Last bid '+fmtM(b.fee)+'.';
 return {p:p,s:s,t:t,line:line};
}
function myBidsHtml(){
 var ob=obList();
 if(!ob.length)return '<div class="mut" style="padding:10px">No bids yet. Open a player at another club and submit an offer: the club replies after the next week is played.</div>';
 return '<table><tr><th>Player</th><th>Club</th><th>Status</th><th></th><th></th></tr>'+ob.map(function(b){var x=obStatus(b);if(!x.p)return '';
  return '<tr><td>'+pb(x.p.pos)+' <a href="#" data-a="pl" data-id="'+x.p.id+'">'+esc(x.p.nm)+'</a> <span class="mut sm">'+x.p.age+' · '+ovrStr(x.p)+'</span></td><td>'+(x.s?esc(x.s.nm):'')+'</td><td><b class="'+x.t[1]+'">'+x.t[0]+'</b><div class="sm mut">'+esc(x.line)+'</div></td><td></td><td><div class="row wrap" style="gap:4px">'+obActions(b)+'</div></td></tr>';}).join('')+'</table>';
}
function incomingBidHtml(m,inbox){
 var s='';
 if(!m.done){
  var ok=canSettle(),wait=!!m.data.pend;
  s+='<div class="row wrap" style="margin-top:6px;gap:6px">'+(ok?'<button class="btn p sm" data-a="bid" data-m="'+m.id+'" data-v="accept">Accept '+fmtM(m.data.fee)+'</button>':'');
  if(windowOpen()&&!wait)s+='<label class="f sm" style="flex-direction:row;align-items:center;gap:4px">Counter £m<input id="bc-'+m.id+'" type="number" step="0.5" min="0" value="'+(Math.ceil(m.data.fee*1.2*2)/2)+'" style="width:80px"></label><button class="btn sm" data-a="bidcounter" data-m="'+m.id+'">Send counter</button>';
  s+='<button class="btn d sm" data-a="bid" data-m="'+m.id+'" data-v="reject">Reject</button>'+(inbox?'<button class="btn sm" data-a="pl" data-id="'+m.data.pid+'">View player</button>':'')+'</div>';
  if(wait)s+='<div class="sm a" style="margin-top:4px">'+esc(m.choice)+'</div>';
 }else s+='<div class="sm mut">'+esc(m.choice||'')+'</div>';
 return s;
}
function bidMsgHtml(m,inbox){
 if(m.type==='bid')return incomingBidHtml(m,inbox);
 if(m.type==='obid'&&m.data&&m.data.b){var b=obById(m.data.b);if(b&&b.st!=='done'&&m.data.k===b.k)return '<div class="row wrap" style="margin-top:6px;gap:6px">'+obActions(b)+'<button class="btn sm" data-a="pl" data-id="'+b.pid+'">View player</button></div>';}
 return '';
}
function offersHtml(){
 var ms=G.inbox.filter(function(m){return m.type==='bid';}).slice(0,20);
 return '<div class="mut sm" style="margin:6px 0">Accept, reject, or counter with your own price: the buying club answers after the next week is played. Ask for too much and they may walk away.</div>'+
  (ms.length?ms.map(function(m){return '<div class="msg '+(m.done?'done':'')+'"><b>'+esc(m.title)+'</b><div class="sm">'+esc(m.body)+'</div>'+incomingBidHtml(m,false)+'</div>';}).join(''):'<div class="mut">No offers yet. List players for sale to attract bids.</div>');
}

(function(){
 /* budget converter: Transfers, not Club */
 var club=SCR.club;
 SCR.club=function(){return club.apply(this,arguments).replace(budgetCard(),'');};
 var tr=SCR.transfers;
 SCR.transfers=function(){
  var tab=UI.tab.tr||'search',h=tr.apply(this,arguments),open=obList().filter(function(b){return b.st!=='done';}).length,act=obList().filter(function(b){return b.st==='counter'||b.st==='terms';}).length;
  h=h.replace('(wages never reduce your transfer budget)</span>','(wages never reduce your transfer budget)</span> <button class="btn sm" data-a="ttab" data-t="budget">💱 Convert budget</button>');
  var mine='<button class="tab '+(tab==='mybids'?'on':'')+'" data-a="ttab" data-t="mybids">My bids'+(open?' ('+open+')':'')+(act?' <b class="w">●</b>':'')+'</button><button class="tab '+(tab==='budget'?'on':'')+'" data-a="ttab" data-t="budget">💱 Budget</button>';
  h=h.replace(/<button class="tab (on)?" data-a="ttab" data-t="bids">/,function(x){return mine+x;});
  if(tab==='bids'||tab==='mybids'||tab==='budget'){
   var i=h.indexOf('</div>',h.indexOf('<div class="tabs">'))+6;
   h=h.slice(0,i)+(tab==='mybids'?'<div class="card" style="padding:6px">'+myBidsHtml()+'</div>':tab==='budget'?budgetCard():offersHtml());
  }
  return h;
 };
 /* the player screen shows where your bid stands */
 var pm=plModal;
 plModal=function(id){
  var r=pm.apply(this,arguments),b=obOpen(id),res=$('#of-res');
  if(b&&res&&res.parentNode){var x=obStatus(b);res.parentNode.insertAdjacentHTML('beforebegin','<div class="card"><h3>Your bid</h3><b class="'+x.t[1]+'">'+x.t[0]+'</b><div class="sm mut">'+esc(x.line)+'</div><div class="row wrap" style="margin-top:6px;gap:6px">'+obActions(b).replace(/<button class="btn( p)? sm" data-a="obre"[^<]*<\/button>/,'')+'</div></div>');
   var f=$('#of-fee'),w=$('#of-wage'),y=$('#of-yrs'),ro=$('#of-role');
   if(f)f.value=(b.st==='terms'?b.agreed:b.st==='counter'?Math.max(b.fee,Math.round((b.fee+b.ask)/2*10)/10):b.fee).toFixed(1);
   if(w)w.value=Math.round(b.st==='terms'&&b.demand?Math.max(b.wage,b.demand*1.05):b.wage);
   if(y)y.value=b.yrs;if(ro)ro.value=b.role;
   var btn=document.querySelector('[data-a="offer"][data-id="'+id+'"]');if(btn)btn.textContent=b.st==='terms'?'Send improved terms':'Send new bid';
  }
  return r;
 };
})();
Object.assign(ACT,{
 offer:function(d){
  var id=d.id,p=P(id),fe=$('#of-fee'),fee=fe?+fe.value:0,wage=+$('#of-wage').value,yrs=+$('#of-yrs').value,role=$('#of-role').value;
  var r=p.club?negotiate(id,{fee:fee,wage:wage,years:yrs,role:role}):signUnattached(id,wage,yrs,false);
  var box=$('#of-res');if(box)box.innerHTML='<b class="'+(r.ok?'g':'b')+'">'+esc(r.msg)+'</b>'+(r.demand?' <button class="btn sm" data-a="usewage" data-v="'+Math.round(r.demand*1.05)+'">Raise wage offer</button>':'');
  if(r.ok){setTimeout(function(){closeModal();render();toast(r.msg);},r.pending?1400:900);}
 },
 obpay:function(d){var r=obPay(+d.id);if(r&&r.msg)toast(r.msg);closeModal();render();},
 obre:function(d){var b=obById(+d.id);if(b)plModal(b.pid);},
 obwd:function(d){obWithdraw(+d.id);closeModal();render();toast('Bid withdrawn.');},
 bidcounter:function(d){var el=$('#bc-'+d.m),r=bidCounter(+d.m,el?el.value:0);toast(r.msg);render();}
});
