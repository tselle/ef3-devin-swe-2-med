/* overland.js — wilderness travel: painted region, camera, reveal, sites,
   encounters, camping. Namespace: Over. */
'use strict';
var Over = (function(){

  var cv,ctx,map=null,G=null,X=null;
  var cam={x:0,y:0,tx:0,ty:0};
  var regionImg=null,regionKey=null;
  var TILE=44, VIEW=1.5;
  var pendingEncounter=null;

  var GROUND={'.':{name:'Grassland',cost:1,hour:.05,theme:'plains'},'=':{name:'Road',cost:.5,hour:.035,theme:'road'},'+':{name:'Bridge',cost:.5,hour:.035,theme:'road'},'T':{name:'Forest',cost:2,hour:.08,theme:'forest'},'n':{name:'Hills',cost:2,hour:.07,theme:'hills'},'%':{name:'Fen',cost:3,hour:.09,theme:'swamp'}};

  function init(canvas){cv=canvas;ctx=cv.getContext('2d');}
  function size(){return{w:cv.width,h:cv.height};}

  /* ---------- region painting ---------- */
  function paintRegion(m){
    var w=m.grid[0].length,h=m.grid.length;
    var img=document.createElement('canvas');img.width=w*32;img.height=h*32;
    var c=img.getContext('2d');
    var cols=m.colors||{};
    // base
    c.fillStyle=cols.grass||'#3d5a2e';c.fillRect(0,0,img.width,img.height);
    // per-cell terrain
    for(var y=0;y<h;y++)for(var x=0;x<w;x++){
      var ch=m.grid[y][x];var px=x*32,py=y*32;
      if(ch==='T'){c.fillStyle=cols.forest||'#2c4a24';c.fillRect(px,py,32,32);
        c.fillStyle='rgba(0,0,0,.25)';for(var i=0;i<5;i++){c.beginPath();c.arc(px+4+(i*7)%28,py+4+((i*11)%24),3+(i%3),0,Math.PI*2);c.fill();}}
      else if(ch==='n'){c.fillStyle=cols.hill||'#5a5236';c.fillRect(px,py,32,32);c.fillStyle='rgba(255,255,255,.06)';c.beginPath();c.moveTo(px,py+32);c.lineTo(px+16,py);c.lineTo(px+32,py+32);c.fill();}
      else if(ch==='%'){c.fillStyle=cols.fen||'#4a5a44';c.fillRect(px,py,32,32);c.fillStyle='rgba(20,40,30,.3)';for(var j=0;j<4;j++){c.beginPath();c.arc(px+6+(j*9)%26,py+6+((j*13)%26),4,0,Math.PI*2);c.fill();}}
      else if(ch==='~'){c.fillStyle=cols.river||'#2a4a6a';c.fillRect(px,py,32,32);c.fillStyle='rgba(255,255,255,.08)';c.fillRect(px,py+8,32,2);c.fillRect(px,py+20,32,2);}
      else if(ch==='='){c.fillStyle=cols.road||'#8a7a55';c.fillRect(px,py,32,32);c.fillStyle='rgba(0,0,0,.15)';for(var k=0;k<3;k++)c.fillRect(px+4+k*10,py+8+(k*7)%16,4,4);}
      else if(ch==='+'){c.fillStyle='#7a6a48';c.fillRect(px,py,32,32);c.strokeStyle='#5a4a36';c.strokeRect(px+2,py+2,28,28);c.beginPath();c.moveTo(px,py);c.lineTo(px+32,py+32);c.moveTo(px+32,py);c.lineTo(px,py+32);c.stroke();}
      else if(ch==='^'){c.fillStyle=cols.mountain||'#6a6a72';c.fillRect(px,py,32,32);c.fillStyle='rgba(255,255,255,.2)';c.beginPath();c.moveTo(px,py+32);c.lineTo(px+16,py);c.lineTo(px+32,py+32);c.fill();}
      else {c.fillStyle=cols.grass||'#3d5a2e';c.fillRect(px,py,32,32);
        c.fillStyle='rgba(0,0,0,.1)';for(var g=0;g<4;g++){c.fillRect(px+3+(g*7)%26,py+3+((g*5)%26),2,3);}}
    }
    // site markers drawn dynamically
    return img;
  }

  function enter(mapId,Gstate){
    map=DB.map(mapId);G=Gstate;
    if(!regionImg||regionKey!==mapId){regionImg=paintRegion(map);regionKey=mapId;}
    // position: home site or given
    var start=map.startPos||findHome(map);
    cam.x=start.x;cam.y=start.y;cam.tx=start.x;cam.ty=start.y;
    pendingEncounter=null;
    sizeCanvas();
  }
  function sizeCanvas(){
    var r=cv.getBoundingClientRect();
    var dpr=window.devicePixelRatio||1;
    cv.width=Math.max(300,r.width*dpr);cv.height=Math.max(200,r.height*dpr);
  }
  function findHome(m){
    for(var k in m.sites){if(m.sites[k].home)return{x:m.sites[k].x,y:m.sites[k].y};}
    return{x:Math.floor(m.grid[0].length/2),y:2};
  }
  function siteAt(x,y){
    var ch=cellCh(x,y);
    return ch&&map.sites&&map.sites[ch]?{ch:ch,site:map.sites[ch]}:null;
  }
  function cellCh(x,y){
    if(y<0||y>=map.grid.length||x<0||x>=map.grid[0].length)return null;
    return map.grid[y][x];
  }
  function passable(x,y){
    var ch=cellCh(x,y);if(!ch)return false;
    if(ch==='^'||ch==='~')return false;
    if(map.sites&&map.sites[ch])return true; // site tiles walkable
    return true; // all terrain walkable except mountains/river
  }
  function dirVec(dir){return[[0,-1],[1,0],[0,1],[-1,0]][dir&3];}

  /* ---------- visibility ---------- */
  function isNight(Gstate){var t=(Gstate.time||480);return t<330||t>=1200;}
  function sightRadius(Gstate){
    var night=isNight(Gstate);
    var r=night?2.2:4.2;
    // hills +2, woods/fen -1.2 based on current tile
    var ch=cellCh(Math.floor(Gstate.x),Math.floor(Gstate.y));
    if(ch==='n')r+=2; if(ch==='T'||ch==='%')r-=1.2;
    return Math.max(1,r);
  }
  function reveal(Gstate){
    var r=sightRadius(Gstate);
    var cx=Math.floor(Gstate.x),cy=Math.floor(Gstate.y);
    var seen=Gstate.seen[map.id]=Gstate.seen[map.id]||new Uint8Array(map.grid.length*map.grid[0].length);
    for(var y=0;y<map.grid.length;y++)for(var x=0;x<map.grid[0].length;x++){
      var d=Math.sqrt((x-cx)*(x-cx)+(y-cy)*(y-cy));
      if(d<=r){
        // LOS check
        if(losWild(cx,cy,x,y))seen[y*map.grid[0].length+x]=1;
      }
    }
    // remember explored (seenEver)
    var ever=Gstate.seenEver[map.id]=Gstate.seenEver[map.id]||new Uint8Array(map.grid.length*map.grid[0].length);
    for(var i=0;i<seen.length;i++)if(seen[i])ever[i]=1;
    return seen;
  }
  function losWild(x0,y0,x1,y1){
    var dx=x1-x0,dy=y1-y0,dist=Math.sqrt(dx*dx+dy*dy),steps=Math.ceil(dist*2);
    for(var i=1;i<steps;i++){var t=i/steps;var ch=cellCh(Math.floor(x0+dx*t),Math.floor(y0+dy*t));if(ch==='^'||ch==='~')return false;}
    return true;
  }

  /* ---------- movement ---------- */
  function tryStep(dir,Gstate){
    // dir 0-7 absolute N,NE,E,SE,S,SW,W,NW
    var v=dirVec(dir);
    var nx=Gstate.x+v[0],ny=Gstate.y+v[1];
    if(!passable(nx,ny))return{ok:false,why:'Impassable terrain.'};
    Gstate.x=nx;Gstate.y=ny;cam.tx=nx;cam.ty=ny;
    return{ok:true};
  }
  function stepToward(tx,ty,Gstate){
    // one step toward point
    var dx=tx-Gstate.x,dy=ty-Gstate.y;
    var adx=Math.abs(dx),ady=Math.abs(dy);
    var dir;
    if(adx>ady*1.4)dir=dx>0?2:6;
    else if(ady>adx*1.4)dir=dy>0?4:0;
    else dir=dx>0?(dy>0?3:1):(dy>0?5:7);
    return tryStep(dir,Gstate);
  }
  function terrainAt(x,y){return GROUND[cellCh(Math.floor(x),Math.floor(y))]||GROUND['.'];}

  function marchMinutes(Gstate,nx,ny){
    var from=terrainAt(Gstate.x,Gstate.y), to=terrainAt(nx,ny);
    var slowest=99;
    Gstate.party.forEach(function(c){if(!c.dead)slowest=Math.min(slowest,R.movement(c));});
    var mv=Math.max(1,slowest);
    var cost=Math.max(from.cost,to.cost);
    var diag=(Math.abs(nx-Gstate.x)===1&&Math.abs(ny-Gstate.y)===1)?1.4:1;
    var weary=Gstate.march>=600?1.5:1;
    var mins=Math.round(600/(2*mv)*cost*diag*weary);
    return mins;
  }

  /* ---------- encounters ---------- */
  function rollEncounter(Gstate){
    if(!map.enc||!map.enc.length)return null;
    var ch=cellCh(Math.floor(Gstate.x),Math.floor(Gstate.y));
    var terr=GROUND[ch]||GROUND['.'];
    var night=isNight(Gstate)?1.5:1;
    var rate=map.encRate||1;
    // accumulate probability over minutes already added; caller passes minutes
    return{terr:terr,night:night,rate:rate};
  }
  /* normalize encounter tables: authored {table:[[[id,cnt],w]]}, generated [{table:[[id,cnt,w]]}] */
  function encTable(map){
    var e=map.enc;
    if(!e)return[];
    if(e.table)return e.table;
    if(Array.isArray(e)&&e[0]&&e[0].table)return e[0].table;
    if(Array.isArray(e))return e;
    return[];
  }
  function encRows(map){
    return encTable(map).map(function(row){
      if(!row)return null;
      if(Array.isArray(row[0]))return{id:row[0][0],cnt:row[0][1],w:row[1]||5};
      if(row.length===3&&typeof row[0]==='string')return{id:row[0],cnt:row[1],w:row[2]};
      if(typeof row[0]==='string')return{id:row[0],cnt:row[1],w:row[2]||5};
      return null;
    }).filter(Boolean);
  }
  function pickEncounter(Gstate,rng){
    var ch=cellCh(Math.floor(Gstate.x),Math.floor(Gstate.y));
    var terr=GROUND[ch]||GROUND['.'];
    var rows=encRows(map);
    if(!rows.length)return null;
    var tot=0;rows.forEach(function(r){tot+=r.w;});
    var r=(rng||Math.random)()*tot;
    for(var i=0;i<rows.length;i++){r-=rows[i].w;if(r<=0)return{mons:[[rows[i].id,rows[i].cnt]],theme:terr.theme};}
    return{mons:[[rows[rows.length-1].id,rows[rows.length-1].cnt]],theme:terr.theme};
  }
  function encounterSpec(Gstate){
    // returns {enemies:[monsterDef...], text, surprise info} or null
    var enc=pickEncounter(Gstate);
    if(!enc)return null;
    var enemies=[];
    enc.mons.forEach(function(md){
      var m=MON.byId(md[0]);if(!m)return;
      var cnt=typeof md[1]==='string'?R.roll(md[1]):md[1];
      for(var i=0;i<cnt;i++)enemies.push({monster:m,count:1});
    });
    // surprise: each side d10, enemies up to 5 with ranger off-road
    var night=isNight(Gstate);
    var enemySur=1+Math.floor(Math.random()*10);
    var partySur=1+Math.floor(Math.random()*10);
    var ranger=Gstate.party.some(function(c){return c.cls==='R'&&!c.dead;});
    var terrain=terrainAt(Gstate.x,Gstate.y).theme;
    if(ranger&&(terrain==='forest'||terrain==='hills'))partySur+=2;
    if(night)enemySur+=1;
    return{enemies:enemies,text:'A '+(night?'shadowy ':'')+'band of '+enemies[0].monster.name+'s bars the way!',partySurprised:partySur<=3,enemySurprised:enemySur<=3,terrain:terrain,night:night};
  }

  /* ---------- sites ---------- */
  function visitSite(Gstate){
    var s=siteAt(Math.floor(Gstate.x),Math.floor(Gstate.y));
    if(!s)return{ok:false};
    var site=s.site;
    var flags=Gstate.flags['wild:'+map.id+':'+s.ch]=Gstate.flags['wild:'+map.id+':'+s.ch]||{};
    // gating
    if(site.need&&!Gstate.flags[site.need])return{ok:false,why:'The way is barred — finish earlier work first.'};
    if(site.home)return{ok:true,home:true,text:site.name+' — home.'};
    if(site.road)return{ok:true,text:'A road runs through here.'};
    if(site.safe)return{ok:true,text:site.text||site.name+' — a safe refuge.'};
    if(site.text&&!site.enter&&!site.fight&&!site.holy&&!site.heal&&!site.hamlet)return{ok:true,text:site.text,xp:site.xp||0};
    if(site.holy){
      if(!flags.holy){flags.holy=1;return{ok:true,holy:true,text:site.text||'You feel blessed.',xp:site.xp||10};}
      return{ok:true,text:'Already blessed here.'};
    }
    if(site.heal){
      var cd=Gstate.flags['wild:'+map.id+':'+s.ch+':healcd']||0;
      if(Gstate.time-cd<7*1440)return{ok:false,why:'The hermit needs a week to recover.'};
      Gstate.flags['wild:'+map.id+':'+s.ch+':healcd']=Gstate.time;
      return{ok:true,heal:true,text:site.text||'The hermit tends your wounds.'};
    }
    if(site.hamlet)return{ok:true,hamlet:true,text:site.text||site.name+' — beds and gossip.',shop:site.shop};
    if(site.enter)return{ok:true,enter:site.enter,text:'Enter '+site.name+'?'};
    if(site.fight){
      if(flags.cleared)return{ok:true,text:site.after||'The site is cleared.'};
      return{ok:true,fight:site.fight,text:site.fight.text||'Hostiles!'};
    }
    return{ok:true,text:site.text||site.name};
  }
  function markSiteCleared(Gstate,ch){Gstate.flags['wild:'+map.id+':'+ch]=Gstate.flags['wild:'+map.id+':'+ch]||{};Gstate.flags['wild:'+map.id+':'+ch].cleared=1;}

  /* ---------- render ---------- */
  function draw(Gstate){
    if(!ctx||!map)return;
    var w=cv.width,h=cv.height;
    ctx.fillStyle='#0d0e13';ctx.fillRect(0,0,w,h);
    if(!regionImg)regionImg=paintRegion(map);
    var seen=reveal(Gstate);
    var night=isNight(Gstate);
    var s=map.grid[0].length;
    // camera follows with interpolation
    cam.x+=(cam.tx-cam.x)*0.2;cam.y+=(cam.ty-cam.y)*0.2;
    var zoom=TILE*VIEW;
    var ox=w/2-cam.x*zoom, oy=h/2-cam.y*zoom;
    // draw visible region
    var x0=Math.max(0,Math.floor(-ox/zoom)-1),x1=Math.min(s-1,Math.ceil((w-ox)/zoom)+1);
    var y0=Math.max(0,Math.floor(-oy/zoom)-1),y1=Math.min(map.grid.length-1,Math.ceil((h-oy)/zoom)+1);
    var cellPx=regionImg.width/s;
    for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){
      var idx=y*s+x,vis=seen[idx];
      var sx=ox+x*zoom,sy=oy+y*zoom;
      if(vis){
        ctx.drawImage(regionImg,x*cellPx,y*cellPx,cellPx,cellPx,sx,sy,zoom,zoom);
        // site marker
        var ch=map.grid[y][x];
        if(map.sites&&map.sites[ch])drawSiteIcon(ctx,map.sites[ch],sx+zoom/2,sy+zoom/2,zoom,night,ch);
        // discovered loot marker
        var loot=Gstate.ground&&Gstate.ground[map.id]&&Gstate.ground[map.id][x+','+y];
        if(loot&&loot.length){ctx.fillStyle='#e3b54a';ctx.beginPath();ctx.arc(sx+zoom*0.7,sy+zoom*0.3,3,0,Math.PI*2);ctx.fill();}
      } else {
        // previously explored dim
        var ever=Gstate.seenEver&&Gstate.seenEver[map.id];
        if(ever&&ever[idx]){ctx.fillStyle='rgba(40,44,56,.5)';ctx.fillRect(sx,sy,zoom,zoom);}
      }
    }
    // party token
    var px=ox+Gstate.x*zoom,py=oy+Gstate.y*zoom;
    ctx.save();ctx.translate(px,py);ctx.rotate((Gstate.dir||0)*Math.PI/2);
    ctx.fillStyle='#e3b54a';ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(8,7);ctx.lineTo(0,3);ctx.lineTo(-8,7);ctx.closePath();ctx.fill();
    ctx.restore();
    // compass
    ctx.fillStyle='#e9e2cf';ctx.font='12px Georgia';ctx.textAlign='center';
    ctx.fillText('N',w/2,16);
    ctx.fillStyle='#9a917c';ctx.font='11px Georgia';
    var terr=terrainAt(Gstate.x,Gstate.y);
    ctx.fillText(terr.name+' · '+(night?'night':'day')+' · '+fmtTime(Gstate.time),w/2,h-8);
    // night tint
    if(night){ctx.fillStyle='rgba(10,15,40,'+(0.35-dayFactor(Gstate))+')';ctx.fillRect(0,0,w,h);}
  }
  function dayFactor(G){var t=G.time||480;var h=(t%1440)/1440;return Math.max(0,Math.sin((h-0.25)*Math.PI*2))*0.5+0.3;}
  function fmtTime(min){var h=Math.floor(min/60)%24,m=Math.floor(min%60);return (h<10?'0':'')+h+':'+(m<10?'0':'')+m;}
  function drawSiteIcon(ctx,site,x,y,zoom,night,ch){
    ctx.save();ctx.translate(x,y);
    var col=night?'#8a94b8':'#e3b54a';
    ctx.fillStyle='rgba(0,0,0,.5)';ctx.beginPath();ctx.arc(0,0,zoom*0.35,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=col;ctx.font='bold '+Math.round(zoom*0.4)+'px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
    var glyph={city:'⌂',fort:'⌂',village:'⌂',hamlet:'⌂',house:'⌂',abbey:'†',shrine:'†',tower:'♜',keep:'♜',dungeon:'▼',mine:'▼',barrow:'▼',pit:'▼',cave:'▼',lair:'⚔',camp:'⚔',tent:'⚔',road:'═',stone:'◆',mountain:'▲'}[site.icon]||'◆';
    ctx.fillText(glyph,0,1);
    // label if zoomed enough
    if(zoom>30){ctx.font='9px Georgia';ctx.fillStyle=night?'#8a94b8':'#c8bfa8';ctx.fillText(site.name.slice(0,12),0,zoom*0.42);}
    ctx.restore();
  }
  function hoverInfo(Gstate,sx,sy){
    // convert screen to world
    var w=cv.width,h=cv.height;
    var zoom=TILE*VIEW;
    var ox=w/2-cam.x*zoom,oy=h/2-cam.y*zoom;
    var wx=Math.floor((sx-ox)/zoom),wy=Math.floor((sy-oy)/zoom);
    var ch=cellCh(wx,wy);if(!ch)return null;
    var g=GROUND[ch];
    var site=map.sites&&map.sites[ch];
    return{ch:ch,ground:g?g.name:null,cost:g?g.cost:null,site:site?site.name:null,x:wx,y:wy};
  }

  return{init:init,enter:enter,draw:draw,tryStep:tryStep,stepToward:stepToward,
    marchMinutes:marchMinutes,rollEncounter:rollEncounter,pickEncounter:pickEncounter,
    encounterSpec:encounterSpec,visitSite:visitSite,markSiteCleared:markSiteCleared,
    siteAt:siteAt,cellCh:cellCh,terrainAt:terrainAt,passable:passable,isNight:isNight,
    sightRadius:sightRadius,hoverInfo:hoverInfo,fmtTime:fmtTime,map:function(){return map;}};
})();
