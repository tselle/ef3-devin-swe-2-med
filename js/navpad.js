/* navpad.js — world map panning and zoom. Namespace: NavPad. */
'use strict';
var NavPad = (function(){

  var cv,ctx,cam={x:0,y:0,zoom:1},map=null,G=null;
  function init(el){
    if(el&&el.getContext){cv=el;}
    else{cv=document.createElement('canvas');cv.width=300;cv.height=200;if(el)el.appendChild(cv);}
    ctx=cv.getContext('2d');
  }
  function setMap(m){map=m;}
  function setState(g){G=g;}
  function center(x,y){cam.x=x;cam.y=y;}
  function zoom(z){cam.zoom=Math.max(0.5,Math.min(4,cam.zoom*z));}
  function pan(dx,dy){cam.x-=dx/cam.zoom;cam.y-=dy/cam.zoom;}

  function draw(){
    if(!ctx||!map)return;
    var w=cv.width,h=cv.height;
    ctx.fillStyle='#0d0e13';ctx.fillRect(0,0,w,h);
    var s=map.grid[0].length;
    var cell=20*cam.zoom;
    var ox=w/2-cam.x*cell,oy=h/2-cam.y*cell;
    // terrain base
    var cols=map.colors||{};
    ctx.fillStyle=cols.grass||'#3d5a2e';ctx.fillRect(0,0,w,h);
    for(var y=0;y<map.grid.length;y++)for(var x=0;x<s;x++){
      var ch=map.grid[y][x];
      var px=ox+x*cell,py=oy+y*cell;
      if(px<-cell||px>w||py<-cell||py>h)continue;
      var c=null;
      if(ch==='T')c=cols.forest||'#2c4a24';
      else if(ch==='n')c=cols.hill||'#5a5236';
      else if(ch==='%')c=cols.fen||'#4a5a44';
      else if(ch==='~')c=cols.river||'#2a4a6a';
      else if(ch==='=')c=cols.road||'#8a7a55';
      else if(ch==='^')c=cols.mountain||'#6a6a72';
      if(c){ctx.fillStyle=c;ctx.fillRect(px,py,cell+1,cell+1);}
      else{ctx.fillStyle=cols.grass||'#3d5a2e';ctx.fillRect(px,py,cell+1,cell+1);}
    }
    // sites
    if(map.sites)for(var k in map.sites){var st=map.sites[k];
      if(!st.x)continue;
      var sx=ox+st.x*cell+cell/2,sy=oy+st.y*cell+cell/2;
      if(sx<-20||sx>w+20||sy<-20||sy>h+20)continue;
      ctx.fillStyle='#e3b54a';ctx.beginPath();ctx.arc(sx,sy,3,0,Math.PI*2);ctx.fill();
      if(cam.zoom>1){ctx.fillStyle='#c8bfa8';ctx.font='9px Georgia';ctx.textAlign='center';ctx.fillText(st.name.slice(0,10),sx,sy-6);}
    }
    // party
    if(G){var px=ox+G.x*cell+cell/2,py=oy+G.y*cell+cell/2;
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(px,py,3,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e3b54a';ctx.stroke();}
    // compass
    ctx.fillStyle='#9a917c';ctx.font='10px Georgia';ctx.textAlign='left';ctx.fillText('N ↑ · zoom '+cam.zoom.toFixed(1)+'x',8,h-6);
  }
  return{init:init,setMap:setMap,setState:setState,center:center,zoom:zoom,pan:pan,draw:draw};
})();
