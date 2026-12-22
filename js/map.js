/* map.js — cartography: explored tiles as dots, sites, current position. */
'use strict';
var MapView = (function(){

  var cv,ctx;
  function init(canvas){cv=canvas;ctx=cv.getContext('2d');}
  function size(){var r=cv.getBoundingClientRect();var d=Math.min(1,400/r.width);cv.width=r.width*d*2;cv.height=r.height*d*2;ctx.scale(2,2);}

  /* draw world map for region map */
  function drawWorld(G){
    if(!ctx||!cv)return;
    var w=cv.width/2,h=cv.height/2; // css pixels
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle='#0d0e13';ctx.fillRect(0,0,w,h);
    var m=DB.map(G.curMap);
    if(!m||m.wild!==false){ // wilderness map
      var grid=m.grid,s=grid[0].length;
      var cell=Math.min(w/s,h/grid.length);
      var ox=(w-s*cell)/2,oy=(h-grid.length*cell)/2;
      var seen=G.seen[m.id]||new Uint8Array(s*grid.length);
      var ever=G.seenEver[m.id]||seen;
      for(var y=0;y<grid.length;y++)for(var x=0;x<s;x++){
        var idx=y*s+x;
        var px=ox+x*cell,py=oy+y*cell;
        if(ever[idx]){ctx.fillStyle=seen[idx]?'#4a6a3a':'#2a3428';ctx.fillRect(px,py,cell+0.5,cell+0.5);}
      }
      // sites
      for(var k in m.sites){var st=m.sites[k];
        if(!st.x)continue;
        var sx=ox+st.x*cell+cell/2,sy=oy+st.y*cell+cell/2;
        var vis=seen[st.y*s+st.x]||G.flags['site:'+m.id+':'+st.ch];
        if(vis){ctx.fillStyle='#e3b54a';ctx.beginPath();ctx.arc(sx,sy,2.5,0,Math.PI*2);ctx.fill();
          ctx.fillStyle='#c8bfa8';ctx.font='8px Georgia';ctx.textAlign='center';ctx.fillText(st.name.slice(0,8),sx,sy-4);}
      }
      // party position
      var px=ox+G.x*cell+cell/2,py=oy+G.y*cell+cell/2;
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(px,py,3,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#e3b54a';ctx.stroke();
      ctx.fillStyle='#9a917c';ctx.font='9px Georgia';ctx.textAlign='left';
      ctx.fillText(m.n,8,h-6);
    } else {
      // local map: draw tiles
      var grid=m.grid,s=grid[0].length;
      var cell=Math.min(w/s,h/grid.length);
      var ox=(w-s*cell)/2,oy=(h-grid.length*cell)/2;
      for(var y=0;y<grid.length;y++)for(var x=0;x<s;x++){
        var ch=grid[y][x];var px=ox+x*cell,py=oy+y*cell;
        var col=ch==='.'?'#3a3f4d':ch==='D'?'#8a6a3a':ch==='S'?'#6a5a3a':ch==='>'?'#6a5a3a':ch==='^'?'#8a8a92':ch==='G'?'#8a8a92':'#2a2f3a';
        if(ch>='A'&&ch<='Z')col='#8a6a3a';
        ctx.fillStyle=col;ctx.fillRect(px,py,cell+0.3,cell+0.3);
      }
      // party pos
      ctx.fillStyle='#e3b54a';ctx.beginPath();ctx.arc(ox+G.x*cell+cell/2,oy+G.y*cell+cell/2,3,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#9a917c';ctx.font='9px Georgia';ctx.textAlign='left';ctx.fillText(m.n,8,h-6);
    }
  }

  /* draw dungeon floor map (local grid, explored) */
  function drawLocal(G){
    var m=DB.map(G.curMap);if(!m)return drawWorld(G);
    var grid=m.grid,s=grid[0].length;
    var w=cv.width/2,h=cv.height/2;
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#0d0e13';ctx.fillRect(0,0,w,h);
    var cell=Math.min(w/s,h/grid.length);
    var ox=(w-s*cell)/2,oy=(h-grid.length*cell)/2;
    // explored set: G.seen[mapId] = Uint8Array (1 = currently visible)
    var seenArr=G.seen&&G.seen[m.id];
    var everArr=G.seenEver&&G.seenEver[m.id];
    for(var y=0;y<grid.length;y++)for(var x=0;x<s;x++){
      var ch=grid[y][x];var px=ox+x*cell,py=oy+y*cell;
      var idx=y*s+x;
      var seen=!seenArr||!everArr||everArr[idx]||seenArr[idx];
      if(!seen)continue;
      var col='.'; // wall/floor base
      if(ch==='#')col='#3a3f4d';
      else if(ch==='.')col='#2a2f3a';
      else if(ch==='D')col='#8a6a3a';
      else if(ch==='L')col='#6a5a4a';
      else if(ch==='S')col='#6a5a3a';
      else if(ch==='>')col='#6a5a3a';
      else if(ch==='^')col='#8a8a92';
      else if(ch==='G')col='#8a8a92';
      else if(ch>='A'&&ch<='Z')col='#7a5a3a';
      else if(ch>='a'&&ch<='z')col='#3d5a2e';
      else if(ch==='*')col='#3a3f4d';
      else if(ch==='B')col='#4a4a50';
      else if(ch==='T')col='#2c4a24';
      else col='#2a2f3a';
      ctx.fillStyle=col;ctx.fillRect(px,py,cell+0.3,cell+0.3);
      if(ch==='*'){ctx.fillStyle='#c8bfa8';ctx.font='7px Georgia';ctx.textAlign='center';ctx.fillText('?',px+cell/2,py+cell/2+3);}
    }
    // party
    ctx.fillStyle='#e3b54a';ctx.beginPath();ctx.arc(ox+G.x*cell+cell/2,oy+G.y*cell+cell/2,3,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#9a917c';ctx.font='9px Georgia';ctx.textAlign='left';ctx.fillText(m.n+' ('+m.kind+')',8,h-6);
  }

  return{init:init,drawWorld:drawWorld,drawLocal:drawLocal};
})();
