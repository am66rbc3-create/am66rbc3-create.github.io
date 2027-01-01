(function(){
  if(!document.body.classList.contains('nx'))return;
  var rtl=(document.documentElement.dir||'rtl')==='rtl';
  /* live status pill */
  function clock(){
    var el=document.getElementById('nx-live');if(!el)return;
    var d=new Date();
    var t=d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Africa/Cairo'});
    var day=d.toLocaleDateString('ar-EG',{weekday:'long',timeZone:'Africa/Cairo'});
    el.innerHTML='<span class="dot"></span><span>'+t+'</span><span style="opacity:.5">'+day+'</span>';
  }
  var top=document.querySelector('.top');
  if(top&&!document.getElementById('nx-live')){
    var p=document.createElement('span');p.className='nx-live';p.id='nx-live';
    var sp=top.querySelector('.sp'); if(sp){top.insertBefore(p,sp);} else {top.appendChild(p);}
    clock();setInterval(clock,30000);
  }
  /* wordmark badge */
  var brand=document.querySelector('.brand');
  if(brand&&!brand.querySelector('.nx-badge')){
    var svg='<svg class="nx-badge" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14.5" fill="none" stroke="currentColor" stroke-width="1.2"/><ellipse cx="16" cy="16" rx="6.6" ry="14.5" fill="none" stroke="currentColor" stroke-width="1"/><path d="M1.8 16h28.4M4 9h24M4 23h24" stroke="currentColor" stroke-width=".9" fill="none"/></svg>';
    brand.insertAdjacentHTML('afterbegin',svg);
  }
  /* marquee of world names — robust: DOM first, then data/worlds.json, retry once */
  function buildMarq(){
    if(document.querySelector('.nx-marq'))return true;
    var hero=document.querySelector('.hero'); if(!hero)return false;
    var names=[];
    document.querySelectorAll('.wcard .cap').forEach(function(c){
      var t=(c.textContent||'').trim().replace(/\s+/g,' ');
      if(!t)return;
      var m=t.match(/^(.+?)([0-9][0-9,]*)\s*(?:عنصر)?\s*$/);
      var nm=m?m[1].trim():t, num=m?m[2]:'';
      var key=nm+'|'+num;
      if(names.indexOf(key)<0)names.push(key);
    });
    if(names.length<4)return false;
    var one=names.map(function(k){var p=k.split('|');return '<span class="it">'+p[0]+'<i>'+(p[1]||'WORLD')+'</i></span><span class="dot" aria-hidden="true">·</span>';}).join('');
    var m=document.createElement('div'); m.className='nx-marq'; m.setAttribute('aria-hidden','true');
    m.innerHTML='<div class="tr">'+one+one+'</div>';
    hero.parentNode.insertBefore(m,hero);
    return true;
  }
  if(!buildMarq()){
    setTimeout(buildMarq,700);
    setTimeout(function(){
      if(buildMarq())return;
      fetch('/data/worlds.json').then(function(r){return r.json();}).then(function(w){
        if(document.querySelector('.nx-marq'))return;
        var live=(w||[]).filter(function(x){return x.status!=='planned'&&x.count>0;}).slice(0,26);
        if(live.length<4)return;
        var one=live.map(function(x){return '<span class="it">'+x.ar+'<i>'+(x.count||0)+'</i></span><span class="dot" aria-hidden="true">·</span>';}).join('');
        var m=document.createElement('div'); m.className='nx-marq'; m.setAttribute('aria-hidden','true');
        m.innerHTML='<div class="tr">'+one+one+'</div>';
        var h=document.querySelector('.hero'); if(h&&h.parentNode)h.parentNode.insertBefore(m,h);
      }).catch(function(){});
    },1600);
  }
  /* line-art backdrop + wave */
  if(hero&&!hero.querySelector('.nx-lines')){
    var lines='<svg class="nx-lines" viewBox="0 0 1200 520" preserveAspectRatio="none" aria-hidden="true">'+
      '<path d="M-40 360C140 220 300 220 470 330s300 120 470 10 300-140 400-40"/>'+
      '<path d="M-40 300C160 170 320 200 500 300s280 90 460-20 280-110 380-30"/>'+
      '<path d="M-40 420C180 300 340 280 520 380s300 90 480-30 260-90 360-20"/></svg>';
    hero.insertAdjacentHTML('afterbegin',lines);
  }
  /* depth counter (scroll progress as a number) */
  var dp=document.getElementById('nx-depth');
  if(!dp){dp=document.createElement('div');dp.className='nx-depth';dp.id='nx-depth';dp.innerHTML='<b>0</b> <span>%</span>';document.body.appendChild(dp);}
  function depth(){
    var h=document.documentElement.scrollHeight-window.innerHeight;
    var pct=h>0?Math.min(100,Math.round(window.scrollY/h*100)):0;
    dp.querySelector('b').textContent=String(pct).padStart(2,'0');
  }
  addEventListener('scroll',depth,{passive:true});depth();
  /* card tilt */
  document.querySelectorAll('.wcard').forEach(function(c){
    c.addEventListener('pointermove',function(e){
      var r=c.getBoundingClientRect();
      var x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      c.style.transform='perspective(700px) rotateY('+(x*5).toFixed(2)+'deg) rotateX('+(-y*5).toFixed(2)+'deg) translateY(-2px)';
    });
    c.addEventListener('pointerleave',function(){c.style.transform='';});
  });
})();
