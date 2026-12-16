'use strict';
/* ================= SORTABLE TABLES: click any column heading to sort =================
   Works on every table in the main panel (squad, academy, transfer search, free agents, legends, league
   tables, scout lists...). Click once for best first (highest number), again to flip. Tables that already
   sort themselves (headings with data-a, like the Squad screen) keep their own sorting.
   A cell can carry data-v="<number>" to say exactly what it sorts by. The choice is remembered per screen
   and table, so it survives the screen redrawing. Pure display: nothing here touches the game state. */

UI.dsort=UI.dsort||{};
function dsHeadRow(tb){var rows=tb.rows;for(var i=0;i<rows.length;i++)if(rows[i].querySelector('th'))return rows[i];return null;}
function dsKey(tb){
 var hr=dsHeadRow(tb);if(!hr)return null;
 var all=[].slice.call(document.querySelectorAll('#main table')),idx=all.indexOf(tb);
 var sig=[].map.call(hr.cells,function(c){return (c.dataset.l||c.textContent).replace(/[▲▼]/g,'').trim();}).join('|');
 return UI.screen+'|'+(UI.tab[UI.screen]||UI.tab.tr||'')+'|'+idx+'|'+sig;
}
/* turn what a cell shows into something sortable */
var DS_POS=['GK','RB','CB','LB','CDM','CM','CAM','RW','LW','ST'];
function dsVal(td){
 if(!td)return null;
 if(td.dataset.v!=null&&td.dataset.v!=='')return +td.dataset.v;
 var st=td.querySelector('.stars');
 if(st){var all=st.textContent.length,off=st.querySelector('.mut');return all-(off?off.textContent.length:0);}
 var t=td.textContent.replace(/\s+/g,' ').trim();
 if(!t||t==='-')return null;
 if(DS_POS.indexOf(t)>=0)return -DS_POS.indexOf(t)-100;
 var m=t.match(/^[~≈]?\s*£?(-?\d+(?:\.\d+)?)\s*(bn|m|k)?/i);
 if(m){
  var v=+m[1],u=(m[2]||'').toLowerCase();
  if(t.indexOf('£')>=0||u){v=u==='bn'?v*1000:u==='k'?v/1000:v;}
  var r=t.match(/^[~≈]?\s*(\d+)\s*-\s*(\d+)/);   /* a potential range such as 72-81: use the middle */
  if(r&&!u&&t.indexOf('£')<0)v=(+r[1]+ +r[2])/2;
  return v;
 }
 return t.toLowerCase();
}
function dsApply(tb,st){
 var hr=dsHeadRow(tb);if(!hr||!st)return;
 var rows=[].slice.call(tb.rows).filter(function(r){return r!==hr&&!r.querySelector('th')&&r.cells.length>1;});
 if(rows.length<2)return;
 var col=st.i,d=st.d;
 var keyed=rows.map(function(r,k){return {r:r,v:dsVal(r.cells[col]),k:k};});
 keyed.sort(function(a,b){
  var x=a.v,y=b.v;
  if(x==null&&y==null)return a.k-b.k;if(x==null)return 1;if(y==null)return -1;
  if(typeof x!==typeof y){x=String(x);y=String(y);}
  return (x>y?1:x<y?-1:0)*d||a.k-b.k;
 });
 var changed=keyed.some(function(o,k){return o.r!==rows[k];});
 [].forEach.call(hr.cells,function(c,i){
  if(c.dataset.a)return;
  if(c.dataset.l==null)c.dataset.l=c.textContent;
  var lab=c.dataset.l+(i===col?(d>0?' ▲':' ▼'):'');
  if(c.textContent!==lab)c.textContent=lab;
 });
 if(!changed)return;
 var par=rows[0].parentNode;
 keyed.forEach(function(o){par.appendChild(o.r);});
}
function dsApplyAll(){
 var m=document.getElementById('main');if(!m)return;
 [].forEach.call(m.querySelectorAll('table'),function(tb){
  var hr=dsHeadRow(tb);if(!hr||hr.querySelector('th[data-a]'))return;
  [].forEach.call(hr.cells,function(c){if(!c.dataset.a&&c.textContent.trim())c.classList.add('dsort');});
  var k=dsKey(tb);if(k&&UI.dsort[k])dsApply(tb,UI.dsort[k]);
 });
}
document.addEventListener('click',function(e){
 var th=e.target.closest&&e.target.closest('#main th');if(!th||th.dataset.a||!th.textContent.trim())return;
 var tb=th.closest('table'),hr=dsHeadRow(tb);if(!hr||hr.querySelector('th[data-a]'))return;
 var k=dsKey(tb),i=th.cellIndex,cur=UI.dsort[k];
 /* first click: numbers biggest first, names A-Z */
 var rows=[].slice.call(tb.rows).filter(function(r){return r!==hr&&r.cells.length>1;}),sample=null;
 for(var j=0;j<rows.length&&sample==null;j++)sample=dsVal(rows[j].cells[i]);
 var d=cur&&cur.i===i?-cur.d:(typeof sample==='number'?-1:1);
 UI.dsort[k]={i:i,d:d};dsApply(tb,UI.dsort[k]);
});
/* redraws: the whole screen (render) and partial ones such as the transfer search results */
(function(){
 var r=render;render=function(){var o=r.apply(this,arguments);try{dsApplyAll();}catch(e){}return o;};
 if(typeof MutationObserver!=='undefined'){
  var busy=false;
  new MutationObserver(function(){if(busy)return;busy=true;try{dsApplyAll();}catch(e){}busy=false;})
   .observe(document.getElementById('root')||document.body,{childList:true,subtree:true});
 }
})();
