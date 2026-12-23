/* EL6 — original procedural club crests + kit patterns.
   Nothing here copies a real club badge: every crest is geometry generated
   from the club's own id and colours. */
(function(){
  var SHAPES=3, CHARGES=4;
  function hx(c){
    c=String(c||'#888').replace('#','');
    if(c.length===3)c=c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
    var n=parseInt(c,16);
    return [(n>>16)&255,(n>>8)&255,n&255];
  }
  function lum(c){var r=hx(c);return (r[0]*.299+r[1]*.587+r[2]*.114)/255}
  function mix(a,b,t){var A=hx(a),B=hx(b);return '#'+[0,1,2].map(function(i){
    return ('0'+Math.round(A[i]+(B[i]-A[i])*t).toString(16)).slice(-2)}).join('')}
  function secondary(kit){
    var L=lum(kit);
    if(L>0.62)return mix(kit,'#0d1424',0.72);
    if(L<0.16)return '#f2f4f8';
    return mix(kit,'#ffffff',0.78);
  }
  function clubOf(kit){
    try{
      var S=window.S;if(!S||!S.clubs)return null;
      var t=String(kit||'').toLowerCase();
      for(var i=0;i<S.clubs.length;i++){if(String(S.clubs[i].kit||'').toLowerCase()===t)return S.clubs[i]}
    }catch(e){}
    return null;
  }
  /* v15: pattern/secondary come from the club's identity (match-core),
     not guessed from the shirt colour — colour alone cannot tell a white
     Zamalek shirt (two red chest stripes) from a white Real shirt. */
  window.kitPatternFor=function(kit,name){
    if(window.MatchCore&&name)return MatchCore.kitInfoFor(name,kit).pat;
    var c=clubOf(kit);
    if(window.MatchCore&&c)return MatchCore.kitInfoFor(c.name,kit).pat;
    var id=c?c.id:(hx(kit)[0]%24);
    return [0,1,2,3,1,4,2,0][id%8];
  };
  window.kitSecondaryFor=function(kit,name){
    if(window.MatchCore&&(name||clubOf(kit)))return MatchCore.kitInfoFor(name||clubOf(kit).name,kit).sec;
    return secondary(kit)};

  function chargeSVG(kind,sec,size){
    // kind 0..3 -> chevron, three bars, star, diagonal sash
    if(kind===0)return '<path d="M8 24 L20 15 L32 24 L32 29 L20 20 L8 29 Z" fill="'+sec+'"/>';
    if(kind===1)return '<rect x="11" y="12" width="4" height="18" rx="1.5" fill="'+sec+'"/><rect x="18" y="12" width="4" height="18" rx="1.5" fill="'+sec+'"/><rect x="25" y="12" width="4" height="18" rx="1.5" fill="'+sec+'"/>';
    if(kind===2)return '<path d="M20 11 L22.4 17.6 L29.4 17.9 L23.9 22.1 L25.9 28.9 L20 24.9 L14.1 28.9 L16.1 22.1 L10.6 17.9 L17.6 17.6 Z" fill="'+sec+'"/>';
    return '<path d="M6 30 L26 8 L33 8 L13 30 Z" fill="'+sec+'"/>';
  }
  function shapeSVG(shape,pri,sec){
    if(shape===0)return '<path d="M20 3 L35 8 V20 C35 29 28 35 20 39 C12 35 5 29 5 20 V8 Z" fill="'+pri+'" stroke="'+sec+'" stroke-width="2.2"/>';
    if(shape===1)return '<circle cx="20" cy="21" r="16" fill="'+pri+'" stroke="'+sec+'" stroke-width="2.4"/>';
    return '<path d="M20 4 L34.5 12 V30 L20 38 L5.5 30 V12 Z" fill="'+pri+'" stroke="'+sec+'" stroke-width="2.2"/>';
  }
  function initial(name){
    var s=String(name||'').replace(/^(ال|نادى|نادي)\s*/,'').trim();
    return s?s.charAt(0):'?';
  }
  window.crestSVG=function(id,kit,size,opts){
    opts=opts||{};
    var n=Math.abs(parseInt(id,10)||0);
    if(!n&&opts.name){var h=7;for(var i=0;i<opts.name.length;i++)h=(h*31+opts.name.charCodeAt(i))%9973;n=h}
    var pri=kit||'#8899aa';
    var sec=window.kitSecondaryFor?kitSecondaryFor(pri,opts.name):secondary(pri);
    var shape=n%SHAPES, charge=(n>>2)%CHARGES;
    var c=clubOf(pri);
    var name=opts.name!==undefined?opts.name:(c?c.name:(window.CLUBNAMES?CLUBNAMES[n]:''));
    var s=size||18;
    var showInit=opts.init!==false;
    return '<svg class="crst" width="'+s+'" height="'+(s*1.1)+'" viewBox="0 0 40 44" xmlns="http://www.w3.org/2000/svg" style="vertical-align:-2px;flex:none">'
      +shapeSVG(shape,pri,sec)
      +chargeSVG(charge,sec)
      +(showInit?'<text x="20" y="'+(shape===1?26:26)+'" text-anchor="middle" font-size="13" font-weight="800" fill="'+sec+'" font-family="system-ui,sans-serif" style="paint-order:stroke" stroke="'+pri+'" stroke-width="2.6" stroke-linejoin="round">'+initial(name)+'</text>':'')
      +'</svg>';
  };
  window.crestHTML=function(id,kit,size,name){
    return '<span style="display:inline-flex;align-items:center;gap:6px">'+crestSVG(id,kit,size||18,{name:name})+'<span>'+(name!==undefined?name:(clubOf(kit)?clubOf(kit).name:''))+'</span></span>';
  };
})();
