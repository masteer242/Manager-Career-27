'use strict';
/* ================= STAFF POACHING: build your backroom team by luring staff from other clubs =================
   Two ways to run your staff, picked when you start a career (UI.setup.staffMode, kept in G.staffMode):
   - 'poach' (default): no paid courses. A staff market lists named coaches, physios, assistants, heads of
     youth and scouts working at other clubs (plus a few out of work). You pay their club compensation and
     make an approach. Whether they say yes depends on how big your club is next to theirs and how generous
     your offer is. Someone who turns you down will not talk again until the market refreshes, so you have to
     pick your targets. The market refreshes in pre-season and in January.
   - 'upgrade': the old way. Spend transfer budget to send your own staff on courses (staff.js).
   Everything is local to your club: computer clubs' ratings are never changed and only Math.random is used
   (quiet), so the shared random stream of online rooms is untouched. */

var STAFF_MODES={
 poach:{n:'Poach staff',d:'Lure the best coaches, physios and scouts away from other clubs. Bigger clubs find it easier. Default.'},
 upgrade:{n:'Upgrade staff',d:'Keep your own staff and pay for courses to raise their stars.'}
};
var SMK_ROLES=[ /* key, group, role, label, icon */
 ['att','coach','att','Attacking coach','⚽'],['mid','coach','mid','Midfield coach','🎯'],['def','coach','def','Defending coach','🛡️'],['gk','coach','gk','Goalkeeping coach','🧤'],
 ['head','physio','head','Head physio','🩺'],['rehab','physio','rehab','Rehab physio','🩹'],['fit','physio','fit','Fitness physio','💪'],
 ['asst','asst','asst','Assistant manager','📋'],['ych','ych','ych','Head of youth','🎓'],['scout','scout','scout','Scout','🔭']
];
var SMK_SIZE=44,SMK_REFRESH=[1,27];
function staffMode(){return G&&G.staffMode==='upgrade'?'upgrade':'poach';}
function smkRole(k){return SMK_ROLES.filter(function(r){return r[0]===k;})[0];}

/* what you have now in a role */
function smkMine(c,k){
 ensureStaff(c);var t=c.st.team;
 var ci=STAFF_SLOTS.coach.map(function(s){return s.r;}).indexOf(k);if(ci>=0)return t.coach[ci];
 var pi=STAFF_SLOTS.physio.map(function(s){return s.r;}).indexOf(k);if(pi>=0)return t.physio[pi];
 if(k==='asst')return t.asst;
 if(k==='ych')return {nm:'Head of youth',ab:clamp(Math.round(c.st.ych||1),1,5)};
 if(k==='scout'){var sc=c.st.scouts;if(sc.length<MAX_SCOUTS)return null;return sc.slice().sort(function(a,b){return a.ab-b.ab;})[0];}
 return null;
}

