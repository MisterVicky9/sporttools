/* saveCanvas: Save / Share opens the phone share sheet; everything else is a normal download. */
document.head.insertAdjacentHTML('beforeend','<style>@media (pointer:fine){.shareBtn{display:none !important}}</style>');
function addWatermark(c){
  if(window._noWM) return;
  var x=c.getContext('2d'), t='@MisterVicky9 | mistervicky9.github.io/sporttools', f=Math.max(14,Math.round(c.width*0.016)), m=Math.round(f*1.1);
  x.save(); x.globalAlpha=.4; x.fillStyle='#000'; x.font='600 '+f+'px "Times New Roman",Times,serif'; x.textAlign='right'; x.textBaseline='alphabetic';
  x.fillText(t,c.width-m,c.height-m); var w=x.measureText(t).width, k=f*0.9/24;
  x.translate(c.width-m-w-f*0.5-24*k,c.height-m-f*0.85); x.scale(k,k); x.fill(new Path2D('M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z')); x.restore();
}
function saveCanvas(canvas, name){
  addWatermark(canvas);
  var mode = window._saveMode; window._saveMode = null;
  var plain = function(){ var a=document.createElement('a'); a.download=name; a.href=canvas.toDataURL('image/png'); a.click(); };
  if(mode !== 'share') return plain();
  canvas.toBlob(function(blob){
    var file = new File([blob], name, {type:'image/png'});
    if(navigator.canShare && navigator.canShare({files:[file]})){
      navigator.share({files:[file]}).catch(function(e){
        if(e.name === 'AbortError') return;
        if(e.name !== 'NotAllowedError') return plain();
        var o=document.createElement('div'); o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:9999';
        o.innerHTML='<button style="font-size:18px;padding:14px 24px;border-radius:8px;border:0;background:#4FA82A;color:#fff">Share image</button>';
        o.onclick=function(ev){ if(ev.target===o) o.remove(); };
        o.firstChild.onclick=function(){ navigator.share({files:[file]}).catch(function(){}); o.remove(); };
        document.body.appendChild(o);
      });
    } else plain();
  }, 'image/png');
}
