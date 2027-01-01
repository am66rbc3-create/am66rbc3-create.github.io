(function(){
  var ITEMS=[
    ['/', 'الرئيسية','home',0],
    ['/tree/','الشجرة','tree',0],
    ['/search/instant.html','البحث','search',0],
    ['#surprise','فاجئني','dice',0],
    ['#today','عنصر اليوم','star',0],
    ['#fav','المحفوظات','heart',0],
    ['#stats','الإحصاءات','chart',1],
    ['#map','الخريطة','map',1],
    ['#timeline','الخط الزمني','clock',1],
    ['#night','الوضع الليلي','moon',0],
    ['#about','عن الموسوعة','info',0,1]
  ];
  var IC={
    home:'<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/>',
    tree:'<path d="M4 6h6M4 12h10M4 18h6"/><circle cx="18" cy="6" r="2"/><circle cx="18" cy="18" r="2"/>',
    search:'<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
    dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="9" cy="15" r="1.2"/>',
    star:'<path d="M12 3l2.6 5.7 6.4.7-4.7 4.3 1.3 6.3L12 16.8 6.4 20l1.3-6.3L3 9.4l6.4-.7z"/>',
    heart:'<path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9z"/>',
    chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    map:'<path d="M9 3l6 3 6-3v15l-6 3-6-3-6 3V6z"/><path d="M9 3v15M15 6v15"/>',
    clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v5l3 2"/>',
    moon:'<path d="M20 14a8 8 0 1 1-9-11 6.5 6.5 0 0 0 9 11z"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'
  };
  function svg(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(IC[k]||'')+'</svg>';}
  function isOn(href){var p=location.pathname;return href!=='/'&&href.charAt(0)==='/'&&p.indexOf(href.replace(/index\.html$/,''))===0;}
  function build(){
    var bar=document.createElement('div');bar.className='nxbar';
    var inn=document.createElement('div');inn.className='in';
    ITEMS.forEach(function(it){
      var a;
      if(it[2]==='night'){a=document.createElement('button');a.innerHTML=svg('moon')+'<span>الوضع الليلي</span>';
        a.onclick=function(){var on=document.body.classList.toggle('night');try{localStorage.setItem('atlas-night',on?'1':'0');}catch(e){} a.classList.toggle('on',on);};}
      else if(it[3]){a=document.createElement('span');a.className='dis';a.innerHTML=svg(it[2])+'<span>'+it[1]+'</span><span class="soon">قريبًا</span>';}
      else {a=document.createElement('a');a.href=it[0];a.innerHTML=svg(it[2])+'<span>'+it[1]+'</span>';
        if(it[0]==='#surprise'){a.onclick=function(e){e.preventDefault();surprise();};}
        else if(it[0]==='#today'){a.onclick=function(e){e.preventDefault();var d=document.getElementById('nx-today');if(d)d.scrollIntoView({behavior:'smooth'});};}
        else if(it[0]==='#fav'){a.onclick=function(e){e.preventDefault();location.href='/search/instant.html?fav=1';};}
        else if(it[0]==='#about'){a.onclick=function(e){e.preventDefault();var b=document.querySelector('.foot');if(b)b.scrollIntoView({behavior:'smooth'});};}
        if(isOn(it[0]))a.className='on';
      }
      inn.appendChild(a);
    });
    bar.appendChild(inn);
    var hd=document.querySelector('header.top,.top');
    if(hd&&hd.parentNode===document.body){hd.insertAdjacentElement('afterend',bar);}else{document.body.insertBefore(bar,document.body.firstChild);}
    try{var hh=hd?hd.getBoundingClientRect().height:0;bar.style.setProperty('--barTop',hh+'px');addEventListener('resize',function(){bar.style.setProperty('--barTop',(hd?hd.getBoundingClientRect().height:0)+'px');});}catch(e){}
    // burger
    var b=document.createElement('button');b.className='nxburger';b.setAttribute('aria-label','القائمة');b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    var sheet=document.createElement('div');sheet.className='nxsheet';
    var grid='';ITEMS.forEach(function(it){
      if(it[4])grid+='<div class="sep"></div>';
      var dis=it[3]?' dis':'';
      grid+='<a class="'+dis+'" href="'+it[0]+'" data-k="'+it[2]+'"><span class="ic">'+svg(it[2])+'</span><span>'+it[1]+(it[3]?' <span class="soon">قريبًا</span>':'')+'</span></a>';
    });
    sheet.innerHTML='<div class="hd"><b>موسوعة العوالم</b><button class="x" aria-label="إغلاق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="grid">'+grid+'</div>';
    b.onclick=function(){sheet.classList.add('open');};
    sheet.querySelector('.x').onclick=function(){sheet.classList.remove('open');};
    sheet.querySelectorAll('a').forEach(function(a){
      if(a.classList.contains('dis')){a.onclick=function(e){e.preventDefault();};return;}
      var k=a.getAttribute('data-k');
      if(k==='night'){a.onclick=function(e){e.preventDefault();var on=document.body.classList.toggle('night');try{localStorage.setItem('atlas-night',on?'1':'0');}catch(err){}};}
      else if(k==='dice'){a.onclick=function(e){e.preventDefault();sheet.classList.remove('open');surprise();};}
      else if(k==='heart'){a.href='/search/instant.html?fav=1';}
      else if(k==='star'){a.onclick=function(e){e.preventDefault();sheet.classList.remove('open');var d=document.getElementById('nx-today');if(d)d.scrollIntoView({behavior:'smooth'});};}
      else if(k==='info'){a.onclick=function(e){e.preventDefault();sheet.classList.remove('open');var f=document.querySelector('.foot');if(f)f.scrollIntoView({behavior:'smooth'});};}
    });
    document.body.appendChild(b);document.body.appendChild(sheet);
    try{if(localStorage.getItem('atlas-night')==='1')document.body.classList.add('night');}catch(e){}
  }
  var POOL=null;
  function surprise(){
    function go(list){
      if(!list||!list.length)return;
      var last=0;try{last=+localStorage.getItem('atlas-last')||0;}catch(e){}
      var i=Math.floor(Math.random()*list.length);if(list.length>1&&i===last)i=(i+1)%list.length;
      try{localStorage.setItem('atlas-last',i);}catch(e){}
      var x=list[i];location.href='/i/'+x[1]+'/'+x[2]+'.html';
    }
    if(POOL){go(POOL);return;}
    fetch('/data/ix/core.json').then(function(r){return r.json();}).then(function(c){POOL=c;go(POOL);}).catch(function(){location.href='/';});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
  document.addEventListener('DOMContentLoaded',function(){if(location.hash==='#menu'){var sh=document.querySelector('.nxsheet');if(sh)sh.classList.add('open');}});
  window.AtlasNav={surprise:surprise};
})();
