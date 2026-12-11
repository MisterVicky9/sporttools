// Percentile bubbles for stat cards. Ranks each stat against a pool of rows and uses the park-adjusted version of a stat when one exists.
var BUB = (function(){
  var CODES='ARI ATL BAL BOS CHC CHW CWS CIN CLE COL DET HOU KCR KC LAA LAD MIA MIL MIN NYM NYY OAK ATH PHI PIT SDP SD SEA SFG SF STL TBR TB TEX TOR WSN WSH'.split(' ');
  var HALF=true;   // a team plays half its games at home, so a park factor is applied at half strength
  var text=null, PF=null;
  var loaded=fetch('park-factors.csv').then(function(r){ if(!r.ok) throw 0; return r.text(); }).then(function(t){ text=t; }).catch(function(){ text=''; });

  // ---- stat directions per card kind (stats with no clear good direction get no bubble)
  var L=function(s){ var o={}; s.split('|').forEach(function(k){ o[k]=1; }); return o; };
  var SPEC={
    hit:{ hi:L('H-Swing%|HR|R|RBI|SB|Barrels|HardHit|BB%|ISO|BABIP|AVG|OBP|SLG|wOBA|xwOBA|xBA|xSLG|wRC+|xRC+|BsR|Off|Bat|Def|WAR|dWAR|EV|EV90|EV90+|maxEV|Barrel%|HardHit%|Hard%|BatSpd|FastSw%|SqUpCon%|SqUpSw%|BlastCon%|BlastSw%|IdealAtkAng%|Contact% (sc)|Z-Contact%|O-Contact%|Z-Contact% (mlb)|O-Contact% (mlb)|Vicky H+|V wOBA|HR+|AVG+|OBP+|SLG+|ISO+|BABIP+|BB%+|xwOBA+|EV+|Barrel%+|HardHit%+|FRV|Range|Arm|Throwing|Blocking|Framing|Inf DP|1B Rec|FP'),
          lo:L('K%|K%+|IFFB%+|Soft%|IFFB%|O-Swing% (mlb)|C-Swing%|W-Swing%|E|FE|TE|PB|WP (C)') },
    pit:{ hi:L('vWAR|K%|K/9|K-BB%|K%+|Stuff+|Location+|Pitching+|vFA (pi)|fWAR|O-Swing%|SwStr%|CSW%|CStr%|F-Strike%|Vicky P+|LOB%'),
          lo:L('RA9|vFIP|vERA|vERA-|ERA|xERA|FIP|xFIP|SIERA|ERA-|FIP-|xFIP-|BB%|BB/9|HR/9|HR/FB|HR|BABIP|EV|EV90|maxEV|Barrel%|HardHit%|BB%+|O-Contact%|Z-Contact%|Contact%|vpERA') },
    def:{ hi:L('Def|dWAR|FRV|Range|Arm|Throwing|Blocking|Framing|Inf DP|1B Rec|FP|Fld|WAR'), lo:L('E|FE|TE|PB|WP (C)') }
  };
  // park-adjusted counterpart columns that already exist in the data
  var COUNTERPART={ hit:{'wOBA':'wRC+'}, pit:{'ERA':'ERA-','FIP':'FIP-','xFIP':'xFIP-'} };
  // stat -> park factor column (from park-factors.csv); counts are adjusted record by record, rates by a weighted factor
  var PFCOL={'HR':'HR','HR/9':'HR','HR/FB':'HR','K%':'SO','K/9':'SO','BB%':'BB','BB/9':'BB','GB%':'GB','FB%':'FB','LD%':'LD','IFFB%':'IFFB','R':'BASIC','RBI':'BASIC'};
  var COUNT={'HR':1,'R':1,'RBI':1};
  // flyball splits (hitters): every column except launch angle gets a bubble; flyball HR is park adjusted like HR
  ['FB','HH FB','Pull FB','HH Pull FB'].forEach(function(l){
    ['BBE','HR','HR%','EV','Dist','Barrel%','wOBA','xwOBA','SLG','xSLG'].forEach(function(m){ SPEC.hit.hi[l+' '+m]=1; });
    SPEC.hit.hi[l==='FB'?'FB% (sc)':l+'%']=1; PFCOL[l+' HR']='HR'; PFCOL[l+' HR%']='HR'; COUNT[l+' HR']=1;
  });

  function csv(line){ var o=[], cur='', q=false; for(var i=0;i<line.length;i++){ var c=line[i]; if(c==='"') q=!q; else if(c===','&&!q){ o.push(cur); cur=''; } else cur+=c; } o.push(cur); return o; }
  function full(c){ return (typeof VPUI!=='undefined' && VPUI.teamName(c)) || ''; }
  function codesFor(name){
    var n=name.trim().toLowerCase(), up=name.trim().toUpperCase(), f=CODES.indexOf(up)>=0? full(up).toLowerCase() : null;
    return CODES.filter(function(c){ var t=full(c).toLowerCase(); return t && (f? t===f : (t===n || t.slice(-n.length-1)===' '+n)); });
  }
  function parse(){
    PF={}; var lines=(text||'').replace(/^﻿/,'').split(/\r?\n/).filter(function(x){ return x.trim(); });
    if(lines.length<2) return;
    var H=csv(lines[0]).map(function(h){ return h.trim().toUpperCase().replace(/\s+/g,''); });
    var iS=H.indexOf('SEASON'), iT=H.indexOf('TEAM'); if(iS<0||iT<0) return;
    lines.slice(1).forEach(function(l){
      var c=csv(l), s=parseInt(c[iS]); if(!s) return;
      var f={}, n={};
      H.forEach(function(h,i){ if(i===iS||i===iT) return; var v=parseFloat(c[i]); if(!isFinite(v)) return;
        var k=h.replace(/AS[LR]$/,''); if(k==='PF') k='BASIC'; if(k==='K') k='SO';
        f[k]=(f[k]||0)+v; n[k]=(n[k]||0)+1; });
      Object.keys(f).forEach(function(k){ f[k]/=n[k]; });
      codesFor(c[iT]).forEach(function(code){ PF[s+'|'+code]=f; });
    });
  }
  function ready(){ if(PF===null && text!==null) parse(); return !!PF && Object.keys(PF).length>0; }
  function F(season,team,col){ var f=PF[season+'|'+team]; var v=f&&f[col]; return v? (HALF? 1+(v/100-1)/2 : v/100) : null; }
  function recsOf(r){ return r.rows&&r.rows.length? r.rows : (r.grp&&r.grp.length? r.grp : [r]); }
  function wOf(x){ return x.PA!=null? x.PA : (x.IPt!=null? x.IPt : 1); }
  function fbar(r,col){ var s=0,w=0; recsOf(r).forEach(function(x){ var f=F(x.Season,x.Team,col); if(f){ s+=f*wOf(x); w+=wOf(x); } }); return w? s/w : null; }

  // value used for ranking: {fn, how}
  function valueFn(kind,name,c,ctx){
    var cp=(COUNTERPART[kind]||{})[name];
    if(cp && ctx.meta[cp]) return {fn:VPUI.dataCol(ctx,cp).get, how:name+' ('+cp+')'};
    var pc=PFCOL[name];
    if(pc && kind!=='def' && name in ctx.idx){
      if(!ready()) return {fn:c.get, miss:name};
      var i=ctx.idx[name];
      if(COUNT[name]) return {fn:function(r){ var s=0,a=0; recsOf(r).forEach(function(x){ var v=x.raw[i]; if(v==null) return; s+=v/(F(x.Season,x.Team,pc)||1); a++; }); return a? s : null; }, how:name+' ('+pc+' park factor)'};
      return {fn:function(r){ var v=c.get(r), f=fbar(r,pc); return v==null? null : v/(f||1); }, how:name+' ('+pc+' park factor)'};
    }
    return {fn:c.get};
  }
  var lb=function(a,v){ var lo=0,hi=a.length; while(lo<hi){ var m=(lo+hi)>>1; if(a[m]<v) lo=m+1; else hi=m; } return lo; };
  var ub=function(a,v){ var lo=0,hi=a.length; while(lo<hi){ var m=(lo+hi)>>1; if(a[m]<=v) lo=m+1; else hi=m; } return lo; };

  // o: {kind, ctx, cols:[{row}], stats:[statCol], poolFor(season)->rows, key(row)->id, seasonsOf(col)->[seasons] (optional)}
  // Each stat is ranked only against the same season's rows (and that season's park factors); a multi-season column averages its seasons' percentiles by PA/IP.
  function compute(o){
    var spec=SPEC[o.kind], pools={}, pct=[], used=[];
    var P=function(s){ if(!pools[s]){ var rows=o.poolFor(s)||[], by={}; rows.forEach(function(r){ by[o.key(r)]=r; }); pools[s]={rows:rows, by:by, sorted:{}}; } return pools[s]; };
    var span=function(col){ var t=String(col.row.SeasonLabel).split(/[\u2013-]/).map(function(x){ return parseInt(x); }).filter(Boolean), a=[]; for(var y=t[0]; y<=t[t.length-1]; y++) a.push(y); return a; };
    o.stats.forEach(function(c){
      var name=(c.k&&c.k.indexOf('c:')===0)? c.k.slice(2) : c.label, row=[];
      var dir=spec.hi[name]? 'hi' : (spec.lo[name]? 'lo' : null), vf=dir? valueFn(o.kind,name,c,o.ctx) : null;
      o.cols.forEach(function(col){
        if(!dir){ row.push(null); return; }
        var key=o.key(col.row), sw=0, sp=0;
        (o.seasonsOf? o.seasonsOf(col) : span(col)).forEach(function(s){
          var p=P(s), r=col.row._k==='stint'? col.row : (p.by[key] || (o.ownFor&&o.ownFor(s,col))); if(!r) return;
          var v=vf.fn(r); if(typeof v!=='number'||!isFinite(v)) return;
          var a=p.sorted[name]; if(!a){ a=[]; p.rows.forEach(function(q){ var x=vf.fn(q); if(typeof x==='number'&&isFinite(x)) a.push(x); }); a.sort(function(m,n){ return m-n; }); p.sorted[name]=a; }
          if(a.length<5) return;
          var q=(lb(a,v)+(ub(a,v)-lb(a,v))/2)/a.length*100; if(dir==='lo') q=100-q;
          var w=wOf(r)||1; sw+=w; sp+=q*w; used.push(s);
        });
        row.push(sw? Math.max(1,Math.min(99,Math.round(sp/sw))) : null);
      });
      pct.push(row);
    });
    var lo=Math.min.apply(null,used), hi=Math.max.apply(null,used);
    return {pct:pct, note:used.length? 'Percentiles: '+(lo===hi? lo : lo+'\u2013'+hi+', by season') : ''};
  }
  return {compute:compute, load:function(){ return loaded; }, pf:function(s,t,c){ return ready()? F(s,t,c) : null; }};
})();
