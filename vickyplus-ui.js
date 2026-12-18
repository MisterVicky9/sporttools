// Shared table / column-picker helpers for the Vicky+ pages.
var VPUI = (function(){
  var LS_KEY='vp_cols_v3';
  var $=function(id){ return document.getElementById(id); };
  var esc=function(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); };
  function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lsSet(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }

  function dataCol(ctx,name){
    var m=ctx.meta[name], i=ctx.idx[name];
    var col={k:'c:'+name, label:name, txt:m.type==='text', get:function(r){ return r.raw[i]; }, fmt:VP.fmtFor(m)};
    // WAR links to the WAR editor when the page provides VPUI.warHref(row) (single-season position player rows only)
    if((name==='Vicky H+'||name==='V wOBA'||name==='V wOBA Gap') && '_vhInc' in ctx.idx) col.mark=function(r){ return r.raw[ctx.idx._vhInc]>0; };
    if(name==='WAR'||name==='fWAR') col.html=function(r,s){ var h=VPUI.warHref&&VPUI.warHref(r); return h? '<a class="warlink" href="'+esc(h)+'" title="Open in WAR editor">'+esc(s)+'</a>' : esc(s); };
    return col;
  }
  function sortRows(rows,col,dir){
    var d=dir==='asc'?1:-1;
    return rows.slice().sort(function(a,b){
      var x=col.get(a), y=col.get(b), xn=(x==null||x===''), yn=(y==null||y==='');
      if(xn&&yn) return 0; if(xn) return 1; if(yn) return -1;
      return typeof x==='string' ? d*x.localeCompare(y) : d*(x-y);
    });
  }
  // o: {el, cols, rows, sortKey, sortDir, rank, onSort(k), rowClass(r)}
  function drawTable(o){
    var h='<thead><tr>'+(o.check?'<th class="nosort"></th>':'')+(o.rank?'<th class="nosort">#</th>':'');
    o.cols.forEach(function(c){
      var sortable=o.onSort && c.sortable!==false;
      h+='<th class="'+(c.txt?'txt ':'')+(c.k==='Name'?'name ':'')+(c.k===o.sortKey?'sorted ':'')+(sortable?'':'nosort')+'"'+(o.reorder&&(!o.canMove||o.canMove(c.k))?' draggable="true" title="Drag to move this column"':'')+' data-k="'+esc(c.k)+'">'+lab(c.label)+(c.k===o.sortKey?(o.sortDir==='asc'?' ▲':' ▼'):'')+'</th>';
    });
    h+='</tr></thead><tbody>';
    o.rows.forEach(function(r,i){
      h+='<tr'+(o.rowClass&&o.rowClass(r)?' class="'+o.rowClass(r)+'"':'')+'>'+(o.check?'<td class="sel"><input type="checkbox" data-i="'+i+'"'+(o.check.on(r)?' checked':'')+(o.check.off(r)?' disabled':'')+' aria-label="Select row"></td>':'')+(o.rank?'<td class="rank">'+(i+1)+'</td>':'');
      o.cols.forEach(function(c){
        var v=c.get(r), s=c.fmt? c.fmt(v,r) : (v==null?'':v);
        s = c.html ? c.html(r,s) : esc(s);
        var mk=c.mark&&c.mark(r)&&s!=='';
        h+='<td class="'+(c.txt?'txt ':'')+(c.k==='Name'?'name ':'')+(c.bold?'key ':'')+(mk?'inc':'')+'">'+s+(mk?'*':'')+'</td>';
      });
      h+='</tr>';
    });
    o.el.innerHTML=h+'</tbody>';
    if(o.reorder){
      var drag=null;
      [].forEach.call(o.el.querySelectorAll('th[draggable]'),function(th){
        th.addEventListener('dragstart',function(e){ drag=th.getAttribute('data-k'); th.classList.add('dragging'); try{ e.dataTransfer.setData('text/plain',drag); e.dataTransfer.effectAllowed='move'; }catch(x){} });
        th.addEventListener('dragend',function(){ th.classList.remove('dragging'); [].forEach.call(o.el.querySelectorAll('th.dragover'),function(x){ x.classList.remove('dragover'); }); });
        th.addEventListener('dragover',function(e){ if(drag===null) return; e.preventDefault(); th.classList.add('dragover'); });
        th.addEventListener('dragleave',function(){ th.classList.remove('dragover'); });
        th.addEventListener('drop',function(e){ e.preventDefault(); var to=th.getAttribute('data-k'), f=drag; drag=null; if(f!==null&&f!==to) o.reorder(f,to); });
      });
    }
    if(o.onSort) o.el.querySelectorAll('th[data-k]:not(.nosort)').forEach(function(th){ th.addEventListener('click',function(){ o.onSort(th.getAttribute('data-k')); }); });
  }
  function downloadCSV(cols,rows,filename,rank){
    var q=function(s){ s=String(s==null?'':s); return /[",\n]/.test(s)? '"'+s.replace(/"/g,'""')+'"' : s; };
    var out=[(rank?['Rank']:[]).concat(cols.map(function(c){return c.label;})).map(q).join(',')];
    rows.forEach(function(r,i){ out.push((rank?[i+1]:[]).concat(cols.map(function(c){ var v=c.get(r); return typeof v==='number'? Math.round(v*10000)/10000 : v; })).map(q).join(',')); });
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([out.join('\n')],{type:'text/csv'})); a.download=filename;
    document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },500);
  }

  // Column picker: shared selection (saved in localStorage) across pages.
  var SUBS={'Vicky P+':'Vicky<sub>P</sub>+','Vicky H+':'Vicky<sub>H</sub>+','V wOBA':'<sub>V</sub>wOBA','V wOBA Gap':'<sub>V</sub>wOBA Gap'};
  function lab(n){ return SUBS[n]||esc(n); }
  function Picker(ctx,onChange,opts){
    var self=this; this.ctx=ctx; this.onChange=onChange; this.key=(opts&&opts.key)||LS_KEY; this.only=opts&&opts.only; this.defaults=(opts&&opts.defaults)||function(c){ return VP.defaultCols(c); };
    var saved=null; try{ saved=JSON.parse(lsGet(this.key)); }catch(e){}
    this.chosen=Array.isArray(saved)? saved.filter(function(n){ return n in ctx.meta; }) : this.defaults(ctx);
    $('pickQ').addEventListener('input',function(){ self.draw(); });
    $('colsBtn').addEventListener('click',function(){ $('picker').classList.toggle('hidden'); });
    $('pickClear').addEventListener('click',function(){ self.set([]); });
    $('pickReset').addEventListener('click',function(){ self.set(self.defaults(ctx)); });
    $('pickStats').addEventListener('click',function(){
      self.set(self.chosen.concat(ctx.columns.filter(function(c){return c.kind==='stat'&&!c.adj&&self.chosen.indexOf(c.name)<0&&(!self.only||self.only.indexOf(c.name)>=0);}).map(function(c){return c.name;})));
    });
    $('picker').addEventListener('change',function(e){
      var n=e.target.getAttribute('data-n'); if(n===null) return; var i=self.chosen.indexOf(n);
      if(e.target.checked&&i<0) self.chosen.push(n); else if(!e.target.checked&&i>=0) self.chosen.splice(i,1);
      self.touched(); onChange();
    });
    if(opts&&opts.loadouts){
      var bar=document.createElement('div'); bar.className='loadouts'; bar.id='loadouts';
      bar.innerHTML='<span>Loadouts</span>'+Object.keys(opts.loadouts).map(function(k){ return '<button type="button" data-l="'+esc(k)+'">'+esc(k)+'</button>'; }).join('');
      $('picker').insertBefore(bar,$('picker').firstChild);
      var dl=opts.loadouts.Default; if(dl&&JSON.stringify(self.chosen)===JSON.stringify(dl.filter(function(n){ return n in ctx.meta; }))) bar.querySelector('[data-l="Default"]').classList.add('on');
      bar.addEventListener('click',function(e){
        var k=e.target.getAttribute('data-l'); if(k===null) return;
        var v=opts.loadouts[k]; if(typeof v==='function') v=v(); self.set(v.filter(function(n){ return n in ctx.meta; })); [].forEach.call(bar.querySelectorAll('button'),function(x){ x.classList.toggle('on',x===e.target); });
        if(self.adjBox) self.adjBox.classList.toggle('hidden',k!==ADJ_LOADOUT);
      });
      if(opts.adj){
        var box=this.adjBox=document.createElement('div'); box.className='picker hidden'; box.id='adjBox';
        box.innerHTML='<div class="top"><input type="search" id="adjQ" placeholder="Find a stat…"></div><h4>Pick any stat to show as a + stat (100 = league average for that season, park adjusted where a park factor exists)</h4><div class="grid" id="adjList"></div>';
        bar.insertAdjacentElement('afterend',box);
        box.addEventListener('input',function(e){ if(e.target.id==='adjQ') self.drawAdj(); });
        box.addEventListener('change',function(e){
          e.stopPropagation(); var n=e.target.getAttribute('data-n'); if(n===null) return; var i=self.chosen.indexOf(n);
          if(e.target.checked&&i<0) self.chosen.push(n); else if(!e.target.checked&&i>=0) self.chosen.splice(i,1);
          self.save(); self.draw(); onChange();
        });
        this.drawAdj();
      }
    }
    $('picker').addEventListener('click',function(e){
      var b=e.target.closest&&e.target.closest('button[data-mv]'); if(!b) return;
      var n=b.getAttribute('data-n'), i=self.chosen.indexOf(n), j=i+(b.getAttribute('data-mv')==='l'?-1:1);
      if(i<0||j<0||j>=self.chosen.length) return; self.chosen.splice(j,0,self.chosen.splice(i,1)[0]); self.touched(); self.onChange();
    });
    this.draw();
  }
  var ADJ_LOADOUT='Park/Era Adj';
  Picker.prototype.drawAdj=function(){
    var self=this, q=($('adjQ')||{value:''}).value.trim().toLowerCase(), L=self.ctx.adjList||[];
    $('adjList').innerHTML=L.filter(function(d){ return !q||d.label.toLowerCase().indexOf(q)>=0; }).map(function(d){ return '<label><input type="checkbox" data-n="'+esc(d.col)+'"'+(self.chosen.indexOf(d.col)>=0?' checked':'')+'>'+lab(d.col)+'</label>'; }).join('')||'<span style="font-size:12px;color:#999">none</span>';
  };
  // Called after the chosen list changes by hand: saves, clears the loadout highlight, redraws the popup.
  Picker.prototype.touched=function(){ this.save(); var o=$('loadouts'); if(o) [].forEach.call(o.querySelectorAll('button'),function(x){ x.classList.remove('on'); }); this.draw(); };
  // Drag a header onto another header: the dragged column takes that column's place.
  Picker.prototype.move=function(from,to){
    from=String(from).replace(/^c:/,''); to=String(to).replace(/^c:/,'');
    var i=this.chosen.indexOf(from), j=this.chosen.indexOf(to); if(i<0||j<0||i===j) return;
    this.chosen.splice(j,0,this.chosen.splice(i,1)[0]); this.touched(); this.onChange();
  };
  Picker.prototype.save=function(){ lsSet(this.key,JSON.stringify(this.chosen)); };
  Picker.prototype.set=function(a){ [].forEach.call(document.querySelectorAll('#loadouts button'),function(x){ x.classList.remove('on'); }); this.chosen=a; this.save(); this.draw(); if(this.adjBox) this.drawAdj(); this.onChange(); };
  // Stat groups for the column list. First matching rule wins; anything unmatched lands in Other.
  var GROUPS=[
    ['Playing time & counting',/^(G|GS|W|L|SV|IP|PA|TBF|Pitches|R|ER|HR|R|RBI|SB|ER|BB|IBB|HBP|SO|WP|BK|RS|Events|Barrels|HardHit|FB BBE|HH FB BBE|Pull FB BBE|HH Pull FB BBE|FB HR|HH FB HR|Pull FB HR|HH Pull FB HR)$/],
    ['Value & WAR',/^(f?WAR|vWAR|RAR|Rep|Lg Adj|Off|BsR|Bat|Vicky [PH]\+|V wOBA( Gap)?|vERA|vERA-)$/],
    ['ERA estimators',/^(ERA|xERA|FIP|vFIP|xFIP|SIERA|ERA-|FIP-|xFIP-|E-F|RA9|RA9def|RS\/9)$/],
    ['Defense',/^(Inn|Inn \w+|IF Runs|OF Runs|Catch Runs|Def Runs|Def|Fld|Pos Adj|dWAR|FRV|Range|Arm|Throwing|Blocking|Framing|PO|A|E|FE|TE|DP[SFT]?|Scp|SB Against|CS Against|PB|WP \(C\)|Inf DP|1B Rec|FP)$/],
    ['Pitch modeling',/^(Stuff\+|Location\+|Pitching\+|vFA.*)$/],
    ['Bat tracking',/^(BatSpd|FastSw%|SqUp\w+%|Blast\w+%|CompSw|Tilt|AtkAng|AtkDir|IdealAtkAng%|SwgLng)$/],
    ['Plate discipline',/(Swing%|Contact%|Zone%|SwStr%|CStr%|CSW%|F-Strike%)/],
    ['Batted ball & contact quality',/^(EV|LA|EV90|maxEV|Barrel%|HardHit%|xBA|xSLG|xwOBA|LD%|GB%|FB%|IFFB%|GB\/FB|HR\/FB|BABIP|LOB%|Pull%|Cent%|Oppo%|Soft%|Med%|Hard%|(HH |Pull |HH Pull )?FB .*|(HH |Pull |HH Pull )?FB% \\(sc\\)|(HH |Pull |HH Pull )?FB%)$/],
    ['Plus stats (100 = average)',/[+]$/],
    ['Rates & results',/^(gmLI|K%|BB%|K-BB%|K\/9|BB\/9|HR\/9|AVG|OBP|SLG|ISO|wOBA|BB\/K|K%\+|BB%\+)$/]
  ];
  function groupOf(n){ for(var i=0;i<GROUPS.length;i++) if(GROUPS[i][1].test(n)) return GROUPS[i][0]; return 'Other'; }
  Picker.prototype.draw=function(){
    var self=this, q=$('pickQ').value.trim().toLowerCase(), strip='', info='', by={}, order=GROUPS.map(function(g){return g[0];}).concat(['Other']);
    function box(c){ return '<label><input type="checkbox" data-n="'+esc(c.name)+'"'+(self.chosen.indexOf(c.name)>=0?' checked':'')+'>'+lab(c.name)+'</label>'; }
    self.ctx.columns.forEach(function(c){
      if((c.kind!=='info'&&c.kind!=='stat') || c.name==='Name' || c.name==='Season' || (self.only && self.only.indexOf(c.name)<0)) return;
      if(q && c.name.toLowerCase().indexOf(q)<0) return;
      if(c.kind==='info') info+=box(c); else { var g=groupOf(c.name); (by[g]=by[g]||[]).push(box(c)); }
    });
    $('pickInfo').innerHTML=info||'<span style="font-size:12px;color:#999">none</span>';
    var h=''; order.forEach(function(g){ if(by[g]) h+='<div class="pgrp"><h5>'+esc(g)+'</h5><div class="grid">'+by[g].join('')+'</div></div>'; });
    $('pickStat').innerHTML=h||'<span style="font-size:12px;color:#999">none</span>';
    var shown=self.chosen.filter(function(n){ return n!=='Name'&&n!=='Season'; });
    strip=shown.map(function(n,i){ return '<span class="chip"><button type="button" data-mv="l" data-n="'+esc(n)+'" aria-label="Move '+esc(n)+' left"'+(i?'':' disabled')+'>‹</button>'+lab(n)+'<button type="button" data-mv="r" data-n="'+esc(n)+'" aria-label="Move '+esc(n)+' right"'+(i<shown.length-1?'':' disabled')+'>›</button></span>'; }).join('');
    var o=$('pickOrder'); if(o) o.innerHTML=strip||'<span style="font-size:12px;color:#999">No columns chosen</span>';
  };
  Picker.prototype.cols=function(skip){
    var self=this; return this.chosen.filter(function(n){ return n!=='Name'&&n!=='Season'&&n!==skip; }).map(function(n){ return dataCol(self.ctx,n); });
  };
  // Minimum-value filters: any stat (typed in the box, with suggestions) must be at least the number given. Percent stats are entered as percents.
  function StatFilter(ctx,host,onChange,extra){
    var names={};
    (extra||[]).forEach(function(e){ names[e.name]={get:e.get,pct:!!e.pct}; });
    ctx.columns.forEach(function(c){ if(c.type==='num' && c.kind!=='aux' && c.name!=='Season' && !(c.name in names)) names[c.name]={get:dataCol(ctx,c.name).get,pct:c.fmt==='pct'}; });
    host.innerHTML='<label class="l">Stat filter:</label><span class="sfl"></span><button type="button" class="btn secondary sfadd">+ Add</button><div class="sfsug" role="listbox" hidden></div>';
    var box=host.querySelector('.sfl');
    function add(){
      var s=document.createElement('span'); s.className='sfrow';
      s.innerHTML='<input class="sfn" autocomplete="off" placeholder="Stat" aria-label="Stat"> <select class="sfo" aria-label="Comparison"><option value="ge">&ge;</option><option value="gt">&gt;</option><option value="le">&le;</option><option value="lt">&lt;</option></select> <input class="sfv" type="number" step="any" placeholder="value" aria-label="Value"><button type="button" class="sfx" aria-label="Remove filter">&times;</button>';
      box.appendChild(s);
    }
    add();
    // autosuggest: names starting with the text first, then names containing it, then names whose letters appear in order
    var sug=host.querySelector('.sfsug'), list=Object.keys(names), cur=null, act=-1;
    var squash=function(t){ return t.toLowerCase().replace(/[^a-z0-9+%]/g,''); };
    function matches(q){
      q=squash(q); if(!q) return list.slice(0,40);
      var a=[],b=[],c=[];
      list.forEach(function(n){ var k=squash(n); if(k.indexOf(q)===0) a.push(n); else if(k.indexOf(q)>0) b.push(n); else { var p=0; for(var i=0;i<k.length&&p<q.length;i++) if(k[i]===q[p]) p++; if(p===q.length) c.push(n); } });
      return a.concat(b,c).slice(0,40);
    }
    function show(inp){
      cur=inp; var m=matches(inp.value);
      if(!m.length || (m.length===1 && m[0]===inp.value)){ sug.hidden=true; return; }
      act=-1; sug.innerHTML=m.map(function(n){ return '<div role="option" data-n="'+esc(n)+'">'+esc(n)+'</div>'; }).join('');
      var r=inp.getBoundingClientRect(); sug.style.left=r.left+'px'; sug.style.top=r.bottom+'px'; sug.style.minWidth=r.width+'px'; sug.hidden=false;
    }
    function pick(n){ cur.value=n; sug.hidden=true; cur.dispatchEvent(new Event('input',{bubbles:true})); cur.parentNode.querySelector('.sfv').focus(); }
    function mark(){ [].forEach.call(sug.children,function(d,i){ d.classList.toggle('on',i===act); if(i===act) d.scrollIntoView({block:'nearest'}); }); }
    host.addEventListener('focusin',function(e){ if(e.target.classList.contains('sfn')) show(e.target); });
    host.addEventListener('focusout',function(e){ if(e.target.classList.contains('sfn')) setTimeout(function(){ if(document.activeElement!==cur) sug.hidden=true; },120); });
    host.addEventListener('keydown',function(e){
      if(!e.target.classList.contains('sfn')) return;
      if(sug.hidden){ if(e.key==='ArrowDown') show(e.target); return; }
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); act=(act+(e.key==='ArrowDown'?1:-1)+sug.children.length)%sug.children.length; mark(); }
      else if(e.key==='Enter'||e.key==='Tab'){ var d=sug.children[act<0&&e.key==='Enter'?0:act]; if(d){ e.preventDefault(); pick(d.dataset.n); } }
      else if(e.key==='Escape') sug.hidden=true;
    });
    sug.addEventListener('mousedown',function(e){ var d=e.target.closest('[data-n]'); if(d){ e.preventDefault(); pick(d.dataset.n); } });
    window.addEventListener('scroll',function(){ sug.hidden=true; },true);
    host.addEventListener('input',function(e){
      if(e.target.classList.contains('sfn')){ var n=names[e.target.value]; e.target.parentNode.querySelector('.sfv').placeholder=n&&n.pct?'value (%)':'value'; if(e.isTrusted) show(e.target); }
      onChange();
    });
    host.addEventListener('click',function(e){
      if(e.target.classList.contains('sfadd')) add();
      else if(e.target.classList.contains('sfx')){ var r=e.target.parentNode; if(box.children.length>1) r.remove(); else r.querySelectorAll('input').forEach(function(i){ i.value=''; }); onChange(); }
    });
    this.apply=function(rows){
      var fs=[].map.call(box.querySelectorAll('.sfrow'),function(s){ var n=names[s.querySelector('.sfn').value], v=parseFloat(s.querySelector('.sfv').value); return n&&!isNaN(v)? {n:n,v:v,o:s.querySelector('.sfo').value} : null; }).filter(Boolean);
      if(!fs.length) return rows;
      return rows.filter(function(r){ return fs.every(function(f){ var x=f.n.get(r); if(x==null || x==='' || isNaN(x)) return false; var y=f.n.pct? x*100 : x; return f.o==='gt'? y>f.v : f.o==='le'? y<=f.v : f.o==='lt'? y<f.v : y>=f.v; }); });
    };
  }
  // Qualified: 3.1 PA per team game (502 in 162), or 161.1 IP in 162 games (a game's worth of innings minus 2/3), summed over the seasons in the row. 2020 had 60 games.
  function qualNeed(seasons, kind){ return seasons.reduce(function(a,s){ var g=s===2020?60:162; return a+(kind==='pa'? Math.floor(3.1*g) : g-2/3-1e-6); },0); }
  var PICKER_HTML='<div class="picker hidden" id="picker"><div class="top"><input type="search" id="pickQ" placeholder="Find a column…"><button id="pickStats" type="button">Add all stats</button><button id="pickClear" type="button">Clear</button><button id="pickReset" type="button">Reset</button></div><h4>Column order <em>(drag a column heading in the table, or use the arrows)</em></h4><div class="chips" id="pickOrder"></div><h4>Player info</h4><div class="grid" id="pickInfo"></div><h4>Stats</h4><div id="pickStat" class="statlist"></div></div>';
  function inputsNote(ctx){
    var names=ctx.feats.map(function(f){return f.key;}).join(', ');
    return 'Vicky+ is a composite of '+names+', weighted and scaled so 100 = league average (weighted by innings pitched) and 20 points = 1 standard deviation within each season.'+(ctx.full?'':' Add Z-Contact% and SwStr% to the export for the full six-input version.');
  }

  // ---- Stat card handoff (opens statcard.html with a prebuilt card) ----
  var MLB_NAMES={ARI:'Arizona Diamondbacks',ATL:'Atlanta Braves',BAL:'Baltimore Orioles',BOS:'Boston Red Sox',CHC:'Chicago Cubs',CHW:'Chicago White Sox',CWS:'Chicago White Sox',CIN:'Cincinnati Reds',CLE:'Cleveland Guardians',COL:'Colorado Rockies',DET:'Detroit Tigers',HOU:'Houston Astros',KCR:'Kansas City Royals',KC:'Kansas City Royals',LAA:'Los Angeles Angels',LAD:'Los Angeles Dodgers',MIA:'Miami Marlins',MIL:'Milwaukee Brewers',MIN:'Minnesota Twins',NYM:'New York Mets',NYY:'New York Yankees',OAK:'Oakland Athletics',ATH:'Oakland Athletics',PHI:'Philadelphia Phillies',PIT:'Pittsburgh Pirates',SDP:'San Diego Padres',SD:'San Diego Padres',SEA:'Seattle Mariners',SFG:'San Francisco Giants',SF:'San Francisco Giants',STL:'St. Louis Cardinals',TBR:'Tampa Bay Rays',TB:'Tampa Bay Rays',TEX:'Texas Rangers',TOR:'Toronto Blue Jays',WSN:'Washington Nationals',WSH:'Washington Nationals'};
  var CARD_COLORS=['#111111','#A71930','#5A5A5A','#1A5FB4','#2E7D32','#6A1B9A','#B26A00','#00796B'];
  function cardColor(i){ if(CARD_COLORS[i]) return CARD_COLORS[i]; var h=((i-8)*137.508)%360,l=0.36,a=0.6*Math.min(l,1-l),f=function(k){ var q=(k+h/30)%12; return Math.round(255*(l-a*Math.max(-1,Math.min(q-3,9-q,1)))).toString(16).padStart(2,'0'); }; return '#'+f(0)+f(8)+f(4); }
  function teamName(s){
    if(!s) return '';
    var t=String(s).split(/[^A-Za-z]+/);
    for(var i=0;i<t.length;i++) if(MLB_NAMES[t[i].toUpperCase()]) return MLB_NAMES[t[i].toUpperCase()];
    return '';
  }
  // columns: [{label, row}] (max 6); statCols: [{label,get,fmt}]; opts: {title, team, subtitle}
  function buildCardState(columns, statCols, opts){
    // Several players: different seasons go in each name line; one shared season goes in the title.
    var seasonRow=null, nm={}, se=columns.map(function(k){ var r=k.row||{}; nm[r.Name]=1; return String(r.SeasonLabel||r.Season||''); });
    if(Object.keys(nm).length>1 && se.every(Boolean)){
      var diff=se.some(function(s){ return s!==se[0]; }); opts=Object.assign({},opts);
      if(diff){
        var full=columns.map(function(k,i){ return k.label.indexOf(se[i])<0? k.label+' '+se[i] : k.label; });
        if(columns.length>6 || full.some(function(l){ return l.length>22; })){ seasonRow=se; columns=columns.map(function(k,i){ return k.label.slice(-se[i].length-1)===' '+se[i]? Object.assign({},k,{label:k.label.slice(0,-se[i].length-1)}) : k; }); if(opts.subtitle==='Season') opts.subtitle='Player'; }
        else { columns=columns.map(function(k,i){ return Object.assign({},k,{label:full[i]}); }); if(opts.subtitle==='Season') opts.subtitle='Name and Season'; }
      }
      else { columns=columns.map(function(k,i){ return k.label.slice(-se[i].length-1)===' '+se[i]? Object.assign({},k,{label:k.label.slice(0,-se[i].length-1)}) : k; });
        if(opts.title && opts.title.indexOf(se[0])<0) opts.title=se[0]+' '+opts.title; if(opts.subtitle==='Season') opts.subtitle='Player'; }
    }
    var ID=['Team','Pos','G','GS','PA','IP','IPt','Inn'], rk=function(c){ var i=ID.indexOf(c.label); return i<0? 99 : i; };
    statCols=statCols.map(function(c,i){ return [c,i]; }).sort(function(a,b){ return rk(a[0])-rk(b[0]) || a[1]-b[1]; }).map(function(x){ return x[0]; });
    var rows=statCols.map(function(c){
      return {label:c.label, labelHtml:SUBS[c.label]||'', isPctl:false, values:columns.map(function(k){
        var v=c.get(k.row), s=c.fmt? c.fmt(v,k.row) : (v==null?'':String(v));
        return {value:(s===''||s==null)?'—':String(s), rawstat:''};
      })};
    });
    var note='';
    var addSeason=function(){ if(seasonRow) rows.unshift({label:'Season', labelHtml:'', isPctl:false, values:seasonRow.map(function(s){ return {value:s, rawstat:''}; })}); };
    if(opts.bub && typeof BUB!=='undefined'){
      var B=BUB.compute(Object.assign({cols:columns, stats:statCols}, opts.bub));
      rows.forEach(function(r,i){ r.values.forEach(function(v,j){ if(B.pct[i][j]!=null) v.pct=B.pct[i][j]; }); });
      note='';
    }
    addSeason();
    return {version:1, note:note, title:opts.title||'', team:opts.team||'', subtitle:opts.subtitle||'', cardStyle:'table', mainPhoto:null,
      columns:columns.map(function(k,i){ return {label:k.label, team:(k.team!=null?k.team:teamName((k.row&&(k.row.Team||k.row.Name))||'')), color:cardColor(i), photo:null, hs:(k.row&&k.row.mlbam!=null&&isFinite(k.row.mlbam))?String(Math.round(k.row.mlbam)):''}; }), rows:rows};
  }
  function launchCard(state){
    var b=btoa(unescape(encodeURIComponent(JSON.stringify(state)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    if(b.length>6000){ try{ localStorage.setItem('vp_handoff',JSON.stringify(state)); location.href='statcard.html#vpls'; return; }catch(e){} }
    location.href='statcard.html#vp='+b;
  }

  // Season-by-season line chart of any stat. opts: {host, ctx, extra:[{k,label,get,fmt}], rows (one total row per season), seasons, def (key)}
  var chartKey=null, showLg=(lsGet('vp_chart_lg')!=='0');
  function statChart(o){
    var opts=[].concat(o.extra||[]);
    Object.keys(o.ctx.meta).forEach(function(n){
      var m=o.ctx.meta[n]; if(m.type==='text'||n==='Season'||n==='Name'||n==='Team') return;
      opts.push(dataCol(o.ctx,n));
    });
    opts=opts.filter(function(c){ return o.rows.some(function(r){ var v=c.get(r); return typeof v==='number'&&isFinite(v); }); });
    var seen={}; opts=opts.filter(function(c){ if(seen[c.label]) return false; seen[c.label]=1; return true; });
    if(!opts.length){ o.host.innerHTML=''; return; }
    var cur=opts.filter(function(c){ return c.k===chartKey; })[0] || opts.filter(function(c){ return c.k===o.def; })[0] || opts[0];
    function draw(){
      var pts=o.rows.map(function(r){ return {Season:r.Season, y:cur.get(r), r:r}; }).filter(function(p){ return typeof p.y==='number'&&isFinite(p.y); });
      var W=640,H=220,L=48,R=16,T=18,B=30;
      var meta=o.ctx.meta[cur.label], plain=meta&&meta.agg==='sum';
      var lg=!showLg? [] : o.seasons.map(function(s){
        var rs=o.pop? o.pop(s) : [], sw=0, sv=0, n=0;
        rs.forEach(function(r){ var v=cur.get(r); if(typeof v!=='number'||!isFinite(v)) return; var w=plain?1:(o.wt(r)||0); sw+=w; sv+=v*w; n++; });
        return (n>=5&&sw>0)? {Season:s, y:sv/sw} : null;
      }).filter(Boolean);
      var ys=pts.map(function(p){return p.y;}).concat(lg.map(function(p){return p.y;}));
      var lo=Math.min.apply(null,ys), hi=Math.max.apply(null,ys); if(hi===lo){ hi+=1; lo-=1; }
      var span=hi-lo, pw=Math.pow(10,Math.floor(Math.log10(span))), step=[1,2,2.5,5,10].map(function(m){return m*pw;}).filter(function(s){ return span/s<=6; })[0]||pw*10;
      lo=Math.floor(lo/step-1e-9)*step; hi=Math.ceil(hi/step+1e-9)*step;
      var sea=o.seasons, x=function(s){ return L+(sea.length>1?(s-sea[0])/(sea[sea.length-1]-sea[0]):0.5)*(W-L-R); };
      var y=function(v){ return T+(1-(v-lo)/(hi-lo))*(H-T-B); };
      var f=function(v,r){ return cur.fmt? cur.fmt(v,r) : (Math.abs(v)>=100? String(Math.round(v)) : (+v.toFixed(3)).toString()); };
      var g='', t;
      for(t=lo;t<=hi+step/2;t+=step){ var yy=y(t); g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+yy+'" y2="'+yy+'" stroke="#e4e4e4"/><text x="'+(L-6)+'" y="'+(yy+4)+'" text-anchor="end" font-size="11" fill="#888">'+esc(f(+t.toFixed(6)))+'</text>'; }
      if(lg.length) g+='<path d="'+lg.map(function(p,i){ return (i?'L':'M')+x(p.Season)+','+y(p.y); }).join(' ')+'" fill="none" stroke="#E3A008" stroke-width="2" stroke-dasharray="5 4"/>'+lg.map(function(p){ return '<circle cx="'+x(p.Season)+'" cy="'+y(p.y)+'" r="2.5" fill="#E3A008"/>'; }).join('');
      sea.forEach(function(s){ g+='<text x="'+x(s)+'" y="'+(H-10)+'" text-anchor="middle" font-size="11" fill="#888">'+s+'</text>'; });
      g+='<path d="'+pts.map(function(p,i){ return (i?'L':'M')+x(p.Season)+','+y(p.y); }).join(' ')+'" fill="none" stroke="#36A9AA" stroke-width="2.5"/>';
      pts.forEach(function(p){ g+='<circle cx="'+x(p.Season)+'" cy="'+y(p.y)+'" r="4" fill="#36A9AA"/><text x="'+x(p.Season)+'" y="'+(y(p.y)-9)+'" text-anchor="middle" font-size="11" font-weight="700" fill="#222">'+esc(f(p.y,p.r))+'</text>'; });
      o.host.querySelector('.chartsvg').innerHTML='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(cur.label)+' by season">'+g+'</svg>';
    }
    o.host.innerHTML='<div style="margin:0 0 6px"><select class="chartsel" aria-label="Chart stat" style="padding:6px 8px;border:1px solid #cfc8b8;border-radius:4px;font-size:14px;background:#fff">'+opts.map(function(c){ return '<option value="'+esc(c.k)+'"'+(c===cur?' selected':'')+'>'+esc(c.label)+'</option>'; }).join('')+'</select> <label style="font-size:13px;color:#A87400;margin-left:10px;cursor:pointer;white-space:nowrap"><input type="checkbox" class="chartlg"'+(showLg?' checked':'')+'> - - League average</label></div><div class="chartsvg"></div>';
    o.host.querySelector('.chartsel').onchange=function(){ var k=this.value; cur=opts.filter(function(c){return c.k===k;})[0]; chartKey=k; draw(); };
    o.host.querySelector('.chartlg').onchange=function(){ showLg=this.checked; lsSet('vp_chart_lg',showLg?'1':'0'); draw(); };
    draw();
  }
  function selectTools(all,none){
    var b=$('cardBtn'); if(!b||$('selAllBtn')) return;
    var mk=function(t,id,fn,on){ var x=document.createElement('button'); x.type='button'; x.className='btn secondary'; x.id=id; x.textContent=t; x.onclick=function(){ fn(); [].forEach.call(document.querySelectorAll('#tbl td.sel input'),function(c){ c.checked=on; }); }; return x; };
    b.after(mk('Select all','selAllBtn',all,true),mk('Select none','selNoneBtn',none,false));
  }
  var DIVS={'AL East':['BAL','BOS','NYY','TBR','TOR'],'AL Central':['CHW','CLE','DET','KCR','MIN'],'AL West':['ATH','OAK','HOU','LAA','SEA','TEX'],'NL East':['ATL','MIA','NYM','PHI','WSN'],'NL Central':['CHC','CIN','MIL','PIT','STL'],'NL West':['ARI','COL','LAD','SDP','SFG']};
  function inDiv(d,t){ if(!d||d==='all') return true; for(var k in DIVS) if((d.length===2? k.slice(0,2)===d : k===d) && DIVS[k].indexOf(t)>=0) return true; return false; }
  var DIV_OPTS='<option value="all">All MLB</option><option value="AL">American League</option><option value="NL">National League</option>'+Object.keys(DIVS).map(function(k){ return '<option>'+k+'</option>'; }).join('');
  return {inDiv:inDiv, DIV_OPTS:DIV_OPTS, qualNeed:qualNeed, StatFilter:StatFilter, selectTools:selectTools, statChart:statChart, $:$, esc:esc, dataCol:dataCol, sortRows:sortRows, drawTable:drawTable, downloadCSV:downloadCSV, Picker:Picker, PICKER_HTML:PICKER_HTML, inputsNote:inputsNote, teamName:teamName, buildCardState:buildCardState, launchCard:launchCard};
})();
