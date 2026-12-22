/* journal.js — quest log: accept, progress, turn-in. Namespace: Journal. */
'use strict';
var Journal = (function(){

  function init(G){return G;}

  function addQuest(G,questId){
    if(!questId)return null;
    var q=DB.QUESTS[questId];if(!q)return null;
    G.journal.quests=G.journal.quests||[];
    if(G.journal.quests.some(function(x){return x.id===questId;}))return q;
    var entry={id:questId,title:q.title,text:q.text,giver:q.giver||'',steps:q.steps||[],step:0,done:false};
    G.journal.quests.push(entry);
    UI.log('Quest accepted: '+q.title,'gold');
    return q;
  }
  function removeQuest(G,questId){
    G.journal.quests=G.journal.quests.filter(function(q){return q.id!==questId;});
  }
  function getQuest(G,questId){
    return (G.journal.quests||[]).find(function(q){return q.id===questId;});
  }
  function advance(G,questId,stepIdx){
    var q=getQuest(G,questId);if(!q)return;
    if(stepIdx!=null)q.step=stepIdx;else q.step++;
    var qd=DB.QUESTS[questId];
    if(q.step>=(qd.steps?qd.steps.length:0)){complete(G,questId);}
  }
  function complete(G,questId){
    var qd=DB.QUESTS[questId];if(!qd)return;
    var q=getQuest(G,questId);
    if(q)q.done=true;
    // rewards
    if(qd.xp)G.party.members.forEach(function(c){R.addXp(c,qd.xp);});
    if(qd.gold)G.party.gold+=qd.gold;
    if(qd.item){var it=DB.item(qd.item);G.party.items[it.id]=(G.party.items[it.id]||0)+1;}
    UI.log('Quest complete: '+qd.title,'gold');
    // check module quest turn-in flags
    if(G.flags)G.flags['questDone:'+questId]=1;
    return qd;
  }
  function checkTriggers(G,event){
    // event: {type:'enterMap'|'killMonster'|'collectItem'|'talkTo'|'siteCleared',mapId,monsterId,itemId,npcId}
    (G.journal.quests||[]).forEach(function(q){
      var qd=DB.QUESTS[q.id];if(!qd||q.done)return;
      var steps=qd.steps||[];
      var cur=steps[q.step];if(!cur)return;
      var trig=cur.trigger||cur[0];
      var ok=false;
      if(trig==='enterMap'&&event.type==='enterMap'&&event.mapId===cur.map)ok=true;
      else if(trig==='killMonster'&&event.type==='killMonster'&&event.monsterId===cur.monster)ok=true;
      else if(trig==='collectItem'&&event.type==='collectItem'&&event.itemId===cur.item)ok=true;
      else if(trig==='talkTo'&&event.type==='talkTo'&&event.npcId===cur.npc)ok=true;
      else if(trig==='siteCleared'&&event.type==='siteCleared'&&event.mapId===cur.map)ok=true;
      if(ok){advance(G,q.id);UI.log('Quest progress: '+qd.title+' — '+cur.text,'gold');}
    });
  }
  function rumor(G,text){
    G.journal.rumors=G.journal.rumors||[];
    G.journal.rumors.unshift(text);
    if(G.journal.rumors.length>50)G.journal.rumors.pop();
    UI.log('Rumor: '+text,'dim');
  }
  function questsHTML(){return UI.journalHTML();}

  return{init:init,addQuest:addQuest,removeQuest:removeQuest,getQuest:getQuest,advance:advance,
    complete:complete,checkTriggers:checkTriggers,rumor:rumor};
})();
