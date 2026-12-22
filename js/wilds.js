/* wilds.js — authored overland region maps, encounters, rumors, site behavior.
   Registers maps into DB.MAPS with overland:true. */
'use strict';
var WILDS = (function(){

  function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

  /* Terrain painter: fill base, scatter biomes, carve river & roads, border mountains. */
  function paint(w,h,seed,opts){
    opts=opts||{};
    var rng=mulberry32(seed), b=DB.mb(w,h,opts.base||'.');
    b.border('^');
    // scatter forest/hills/fen patches
    var kinds=opts.kinds||['T','n','%'];
    var counts=opts.counts||[Math.floor(w*h*0.10),Math.floor(w*h*0.07),Math.floor(w*h*0.03)];
    kinds.forEach(function(k,i){
      var c=counts[i]||0;
      for(var n=0;n<c;n++){
        var x=2+Math.floor(rng()*(w-4)), y=2+Math.floor(rng()*(h-4));
        var r=1+Math.floor(rng()*3);
        for(var j=0;j<r;j++)for(var i2=0;i2<r;i2++){
          var px=x+i2-1,py=y+j-1;
          if(px>0&&px<w-1&&py>0&&py<h-1&&b.g[py][px]===(opts.base||'.')) b.g[py][px]=k;
        }
      }
    });
    // river: winding vertical-ish from top to bottom
    if(opts.river!==false){
      var rx=Math.floor(w*0.55+rng()*w*0.15);
      for(var y=1;y<h-1;y++){
        rx += (rng()-0.5>0?1:0) + (rng()-0.75?-1:0);
        rx=Math.max(2,Math.min(w-3,rx));
        b.put(rx,y,'~'); if(rng()<0.4) b.put(rx+1,y,'~');
      }
      // bridges where roads cross (placed later)
    }
    return {b:b,rng:rng};
  }
  function road(b,rng,x0,y0,x1,y1){
    // L-shaped road with slight wander
    var x=x0,y=y0;
    while(x!==x1){ b.put(x,y,'='); x+=Math.sign(x1-x); if(rng()<0.15){ var yy=y+ (rng()<0.5?-1:1); if(yy>1&&yy<b.h-2) b.put(x,yy,'='); } }
    while(y!==y1){ b.put(x,y,'='); y+=Math.sign(y1-y); if(rng()<0.15){ var xx=x+(rng()<0.5?-1:1); if(xx>1&&xx<b.w-2) b.put(xx,y,'='); } }
    b.put(x1,y1,'=');
  }

  function region(id,name,w,h,seed,opts){
    var p=paint(w,h,seed,opts);
    var b=p.b, rng=p.rng;
    // border mountains already; ensure sites placed on '.'
    return {b:b,rng:rng,name:name,w:w,h:h,opts:opts};
  }

  function defineRegion(id,name,w,h,seed,opts,sites,enc,extra){
    var p=paint(w,h,seed,opts);
    var b=p.b;
    // clear site tiles to '.'
    Object.keys(sites).forEach(function(ch){
      var s=sites[ch]; var pos=s.pos||findSpot(b,s); 
      if(pos){ b.put(pos.x,pos.y,'.'); sites[ch].x=pos.x; sites[ch].y=pos.y; b.put(pos.x,pos.y,ch); }
    });
    DB.addMap(id,{
      name:name, grid:b.done(), wall:'^', floor:'.', overland:true,
      sites:sites, enc:enc||[], encRate:extra&&extra.encRate||1,
      colors:extra&&extra.colors||{grass:'#3d5a2e',forest:'#2c4a24',hill:'#5a5236',fen:'#4a5a44',road:'#8a7a55',river:'#2a4a6a',mountain:'#6a6a72'},
      rumors:extra&&extra.rumors||[], travellers:extra&&extra.travellers||[],
      blurb:extra&&extra.blurb||''
    });
    return DB.map(id);
  }
  function findSpot(b,s){
    // find a '.' tile nearest requested pos or center-ish
    var tx=s.x!=null?s.x:Math.floor(b.w/2), ty=s.y!=null?s.y:Math.floor(b.h/2);
    var best=null,bd=1e9;
    for(var y=1;y<b.h-1;y++)for(var x=1;x<b.w-1;x++){
      if(b.g[y][x]!=='.')continue;
      var d=Math.abs(x-tx)+Math.abs(y-ty);
      if(d<bd){bd=d;best={x:x,y:y};}
    }
    return best;
  }

  /* ================= thorn_wild (Thornwick Vale) 30×20 ================= */
  (function(){
    var seed=1013;
    var sites={
      'H':{name:'Thornwick',icon:'village',home:true,pos:{x:15,y:3}},
      'K':{name:'Kobold Lookout',icon:'tower',fight:{enc:[['kobold',3,'kobold_archer',1]],text:'Kobolds man a watch-post.'},pos:{x:24,y:9}},
      'W':{name:'Wolf Den',icon:'cave',fight:{enc:[['wolf',3]],text:'Wolves burst from the den!'},pos:{x:7,y:13}},
      'O':{name:"Ott's Farm",icon:'house',hamlet:{beds:1,shop:'shop_village',text:"Ott's farm. He trades honestly and sleeps cheaply."},pos:{x:10,y:6}},
      'S':{name:"Wayfarer's Stone",icon:'stone',text:'A leaning standing stone. Travelers scratch their names into it.',xp:5,pos:{x:20,y:14}},
      'C':{name:"Mother Brina's Croft",icon:'shrine',holy:{text:'Mother Brina blesses all who rest here.',xp:10},pos:{x:5,y:8}},
      'R':{name:'River Road',icon:'road',road:true,pos:{x:15,y:10}}
    };
    var enc=[
      [['giant_rat','1d3'],5], [['centipede','1d4'],4], [['kobold','1d3'],6],
      [['wolf','1d3'],6], [['goblin','1d4'],4], [['spider','1d3'],3],
      [['bandit','1d2'],3], [['boar','1d2'],4]
    ];
    defineRegion('thorn_wild','Thornwick Vale',30,20,seed,{kinds:['T','n'],counts:[18,10],base:'.',river:true},sites,
      {table:enc,nightMul:1.4},
      {rumors:DB.RUMORS.thornwick,travellers:['peddler','pilgrim'],blurb:'Rolling farmland and light woods around Thornwick.'});
  })();

  /* ================= wild (The Emberwild) 48×32 ================= */
  (function(){
    var sites={
      'H':{name:'Emberfall',icon:'city',home:true,pos:{x:24,y:4}},
      'M':{name:'Millbrook',icon:'hamlet',hamlet:{beds:1,shop:'shop_general',text:'A mill village. The wheel still turns.'},pos:{x:10,y:10}},
      'T':{name:'Bloodmane Watchtower',icon:'tower',enter:{map:'tower',x:9,y:2},pos:{x:38,y:8}},
      'B':{name:'Brigand Camp',icon:'tent',fight:{enc:[['bandit',4,'thug',1]],text:'Bandits boil their catch.',gold:'3d6'},after:{text:'The camp is a smoking ruin.'},pos:{x:14,y:20}},
      'E':{name:"Hermit's Cottage",icon:'house',heal:{text:'The hermit sets your wounds. Once a week, he asks.',heal:true,cooldown:7},pos:{x:36,y:22}},
      'D':{name:'Dawnstones',icon:'stone',holy:{text:'Old dawn-marked stones hum faintly.',xp:15},pos:{x:30,y:15}},
      'P':{name:'Spider Hollow',icon:'cave',fight:{enc:[['spider',4],['wolf',1]],text:'Webs and fangs.'},pos:{x:20,y:26}},
      'F':{name:'Hask Farmstead',icon:'house',hamlet:{beds:1,text:"The Hask farm. Tamsin\'s ribbon still hangs by the door."},pos:{x:42,y:16}},
      'N':{name:'Drowned Chapel',icon:'shrine',holy:{text:'A drowned chapel. The font never dries.',xp:20},pos:{x:16,y:6}},
      'G':{name:'Greywater Pass',icon:'mountain',text:'A steep pass of grey stone. Not a road — a landmark.',pos:{x:8,y:16}},
      'A':{name:'Abbey of the Dawn',icon:'abbey',enter:{map:'crypt1',x:12,y:2},pos:{x:33,y:25}}
    };
    var enc=[
      [['goblin','1d4'],6], [['hobgoblin','1d3'],4], [['wolf','1d4'],6],
      [['spider','1d4'],4], [['bandit','1d4'],5], [['thug','1d2'],3],
      [['gnoll','1d3'],4], [['boar','1d3'],3], [['owlbear','1'],2]
    ];
    defineRegion('wild','The Emberwild',48,32,2027,{kinds:['T','T','n','%'],counts:[30,14,16,8],base:'.',river:true},sites,
      {table:enc,nightMul:1.5,rate:1.1},
      {rumors:DB.RUMORS.town,travellers:['peddler','pilgrim','guard'],blurb:'A vast old forest wrapping Emberfall.'});
  })();

  /* ================= cold_wild (Harrow Hills) 36×24 ================= */
  (function(){
    var sites={
      'H':{name:'Coldharrow',icon:'city',home:true,pos:{x:18,y:3}},
      'V':{name:'Vellen',icon:'hamlet',hamlet:{beds:1,shop:'shop_general',text:'A hill village of sheep and slate.'},pos:{x:8,y:9}},
      'S':{name:'Bugbear Stockade',icon:'fort',fight:{enc:[['bugbear',4],['hobgoblin',2]],text:'Bugbears in a stolen stockade.'},pos:{x:28,y:8}},
      'O':{name:'Ogre Cave',icon:'cave',fight:{enc:[['ogre',1,'ogre_mage',1]],text:'An ogre and its pet mage.'},pos:{x:10,y:18}},
      'C':{name:'Old Cairns',icon:'stone',holy:{text:'Pre-mining burial cairns. The dead keep their peace.',xp:15},pos:{x:24,y:16}},
      'N':{name:'Shrine of St. Brannoc',icon:'shrine',holy:{text:'St. Brannoc watches the passes.',xp:20},heal:{heal:true,cooldown:7},pos:{x:30,y:20}},
      'M':{name:"Morra's Hut",icon:'house',heal:{heal:true,cooldown:7,text:"Morra brews bitter tea and mends what she can."},pos:{x:6,y:15}},
      'R':{name:'South Road',icon:'road',road:true,pos:{x:18,y:12}},
      'D':{name:'Deepcut Mine',icon:'mine',enter:{map:'cold_mine',x:12,y:2},pos:{x:20,y:19}},
      'B':{name:'Barrow of the Iron King',icon:'barrow',enter:{map:'cold_barrow',x:12,y:2},pos:{x:32,y:18}}
    };
    var enc=[
      [['wolf','1d4'],6], [['dire_wolf','1d2'],4], [['worg','1d3'],5],
      [['bear','1d2'],4], [['bugbear','1d3'],5], [['ogre','1'],2],
      [['gnoll','1d3'],4], [['bandit','1d3'],4], [['winter_wolf','1d2'],3],
      [['remorhaz','1d2'],2]
    ];
    defineRegion('cold_wild','Harrow Hills',36,24,3031,{kinds:['n','T','%'],counts:[12,12,8],base:'n',river:true},sites,
      {table:enc,nightMul:1.6,rate:1.0},
      {rumors:DB.RUMORS.cold_town,travellers:['peddler','hunter','pilgrim'],blurb:'Cold uplands over cold mines and colder graves.'});
  })();

  /* ================= rav_wild (Northern Moors) 36×24 ================= */
  (function(){
    var sites={
      'H':{name:'Fort Ravel',icon:'fort',home:true,pos:{x:18,y:3}},
      'V':{name:'Gnashrot\'s Village',icon:'ruin',enter:{map:'rav_moor',x:12,y:2},pos:{x:8,y:9}},
      'K':{name:"Gnashrot's Keep",icon:'keep',enter:{map:'rav_keep',x:12,y:2},need:'q:rav_moor',pos:{x:28,y:9}},
      'P':{name:'The Witch-Pit',icon:'pit',enter:{map:'rav_pit',x:12,y:2},need:'q:rav_keep',pos:{x:30,y:18}},
      'W':{name:'Worg Den',icon:'cave',fight:{enc:[['worg',4],['dire_wolf',2]],text:'Worgs pour from the den.'},pos:{x:6,y:17}},
      'G':{name:'Gallows Hill',icon:'stone',holy:{text:'Old gallows. The crows are respectful.',xp:15},pos:{x:14,y:14}},
      'N':{name:'North Watch-post',icon:'tower',safe:true,text:'A ravel outpost. Guards share fires here.',pos:{x:24,y:5}},
      'C':{name:'Cairn of the Old Kings',icon:'stone',holy:{text:'Kings older than Ravel sleep here.',xp:25},pos:{x:10,y:20}},
      'T':{name:"Old Tam's Croft",icon:'house',hamlet:{beds:1,shop:'shop_general',text:"Tam's croft. He brews, mends, and gossips."},pos:{x:22,y:15}},
      'R':{name:'Moor Road',icon:'road',road:true,pos:{x:18,y:11}}
    };
    var enc=[
      [['worg','1d4'],6], [['dire_wolf','1d3'],5], [['wolf','1d3'],5],
      [['troll','1d2'],5], [['gnoll','1d3'],5], [['hell_hound','1d2'],4],
      [['gargoyle','1d2'],3], [['raven_witch','1d2'],4], [['bandit','1d3'],3],
      [['harpy','1d2'],3], [['wyvern','1'],1]
    ];
    defineRegion('rav_wild','Northern Moors',36,24,4047,{kinds:['n','%','T'],counts:[12,10,10],base:'n',river:true},sites,
      {table:enc,nightMul:1.7,rate:1.15},
      {rumors:DB.RUMORS.rav_fort,travellers:['peddler','hunter','pilgrim'],blurb:'Windswept moor over troll, witch and giant country.'});
  })();

  /* patch dungeon return links to actual site coordinates */
  function sitePos(regionId,ch){var m=DB.map(regionId);var s=m&&m.sites&&m.sites[ch];return s?{x:s.x,y:s.y}:null;}
  [['crypt1','wild','A'],['tower','wild','T'],['cold_mine','cold_wild','D'],
   ['rav_moor','rav_wild','V'],['rav_keep','rav_wild','K'],['rav_pit','rav_wild','P']].forEach(function(t){
    var p=sitePos(t[1],t[2]); var dm=DB.map(t[0]);
    if(p&&dm&&dm.links&&dm.links['>']){ dm.links['>'].map=t[1]; dm.links['>'].x=p.x; dm.links['>'].y=p.y; }
  });

  return {regions:['thorn_wild','wild','cold_wild','rav_wild']};
})();
