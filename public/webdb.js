'use strict';
/* Standalone-website room service: gives net.js the same tiny db API the Claude artifact runtime offered,
   but backed by /api/db (Cloudflare: src/worker.js; old Netlify version: netlify/functions/db.mjs). Only active when no
   `claude` runtime exists, so the single-file artifact build keeps working unchanged. */
(function(){
 if(typeof window==='undefined'||typeof window.claude!=='undefined')return;
 var API='/api/db',rooms={};
 function call(b){return fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json().catch(function(){return {error:'bad response'};}).then(function(j){if(!r.ok||j.error)throw new Error(j.error||('HTTP '+r.status));return j;});});}
 function split(p){var m=/^rooms\/([A-Z0-9]{5})(?:\/(.*))?$/.exec(p);if(!m)throw new Error('bad path '+p);return {code:m[1],rel:m[2]||'_room'};}
 function room(code){
  var R=rooms[code];if(R)return R;
  R=rooms[code]={code:code,tok:null,docs:{},subs:[],busy:false,timer:null,fails:0};
  R.poll=function(){
   if(R.busy)return;R.busy=true;
   call({op:'poll',code:code,tok:R.tok,minT:(typeof MP!=='undefined'&&MP.minT)?MP.minT():undefined}).then(function(j){R.fails=0;if(!j.same){R.tok=j.tok;R.docs=j.docs||{};R.fire(true);}else if(!R.sent){R.fire(true);}R.sent=1;})
   .catch(function(e){R.fails++;R.subs.forEach(function(s){if(s.er&&R.fails===3)s.er(e);});}).then(function(){R.busy=false;});
  };
  R.fire=function(){R.subs.slice().forEach(function(s){s.emit();});};
  R.kick=function(){clearTimeout(R.kt);R.kt=setTimeout(R.poll,60);};
  /* ticks every 0.3s; polls every tick for the first 45s of a week that waits for friends (a shared simulation then takes
     about a second a week instead of several), otherwise every 6th tick (about every 2 seconds) as before */
  R.start=function(){if(R.timer)return;R.poll();R.n=0;R.timer=setInterval(function(){if(!R.subs.length){clearInterval(R.timer);R.timer=null;return;}
   var fast=typeof MP!=='undefined'&&MP.wait&&Date.now()-(MP.wait.since||0)<45000;if(!fast&&(++R.n)%6)return;
   if(document.hidden&&!fast&&Math.random()<0.7)return;
   /* a solo career only listens for friends asking to join: check about every 6 seconds instead of every 2 */
   if(typeof MP!=='undefined'&&MP.quiet&&MP.quiet()&&(R.q=(R.q||0)+1)%3)return;R.poll();},300);};
  return R;
 }
 function mkdoc(p){
  var sp=split(p);
  return {
   get:function(){return call({op:'get',code:sp.code,rel:sp.rel}).then(function(j){var d=j.data;return {exists:d!=null,id:sp.rel.split('/').pop(),data:function(){return d;}};});},
   set:function(d){return call({op:'set',code:sp.code,rel:sp.rel,data:d}).then(function(){room(sp.code).kick();});},
   update:function(d){return call({op:'update',code:sp.code,rel:sp.rel,data:d}).then(function(){room(sp.code).kick();});},
   onSnapshot:function(cb,er){
    var R=room(sp.code),last=null;
    var sub={er:er,emit:function(){var d=R.docs[sp.rel];var j=JSON.stringify(d==null?null:d);if(j===last)return;last=j;cb({exists:d!=null,id:sp.rel,data:function(){return d;}});}};
    R.subs.push(sub);R.start();
    return function(){var i=R.subs.indexOf(sub);if(i>=0)R.subs.splice(i,1);};
   }
  };
 }
 function mkcol(p){
  var sp=split(p),pre=sp.rel+'/';
  return {onSnapshot:function(cb,er){
   var R=room(sp.code),last=null;
   var sub={er:er,emit:function(){
    var ks=Object.keys(R.docs).filter(function(k){return k.indexOf(pre)===0&&k.indexOf('/',pre.length)<0;}).sort();
    var j=JSON.stringify(ks.map(function(k){return [k,R.docs[k]];}));if(j===last)return;last=j;
    cb({docs:ks.map(function(k){var d=R.docs[k];return {id:k.slice(pre.length),data:function(){return d;}};})});
   }};
   R.subs.push(sub);R.start();
   return function(){var i=R.subs.indexOf(sub);if(i>=0)R.subs.splice(i,1);};
  }};
 }
 var db={doc:mkdoc,collection:mkcol};
 window.claude={use:function(n){return Promise.resolve(n==='db'?db:null);}};
})();
