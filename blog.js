/* Blog engine: reads posts/index.json, renders markdown posts from posts/<slug>/post.md */
var Blog=(function(){
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function parse(txt){
    var m=/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/.exec(txt.replace(/\r/g,'')),meta={},body=txt;
    if(m){body=m[2];m[1].split('\n').forEach(function(l){var i=l.indexOf(':');if(i>0)meta[l.slice(0,i).trim().toLowerCase()]=l.slice(i+1).trim().replace(/^["']|["']$/g,'')})}
    return{meta:meta,body:body};
  }
  function fixUrls(html,slug){
    var base='posts/'+slug+'/';
    return html.replace(/(\s)(src|href|poster)="(?!https?:|\/\/|#|data:|mailto:|\/)([^"]+)"/g,function(_,sp,a,u){u=u;
      if(/^[\w-]+\.html(\?|#|$)/.test(u))return sp+a+'="'+u+'"'; /* links to site pages stay root-relative */
      if(/^\.\.\//.test(u))return sp+a+'="'+u.replace(/^\.\.\//,'')+'"';
      return sp+a+'="'+base+u+'"';});
  }
  function cards(html,slug){
    return html.replace(/<div class="statcard" data-src="([^"]+)"><\/div>/g,function(_,u){
      return '<div class="embed sc"><iframe src="statcard.html?embed=1&src='+encodeURIComponent('posts/'+slug+'/'+u)+'" loading="lazy" scrolling="no"></iframe></div>';});
  }
  var YT=/<p><a href="https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})[^"]*">[^<]*<\/a><\/p>/g,
      TW=/<p><a href="(https?:\/\/(?:www\.)?(?:twitter|x|fixupx|fxtwitter|vxtwitter|fixvx)\.com\/(\w+)\/status\/(\d+))[^"]*">[^<]*<\/a><\/p>/g;
  function social(html){
    return html.replace(YT,function(_,id){return '<div class="embed yt"><iframe src="https://www.youtube-nocookie.com/embed/'+id+'" loading="lazy" allowfullscreen></iframe></div>'})
      .replace(TW,function(_,u,user,id){return '<div class="embed tw" data-tweet="'+user+'/'+id+'"><blockquote class="twitter-tweet"><a href="https://twitter.com/'+user+'/status/'+id+'"></a></blockquote></div>'});
  }
  function tweetCard(t){
    var a=t.author||{},m=(t.media&&t.media.all)||[],h='<div class="tcard"><div class="thead">'+(a.avatar_url?'<img src="'+esc(a.avatar_url)+'" alt="">':'')+'<div><b>'+esc(a.name||'')+'</b><span>@'+esc(a.screen_name||'')+'</span></div></div>';
    if(t.text)h+='<p class="ttext">'+esc(t.text).replace(/\n/g,'<br>')+'</p>';
    if(m.length)h+='<div class="tmedia n'+Math.min(m.length,4)+'">'+m.map(function(x){
      if(x.type==='video')return '<video controls playsinline preload="metadata" poster="'+esc(x.thumbnail_url||'')+'" src="'+esc(x.url)+'"></video>';
      if(x.type==='gif')return '<video autoplay loop muted playsinline src="'+esc(x.url)+'"></video>';
      return '<img src="'+esc(x.url)+'" alt="" loading="lazy">';}).join('')+'</div>';
    return h+'<a class="tlink" href="'+esc(t.url)+'" target="_blank" rel="noopener">View on X</a></div>';
  }
  function widgets(el){
    var fallback=false;
    [].forEach.call(el.querySelectorAll('.embed.tw[data-tweet]'),function(box){
      fetch('https://api.fxtwitter.com/'+box.getAttribute('data-tweet').replace('/','/status/')).then(function(r){return r.json()}).then(function(d){
        if(!d.tweet)throw 0; box.innerHTML=tweetCard(d.tweet);
      }).catch(function(){
        if(window.twttr&&twttr.widgets)return twttr.widgets.load(box);
        var s=document.createElement('script');s.src='https://platform.twitter.com/widgets.js';s.async=true;document.body.appendChild(s);
      });
    });
  }
  window.addEventListener('message',function(e){
    if(!e.data||!e.data.sstCardHeight)return;
    [].forEach.call(document.querySelectorAll('.embed.sc iframe'),function(f){if(f.contentWindow===e.source)f.style.height=Math.ceil(e.data.sstCardHeight)+'px'});
  });
  function fmtDate(d){var t=new Date(d+'T12:00:00');return isNaN(t)?d:t.toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})}
  function exists(e){return fetch('posts/'+encodeURIComponent(e.slug)+'/post.md',{method:'HEAD',cache:'no-cache'}).then(function(r){return r.ok},function(){return true})}
  function load(){return fetch('posts/index.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(a){return Promise.all(a.map(exists)).then(function(ok){return a.filter(function(_,i){return ok[i]})})}).then(function(a){return a.sort(function(x,y){return x.date<y.date?1:x.date>y.date?-1:0})})}
  function fetchPost(slug){return fetch('posts/'+slug+'/post.md',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){var p=parse(t);p.slug=slug;p.html=social(cards(fixUrls(marked.parse(p.body,{gfm:true,breaks:false}),slug),slug));return p})}
  var last=-1;
  function colorize(html){
    return html.replace(/class="embed((?: [a-z]+)?)"/g,function(_,sc){ var n; do{ n=Math.floor(Math.random()*5); }while(n===last); last=n; return 'class="embed'+(sc||'')+' ec'+n+'"'; });
  }
  function render(p,full){
    var m=p.meta,h='<article class="post"><h2 class="ptitle"><a href="post.html?p='+encodeURIComponent(p.slug)+'">'+esc(m.title||p.slug)+'</a></h2>'+
      '<div class="meta">'+(m.date?fmtDate(m.date):'')+(m.read?' · '+esc(m.read)+' min read':'')+'</div>';
    if(m.cover)h+='<img class="cover" src="posts/'+p.slug+'/'+esc(m.cover)+'" alt="">';
    return h+'<div class="body">'+colorize(p.html)+'</div></article>';
  }
  function feed(el,limit){
    return load().then(function(list){
      if(!list.length){el.innerHTML='<div class="empty">No posts yet.</div>';return}
      var shown=list.slice(0,limit||50);
      return Promise.all(shown.map(function(e){return fetchPost(e.slug).catch(function(){return null})})).then(function(ps){
        el.innerHTML=ps.filter(Boolean).map(function(p){return render(p)}).join('')+(list.length>shown.length?'<a class="readmore" href="blog.html">All posts →</a>':'');
        widgets(el);
      });
    }).catch(function(){el.innerHTML='<div class="empty">Posts could not be loaded (posts/index.json missing).</div>'});
  }
  function titles(el){
    return load().then(function(list){
      el.innerHTML=list.length?'<ul class="list">'+list.map(function(e){return '<li><a href="post.html?p='+encodeURIComponent(e.slug)+'"><div class="t">'+esc(e.title)+'</div><div class="d">'+fmtDate(e.date)+(e.summary?' — '+esc(e.summary):'')+'</div></a></li>'}).join('')+'</ul>':'<div class="empty">No posts yet.</div>';
    }).catch(function(){el.innerHTML='<div class="empty">Posts could not be loaded (posts/index.json missing).</div>'});
  }
  function single(el){
    var slug=new URLSearchParams(location.search).get('p');
    if(!slug){el.innerHTML='<div class="empty">No post selected.</div>';return}
    return fetchPost(slug).then(function(p){document.title=(p.meta.title||slug)+' – Sports Stat Tools';el.innerHTML=render(p)+'<a class="readmore" href="blog.html">← All posts</a>';widgets(el)}).catch(function(){el.innerHTML='<div class="empty">Post not found.</div>'});
  }
  return{feed:feed,titles:titles,single:single,parse:parse};
})();
