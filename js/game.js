/* game.js — state, save/load, bootstrap, exploration loop, encounters,
   shops/inns, autosave. Namespace: Game. */
'use strict';
var Game = (function(){

  var G=null;
  var mode='title'; // title|campaign|assembly|explore|combat|overland|dead
  var anim=null; // {fx,fy,tx,ty,t0,dur}
  var keys={}, lastT=0;
  var pendingMove=null;

  /* ================= bootstrap ================= */
  function boot(){
    V3.init(document.getElementById('view3d'));
    Over.init(document.getElementById('overCanvas'));
    MapView.init(document.getElementById('fullmap'));
    NavPad.init(document.getElementById('navpad'));
    bindTitle();
    requestAnimationFrame(loop);
    UI.log('Welcome to Emberfall.','gold');
  }
  function bindTitle(){
    document.getElementById('btn-new').onclick=function(){showCampaign();};
    document.getElementById('btn-continue').onclick=function(){var s=loadAuto();if(s){startGame(s);UI.log('Game restored.','gold');}else UI.log('No saved game found.','bad');};
    document.getElementById('btn-load').onclick=function(){showLoadMenu();};
    document.getElementById('btn-help-title').onclick=function(){showHelp();};
  }
  function showCampaign(){
    mode='campaign';
    document.getElementById('title').classList.add('hidden');
    document.getElementById('campaign').classList.remove('hidden');
    document.getElementById('assembly').classList.add('hidden');
    campaignRender();
  }
  function campaignRender(){
    var tabs=document.getElementById('campaign-tabs');
    var card=document.getElementById('campaign-card');
    tabs.innerHTML='';card.innerHTML='';
    MODULES.CAMPAIGNS.forEach(function(camp){
      var b=document.createElement('button');b.className='tab';b.textContent=camp.name;
      b.onclick=function(){campTab=camp;renderCamp();};
      tabs.appendChild(b);
    });
    function renderCamp(){
      card.innerHTML='';
      (campTab?campTab.mods:[]).forEach(function(mid){
        var adv=MODULES.get(mid);if(!adv)return;
        var d=document.createElement('div');d.className='adv-card';
        d.innerHTML='<h3>'+adv.code+' — '+adv.name+'</h3><div class="dim">Level '+adv.lvl+' · '+adv.size+' · '+(adv.length||'')+'</div><p>'+adv.blurb+'</p><div class="dim">'+adv.counts.areas+' areas · '+adv.counts.setBattles+' battles · '+adv.counts.chests+' chests · '+adv.counts.commissions+' commissions</div>';
        var btn=document.createElement('button');btn.className='btn primary';btn.textContent='Select';
        btn.onclick=function(){G=G||newState();G.adventure=mid;showAssembly();};
        d.appendChild(btn);card.appendChild(d);
      });
    }
    var first=document.createElement('button');first.className='tab active';first.textContent=MODULES.CAMPAIGNS[0].name;tabs.insertBefore(first,tabs.firstChild);
    campTab=MODULES.CAMPAIGNS[0];renderCamp();
  }
  var campTab=null;
  function showAssembly(){
    mode='assembly';
    document.getElementById('campaign').classList.add('hidden');
    document.getElementById('assembly').classList.remove('hidden');
    var adv=MODULES.get(G.adventure);
    document.getElementById('asm-mod').textContent=adv.name;
    if(!G.roster.length){
      // seed roster from pregens at adventure level
      DB.PREGENS.forEach(function(p){
        try{G.roster.push(R.makeCharacter({name:p.name,race:p.race,cls:p.cls,align:p.align,scores:p.scores,spec:p.spec,foe:p.foe,color:p.color,targetLevel:adv.lvl}));}catch(e){}
      });
    }
    renderRoster();
  }
  function renderRoster(){
    var wait=document.getElementById('roster-wait');
    var order=document.getElementById('party-order');
    wait.innerHTML='';order.innerHTML='';
    G.roster.forEach(function(c,i){
      var d=document.createElement('div');d.className='roster-item';d.dataset.idx=i;
      d.innerHTML='<b>'+c.name+'</b> <span class="dim">'+c.race+' '+c.cls+' L'+c.lvl+'</span>';
      d.onclick=function(){
        if(G.party.members.length>=6){UI.log('Party is full (6).','bad');return;}
        var idx=G.roster.indexOf(c);if(idx<0)return;
        G.party.members.push(c);G.roster.splice(idx,1);renderRoster();
      };
      wait.appendChild(d);
    });
    G.party.members.forEach(function(c,i){
      var li=document.createElement('li');li.textContent=c.name+' — '+c.cls+' '+c.lvl;
      li.style.cursor='pointer';li.title='Click to send back to roster';
      li.onclick=function(){var idx=G.party.members.indexOf(c);if(idx<0)return;G.roster.push(c);G.party.members.splice(idx,1);renderRoster();};
      order.appendChild(li);
    });
    document.getElementById('asm-gold').textContent=G.party.gold+' gp';
  }
  function bindAssembly(){
    document.getElementById('btn-asm-back').onclick=showCampaign;
    document.getElementById('btn-create').onclick=function(){openCreateDialog();};
    document.getElementById('btn-delhero').onclick=function(){
      if(G.selRoster==null)return;
      var c=G.roster[G.selRoster];G.roster.splice(G.selRoster,1);G.selRoster=null;renderRoster();
    };
    document.getElementById('btn-begin').onclick=function(){beginAdventure();};
  }
  function openCreateDialog(){
    var html='<h3>Create Hero</h3><div id="ccForm"></div><div class="row"><button id="ccOk" class="btn primary">Create</button><button id="ccCancel" class="btn">Cancel</button></div>';
    modal(html,function(root){
      var f=root.querySelector('#ccForm');
      f.innerHTML=ccFormHTML();
      root.querySelector('#ccCancel').onclick=closeModal;
      root.querySelector('#ccOk').onclick=function(){
        var name=f.querySelector('#ccName').value||'Hero';
        var race=f.querySelector('#ccRace').value, cls=f.querySelector('#ccClass').value,
            align=f.querySelector('#ccAlign').value, color=f.querySelector('#ccColor').value;
        var scores={};['str','dex','con','int','wis','cha'].forEach(function(k){scores[k]=+f.querySelector('#cc_'+k).value||10;});
        try{
          var c=R.makeCharacter({name:name,race:race,cls:cls,align:align,scores:scores,color:color||'#8a6a42'});
          G.roster.push(c);renderRoster();closeModal();
        }catch(e){alert(e.message||e);}
      };
    });
  }
  function ccFormHTML(){
    var races=Object.keys(R.RACES),classes=Object.keys(R.CLASSES);
    var aligns=R.ALIGNMENTS||['lawful_good','neutral_good','chaotic_good','lawful_neutral','true_neutral','chaotic_neutral','lawful_evil','neutral_evil','chaotic_evil'];
    var colors=['#8a6a42','#6a8a5a','#5a6a8a','#8a5a6a','#a08040','#7a7a7a','#c8a050','#4a6a7a'];
    var h='<div class="cc-grid">'
      +'<label>Name <input id="ccName" maxlength="20" value=""></label>'
      +'<label>Race <select id="ccRace">'+races.map(function(r){return'<option value="'+r+'">'+R.RACES[r].n+'</option>';}).join('')+'</select></label>'
      +'<label>Class <select id="ccClass">'+classes.map(function(c){return'<option value="'+c+'">'+R.CLASSES[c].n+'</option>';}).join('')+'</select></label>'
      +'<label>Alignment <select id="ccAlign">'+aligns.map(function(a){return'<option value="'+a+'">'+(R.ALIGN_NAMES?R.ALIGN_NAMES[a]||a:a)+'</option>';}).join('')+'</select></label>'
      +'<label>Color <select id="ccColor">'+colors.map(function(c){return'<option value="'+c+'">'+c+'</option>';}).join('')+'</select></label>'
      +'</div><div class="cc-scores">';
    ['str','dex','con','int','wis','cha'].forEach(function(k){
      h+='<label>'+k.toUpperCase()+' <input id="cc_'+k+'" type="number" min="3" max="18" value="10"></label>';
    });
    h+='</div><div class="dim">Roll 3d6 drop lowest, or set manually (10 = average).</div>';
    return h;
  }
  function beginAdventure(){
    var adv=MODULES.get(G.adventure);
    if(!adv){UI.log('No adventure selected.','bad');return;}
    if(G.party.members.length===0){UI.log('You need at least one hero.','bad');return;}
    G.time=8*60;G.march=0;G.flags={};G.doneEv={};G.chests={};G.doors={};G.secrets={};G.mods={};G.explored={};G.seen={};G.seenEver={};
    G.journal={quests:[],rumors:[],map:{}};
    G.cell=stateCell;
    // advance characters to module level
    G.party.members.forEach(function(c){if(c.lvl<adv.lvl)R.advanceTo(c,adv.lvl);});
    // start at hub map
    var hub=adv.hub||adv.maps[0];
    enterMap(hub,adv);
    UI.log(adv.intro||adv.blurb,'gold');
    closeModal();
    document.getElementById('assembly').classList.add('hidden');
    document.getElementById('game').classList.remove('hidden');
    mode='explore';
    autosave();
  }

  /* ================= state ================= */
  function newState(){
    return{
      v:1, adventure:null, roster:[], party:{members:[],gold:0,items:{}},
      selRoster:null, time:8*60, march:0,
      curMap:null,x:0,y:0,dir:0,
      seen:{},seenEver:{},explored:{},mods:{},doors:{},secrets:{},chests:{},doneEv:{},flags:{},ground:{},
      journal:{quests:[],rumors:[],map:{}}
    };
  }

  /* ================= map entry ================= */
  function enterMap(mapId,adv){
    var map=DB.map(mapId);if(!map){UI.log('Missing map '+mapId,'bad');return;}
    var isWild=!!map.overland||!!map.wild;
    G.curMap=mapId;
    var s=map.grid[0].length;
    if(!G.seen[mapId])G.seen[mapId]=new Uint8Array(map.grid.length*s);
    if(!G.seenEver[mapId])G.seenEver[mapId]=new Uint8Array(map.grid.length*s);
    // position: map.start or find spawn
    var sp=map.start||findSpawn(map);
    G.x=sp.x;G.y=sp.y;G.dir=sp.dir||0;
    if(isWild){mode='overland';Over.enter(mapId,G);}
    else{mode='explore';V3.prepare(map,G.mods[mapId],G.seen[mapId]);markExplored(mapId,G.x,G.y);}
    document.getElementById('overCanvas').classList.toggle('hidden',!isWild);
    document.getElementById('view3d').classList.toggle('hidden',isWild);
    document.getElementById('combatCanvas').classList.toggle('hidden',true);
    updateHUD(map);
    Watch.clear(mapId);
    autosave();
  }
  function findSpawn(map){
    // first '.' or 'G' or site tile
    for(var y=0;y<map.grid.length;y++)for(var x=0;x<map.grid[0].length;x++){
      var ch=map.grid[y][x];
      if(ch==='.'||ch===','||ch==='G')return{x:x+0.5,y:y+0.5,dir:0};
    }
    return{x:1.5,y:1.5,dir:0};
  }
  function updateHUD(map){
    var loc=document.getElementById('hud-loc');
    if(loc)loc.textContent=map.name||map.id;
    var t=document.getElementById('hud-time');
    if(t)t.textContent=Over.fmtTime(G.time);
    var gd=document.getElementById('hud-gold');
    if(gd)gd.textContent=G.party.gold+' gp';
    var ahead=document.getElementById('hud-ahead');
    if(ahead){var a=aheadInfo();ahead.textContent=a||'—';}
    renderPartyDrawer();
  }
  function aheadInfo(){
    var map=DB.map(G.curMap);if(!map)return'';
    var ch=cellCh(G.curMap,G.x,G.y);
    if(map.sites&&ch&&map.sites[ch])return map.sites[ch].name;
    // look ahead one cell
    var dirs=[[0,-1],[1,0],[0,1],[-1,0]];
    var d=dirs[G.dir&3];
    var nx=Math.floor(G.x+d[0]),ny=Math.floor(G.y+d[1]);
    var ch2=cellCh(G.curMap,nx,ny);
    if(ch2&&map.sites&&map.sites[ch2])return map.sites[ch2].name+' →';
    return'';
  }
  function cellCh(mapId,x,y){var m=DB.map(mapId);if(!m)return null;var ix=Math.floor(x),iy=Math.floor(y);if(iy<0||iy>=m.grid.length||ix<0||ix>=m.grid[0].length)return null;return m.grid[iy][ix];}
  function stateCell(x,y){var m=DB.map(G.curMap);if(!m)return null;var ix=Math.floor(x),iy=Math.floor(y);if(iy<0||iy>=m.grid.length||ix<0||ix>=m.grid[0].length)return null;return m.grid[iy][ix];}
  function markExplored(mapId,x,y){
    var map=DB.map(mapId);if(!map)return;
    var s=map.grid[0].length;
    if(!G.seen[mapId])G.seen[mapId]=new Uint8Array(map.grid.length*s);
    if(!G.seenEver[mapId])G.seenEver[mapId]=new Uint8Array(map.grid.length*s);
    var r=3;
    for(var dy=-r;dy<=r;dy++)for(var dx=-r;dx<=r;dx++){
      if(dx*dx+dy*dy>r*r)continue;
      var nx=Math.floor(x)+dx,ny=Math.floor(y)+dy;
      if(nx<0||ny<0||nx>=s||ny>=map.grid.length)continue;
      var idx=ny*s+nx;
      G.seen[mapId][idx]=1;G.seenEver[mapId][idx]=1;
    }
  }

  /* ================= movement ================= */
  function tryMoveLocal(dx,dy){
    if(mode!=='explore')return;
    var map=DB.map(G.curMap);
    var nx=G.x+dx,ny=G.y+dy;
    if(!walkable(map,nx,ny))return;
    // door handling
    var ch=cellCh(G.curMap,nx,ny);
    if(ch==='D'||ch==='L'||ch==='S'){
      if(!tryOpenDoor(map,nx,ny,ch))return;
    }
    G.x=nx;G.y=ny;G.dir=dirIndex(dx,dy);
    anim={fx:G.x-dx,fy:G.y-dy,tx:G.x,ty:G.y,t0:performance.now(),dur:140};
    markExplored(G.curMap,G.x,G.y);
    advanceTime(1);
    postMove(map);
    maybeEncounter(map);
    autosave();
  }

  /* ---------- post-move triggers: links, gates, locs, ev ---------- */
  function postMove(map){
    var ch=cellCh(G.curMap,G.x,G.y);
    if(ch===null)return;
    // stairs / links
    if((ch==='>'||ch==='<')&&map.links&&map.links[ch]){
      var l=map.links[ch];if(l){enterMap(l.map);G.x=l.x+0.5;G.y=l.y+0.5;markExplored(l.map,G.x,G.y);updateHUD(DB.map(l.map));return;}
    }
    // gate to wilderness
    if(ch==='G'&&map.gate&&map.gate.to){
      var wildId=map.gate.to;
      // find the site in wild map that leads back here, else home
      var wm=DB.map(wildId),pos=null;
      for(var k in (wm.sites||{})){var s=wm.sites[k];if(s.enter&&s.enter.map===map.id){pos={x:s.x,y:s.y};break;}}
      if(!pos)pos=findWildHome(wm);
      enterMap(wildId);G.x=pos.x;G.y=pos.y;markExplored(wildId,G.x,G.y);updateHUD(wm);UI.log('You step out into the wilds.','dim');return;
    }
    // numbered locations (town buildings)
    if(/[0-9]/.test(ch)&&map.locs&&map.locs[ch]){visitLoc(map.locs[ch]);return;}
    // event tiles (letters)
    if(/[a-z]/.test(ch)&&map.ev&&map.ev[ch]){
      var e=map.ev[ch],ek=G.curMap+':'+ch;
      if(e.enc)return; // Watch handles
      if(e.chest){lootChest(map,ch,e);return;}
      if(e.text&&!G.doneEv[ek]){G.doneEv[ek]=1;UI.log(e.text,e.gold?'gold':'');if(e.gold)G.party.gold+=R.roll(e.gold);if(e.items)e.items.forEach(function(id){var it=DB.item(id);if(it)G.party.items[it.id]=(G.party.items[it.id]||0)+1;});}
    }
  }
  function findWildHome(wm){
    for(var k in (wm.sites||{})){var s=wm.sites[k];if(s.home)return{x:s.x,y:s.y};}
    return{x:wm.grid[0].length/2|0,y:2};
  }
  function visitLoc(kind){
    var shopMap={inn:'inn',tavern:'tavern',shrine:'shrine',hall:'hall',train:'train',yard:'train'};
    var sk=kind.indexOf('shop_')===0?kind:shopMap[kind];
    if(sk==='inn'){innDialog();return;}
    if(sk==='shrine'){shrineDialog();return;}
    if(sk==='hall'){hallDialog();return;}
    if(sk==='train'||sk==='yard'){trainDialog();return;}
    if(sk==='tavern'){tavernDialog();return;}
    if(DB.SHOPS[sk]){openShop(sk);return;}
    UI.log(kind+': nothing to do here.','dim');
  }
  function innDialog(){
    modal('<h3>Inn</h3><p>A warm bed, a hot meal, and a purse lighter by '+ (5*G.party.members.length) +' gp.</p><div class="row"><button id="innYes" class="btn primary">Rest (8h)</button><button data-close class="btn">Leave</button></div>',function(r){
      r.querySelector('#innYes').onclick=function(){var cost=5*G.party.members.length;if(G.party.gold<cost){UI.log('Not enough gold.','bad');return;}G.party.gold-=cost;G.time=(G.time+8*60)%1440;G.party.members.forEach(function(c){if(!c.dead)c.hp=c.maxhp;});UI.log('A restful night.','good');closeModal();autosave();};
      r.querySelectorAll('[data-close]').forEach(function(b){b.onclick=closeModal;});
    });
  }
  function shrineDialog(){
    var key='shrine:'+G.curMap+':'+G.x+','+G.y;
    modal('<h3>Shrine</h3><p>The altar light warms you. (Once per visit.)</p><div class="row"><button id="shrYes" class="btn primary">Pray</button><button data-close class="btn">Leave</button></div>',function(r){
      r.querySelector('#shrYes').onclick=function(){
        if(!G.flags[key]){G.flags[key]=1;G.party.members.forEach(function(c){if(!c.dead){c.hp=Math.min(c.maxhp,c.hp+R.roll('2d8'));}});UI.log('You feel restored.','good');}
        else UI.log('The shrine is quiet.','dim');
        closeModal();
      };
      r.querySelectorAll('[data-close]').forEach(function(b){b.onclick=closeModal;});
    });
  }
  function hallDialog(){
    var qs=(DB.QUEST_ORDER[hallKey()]||[]).concat(G.adventure?[G.adventure]:[]);
    var h='<h3>Adventurers\' Hall</h3><p class="dim">Commissions and rumors.</p>';
    qs.forEach(function(qid){var q=DB.QUESTS[qid];if(q)h+='<div class="j-quest"><b>'+q.title+'</b><div class="dim">'+(q.giver||'')+'</div><p>'+q.offer+'</p></div>';});
    var adv=MODULES.get(G.adventure);
    if(adv&&(adv.rumors||[]).length){h+='<h3>Rumors</h3>';adv.rumors.forEach(function(r){h+='<div class="j-rumor">'+r+'</div>';Journal.rumor(G,r);});}
    h+='<div class="row"><button data-close class="btn">Leave</button></div>';
    modal(h,function(r){r.querySelectorAll('[data-close]').forEach(function(b){b.onclick=closeModal;});});
  }
  function hallKey(){var m=DB.map(G.curMap);return m&&(m.id||G.curMap);}
  function trainDialog(){
    modal('<h3>Training Hall</h3><p>Sparring improves your edge. (Small XP, once per day.)</p><div class="row"><button id="trYes" class="btn primary">Train</button><button data-close class="btn">Leave</button></div>',function(r){
      r.querySelector('#trYes').onclick=function(){
        var key='train:'+Math.floor(G.time/1440);
        if(G.flags[key]){UI.log('Already trained today.','dim');closeModal();return;}
        G.flags[key]=1;var xp=10*G.party.members.length;G.party.members.forEach(function(c){if(!c.dead)c.xp=(c.xp||0)+xp;});
        UI.log('Training pays off: +'+xp+' XP each.','good');closeModal();
      };
      r.querySelectorAll('[data-close]').forEach(function(b){b.onclick=closeModal;});
    });
  }
  function tavernDialog(){
    var lines=['"Heard the cellars crawl? Watch the brewery."','"Wolves thick as crows on the north road."','"The moor takes another. Watch your step."'];
    var adv=MODULES.get(G.adventure);
    if(adv&&adv.rumors&&adv.rumors.length)lines=adv.rumors.concat(lines);
    var line=lines[Math.floor(Math.random()*lines.length)];
    Journal.rumor(G,line);
    modal('<h3>Tavern</h3><p class="dim">'+line+'</p><div class="row"><button data-close class="btn">Leave</button></div>',function(r){r.querySelectorAll('[data-close]').forEach(function(b){b.onclick=closeModal;});});
  }
  function lootChest(map,ch,e){
    var ck=G.curMap+':'+ch;
    if(G.chests[G.curMap]&&G.chests[G.curMap][ch]){UI.log('Empty.','dim');return;}
    G.chests[G.curMap]=G.chests[G.curMap]||{};G.chests[G.curMap][ch]=1;
    var chest=e.chest||e;
    var gold=chest.gold?R.roll(chest.gold):0;
    var items=(chest.items||[]).slice();
    if(gold)G.party.gold+=gold;
    items.forEach(function(id){var it=DB.item(id);if(it)G.party.items[it.id]=(G.party.items[it.id]||0)+1;});
    var txt=(chest.text||'You find a chest.')+' '+(gold?gold+' gp':'')+(items.length?' and '+items.map(function(i){return DB.item(i).n;}).join(', '):'')+'.';
    UI.log(txt,'gold');
    Journal.checkTriggers(G,{type:'collectItem',itemId:items[0]});
  }
  function dirIndex(dx,dy){
    if(dx>0&&dy===0)return 2;if(dx<0&&dy===0)return 6;
    if(dy>0&&dx===0)return 4;if(dy<0&&dx===0)return 0;
    if(dx>0&&dy>0)return 3;if(dx<0&&dy>0)return 5;
    if(dx>0&&dy<0)return 1;return 7;
  }
  function walkable(map,x,y){
    var ch=cellCh(map.id,x,y);
    if(ch===null)return false;
    var kind=V3.cellKind(map,ch,{door:false,secret:false});
    return !kind.solid;
  }
  function tryOpenDoor(map,x,y,ch){
    var key=x+','+y;
    G.mods[G.curMap]=G.mods[G.curMap]||{};
    function opened(msg){G.mods[G.curMap][key]='.';V3.prepare(map,G.mods[G.curMap],G.seen[G.curMap]);UI.log(msg);return true;}
    if(ch==='D'){return opened('You open the door.');}
    if(ch==='L'){
      // thief pick or key
      var key=hasKeyFor(map,x,y);
      if(key){return opened('Unlocked with '+DB.item(key).n+'.');}
      var thief=bestThief();
      if(thief){var skill=R.thiefSkill(thief,'openLocks');if(Math.random()*100<skill){return opened(thief.name+' picks the lock.');}UI.log('The lock holds firm.','bad');return false;}
      UI.log('Locked tight.','dim');return false;
    }
    if(ch==='S'){
      var thief2=bestThief();
      if(thief2){var s=R.thiefSkill(thief2,'findTraps');if(Math.random()*100<s){G.secrets[G.curMap]=G.secrets[G.curMap]||{};G.secrets[G.curMap][key]=1;return opened('Secret door found!');}UI.log('Nothing there.','dim');return false;}
      UI.log('A plain wall.','dim');return false;
    }
    return false;
  }
  function bestThief(){var t=null;G.party.members.forEach(function(c){if(!c.dead&&c.cls==='T'&&(!t||R.thiefSkill(c,'openLocks')>R.thiefSkill(t,'openLocks')))t=c;});return t;}
  function hasKeyFor(map,x,y){
    // crude: if any quest item key matches
    for(var id in G.party.items){var it=DB.item(id);if(it&&(it.id.indexOf('key')>=0||it.key)){return it.id;}}
    return null;
  }

  /* ================= encounters ================= */
  function maybeEncounter(map){
    // local maps: check Watch anchors near party
    var bands=Watch.bandsNear(G,Math.floor(G.x),Math.floor(G.y),2);
    for(var i=0;i<bands.length;i++){
      var b=bands[i];
      if(Watch.notices(G,b)){startCombat(b);return;}
    }
  }
  function advanceTime(mins){
    G.time=(G.time+mins)%1440;
    G.march+=mins;
    if(G.march>=600){G.march=0;G.party.members.forEach(function(c){if(!c.dead)c.hp=Math.max(1,c.hp-Math.ceil(c.maxhp*0.1));});UI.log('The long march wearies the party.','dim');}
  }

  /* ================= combat ================= */
  function startCombat(bandOrSpec){
    mode='combat';
    document.getElementById('view3d').classList.add('hidden');
    document.getElementById('overCanvas').classList.add('hidden');
    document.getElementById('combatCanvas').classList.remove('hidden');
    var spec;
    if(bandOrSpec.enemies){spec=bandOrSpec;} // overland spec
    else{
      var enemies=[];
      bandOrSpec.band.mons.forEach(function(md){
        var m=MON.byId(md.mid);if(!m)return;
        enemies.push({monster:m,count:1});
      });
      spec={enemies:enemies,party:G.party.members.filter(function(c){return!c.dead;}),theme:DB.map(G.curMap).name,mapName:DB.map(G.curMap).name};
      // surprise
      var s=Watch.surpriseRoll(G,bandOrSpec.band);
      spec.partySurprised=s.party;spec.enemySurprised=s.enemy;
    }
    if(!spec.enemies||!spec.enemies.length){UI.log('Nothing to fight.','dim');return;}
    UI.log('Combat!','bad');
    Combat.start(spec).then(function(res){
      endCombat(res);
    });
    bindCombatInput();
  }
  function endCombat(res){
    // apply results back to characters
    if(res.units){
      res.units.forEach(function(u){
        if(u.char&&u.side==='pc'){
          var c=u.char;c.hp=Math.max(0,u.hp);if(u.hp<=0)c.dead=true;
        }
      });
    }
    // XP
    if(res.result==='win'){
      var share=Math.floor(res.xp/Math.max(1,G.party.members.filter(function(c){return!c.dead;}).length));
      G.party.members.forEach(function(c){
        if(c.dead)return;
        c.xp=(c.xp||0)+share;
        while(R.canLevel&&R.canLevel(c)){try{R.advanceTo(c,c.lvl+1);}catch(e){break;}}
      });
      UI.log('Victory! +'+res.xp+' XP shared.','gold');
      Journal.checkTriggers(G,{type:'siteCleared',mapId:G.curMap});
    } else if(res.result==='lose'){
      UI.log('The party has fallen...','bad');
      // respawn at last town? simplified: reload autosave
      var s=loadAuto();if(s){G=s;enterMap(G.curMap);}else{location.reload();}
      return;
    }
    // return to map
    var map=DB.map(G.curMap);
    var isWild=map&&map.overland;
    document.getElementById('combatCanvas').classList.add('hidden');
    if(isWild){document.getElementById('overCanvas').classList.remove('hidden');mode='overland';Over.draw(G);}
    else{document.getElementById('view3d').classList.remove('hidden');mode='explore';V3.prepare(map,G.mods[G.curMap],G.seen[G.curMap]);}
    updateHUD(map);
    autosave();
  }
  function bindCombatInput(){
    var cv=document.getElementById('combatCanvas');
    cv.onclick=function(e){
      var r=cv.getBoundingClientRect();
      var sx=(e.clientX-r.left)*(cv.width/r.width),sy=(e.clientY-r.top)*(cv.height/r.height);
      var act=Combat.onClick(sx,sy);
      if(!act)return;
      if(act.action==='attack')Combat.cmdAttack(act.unit);
      else if(act.action==='move')Combat.cmdMove(act.x,act.y);
    };
    cv.onmousemove=function(e){
      var r=cv.getBoundingClientRect();
      var sx=(e.clientX-r.left)*(cv.width/r.width),sy=(e.clientY-r.top)*(cv.height/r.height);
      Combat.onHover(sx,sy);
    };
    cv.onmouseleave=function(){Combat.clearHover();};
    // keyboard
    document.onkeydown=function(e){
      if(mode!=='combat')return;
      if(e.key===' '){e.preventDefault();Combat.cmdEndTurn();}
      else if(e.key==='f'||e.key==='F'){Combat.cmdFlee();}
      else if(e.key==='a'||e.key==='A'){Combat.setAuto(!Combat.isAuto());}
    };
  }

  /* ================= overland ================= */
  function overlandStep(dir){
    if(mode!=='overland')return;
    var res=Over.tryStep(dir,G);
    if(!res.ok){UI.log(res.why||'Cannot go that way.','dim');return;}
    var mins=Over.marchMinutes(G,G.x,G.y);
    advanceTime(mins);
    // encounter check
    var enc=Over.encounterSpec(G);
    if(enc&&Math.random()<0.3){startCombat(enc);return;}
    // site check
    var s=Over.siteAt(Math.floor(G.x),Math.floor(G.y));
    if(s){var v=Over.visitSite(G);handleSiteResult(v,s);}
    Over.draw(G);updateHUD(DB.map(G.curMap));autosave();
  }
  function handleSiteResult(v,s){
    if(!v||!v.ok)return;
    var site=s.site;
    if(v.home){UI.log(v.text,'gold');/* maybe open shop */if(site.shop)openShop(site.shop);return;}
    if(v.enter){enterMap(v.enter);return;}
    if(v.fight){UI.log(v.text,'bad');var spec={enemies:[],party:G.party.members.filter(function(c){return!c.dead;}),theme:v.fight.theme||'wild',mapName:site.name};
      var fm=v.fight.mons||v.fight.enemies||(v.fight.enc?[{mons:v.fight.enc}]:[]);
      spec.enemies=bandToEnemies(fm.length&&fm[0]&&fm[0].mons?fm[0]:{mons:fm});
      startCombat(spec);return;}
    if(v.heal){G.party.members.forEach(function(c){if(!c.dead)c.hp=c.maxhp;});UI.log(v.text,'good');return;}
    if(v.hamlet){UI.log(v.text);if(v.shop)openShop(v.shop);return;}
    if(v.holy){G.party.members.forEach(function(c){if(!c.dead)c.xp=(c.xp||0)+(v.xp||10);});UI.log(v.text,'gold');return;}
    if(v.text)UI.log(v.text,v.xp?'gold':'');
    if(v.xp)G.party.members.forEach(function(c){if(!c.dead)c.xp=(c.xp||0)+Math.floor(v.xp/G.party.members.length);});
  }
  function bandToEnemies(enc){
    var out=[];
    function push(id,cnt){var m=MON.byId(id);if(m)out.push({monster:m,count:typeof cnt==='string'?R.roll(cnt):(cnt||1)});}
    (enc.mons||enc||[]).forEach(function(md){
      if(Array.isArray(md)){
        if(md.length>2){for(var i=0;i+1<md.length;i+=2)push(md[i],md[i+1]);}
        else push(md[0],md[1]);
      } else if(md&&md.monster)out.push(md);
      else if(typeof md==='string')push(md,1);
    });
    return out;
  }

  /* ================= shops / inn ================= */
  function openShop(shopId){
    var s=DB.SHOPS[shopId];
    if(s&&(s.kind==='inn'||s.kind==='tavern'||s.kind==='temple'||s.kind==='hall')){visitLoc(shopId);return;}
    modal(shopHTML(shopId),function(root){
      root.querySelectorAll('.shop-item').forEach(function(el){
        el.onclick=function(){
          var id=el.dataset.id;
          var priceEl=el.querySelector('.si-p');
          var price=priceEl?parseInt(priceEl.textContent)||0:0;
          var it=DB.item(id);
          var pseudo=null;
          if(!it&&id.indexOf('scroll_')===0){var sid=id.slice(7),sp=DB.SPELLS[sid];pseudo={id:id,n:'Scroll: '+(sp?sp.n:sid),t:'x',spell:sid};}
          if(G.party.gold<price){UI.log('Not enough gold.','bad');return;}
          G.party.gold-=price;
          if(pseudo){G.party.items[id]=(G.party.items[id]||0)+1;UI.log('Bought '+pseudo.n+'.','good');}
          else if(it){G.party.items[it.id]=(G.party.items[it.id]||0)+1;UI.log('Bought '+it.n+'.','good');}
          renderShop(root,shopId);updateHUD();
        };
      });
      root.querySelectorAll('[data-close]').forEach(function(b){b.onclick=closeModal;});
    });
  }
  function renderShop(root,shopId){root.innerHTML=shopHTML(shopId);bindShop(root,shopId);}
  function bindShop(root,shopId){
    root.querySelectorAll('.shop-item').forEach(function(el){el.onclick=function(){
      var id=el.dataset.id;var priceEl=el.querySelector('.si-p');var price=priceEl?parseInt(priceEl.textContent)||0:0;
      var it=DB.item(id);var pseudo=null;
      if(!it&&id.indexOf('scroll_')===0){var sid=id.slice(7),sp=DB.SPELLS[sid];pseudo={id:id,n:'Scroll: '+(sp?sp.n:sid)};}
      if(G.party.gold<price){UI.log('Not enough gold.','bad');return;}
      G.party.gold-=price;
      G.party.items[id]=(G.party.items[id]||0)+1;
      UI.log('Bought '+(pseudo?pseudo.n:it?it.n:id)+'.','good');renderShop(root,shopId);updateHUD();
    };});
    root.querySelectorAll('[data-close]').forEach(function(b){b.onclick=closeModal;});
  }
  function shopStock(s){
    var lvl=G.party.members.reduce(function(a,c){return Math.max(a,c.lvl);},1);
    var stock=s.stock;
    if(typeof stock==='function')stock=stock(lvl);
    if(!stock)stock=[];
    var out=[];
    stock.forEach(function(e){
      if(typeof e==='string'){
        if(e.indexOf('scroll:')===0){var sid=e.slice(7),sp=DB.SPELLS[sid];if(sp)out.push({id:'scroll_'+sid,n:'Scroll: '+sp.n,p:25+sp.l*15,d:'s'});return;}
        if(e==='gems'){out.push({id:'gem_10',n:'Gem (10gp)',p:10,d:''},{id:'gem_50',n:'Gem (50gp)',p:50,d:''});return;}
        var it=DB.item(e);if(it)out.push({id:it.id,n:it.n,p:it.p||10,d:it.d||'',t:it.t});
      } else if(Array.isArray(e)){var it2=DB.item(e[0]);if(it2)out.push({id:it2.id,n:it2.n,p:it2.p||10,d:it2.d||'',t:it2.t});}
    });
    return out;
  }
  function shopHTML(shopId){
    var s=DB.SHOPS[shopId];if(!s)return'<p>Shop not found.</p>';
    var h='<h2>'+s.n+'</h2><div class="dim">Gold: '+G.party.gold+' gp</div><div class="shop-list">';
    if(s.kind==='inn')h+='<p>A bed for the night (restores HP). Price varies.</p>';
    else if(s.kind==='tavern')h+='<p>Gossip and drink. Listen to the rumors.</p>';
    else if(s.kind==='temple')h+='<p>The shrine mends flesh and spirit.</p>';
    else if(s.kind==='hall')h+='<p>Commissions are posted on the board.</p>';
    else shopStock(s).forEach(function(w){h+='<div class="shop-item" data-id="'+w.id+'"><b>'+w.n+'</b> <span class="dim">'+w.d+'</span> <span class="si-p">'+w.p+' gp</span></div>';});
    h+='</div><div class="row"><button data-close class="btn">Leave</button></div>';
    return h;
  }
  function restAtInn(){
    var cost=5;
    if(G.party.gold<cost){UI.log('Not enough gold for a room.','bad');return;}
    G.party.gold-=cost;G.time=(G.time+8*60)%1440;
    G.party.members.forEach(function(c){if(!c.dead){c.hp=c.maxhp;c.spells&&Object.keys(c.spells).forEach(function(k){c.spells[k]=R.spellSlots(c.cls,c.lvl)[k]||0;});}});
    UI.log('A restful night. HP and spells restored.','good');
    autosave();
  }

  /* ================= modal ================= */
  function modal(html,build){
    var root=document.getElementById('modal-root');
    root.innerHTML='<div class="modal-backdrop"><div class="modal">'+html+'</div></div>';
    root.querySelector('.modal-backdrop').onclick=function(e){if(e.target===this)closeModal();};
    if(build)build(root.querySelector('.modal'));
  }
  function closeModal(){document.getElementById('modal-root').innerHTML='';}

  /* ================= party drawer ================= */
  function renderPartyDrawer(){
    var p=document.getElementById('party-list');if(!p)return;
    p.innerHTML='';
    G.party.members.forEach(function(c){
      var d=document.createElement('div');d.className='pd-member';
      d.innerHTML='<b>'+c.name+'</b> <span class="dim">'+c.race+' '+c.cls+' L'+c.lvl+'</span>'
        +'<div class="pd-hp">'+c.hp+'/'+c.maxhp+'</div>'
        +(c.xp!=null?'<div class="dim">XP '+c.xp+'</div>':'');
      d.onclick=function(){modal(UI.sheetHTML(c),function(r){r.querySelectorAll('[data-close]').forEach(function(b){b.onclick=closeModal;});r.insertAdjacentHTML('beforeend','<div class="row"><button data-close class="btn">Close</button></div>');});};
      p.appendChild(d);
    });
  }
  function toggleParty(){var p=document.getElementById('party');p.classList.toggle('hidden');}

  /* ================= save/load ================= */
  function saveGame(slot){
    if(!G||!G.party)return;
    var data={G:G,slot:slot||'auto',time:Date.now()};
    try{localStorage.setItem('emberfall_'+(slot||'auto'),JSON.stringify(data));}catch(e){UI.log('Save failed: '+e,'bad');}
  }
  function loadGame(slot){
    try{var raw=localStorage.getItem('emberfall_'+slot);if(!raw)return null;var d=JSON.parse(raw);return d.G;}catch(e){return null;}
  }
  function loadAuto(){return loadGame('auto');}
  function listSaves(){
    var out=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('emberfall_')===0)out.push(k.slice(11));}
    return out;
  }
  function autosave(){saveGame('auto');}
  function showLoadMenu(){
    var saves=listSaves();
    if(!saves.length){UI.log('No saves found.','dim');return;}
    var h='<h3>Load Game</h3><div class="save-list">';
    saves.forEach(function(s){h+='<button class="btn save-slot" data-slot="'+s+'">'+s+' — '+new Date(JSON.parse(localStorage.getItem('emberfall_'+s)).time).toLocaleString()+'</button>';});
    h+='</div><div class="row"><button data-close class="btn">Cancel</button></div>';
    modal(h,function(r){
      r.querySelectorAll('.save-slot').forEach(function(b){b.onclick=function(){var g=loadGame(b.dataset.slot);if(g){startGame(g);closeModal();}};});
      r.querySelectorAll('[data-close]').forEach(function(b){b.onclick=closeModal;});
    });
  }
  function showHelp(){
    modal('<h3>How to Play</h3><div class="help"><p><b>Explore:</b> WASD / arrow keys move. Click doors to open. Thieves pick locks and find secrets.</p><p><b>Overland:</b> click or arrow keys to travel. Sites offer shops, inns, quests, and fights.</p><p><b>Combat:</b> automatic — watch and enjoy. Party fights on autopilot.</p><p><b>Party:</b> P toggles the party panel. Click a member for their sheet.</p><p><b>Map:</b> M shows the full map.</p><p><b>Save:</b> autosaves to slot "auto". Use Load Game for other slots.</p></div><div class="row"><button data-close class="btn">Close</button></div>',function(r){r.querySelectorAll('[data-close]').forEach(function(b){b.onclick=closeModal;});});
  }

  /* ================= start from save ================= */
  function startGame(g){
    G=g;mode='explore';
    if(!G.cell)G.cell=stateCell;
    // revive Uint8Array seen maps lost in JSON
    ['seen','seenEver'].forEach(function(k){
      if(G[k])for(var id in G[k]){var v=G[k][id];if(!(v instanceof Uint8Array)){var len=0;for(var key in v)len=Math.max(len,+key+1);var arr=new Uint8Array(len);for(var key2 in v)arr[+key2]=v[key2];G[k][id]=arr;}}
    });
    document.getElementById('title').classList.add('hidden');
    document.getElementById('campaign').classList.add('hidden');
    document.getElementById('assembly').classList.add('hidden');
    document.getElementById('game').classList.remove('hidden');
    var map=DB.map(G.curMap);
    if(map&&map.overland){mode='overland';Over.enter(G.curMap,G);document.getElementById('overCanvas').classList.remove('hidden');document.getElementById('view3d').classList.add('hidden');}
    else{mode='explore';V3.prepare(map,G.mods[G.curMap]||{},G.seen[G.curMap]);document.getElementById('view3d').classList.remove('hidden');document.getElementById('overCanvas').classList.add('hidden');}
    updateHUD(map);
    UI.log('Welcome back, company.','gold');
  }

  /* ================= main loop ================= */
  function loop(t){
    requestAnimationFrame(loop);
    if(!G)return;
    var dt=Math.min(100,t-(lastT||t));lastT=t;
    if(mode==='explore'&&G.curMap){
      var map=DB.map(G.curMap);
      if(map&&!map.overland){
        // movement animation
        var px=G.x,py=G.y;
        if(anim){var k=Math.min(1,(t-anim.t0)/anim.dur);px=anim.fx+(anim.tx-anim.fx)*k;py=anim.fy+(anim.ty-anim.fy)*k;if(k>=1)anim=null;}
        // gather sprites — one per visible band member type
        var sprites=[];
        Watch.build(map,G).forEach(function(b){
          if(b.band.hidden&&!b.band.sprung)return;
          var vis=Watch.canSee(G,b);
          if(!vis)return;
          (b.band.mons||[]).forEach(function(md){
            var m=MON.byId(md.mid);if(!m)return;
            sprites.push({x:b.x+0.5,y:b.y+0.5,h:0.9,desc:{kind:FIG.kindOf(m),monster:m,size:m.size},pose:'idle',scale:m.size==='G'?1.6:m.size==='L'?1.3:1,hp:null});
          });
        });
        var day=dayFactor(G.time);
        V3.render({x:px,y:py,angle:(G.dir/2)*Math.PI-Math.PI/2,time:t/1000,sprites:sprites,daylight:day,timeMin:G.time});
        // minimap
        var mm=document.getElementById('minimap');if(mm)V3.minimap(mm,map,G);
      }
    } else if(mode==='overland'){
      Over.draw(G);
      var mm2=document.getElementById('minimap');if(mm2){var mc=mm2.getContext('2d');mc.fillStyle='#0d0e13';mc.fillRect(0,0,mm2.width,mm2.height);mc.fillStyle='#9a917c';mc.font='10px Georgia';mc.fillText('Overland',8,mm2.height-6);}
    } else if(mode==='combat'){
      Combat.draw();
    }
  }
  function dayFactor(min){var h=(min%1440)/1440;return Math.max(0.05,Math.min(1,(h>0.25&&h<0.75)?1:0.3));}

  /* ================= input ================= */
  function bindInput(){
    document.addEventListener('keydown',function(e){
      if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;
      keys[e.key.toLowerCase()]=true;
      handleKey(e);
    });
    document.addEventListener('keyup',function(e){keys[e.key.toLowerCase()]=false;});
    // view3d clicks
    var cv=document.getElementById('view3d');
    cv.addEventListener('click',function(e){
      if(mode!=='explore')return;
      // raycast: click moves if clicked cell walkable & in front
      var rect=cv.getBoundingClientRect();
      var sx=(e.clientX-rect.left)*(cv.width/rect.width),sy=(e.clientY-rect.top)*(cv.height/rect.height);
      // simple: forward step on click if not on UI
      var dx=0,dy=0;
      // determine direction from screen pos relative to center
      var cx=cv.width/2,cy=cv.height/2;
      var ang=Math.atan2(sy-cy,sx-cx);
      var dir=Math.round(ang/(Math.PI/4));
      var dirs=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
      var d=dirs[((dir%8)+8)%8];tryMoveLocal(d[0],d[1]);
    });
    // overland canvas
    var oc=document.getElementById('overCanvas');
    oc.addEventListener('click',function(e){
      if(mode!=='overland')return;
      var rect=oc.getBoundingClientRect();
      var sx=(e.clientX-rect.left)*(oc.width/rect.width),sy=(e.clientY-rect.top)*(oc.height/rect.height);
      var info=Over.hoverInfo(G,sx,sy);
      if(info&&info.site){var s=Over.siteAt(info.x,info.y);if(s){Over.stepToward(info.x,info.y,G);var v=Over.visitSite(G);handleSiteResult(v,s);Over.draw(G);updateHUD(DB.map(G.curMap));}}
      else if(info){Over.stepToward(info.x,info.y,G);var mins=Over.marchMinutes(G,G.x,G.y);advanceTime(mins);var enc=Over.encounterSpec(G);if(enc&&Math.random()<0.3){startCombat(enc);return;}Over.draw(G);updateHUD(DB.map(G.curMap));}
    });
    oc.addEventListener('mousemove',function(e){
      var rect=oc.getBoundingClientRect();
      var sx=(e.clientX-rect.left)*(oc.width/rect.width),sy=(e.clientY-rect.top)*(oc.height/rect.height);
      var info=Over.hoverInfo(G,sx,sy);
      var hint=document.getElementById('cmdhint');
      if(hint)hint.textContent=info?(info.ground||'')+(info.site?' — '+info.site:'')+' ['+info.x+','+info.y+']':'';
    });
    // map overlay
    document.getElementById('btn-map-close').onclick=function(){document.getElementById('mapOverlay').classList.add('hidden');};
    document.getElementById('btn-party-close').onclick=toggleParty;
    document.getElementById('btn-party-toggle').onclick=toggleParty;
  }
  function handleKey(e){
    var k=e.key.toLowerCase();
    if(k==='p'){toggleParty();return;}
    if(k==='m'){toggleMap();return;}
    if(k==='j'){toggleJournal();return;}
    if(k==='b'){modal(UI.bestiaryHTML(''),function(r){r.querySelectorAll('[data-close]').forEach(function(b){b.onclick=closeModal;});r.insertAdjacentHTML('beforeend','<div class="row"><button data-close class="btn">Close</button></div>');});return;}
    if(k==='escape'){closeModal();return;}
    if(mode==='explore'){
      var step=0;
      if(k==='w'||k==='arrowup')step=0;else if(k==='d'||k==='arrowright')step=2;else if(k==='s'||k==='arrowdown')step=4;else if(k==='a'||k==='arrowleft')step=6;
      else if(k==='q')step=1;else if(k==='e')step=3;else if(k==='z')step=5;else if(k==='x')step=7;
      if(step!==null){var dirs=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];var d=dirs[step];tryMoveLocal(d[0],d[1]);}
    } else if(mode==='overland'){
      var step=0;
      if(k==='w'||k==='arrowup')step=0;else if(k==='d'||k==='arrowright')step=2;else if(k==='s'||k==='arrowdown')step=4;else if(k==='a'||k==='arrowleft')step=6;
      else if(k==='q')step=1;else if(k==='e')step=3;else if(k==='z')step=5;else if(k==='x')step=7;
      if(step!==null){var dirs=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];overlandStep(step);}
    }
  }
  function toggleMap(){
    var ov=document.getElementById('mapOverlay');
    if(ov.classList.contains('hidden')){ov.classList.remove('hidden');MapView.drawWorld?MapView.drawWorld(G):MapView.drawLocal(G);}
    else ov.classList.add('hidden');
  }
  function toggleJournal(){
    modal(UI.journalHTML(),function(r){r.querySelectorAll('[data-close]').forEach(function(b){b.onclick=closeModal;});r.insertAdjacentHTML('beforeend','<div class="row"><button data-close class="btn">Close</button></div>');});
  }

  /* boot */
  window.addEventListener('DOMContentLoaded',function(){
    boot();bindAssembly();bindInput();
  });

  return{get state(){return G;},newState:newState,startGame:startGame,boot:boot,
    enterMap:enterMap,tryMoveLocal:tryMoveLocal,overlandStep:overlandStep,startCombat:startCombat,
    openShop:openShop,restAtInn:restAtInn,modal:modal,closeModal:closeModal,saveGame:saveGame,loadGame:loadGame,
    autosave:autosave,listSaves:listSaves,toggleMap:toggleMap,toggleJournal:toggleJournal,toggleParty:toggleParty};
})();
