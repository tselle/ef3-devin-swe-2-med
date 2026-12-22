/* watch.js — visible encounter anchors, sight/hearing, surprise, guarding.
   Namespace: Watch. */
'use strict';
var Watch = (function(){

  var anchors={}; // mapId -> [{x,y,evKey,band:{roster}}]
  function key(mapId){return 'w_'+mapId;}

  /* build anchors for a map from its ev entries with enc; cached on G.watch */
  function build(map,X){
    var mapId=(map&&map.id)||(X.curMap);
    if(anchors[mapId])return anchors[mapId];
    var list=[];
    var ev=map.ev||{};
    for(var k in ev){
      var e=ev[k]; if(!e||!e.enc)continue;
      if(X.doneEv&&X.doneEv[mapId+':'+k])continue;
      var band=rollBand(e.enc,X);
      list.push({x:e.x,y:e.y,key:k,ev:e,band:band});
    }
    // guarded chests become anchors too
    var chests=X.chests&&X.chests[mapId];
    if(chests){ for(var ck in chests){ var ce=chests[ck]; if(ce.guarded) list.push({x:ce.x,y:ce.y,key:'c'+ck,ev:{chest:ce.chest,guard:ce.guardMons},band:{mons:ce.guardMons?[[ce.guardMons[0],ce.guardMons[1]]]:[],text:'The hoard is guarded!'}}); } }
    anchors[mapId]=list;
    return list;
  }
  function clear(mapId){delete anchors[mapId];}

  function rollBand(enc,X){
    var rng=Math.random;
    var mons=[];
    (enc.mons||[]).forEach(function(md){
      var id=md[0], n=md[1];
      var count = typeof n==='string'? R.roll(n) : (typeof n==='number'? n : R.roll('1d'+(n||1)));
      for(var i=0;i<count;i++) mons.push({mid:id});
    });
    return {mons:mons,text:enc.text||'',gold:enc.gold,items:enc.items,hidden:!!enc.hidden,surprise:!!enc.surprise,arena:!!enc.arena,quest:enc.quest};
  }

  function cellAt(X,x,y){
    var ch=X.cell(x,y);
    return ch;
  }
  function opaque(ch){
    if(ch===null)return true;
    return '#HBLST^~F'.indexOf(ch)>=0; // walls, buildings, locked, secret, trees, mountains, river, fountain
  }
  function walkable(ch){
    if(ch===null)return false;
    return '#HBLST^~F'.indexOf(ch)<0 || ch==='D' || ch==='G';
  }

  /* line of sight between two cell centers; endpoints don't block */
  function los(x0,y0,x1,y1,X){
    var dx=x1-x0, dy=y1-y0;
    var dist=Math.sqrt(dx*dx+dy*dy);
    var steps=Math.ceil(dist*3);
    for(var i=1;i<steps;i++){
      var t=i/steps;
      var x=Math.floor(x0+dx*t+0.5-0.5+0.5), y=Math.floor(y0+dy*t+0.5-0.5+0.5);
      // sample properly:
      var sx=x0+dx*t, sy=y0+dy*t;
      var cx=Math.floor(sx), cy=Math.floor(sy);
      if(cx===Math.floor(x0)&&cy===Math.floor(y0))continue;
      if(cx===Math.floor(x1)&&cy===Math.floor(y1))continue;
      var ch=X.cell(cx,cy);
      if(opaque(ch))return false;
    }
    return true;
  }

  /* is tile (x,y) inside/occupied by a band member footprint? anchors occupy their tile */
  function anchorAt(X,x,y){
    var list=build(DB.map(X.curMap),X);
    for(var i=0;i<list.length;i++){var a=list[i];if(a.x===x&&a.y===y)return a;}
    return null;
  }
  function bandsNear(X,x,y,radius){
    var list=build(DB.map(X.curMap),X),out=[];
    for(var i=0;i<list.length;i++){var a=list[i];var d=Math.abs(a.x-x)+Math.abs(a.y-y);if(d<=radius)out.push(a);}
    return out;
  }

  /* can party see band: nearest member with LOS within sight range */
  function canSee(X,band){
    var px=X.x+0.5, py=X.y+0.5;
    for(var i=0;i<band.mons.length;i++){
      var m=band.mons[i];
      var mx=m.x!=null?m.x+0.5:band.x+0.5, my=m.y!=null?m.y+0.5:band.y+0.5;
      var d=Math.sqrt((mx-px)*(mx-px)+(my-py)*(my-py));
      if(d>9.5)continue;
      if(band.hidden&&!band.sprung)continue;
      if(los(px,py,mx,my,X))return{d:d,seen:true};
    }
    return null;
  }

  /* does band notice party? within 6.5 tiles w/ LOS, or hidden ambush at ~1.5 */
  function notices(X,band){
    var px=X.x+0.5, py=X.y+0.5;
    if(band.hidden&&!band.sprung){
      // ambush springs at ~1.5 tiles
      var d=Math.sqrt((band.x+0.5-px)*(band.x+0.5-px)+(band.y+0.5-py)*(band.y+0.5-py));
      return d<=1.5;
    }
    var range=band.noticeRange||6.5;
    var d2=Math.sqrt((band.x+0.5-px)*(band.x+0.5-px)+(band.y+0.5-py)*(band.y+0.5-py));
    if(d2>range)return false;
    return los(px,py,band.x+0.5,band.y+0.5,X);
  }

  /* thief listening at adjacent door */
  function listenAtDoor(X,doorX,doorY){
    var thief=null;
    X.party.forEach(function(c){if(c.cls==='T'&&!c.dead&&(thief===null||R.thiefSkill(c,'hearNoise')>R.thiefSkill(thief,'hearNoise')))thief=c;});
    if(!thief)return null;
    var skill=R.thiefSkill(thief,'hearNoise');
    if(Math.random()*100>=skill)return null;
    // find band just beyond door
    var bands=bandsNear(X,doorX,doorY,3);
    for(var i=0;i<bands.length;i++){
      var b=bands[i];
      if(Math.abs(b.x-doorX)+Math.abs(b.y-doorY)<=2&&!b.hidden){
        return{thief:thief,band:b};
      }
    }
    return null;
  }

  /* movement blocked by band? returns band if tile occupied */
  function blocksMove(X,nx,ny){
    var a=anchorAt(X,nx,ny);
    if(a)return a;
    // also block tiles adjacent-occupied by band members (approx: anchor tile only)
    return null;
  }

  /* surprise roll: returns {partySurprised, enemySurprised} */
  function surpriseRoll(X,band){
    var partyDie=1+Math.floor(Math.random()*6);
    var enemyDie=1+Math.floor(Math.random()*6);
    var partyBonus=0;
    // light armor elf/halfling +1, heard band +1, ranger -1 (easier to surprise? ranger helps party surprise enemies AND avoids being surprised)
    X.party.forEach(function(c){
      if(c.dead)return;
      var armor=c.eq&&c.eq.armor?DB.item(c.eq.armor):null;
      var light=!armor||(armor.wt==='l');
      if((c.race==='elf'||c.race==='halfelf'||c.race==='halfling')&&light)partyBonus++;
      if(c.cls==='R')partyBonus++;
    });
    var partySur=partyDie+Math.min(2,partyBonus);
    var enemySur=enemyDie;
    return{party:partySur<=2,enemy:enemySur<=2,partyRoll:partySur,enemyRoll:enemySur};
  }

  /* guards a chest? */
  function chestGuard(X,x,y){
    var bands=bandsNear(X,x,y,4);
    for(var i=0;i<bands.length;i++){
      var b=bands[i];
      if(canSee(X,b)||Math.abs(b.x-x)+Math.abs(b.y-y)<=2)return b;
    }
    return null;
  }

  return{build:build,clear:clear,rollBand:rollBand,los:los,opaque:opaque,walkable:walkable,
    anchorAt:anchorAt,bandsNear:bandsNear,canSee:canSee,notices:notices,listenAtDoor:listenAtDoor,
    blocksMove:blocksMove,surpriseRoll:surpriseRoll,chestGuard:chestGuard};
})();
