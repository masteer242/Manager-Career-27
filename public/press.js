'use strict';
/* ================= PRESS CONFERENCE: a few questions after every match =================
   Answers change squad morale, board trust, team spirit, chemistry and single players' morale.
   Questions are drawn inside seeded() and answers have fixed effects, so online rooms stay in sync. */

/* answers nudge things: a press conference matters, but less than results */
var PRESS_SCALE={mor:0.4,board:0.15,tc:0.3,chem:0.3,pm:0.8,pf:1};
function pressScale(fx){var o={};Object.keys(fx).forEach(function(k){var v=Math.round(fx[k]*(PRESS_SCALE[k]||1)*10)/10;if(v)o[k]=v;});return o;}
function pressMor(q,x){if(q)q.mor=clamp((q.mor||65)+x,5,100);}
/* fx keys: mor (whole squad), board (board confidence), tc (team spirit), chem (squad chemistry),
   pm (that player's morale), pf (that player's form) */
function pressApply(fx,pid){
 var c=U(),sq=squad(c),p=pid?P(pid):null;
 if(fx.mor)sq.forEach(function(q){pressMor(q,fx.mor);});
 if(fx.board&&G.board)G.board.conf=clamp(G.board.conf+fx.board,0,100);
 if(fx.tc)c.tc=clamp(c.tc+fx.tc,5,100);
 if(fx.chem)sq.forEach(function(q){q.chem=clamp((q.chem||50)+fx.chem,0,100);});
 if(p&&p.club===G.user){if(fx.pm)pressMor(p,fx.pm);if(fx.pf)p.form=clamp((p.form||0)+fx.pf,-9,9);}
}
function pressFxText(fx,pid){
 var p=pid?P(pid):null,out=[];
 function t(v,l){if(v)out.push('<span class="'+(v>0?'g':'b')+'">'+l+' '+(v>0?'+':'')+v+'</span>');}
 t(fx.mor,'Squad morale');t(fx.board,'Board trust');t(fx.tc,'Team spirit');t(fx.chem,'Chemistry');
 if(p){t(fx.pm,esc(p.nm.split(' ').slice(-1)[0])+' morale');t(fx.pf,esc(p.nm.split(' ').slice(-1)[0])+' form');}
 return out.length?out.join(' · '):'<span class="mut">No real effect</span>';
}

