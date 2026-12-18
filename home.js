(function(){
  var L=['def-vicky-p-plus','def-vpera','def-vera','def-vfip','def-vera-minus','def-vwar','def-vicky-h-plus','def-v-woba','def-xrc-plus','farm-systems-surplus-value-all-30','farm-systems-ranked-by-surplus-value','farm-system-surplus-value-ranking','pick-to-click-by-farm-system','diamondbacks-prospects-by-potential','astros-prospects-by-potential','braves-prospects-by-potential','blue-jays-prospects-by-potential','yankees-prospects-by-potential','rockies-prospects-by-potential','core-1-payroll-and-winning','core-2-record-spread','core-3-pools-by-market-size','core-4-young-talent-by-market','core-5-summary','mlb-market-size-vs-wins','mlb-every-team-by-market','mlb-market-size-all-teams','mlb-market-size-without-outliers','nfl-market-size-all-teams','mlb-vs-nfl-market-size-and-winning','dean-livingston-larger-pool'];
  var box=document.getElementById('rot'),img=box.querySelector('img'),dots=document.getElementById('rotDots'),i=Math.floor(Math.random()*L.length),t;
  document.getElementById('rotTabs').remove();
  var tok=0;function show(){var k=++tok,n=new Image(),u='graphics/'+L[i]+'.webp';dots.textContent=(i+1)+' / '+L.length;n.onload=n.onerror=function(){if(k===tok)img.src=u};n.src=u;if(lb.on)lbShow();var nx=new Image();nx.src='graphics/'+L[(i+1)%L.length]+'.webp'}
  function go(d){i=(i+d+L.length)%L.length;show();run()}
  function rnd(){var j;do{j=Math.floor(Math.random()*L.length)}while(j===i);i=j;show();run()}
  function run(){clearInterval(t);if(lb.on)return;if(!matchMedia('(prefers-reduced-motion:reduce),(hover:none)').matches)t=setInterval(rnd,15000)}
  box.querySelector('.rnd').onclick=rnd;box.querySelector('.prev').onclick=function(){go(-1)};box.querySelector('.next').onclick=function(){go(1)};
  box.onmouseenter=function(){clearInterval(t)};box.onmouseleave=run;
  var x0;box.ontouchstart=function(e){x0=e.touches[0].clientX};box.ontouchend=function(e){var d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)go(d<0?1:-1)};
  document.onkeydown=function(e){if(e.key==='ArrowLeft')go(-1);if(e.key==='ArrowRight')go(1);if(e.key==='Escape'&&lb.on)lbClose()};

  var lb={on:0,s:1,x:0,y:0},P={},d0=0,tp=0,mv=0,el=document.createElement('div');
  el.id='lb';el.hidden=true;el.innerHTML='<div class="ctl"><button data-z="1.5">+</button><button data-z="0.67">&minus;</button><button data-z="0">Fit</button><button data-z="x">&times;</button></div><img alt="">';document.body.appendChild(el);
  var li=el.querySelector('img');
  function ap(){li.style.transform='translate(calc(-50% + '+lb.x+'px),calc(-50% + '+lb.y+'px)) scale('+lb.s+')'}
  function zoom(k,px,py){var n=Math.min(6,Math.max(1,lb.s*k));k=n/lb.s;var cx=innerWidth/2,cy=innerHeight/2;lb.x=(px-cx)-(px-cx-lb.x)*k;lb.y=(py-cy)-(py-cy-lb.y)*k;lb.s=n;if(n===1)lb.x=lb.y=0;ap()}
  function lbShow(){lb.s=1;lb.x=lb.y=0;li.onload=function(){var k=Math.min(innerWidth/li.naturalWidth,innerHeight/li.naturalHeight)*.96;li.style.width=li.naturalWidth*k+'px';ap()};li.src='graphics/full/'+L[i]+'.webp';if(li.complete&&li.naturalWidth)li.onload()}
  function lbOpen(){lb.on=1;el.hidden=false;clearInterval(t);lbShow()}
  function lbClose(){lb.on=0;el.hidden=true;run()}
  img.parentNode.onclick=function(e){e.preventDefault();lbOpen()};
  el.onclick=function(e){var z=e.target.dataset.z;if(z==='x')lbClose();else if(z==='0'){lb.s=1;lb.x=lb.y=0;ap()}else if(z)zoom(+z,innerWidth/2,innerHeight/2)};
  el.onwheel=function(e){e.preventDefault();zoom(e.deltaY<0?1.2:1/1.2,e.clientX,e.clientY)};
  el.onpointerdown=function(e){if(e.target.closest('.ctl'))return;el.setPointerCapture(e.pointerId);P[e.pointerId]=[e.clientX,e.clientY];mv=0;if(Object.keys(P).length==2){var a=Object.values(P);d0=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])}};
  el.onpointermove=function(e){var p=P[e.pointerId];if(!p)return;var n=Object.keys(P).length;if(n==2){P[e.pointerId]=[e.clientX,e.clientY];var a=Object.values(P),dd=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);zoom(dd/d0,(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2);d0=dd;mv=9}else{var dx=e.clientX-p[0],dy=e.clientY-p[1];mv+=Math.abs(dx)+Math.abs(dy);if(lb.s>1){lb.x+=dx;lb.y+=dy;ap()}P[e.pointerId]=[e.clientX,e.clientY]}};
  el.onpointerup=el.onpointercancel=function(e){if(!P[e.pointerId])return;delete P[e.pointerId];if(mv<8&&!Object.keys(P).length){var n=Date.now();if(n-tp<350){lb.s>1?(lb.s=1,lb.x=lb.y=0,ap()):zoom(2.5,e.clientX,e.clientY);tp=0}else tp=n}}
  show();run();
  fetch('leaders.json').then(function(r){return r.json()}).then(function(d){
    function fmt(v,f){if(v==null)return '';if(f==='p')return (v*100).toFixed(1)+'%';if(f==='a')return v.toFixed(3).replace(/^0/,'');return v.toFixed(f)}
    var h='';[['hitters','Position Players','hitters.html'],['pitchers','Pitchers','vickyplus.html']].forEach(function(s){var x=d[s[0]],n=x.stats.length,a=Math.floor(Math.random()*n),b=(a+1+Math.floor(Math.random()*(n-1)))%n,A=x.stats[a],B=x.stats[b];
      h+='<div class="lb"><h3>'+s[1]+', '+x.season+'</h3>'+(A[3]?'<p class="q">Min '+x.min+' '+x.q+'</p>':'')+'<table><tr><th></th><th>Name</th><th>Team</th><th class="n">'+A[0]+'</th><th class="n">'+B[0]+'</th></tr>'+
        x.top[A[0]].map(function(p,k){p=x.players[p];return '<tr><td class="r">'+(k+1)+'</td><td>'+p[0]+'</td><td>'+p[1]+'</td><td class="n">'+fmt(p[2+a],A[1])+'</td><td class="n">'+fmt(p[2+b],B[1])+'</td></tr>'}).join('')+'</table><a class="more" href="'+s[2]+'">Full leaderboard</a></div>'});
    document.getElementById('lbs').innerHTML=h}).catch(function(){});
})();
