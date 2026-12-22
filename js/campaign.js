/* campaign.js — campaign tabs, kits, party assembly, adventure selection. */
'use strict';
var Campaign = (function(){

  function renderTabs(G){
    var tabs=$('campaignTabs');if(!tabs)return;
    tabs.innerHTML='';
    Object.keys(MOD.MODULES).forEach(function(id){
      var m=MOD.MODULES[id];
      var b=document.createElement('button');
      b.className='tab'+(G.selectedModule===id?' active':'');
      b.textContent=m.n;
      b.onclick=function(){G.selectedModule=id;renderModule(G);};
      tabs.appendChild(b);
    });
  }
  function renderModule(G){
    var m=MOD.MODULES[G.selectedModule];
    var body=$('moduleBody');if(!body)return;
    body.innerHTML='<h2>'+m.n+'</h2><p class="dim">'+m.d+'</p>'
      +'<h3>Kits</h3><div class="kit-list">'
      +m.kits.map(function(k){return'<button class="kit-btn" data-kit="'+k.id+'">'+k.n+'</button>';}).join('')
      +'</div>'
      +'<h3>Adventures</h3><div class="adv-list">'
      +m.adventures.map(function(a){return'<button class="adv-btn" data-adv="'+a.id+'">'+a.n+' <span class="dim">'+a.level+'</span></button>';}).join('')
      +'</div>'
      +'<div class="campaign-actions"><button id="btnBegin">Begin Adventure</button></div>';
    body.querySelectorAll('.kit-btn').forEach(function(b){b.onclick=function(){G.selectedKit=b.getAttribute('data-kit');G.party=MOD.makeKit(G.selectedKit);UI.log('Party: '+G.party.name);renderModule(G);};});
    body.querySelectorAll('.adv-btn').forEach(function(b){b.onclick=function(){G.selectedAdventure=b.getAttribute('data-adv');body.querySelectorAll('.adv-btn').forEach(function(x){x.classList.remove('active');});b.classList.add('active');};});
    var bb=$('btnBegin');if(bb)bb.onclick=function(){G.begin();};
    renderTabs(G);
  }
  function render(G){renderModule(G);}
  return{render:render,renderTabs:renderTabs,renderModule:renderModule};
})();