/* ---- question bank ---- */
function pressResultQ(x){
 var d=x.gf-x.ga,o=esc(x.opp.nm);
 if(d>=3)return {q:'A '+x.gf+'-'+x.ga+' win over '+o+'. Was that the perfect performance?',a:[
  ['The players were magnificent. All credit to them.',{mor:3,tc:1}],
  ['It shows the work we do on the training ground.',{board:2,chem:1}],
  ['We can still do better. Nobody gets carried away.',{mor:-1,board:1,tc:1}]]};
 if(d>0)return {q:(x.lg?'Three points against ':'A win over ')+o+'. How pleased are you?',a:[
  ['Delighted. That was a proper team performance.',{mor:2,tc:1}],
  ['A win is a win, but we made it hard for ourselves.',{board:1,mor:-1,chem:1}],
  ['That\'s exactly what we planned for.',{board:1.5}]]};
 if(d===0)return {q:'A '+x.gf+'-'+x.ga+' draw with '+o+'. Two points dropped or a point gained?',a:[
  [x.diff>3?'A point gained against a very good side.':'A point is a point. We go again.',x.diff>3?{mor:2,board:1}:{mor:1}],
  ['Two points dropped. That\'s not good enough for this club.',{board:1.5,mor:-2,tc:1}],
  ['The referee cost us the win today.',{tc:1.5,board:-1}]]};
 if(d<=-3)return {q:'A '+x.ga+'-'+x.gf+' defeat to '+o+'. Is your job under threat?',a:[
  ['I take full responsibility. It\'s on me to fix it.',{board:2,mor:1}],
  ['The players let themselves and the fans down.',{mor:-4,tc:-2,board:1}],
  ['One bad day doesn\'t change what we\'re building.',{mor:1,tc:1,board:-2}]]};
 return {q:'A narrow defeat to '+o+'. What went wrong?',a:[
  ['Fine margins. We\'ll learn from it.',{mor:1,tc:0.5}],
  ['We weren\'t sharp enough. Training will be tough this week.',{mor:-2,board:1.5,chem:1}],
  ['Some big decisions went against us.',{tc:1,board:-1}]]};
}
var PRESS_Q=[
 /* man of the match */
 function(x){var p=x.motm;if(!p)return null;return {pid:p.id,q:p.nm+' was outstanding today. Is he the best player in the league right now?',a:[
  ['Absolutely. He\'s world class.',{pm:8,tc:-1}],
  ['He was brilliant, but football is a team game.',{pm:3,tc:1.5}],
  ['He can still get a lot better.',{pm:-3,pf:1}]]};},
 /* poor performer */
 function(x){var p=x.worst;if(!p)return null;return {pid:p.id,q:p.nm+' struggled today. Will he keep his place?',a:[
  ['He has my full backing. Everyone has off days.',{pm:6,board:-0.5}],
  ['Everyone has to earn their place in this team.',{pm:-5,tc:1,board:0.5}],
  ['I won\'t talk about individuals.',{pm:1}]]};},
 /* young scorer */
 function(x){var p=x.kid;if(!p)return null;return {pid:p.id,q:'A goal for '+p.age+'-year-old '+p.nm+'. Is he the future of this club?',a:[
  ['He\'s going to be a superstar.',{pm:7,pf:1,board:0.5}],
  ['He\'s doing well but we\'ll keep his feet on the ground.',{pm:3,chem:1}],
  ['He still has a long way to go.',{pm:-4}]]};},
 /* red card */
 function(x){var p=x.red;if(!p)return null;return {pid:p.id,q:'Was the red card for '+p.nm+' deserved?',a:[
  ['No. It was a terrible decision.',{tc:2,board:-1.5,pm:3}],
  ['I\'ll speak to him privately.',{pm:1,board:0.5}],
  ['It was stupid and he let the team down.',{pm:-7,board:1.5,tc:-1}]]};},
 /* injury */
 function(x){var p=x.inj;if(!p)return null;return {pid:p.id,q:p.nm+' went off injured. How big a blow is that?',a:[
  ['Huge, but others will step up.',{tc:1.5,pm:2}],
  ['We have a strong squad. We\'ll cope.',{mor:1,board:0.5}],
  ['We need to look at our medical work.',{board:-0.5,mor:-1}]]};},
 /* winning run */
 function(x){if(x.wins<3)return null;return {q:x.wins+' wins in a row. Can you win the league?',a:[
  ['Yes. We\'re going for it.',{mor:3,board:-1}],
  ['One game at a time.',{board:1,tc:0.5}],
  ['Others are the favourites, not us.',{mor:-1,tc:1}]]};},
 /* bad run */
 function(x){if(x.noWin<4)return null;return {q:x.noWin+' games without a win. Are the players still behind you?',a:[
  ['Completely. The dressing room is together.',{tc:2,board:-1}],
  ['Some players need to look at themselves.',{mor:-3,board:1.5,tc:-1}],
  ['Results will come. I\'m not worried.',{mor:1,board:-0.5}]]};},
 /* table */
 function(x){if(x.pos==null||x.target==null||G.week<8)return null;var ahead=x.pos<=x.target;
  return ahead?{q:'You\'re '+ordN(x.pos)+' in the table, ahead of what the board asked for. Are you raising your sights?',a:[
   ['Why not? This group can achieve anything.',{mor:3,board:-1.5}],
   ['We stay humble and keep working.',{board:1.5,chem:1}],
   ['It\'s a long season. It means nothing yet.',{tc:1}]]}
  :{q:'You\'re '+ordN(x.pos)+', behind the board\'s target. Can you turn it round?',a:[
   ['Yes. I\'m confident we\'ll get there.',{mor:2,board:1}],
   ['We need time. The board know that.',{board:-2,tc:1}],
   ['We\'ve had some bad luck, nothing more.',{mor:1,board:-0.5}]]};},
 /* next opponent */
 function(x){var o=x.next;if(!o)return null;var strong=top11(o)>top11(U())+3;return {q:'Next up is '+o.nm+'. What\'s the message?',a:[
  ['We fear nobody.',strong?{mor:3,board:-1}:{mor:2}],
  ['Huge respect for them. We\'ll need to be at our best.',{board:1,tc:0.5}],
  ['We only focus on ourselves.',{chem:1.5}]]};},
 /* transfer window */
 function(x){if(!windowOpen())return null;return {q:'Will you strengthen the squad before the window shuts?',a:[
  ['I trust this group completely.',{mor:3,tc:1,board:-0.5}],
  ['The board know what we need. Over to them.',{board:-2,mor:-1}],
  ['Only if the right player becomes available.',{board:1.5}]]};},
 /* board relationship */
 function(x){if(!G.board)return null;return {q:'Are you getting enough support from the board?',a:[
  ['Full support. We\'re all on the same page.',{board:3}],
  ['We need more investment to compete.',{board:-3,mor:1}],
  ['No comment.',{}]]};},
 /* dressing room */
 function(x){return {q:'How would you describe the mood in the dressing room?',a:[
  ['It\'s the best group I\'ve worked with.',{chem:2,mor:1}],
  ['Competitive. Nobody is guaranteed a shirt.',{tc:1,mor:-1,board:1}],
  ['Focused. That\'s all that matters.',{tc:0.5}]]};}
];
function ordN(n){var s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0]);}