/* ---------- the market ---------- */
function smkBuild(){
 var me=U();if(!me)return;
 var ids=Object.keys(G.clubs).filter(function(id){var c=G.clubs[id];return id!==G.user&&c&&c.st&&!humanClub(c);});
 var list=[];
 quiet(function(){
  /* weighted towards bigger clubs: that is where the best staff work */
  var pool=ids.map(function(id){return {id:id,w:Math.pow(Math.max(5,G.clubs[id].rep),1.6)*Math.random()};}).sort(function(a,b){return b.w-a.w;}).slice(0,SMK_SIZE-8);
  pool.forEach(function(o,n){
   var c=G.clubs[o.id],r=SMK_ROLES[Math.floor(Math.random()*SMK_ROLES.length)];
   var base=r[1]==='physio'?c.st.physio:r[1]==='asst'?c.st.asst:r[1]==='ych'?c.st.ych:c.st.coach;
   var ab=clamp(Math.round(base+(Math.random()<0.3?1:0)-(Math.random()<0.2?1:0)),1,5);
   list.push({id:'k'+G.year+'_'+G.week+'_'+n,k:r[0],nm:staffName(),ab:ab,cl:o.id,age:30+Math.floor(Math.random()*30)});
  });
  for(var i=0;i<8;i++){
   var r2=SMK_ROLES[Math.floor(Math.random()*SMK_ROLES.length)];
   list.push({id:'k'+G.year+'_'+G.week+'_f'+i,k:r2[0],nm:staffName(),ab:clamp(1+Math.floor(Math.random()*3.4),1,4),cl:null,age:35+Math.floor(Math.random()*30)});
  }
 });
 G.smk={y:G.year,w:G.week,list:list,no:{}};
}
function smkEnsure(){if(!G.smk||!G.smk.list)smkBuild();return G.smk;}
function smkTheirRep(s){var c=s.cl&&C(s.cl);return c?c.rep:0;}
/* compensation to their club (free agents: a signing-on fee) */
function smkFee(s,big){
 var c=s.cl&&C(s.cl),f=c?(s.ab*s.ab*0.3+0.3)*(0.6+c.rep/100):0.1+s.ab*0.15;
 return Math.round(f*(big?1.5:1)*10)/10;
}
/* chance they say yes: free agents nearly always; club staff move up, not down */
function smkChance(s,big){
 var me=U();if(!s.cl)return 0.92;
 var p=0.5+(me.rep-smkTheirRep(s))/55+(big?0.22:0)-(s.ab>=5?0.08:0);
 return clamp(p,0.05,0.95);
}
function smkApproach(id,big){
 var me=U(),M=smkEnsure(),s=M.list.filter(function(x){return x.id===id;})[0];
 if(!s)return {ok:false,msg:'They are no longer available.'};
 if(M.no[id])return {ok:false,msg:s.nm+' has already turned you down.'};
 var fee=smkFee(s,big);if(me.tb<fee)return {ok:false,msg:'Not enough transfer budget ('+fmtM(fee)+' needed).'};
 var cur=smkMine(me,s.k);
 if(cur&&cur.ab>=s.ab&&s.k!=='scout')return {ok:false,msg:'Your '+smkRole(s.k)[3].toLowerCase()+' is already as good.'};
 var yes=quiet(function(){return Math.random()<smkChance(s,big);});
 var from=s.cl?C(s.cl).nm:'';
 if(!yes){
  M.no[id]=1;if(big)me.tb-=Math.round(fee*0.1*10)/10;   /* a big approach that fails still costs the agent's cut */
  return {ok:false,msg:s.nm+' has decided to stay'+(from?' at '+from:'')+'.'};
 }
 me.tb-=fee;smkHire(me,s);
 M.list=M.list.filter(function(x){return x.id!==id;});
 addMsg('info','Staff: '+s.nm+' joins',s.nm+' ('+s.ab+'★ '+smkRole(s.k)[3].toLowerCase()+')'+(from?' has left '+from+' to join you. Compensation paid: '+fmtM(fee)+'.':' has signed for you.'));
 return {ok:true,msg:s.nm+' has joined as your '+smkRole(s.k)[3].toLowerCase()+'!'};
}
function smkHire(c,s){
 ensureStaff(c);var t=c.st.team,k=s.k;
 var ci=STAFF_SLOTS.coach.map(function(x){return x.r;}).indexOf(k),pi=STAFF_SLOTS.physio.map(function(x){return x.r;}).indexOf(k);
 if(ci>=0)t.coach[ci]={id:'c'+ci,r:k,nm:s.nm,ab:s.ab};
 else if(pi>=0)t.physio[pi]={id:'p'+pi,r:k,nm:s.nm,ab:s.ab};
 else if(k==='asst')t.asst={id:'a0',nm:s.nm,ab:s.ab};
 else if(k==='ych')c.st.ych=s.ab;
 else if(k==='scout'){
  var sc=newScout(s.ab);sc.nm=s.nm;
  if(c.st.scouts.length>=MAX_SCOUTS){var w=c.st.scouts.slice().sort(function(a,b){return a.ab-b.ab;})[0];c.st.scouts.splice(c.st.scouts.indexOf(w),1);}
  c.st.scouts.push(sc);
 }
 syncStaff(c);
}
/* refresh in pre-season and January */
(function(){
 var st=scoutTick;
 scoutTick=function(){
  var r=st.apply(this,arguments);
  if(G&&U()&&staffMode()==='poach'&&(!G.smk||(SMK_REFRESH.indexOf(G.week)>=0&&!(G.smk.y===G.year&&G.smk.w===G.week)))){
   var had=!!G.smk;smkBuild();if(had)addMsg('info','Staff market refreshed','A new batch of coaches, physios and scouts at other clubs might be open to an approach. See Staff → Staff market.');
  }
  return r;
 };
})();

