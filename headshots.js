// Player headshots by MLBAM ID, read from headshots.json ({"<id>": "<image address>"}). Make that file with make_headshots.py.
var HS = (function(){
  var map = {};
  var ready = fetch('headshots.json').then(function(r){ return r.ok ? r.json() : {}; }).catch(function(){ return {}; }).then(function(j){ map = j || {}; return map; });
  function url(id){ var u = map[String(id)]; return typeof u === 'string' ? u : ''; }
  function has(){ return Object.keys(map).some(function(k){ return k[0] !== '_'; }); }
  function initials(n){ var p=String(n||'').replace(/[^\p{L} ]/gu,'').trim().split(/\s+/); return ((p[0]||'')[0]||'')+((p.length>1?p[p.length-1][0]:'')||''); }
  function el(name,id){
    var s=document.createElement('span'); s.className='hs'; s.textContent=initials(name);
    ready.then(function(){ var u=url(id); if(!u) return; var i=new Image(); i.alt=name||''; i.onload=function(){ s.textContent=''; s.appendChild(i); }; i.src=u; });
    return s;
  }
  return {el:el, url:url, has:has, ready:ready};
})();
