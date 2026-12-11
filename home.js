(function(){
  var G={Stats:['farm-systems-surplus-value-all-30','farm-systems-ranked-by-surplus-value','diamondbacks-prospects-by-potential'],
    'Salary cap':['core-1-payroll-and-winning','core-2-record-spread','core-3-pools-by-market-size','core-4-young-talent-by-market','core-5-summary','mlb-market-size-vs-wins','mlb-every-team-by-market','mlb-market-size-all-teams','mlb-market-size-without-outliers','nfl-market-size-all-teams','mlb-vs-nfl-market-size-and-winning','dean-livingston-larger-pool']};
  var box=document.getElementById('rot'),tabs=document.getElementById('rotTabs'),img=box.querySelector('img'),dots=document.getElementById('rotDots'),cur='Salary cap',i=0,t;
  function show(){var l=G[cur];img.src='graphics/'+l[i]+'.webp';img.parentNode.href=img.src;dots.textContent=(i+1)+' / '+l.length;var nx=new Image();nx.src='graphics/'+l[(i+1)%l.length]+'.webp';
    [].forEach.call(tabs.children,function(b){b.className=b.textContent===cur?'on':''})}
  function go(d){i=(i+d+G[cur].length)%G[cur].length;show();run()}
  function run(){clearInterval(t);if(!matchMedia('(prefers-reduced-motion:reduce),(hover:none)').matches)t=setInterval(function(){go(1)},15000)}
  tabs.innerHTML=Object.keys(G).map(function(k){return '<button>'+k+'</button>'}).join('');
  tabs.onclick=function(e){if(e.target.tagName==='BUTTON'){cur=e.target.textContent;i=0;show();run()}};
  box.querySelector('.prev').onclick=function(){go(-1)};box.querySelector('.next').onclick=function(){go(1)};
  box.onmouseenter=function(){clearInterval(t)};box.onmouseleave=run;
  var x0;box.ontouchstart=function(e){x0=e.touches[0].clientX};box.ontouchend=function(e){var d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)go(d<0?1:-1)};
  document.onkeydown=function(e){if(e.key==='ArrowLeft')go(-1);if(e.key==='ArrowRight')go(1)};
  show();run();
  fetch('leaders.json').then(function(r){return r.json()}).then(function(d){
    var h='';[['hitters','Position Players','hitters.html'],['pitchers','Pitchers','vickyplus.html']].forEach(function(s){var x=d[s[0]];
      h+='<div class="lb"><h3>'+s[1]+', '+x.season+'</h3><table><tr><th></th>'+x.cols.map(function(c,k){return '<th'+(k>1?' class="n"':'')+'>'+c+'</th>'}).join('')+'</tr>'+
        x.rows.map(function(r,n){return '<tr><td class="r">'+(n+1)+'</td>'+r.map(function(v,k){return '<td'+(k>1?' class="n"':'')+'>'+(k>1?(+v).toFixed(x.cols[k]==='vERA'?2:1):v)+'</td>'}).join('')+'</tr>'}).join('')+'</table><a class="more" href="'+s[2]+'">Full leaderboard</a></div>'});
    document.getElementById('lbs').innerHTML=h}).catch(function(){});
})();
