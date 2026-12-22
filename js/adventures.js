/* adventures.js — seeded generated-adventure pipeline (50 modules).
   IDs adv<t>_<i>, codes T<t>-<ii>. Deterministic via Mulberry32 streams.
   Namespace: ADV. Populates DB registries and ADVENTURES. */
'use strict';
var ADVENTURES = {};
var ADV = (function(){

  function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

  /* ================= themes ================= */
  var THEMES = {
    vermin:{label:'Vermin',weak:['rat','giant_rat','centipede','beetle','snake','carrion'],mid:['spider','scorpion','ankheg','owlbear'],boss:['rust_monster','purple_worm','bulette'],place:[' Warren',' Nest',' Burrow',' Warren'],lair:'lair'},
    fungus:{label:'Fungal',weak:['violet_fungus','shrieker','giant_rat'],mid:['myconid','shrieker','owlbear'],boss:['violet_fungus','myconid'],place:[' Rot',' Bloom',' Mycelium',' Gloam'],lair:'fungus'},
    beasts:{label:'Beast',weak:['wolf','boar','goat','stag','giant_rat'],mid:['dire_wolf','boar','ape','owlbear','wolf2'],boss:['owlbear','bulette','purple_worm'],place:[' Den',' Range',' Warren',' Run'],lair:'den'},
    bandits:{label:'Bandit',weak:['bandit','thug','kobold','goblin'],mid:['thug','berserker','assassin','drow'],boss:['assassin','berserker','noble'],place:[' Camp',' Hideout',' Warren',' Redoubt'],lair:'camp'},
    goblinoid:{label:'Goblinoid',weak:['kobold','kobold_archer','goblin','goblin_archer'],mid:['hobgoblin','kobold_lord','goblin_sh','bugbear'],boss:['kobold_lord','ogre','hill_giant'],place:[' Warrens',' Hollow',' Delve',' Warrens'],lair:'warren'},
    swamp:{label:'Swamp',weak:['giant_rat','snake','bat','violet_fungus'],mid:['chuul','roper','shrieker','owlbear'],boss:['chuul','purple_worm','treant'],place:[' Mire',' Fen',' Bog',' Slough'],lair:'mire'},
    lycanthrope:{label:'Lycanthrope',weak:['wolf','dire_wolf','worg'],mid:['winter_wolf','dire_wolf','worg'],boss:['winter_wolf','dire_wolf','wraith'],place:[' Fang',' Pelt',' Moon',' Snarl'],lair:'lair'},
    undead:{label:'Undead',weak:['skeleton','zombie','shadow','skeletal'],mid:['ghoul','ghast','wight','specter','wraith'],boss:['lich','vampire','mummy','banshee'],place:[' Barrow',' Crypt',' Sepulcher',' Tomb'],lair:'crypt'},
    menagerie:{label:'Menagerie',weak:['boar','goat','stag','giant_rat'],mid:['ape','owlbear','rhino','croc'],boss:['owlbear','elephant','purple_worm'],place:[' Menagerie',' Preserve',' Pound',' Park'],lair:'cage'},
    wizard:{label:'Wizard',weak:['imp','quasit','satyr','cult_acolyte'],mid:['cult_magus','mage','medusa','displacer_beast'],boss:['medusa','mage','lich'],place:[' Spire',' Labyrinth',' Sanctum',' Study'],lair:'sanctum'},
    giants:{label:'Giant',weak:['ogre','hill_giant','bugbear'],mid:['hill_giant','ogre_mage','frost_giant'],boss:['cloud_giant','titan','storm_giant'],place:[' Crag',' Reach',' Crag',' Crag'],lair:'crag'},
    demons:{label:'Demon',weak:['imp','quasit','satyr','vrock'],mid:['hezrou','marilith','nalfeshnee','glabrezu'],boss:['balor','glabrezu','vrock'],place:[' Rift',' Pit',' Abyss',' Maw'],lair:'rift'},
    dragon:{label:'Dragon',weak:['wyvern','kobold','goblin'],mid:['wyvern','young_dragon','harpy'],boss:['young_dragon','adult_black','adult_green'],place:[' Roost',' Crag',' Roost',' Crag'],lair:'roost'},
    underdark:{label:'Underdark',weak:['kobold','goblin','darkling'],mid:['drow','cult_magus','rust_monster'],boss:['mind_flayer','beholder','drow'],place:[' Delve',' Hollow',' Depths',' Deep'],lair:'delve'},
    devils:{label:'Devil',weak:['imp','quasit','satyr'],mid:['bulezau','lemure','barbed'],boss:['marilith','vrock','balor'],place:[' Bastion',' Hell',' Pits',' Warrens'],lair:'bastion'},
    elemental:{label:'Elemental',weak:['air_elem','shrieker','snake'],mid:['ice_elem','magma','water_elem','remorhaz'],boss:['magma','phoenix','earth_elem'],place:[' Scar',' Vent',' Scar',' Scar'],lair:'vent'},
    frozen:{label:'Frozen',weak:['winter_wolf','dire_wolf','remorhaz'],mid:['winter_wolf','remorhaz','white_dragon_y'],boss:['white_dragon_y','remorhaz','bulette'],place:[' Glacier',' Frost',' Rime',' Hush'],lair:'glacier'}
  };
  // extra monster ids used only in generator pools
  DB.MONSTERS['myconid']=Object.assign({},DB.MONSTERS['violet_fungus'],{name:'Myconid',hd:'3.5',ac:7,mv:6,thac0:17,atk:['1d8'],xp:30,tags:['plant','fungus'],size:'L'});
  DB.MONSTERS['mage']=Object.assign({},DB.MONSTERS['cult_magus'],{name:'Mage',hd:'5.5',ac:5,mv:12,thac0:15,atk:['1d4'],xp:120,tags:['humanoid','mage'],caster:5,list:'mage'});
  DB.MONSTERS['darkling']=Object.assign({},DB.MONSTERS['kobold'],{name:'Darkling',hd:'1.5',ac:6,mv:9,thac0:17,atk:['1d6'],xp:12,tags:['humanoid','darkling']});
  DB.MONSTERS['lemure']=Object.assign({},DB.MONSTERS['imp'],{name:'Lemma',hd:'1.5',ac:4,mv:6,thac0:18,atk:['1d4'],xp:15,tags:['fiend','devil']});
  DB.MONSTERS['barbed']=Object.assign({},DB.MONSTERS['quasit'],{name:'Barbed Devil',hd:'4.5',ac:1,mv:12,thac0:16,atk:['1d8','1d4'],xp:80,tags:['fiend','devil']});
  DB.MONSTERS['white_dragon_y']=Object.assign({},DB.MONSTERS['young_white'],{name:'Young White Dragon'});

  var BANDS = {
    1:{lvls:[1,4],sizes:['small','small','small','small','medium','medium','medium','large','large','huge'],diff:[1,1,1,2,2,2,3,3,4,4],theme:{
      small:['vermin','fungus','beasts','bandits'],medium:['goblinoid','swamp','lycanthrope'],large:['undead','goblinoid'],huge:['undead']}},
    2:{lvls:[5,8],sizes:['small','small','small','small','medium','medium','medium','large','large','huge'],diff:[2,2,2,3,3,3,4,4,4,4],theme:{
      small:['vermin','beasts','menagerie','wizard'],medium:['lycanthrope','swamp','frozen'],large:['giants','demons'],huge:['dragon']}},
    3:{lvls:[9,12],sizes:['small','small','small','small','medium','medium','medium','large','large','huge'],diff:[2,3,3,4,4,4,4,4,4,4],theme:{
      small:['beasts','swamp','elemental','menagerie'],medium:['underdark','devils','giants'],large:['undead','dragon'],huge:['demons']}},
    4:{lvls:[13,16],sizes:['small','small','small','small','medium','medium','medium','large','large','huge'],diff:[3,3,4,4,4,4,4,4,4,4],theme:{
      small:['beasts','elemental','menagerie','frozen'],medium:['wizard','underdark','demons'],large:['giants','devils'],huge:['dragon']}},
    5:{lvls:[17,20],sizes:['small','small','small','small','medium','medium','medium','large','large','huge'],diff:[3,4,4,4,4,4,4,4,4,4],theme:{
      small:['giants','underdark','dragon','wizard'],medium:['demons','devils','undead'],large:['giants','dragon'],huge:['undead']}}
  };
  var SIZE_INFO={small:{floors:1,hours:'one hour',idx:1},medium:{floors:2,hours:'two hours',idx:2},large:{floors:3,hours:'three to four hours',idx:3},huge:{floors:5,hours:'six or more hours',idx:4}};
  var NAMES_A=['Othys','Vorath','Keth','Morvane','Ashkar','Threnody','Vhalis','Cinder','Mirelle','Thornax','Grizzle','Nyx','Rathul','Zel','Obsidia','Fenwick','Harrow','Vey','Duskmere','Calder'];
  var NAMES_B=['the Many-Legged','of the Ash','the Pale','Ironjaw','the Unquiet','of Crows','the Hollow','Star-Eater','the Unblinking','of the Mire','the Grim','Ashborn','the Unmourned','Doomsayer','the Hollow-Tongued'];
  var PLACES=['Crowstead','Greyhollow','Barrowfell','Mistmere','Thornwick','Emberfell','Coldharrow','Ravenmoor','Duskwater','Ironholt','Fenwick','Ashford','Greywater','Stonebarrow','Wyrmrest','Mothdale'];
  var GIVERS=['Magister','Reeve','Thane','Captain','Warden','Mother','Brother','Sister','Elder','Marshal'];
  var TRAINERS=['Magister Elian','Dunmore','Watch-Captain Sera','Old Bramm','Sister Anneliese','Marshal Voss','Magistra Quill','Sergeant Hale'];

  /* ================= dungeon floor generator ================= */
  function genFloor(seed, lvl, theme, floorIdx, totalFloors){
    var rng=mulberry32(seed);
    var W=25,H=19;
    var g=[]; for(var y=0;y<H;y++){var r=[];for(var x=0;x<W;x++)r.push('#');g.push(r);}
    // 4x3 room slots
    var slots=[];
    for(var sy=0;sy<3;sy++)for(var sx=0;sx<4;sx++){
      var rx=2+sx*5+Math.floor(rng()*2), ry=2+sy*5+Math.floor(rng()*1);
      var rw=3+Math.floor(rng()*2), rh=3+Math.floor(rng()*1);
      slots.push({x:rx,y:ry,w:rw,h:rh,cx:rx+Math.floor(rw/2),cy:ry+Math.floor(rh/2)});
    }
    // pick 3-5 rooms via randomized DFS on slot grid (4x3 adjacency)
    var idx=[]; for(var i=0;i<12;i++) idx.push(i);
    // shuffle
    for(var i2=idx.length-1;i2>0;i2--){var j=Math.floor(rng()*(i2+1));var t=idx[i2];idx[i2]=idx[j];idx[j]=t;}
    var roomIdx=idx.slice(0,3+Math.floor(rng()*3)); // 3-5 rooms
    var rooms=roomIdx.map(function(i){return slots[i];});
    rooms.forEach(function(r){ for(var y=r.y;y<r.y+r.h;y++)for(var x=r.x;x<r.x+r.w;x++) g[y][x]='.'; });
    // corridors: connect rooms by walking distance order via L paths between centers
    // sort rooms by distance from first
    function dist(a,b){return Math.abs(a.cx-b.cx)+Math.abs(a.cy-b.cy);}
    var order=rooms.slice().sort(function(a,b){return dist(rooms[0],a)-dist(rooms[0],b);});
    var corridors=[];
    for(var k=1;k<order.length;k++){
      var a=order[k-1],c=order[k];
      var x=a.cx,y=a.cy;
      var path=[];
      // horizontal then vertical with jitter
      var horizFirst=rng()<0.5;
      function step(tx,ty){ while(x!==tx){path.push([x,y]);x+=Math.sign(tx-x);} while(y!==ty){path.push([x,y]);y+=Math.sign(ty-y);} path.push([x,y]); }
      if(horizFirst){ while(x!==c.cx){path.push([x,y]);x+=Math.sign(c.cx-x);} while(y!==c.cy){path.push([x,y]);y+=Math.sign(c.cy-y);} }
      else { while(y!==c.cy){path.push([x,y]);y+=Math.sign(c.cy-y);} while(x!==c.cx){path.push([x,y]);x+=Math.sign(c.cx-x);} }
      path.push([x,y]);
      corridors.push(path);
      // carve
      path.forEach(function(p){ if(p[0]>0&&p[0]<W-1&&p[1]>0&&p[1]<H-1&&g[p[1]][p[0]]==='#') g[p[1]][p[0]]='.'; });
    }
    // occasional loop
    if(rooms.length>3&&rng()<0.6){
      var a=rooms[0],c=rooms[rooms.length-1]; var x=a.cx,y=a.cy;
      while(x!==c.cx){ if(g[y]&&g[y][x]==='#')g[y][x]='.'; x+=Math.sign(c.cx-x);}
      while(y!==c.cy){ if(g[y]&&g[y][x]==='#')g[y][x]='.'; y+=Math.sign(c.cy-y);}
    }
    // flood test: ensure all rooms connected
    function walkable(ch){return ch!== '#'&&ch!=='^';}
    var seen={}; var q=[[order[0].cx,order[0].cy]]; seen[order[0].cy+'_'+order[0].cx]=1;
    while(q.length){var p=q.pop();[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=p[0]+d[0],ny=p[1]+d[1];if(nx<0||ny<0||nx>=W||ny>=H)return;var k=ny+'_'+nx;if(seen[k])return;if(!walkable(g[ny][nx]))return;seen[k]=1;q.push([nx,ny]);});}
    var connected=rooms.every(function(r){return seen[r.cy+'_'+r.cx];});
    if(!connected){ // retry once with simpler layout
      return genFloor(seed+7,lvl,theme,floorIdx,totalFloors);
    }
    // stairs: '<' in first room, '>' in farthest room
    var far=order[order.length-1];
    g[order[0].cy][order[0].cx]='<';
    g[far.cy][far.cx]='>';
    // doors at room mouths: place 'D' on corridor cells adjacent to room cells
    var doorSpots=[];
    for(var y2=1;y2<H-1;y2++)for(var x2=1;x2<W-1;x2++){
      if(g[y2][x2]!=='.')continue;
      var selfInside=rooms.some(function(r){return x2>=r.x&&x2<r.x+r.w&&y2>=r.y&&y2<r.y+r.h;});
      if(selfInside)continue;
      var nearRoom=false;
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){
        var nx=x2+d[0],ny=y2+d[1];
        if(nx<0||ny<0||nx>=W||ny>=H)return;
        var inside=rooms.some(function(r){return nx>=r.x&&nx<r.x+r.w&&ny>=r.y&&ny<r.y+r.h;});
        if(inside) nearRoom=true;
      });
      if(nearRoom) doorSpots.push([x2,y2]);
    }
    // choose up to ~6 doors spaced apart
    doorSpots.sort(function(){return rng()-0.5;});
    var placed=0, last=null;
    doorSpots.forEach(function(p){
      if(placed>=6)return;
      if(last&&Math.abs(p[0]-last[0])+Math.abs(p[1]-last[1])<3)return;
      g[p[1]][p[0]]='D'; placed++; last=p;
    });
    // traps 2-3 in corridors away from stairs
    var traps=[];
    var trapTypes=['pit','dart','needle','gas','fire'];
    var tries=0;
    while(traps.length<2+Math.floor(rng()*2)&&tries<200){
      tries++;
      var tx=1+Math.floor(rng()*(W-2)), ty=1+Math.floor(rng()*(H-2));
      if(g[ty][tx]!=='.')continue;
      if(Math.abs(tx-order[0].cx)+Math.abs(ty-order[0].cy)<4)continue;
      if(Math.abs(tx-far.cx)+Math.abs(ty-far.cy)<4)continue;
      traps.push({x:tx,y:ty,type:trapTypes[Math.floor(rng()*trapTypes.length)]});
      g[ty][tx]='.'; // traps stored in map.traps, cell stays floor
    }
    // secret alcove 1-3: pick corridor dead-end, add 'S' + small room behind
    var secrets=[];
    var sCount=1+Math.floor(rng()*2);
    for(var s=0;s<sCount;s++){
      // find corridor cell with wall on one side
      var cand=[];
      for(var y3=1;y3<H-1;y3++)for(var x3=1;x3<W-1;x3++){
        if(g[y3][x3]!=='.')continue;
        var dirs=[[1,0],[-1,0],[0,1],[0,-1]];
        for(var di=0;di<4;di++){var d=dirs[di];var nx=x3+d[0],ny=y3+d[1];
          if(nx<1||ny<1||nx>=W-1||ny>=H-1)continue;
          if(g[ny][nx]!=='#')continue;
          // check beyond is wall too (alcove space)
          var bx=nx+d[0],by=ny+d[1];
          if(bx<1||by<1||bx>=W-1||by>=H-1)continue;
          if(g[by][bx]==='#'){
            // carve 2x2 alcove
            g[ny][nx]='S'; g[by][bx]='.'; g[by][nx]='.';
            if(d[0]!==0) g[by][nx+ (d[0]>0?0:0)]='.';
            secrets.push({x:nx,y:ny});
            cand.push(1); break;
          }
        }
        if(cand.length)break;
      }
      if(!cand.length)break;
    }
    return {grid:g.map(function(r){return r.join('');}),rooms:rooms,order:order,traps:traps,secrets:secrets,rng:rng,W:W,H:H};
  }

  /* ================= names ================= */
  function genName(rng){
    return NAMES_A[Math.floor(rng()*NAMES_A.length)]+' '+NAMES_B[Math.floor(rng()*NAMES_B.length)];
  }
  function genPlace(rng){ return PLACES[Math.floor(rng()*PLACES.length)]; }
  function genVillager(rng){ return GIVERS[Math.floor(rng()*GIVERS.length)]+' '+['Aldous','Bramm','Elian','Hale','Quill','Voss','Sera','Maren','Tobin','Wren'][Math.floor(rng()*10)]; }

  /* ================= encounter tables per theme ================= */
  function encTable(theme,lvl,rng){
    var th=THEMES[theme]||THEMES.beasts;
    var pool=[];
    th.weak.concat(th.mid).forEach(function(id){ pool.push(id); });
    // dedupe
    pool=[].concat(new Set(pool));
    var n=1+Math.floor(rng()*Math.min(3,1+Math.floor(lvl/4)));
    var mons=[];
    for(var i=0;i<n;i++){
      var id=pool[Math.floor(rng()*pool.length)];
      var cnt=1+Math.floor(rng()*3);
      mons.push([id,cnt]);
    }
    return mons;
  }

  /* ================= dungeon map assembly ================= */
  function buildDungeon(id,name,floors,lvl,theme,seed){
    var maps=[];
    for(var f=0;f<floors;f++){
      var fl=genFloor(seed+f*131,lvl,theme,f,floors);
      var mid=id+'_f'+(f+1);
      var ev={};
      var letters='abcdefghijklmnopqrstuvwxyz';
      var li=0;
      // set encounters: leaders on distant rooms
      var budget = lvl<=8? Math.round(2.4*lvl) : Math.round(19.2+1.7*(lvl-8));
      var encCount = Math.max(2, Math.min(6, Math.floor(budget/6)));
      // place encounters in rooms (not first/last)
      var roomPool=fl.order.slice(1,-1);
      var used={};
      for(var e=0;e<encCount&&li<letters.length;e++){
        var room=roomPool[Math.floor(rng()*roomPool.length)];
        if(!room)break;
        var rx=room.x+1+Math.floor(rng()*(room.w-2)), ry=room.y+1+Math.floor(rng()*(room.h-2));
        if(fl.grid[ry][rx]!==' .'){}
        if(fl.grid[ry]&&fl.grid[ry][rx]!=='.')continue;
        var ch=letters[li++];
        fl.grid[ry]=fl.grid[ry].substr(0,rx)+ch+fl.grid[ry].substr(rx+1);
        var th=THEMES[theme]||THEMES.beasts;
        var allPool=th.weak.concat(th.mid);
        var n2=1+Math.floor(rng()*3);
        var m1=allPool[Math.floor(rng()*allPool.length)];
        var m2=rng()<0.5?allPool[Math.floor(rng()*allPool.length)]:null;
        var mons=[[m1,n2]]; if(m2)mons.push([m2,1+Math.floor(rng()*2)]);
        ev[ch]={x:rx,y:ry,enc:{mons:mons,text:'Monsters contest the '+(f===0?'entrance halls':'deeper vaults')+'.'}};
        used[ch]=1;
      }
      // floor boss on last room of each floor (main deed)
      var bossRoom=fl.order[fl.order.length-1];
      if(bossRoom&&li<letters.length){
        var bx=bossRoom.x+Math.floor(bossRoom.w/2), by=bossRoom.y+Math.floor(bossRoom.h/2);
        if(fl.grid[by]&&fl.grid[by][bx]==='>'){by=bossRoom.y+1;bx=bossRoom.x+1;}
        var ch=letters[li++];
        fl.grid[by]=fl.grid[by].substr(0,bx)+ch+fl.grid[by].substr(bx+1);
        ev[ch]={x:bx,y:by,enc:{mons:encTable(theme,lvl,rng),text:'The guardian of this floor bars the way.',arena:true},deed:'floor'+(f+1)};
      }
      // chests
      var chestN=1+Math.floor(rng()*2);
      for(var c=0;c<chestN&&li<letters.length;c++){
        var room=fl.order[Math.floor(rng()*fl.order.length)];
        var cx=room.x+Math.floor(rng()*room.w), cy=room.y+Math.floor(rng()*room.h);
        if(fl.grid[cy]&&fl.grid[cy][cx]!=='.')continue;
        var ch=letters[li++];
        fl.grid[cy]=fl.grid[cy].substr(0,cx)+ch+fl.grid[cy].substr(cx+1);
        var kind=rng()<0.4?'cache':'chest';
        ev[ch]={x:cx,y:cy,chest:{text:'A strongbox of the deep.',gold:null,items:[],kind:kind}};
      }
      var mid2=id+'_f'+(f+1);
      var mapDef={
        name:name+' — Level '+(f+1), grid:fl.grid.slice(),
        wall:'#',floor:'.',start:{x:fl.order[0].cx,y:fl.order[0].cy,dir:1},
        links:{}, traps:fl.traps, ev:ev, secrets:fl.secrets,
        wander:[].concat.apply([],(THEMES[theme]||THEMES.beasts).weak.map(function(m){return [[m,'1d3',14]];})),
        generated:true, lvl:lvl
      };
      maps.push(mapDef);
      DB.addMap(mid2,mapDef);
    }
    // link floors using actual stair coordinates scanned from each grid
    function stairPos(map,ch){
      for(var y=0;y<map.grid.length;y++){var i=map.grid[y].indexOf(ch);if(i>=0)return{x:i,y:y};}
      return null;
    }
    function nearFloor(map,x,y){
      var dirs=[[1,0],[-1,0],[0,1],[0,-1]];
      for(var i=0;i<4;i++){var nx=x+dirs[i][0],ny=y+dirs[i][1];
        if(ny>=0&&ny<map.grid.length&&nx>=0&&nx<map.grid[0].length&&map.grid[ny][nx]==='.')return{x:nx,y:ny,dir:i};}
      return{x:x,y:y,dir:1};
    }
    var wildMap=DB.map(id+'_wild');
    var siteD=wildMap&&wildMap.sites&&wildMap.sites['D'];
    for(var f2=0;f2<floors;f2++){
      var m=DB.map(id+'_f'+(f2+1));
      var up=stairPos(m,'>'), dn=stairPos(m,'<');
      if(f2===0){
        if(up&&siteD) m.links['>']={map:id+'_wild',x:siteD.x,y:siteD.y};
      } else {
        var prev=DB.map(id+'_f'+f2), pDn=prev&&stairPos(prev,'<');
        if(up&&pDn) m.links['>']=Object.assign({map:id+'_f'+f2},nearFloor(prev,pDn.x,pDn.y));
      }
      if(f2<floors-1){
        var nxt=DB.map(id+'_f'+(f2+2)), nUp=nxt&&stairPos(nxt,'>');
        if(dn&&nUp) m.links['<']=Object.assign({map:id+'_f'+(f2+2)},nearFloor(nxt,nUp.x,nUp.y));
      }
    }
    return maps;
  }

  /* ================= hub & wild generation ================= */
  function buildHub(id,name,band,lvl,seed){
    // template village: Thornwick-like for band1, Coldharrow-like otherwise
    var b=DB.mb(band===1?19:23,band===1?15:17,',');
    b.border('#');
    var W=b.w,H=b.h;
    var cx=Math.floor(W/2);
    // hall
    b.rect(1,1,5,3,'H').put(3,3,'1');
    // inn
    b.rect(W-6,1,5,3,'H').put(W-4,3,'2');
    // shop
    b.rect(1,H-4,5,3,'H').put(3,H-1,'3');
    // temple
    b.rect(W-6,H-4,5,3,'H').put(W-4,H-1,'4');
    // train
    b.rect(Math.floor(W/2)-1,Math.floor(H/2)-1,3,3,'H').put(cx,Math.floor(H/2)+1,'5');
    // streets
    b.col(cx,3,H-1,'.'); b.row(Math.floor(H/2),1,W-2,'.');
    b.put(cx,H-1,'G');
    var shopKind = band<=2?'shop_general':(band%2?'shop_armory':'shop_apoth');
    DB.addMap(id+'_hub',{
      name:name,grid:b.done(),wall:'#',floor:',',outdoor:true,safe:true,
      locs:{'1':'hall','2':'inn','3':shopKind,'4':'shrine','5':'train'},
      start:{x:cx,y:H-2,dir:0},
      gate:{to:id+'_wild',x:cx,y:1},
      ev:{a:{x:cx-2,y:Math.floor(H/2),text:'A notice board lists commissions for the '+name+'.'}},
      wander:[],generated:true,lvl:lvl
    });
    return id+'_hub';
  }

  function buildWild(id,name,band,lvl,seed,theme,size){
    var w=28+Math.floor(seed%12), h=20+Math.floor((seed*7)%6);
    var rng=mulberry32(seed);
    var b=DB.mb(w,h,'.'); b.border('^');
    // scatter
    var nf=Math.floor(w*h*0.09), nn=Math.floor(w*h*0.06), np=Math.floor(w*h*0.03);
    for(var i=0;i<nf;i++)b.put(2+Math.floor(rng()*(w-4)),2+Math.floor(rng()*(h-4)),'T');
    for(var i=0;i<nn;i++)b.put(2+Math.floor(rng()*(w-4)),2+Math.floor(rng()*(h-4)),'n');
    for(var i=0;i<np;i++)b.put(2+Math.floor(rng()*(w-4)),2+Math.floor(rng()*(h-4)),'%');
    // river
    var rx=Math.floor(w*0.6);
    for(var y=1;y<h-1;y++){rx+=(rng()<0.5?1:-1);rx=Math.max(2,Math.min(w-3,rx));b.put(rx,y,'~');}
    // roads: home north to south exit + dungeon site
    var dx=4+Math.floor(rng()*(w-8)), dy=4+Math.floor(rng()*(h-8));
    roadBetween(b,rng,w-1? Math.floor(w/2):w/2,2,Math.floor(w/2),h-2);
    roadBetween(b,rng,Math.floor(w/2),Math.floor(h/2),dx,dy);
    function roadBetween(b,rng,x0,y0,x1,y1){
      var x=x0,y=y0;
      while(x!==x1){b.put(x,y,'=');x+=Math.sign(x1-x);}
      while(y!==y1){b.put(x,y,'=');y+=Math.sign(y1-y);}
      b.put(x1,y1,'=');
    }
    // bridges: '=' over '~' near crossings — find '~' cells adjacent to '=' and mark '+'
    for(var y2=1;y2<h-1;y2++)for(var x2=1;x2<w-1;x2++){
      if(b.g[y2][x2]==='~'){
        var nearRoad=[[1,0],[-1,0],[0,1],[0,-1]].some(function(d){return b.g[y2+d[1]]&&b.g[y2+d[1]][x2+d[0]]==='=';});
        if(nearRoad)b.put(x2,y2,'+');
      }
    }
    // sites
    var th=THEMES[theme]||THEMES.beasts;
    var sites={
      'H':{name:name,icon:'city',home:true,pos:{x:Math.floor(w/2),y:2}},
      'D':{name:'The '+genPlace(rng)+th.place[Math.floor(rng()*th.place.length)],icon:'dungeon',enter:{map:id+'_f1',x:3,y:3},pos:{x:dx,y:dy}},
      'X':{name:'Shrine of the '+genPlace(rng),icon:'shrine',holy:{text:'A wayside shrine. The faithful leave coins.',xp:10+lvl},pos:{x:3+Math.floor(rng()*(w-6)),y:3+Math.floor(rng()*(h-6))}},
      'Y':{name:"Hermit's Hollow",icon:'house',heal:{heal:true,cooldown:7,text:'A hermit brews tea and salves.'},pos:{x:3+Math.floor(rng()*(w-6)),y:3+Math.floor(rng()*(h-6))}}
    };
    // lairs 2-4
    var lairN=2+Math.floor(rng()*3);
    var usedChars=['H','D','X','Y','Z'];
    var avail='ABCDEFGH'.split('').filter(function(c){return usedChars.indexOf(c)<0;});
    for(var l=0;l<lairN&&l<avail.length;l++){
      var ch=avail[l];
      var lx=3+Math.floor(rng()*(w-6)),ly=3+Math.floor(rng()*(h-6));
      sites[ch]={name:genPlace(rng)+th.place[Math.floor(rng()*th.place.length)],icon:'lair',
        fight:{enc:encTable(theme,lvl,rng),text:'A '+th.label.toLowerCase()+' lair!',gold:null,kind:'lair'},
        after:{text:'The lair is cleared.'},pos:{x:lx,y:ly}};
    }
    // hamlet for medium+ sizes
    if(size==='medium'||size==='large'||size==='huge'){
      sites['Z']={name:genPlace(rng)+' Hamlet',icon:'hamlet',hamlet:{beds:1,shop:'shop_general',text:'A wayside hamlet. Beds are cheap, gossip cheaper.'},pos:{x:3+Math.floor(rng()*(w-6)),y:3+Math.floor(rng()*(h-6))}};
    }
    // ensure reachability: BFS from home over passable
    function passable(ch){return ch!== '^'&&ch!=='~'&&ch!=='T'&&ch!=='n'&&ch!=='%';}
    // place sites on passable
    Object.keys(sites).forEach(function(ch){var s=sites[ch];var p=s.pos||{x:Math.floor(w/2),y:2};
      // find nearest passable
      var best=null,bd=1e9;
      for(var yy=1;yy<h-1;yy++)for(var xx=1;xx<w-1;xx++){if(!passable(b.g[yy][xx]))continue;var d=Math.abs(xx-p.x)+Math.abs(yy-p.y);if(d<bd){bd=d;best={x:xx,y:yy};}}
      if(best){b.put(best.x,best.y,'.');s.x=best.x;s.y=best.y;b.put(best.x,best.y,ch);}
    });
    var enc=[].concat.apply([],(th.weak.concat(th.mid)).map(function(m){return [[m,'1d3',5]];}));
    DB.addMap(id+'_wild',{
      name:name+' Wilds',grid:b.done(),wall:'^',floor:'.',overland:true,
      sites:sites,enc:[{table:enc}],encRate:1.0+band*0.05,
      colors:{grass:'#3d5a2e',forest:'#2c4a24',hill:'#5a5236',fen:'#4a5a44',road:'#8a7a55',river:'#2a4a6a',mountain:'#6a6a72'},
      rumors:[],travellers:['peddler','hunter'],generated:true
    });
    return id+'_wild';
  }

  /* ================= quests for generated ================= */
  function buildQuests(id,tier,size,lvl,theme,rng,seed){
    var th=THEMES[theme]||THEMES.beasts;
    var quests=[];
    var n=size==='huge'?2:1;
    for(var i=0;i<n;i++){
      var qid=id+'_rq'+(i+1);
      var itemId=id+'_qi'+(i+1);
      var qname='Relic of '+genPlace(rng)+th.place[Math.floor(rng()*th.place.length)];
      DB.ITEMS[itemId]={id:itemId,n:qname,t:'q',pr:0,questItem:true};
      DB.QUESTS[qid]={
        mod:id,name:qname,lead:genVillager(rng),side:true,
        offer:'Something of value lies in the '+th.label.toLowerCase()+' depths. Bring me the '+qname+'.',
        goal:'Recover the '+qname+' from the dungeon.',
        done:'You brought it back safely. A fair trade.',
        gold:Math.round(100*Math.pow(lvl,1.3)/10)*10, xp:Math.round(30*lvl),
        needItem:itemId, needMap:id+'_f1', generated:true
      };
      quests.push(qid);
      // stash the quest item in a chest on a random floor (pre-generate contents)
      var floor=Math.floor(rng()*SIZE_INFO[size].floors);
      var map=DB.map(id+'_f'+(floor+1));
      if(map&&map.ev){
        // add chest with quest item + guard
        var letters='abcdefghijklmnopqrstuvwxyz';
        var usedL=Object.keys(map.ev);
        var ch=null;
        for(var li=0;li<letters.length;li++){if(usedL.indexOf(letters[li])<0){ch=letters[li];break;}}
        if(ch){
          // find a '.' cell
          var px=-1,py=-1;
          outer: for(var y=1;y<map.grid.length-1;y++)for(var x=1;x<map.grid[0].length-1;x++){
            if(map.grid[y][x]==='.'){px=x;py=y;break outer;}
          }
          if(px>=0){
            map.grid[py]=map.grid[py].substr(0,px)+ch+map.grid[py].substr(px+1);
            var thro=THEMES[theme]||THEMES.beasts;
            map.ev[ch]={x:px,y:py,chest:{text:'A hoard guarded by the deep ones.',gold:'2d6',items:[itemId],kind:'hoard',guardMons:[thro.mid[0],1+Math.floor(rng()*2)]},guarded:true};
          }
        }
      }
    }
    return quests;
  }

  /* ================= main generation ================= */
  var ALL=[];
  for(var t=1;t<=5;t++){
    var band=BANDS[t];
    var themesFlat=[];
    band.sizes.forEach(function(sz,i){themesFlat.push({size:sz,theme:band.theme[sz][i%band.theme[sz].length]});});
    for(var i=1;i<=10;i++){
      var spec=themesFlat[i-1];
      var id='adv'+t+'_'+i, code='T'+t+'-'+(i<10?'0'+i:''+i);
      var seed=7919*t+104729*i+31*spec.theme.length;
      var rng=mulberry32(seed);
      var lvl=band.lvls[0]; // band floor
      var place=genPlace(rng);
      var villain=genName(rng);
      var name=genName(rng);
      var giver=genVillager(rng);
      var trainer=['Magister','Dunmore','Captain','Warden','Elder','Marshal'][Math.floor(rng()*6)]+' '+['Elian','Bramm','Sera','Hale','Voss','Quill'][Math.floor(rng()*6)];
      var dSeed=seed+15485863, sSeed=seed+32452843;
      var floors=SIZE_INFO[spec.size].floors;
      var dungeonSeed=sSeed;
      var hub=buildHub(id,place,t,lvl,seed);
      var hubId=id+'_hub';
      var wild=buildWild(id,name,t,lvl,dSeed,spec.theme,spec.size);
      buildDungeon(id,name,floors,lvl,spec.theme,dungeonSeed);
      var quests=buildQuests(id,t,spec.size,lvl,spec.theme,mulberry32(seed+99),seed);
      var next=null;
      if(i<10) next='adv'+t+'_'+(i+1);
      else if(t<5) next='adv'+(t+1)+'_1';
      var maps=[hubId,wild]; for(var f=1;f<=floors;f++)maps.push(id+'_f'+f);
      var diff=band.diff[i-1];
      var startGold=Math.round(40*Math.pow(lvl,1.5)/10)*10;
      var adv={
        code:code,id:id,name:name+' '+THEMES[spec.theme].label,lvl:lvl,
        levels:[lvl,Math.min(20,lvl+band.lvls[1]-band.lvls[0])],diff:diff,size:spec.size,
        length:SIZE_INFO[spec.size].hours+' (about '+SIZE_INFO[spec.size].hours+')',
        hub:hubId,giver:giver,maps:maps,wild:wild,gold:startGold,next:next,
        quests:quests,side:[],final:(t===5&&i===10),
        names:{place:[place,name+' '+THEMES[spec.theme].label,'the '+THEMES[spec.theme].label.toLowerCase()+' depths'],giver:giver,trainer:trainer},
        rumors:[
          'They say '+villain+' waits at the bottom of '+place+'\'s '+THEMES[spec.theme].lair+'.',
          'The '+THEMES[spec.theme].label.toLowerCase()+' have grown bold since the old guardians fell.',
          giver+' pays for the '+THEMES[spec.theme].label.toLowerCase()+' dead.'
        ],
        blurb:'A '+THEMES[spec.theme].label.toLowerCase()+' terror haunts the wilds near '+place+'.',
        intro:giver+'\'s voice is tired. "'+name+' '+THEMES[spec.theme].label+' has taken root near '+place+'. Clear the depths, and '+place+' owes you.',
        hint:'The entrance lies in the wilds. Watch for '+THEMES[spec.theme].weak[0]+' on the roads.',
        victory:'The depths are silent. '+place+' lights a fire in your honor.',
        lose:'The '+THEMES[spec.theme].label.toLowerCase()+' keep their lair.',
        generated:true,tier:t,theme:spec.theme,
        counts:{areas:maps.length,setBattles:0,chests:0,commissions:quests.length}
      };
      ADVENTURES[id]=adv;
      ALL.push(id);
    }
  }

  // dungeon top-floor '>' links point at the wilds dungeon site (set in buildDungeon).

  return {ALL:ALL, THEMES:THEMES, BANDS:BANDS};
})();
