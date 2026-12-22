/* bestiary.js — monster encyclopedia. Namespace: Bestiary. */
'use strict';
var Bestiary = (function(){

  function init(){/* no-op */}
  function list(filter){
    var f=(filter||'').toLowerCase();
    return Object.keys(MON.MONS).sort().map(function(id){return MON.MONS[id];})
      .filter(function(m){return !f||m.name.toLowerCase().indexOf(f)>=0||m.id.indexOf(f)>=0;});
  }
  function get(id){return MON.byId(id);}
  function entry(m){
    return '<div class="b-entry"><h3>'+m.n+' <span class="dim">'+m.size+' · '+m.xp+' XP</span></h3>'
      +'<p>'+m.d+'</p>'
      +'<table class="stat"><tr><td>HD</td><td>'+m.hd+'</td><td>AC</td><td>'+m.ac+'</td><td>THAC0</td><td>'+m.thac0+'</td></tr>'
      +'<tr><td>Attacks</td><td colspan="5">'+m.atk.map(function(a){return a+' ('+(a.dmg||'')+')';}).join(', ')+'</td></tr>'
      +'<tr><td>Movement</td><td>'+m.mv+'</td><td>Morale</td><td>'+m.morale+'</td><td>XP</td><td>'+m.xp+'</td></tr></table>'
      +(m.spells?'<p>Spells: '+m.spells.join(', ')+'</p>':'')
      +(m.elem?'<p>Elemental: '+m.elem.join(', ')+'</p>':'')
      +(m.special?'<p><b>Special:</b> '+m.special+'</p>':'')
      +'</div>';
  }
  return{init:init,list:list,get:get,entry:entry};
})();
