/* combat.js — tactical combat on a 14×10 isometric board.
   Combat.start(spec) -> Promise<{result,xp,left}>. Namespace: Combat. */
'use strict';
var Combat = (function(){

  var W=14,H=10,TILE=10; // feet per square
  var cv,ctx,bw,bh,scale=1;
  var active=false, spec=null, units=[], grid=[], round=0, turnQueue=[], turnIdx=0;
  var resolvePromise=null, hover=null, selected=null, moveTargets=null, mode='move', currentUnit=null;
  var autoBattle=false, stopAuto=false;
  var effects=[]; // timed battle effects
  var log=[];

  function clog(s,cls){ log.push({t:s,cls:cls||''}); if(log.length>200)log.shift(); }
  function clogHTML(){ return log.map(function(l){return '<div class="'+l.cls+'">'+l.t+'</div>';}).join(''); }

  /* ---------- geometry ---------- */
  function iso(x,y){ // grid -> screen (diamond)
    return {x:(x-y)*36*scale+ bw/2, y:(x+y)*18*scale + bh*0.15};
  }
  function pick(sx,sy){ // screen -> grid (inverse transform)
    var dx=(sx-bw/2)/scale, dy=(sy-bh*0.15)/scale;
    var gx=(dx/36+dy/18)/2, gy=(dy/18-dx/36)/2;
    return {x:Math.round(gx),y:Math.round(gy),fx:gx,fy:gy};
  }
  function inBounds(x,y){return x>=0&&x<W&&y>=0&&y<H;}
  function cellAt(x,y){return inBounds(x,y)?grid[y][x]:{type:'void'};}
  function unitAt(x,y){for(var i=0;i<units.length;i++){var u=units[i];if(u.alive&&u.x===x&&u.y===y)return u;}return null;}
  function passable(x,y,u){var c=cellAt(x,y);if(c.type==='void'||c.type==='wall'||c.type==='water')return false;var o=unitAt(x,y);return !o||o===u;}
  function dist(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y);}
  function cheb(a,b){return Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));}

  /* ---------- setup ---------- */
  function terrainTheme(spec){
    var t=(spec.theme||'dungeon')+' '+(spec.mapName||'');
    if(/street|town|city|fort/.test(t))return 'street';
    if(/cave|mine/.test(t))return 'cave';
    if(/barrow|tomb|crypt/.test(t))return 'crypt';
    if(/keep|castle/.test(t))return 'keep';
    if(/swamp|fen|mire/.test(t))return 'swamp';
    if(/frozen|ice|glacier/.test(t))return 'frozen';
    if(/road|wild|moor|vale|hills|field|plains|grass/.test(t))return 'grass';
    return 'dungeon';
  }
  function genBoard(theme,rng){
    var g=[];for(var y=0;y<H;y++){var r=[];for(var x=0;x<W;x++)r.push({type:'floor',dec:null});g.push(r);}
    // border obstacles
    for(var x=0;x<W;x++){g[0][x].type='wall';g[H-1][x].type='wall';}
    for(var y=0;y<H;y++){g[y][0].type='wall';g[y][W-1].type='wall';}
    var n=4+Math.floor(rng()*5);
    for(var i=0;i<n;i++){
      var t=theme==='street'?['wall','wall','pillar'][Math.floor(rng()*3)]:
            theme==='cave'?['wall','rock','stalag'][Math.floor(rng()*3)]:
            theme==='crypt'?['wall','pillar','sarc'][Math.floor(rng()*3)]:
            theme==='keep'?['wall','pillar','banner'][Math.floor(rng()*3)]:
            theme==='swamp'?['water','reeds','mud'][Math.floor(rng()*3)]:
            theme==='frozen'?['ice','rock','snow'][Math.floor(rng()*3)]:
            ['tree','rock','wall','brush','ruin'][Math.floor(rng()*5)];
      var ox=2+Math.floor(rng()*(W-4)),oy=2+Math.floor(rng()*(H-4));
      var ow=1+Math.floor(rng()*2),oh=1+Math.floor(rng()*2);
      for(var yy=oy;yy<Math.min(H-1,oy+oh);yy++)for(var xx=ox;xx<Math.min(W-1,ox+ow);xx++){
        if(Math.abs(xx-3)+Math.abs(yy-5)>2&&Math.abs(xx-10)+Math.abs(yy-5)>2)g[yy][xx].type=t;
      }
    }
    // ensure spawn areas clear
    for(var y2=3;y2<=7;y2++)for(var x2=1;x2<=4;x2++)g[y2][x2].type='floor';
    for(var y3=3;y3<=7;y3++)for(var x3=9;x3<=12;x3++)g[y3][x3].type='floor';
    return g;
  }

  function start(specIn){
    spec=specIn||{};
    active=true;
    cv=document.getElementById('combatCanvas');
    ctx=cv.getContext('2d');
    bw=cv.width;bh=cv.height;scale=Math.min(bw/900,bh/560);
    var theme=terrainTheme(spec);
    var rng=Math.random;
    grid=genBoard(theme,rng);
    units=[];round=0;turnIdx=0;effects=[];log=[];selected=null;moveTargets=null;mode='move';
    autoBattle=spec.auto!==false;stopAuto=false;
    // player units: front rank x=3, second x=1, y spread
    var party=spec.party||[];
    party.forEach(function(c,i){
      var col=i<3?3:1, row=i<3?i: i-3;
      var u=makeUnit({side:'pc',char:c,x:col,y:3+row*2+(i>=3?0:0),init:0});
      units.push(u);
    });
    // enemies: right side, melee nearer x=10, ranged x=12
    var foes=spec.enemies||[];
    foes.forEach(function(f,i){
      var m=typeof f==='string'?MON.byId(f):(f.monster||f);
      var isRanged=m&&(m.ranged||m.caster||m.breath);
      var x=isRanged?11:10, y=2+(i%5)*1.4;
      var u=makeUnit({side:'foe',monster:m,x:x,y:Math.min(8,Math.round(y)),init:0,count:f.count||(f.monster&&f.count)||1});
      units.push(u);
    });
    // roll initiative
    units.forEach(function(u){u.init=rollInit(u);});
    sortTurn();
    clog('Round 1 — battle joined!','round');
    draw();
    setTimeout(function(){nextTurn();},50);
    return new Promise(function(res){resolvePromise=res;});
  }

  function makeUnit(o){
    var u={side:o.side,x:o.x,y:o.y,init:o.init,hp:1,maxhp:1,ac:10,thac0:20,mv:12,atk:['1d4'],
      name:'',alive:true,downed:false,hidden:false,stunned:false,held:false,asleep:false,slow:false,haste:false,
      fx:{},rounds:{},acted:false,moved:false,attacks:0,turns:0,poison:null,stoneskin:0,images:0,displaced:false};
    if(o.char){ // PC
      var c=o.char;
      u.char=c;u.name=c.name;u.race=c.race;u.cls=c.cls;
      u.maxhp=c.hp;u.hp=c.hp;u.ac=R.acOf(c);u.thac0=R.thac0(c);u.mv=R.movement(c);
      var w=R.wieldedWeapon(c);u.atk=w.dmg?[w.dmg]:['1d4'];u.weapon=w;
      u.fig={kind:'humanoid',size:c.race==='halfling'?'S':'M',color:c.color,cls:c.cls,race:c.race};
      u.attacksPerRound=R.attacksPerRound(c);
      u.hitBonus=function(t){return hitBonusPC(u,t);};
      u.desc=function(){return R.meleeHitBonus(c);};
    } else { // monster
      var m=o.monster,count=o.count||1;
      u.monster=m;u.name=m.name+(count>1?' ×'+count:'');u.count=count;
      u.maxhp=rollMonsterHp(m,count);u.hp=u.maxhp;
      u.ac=m.ac;u.thac0=m.thac0;u.mv=m.mv;u.atk=m.atk||['1d4'];
      u.fig={kind:FIG.kindOf(m),size:m.size||'M',monster:m,tags:m.tags};
      u.morale=m.morale||8;u.xp=m.xp||10;u.gold=m.gold||'1d6';u.leader=!!m.leader;
      u.dragon=!!(m.tags&&(m.tags.indexOf('dragon')>=0));
      u.attacksPerRound=m.attacks?m.attacks.length:1;
      u.spells=m.spells||null;u.caster=m.caster||0;u.list=m.list||null;
      u.elem=m.elem||[];u.breath=m.breath||null;u.immune=m.immune||[];
      u.poisonTag=!!(m.poison||m.tags&&m.tags.indexOf('poison')>=0);
      u.paralysis=!!(m.paralysis||m.tags&&m.tags.indexOf('paralysis')>=0);
      u.drain=!!m.drain;u.regen=!!m.regen;u.rust=!!m.rust;u.petrify=!!m.petrify;
      u.mr=!!m.mr;u.slowTag=!!m.slow;
      u.desc=function(){return 0;};
      u.hitBonus=function(t){return 0;};
    }
    return u;
  }
  function rollMonsterHp(m,count){
    var hd=R.hdOf(m),d=R.parseDice(hd);
    var n=d.n*(count||1);
    var total=0;for(var i=0;i<n;i++)total+=1+Math.floor(Math.random()*d.s);
    total+=d.k*n*0 + d.k; // flat bonus once
    var con=0;
    return Math.max(1,total);
  }
  function rollInit(u){
    var weaponSpeed=u.weapon&&u.weapon.speed||5;
    var base=10+Math.floor((u.mv||12)/2);
    var bonus=u.haste?4:0;
    if(u.side==='pc'&&u.weapon&&u.weapon.speed)base+=u.weapon.speed-5;
    var roll=1+Math.floor(Math.random()*10);
    return roll+bonus;
  }
  function sortTurn(){ turnQueue=units.filter(function(u){return u.alive&&!u.gone;}).sort(function(a,b){return a.init-b.init;}); turnIdx=0; }

  /* ---------- combat helpers ---------- */
  function hitBonusPC(u,t){
    var c=u.char; if(!c)return 0;
    var b=R.meleeHitBonus(c);
    var w=u.weapon; if(w&&w.plus)b+=w.plus;
    if(w&&w.hit)b+=w.hit;
    if(u.ringAdd)b+=u.ringAdd;
    if(u.blessed)b+=1;
    if(u.prayer)b+=1;
    if(t&&t.evilAdjacent&&c.cls==='P')b+=0;
    return b;
  }
  function damageBonusPC(u){
    var c=u.char;if(!c)return 0;
    var b=R.meleeDmgBonus(c);
    var w=u.weapon;if(w&&w.plus)b+=w.plus;if(w&&w.dmgBonus)b+=w.dmgBonus;
    if(u.strengthBonus)b+=u.strengthBonus;
    return b;
  }
  function thac0Monster(m){return m.thac0;}

  function canAct(u){return u.alive&&!u.downed&&!u.stunned&&!u.held&&!u.asleep&&!u.gone&&!u.fled;}
  function isAdjacent(a,b){return cheb(a,b)<=1;}
  function hasLine(a,b){
    // Bresenham-ish: check cells between
    var x0=a.x,y0=a.y,x1=b.x,y1=b.y;
    var dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,err=dx-dy;
    while(!(x0===x1&&y0===y1)){
      var e2=2*err;
      if(e2>-dy){err-=dy;x0+=sx;}
      if(e2<dx){err+=dx;y0+=sy;}
      if(x0===x1&&y0===y1)break;
      var c=cellAt(x0,y0);
      if(c.type==='wall'||c.type==='rock'||c.type==='pillar'||c.type==='tree')return false;
    }
    return true;
  }
  function rangeTo(a,b){return Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));}

  /* movement: BFS reachable tiles */
  function reachable(u){
    var budget=u.mv!=null?Math.ceil(u.mv/2)*2:12; // half-square units: cardinal 2, diag 3
    var start={x:u.x,y:u.y,c:0};
    var dist={};dist[u.x+','+u.y]=0;
    var prev={};
    var q=[start];
    var res=[];
    while(q.length){
      var cur=q.shift();
      var dirs=[[1,0,0],[0,1,0],[-1,0,0],[0,-1,0],[1,1,1],[-1,1,1],[1,-1,1],[-1,-1,1]];
      for(var i=0;i<8;i++){
        var nx=cur.x+dirs[i][0],ny=cur.y+dirs[i][1];
        var dc=dirs[i][2]?3:2;
        // diagonal: check both orthogonals to prevent corner cutting
        if(dirs[i][2]){
          if(!passable(cur.x+dirs[i][0],cur.y,u)||!passable(cur.x,cur.y+dirs[i][1],u))continue;
        }
        if(!inBounds(nx,ny)||!passable(nx,ny,u))continue;
        var nc=cur.c+dc;
        if(nc>budget)continue;
        var k=nx+','+ny;
        if(dist[k]!=null&&dist[k]<=nc)continue;
        dist[k]=nc;prev[k]=cur.x+','+cur.y;
        q.push({x:nx,y:ny,c:nc});
        res.push({x:nx,y:ny,c:nc});
      }
    }
    // build predecessor map for pathing
    return{tiles:res,dist:dist,prev:prev};
  }
  function findPath(reach,tx,ty){
    var k=tx+','+ty;
    if(reach.dist[k]==null)return null;
    var path=[];var cur=k;
    while(cur){var p=cur.split(',');path.unshift({x:+p[0],y:+p[1]});cur=reach.prev[cur];}
    return path;
  }

  /* ---------- player actions ---------- */
  function playerMove(u,tx,ty){
    if(!canAct(u)||u.acted&&mode!=='move')return false;
    var reach=reachable(u);
    var path=findPath(reach,tx,ty);
    if(!path||path.length<2)return false;
    u.moved=true;u.attacksLeft=(u.attacksLeft||u.attacksPerRound||1);
    // walk animation: set target, advance over time (simplified: instant with log)
    u.x=tx;u.y=ty;
    checkOpportunity(u);
    clog(u.name+' moves.');
    afterAction(u);
    return true;
  }
  function checkOpportunity(u){
    // leaving enemy reach provokes free melee attack (+2)
    if(u.side!=='pc'&&!u.opportunityDone){
      u.opportunityDone=true;
      var foes=units.filter(function(e){return e.side==='pc'&&e.alive&&isAdjacent(e,u);});
      foes.forEach(function(f){attackUnit(f,u,true);});
    }
  }

  function enemiesOf(side){return units.filter(function(u){return u.alive&&!u.gone&&u.side!==side;});}
  function alliesOf(side){return units.filter(function(u){return u.alive&&!u.gone&&u.side===side;});}

  function attackUnit(att,def,opportunity){
    if(!att.alive||!def.alive)return null;
    var res={hit:false,dmg:0,miss:false,killed:false};
    // hit roll
    var bonus=att.hitBonus?att.hitBonus(def):0;
    var thac0=att.thac0||20;
    var d20=1+Math.floor(Math.random()*20);
    var total=d20+bonus;
    var need=thac0-def.ac;
    var hit=false;
    if(d20===1)hit=false;
    else if(d20===20)hit=true;
    else hit=total>=need;
    res.roll=d20;res.total=total;res.need=need;res.bonus=bonus;
    if(!hit){res.miss=true;clog(att.name+' misses '+def.name+' ('+d20+'+'+bonus+'='+total+' vs '+need+').','bad');return res;}
    // damage
    var dice=att.atk&&att.atk.length?att.atk[Math.floor(Math.random()*att.atk.length)]:(att.dmg||'1d4');
    var dmg=R.roll(dice);
    if(att.side==='pc')dmg+=damageBonusPC(att);
    // weapon type vs defenses
    var w=att.weapon;
    if(w&&w.silver&&def.immune&&def.immune.indexOf('silver')>=0)dmg=0;
    if(def.skeleton&&w&&/blade|sword|spear/.test(w.id||''))dmg=Math.floor(dmg/2);
    // resistances
    if(def.elem&&def.elem.length&&w&&w.elem){/* elemental weapon */}
    if(def.immune&&w&&!w.magic&&def.immune.indexOf('nonmagic')>=0)dmg=0;
    if(dmg<0)dmg=0;
    res.hit=true;res.dmg=dmg;
    applyDamage(def,dmg,att);
    clog(att.name+' hits '+def.name+' for '+dmg+(opportunity?' (opportunity!)':'')+'.','good');
    // on-hit effects
    if(w&&w.flame&&Math.random()<0.2){applyDamage(def,R.roll('1d4'),att);clog('Flame tongues!','magic');}
    if(w&&w.vorpal&&Math.random()<0.05){def.hp=0;def.alive=false;clog('Vorpal! '+def.name+' is slain!','gold');}
    if(att.poisonTag&&Math.random()<0.3){def.poisonT=R.roll('1d4')*10+16;clog(def.name+' seems poisoned.','bad');}
    if(att.paralysis&&Math.random()<0.2){def.paralyzed=6;clog(def.name+' is paralyzed!','bad');}
    if(att.drain&&Math.random()<0.3){var drain=Math.min(def.hp,R.roll('1d4'));def.hp-=drain;att.hp=Math.min(att.maxhp,att.hp+drain);clog(att.name+' drains '+drain+' HP.','magic');}
    if(att.rust&&def.armored){clog(def.name+'\'s armor corrodes!','bad');}
    if(att.petrify&&Math.random()<0.15){def.petrified=8;clog(def.name+' begins to turn to stone!','bad');}
    res.killed=!def.alive;
    return res;
  }
  function applyDamage(u,dmg,src){
    if(u.stoneskin>0){u.stoneskin--;dmg=0;clog(u.name+'\'s stoneskin absorbs the blow.','magic');}
    if(u.images>0){u.images--;dmg=0;clog('A mirror image takes the blow.','magic');}
    u.hp-=dmg;
    if(u.hp<=-10){u.alive=false;u.dead=true;clog(u.name+' dies.','bad');}
    else if(u.hp<=0&&!u.downed){u.downed=true;u.hp=Math.max(u.hp,-9);clog(u.name+' is down!','bad');}
    // wake sleepers
    if(u.asleep&&dmg>0){u.asleep=false;clog(u.name+' wakes!');}
  }

  /* ---------- spells (combat) ---------- */
  function castSpell(u,spellId,target){
    var c=u.char;if(!c)return{ok:false,why:'No spellcasting ability.'};
    var sp=DB.SPELLS[spellId];if(!sp)return{ok:false,why:'Unknown spell.'};
    // check known/prepared
    var known=c.book&&c.book.indexOf(spellId)>=0;
    var prep=c.prep&&c.prep[spellId]>0;
    var mem=c.mem&&c.mem[spellId]>0;
    var isMage=c.cls==='M', isPriest=c.cls==='C'||c.cls==='P';
    if(isMage&&!known)return{ok:false,why:'Not in spellbook.'};
    if((isPriest||c.cls==='P')&&!prep&&!mem)return{ok:false,why:'Not prepared.'};
    if(isMage&&!mem)return{ok:false,why:'No copies readied.'};
    if(sp.c==='M'&&!isMage&&!isPriest)return{ok:false,why:'Cannot cast wizard spell.'};
    if(sp.c==='C'&&!isPriest)return{ok:false,why:'Cannot cast priest spell.'};
    if(c.cls==='P'&&sp.c==='C'&&!DB.paladinSpell(sp))return{ok:false,why:'Not on paladin list.'};
    if(sp.l>(isMage?9:(c.cls==='P'?9:9)))return{ok:false,why:'Too low level.'};
    // slot check for priests
    if(isPriest||c.cls==='P'){
      var slots=R.spellSlots(c.cls==='P'?'P':'C',c.cls==='P'?R.paladinCastLevel(c):c.lvl);
      // mem already accounts; just consume
    }
    // caster hit this round can't cast
    if(u.hitThisRound)return{ok:false,why:'Hit this round — cannot cast.'};
    if(u.silenced)return{ok:false,why:'Silenced.'};
    // range check
    var rng=sp.range||6;
    if(target&&target.x!=null&&rangeTo(u,target)>rng)return{ok:false,why:'Out of range.'};
    // consume
    if(isMage){c.mem[spellId]=(c.mem[spellId]||0)-1;if(c.mem[spellId]<=0)delete c.mem[spellId];}
    else{c.mem[spellId]=(c.mem[spellId]||0)-1;if(c.mem[spellId]<=0)delete c.mem[spellId];}
    u.attacksLeft=0;u.acted=true;
    return{ok:true,spell:sp};
  }
  function resolveSpell(u,spellId,target){
    var c=u.char,sp=DB.SPELLS[spellId];
    var lvl=c.lvl, cl=c.cls==='P'?R.paladinCastLevel(c):lvl;
    clog(u.name+' casts '+sp.name+'!','magic');
    var foes=enemiesOf(u.side), allies=alliesOf(u.side);
    function saveFoes(kind){ // returns foes that saved
      var saved=[];
      foes.forEach(function(f){if(!f.alive)return;
        var save=monsterSave(f,kind);
        if(save===false||save==='mr')saved.push(f);});
      return saved;
    }
    function monsterSave(m,kind){
      if(m.mr)return'mr';
      var group='warrior';var hd=R.hdCount(m.monster);
      var tbl=R.saveTable(Math.min(20,Math.max(1,hd)),group);
      var idx=R.SAVE_IDX[kind]||4;
      var target=tbl[idx];
      var roll=1+Math.floor(Math.random()*20);
      return roll>=target;
    }
    switch(spellId){
      case 'magic_missile':{
        if(!target||!target.alive)return;
        var n=Math.min(5,Math.ceil(cl/2));
        for(var i=0;i<n;i++){var d=R.roll('1d4+1');applyDamage(target,d,u);}
        clog('Magic missiles hit '+target.name+' for '+n+'d4+1!','magic');break;}
      case 'sleep':{
        var pool=R.roll('2d4')*2; // HD pool
        var candidates=foes.filter(function(f){return f.alive&&!f.undead&&!f.tags||!f.tags||f.tags.indexOf('undead')<0;}).sort(function(a,b){return a.maxhp-b.maxhp;});
        var slept=0;
        candidates.forEach(function(f){if(pool<=0)return;var hd=R.hdCount(f.monster);if(hd<=pool){f.asleep=true;slept++;pool-=hd;clog(f.name+' falls asleep!','magic');}});
        break;}
      case 'burning_hands':{
        var targets=foes.filter(function(f){return isAdjacent(u,f)||cheb(u,f)<=1;});
        targets.forEach(function(f){var d=R.roll((sp.dice||'1d6')+'d'+cl);applyDamage(f,d,u);});
        if(targets.length)clog('Burning hands scorches '+targets.length+' foes!','magic');break;}
      case 'armor':{u.fx.armorAc=6;clog(u.name+'\'s AC becomes 6.','magic');break;}
      case 'shield':{u.shieldSpell=5;clog(u.name+' is shielded.','magic');break;}
      case 'color_spray':{
        foes.forEach(function(f){if(!f.alive)return;var save=monsterSave(f,'spell');if(!save){f.blinded=3;clog(f.name+' is blinded!','magic');}});
        break;}
      case 'spook':{if(target){var d=R.roll('1d4')+cl;var saved=monsterSave(target,'spell');if(saved)d=Math.floor(d/2);applyDamage(target,d,u);clog('Spook hits '+target.name+' for '+d+'.','magic');}break;}
      case 'fireball':{
        var area=sp.area||2;
        var hitAll=units.filter(function(t){return t.alive&&t.side!==u.side&&cheb(t,target||u)<=2;});
        hitAll.forEach(function(f){var d=R.roll(sp.dice||'10d6');var saved=monsterSave(f,'spell');if(saved)d=Math.floor(d/2);applyDamage(f,d,u);clog(f.name+' takes '+d+' fire damage'+(saved?' (saved half)':'')+'.','magic');});
        break;}
      case 'lightning_bolt':{
        if(!target)return;
        var line=units.filter(function(t){return t.alive&&t.side!==u.side&&hasLine(u,t)&&rangeTo(u,t)<=sp.range;});
        line.forEach(function(f){var d=R.roll(sp.dice||'6d6');var saved=monsterSave(f,'spell');if(saved)d=Math.floor(d/2);applyDamage(f,d,u);});
        clog('Lightning bolt arcs!','magic');break;}
      case 'hold_person': case 'hold_monster':{
        if(!target)return;var saved=monsterSave(target,'spell');
        if(!saved){target.held=true;clog(target.name+' is held!','magic');}else clog(target.name+' resists.','dim');break;}
      case 'slow':{if(target){target.slow=true;clog(target.name+' is slowed.','magic');}break;}
      case 'haste':{u.haste=true;clog(u.name+' is hastened.','magic');break;}
      case 'invisibility':{if(target)target.hidden=true;clog(target.name+' vanishes.','magic');break;}
      case 'blindness':{if(target){target.blinded=(sp.dur?R.roll(sp.dur):3)|0;clog(target.name+' is blinded!','magic');}break;}
      case 'scare': case 'fear':{
        foes.forEach(function(f){if(f.alive&&monsterSave(f,'spell')===false){f.fleeing=true;clog(f.name+' flees in fear!','magic');}});break;}
      case 'stinking_cloud': case 'web': case 'silence':{
        if(target){target.clouded=6;clog(target.name+' is engulfed.','magic');}break;}
      case 'mirror_image':{u.images=R.roll('1d4');clog(u.name+' has '+u.images+' mirror images.','magic');break;}
      case 'strength':{u.strengthBonus=R.roll('1d4');clog(u.name+' grows stronger.','magic');break;}
      case 'ice_storm':{
        var ice=units.filter(function(t){return t.alive&&t.side!==u.side&&cheb(t,target||u)<=2;});
        ice.forEach(function(f){var d=R.roll(sp.dice||'2d8');var saved=monsterSave(f,'spell');if(saved)d=Math.floor(d/2);applyDamage(f,d,u);});
        break;}
      case 'stoneskin':{u.stoneskin=R.roll(sp.count||'1d8');clog(u.name+'\'s skin hardens ('+u.stoneskin+' charges).','magic');break;}
      case 'cone_of_cold':{
        foes.forEach(function(f){if(f.alive&&hasLine(u,f)){var d=R.roll(sp.dice||'10d8');var saved=monsterSave(f,'spell');if(saved)d=Math.floor(d/2);applyDamage(f,d,u);}});break;}
      case 'cloudkill': case 'incendiary_cloud':{
        foes.forEach(function(f){if(f.alive&&cheb(f,target||u)<=2){applyDamage(f,R.roll('1d10'),u);}});break;}
      case 'chain_lightning':{
        if(!target)return;var d=R.roll(sp.dice||'6d6');applyDamage(target,d,u);clog('Chain lightning hits '+target.name+' for '+d+'.','magic');break;}
      case 'disintegrate':{if(target&&!monsterSave(target,'spell')){target.hp=0;target.alive=false;clog(target.name+' is disintegrated!','gold');}break;}
      case 'flesh_to_stone':{if(target){target.petrified=999;clog(target.name+' turns to stone!','bad');}break;}
      case 'death_spell':{if(target&&target.maxhp<=20&&!monsterSave(target,'spell')){target.hp=0;target.alive=false;clog(target.name+' dies instantly!','gold');}break;}
      case 'delayed_blast_fireball':{if(target){target.delayedFire=20;clog(target.name+' will explode!','magic');}break;}
      case 'finger_of_death':{if(target){if(!monsterSave(target,'spell')){target.hp=0;target.alive=false;clog(target.name+' dies!','gold');}else{applyDamage(target,R.roll('8d6'),u);}}break;}
      case 'power_word_stun':{if(target&&target.maxhp<=30){target.stunned=3;clog(target.name+' is stunned!','magic');}break;}
      case 'power_word_blind':{if(target&&target.maxhp<=30){target.blinded=999;clog(target.name+' is blinded!','magic');}break;}
      case 'meteor_swarm':{foes.forEach(function(f){if(f.alive&&cheb(f,target||u)<=3){applyDamage(f,R.roll('20d6'),u);}});break;}
      case 'power_word_kill':{if(target&&target.maxhp<=50){target.hp=0;target.alive=false;clog(target.name+' is killed!','gold');}break;}
      case 'polymorph':{clog('Polymorph — not fully implemented.','dim');break;}
      /* ---- priest ---- */
      case 'cure_light_wounds':{if(target){var h=R.roll(sp.heal||'1d8');target.hp=Math.min(target.maxhp,target.hp+h);clog(target.name+' heals '+h+'.','good');}break;}
      case 'cure_serious_wounds':{if(target){var h2=R.roll(sp.heal||'2d8+1');target.hp=Math.min(target.maxhp,target.hp+h2);clog(target.name+' heals '+h2+'.','good');}break;}
      case 'cure_critical_wounds':{if(target){var h3=R.roll(sp.heal||'3d8+3');target.hp=Math.min(target.maxhp,target.hp+h3);clog(target.name+' heals '+h3+'.','good');}break;}
      case 'heal':{if(target){var miss=target.maxhp-target.hp;var back=miss-R.roll('1d4');target.hp=Math.min(target.maxhp,target.hp+back);target.held=false;target.blinded=0;clog(target.name+' is fully healed!','good');}break;}
      case 'bless':{allies.forEach(function(a){a.blessed=true;});clog('Party is blessed.','magic');break;}
      case 'aid':{allies.forEach(function(a){a.blessed=true;a.hp=Math.min(a.maxhp,a.hp+1);});clog('Party is aided.','magic');break;}
      case 'protection_from_evil':{if(target)target.protEvil=6;clog(target.name+' is warded.','magic');break;}
      case 'command':{if(target){target.fleeing=true;clog(target.name+' must flee!','magic');}break;}
      case 'cause_light_wounds':{if(target){applyDamage(target,R.roll('1d8'),u);clog(target.name+' takes '+('1d8')+' damage.','bad');}break;}
      case 'magical_stone':{if(target){applyDamage(target,R.roll('1d4')+cl,u);clog('Magical stone hits '+target.name+'.','magic');}break;}
      case 'hold_person_p':{if(target){var s2=monsterSave(target,'spell');if(!s2){target.held=true;clog(target.name+' is held!','magic');}}break;}
      case 'slow_poison':{if(target){target.poisonT=0;clog(target.name+'\'s poison slows.','good');}break;}
      case 'silence':{foes.forEach(function(f){if(f.alive&&cheb(f,target||u)<=2){f.silenced=6;}});clog('Silence falls.','magic');break;}
      case 'resist_fire_cold':{if(target)target.resistFC=6;clog(target.name+' resists elements.','magic');break;}
      case 'prayer':{allies.forEach(function(a){a.prayer=true;});clog('Prayer — party empowered!','magic');break;}
      case 'dispel_magic': case 'dispel_magic_p':{if(target){target.fx={};target.images=0;target.stoneskin=0;target.hidden=false;target.clouded=0;clog(target.name+'\'s magic is dispelled.','magic');}break;}
      case 'remove_paralysis':{if(target){target.held=false;target.stunned=0;target.petrified=0;clog(target.name+' is freed.','good');}break;}
      case 'magical_vestment':{if(target)target.vestment=6;clog(target.name+' is vested.','magic');break;}
      case 'cause_blindness':{if(target){target.blinded=6;clog(target.name+' is blinded!','magic');}break;}
      case 'cure_blindness':{if(target){target.blinded=0;clog(target.name+' sees again.','good');}break;}
      case 'neutralize_poison':{if(target){target.poisonT=0;clog(target.name+'\'s poison is neutralized.','good');}break;}
      case 'cause_serious_wounds':{if(target)applyDamage(target,R.roll('2d8+1'),u);break;}
      case 'free_action':{if(target)target.freeAction=6;clog(target.name+' is freed.','magic');break;}
      case 'protection_evil_10':{allies.forEach(function(a){a.protEvil=6;});clog('Party is warded.','magic');break;}
      case 'flame_strike':{
        var fs=units.filter(function(t){return t.alive&&t.side!==u.side&&cheb(t,target||u)<=2;});
        fs.forEach(function(f){var d=R.roll(sp.dice||'6d6+6');var saved=monsterSave(f,'spell');if(saved)d=Math.floor(d/2);applyDamage(f,d,u);});
        break;}
      case 'cause_critical_wounds':{if(target)applyDamage(target,R.roll('3d8+3'),u);break;}
      case 'slay_living':{if(target&&!target.undead&&target.maxhp<=8){if(!monsterSave(target,'spell')){target.hp=0;target.alive=false;clog(target.name+' is slain!','gold');}}break;}
      case 'dispel_evil':{if(target&&target.side==='foe'){var s3=monsterSave(target,'spell');if(!s3){target.fleeing=true;}}clog('Evil is dispelled.','magic');break;}
      case 'raise_dead': case 'resurrection':{clog('Cannot raise the dead in combat.','dim');break;}
      case 'harm':{if(target)applyDamage(target,R.roll('10d6'),u);break;}
      case 'holy_word':{if(target&&target.side==='foe'){target.hp=0;target.alive=false;}clog('Holy Word!','gold');break;}
      case 'destruction':{if(target)applyDamage(target,R.roll('25d6'),u);break;}
      case 'blade_barrier':{clog('Blade barrier rises.','magic');break;}
      default:clog('Spell '+sp.name+' has no combat handler.','dim');
    }
    checkEnd();
  }

  /* ---------- turn flow ---------- */
  function nextTurn(){
    if(!active)return;
    try{tick();}catch(e){window.__combatErr=(window.__combatErr||[]).concat(e.message+' @ '+(e.stack||'').split('\n')[1]);}
  }
  function tick(){
    if(checkEnd())return;
    // find next unit that hasn't acted this round
    var guard=0, found=false;
    while(guard++<turnQueue.length+2){
      turnIdx=(turnIdx+1)%turnQueue.length;
      var u=turnQueue[turnIdx];
      if(!u||!u.alive||u.gone){u&&(u.actedRound=round);continue;}
      if(u.fled||u.broken){u.actedRound=round;continue;}
      if(u.actedRound===round){continue;}
      u.actedRound=round;
      if(!canAct(u))continue; // marked as passed this round
      startUnitTurn(u);
      found=true;
      break;
    }
    if(found)return;
    // everyone has acted -> new round
    round++;
    clog('— Round '+round+' —','round');
    tickRoundEnd();
    setTimeout(nextTurn,0);
  }
  function startUnitTurn(u){
    u.acted=false;u.moved=false;u.attacksLeft=u.attacksPerRound||1;u.hitThisRound=false;
    u.opportunityDone=false;
    // statuses
    if(u.asleep){clog(u.name+' sleeps.');finishUnitTurn(u);return;}
    if(u.held||u.stunned||u.petrified){clog(u.name+' cannot move.');finishUnitTurn(u);return;}
    if(u.fleeing){ // move toward edge
      var edge=u.side==='pc'?0:W-1;
      var reach=reachable(u);
      var best=null,bd=1e9;
      reach.tiles.forEach(function(t){var d=Math.abs(t.x-edge);if(d<bd){bd=d;best=t;}});
      if(best)playerMove(u,best.x,best.y);
      finishUnitTurn(u);return;
    }
    if(u.side==='pc'){
      if(autoBattle){autoPlayerTurn(u);return;}
      currentUnit=u;mode='move';moveTargets=reachable(u);
      draw();
    } else {
      aiTurn(u);
    }
  }
  function finishUnitTurn(u){
    // decrement statuses
    ['blinded','held','stunned','slow','haste','clouded','silenced','fleeing','freeAction','protEvil','resistFC','vestment','prayer','blessed','hidden','ethereal'].forEach(function(k){
      if(u[k]&&typeof u[k]==='number'){u[k]--;if(u[k]<=0)u[k]=0;}
    });
    if(u.silenced&&typeof u.silenced==='number'){u.silenced--;if(u.silenced<=0)u.silenced=0;}
    if(u.hidden&&typeof u.hidden==='number'){u.hidden--;if(u.hidden<=0)u.hidden=false;}
    if(u.invis&&typeof u.invis==='number'){u.invis--;if(u.invis<=0)u.invis=false;}
    // poison ticks
    if(u.poisonT&&u.poisonT>0){u.poisonT-=10;if(u.poisonT<=0){applyDamage(u,R.roll('1d6'),'poison');clog(u.name+' suffers poison!','bad');}}
    // delayed fireball
    if(u.delayedFire){applyDamage(u,R.roll('20d6'),null);u.delayedFire=0;clog(u.name+' explodes!','bad');}
    // bleed
    if(u.downed&&u.hp>-9){u.hp--;if(u.hp<=-10){u.alive=false;u.dead=true;}}
    // regen
    if(u.regen&&u.hp<u.maxhp)u.hp=Math.min(u.maxhp,u.hp+1);
    setTimeout(nextTurn,0);
  }
  function tickRoundEnd(){
    units.forEach(function(u){
      if(!u.alive)return;
      ['blessed','prayer','protEvil','resistFC','vestment','freeAction','hidden','invis','silenced','clouded'].forEach(function(k){
        if(u[k]&&typeof u[k]==='number'){u[k]--;if(u[k]<=0)u[k]=0;}
        else if(u[k]===true){/* persist */}
      });
      if(u.stoneskin>0){} // persists until depleted
      if(u.images>0&&Math.random()<0.3)u.images--;
    });
  }
  function checkEnd(){
    var pcs=units.filter(function(u){return u.side==='pc'&&u.alive&&!u.gone;});
    var foes=units.filter(function(u){return u.side==='foe'&&u.alive&&!u.gone&&!u.fled&&!u.broken;});
    var fledFoes=units.filter(function(u){return u.side==='foe'&&u.fled;});
    if(foes.length===0){
      // victory or all fled
      endCombat('win');return true;
    }
    if(pcs.length===0){endCombat('lose');return true;}
    if(round>150){endCombat('stalled');return true;}
    return false;
  }
  function endCombat(result){
    active=false;
    var xp=0,left=[];
    units.forEach(function(u){
      if(u.side==='foe'&&!u.alive&&!u.fled&&!u.gone){xp+=u.xp||10;}
      if(u.side==='foe'&&(u.fled||u.broken)){left.push(u.name);}
    });
    if(result==='fled'){}
    if(resolvePromise){var r=resolvePromise;resolvePromise=null;r({result:result,xp:xp,left:left,units:units});}
    currentUnit=null;moveTargets=null;
  }

  /* ---------- AI ---------- */
  function aiTurn(u){
    // simple AI: if spellcaster & has target, sometimes cast; else move/attack
    var foes=enemiesOf('foe').filter(function(f){return f.alive&&!f.downed;});
    if(!foes.length){finishUnitTurn(u);return;}
    // pick nearest foe
    foes.sort(function(a,b){return dist(u,a)-dist(u,b);});
    var target=foes[0];
    // casters
    if(u.caster&&u.list&&Math.random()<0.4){
      var spells=spellListFor(u);
      if(spells.length){var sp=spells[Math.floor(Math.random()*spells.length)];
        castMonsterSpell(u,sp,target);finishUnitTurn(u);return;}
    }
    // breath weapon
    if(u.breath&&rangeTo(u,target)<=3&&Math.random()<0.3){
      var foesInBreath=foes.filter(function(f){return cheb(u,f)<=3;});
      foesInBreath.forEach(function(f){applyDamage(f,R.roll(u.breath==='fire'?'6d6':'4d8'),u);});
      clog(u.name+' breathes '+u.breath+'!','magic');finishUnitTurn(u);return;
    }
    // move toward target if not adjacent
    if(!isAdjacent(u,target)){
      var reach=reachable(u);
      var best=null,bd=1e9;
      reach.tiles.forEach(function(t){var d=dist({x:t.x,y:t.y},target);if(d<bd){bd=d;best=t;}});
      if(best){u.x=best.x;u.y=best.y;clog(u.name+' advances.');}
    }
    // attack
    if(isAdjacent(u,target)){
      var hits=u.attacksPerRound||1;
      for(var i=0;i<hits;i++){
        if(!u.alive||!target.alive)break;
        attackUnit(u,target);
      }
    }
    finishUnitTurn(u);
  }
  function spellListFor(u){
    var list=u.list==='mage'?['magic_missile','sleep','fireball','lightning_bolt','hold_person','dispel_magic','haste','invisibility','cone_of_cold','ice_storm','stinking_cloud','web','acid_arrow','scare','blindness','mirror_image','strength','slow','vampiric_touch','chain_lightning','disintegrate','death_spell','delayed_blast_fireball','finger_of_death','power_word_stun','incendiary_cloud','meteor_swarm','power_word_kill','flesh_to_stone']:
      ['cure_light_wounds','bless','protection_from_evil','command','cause_light_wounds','magical_stone','hold_person_p','aid','slow_poison','silence','resist_fire_cold','prayer','dispel_magic_p','remove_paralysis','magical_vestment','cause_blindness','cure_blindness','cure_serious_wounds','neutralize_poison','cause_serious_wounds','free_action','protection_evil_10','cure_critical_wounds','flame_strike','cause_critical_wounds','slay_living','dispel_evil','heal','harm','holy_word','destruction'];
    return list.slice(0,Math.min(list.length,u.caster*2+2));
  }
  function castMonsterSpell(u,spellId,target){
    var sp=DB.SPELLS[spellId];if(!sp)return;
    // reuse resolveSpell-ish simplified
    clog(u.name+' casts '+sp.name+'!','magic');
    var foes=enemiesOf('foe').filter(function(f){return f.alive;});
    var cl=u.caster||1;
    switch(spellId){
      case 'magic_missile':{var n=Math.min(5,Math.ceil(cl/2));for(var i=0;i<n;i++)applyDamage(target,R.roll('1d4+1'),u);break;}
      case 'sleep':{foes.slice().sort(function(a,b){return a.hp-b.hp;}).slice(0,3).forEach(function(f){f.asleep=true;});break;}
      case 'fireball':{foes.forEach(function(f){if(cheb(u,f)<=3)applyDamage(f,R.roll('8d6'),u);});break;}
      case 'lightning_bolt':{if(target)applyDamage(target,R.roll('5d6'),u);break;}
      case 'hold_person':case 'hold_person_p':{if(target)target.held=true;break;}
      case 'haste':{u.haste=true;break;}
      case 'invisibility':{u.hidden=true;break;}
      case 'slow':{if(target)target.slow=true;break;}
      case 'cone_of_cold':{foes.forEach(function(f){if(hasLine(u,f))applyDamage(f,R.roll('8d8'),u);});break;}
      case 'ice_storm':{foes.forEach(function(f){if(cheb(u,f)<=3)applyDamage(f,R.roll('2d8'),u);});break;}
      case 'stinking_cloud':case 'web':{if(target)target.clouded=5;break;}
      case 'acid_arrow':{if(target)applyDamage(target,R.roll('3d4'),u);break;}
      case 'scare':case 'fear':{foes.forEach(function(f){if(Math.random()<0.5)f.fleeing=true;});break;}
      case 'blindness':case 'cause_blindness':{if(target)target.blinded=4;break;}
      case 'mirror_image':{u.images=2;break;}
      case 'strength':{u.strengthBonus=2;break;}
      case 'dispel_magic':case 'dispel_magic_p':{if(target){target.fx={};target.hidden=false;}break;}
      case 'cure_light_wounds':{u.hp=Math.min(u.maxhp,u.hp+R.roll('1d8'));break;}
      case 'bless':{u.blessed=true;break;}
      case 'protection_from_evil':{u.protEvil=5;break;}
      case 'command':{if(target)target.fleeing=true;break;}
      case 'cause_light_wounds':{if(target)applyDamage(target,R.roll('1d8'),u);break;}
      case 'magical_stone':{if(target)applyDamage(target,R.roll('1d4')+cl,u);break;}
      case 'aid':{u.blessed=true;u.hp=Math.min(u.maxhp,u.hp+1);break;}
      case 'slow_poison':{u.poisonT=0;break;}
      case 'silence':{foes.forEach(function(f){if(cheb(u,f)<=3)f.silenced=4;});break;}
      case 'resist_fire_cold':{u.resistFC=5;break;}
      case 'prayer':{u.prayer=true;break;}
      case 'remove_paralysis':{u.held=false;u.stunned=0;break;}
      case 'magical_vestment':{u.vestment=5;break;}
      case 'cure_blindness':{u.blinded=0;break;}
      case 'cure_serious_wounds':{u.hp=Math.min(u.maxhp,u.hp+R.roll('2d8+1'));break;}
      case 'neutralize_poison':{u.poisonT=0;break;}
      case 'cause_serious_wounds':{if(target)applyDamage(target,R.roll('2d8+1'),u);break;}
      case 'free_action':{u.freeAction=5;break;}
      case 'protection_evil_10':{u.protEvil=5;break;}
      case 'cure_critical_wounds':{u.hp=Math.min(u.maxhp,u.hp+R.roll('3d8+3'));break;}
      case 'flame_strike':{foes.forEach(function(f){if(cheb(u,f)<=2)applyDamage(f,R.roll('5d6+5'),u);});break;}
      case 'cause_critical_wounds':{if(target)applyDamage(target,R.roll('3d8+3'),u);break;}
      case 'slay_living':{if(target&&target.maxhp<=8)applyDamage(target,50,u);break;}
      case 'dispel_evil':{u.fleeing=true;break;}
      case 'harm':{if(target)applyDamage(target,R.roll('8d6'),u);break;}
      case 'holy_word':{if(target)target.hp=0,target.alive=false;break;}
      case 'destruction':{if(target)applyDamage(target,R.roll('15d6'),u);break;}
      case 'heal':{u.hp=Math.min(u.maxhp,u.maxhp-1);u.held=false;break;}
      case 'chain_lightning':{if(target)applyDamage(target,R.roll('5d6'),u);break;}
      case 'disintegrate':{if(target&&Math.random()<0.5){target.hp=0;target.alive=false;}break;}
      case 'death_spell':{if(target&&target.maxhp<=15){target.hp=0;target.alive=false;}break;}
      case 'finger_of_death':{if(target){if(Math.random()<0.5){target.hp=0;target.alive=false;}else applyDamage(target,R.roll('6d6'),u);}}break;
      case 'power_word_stun':{if(target&&target.maxhp<=25)target.stunned=3;break;}
      case 'power_word_blind':{if(target&&target.maxhp<=25)target.blinded=999;break;}
      case 'meteor_swarm':{foes.forEach(function(f){if(cheb(u,f)<=3)applyDamage(f,R.roll('15d6'),u);});break;}
      case 'power_word_kill':{if(target&&target.maxhp<=40){target.hp=0;target.alive=false;}break;}
      case 'delayed_blast_fireball':{if(target)target.delayedFire=15;break;}
      case 'vampiric_touch':{if(target){var d=R.roll('1d6')*cl;applyDamage(target,d,u);u.hp=Math.min(u.maxhp,u.hp+d);}}break;
      default:break;
    }
    checkEnd();
  }

  /* ---------- auto battle ---------- */
  function autoPlayerTurn(u){
    // simple: move toward nearest foe, attack if adjacent
    var foes=enemiesOf('pc').filter(function(f){return f.alive&&!f.downed;});
    if(!foes.length){finishUnitTurn(u);return;}
    foes.sort(function(a,b){return dist(u,a)-dist(u,b);});
    var t=foes[0];
    // cast heal if hurt and has it
    if(u.char&&(u.hp<u.maxhp*0.5)&&u.char.mem&&(u.char.mem['cure_serious_wounds']||u.char.mem['cure_light_wounds']||u.char.mem['heal'])){
      var hurt=alliesOf('pc').filter(function(a){return a.alive&&a.hp<a.maxhp*0.6;}).sort(function(a,b){return a.hp/a.maxhp-b.hp/b.maxhp;})[0];
      if(hurt){var sid=hurt===u?(u.char.mem['heal']?'heal':u.char.mem['cure_serious_wounds']?'cure_serious_wounds':'cure_light_wounds'):(u.char.mem['heal']?'heal':u.char.mem['cure_serious_wounds']?'cure_serious_wounds':'cure_light_wounds');
        var res=castSpell(u,sid,hurt);if(res.ok){resolveSpell(u,sid,hurt);finishUnitTurn(u);return;}}
    }
    // attack spell if available and foe clustered
    if(u.char&&u.char.mem){
      var dmgSpells=['fireball','lightning_bolt','cone_of_cold','magic_missile','burning_hands'];
      for(var i=0;i<dmgSpells.length;i++){var sid2=dmgSpells[i];if(u.char.mem[sid2]>0){
        var res2=castSpell(u,sid2,t);if(res2.ok){resolveSpell(u,sid2,t);finishUnitTurn(u);return;}}}
    }
    if(!isAdjacent(u,t)){
      var reach=reachable(u);var best=null,bd=1e9;
      reach.tiles.forEach(function(tt){var d=dist({x:tt.x,y:tt.y},t);if(d<bd){bd=d;best=tt;}});
      if(best){u.x=best.x;u.y=best.y;checkOpportunity(u);}
    }
    var hits=u.attacksPerRound||1;
    for(var j=0;j<hits;j++){if(!u.alive||!t.alive)break;if(isAdjacent(u,t))attackUnit(u,t);else break;}
    finishUnitTurn(u);
  }

  /* ---------- player command API ---------- */
  function cmdMove(tx,ty){ if(!currentUnit||currentUnit.side!=='pc')return false; var r=playerMove(currentUnit,tx,ty); draw(); return r; }
  function cmdAttack(target){ if(!currentUnit)return false; attackUnit(currentUnit,target); checkEnd(); draw(); return true; }
  function cmdCast(sid,tid){ if(!currentUnit)return false; var res=castSpell(currentUnit,sid,tid); if(res.ok){resolveSpell(currentUnit,sid,tid);} draw(); return res; }
  function cmdEndTurn(){ if(!currentUnit)return; finishUnitTurn(currentUnit); draw(); }
  function cmdFlee(){ if(!currentUnit)return; var u=currentUnit; var edge=u.side==='pc'?0:W-1; u.fled=true;u.gone=true;clog(u.name+' flees!'); finishUnitTurn(u); draw(); }
  function cmdBandage(target){ if(!currentUnit)return; target.hp=Math.min(target.maxhp,target.hp+R.roll('1d8'));clog(target.name+' is bandaged.','good'); finishUnitTurn(currentUnit); draw(); }
  function cmdHide(u){ u.hidden=true;clog(u.name+' hides.','magic'); finishUnitTurn(u); draw(); }
  function cmdUseItem(u,itemId,target){ /* simplified: potion heal */
    var it=DB.item(itemId);if(!it)return{ok:false};
    if(it.heal){var amt=R.roll(it.heal);target.hp=Math.min(target.maxhp,target.hp+amt);clog(target.name+' uses '+it.n+' ('+amt+' HP).','good');}
    else if(it.t==='x'){var sid=it.spell;var res=castSpell(u,sid,target);if(res.ok)resolveSpell(u,sid,target);else return res;}
    else if(it.t==='d'){ /* device: cast power */ var pw=it.powers&&it.powers[0];if(pw){var res=castSpell(u,pw,target);if(res.ok){resolveSpell(u,pw,target);it.charges=(it.charges||1)-1;}}}
    else if(it.t==='p'&&it.poison){target.poisonT=0;clog(target.name+' is cured.','good');}
    finishUnitTurn(u);draw();return{ok:true};
  }
  function setAuto(v){autoBattle=!!v;if(autoBattle&&!currentUnit)nextTurn();}
  function isAuto(){return autoBattle;}
  function stopAutoBattle(){autoBattle=false;stopAuto=true;}
  function current(){return currentUnit;}
  function isActive(){return active;}
  function getLog(){return log;}
  function getUnits(){return units;}
  function getGrid(){return grid;}
  function getMoveTargets(){return moveTargets;}
  function getRound(){return round;}
  function pickUnit(sx,sy){var p=pick(sx,sy);return unitAt(p.x,p.y);}
  function tileAt(sx,sy){var p=pick(sx,sy);return{tile:p,cell:cellAt(p.x,p.y),unit:unitAt(p.x,p.y)};}

  /* ---------- render ---------- */
  function draw(){
    if(!ctx)return;
    ctx.clearRect(0,0,bw,bh);
    // background
    ctx.fillStyle='#0d0e13';ctx.fillRect(0,0,bw,bh);
    var theme=terrainTheme(spec);
    // draw tiles
    for(var y=0;y<H;y++)for(var x=0;x<W;x++){
      var c=cellAt(x,y);var p=iso(x,y);
      var diamond=[[p.x,p.y-18*scale],[p.x+36*scale,p.y],[p.x,p.y+18*scale],[p.x-36*scale,p.y]];
      // top face
      ctx.beginPath();diamond.forEach(function(pt,i){i?ctx.lineTo(pt[0],pt[1]):ctx.moveTo(pt[0],pt[1]);});ctx.closePath();
      var base=tileColor(c,theme,x,y);
      ctx.fillStyle=base;ctx.fill();
      // edges
      ctx.strokeStyle='rgba(0,0,0,.4)';ctx.lineWidth=1;ctx.stroke();
      // obstacles: draw block
      if(c.type!=='floor'&&c.type!=='void'){
        ctx.fillStyle=obstacleColor(c,theme);
        ctx.beginPath();
        ctx.moveTo(p.x-36*scale,p.y);ctx.lineTo(p.x,p.y+18*scale);ctx.lineTo(p.x,p.y+18*scale-30*scale);ctx.lineTo(p.x-36*scale,p.y-30*scale);ctx.closePath();ctx.fill();
        ctx.beginPath();
        ctx.moveTo(p.x+36*scale,p.y);ctx.lineTo(p.x,p.y+18*scale);ctx.lineTo(p.x,p.y+18*scale-30*scale);ctx.lineTo(p.x+36*scale,p.y-30*scale);ctx.closePath();ctx.fill();
        ctx.fillStyle='rgba(0,0,0,.3)';
        ctx.beginPath();ctx.moveTo(p.x-36*scale,p.y-30*scale);ctx.lineTo(p.x,p.y-12*scale);ctx.lineTo(p.x+36*scale,p.y-30*scale);ctx.lineTo(p.x,p.y-48*scale);ctx.closePath();ctx.fill();
      }
    }
    // move targets
    if(moveTargets){moveTargets.tiles.forEach(function(t){var p=iso(t.x,t.y);ctx.fillStyle='rgba(80,160,255,.25)';ctx.beginPath();ctx.ellipse(p.x,p.y,20*scale,10*scale,0,0,Math.PI*2);ctx.fill();});}
    // units sorted by y
    var sorted=units.filter(function(u){return u.alive&&!u.gone;}).sort(function(a,b){return (a.x+a.y)-(b.x+b.y);});
    sorted.forEach(function(u){drawUnit(u);});
    // hover info
    if(hover){var p=iso(hover.x,hover.y);ctx.fillStyle='rgba(255,255,255,.1)';ctx.beginPath();ctx.ellipse(p.x,p.y,22*scale,11*scale,0,0,Math.PI*2);ctx.fill();}
    // round/actor HUD
    ctx.fillStyle='#e9e2cf';ctx.font='14px Georgia';ctx.textAlign='left';
    ctx.fillText('Round '+round+(currentUnit?' — '+currentUnit.name+(currentUnit.side==='pc'?' (you)':''):'') ,10,20);
    ctx.textAlign='right';ctx.fillText(autoBattle?'AUTO-BATTLE':'',bw-10,20);
    // log
    ctx.textAlign='left';ctx.font='11px Georgia';
    var ly=bh-10;var shown=0;
    for(var i=log.length-1;i>=0&&shown<5;i--,shown++){
      ctx.fillStyle=log[i].cls==='bad'?'#d05a4e':log[i].cls==='good'?'#6fbf73':log[i].cls==='magic'?'#b48ad6':log[i].cls==='round'?'#e3b54a':'#9a917c';
      ctx.fillText(log[i].t.slice(0,90),10,ly);ly-=14;
    }
  }
  function tileColor(c,theme,x,y){
    var v=(x*7+y*13)%5;
    if(c.type==='void')return'#0a0a10';
    if(c.type==='wall')return theme==='street'?'#5a544a':'#3a3f4d';
    if(c.type==='rock')return'#4a443c';
    if(c.type==='pillar')return'#5a5248';
    if(c.type==='tree')return'#2c4a24';
    if(c.type==='water')return'#2a4a6a';
    if(c.type==='ice')return'#7a9ab8';
    if(c.type==='snow')return'#c8d0d8';
    if(c.type==='reeds')return'#4a5a44';
    if(c.type==='mud')return'#4a3a2a';
    if(c.type==='sarc')return'#5a5a60';
    if(c.type==='banner')return'#6a3a3a';
    if(c.type==='stalag')return'#5a5a60';
    if(c.type==='ruin')return'#5a5248';
    if(c.type==='brush')return'#3d5a2e';
    if(c.type==='floor'){
      var base=theme==='street'?'#6a6258':theme==='cave'?'#3a3630':theme==='crypt'?'#4a4438':theme==='keep'?'#5a5248':theme==='swamp'?'#4a5a44':theme==='frozen'?'#8a9ab0':theme==='grass'?'#3d5a2e':'#4a4a50';
      return shade(base,v*3-6);
    }
    return'#333';
  }
  function obstacleColor(c,theme){
    if(c.type==='wall')return theme==='street'?'#4a443c':'#2e3240';
    if(c.type==='rock')return'#3a342c';
    if(c.type==='pillar')return'#4a443c';
    if(c.type==='tree')return'#1e3a1a';
    if(c.type==='water')return'#1e3a56';
    if(c.type==='ice')return'#5a7a98';
    if(c.type==='snow')return'#a8b8c8';
    if(c.type==='reeds')return'#3a4a34';
    if(c.type==='sarc')return'#4a4a50';
    if(c.type==='banner')return'#5a2e2e';
    if(c.type==='stalag')return'#4a4a50';
    if(c.type==='ruin')return'#4a443c';
    if(c.type==='brush')return'#2c4a24';
    return'#333';
  }
  function shade(hex,amt){
    var n=parseInt(hex.slice(1),16);var r=n>>16,g=(n>>8)&255,b=n&255;
    r=Math.max(0,Math.min(255,r+amt));g=Math.max(0,Math.min(255,g+amt));b=Math.max(0,Math.min(255,b+amt));
    return'rgb('+r+','+g+','+b+')';
  }
  function drawUnit(u){
    var p=iso(u.x,u.y);
    var h=(u.side==='pc'?70:60)*(u.monster&&u.monster.size==='G'?1.8:u.monster&&u.monster.size==='L'?1.4:1)*scale;
    // shadow
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(p.x,p.y,18*scale,8*scale,0,0,Math.PI*2);ctx.fill();
    // figure
    var desc=u.fig||{kind:'humanoid'};
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(h/100,h/100);
    var pose=u.downed?'dead':u.asleep?'sit':'idle';
    FIG.drawFig(ctx,desc,0,0,100,{pose:pose,t:Date.now()/1000});
    ctx.restore();
    // hp bar
    var bwid=36*scale;
    ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(p.x-bwid/2,p.y-h-6,bwid,4);
    ctx.fillStyle=u.side==='pc'?'#6fbf73':'#d05a4e';
    ctx.fillRect(p.x-bwid/2,p.y-h-6,bwid*Math.max(0,u.hp/u.maxhp),4);
    // labels
    ctx.fillStyle=u.side==='pc'?'#9ac8ff':'#ff9a8a';ctx.font='10px Georgia';ctx.textAlign='center';
    ctx.fillText(u.name.slice(0,14),p.x,p.y-h-10);
    if(u.hidden)ctx.fillStyle='#b48ad6',ctx.fillText('hidden',p.x,p.y-h-22);
    if(u.fleeing)ctx.fillStyle='#e3b54a',ctx.fillText('fleeing',p.x,p.y-h-22);
    if(u.downed)ctx.fillStyle='#d05a4e',ctx.fillText('DOWN',p.x,p.y-h-22);
    // selected ring
    if(u===currentUnit){ctx.strokeStyle='#e3b54a';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,22*scale,11*scale,0,0,Math.PI*2);ctx.stroke();}
    if(u===hover){ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(p.x,p.y,24*scale,12*scale,0,0,Math.PI*2);ctx.stroke();}
  }

  /* input handlers bound by game.js */
  function onClick(sx,sy){
    if(!active||!currentUnit||currentUnit.side!=='pc')return null;
    var t=tileAt(sx,sy);
    if(t.unit){
      if(t.unit.side==='foe')return{action:'attack',unit:t.unit};
      return{action:'select',unit:t.unit};
    }
    if(moveTargets&&moveTargets.dist[t.tile.x+','+t.tile.y]!=null){
      return{action:'move',x:t.tile.x,y:t.tile.y};
    }
    return{action:'tile',x:t.tile.x,y:t.tile.y};
  }
  function onHover(sx,sy){hover=tileAt(sx,sy).tile;draw();}
  function clearHover(){hover=null;draw();}

  return{start:start,isActive:isActive,current:current,cmdMove:cmdMove,cmdAttack:cmdAttack,
    cmdCast:cmdCast,cmdEndTurn:cmdEndTurn,cmdFlee:cmdFlee,cmdBandage:cmdBandage,cmdHide:cmdHide,
    cmdUseItem:cmdUseItem,setAuto:setAuto,isAuto:isAuto,stopAutoBattle:stopAutoBattle,getLog:getLog,
    getUnits:getUnits,getGrid:getGrid,getMoveTargets:getMoveTargets,getRound:getRound,
    pickUnit:pickUnit,tileAt:tileAt,onClick:onClick,onHover:onHover,clearHover:clearHover,
    draw:draw,castSpell:castSpell,resolveSpell:resolveSpell,reachable:reachable,W:W,H:H,TILE:TILE};
})();
