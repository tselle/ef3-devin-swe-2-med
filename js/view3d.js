/* view3d.js — software raycaster on Canvas 2D.
   Textured walls via DDA, perspective floor/ceiling, sky/facades, billboard
   sprites, fog. No game-rule side effects. Namespace: V3. */
'use strict';
var V3 = (function(){

  var TEX_SIZE=256, MIPS=4;
  var texCache={};

  /* ---------- texture generation ---------- */
  function noise(rng){return rng();}
  function makeTex(kind){
    if(texCache[kind])return texCache[kind];
    var cv=document.createElement('canvas');cv.width=TEX_SIZE;cv.height=TEX_SIZE;
    var c=cv.getContext('2d');
    var rng=mulberry( hashStr(kind) );
    paintTex(c,kind,rng);
    // mip chain
    var mips=[cv];
    for(var m=1;m<MIPS;m++){
      var s=TEX_SIZE>>m; var mc=document.createElement('canvas');mc.width=s;mc.height=s;
      var mx=mc.getContext('2d');mx.imageSmoothingEnabled=true;
      mx.drawImage(mips[m-1],0,0,s,s);mips.push(mc);
    }
    texCache[kind]={mips:mips};
    return texCache[kind];
  }
  function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  function hashStr(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h;}

  function grain(c,rng,base,vary){
    c.fillStyle=base;c.fillRect(0,0,TEX_SIZE,TEX_SIZE);
    for(var i=0;i<2600;i++){
      var v=rng();
      c.fillStyle=v<0.5?'rgba(0,0,0,'+(0.04+rng()*0.10)+')':'rgba(255,255,255,'+(0.02+rng()*0.07)+')';
      c.fillRect(Math.floor(rng()*TEX_SIZE),Math.floor(rng()*TEX_SIZE),1+Math.floor(rng()*2),1+Math.floor(rng()*2));
    }
    // large blotches
    for(var j=0;j<14;j++){
      c.fillStyle=vary[rng()<0.5?0:1];c.globalAlpha=0.05+rng()*0.08;
      c.beginPath();c.arc(rng()*TEX_SIZE,rng()*TEX_SIZE,10+rng()*40,0,Math.PI*2);c.fill();
    }
    c.globalAlpha=1;
  }

  function paintTex(c,kind,rng){
    switch(kind){
      case 'stone': case 'dungeon': case 'cellar': case 'crypt':
        grain(c,rng,'#4a4a52',['#3a3a44','#5a5a64']);
        c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=2;
        for(var y=0;y<4;y++){c.beginPath();c.moveTo(0,y*64+32);c.lineTo(256,y*64+32);c.stroke();
          for(var x=(y%2)*32;x<256;x+=64){c.beginPath();c.moveTo(x,y*64);c.lineTo(x,y*64+32);c.stroke();c.beginPath();c.moveTo(x+32,y*64+32);c.lineTo(x+32,y*64+64);c.stroke();}}
        break;
      case 'brick': case 'H':
        grain(c,rng,'#6a4a3a',['#5a3a2e','#7a5a48']);
        c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=2;
        for(var y2=0;y2<8;y2++){c.beginPath();c.moveTo(0,y2*32);c.lineTo(256,y2*32);c.stroke();
          for(var x2=(y2%2)*32;x2<256;x2+=64){c.beginPath();c.moveTo(x2,y2*32);c.lineTo(x2,y2*32+32);c.stroke();}}
        break;
      case 'timber': case 'B':
        grain(c,rng,'#5a4632',['#4a3826','#6a563e']);
        for(var p=0;p<6;p++){c.fillStyle='rgba(0,0,0,.25)';c.fillRect(p*43,0,3,256);c.fillStyle='rgba(255,255,255,.06)';c.fillRect(p*43+3,0,2,256);}
        break;
      case 'dirt': case ',':
        grain(c,rng,'#4a3a2a',['#3a2e22','#5a4a36']);
        for(var i=0;i<40;i++){c.strokeStyle='rgba(0,0,0,.15)';c.beginPath();var x=rng()*256,y=rng()*256;c.moveTo(x,y);c.lineTo(x+rng()*20-10,y+rng()*20-10);c.stroke();}
        break;
      case 'floor': case '.':
        grain(c,rng,'#5a5a60',['#4a4a50','#6a6a70']);
        c.strokeStyle='rgba(0,0,0,.2)';c.lineWidth=1;
        for(var tx=0;tx<=256;tx+=64){c.beginPath();c.moveTo(tx,0);c.lineTo(tx,256);c.stroke();c.beginPath();c.moveTo(0,tx);c.lineTo(256,tx);c.stroke();}
        break;
      case 'grass':
        grain(c,rng,'#3d5a2e',['#2c4a24','#4a6a3a']);
        for(var g=0;g<300;g++){c.strokeStyle='rgba(0,0,0,.15)';var gx=rng()*256,gy=rng()*256;c.beginPath();c.moveTo(gx,gy);c.lineTo(gx+rng()*4-2,gy-4-rng()*4);c.stroke();}
        break;
      case 'street':
        grain(c,rng,'#6a6258',['#5a544a','#7a7268']);
        c.fillStyle='rgba(0,0,0,.12)';for(var s2=0;s2<200;s2++)c.fillRect(rng()*256,rng()*256,2,2);
        break;
      case 'wood':
        grain(c,rng,'#6a5238',['#5a4230','#7a6248']);
        for(var p2=0;p2<8;p2++){c.fillStyle='rgba(0,0,0,.2)';c.fillRect(0,p2*32+30,256,2);}
        break;
      case 'door': case 'D':
        grain(c,rng,'#5a4230',['#4a3524','#6a5038']);
        c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=3;
        c.strokeRect(8,8,240,240);
        c.beginPath();c.moveTo(128,8);c.lineTo(128,248);c.stroke();
        c.fillStyle='#e3b54a';c.beginPath();c.arc(108,128,6,0,Math.PI*2);c.fill();
        break;
      case 'locked': case 'L':
        grain(c,rng,'#4a3828',['#3a2c20','#5a4632']);
        c.strokeStyle='#6a5a48';c.lineWidth=6;c.strokeRect(20,20,216,216);
        c.fillStyle='#8a7a68';c.fillRect(108,20,40,216);
        c.fillStyle='#e3b54a';c.beginPath();c.arc(128,128,10,0,Math.PI*2);c.fill();
        c.fillStyle='#4a3828';c.beginPath();c.arc(128,128,4,0,Math.PI*2);c.fill();
        break;
      case 'secret':
        makeTex('stone').mips[0].getContext('2d'); // fallthrough visual = wall
        grain(c,rng,'#4a4a52',['#3a3a44','#5a5a64']);
        break;
      case 'stairs':
        grain(c,rng,'#5a5a60',['#4a4a50','#6a6a70']);
        c.fillStyle='rgba(0,0,0,.3)';
        for(var s3=0;s3<8;s3++)c.fillRect(0,s3*32+16,256,4);
        break;
      case 'gate': case 'G':
        grain(c,rng,'#6a5238',['#5a4230','#7a6248']);
        c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=4;
        for(var gx=0;gx<256;gx+=32){c.beginPath();c.moveTo(gx,0);c.lineTo(gx,256);c.stroke();}
        break;
      case 'mine':
        grain(c,rng,'#3a3630',['#2e2a24','#4a443c']);
        c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=3;
        for(var v=0;v<10;v++){var vx=rng()*256,vy=rng()*256;c.beginPath();c.moveTo(vx,vy);c.lineTo(vx+rng()*60-30,vy+rng()*60-30);c.stroke();}
        break;
      case 'barrow':
        grain(c,rng,'#4a4438',['#3a342a','#5a5244']);
        c.fillStyle='rgba(200,180,120,.08)';for(var r=0;r<20;r++){c.beginPath();c.arc(rng()*256,rng()*256,3+rng()*8,0,Math.PI*2);c.fill();}
        break;
      case 'keep':
        grain(c,rng,'#5a5248',['#4a443c','#6a6258']);
        c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=2;
        for(var kx=0;kx<256;kx+=64){c.beginPath();c.moveTo(kx,0);c.lineTo(kx,256);c.stroke();}
        for(var ky=0;ky<256;ky+=64){c.beginPath();c.moveTo(0,ky);c.lineTo(256,ky);c.stroke();}
        break;
      case 'water':
        grain(c,rng,'#2a4a6a',['#1e3a56','#3a5a7a']);
        c.strokeStyle='rgba(255,255,255,.08)';
        for(var wv=0;wv<12;wv++){c.beginPath();var wy=rng()*256;c.moveTo(0,wy);for(var wx=0;wx<=256;wx+=32)c.lineTo(wx,wy+Math.sin(wx*0.05+wv)*4);c.stroke();}
        break;
      default:
        grain(c,rng,'#4a4a52',['#3a3a44','#5a5a64']);
    }
    // vignette
    var vg=c.createRadialGradient(128,128,80,128,128,180);
    vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.25)');
    c.fillStyle=vg;c.fillRect(0,0,256,256);
  }

  function hashStr(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h>>>0;}

  /* ---------- map material inference ---------- */
  function matForMap(map){
    var id=(map.id||'')+' '+(map.name||'');
    if(/crypt|abbey|vault|barrow|tomb|sepulcher|crypt/.test(id))return 'crypt';
    if(/mine/.test(id))return 'mine';
    if(/barrow/.test(id))return 'barrow';
    if(/pit|keep|moors|rav_/.test(id))return 'keep';
    if(/cellar|brewery/.test(id))return 'cellar';
    if(/tower/.test(id))return 'keep';
    if(map.outdoor)return 'street';
    return 'dungeon';
  }
  function cellKind(map,ch,discovered){
    // returns {solid:bool, tex:string, floor:string, ceil:string|null}
    var outdoor=!!map.outdoor;
    if(ch==='#')return{solid:true,tex:matForMap(map)};
    if(ch==='H')return{solid:true,tex:'brick'};
    if(ch==='B')return{solid:true,tex:'timber'};
    if(ch==='T')return{solid:true,tex:'tree'};
    if(ch==='F')return{solid:true,tex:'fountain'};
    if(ch==='D'){ if(discovered&&discovered.door) return{solid:false,tex:'doorOpen',floor:'floor'}; return{solid:true,tex:'door'};}
    if(ch==='L')return{solid:true,tex:'locked'};
    if(ch==='S'){ if(discovered&&discovered.secret) return{solid:false,tex:'doorOpen',floor:'floor'}; return{solid:true,tex:'secret'};}
    if(ch==='G')return{solid:false,tex:'gate',floor:outdoor?'street':'floor'};
    if(ch==='<')return{solid:false,tex:'stairs',floor:'floor'};
    if(ch==='>')return{solid:false,tex:'stairs',floor:'floor'};
    if(/[a-z]/.test(ch))return{solid:false,tex:null,floor:outdoor?'grass':'floor'};
    if(ch===',')return{solid:false,tex:null,floor:outdoor?'grass':'dirt'};
    if(ch==='.')return{solid:false,tex:null,floor:outdoor?'street':'floor'};
    return{solid:true,tex:matForMap(map)};
  }

  /* tree & fountain textures */
  function extraTex(){
    if(!texCache.tree){
      var cv=document.createElement('canvas');cv.width=256;cv.height=256;var c=cv.getContext('2d');
      var rng=mulberry(991);grain(c,rng,'#2c4a24',['#1e3a1a','#3a5a30']);
      c.fillStyle='rgba(0,0,0,.3)';c.fillRect(60,200,30,56);
      for(var i=0;i<8;i++){c.fillStyle='rgba(0,0,0,'+(0.1+rng()*0.15)+')';c.beginPath();c.arc(40+rng()*180,30+rng()*120,20+rng()*40,0,Math.PI*2);c.fill();}
      texCache.tree={mips:[cv]};
    }
    if(!texCache.fountain){
      var cv2=document.createElement('canvas');cv2.width=256;cv2.height=256;var c2=cv2.getContext('2d');
      var rng2=mulberry(557);grain(c2,rng2,'#6a6a72',['#5a5a62','#7a7a82']);
      c2.fillStyle='#2a4a6a';c2.beginPath();c2.arc(128,140,80,0,Math.PI*2);c2.fill();
      c2.fillStyle='rgba(255,255,255,.15)';c2.beginPath();c2.arc(110,120,30,0,Math.PI*2);c2.fill();
      texCache.fountain={mips:[cv2]};
    }
    if(!texCache.doorOpen){texCache.doorOpen=texCache.wood||makeTex('wood');}
    if(!texCache.texWood)texCache.texWood=makeTex('wood');
  }

  /* ---------- renderer ---------- */
  var view=null, buf=null, bctx=null, scale=1;
  function init(canvas){
    view=canvas; view.width=1280; view.height=800;
    buf=document.createElement('canvas'); bctx=buf.getContext('2d');
    extraTex();
  }
  function setSize(w,h){ view.width=w; view.height=h; }

  var RD=null; // render data
  function prepare(map,mods,seen){
    var w=map.grid[0].length,h=map.grid.length;
    var cells=[];
    for(var y=0;y<h;y++){
      var row=[];
      for(var x=0;x<w;x++){
        var ch=map.grid[y][x];
        var mod=mods&&mods[y+','+x];
        if(mod)ch=mod;
        var disc={door:seenDoor(map,x,y),secret:seenSecret(map,x,y)};
        row.push(cellKind(map,ch,disc));
      }
      cells.push(row);
    }
    RD={map:map,w:w,h:h,cells:cells,mat:matForMap(map),outdoor:!!map.outdoor,
        texWall:makeTex(matForMap(map)),texFloor:makeTex(cellsFloor(map)),texCeil:makeTex('stone')};
    // pre-make common textures
    ['brick','timber','door','locked','secret','stairs','gate','tree','fountain','grass','dirt','street','floor','stone','wood','water'].forEach(makeTex);
    extraTex();
    return RD;
  }
  function cellsFloor(map){ return map.outdoor?'grass':'floor'; }
  function seenDoor(map,x,y){ return map.seenDoors&&map.seenDoors[x+','+y]; }
  function seenSecret(map,x,y){ return map.seenSecrets&&map.seenSecrets[x+','+y]; }

  /* fog & sky */
  function skyColor(t){ // t 0..1 day factor
    return null;
  }

  /* render one frame. st: {x,y (cell coords, center .5), angle (radians, 0=+x? use dir), sprites:[{x,y,h,draw}], time, quality } */
  function render(st){
    if(!view||!RD)return;
    var W=view.width,H=view.height;
    var q=st.quality||1; // 1 full, 2 half, 3 third, 4 quarter
    var bw=Math.ceil(W/q), bh=Math.ceil(H/q);
    if(buf.width!==bw||buf.height!==bh){buf.width=bw;buf.height=bh;}
    var c=bctx;
    c.imageSmoothingEnabled=(q>1);
    var horizon=bh*0.5;
    var posX=st.x, posY=st.y;
    var dir=st.angle; // radians; 0 = east(+x), increases CCW? we'll use screen convention
    var planeX=-Math.sin(dir)*0.66, planeY=Math.cos(dir)*0.66;
    var dirX=Math.cos(dir), dirY=Math.sin(dir);
    var time=st.time||0;

    // ceiling & sky
    if(RD.outdoor){
      var g=c.createLinearGradient(0,0,0,horizon);
      var day=st.daylight==null?1:st.daylight;
      g.addColorStop(0,'rgb('+Math.round(20+day*60)+','+Math.round(30+day*90)+','+Math.round(60+day*140)+')');
      g.addColorStop(1,'rgb('+Math.round(120+day*120)+','+Math.round(90+day*80)+','+Math.round(60+day*40)+')');
      c.fillStyle=g;c.fillRect(0,0,bw,horizon+1);
      // sun/moon, hills, clouds, stars
      drawSky(c,bw,horizon,dir,time,day,st);
    } else {
      var cg=c.createLinearGradient(0,0,0,horizon);
      cg.addColorStop(0,'#0a0a10');cg.addColorStop(1,'#14141e');
      c.fillStyle=cg;c.fillRect(0,0,bw,horizon+1);
      // ceiling texture faint
      c.globalAlpha=0.15;
      var ct=makeTex('stone').mips[0];
      for(var cx2=0;cx2<bw;cx2+=32){c.drawImage(ct,0,0,32,32,cx2,0,32,horizon/4);}
      c.globalAlpha=1;
    }
    // floor: per-row distance casting at buffer res
    var floorTex=RD.texFloor.mips[0];
    var isGrass=/grass|dirt|street/.test(RD.texFloor===makeTex('grass')?'grass':'floor')||RD.map.outdoor;
    var ftex = RD.outdoor? makeTex('grass').mips[0] : makeTex('floor').mips[0];
    // determine floor tex by dominant
    ftex = RD.map.outdoor? (RD.mat==='street'?makeTex('street').mips[0]:makeTex('grass').mips[0]) : makeTex('floor').mips[0];
    if(!RD.outdoor && RD.mat==='dungeon') ftex=makeTex('floor').mips[0];
    var rowDist0=0.5*bh; // approx
    for(var y=horizon+1;y<bh;y++){
      var p=y-horizon; if(p<=0)continue;
      var rowDist=(0.5*H*0.5)/p * (H/bh) ; // world units per row — tune
      rowDist = (0.5*bh)/(p) * 0.9;
      var stepX=rowDist*(planeX+dirX)/bw*2*0 + rowDist*( (dirX+planeX) - (dirX-planeX) )/bw; // simplified below
      // standard lodev floor casting:
      var rayDirX0=dirX-planeX, rayDirY0=dirY-planeY;
      var rayDirX1=dirX+planeX, rayDirY1=dirY+planeY;
      var sx=rowDist*rayDirX0/bw, sy=rowDist*rayDirY0/bw;
      var ex=rowDist*rayDirX1/bw, ey=rowDist*rayDirY1/bw;
      var wx=posX+rowDist*rayDirX0, wy=posY+rowDist*rayDirY0;
      var dx=ex-sx, dy=ey-sy;
      // draw strip: sample texture across
      for(var x=0;x<bw;x++){
        var cellX=Math.floor(wx), cellY=Math.floor(wy);
        var kind=RD.cells[cellY]&&RD.cells[cellY][cellX]?RD.cells[cellY][cellX].floor:'floor';
        var tex=makeTex(kind==='grass'?'grass':kind==='dirt'?'dirt':kind==='street'?'street':'floor').mips[0];
        var tx=((wx-Math.floor(wx))*256)|0, ty=((wy-Math.floor(wy))*256)|0;
        c.drawImage(tex,tx,ty,1,1,x,y,1,1);
        wx+=dx/bw*2; wy+=dy/bw*2;
      }
      // fog on floor rows
      var fogA=Math.min(0.7,(y-horizon)/(bh-horizon)*0.5);
      c.fillStyle='rgba(10,10,16,'+fogA+')';c.fillRect(0,y,bw,1);
    }

    // walls DDA per column
    var zbuf=new Float32Array(bw);
    var wallH=bh;
    for(var x=0;x<bw;x++){
      var cameraX=2*x/bw-1;
      var rdx=dirX+planeX*cameraX, rdy=dirY+planeY*cameraX;
      var mapX=Math.floor(posX), mapY=Math.floor(posY);
      var ddx=Math.abs(1/(rdx||1e-9)), ddy=Math.abs(1/(rdy||1e-9));
      var stepX,stepY,sMX,sMY;
      if(rdx<0){stepX=-1;sMX=(posX-mapX)*ddx;}else{stepX=1;sMX=(mapX+1-posX)*ddx;}
      if(rdy<0){stepY=-1;sMY=(posY-mapY)*ddy;}else{stepY=1;sMY=(mapY+1-posY)*ddy;}
      var side=0,hit=0,cell=null,guard=0;
      while(!hit&&guard++<64){
        if(sMX<sMY){sMX+=ddx;mapX+=stepX;side=0;}else{sMY+=ddy;mapY+=stepY;side=1;}
        var cc=RD.cells[mapY]&&RD.cells[mapY][mapX];
        if(cc&&cc.solid){hit=1;cell=cc;}
      }
      var dist=(side===0?sMX-ddx:sMY-ddy);
      dist=Math.max(0.05,dist);
      zbuf[x]=dist;
      var lineH=wallH/dist;
      var drawStart=horizon-lineH/2, drawEnd=horizon+lineH/2;
      // wall x texture coord
      var wallX= side===0? posY+dist*rdy : posX+dist*rdx;
      wallX-=Math.floor(wallX);
      var texU=(wallX*256)|0;
      // choose mip by distance
        var tex=texForCell(cell,RD);
        var mip=dist>8?3:dist>4?2:dist>2?1:0;
        var img=tex.mips[Math.min(mip,tex.mips.length-1)];
        var sliceW=Math.max(1,Math.ceil(256/bw));
        var shade=side===1?0.75:1.0;
        var fog=Math.min(1,dist/14);
        c.globalAlpha=1-fog*0.75;
        c.drawImage(img,texU,0,sliceW,256,x,drawStart,1,drawEnd-drawStart);
        c.globalAlpha=1;
        // side shading
        if(side===1){c.fillStyle='rgba(0,0,0,.28)';c.fillRect(x,drawStart,1,drawEnd-drawStart);}
        // fog overlay
        if(fog>0.15){c.fillStyle='rgba(8,8,14,'+Math.min(0.8,fog*0.7)+')';c.fillRect(x,drawStart,1,drawEnd-drawStart);}
    }

    // sprites (billboards), depth sorted far->near
    if(st.sprites&&st.sprites.length){
      var spr=st.sprites.slice().sort(function(a,b){return b.dist-a.dist;});
      spr.forEach(function(s){
        var dx=s.x-posX, dy=s.y-posY;
        var dist=Math.sqrt(dx*dx+dy*dy);
        // transform to camera space
        var invDet=1/(planeX*dirY-dirX*planeY);
        var tx=(invDet*(dirY*dx-dirX*dy));
        var ty=(invDet*(-planeY*dx+planeX*dy));
        if(ty<=0.1)return;
        var screenX=(bw/2)*(1+tx/ty);
        var sizePx=(bh*0.9)/ty*s.scale;
        var feetY=horizon+(bh*0.5)/ty*0.9;
        var fog=Math.min(0.85,ty/14);
        // draw via FIG into buffer
        c.save();
        c.globalAlpha=1-fog*0.8;
        var hh=sizePx;
        c.translate(screenX,feetY);
        c.scale(hh/100,hh/100);
        FIG.drawFig(c,s.desc,0,0,100,{pose:s.pose||'idle',t:time,flip:s.flip});
        c.restore();
        // hp bar / label optional
        if(s.hp!=null){
          var bwid=Math.min(40,hh*0.5);
          c.fillStyle='rgba(0,0,0,.6)';c.fillRect(screenX-bwid/2,feetY-hh-8,bwid,4);
          c.fillStyle=s.hp>0?'#6fbf73':'#d05a4e';c.fillRect(screenX-bwid/2,feetY-hh-8,bwid*Math.max(0,s.hp),4);
        }
      });
    }
    // restore to view
    var vc=view.getContext('2d');
    vc.imageSmoothingEnabled=true;
    vc.drawImage(buf,0,0,W,H);
    // scanline-ish vignette
    var vg=vc.createRadialGradient(W/2,H/2,H*0.4,W/2,H/2,H*0.9);
    vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.45)');
    vc.fillStyle=vg;vc.fillRect(0,0,W,H);
  }

  function texForCell(cell,RD){
    var t=cell.tex||RD.texWall;
    if(typeof t==='string'){
      if(t==='tree')return texCache.tree;
      if(t==='fountain')return texCache.fountain;
      if(t==='doorOpen')return texCache.doorOpen;
      return makeTex(t);
    }
    return t||RD.texWall;
  }

  function drawSky(c,bw,horizon,dir,time,day,st){
    // stars at night
    if(day<0.4){
      var rng=mulberry(42);
      c.fillStyle='rgba(255,255,255,'+(0.4-day)+')';
      for(var i=0;i<60;i++){var sx=rng()*bw, sy=rng()*horizon*0.8; c.fillRect(sx,sy,1,1);}
    }
    // sun/moon
    var sunA=(st.timeMin||720)/1440*Math.PI*2 - Math.PI/2;
    var sx=bw*0.5+Math.cos(sunA)*bw*0.4, sy=horizon*0.5+Math.sin(sunA)*horizon*0.4;
    if(day>0.05){
      var g=c.createRadialGradient(sx,sy,2,sx,sy,40);
      g.addColorStop(0,'rgba(255,230,160,'+day+')');g.addColorStop(1,'rgba(255,230,160,0)');
      c.fillStyle=g;c.beginPath();c.arc(sx,sy,40,0,Math.PI*2);c.fill();
      c.fillStyle='rgba(255,240,200,'+day*0.9+')';c.beginPath();c.arc(sx,sy,10,0,Math.PI*2);c.fill();
    }
    // hills silhouette
    c.fillStyle='rgba(10,20,10,'+(0.5-day*0.3)+')';
    c.beginPath();c.moveTo(0,horizon);
    for(var x=0;x<=bw;x+=8){var hh=horizon*0.15+Math.sin(x*0.02+dir*3)*horizon*0.08+Math.sin(x*0.05)*horizon*0.04;c.lineTo(x,horizon-hh);}
    c.lineTo(bw,horizon);c.closePath();c.fill();
    // clouds
    c.fillStyle='rgba(255,255,255,'+(0.12*day)+')';
    for(var cl=0;cl<4;cl++){
      var cx=((cl*173+time*2)%(bw+200))-100, cy=horizon*0.15+cl*horizon*0.12;
      c.beginPath();c.ellipse(cx,cy,50,10,0,0,Math.PI*2);c.ellipse(cx+30,cy+5,35,8,0,0,Math.PI*2);c.fill();
    }
  }

  /* ---------- minimap ---------- */
  function minimap(cv,map,G){
    var c=cv.getContext('2d');
    var w=map.grid[0].length,h=map.grid.length;
    var cell=Math.max(2,Math.floor(Math.min(cv.width/w,cv.height/h)));
    var ox=Math.floor((cv.width-w*cell)/2), oy=Math.floor((cv.height-h*cell)/2);
    c.fillStyle='#000';c.fillRect(0,0,cv.width,cv.height);
    var seen=G.seen&&G.seen[map.id];
    var mods=G.mods&&G.mods[map.id];
    var doors=G.doors&&G.doors[map.id];
    var secs=G.secrets&&G.secrets[map.id];
    for(var y=0;y<h;y++)for(var x=0;x<w;x++){
      var idx=y*w+x, vis=!seen||seen[idx];
      if(!vis)continue;
      var ch=map.grid[y][x];
      if(mods&&mods[x+','+y])ch=mods[x+','+y];
      var col=null;
      if(ch==='#')col='#3a3f4d'; else if(ch==='H')col='#6a4a3a'; else if(ch==='B')col='#5a4632';
      else if(ch==='T')col='#2c4a24'; else if(ch===',')col='#3d5a2e'; else if(ch==='.')col='#5a5a60';
      else if(ch==='D')col='#8a6a42'; else if(ch==='L')col='#c8502c'; else if(ch==='S')col=(secs&&secs[x+','+y])?'#8a6a42':'#3a3f4d';
      else if(ch==='G')col='#e3b54a'; else if(ch==='<')col='#b48ad6'; else if(ch==='>')col='#b48ad6';
      else if(/[0-9]/.test(ch))col='#e3b54a'; else if(/[a-z]/.test(ch))col='#7a9ac8';
      else col='#2a2f3d';
      c.fillStyle=col;c.fillRect(ox+x*cell,oy+y*cell,cell,cell);
    }
    // party arrow
    var px=ox+(G.x+0.5)*cell, py=oy+(G.y+0.5)*cell;
    c.save();c.translate(px,py);c.rotate((G.dir)*Math.PI/2);
    c.fillStyle='#e3b54a';c.beginPath();c.moveTo(0,-cell*1.2);c.lineTo(cell*0.9,cell*0.8);c.lineTo(0,cell*0.3);c.lineTo(-cell*0.9,cell*0.8);c.closePath();c.fill();
    c.restore();
  }

  return {init:init,setSize:setSize,prepare:prepare,render:render,minimap:minimap,
    makeTex:makeTex,cellKind:cellKind,TEX_SIZE:TEX_SIZE};
})();
