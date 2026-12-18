/* Hitter Vicky+: season z-scores of process stats, weighted, scaled to 100 +/- 20 per SD. Also adds EV90+ (EV90 as a percent of the season's PA-weighted league mean, so 100 is average). */
var HP=(function(){
  function fetchWeights(url){ return fetch(url).then(function(r){ if(!r.ok) throw new Error('Could not load '+url); return r.json(); }); }

  // adds Vicky+ and Vicky+ wOBA columns to ctx and to every record's raw row
  function isP(g){ return g.every(function(r){ return r.Pos==='P'; }); }   // pitchers batting: kept, but left out of league baselines
  function attach(ctx,recs,combine,W){
    var names=Object.keys(W.inputs).filter(function(n){ return n in ctx.idx; });
    if(!names.length || !('wOBA' in ctx.idx)) return false;
    var groups={}; recs.forEach(function(r){ (groups[r.id+'|'+r.Season]=groups[r.id+'|'+r.Season]||[]).push(r); });
    var tot=Object.keys(groups).map(function(k){ var g=groups[k]; return {g:g, t:g.length===1?g[0]:combine(g)}; });
    var bySeason={}; tot.forEach(function(o){ (bySeason[o.t.Season]=bySeason[o.t.Season]||[]).push(o); });
    var inc={};
    Object.keys(bySeason).forEach(function(s){
      var list=bySeason[s], ref=list.filter(function(o){ return o.t.PA>=W.refPA && !isP(o.g); });
      var st={}; inc[s]=names.some(function(n){ return ref.filter(function(o){ return o.t.raw[ctx.idx[n]]!=null; }).length<ref.length/2; })?1:0;
      names.forEach(function(n){
        var v=ref.map(function(o){ return o.t.raw[ctx.idx[n]]; }).filter(function(x){ return x!=null; });
        var m=v.reduce(function(a,b){return a+b;},0)/v.length;
        st[n]={m:m, s:Math.sqrt(v.reduce(function(a,b){return a+(b-m)*(b-m);},0)/(v.length-1))||1};
      });
      list.forEach(function(o){
        var c=0, ws=0;
        names.forEach(function(n){
          var x=o.t.raw[ctx.idx[n]]; if(x==null) return;
          c+=W.signs[n]*W.inputs[n]*Math.max(-4,Math.min(4,(x-st[n].m)/st[n].s)); ws+=W.inputs[n];
        });
        o.c=ws? c/ws : null;
      });
    });
    var iw=ctx.idx.wOBA, ie=ctx.idx.EV90;
    Object.keys(bySeason).forEach(function(s){
      var list=bySeason[s], pa=0, wo=0;
      list.forEach(function(o){ var x=o.t.raw[iw]; if(x!=null && !isP(o.g)){ pa+=o.t.PA; wo+=x*o.t.PA; } });
      var lg=wo/pa, ref=list.filter(function(o){ return o.t.PA>=W.refPA && o.t.raw[iw]!=null && !isP(o.g); });
      var m=ref.reduce(function(a,o){return a+o.t.raw[iw];},0)/ref.length;
      var sdw=Math.sqrt(ref.reduce(function(a,o){ return a+Math.pow(o.t.raw[iw]-m,2); },0)/(ref.length-1));
      var ew=0, es=0; if(ie!=null) list.forEach(function(o){ var e=o.t.raw[ie]; if(e!=null && o.t.PA>=W.refPA && !isP(o.g)){ ew+=o.t.PA; es+=e*o.t.PA; } });
      var cl=list.filter(function(o){ return o.t.PA>=W.refPA && o.c!=null && !isP(o.g); }), cw=0, cs=0; cl.forEach(function(o){ cw+=o.t.PA; cs+=o.c*o.t.PA; });
      var mu=cs/cw, sd=Math.sqrt(cl.reduce(function(a,o){ return a+(o.c-mu)*(o.c-mu); },0)/(cl.length-1))||1;
      list.forEach(function(o){
        var z=o.c==null? 0 : (o.c-mu)/sd; o.V=100+20*z; o.VW=lg+sdw*z; o.mEV=ew? es/ew : null;
      });
    });
    var add=[{name:'Vicky H+',kind:'stat',type:'num',fmt:'int',agg:'wavg'},{name:'V wOBA',kind:'stat',type:'num',fmt:'d3',agg:'wavg'},{name:'V wOBA Gap',kind:'stat',type:'num',fmt:'d3',agg:'wavg'}];   // gap = V wOBA minus wOBA: positive means production lags the process (breakout), negative means it is ahead (regression)
    if(ie!=null) add.push({name:'EV90+',kind:'stat',type:'num',fmt:'d1',agg:'wavg'});
    add.push({name:'_vhInc',kind:'aux',type:'num',fmt:'d2',agg:'wavg'});   // 1 when the season has incomplete Vicky H+ inputs (shown as italic with *)
    add.forEach(function(c){ ctx.columns.push(c); ctx.idx[c.name]=ctx.columns.length-1; ctx.meta[c.name]=c; });
    tot.forEach(function(o){ o.g.forEach(function(r){ var wo=o.t.raw[iw]; r.raw.push(o.V,o.VW,wo==null? null : o.VW-wo); if(ie!=null){ var e=r.raw[ie]; r.raw.push(e!=null&&o.mEV? 100*e/o.mEV : null); } r.raw.push(inc[o.t.Season]); }); });
    addIndexes(ctx,recs);
    return true;
  }
  var PFMAP={'K%':'SO','BB%':'BB','HR':'HR','GB%':'GB','FB%':'FB','LD%':'LD','IFFB%':'IFFB','R':'BASIC','RBI':'BASIC'};
  // Every numeric stat with a positive league average gets a "<stat>+" column: 100 * (stat / park factor) / league average of the same season. Counting stats are used per PA.
  function addIndexes(ctx,recs){
    var ip=ctx.idx.PA; if(ip==null) return;
    var list=[['wRC+','wRC+'],['EV90+','EV90+'],['Vicky H+','Vicky H+']].filter(function(d){ return d[0] in ctx.idx; }).map(function(d){ return {label:d[0],col:d[1]}; });
    ctx.columns.slice().forEach(function(c){
      var n=c.name, i=ctx.idx[n];
      if(c.kind!=='stat' || c.type!=='num' || /[+-]$/.test(n) || /^(PA|G|Inn|V wOBA|Vicky|Lg Adj|Rep|RAR|Events|FB |FB% \(sc\)|HH FB|Pull FB|HH Pull FB)/.test(n) || n in ctx.idx && (n+'+') in ctx.idx) return;
      var count=c.agg==='sum', pc=PFMAP[n], adj=function(r){
        var v=r.raw[i]; if(typeof v!=='number'||!isFinite(v)) return null; if(count) v=v/(r.raw[ip]||1);
        var f=pc? BUB.pf(r.Season,r.Team,pc) : null; return f? v/f : v; }, tot={}, ok=true;
      recs.forEach(function(r){ var v=adj(r), w=r.PA; if(v==null||!w||r.Pos==='P') return; var t=tot[r.Season]=tot[r.Season]||{s:0,w:0}; t.s+=v*w; t.w+=w; });
      Object.keys(tot).forEach(function(s){ if(!(tot[s].s>0)) ok=false; });
      if(!ok || !Object.keys(tot).length) return;
      var col={name:n+'+',kind:'stat',type:'num',fmt:'int',agg:'wavg',adj:true};
      ctx.columns.push(col); ctx.idx[col.name]=ctx.columns.length-1; ctx.meta[col.name]=col; list.push({label:n,col:col.name});
      recs.forEach(function(r){ var v=adj(r), t=tot[r.Season]; r.raw.push(v!=null&&t? 100*v/(t.s/t.w) : null); });
    });
    ctx.adjList=list;
  }
  return {fetchWeights:fetchWeights, attach:attach};
})();