/* ---------- screens ---------- */
UI.smk=UI.smk||{role:'all',min:1,sort:'up'};
function smkHtml(){
 var me=U(),M=smkEnsure(),f=UI.smk;
 var grpOf=function(k){return smkRole(k)[1];};
 var list=M.list.filter(function(s){
  if(f.role!=='all'&&f.role!==s.k&&f.role!==grpOf(s.k))return false;
  return s.ab>=f.min;
 });
 var cmp={ab:function(a,b){return b.ab-a.ab||smkChance(b)-smkChance(a);},chance:function(a,b){return smkChance(b)-smkChance(a)||b.ab-a.ab;},fee:function(a,b){return smkFee(a)-smkFee(b);},up:function(a,b){return smkGain(me,b)-smkGain(me,a)||b.ab-a.ab;}}[f.sort]||function(){return 0;};
 list.sort(cmp);
 var opts=[['all','All staff'],['coach','Coaches'],['physio','Physios']].concat(SMK_ROLES.map(function(r){return [r[0],r[3]];}));
 var h='<div class="card"><div class="mut sm" style="margin-bottom:8px">Staff at other clubs who might be tempted. Pay their club compensation and make an approach. Bigger clubs find it easier, and a <b>big offer</b> (+50%) makes a yes more likely. Anyone who says no won\'t talk again until the market refreshes in pre-season and January ('+dateOf(SMK_REFRESH[1])+'). Transfer budget: <b class="a">'+fmtM(me.tb)+'</b></div>'+
  '<div class="row wrap"><label class="f">Role<select data-c="smk" data-k="role">'+opts.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===f.role?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label>'+
  '<label class="f">At least<select data-c="smk" data-k="min">'+[1,2,3,4,5].map(function(n){return '<option value="'+n+'"'+(n===+f.min?' selected':'')+'>'+n+'★</option>';}).join('')+'</select></label>'+
  '<label class="f">Sort by<select data-c="smk" data-k="sort">'+[['ab','Best first'],['up','Biggest upgrade for you'],['chance','Most likely to join'],['fee','Cheapest']].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===f.sort?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label></div></div>';
 h+='<div class="card" style="padding:6px"><table><tr><th>Role</th><th>Name</th><th>Stars</th><th>Works at</th><th>Yours now</th><th>Chance</th><th>Fee</th><th></th></tr>'+(list.map(function(s){
  var r=smkRole(s.k),cur=smkMine(me,s.k),no=M.no[s.id],ch=smkChance(s),chB=smkChance(s,true),gain=smkGain(me,s);
  var cl=s.cl&&C(s.cl);
  return '<tr><td class="sm">'+r[4]+' '+esc(r[3])+'</td><td><b>'+esc(s.nm)+'</b></td><td data-v="'+s.ab+'">'+stars(s.ab)+'</td><td class="sm" data-v="'+(cl?cl.rep:0)+'">'+(cl?esc(cl.nm):'<span class="a">Out of work</span>')+'</td>'+
   '<td data-v="'+(cur?cur.ab:0)+'" style="white-space:nowrap">'+(cur?cur.ab+'★':'<span class="g sm">Free slot</span>')+(gain>0?' <span class="g sm">(+'+gain+')</span>':'')+'</td>'+
   '<td data-v="'+Math.round(ch*100)+'"><span class="'+(ch>=0.6?'g':ch>=0.35?'w':'b')+'">'+Math.round(ch*100)+'%</span></td><td data-v="'+smkFee(s)+'">'+fmtM(smkFee(s))+'</td>'+
   '<td style="white-space:nowrap">'+(no?'<span class="mut sm">Said no</span>':gain<=0&&s.k!=='scout'?'<span class="mut sm">No better</span>':'<div style="display:flex;flex-direction:column;gap:4px;align-items:stretch"><button class="btn p sm" data-a="smkgo" data-id="'+s.id+'">Approach</button><button class="btn sm" data-a="smkgo" data-id="'+s.id+'" data-big="1" title="Big offer: '+fmtM(smkFee(s,true))+', '+Math.round(chB*100)+'% chance">Big offer · '+Math.round(chB*100)+'%</button></div>')+'</td></tr>';
 }).join('')||'<tr><td colspan="8" class="mut">Nobody matches. Try a lower star filter or another role.</td></tr>')+'</table></div>';
 return h;
}
function smkGain(me,s){var cur=smkMine(me,s.k);return cur?s.ab-cur.ab:s.ab;}