/* ---- build after the week's matches ---- */
function pressAfter(userRes){
 var u=userRes[userRes.length-1];if(!u||!u.res)return;
 var res=u.res,home=res.h===G.user,c=U();
 var x={res:res,gf:home?res.gh:res.ga,ga:home?res.ga:res.gh,opp:C(home?res.a:res.h)};
 x.diff=top11(x.opp)-top11(c);
 var mine=(home?res.sh:res.sa)||[],starters=(home?res.xh:res.xa)||[];
 var own=function(id){var p=P(id);return p&&p.club===G.user?p:null;};
 var best=null,bv=0,worst=null,wv=99;
 mine.forEach(function(id){var r=res.rat[id],mn=res.mins[id]||0;if(r==null||mn<45||!own(id))return;if(r>bv){bv=r;best=id;}if(starters.indexOf(id)>=0&&r<wv){wv=r;worst=id;}});
 x.motm=bv>=7.6?own(best):null;
 x.worst=wv<=5.7&&worst!==best?own(worst):null;
 res.ev.forEach(function(e){if(e.c!==G.user)return;var p=own(e.p);if(!p)return;
  if(e.t==='G'&&p.age<=20&&!x.kid)x.kid=p;if(e.t==='R'&&!x.red)x.red=p;if(e.t==='I'&&!x.inj&&p.ovr>=top11(c)-6)x.inj=p;});
 var f=c.form||[],wins=0,nw=0;for(var i=f.length-1;i>=0&&f[i]>0;i--)wins++;for(var j=f.length-1;j>=0&&f[j]<=0;j--)nw++;
 x.wins=wins;x.noWin=nw;
 x.lg=u.t==='lg';
 if(u.t==='lg'){var rk=sortTable(c.lg);x.pos=rk.indexOf(c.id)+1;x.target=G.board&&G.board.lg;}
 var nf=nextFixture();if(nf&&nf.f.length){var nx=nf.f[0];x.next=C(nx.h===G.user?nx.a:nx.h);}
 seeded('press|'+G.user,function(){
  var qs=[pressResultQ(x)],pool=[];
  PRESS_Q.forEach(function(fn){var q=fn(x);if(q)pool.push(q);});
  /* player stories first, then general questions */
  var hot=pool.filter(function(q){return q.pid;}),gen=pool.filter(function(q){return !q.pid;});
  shuffle(hot);shuffle(gen);
  hot.concat(gen).slice(0,2).forEach(function(q){qs.push(q);});
  pressArchive();
  G.press={id:(G.press?G.press.id:0)+1,w:G.week,y:G.year,comp:u.comp,h:res.h,a:res.a,gh:res.gh,ga:res.ga,qs:qs.map(function(q){return {q:q.q,pid:q.pid||null,a:q.a.map(function(a){return {t:a[0],fx:pressScale(a[1])};}),pick:null};}),done:false};
 });
}
/* past press conferences, newest first, for the Press room (answers are only a record: no effects here) */
function pressArchive(){
 var pr=G.press;if(!pr)return;
 if(!G.pressLog)G.pressLog=[];
 if(G.pressLog.length&&G.pressLog[0].id===pr.id)return;
 G.pressLog.unshift(pr);if(G.pressLog.length>12)G.pressLog.length=12;
}
function pressPending(){return G&&G.press&&!G.press.done?G.press:null;}
function pressAnswer(qi,ai){
 var pr=pressPending();if(!pr)return;var q=pr.qs[qi];if(!q||q.pick!=null)return;
 q.pick=ai;pressApply(q.a[ai].fx,q.pid);
 if(pr.qs.every(function(z){return z.pick!=null;}))pr.done=true;
}
function pressSkip(){var pr=pressPending();if(!pr)return;pr.qs.forEach(function(q){if(q.pick==null)q.pick=-1;});pr.done=true;pr.skipped=1;}

