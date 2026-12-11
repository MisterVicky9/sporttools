(function(){
  var L=['def-vicky-p-plus','def-vpera','def-vera','def-vfip','def-vera-minus','def-vwar','def-vicky-h-plus','def-v-woba','def-xrc-plus','farm-systems-surplus-value-all-30','farm-systems-ranked-by-surplus-value','diamondbacks-prospects-by-potential','core-1-payroll-and-winning','core-2-record-spread','core-3-pools-by-market-size','core-4-young-talent-by-market','core-5-summary','mlb-market-size-vs-wins','mlb-every-team-by-market','mlb-market-size-all-teams','mlb-market-size-without-outliers','nfl-market-size-all-teams','mlb-vs-nfl-market-size-and-winning','dean-livingston-larger-pool'];
  var box=document.getElementById('rot'),img=box.querySelector('img'),dots=document.getElementById('rotDots'),i=Math.floor(Math.random()*L.length),t;
  document.getElementById('rotTabs').remove();
  function show(){img.src='graphics/'+L[i]+'.webp';img.parentNode.href=img.src;dots.textContent=(i+1)+' / '+L.length;var nx=new Image();nx.src='graphics/'+L[(i+1)%L.length]+'.webp'}
  function go(d){i=(i+d+L.length)%L.length;show();run()}
  function rnd(){var j;do{j=Math.floor(Math.random()*L.length)}while(j===i);i=j;show();run()}
  function run(){clearInterval(t);if(!matchMedia('(prefers-reduced-motion:reduce),(hover:none)').matches)t=setInterval(rnd,15000)}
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