(function(){
 var base=SCR.staff;
 SCR.staff=function(){
  var mode=staffMode(),tab=mode==='poach'?(UI.tab.staff||'team'):'team';
  var h=base.apply(this,arguments);
  var modeBar='<div class="row wrap" style="margin-bottom:10px"><span class="mut sm">How you build your staff:</span>'+seg('staffmode',mode,[['poach','Poach staff'],['upgrade','Upgrade staff']]).replace(/data-a="set"/g,'data-a="staffmode2"')+'<span class="mut sm">'+esc(STAFF_MODES[mode].d)+'</span></div>';
  var tabs=mode==='poach'?'<div class="tabs">'+[['team','Your staff'],['market','Staff market ('+smkEnsure().list.length+')']].map(function(t){return '<button class="tab '+(tab===t[0]?'on':'')+'" data-a="stab" data-t="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>':'';
  if(mode==='poach'){
   /* no paid courses: each tile points you to the market for that role instead */
   h=h.replace(/<button class="btn sm" data-a="supg" data-g="(\w+)" data-i="(\d+)">[^<]*<\/button>/g,function(m,g,i){
    var k=g==='coach'?STAFF_SLOTS.coach[+i].r:g==='physio'?STAFF_SLOTS.physio[+i].r:g;
    return '<button class="btn sm" data-a="smkfind" data-k="'+k+'">Find better →</button>';
   }).replace('Spend transfer budget to send someone on courses and raise their stars (up to 5).','Want better staff? Poach them from other clubs in the Staff market.');
  }
  h=h.replace('</h2>','</h2>'+modeBar+tabs);
  if(tab==='market'){var i=h.indexOf(tabs)+tabs.length;h=h.slice(0,i)+smkHtml();}
  return h;
 };
 /* scouting screen: no scout courses in poach mode */
 var sc=SCR.scouting;
 SCR.scouting=function(){
  var h=sc.apply(this,arguments);
  if(staffMode()==='poach')h=h.replace(/<button class="btn sm" data-a="supg" data-g="scout" data-i="\d+">[^<]*<\/button>/g,'<button class="btn sm" data-a="smkfind" data-k="scout">Poach a better one →</button>');
  return h;
 };
 /* club screen: the head of youth is poached too */
 var cl=SCR.club;
 SCR.club=function(){
  var h=cl.apply(this,arguments);
  if(staffMode()==='poach')h=h.replace(/<button class="btn sm" data-a="upg" data-g="st" data-k="ych">[^<]*<\/button>/,'<button class="btn sm" data-a="smkfind" data-k="ych">Find better →</button>');
  return h;
 };
 /* upgrade mode refuses in poach mode (safety net for any button left over) */
 var up=upgradeStaff;
 upgradeStaff=function(){if(staffMode()==='poach')return {ok:false,msg:'You poach staff in this career. Open Staff → Staff market.'};return up.apply(this,arguments);};
 var ug=ACT.upg;
 ACT.upg=function(d){if(d.g==='st'&&d.k==='ych'&&staffMode()==='poach'){ACT.smkfind({k:'ych'});return;}return ug.apply(this,arguments);};

 /* the choice on the start screen, under the club owner */
 if(typeof backerSetupHtml==='function'){
  var bs=backerSetupHtml;
  backerSetupHtml=function(S,mode){
   var v=S.staffMode||'poach';
   return bs.apply(this,arguments)+'<div style="margin:0 0 12px"><div class="mut sm" style="margin-bottom:4px;font-weight:600">STAFF'+(mode==='online'?' (your club only)':'')+'</div>'+
    seg('staffmode',v,[['poach','Poach staff'],['upgrade','Upgrade staff']]).replace(/data-a="set"/g,'data-a="staffmode"')+'<div class="mut sm" style="margin-top:4px">'+esc(STAFF_MODES[v].d)+'</div></div>';
  };
 }
 var ng=newGame;
 newGame=function(){var r=ng.apply(this,arguments);G.staffMode=UI.setup.staffMode||'poach';G.smk=null;return r;};
 if(typeof MP!=='undefined'&&MP.adopt){
  var ad=MP.adopt;
  MP.adopt=function(){var r=ad.apply(this,arguments);if(G){G.staffMode=UI.setup.staffMode||'poach';G.smk=null;}return r;};
 }
})();
Object.assign(ACT,{
 staffmode:function(d){UI.setup.staffMode=d.v;startScreen();},
 staffmode2:function(d){if(staffMode()===d.v)return;G.staffMode=d.v;UI.tab.staff='team';toast(d.v==='poach'?'You will now poach staff from other clubs.':'You will now upgrade your own staff with courses.');render();},
 stab:function(d){UI.tab.staff=d.t;render();},
 smkfind:function(d){UI.screen='staff';UI.tab.staff='market';UI.smk.role=d.k;UI.smk.min=1;UI.smk.sort='up';render();},
 smkgo:function(d){var r=smkApproach(d.id,!!d.big);toast(r.msg);render();}
});
document.addEventListener('change',function(e){
 var t=e.target;if(t.dataset.c!=='smk')return;
 UI.smk[t.dataset.k]=t.dataset.k==='min'?+t.value:t.value;render();
});