/* ---- UI: the Press room is its own section in the menu ---- */
function pressQs(pr,live){
 var out='',cur=-1;pr.qs.forEach(function(q,i){if(cur<0&&q.pick==null)cur=i;});
 pr.qs.forEach(function(q,i){
  if(live&&cur>=0&&i>cur)return;
  out+='<div class="card press-q" style="--ca:#f472b6;border-top-width:1px;margin-bottom:8px"><div><b>Q'+(i+1)+'.</b> '+esc(q.q)+'</div>';
  if(q.pick==null)out+=live?q.a.map(function(a,k){return '<button class="opt" data-a="pressans" data-q="'+i+'" data-i="'+k+'">'+esc(a.t)+'</button>';}).join(''):'<div class="sm mut" style="margin-top:6px">Not answered.</div>';
  else if(q.pick>=0)out+='<div class="sm a" style="margin-top:6px">→ "'+esc(q.a[q.pick].t)+'"</div><div class="sm" style="margin-top:3px">'+pressFxText(q.a[q.pick].fx,q.pid)+'</div>';
  else out+='<div class="sm mut" style="margin-top:6px">Your assistant fielded this one.</div>';
  out+='</div>';
 });
 return out;
}
function pressTotal(pr){
 var tot={};pr.qs.forEach(function(q){if(q.pick==null||q.pick<0)return;var fx=q.a[q.pick].fx;['mor','board','tc','chem'].forEach(function(k){if(fx[k])tot[k]=Math.round(((tot[k]||0)+fx[k])*10)/10;});});
 return pr.skipped&&!pr.qs.some(function(q){return q.pick>=0;})?'<span class="mut">You sent your assistant. Nothing changed.</span>':pressFxText(tot);
}
function pressHead(pr){var h=C(pr.h),a=C(pr.a);return esc(pr.comp)+' · '+esc(h.nm)+' '+pr.gh+'-'+pr.ga+' '+esc(a.nm)+' · '+dateOf(pr.w,pr.y);}
function pressHTML(){
 var pr=G.press;if(!pr)return '';
 var out=pressQs(pr,true);
 if(pr.done)out+='<div class="card" style="--ca:var(--acc)"><b>Overall</b><div class="sm" style="margin-top:4px">'+pressTotal(pr)+'</div></div>';
 else out+='<button class="btn sm" data-a="pressskip">Send the assistant instead</button>';
 return out;
}
SCR.press=function(){
 var pr=pressPending(),last=G.press,h='<h2>Press room</h2>';
 if(pr)h+='<div class="press-hero"><span class="mic">🎤</span><div style="flex:1;min-width:200px"><b style="font-size:16px">The media are waiting</b><div class="sm mut">'+pressHead(pr)+'</div></div></div>'+pressHTML();
 else if(last&&last.done&&last.w===G.week&&last.y===G.year)h+='<div class="press-hero"><span class="mic">🎤</span><div style="flex:1;min-width:200px"><b style="font-size:16px">Press conference finished</b><div class="sm mut">'+pressHead(last)+'</div></div></div>'+pressHTML();
 else h+='<div class="press-hero"><span class="mic">🎤</span><div style="flex:1;min-width:200px"><b style="font-size:16px">No press conference right now</b><div class="sm mut">The media want a word after every match. Your answers move squad morale, team spirit, chemistry, board trust and single players\' morale.</div></div></div>';
 var cur=pr||(last&&last.done&&last.w===G.week&&last.y===G.year);
 var log=(G.pressLog||[]).filter(function(p){return !(cur&&G.press&&p.id===G.press.id);});
 if(log.length)h+='<h3 style="margin-top:16px">Earlier press conferences</h3>'+log.map(function(p){return '<details class="card" style="--ca:#a78bfa;border-top-width:1px"><summary style="cursor:pointer"><b>'+pressHead(p)+'</b><div class="sm" style="margin-top:4px">'+pressTotal(p)+'</div></summary><div style="margin-top:10px">'+pressQs(p,false)+'</div></details>';}).join('');
 return h;
};
function pressCard(){
 var pr=pressPending();if(!pr)return '';
 return '<div class="press-hero" style="padding:10px 14px"><span class="mic" style="font-size:24px">🎤</span><b style="flex:1;min-width:180px">The media are waiting for your post-match press conference.</b><button class="btn p sm" data-a="go" data-s="press">Go to the Press room</button></div>';
}
function pressOpen(){UI.screen='press';closeModal();render();}
Object.assign(ACT,{
 pressopen:function(){pressOpen();},
 pressans:function(d){pressAnswer(+d.q,+d.i);if(pressPending()===null)pressArchive();pressOpen();},
 pressskip:function(){pressSkip();pressArchive();pressOpen();},
 pressclose:function(){closeModal();render();}
});
(function(){
 var home=SCR.home;
 if(home)SCR.home=function(){return pressCard()+home.apply(this,arguments);};
 /* Press room in the menu, after the inbox, with a badge while the media are waiting */
 var i=-1;NAV.forEach(function(n,k){if(n[0]==='inbox')i=k;});NAV.splice(i+1,0,['press','🎤','Press']);
})();
