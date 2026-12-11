/* Shared top navigation. Edit LINKS to change the menu on every page. */
(function(){
  var ic=document.createElement('link');ic.rel='icon';ic.type='image/png';ic.href='favicon.png';document.head.appendChild(ic);
  if(window.top!==window){var q=document.createElement('style');q.textContent='.page-nav{display:none!important}body::before{display:none!important}';document.head.appendChild(q);return;} /* no nav inside embeds */
  var LINKS=[
    {t:'Home',h:'index.html'},
    {t:'Blog',h:'blog.html'},
    {t:'Compare',h:'compare.html'},
    {t:'Stat Card Builder',h:'statcard.html'},
    {t:'Leaderboards',k:[['Pitchers','vickyplus.html'],['Position Players','hitters.html'],['Defense','defense.html']]},
    {t:'Calculators',k:[['wOBA','woba.html'],['wRC+','wrc-plus.html'],['FIP','fip.html'],['FIP-','fip-minus.html'],['Passer Rating','passer-rating.html'],['NBA Shooting','nba-shooting.html'],['Trade Value','trade-values.html'],['Player Surplus','player-surplus.html'],['Stat Definitions','stats.html'],['WAR Editor','war.html']]}
  ];
  var css='.sitenav .ps{position:relative;margin-left:auto;padding:6px 0}.sitenav .ps input{width:200px;padding:6px 10px;border:0;border-radius:4px;font:inherit;font-size:14px;background:#fff;color:#1a1a1a}'+
  '.sitenav .ps .res{display:none;position:absolute;right:0;top:100%;width:300px;max-height:60vh;overflow:auto;background:#fff;border-top:3px solid var(--blue,#36A9AA);box-shadow:0 6px 16px rgba(0,0,0,.2)}.sitenav .ps .res.on{display:block}'+
  '.sitenav .ps .res a{display:flex;justify-content:space-between;gap:10px;padding:9px 14px;color:#1a1a1a;text-decoration:none;font-size:14px;background:none}.sitenav .ps .res a small{color:var(--blue-gray,#5F7479);white-space:nowrap}.sitenav .ps .res a:hover,.sitenav .ps .res a.sel{background:var(--blue-tint,#E4F6F6)}'+
  '.sitenav{position:sticky;top:0;z-index:9000;margin-top:5px;background:var(--plum,#4B3589);border-bottom:3px solid var(--blue,#36A9AA);font-family:var(--head,Times New Roman,Times,serif);box-shadow:0 1px 0 rgba(0,0,0,.15)}'+
  '.sitenav-in{max-width:1100px;margin:0 auto;display:flex;align-items:center;padding:0 12px;position:relative}'+
  '.sitenav .brand{display:flex;align-items:center;gap:8px;color:#fff;font-weight:800;letter-spacing:-.3px;font-size:17px;text-decoration:none;padding:4px 14px 4px 4px}.sitenav .brand img{height:40px;width:40px;display:block}'+
  '.sitenav ul{list-style:none;display:flex;margin:0;padding:0}'+
  '.sitenav li{position:relative}'+
  '.sitenav li>a{display:block;color:#EAE6F7;text-decoration:none;font-size:14px;font-weight:600;padding:16px 13px;background:none}'+
  '.sitenav li>a:hover,.sitenav li:hover>a,.sitenav li.cur>a{background:var(--blue,#36A9AA);color:#fff}'+
  '.sitenav li.cur>a{box-shadow:inset 0 -3px 0 #7FE0E1}'+
  '.sitenav .dd{display:none;position:absolute;left:0;top:100%;min-width:180px;background:#fff;border-top:3px solid var(--blue,#36A9AA);box-shadow:0 6px 16px rgba(0,0,0,.2)}'+
  '.sitenav li:hover .dd,.sitenav li.open .dd{display:block}'+
  '.sitenav .dd a{display:block;padding:10px 16px;color:#1a1a1a;text-decoration:none;font-size:14px;background:none;white-space:nowrap}'+
  '.sitenav .dd a:hover,.sitenav .dd a.cur{background:var(--plum-tint,#ECE8F5);color:var(--plum,#4B3589)}'+
  '.sitenav .burger{display:none;margin-left:8px;background:none;border:0;color:#fff;font-size:26px;line-height:1;padding:8px 10px;cursor:pointer}'+
  '@media(max-width:760px){.sitenav .ps{flex:1;margin-left:8px;min-width:0}.sitenav .ps input{width:100%}.sitenav .ps .res{width:auto;left:0}.sitenav .brand{font-size:15px;padding-right:6px}.sitenav .burger{display:block}.sitenav ul{display:none;position:absolute;left:0;right:0;top:100%;flex-direction:column;background:var(--plum,#4B3589);max-height:80vh;overflow:auto}'+
  '.sitenav.open ul{display:flex}.sitenav li:hover .dd{display:none}.sitenav li.open .dd{display:block}.sitenav .dd{position:static;box-shadow:none;border-top:0;background:rgba(0,0,0,.18)}'+
  '.sitenav .dd a{color:#e4f3f5;padding-left:28px}.sitenav .dd a:hover,.sitenav .dd a.cur{background:var(--blue,#36A9AA);color:#fff}}'+
  '.page-nav{display:none!important}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  var here=location.pathname.split('/').pop()||'index.html';
  if(here==='post.html')here='blog.html';
  var h='<div class="sitenav-in"><a class="brand" href="index.html"><img src="logo-mark.png" alt="">AZ D-Stats</a><button class="burger" aria-label="Menu">&#9776;</button><ul>';
  LINKS.forEach(function(l){
    if(l.k){var cur=l.k.some(function(x){return x[1]===here});
      h+='<li class="'+(cur?'cur':'')+'"><a href="#" data-dd>'+l.t+' &#9662;</a><div class="dd">'+l.k.map(function(x){return '<a href="'+x[1]+'"'+(x[1]===here?' class="cur"':'')+'>'+x[0]+'</a>'}).join('')+'</div></li>';
    }else h+='<li class="'+(l.h===here?'cur':'')+'"><a href="'+l.h+'">'+l.t+'</a></li>';
  });
  h+='</ul><div class="ps"><input type="search" placeholder="Search players" aria-label="Search players" autocomplete="off"><div class="res"></div></div></div>';
  var nav=document.createElement('nav');nav.className='sitenav';nav.innerHTML=h;
  function mount(){var cs=getComputedStyle(document.body),pl=parseFloat(cs.paddingLeft)||0,pr=parseFloat(cs.paddingRight)||0,pt=parseFloat(cs.paddingTop)||0;
    nav.style.marginLeft=-pl+'px';nav.style.marginRight=-pr+'px';nav.style.top=(5-pt)+'px';if(pt)nav.style.marginTop=(5-pt)+'px';nav.style.marginBottom='12px';
    document.body.insertBefore(nav,document.body.firstChild);
    var inp=nav.querySelector('.ps input'), res=nav.querySelector('.res'), P=null, cur=-1, flat=function(t){ return t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(); };
    function find(){
      var q=flat(inp.value.trim()); if(!q||!P){ res.className='res'; return; }
      var m=P.filter(function(p){ return p.f.indexOf(q)>=0; }).sort(function(a,b){ return (b.f.indexOf(q)===0)-(a.f.indexOf(q)===0) || b.y[1]-a.y[1]; }).slice(0,10);
      cur=m.length?0:-1;
      res.innerHTML=m.map(function(p,i){ return '<a href="'+(p.k==='h'?'hitter':'player')+'.html?id='+p.id+'" class="'+(i?'':'sel')+'">'+p.n+'<small>'+(p.k==='h'?'Hitter':'Pitcher')+' · '+p.t+' · '+(p.y[0]===p.y[1]?p.y[0]:p.y[0]+'-'+p.y[1])+'</small></a>'; }).join('')||'<a href="#" onclick="return false">No players found</a>';
      res.className='res on';
    }
    inp.addEventListener('focus',function(){ if(!P) fetch('players.json').then(function(r){ return r.json(); }).then(function(d){ d.forEach(function(p){ p.f=flat(p.n); }); P=d; find(); }).catch(function(){}); });
    inp.addEventListener('input',find);
    inp.addEventListener('keydown',function(e){
      var a=res.querySelectorAll('a[href]:not([href="#"])'); if(!a.length) return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); cur=(cur+(e.key==='ArrowDown'?1:-1)+a.length)%a.length; [].forEach.call(a,function(x,i){ x.classList.toggle('sel',i===cur); }); }
      else if(e.key==='Enter'){ location.href=a[Math.max(cur,0)].getAttribute('href'); }
      else if(e.key==='Escape'){ res.className='res'; }
    });
    document.addEventListener('click',function(e){ if(!nav.querySelector('.ps').contains(e.target)) res.className='res'; });
    nav.querySelector('.burger').onclick=function(){nav.classList.toggle('open')};
    [].forEach.call(nav.querySelectorAll('[data-dd]'),function(a){a.onclick=function(e){e.preventDefault();a.parentNode.classList.toggle('open')}});}
  if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount);
})();
