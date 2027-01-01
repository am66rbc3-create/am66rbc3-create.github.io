(function(){
  var b=document.body; if(!b.classList.contains('v3'))return;
  var reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* --- 8) count-up numbers --- */
  function anim(el){
    var target=parseInt((el.textContent||'').replace(/[^\d]/g,''),10)||0;
    if(!target||reduce){return;}
    var t0=null,dur=1100;
    function step(ts){ if(!t0)t0=ts; var k=Math.min(1,(ts-t0)/dur); var e=1-Math.pow(1-k,3);
      el.textContent=Math.round(target*e).toLocaleString('en-US'); if(k<1)requestAnimationFrame(step); }
    el.textContent='0'; requestAnimationFrame(step);
  }
  var stats=[].slice.call(document.querySelectorAll('.stats b,.v3-num'));
  var vh=window.innerHeight||800, later=[];
  stats.forEach(function(el){
    var r=el.getBoundingClientRect();
    if(r.top<vh*0.92&&r.bottom>0){
      var v=parseInt((el.textContent||'').replace(/[^0-9]/g,''),10);
      if(v)el.textContent=v.toLocaleString('en-US');
    } else later.push(el);
  });
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){anim(en.target);io.unobserve(en.target);}});},{threshold:.5});
    later.forEach(function(el){io.observe(el);});
  }
  /* --- 2) hero 3D on scroll --- */
  var hero=document.querySelector('.hero'), bg=hero&&hero.querySelector('.bg'), inn=hero&&hero.querySelector('.in');
  function onScroll(){
    var y=window.scrollY||0, h=window.innerHeight||800, k=Math.min(1,y/(h*.85));
    if(bg&&!reduce){bg.style.transform='perspective(1400px) rotateX('+(k*7).toFixed(2)+'deg) translateY('+(k*18).toFixed(1)+'px) scale('+(1+k*0.05).toFixed(3)+')';}
    if(inn&&!reduce){inn.style.transform='translateY('+(k*-16).toFixed(1)+'px)';inn.style.opacity=String(1-k*.35);}
    /* --- 1) item page progress --- */
    if(b.classList.contains('v3-item')){
      var dh=document.documentElement.scrollHeight-window.innerHeight;
      var pct=dh>0?Math.min(100,Math.round(y/dh*100)):0;
      var bar=document.querySelector('.v3-prog i'); if(bar)bar.style.width=pct+'%';
      var dp=document.querySelector('.v3-depth b'); if(dp)dp.textContent=String(pct).padStart(2,'0');
    }
  }
  addEventListener('scroll',onScroll,{passive:true}); onScroll();
  /* --- 1) staged reveal on item pages --- */
  if(b.classList.contains('v3-item')&&'IntersectionObserver' in window){
    var io2=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io2.unobserve(en.target);}});},{threshold:.15});
    document.querySelectorAll('.wrap>section,.wrap>div.card').forEach(function(el){io2.observe(el);});
  }
  /* --- 4) similar strip follows vertical scroll --- */
  var sug=document.querySelector('.sug');
  if(sug&&!reduce){
    addEventListener('scroll',function(){
      var r=sug.getBoundingClientRect();
      if(r.top>window.innerHeight||r.bottom<0)return;
      var prog=1-Math.min(1,Math.max(0,(r.top)/(window.innerHeight||800)));
      var max=sug.scrollWidth-sug.clientWidth;
      if(max>0)sug.scrollLeft=max*prog;
    },{passive:true});
  }
  /* --- 6) light 3D objects orbiting the hero globe --- */
  var ORB=["https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/The_Blue_Marble_%285052124705%29.jpg/330px-The_Blue_Marble_%285052124705%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Mars_-_August_30_2021_-_Flickr_-_Kevin_M._Gill.png/330px-Mars_-_August_30_2021_-_Flickr_-_Kevin_M._Gill.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/PIA23791-Venus-RealAndEnhancedContrastViews-20200608_%28cropped%29.jpg/330px-PIA23791-Venus-RealAndEnhancedContrastViews-20200608_%28cropped%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail"];
  if(hero&&!reduce&&innerWidth>820&&b.classList.contains('home')){
    var oc=document.createElement('div');oc.className='orb';
    ORB.forEach(function(u,i){
      var sp=document.createElement('span'),sz=[54,38,30][i]||30;
      sp.style.cssText='width:'+sz+'px;height:'+sz+'px;left:24%;top:40%;margin:'+(-sz/2)+'px 0 0 '+(-sz/2)+'px;--r:'+[150,196,118][i]+'px;--d:'+[28,40,22][i]+'s;animation-delay:'+[-6,-16,-3][i]+'s';
      var im=document.createElement('img');im.src=u;im.alt='';im.loading='lazy';sp.appendChild(im);oc.appendChild(sp);
    });
    hero.appendChild(oc);
  }
  /* --- 3) world page: pinned panel follows the section in view --- */
  var secs=[].slice.call(document.querySelectorAll('.v3-sections .stk'));
  if(secs.length&&b.classList.contains('v3-world')){
    var pnName=document.querySelector('.pn-name'),pnC=document.querySelector('.pn-c'),
        pnBar=document.querySelector('.pn-bar i'),
        dots=[].slice.call(document.querySelectorAll('.pn-dot')),
        rows=[].slice.call(document.querySelectorAll('.pn-list li'));
    function mark(k){
      dots.forEach(function(d){d.classList.toggle('on',+d.dataset.i===k);});
      rows.forEach(function(r){r.classList.toggle('on',+r.dataset.i===k);});
      var s=secs[k];if(!s)return;
      var h=s.querySelector('h2'),c=s.querySelector('.stk-c');
      if(pnName&&h)pnName.textContent=h.textContent;
      if(pnC&&c)pnC.textContent=c.textContent;
    }
    if('IntersectionObserver' in window){
      var io3=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting)mark(+en.target.dataset.i);});},{rootMargin:'-45% 0px -45% 0px',threshold:0});
      secs.forEach(function(s){io3.observe(s);});
    }
    mark(0);
    addEventListener('scroll',function(){
      var box=document.querySelector('.v3-sections');if(!box)return;
      var r=box.getBoundingClientRect(),h=box.offsetHeight-vh*0.5;
      var p=Math.min(1,Math.max(0,(-r.top)/(h||1)));
      if(pnBar)pnBar.style.width=(p*100).toFixed(1)+'%';
      /* --- 9) self-drawing cycle --- */
      var cp=document.querySelector('.cyc-p');
      if(cp){
        var cr=cp.ownerSVGElement.getBoundingClientRect();
        var q=Math.min(1,Math.max(0,(vh-cr.top)/(vh*0.75)));
        cp.style.strokeDashoffset=String(1200*(1-q));
        document.querySelectorAll('.cyc-n').forEach(function(g){g.classList.toggle('on',q>=(+g.dataset.i+1)/5.2);});
      }
    },{passive:true});
  }

  /* --- 5) item builds layer by layer + 10) scroll scrub --- */
  if(b.classList.contains('v3-item')){
    var lays=[].slice.call(document.querySelectorAll('.layer'));
    if(lays.length&&'IntersectionObserver' in window){
      var io5=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting)en.target.classList.add('on');});},{rootMargin:'-25% 0px -25% 0px'});
      lays.forEach(function(l){io5.observe(l);});
    }
    var sc=document.querySelector('.scrub');
    if(sc){
      var fr=[].slice.call(sc.querySelectorAll('.scrub-frame img')),
          cnt=sc.querySelector('.scrub-c'),
          bar=sc.querySelector('.scrub-bar i'),
          ara=['١','٢','٣','٤','٥','٦'];
      addEventListener('scroll',function(){
        var r=sc.getBoundingClientRect(),vh2=window.innerHeight||800;
        var span=r.height-vh2*0.6;
        var p=Math.min(1,Math.max(0,(-r.top+vh2*0.15)/(span||1)));
        var k=Math.min(fr.length-1,Math.floor(p*fr.length));
        fr.forEach(function(im,i){im.classList.toggle('on',i===k);});
        if(cnt)cnt.textContent=(ara[k]||k+1)+' / '+fr.length;
        if(bar)bar.style.width=(p*100).toFixed(1)+'%';
      },{passive:true});
    }
  }

  /* --- drawer: stagger index + swipe to close (mobile) --- */
  var sh=document.querySelector('.nxsheet');
  if(sh){
    var kids=[].slice.call(sh.querySelectorAll('.grid > *'));
    kids.forEach(function(el,i){el.style.setProperty('--i',i);});
    var sX=0,sY=0,dx=0,dragging=false,decided=false,t0=0,active=false;
    function reset(){sh.style.transition='';sh.style.transform='';sh.style.removeProperty('--bka');}
    sh.addEventListener('pointerdown',function(e){
      if(!sh.classList.contains('open')||e.pointerType==='mouse')return;
      if(e.target.closest('.x'))return;
      sX=e.clientX;sY=e.clientY;dx=0;dragging=false;decided=false;active=true;t0=Date.now();
      sh.style.transition='none';
    },{passive:true});
    sh.addEventListener('pointermove',function(e){
      if(!active)return;
      var ax=e.clientX-sX,ay=e.clientY-sY;
      if(!decided){
        if(Math.abs(ax)>9&&Math.abs(ax)>Math.abs(ay)){decided=true;dragging=true;}
        else if(Math.abs(ay)>9){decided=true;dragging=false;active=false;reset();}
      }
      if(!dragging)return;
      dx=Math.max(0,ax);
      sh.style.transform='translateX('+dx+'px)';
      sh.style.setProperty('--bka',(0.35*Math.max(0,1-dx/(sh.offsetWidth||260))).toFixed(3));
    },{passive:true});
    function end(e){
      if(!active)return; active=false;
      var dt=Math.max(1,Date.now()-t0),v=dx/dt, w=sh.offsetWidth||260;
      if(dx>w*0.35||v>0.55){
        sh.style.transition='transform .26s ease-out';
        sh.style.transform='translateX('+(w+20)+'px)';
        setTimeout(function(){sh.classList.remove('open');reset();},270);
      } else { reset(); }
    }
    sh.addEventListener('pointerup',end,{passive:true});
    sh.addEventListener('pointercancel',end,{passive:true});
    addEventListener('keydown',function(e){if(e.key==='Escape'&&sh.classList.contains('open'))sh.classList.remove('open');});
  }

})();
