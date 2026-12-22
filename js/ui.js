/* ui.js — log, character sheets, journal/bestiary HTML for modals.
   Namespace: UI. Modal plumbing lives in game.js. */
'use strict';
var UI = (function(){

  function $(id){return document.getElementById(id);}
  function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

  function log(s,cls){
    var p=$('log');if(!p)return;
    var d=el('div','log-line '+(cls||''),esc(s));
    p.appendChild(d);p.scrollTop=p.scrollHeight;
    while(p.children.length>120)p.removeChild(p.firstChild);
  }

  /* ---------- character sheet ---------- */
  function sheetHTML(c){
    var r=R.RACES[c.race]||{n:c.race},cl=R.CLASSES[c.cls]||{n:c.cls};
    var wpn=R.wieldedWeapon(c);
    var eqRows='';
    ['melee','missile','armor','shield','ring1','ring2','cloak','boots','gloves','belt','neck','charm'].forEach(function(k){
      var it=c.eq&&c.eq[k]?DB.item(typeof c.eq[k]==='object'?c.eq[k].id:c.eq[k]):null;
      if(it)eqRows+='<tr><td>'+k+'</td><td>'+esc(it.n)+'</td></tr>';
    });
    var spells='';
    function spellRows(obj){var out='';if(!obj)return out;for(var s in obj)if(obj[s]>0){var sp=DB.SPELLS[s];if(sp)out+='<div class="spell-row"><b>'+esc(sp.n)+'</b> ×'+obj[s]+'</div>';}return out;}
    if(c.book&&c.book.length)spells+='<h3>Spellbook</h3><div class="spell-list">'+c.book.map(function(s){var sp=DB.SPELLS[s];return sp?'<div class="spell-row"><b>'+esc(sp.n)+'</b> <span class="dim">L'+sp.l+'</span></div>':'';}).join('')+'</div>';
    var pr=spellRows(c.prep);if(pr)spells+='<h3>Prepared</h3><div class="spell-list">'+pr+'</div>';
    var mr=spellRows(c.mem);if(mr)spells+='<h3>Memorized</h3><div class="spell-list">'+mr+'</div>';
    var slots='';
    if(c.cls==='C'||c.cls==='P'||c.cls==='M'){
      var lvl=c.cls==='P'?R.paladinCastLevel(c):c.lvl;
      var sl=R.spellSlots(c.cls==='P'?'P':c.cls,lvl);
      slots='<h3>Spell Slots</h3><div>'+Object.keys(sl).map(function(k){return 'L'+k+':'+sl[k];}).join(' · ')+'</div>';
    }
    var profs='';
    try{profs=R.proficiencies?R.proficiencies(c).map(function(p){return (p.id||p);}).join(', '):'';}catch(e){}
    return '<div class="sheet">'
      +'<div class="sheet-head"><h2>'+esc(c.name)+'</h2><div class="dim">'+esc(r.n)+' '+esc(cl.n)+' · Level '+c.lvl+' · '+(c.dead?'Dead':'Alive')+'</div></div>'
      +'<div class="sheet-grid"><div>'
      +'<h3>Abilities</h3><table class="stat"><tr><td>STR</td><td>'+(c.scores?c.scores.str:c.str)+'</td><td>DEX</td><td>'+(c.scores?c.scores.dex:c.dex)+'</td><td>CON</td><td>'+(c.scores?c.scores.con:c.con)+'</td><td>INT</td><td>'+(c.scores?c.scores.int:c.int)+'</td><td>WIS</td><td>'+(c.scores?c.scores.wis:c.wis)+'</td><td>CHA</td><td>'+(c.scores?c.scores.cha:c.cha)+'</td></tr></table>'
      +'<h3>Combat</h3><table class="stat">'
      +'<tr><td>THAC0</td><td>'+R.thac0(c)+'</td><td>AC</td><td>'+R.acOf(c)+'</td><td>HP</td><td>'+c.hp+'/'+c.maxhp+'</td><td>XP</td><td>'+(c.xp||0)+'</td></tr>'
      +'<tr><td>Hit</td><td>'+R.meleeHitBonus(c)+'</td><td>Dmg</td><td>'+R.meleeDmgBonus(c)+'</td><td>Weapon</td><td>'+esc(wpn.n||'')+'</td><td>Speed</td><td>'+(wpn.speed||5)+'</td></tr>'
      +'</table>'
      +'<h3>Equipment</h3><table class="stat">'+(eqRows||'<tr><td colspan="2" class="dim">nothing</td></tr>')+'</table>'
      +'<h3>Movement</h3><div>'+R.movement(c)+' ft/round</div>'
      +'</div><div>'
      +'<h3>Skills</h3><table class="stat">'
      +(c.cls==='T'?'<tr><td>Pick Pockets</td><td>'+R.thiefSkill(c,'pickPockets')+'</td><td>Open Locks</td><td>'+R.thiefSkill(c,'openLocks')+'</td><td>Find Traps</td><td>'+R.thiefSkill(c,'findTraps')+'</td></tr><tr><td>Move Silently</td><td>'+R.thiefSkill(c,'moveSilently')+'</td><td>Climb Walls</td><td>'+R.thiefSkill(c,'climbWalls')+'</td><td>Hear Noise</td><td>'+R.thiefSkill(c,'hearNoise')+'</td></tr><tr><td>Backstab</td><td>'+R.thiefSkill(c,'backstab')+'</td><td>Read Scrolls</td><td>'+R.thiefSkill(c,'readScrolls')+'</td></tr>':'<tr><td class="dim">Not a thief</td></tr>')
      +'</table>'
      +'<h3>Proficiencies</h3><div class="dim">'+profs+'</div>'
      +slots+spells
      +'</div></div></div>';
  }

  /* ---------- journal ---------- */
  function journalHTML(G){
    var j=(G&&G.journal)||{quests:[],rumors:[]};
    var h='<h2>Journal</h2><div class="j-cols"><div><h3>Quests</h3>';
    if(!j.quests||!j.quests.length)h+='<p class="dim">No quests yet.</p>';
    (j.quests||[]).forEach(function(q){
      var qd=DB.QUESTS[q.id]||q;
      h+='<div class="j-quest"><b>'+esc(qd.title||q.title||q.id)+'</b><div class="dim">'+esc(qd.giver||q.giver||'')+(q.done?' · DONE':'')+'</div><p>'+esc(qd.text||q.text||'')+'</p></div>';
    });
    h+='</div><div><h3>Rumors</h3>';
    if(!j.rumors||!j.rumors.length)h+='<p class="dim">No rumors heard.</p>';
    (j.rumors||[]).slice(0,20).forEach(function(r){h+='<div class="j-rumor">'+esc(r)+'</div>';});
    h+='</div></div>';
    return h;
  }

  /* ---------- bestiary ---------- */
  function bestiaryHTML(filter){
    var f=(filter||'').toLowerCase();
    var h='<h2>Bestiary</h2><input id="bestiaryFilter" placeholder="Filter..." value="'+esc(filter||'')+'"><div class="b-list">';
    var list=MON.all?Object.keys(MON.all()).map(function(id){return MON.all()[id];}):[];
    list.sort(function(a,b){return a.name<b.name?-1:1;});
    list.forEach(function(m){
      if(f&&m.name.toLowerCase().indexOf(f)<0&&id.indexOf(f)<0)return;
      h+='<div class="b-row" data-id="'+id+'"><b>'+esc(m.name)+'</b> <span class="dim">'+m.size+' · '+m.xp+'xp · AC'+m.ac+'</span><div class="dim">'+esc(m.d||'')+'</div></div>';
    });
    h+='</div>';
    return h;
  }

  return{log:log,sheetHTML:sheetHTML,journalHTML:journalHTML,bestiaryHTML:bestiaryHTML,$:$,el:el,esc:esc};
})();
