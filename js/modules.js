/* modules.js — MODULES registry, campaign tabs, tier kits, story links.
   Extends DB registries for Thornwick, Coldharrow, Ravenmoor. */
'use strict';
var MODULES = (function(){

  function kitFor(mod, lvl){
    // starting equipment packs by level band
    var t = Math.max(1, Math.min(5, Math.ceil(lvl/4)));
    var kits = {
      1:{gold:40},
      2:{gold:150},
      3:{gold:500},
      4:{gold:2000},
      5:{gold:6000}
    };
    return kits[t]||kits[1];
  }

  var LIST = [
    {
      code:'E0', id:'thornwick', name:'The Cellars of Thornwick', lvl:1, levels:[1,2], diff:1,
      size:'short', length:'about an hour', hub:'thornwick', giver:'Elder Maddoc',
      maps:['thornwick','thorn_cellar'], wild:'thorn_wild',
      gold:40, next:'hollow', quests:DB.QUEST_ORDER.thornwick, side:['thorn_ring'],
      names:{place:['Thornwick','Thornwick Vale','the old brewery'],giver:'Elder Maddoc',trainer:'Sergeant Brask'},
      rumors:DB.RUMORS.thornwick,
      blurb:'Kobolds have infested the brewery cellars beneath Thornwick. Their kettle-crowned chief Skarrik must die.',
      intro:'Elder Maddoc presses coin into your palm. "The cellars below my brewery crawl with kobolds. Their chief wears a kettle for a crown. End him, and Thornwick sleeps easy."',
      hint:'North brewery stairs lead down. The kobolds carry the Brass Cellar Key.',
      victory:'The cellars are quiet. Widow Marrow leaves a wreath on your door.',
      lose:'The cellars keep their secrets a while longer.'
    },
    {
      code:'E1', id:'town', name:'The Hollow Vaults', lvl:1, levels:[1,3], diff:2,
      size:'large', length:'several hours', hub:'town', giver:'Reeve Halda',
      maps:['town','crypt1','crypt2','tower'], wild:'wild',
      gold:60, next:'coldharrow', quests:DB.QUEST_ORDER.town, side:['gnolls'],
      names:{place:['Emberfall','the Emberwild','Abbey of the Dawn','Bloodmane Watchtower'],giver:'Reeve Halda',trainer:'Magister Elian'},
      rumors:DB.RUMORS.town,
      blurb:'Bandits hold the Abbey Undercroft, a reliquary lies in the deep vaults, and Malvek the Ashen plots below.',
      intro:'Reeve Halda meets you at the Drowsy Lantern. "The abbey sleeps uneasily. Redfang\'s cutthroats nest in its crypts, the Dawn Reliquary is lost below, and something older stirs at the bottom. Clean it out."',
      hint:'The abbey entrance lies in the Emberwild. The watchtower can be entered from the wilds too.',
      victory:'Emberfall lights its lamps in your honor. The vaults are still.',
      lose:'The vaults keep their dead a little longer.'
    },
    {
      code:'E2', id:'coldharrow', name:'Barrow of the Iron King', lvl:3, levels:[3,5], diff:3,
      size:'medium', length:'two to three hours', hub:'cold_town', giver:'Thane Bergen',
      maps:['cold_town','cold_mine','cold_barrow'], wild:'cold_wild',
      gold:150, next:'ravenmoor', quests:DB.QUEST_ORDER.cold_town, side:['cold_tally'],
      names:{place:['Coldharrow','Harrow Hills','Deepcut Mine','the old barrow'],giver:"Thane Bergen",trainer:'Dunmore'},
      rumors:DB.RUMORS.cold_town,
      blurb:'Gorrak Skullsplitter raids the Deepcut Mine; below the hills an iron king drains the living.',
      intro:'Thane Bergen\'s voice is iron too. "Two debts in the hills. Gorrak Skullsplitter bleeds my miners dry, and something older sleeps in the barrow. Bring me the king\'s seal, and his blade besides."',
      hint:'Dunmore\'s Forge sells silver — you will need it below.',
      victory:'The hills are quiet. Coldharrow\'s forges burn for you.',
      lose:'The hills keep their dead.'
    },
    {
      code:'E3', id:'ravenmoor', name:'The Witch-Queen of Ravenmoor', lvl:5, levels:[5,7], diff:4,
      size:'large', length:'three hours or more', hub:'rav_fort', giver:'Commander Ysolde',
      maps:['rav_fort','rav_moor','rav_keep','rav_pit'], wild:'rav_wild',
      gold:500, next:null, quests:DB.QUEST_ORDER.rav_fort, side:['rav_patrol'],
      names:{place:['Fort Ravel','Northern Moors','Ravenmoor','the Witch-Pit'],giver:'Commander Ysolde',trainer:'Watch-Captain Sera'},
      rumors:DB.RUMORS.rav_fort,
      blurb:'Gnashrot burns the moor villages, Grull laughs from his keep, and Vharra waits in the Witch-Pit.',
      intro:'Commander Ysolde spreads a map of the moors weighted with crows. "Three monsters between us and peace. Gnashrot\'s head, Grull\'s silence, and Vharra\'s crown — take them all, and the saga ends."',
      hint:'The moor is wild and watchful. Trolls regenerate; fire and silver answer.',
      victory:'The moors are free. Ravens no longer circle Fort Ravel\'s banner.',
      lose:'The moors keep their monsters.'
    }
  ];

  // Build module registry entries compatible with adventure shape
  LIST.forEach(function(m){
    m.kit = kitFor(m, m.lvl);
    // counts for chooser derived from maps
    var areas=0,enc=0,chest=0,wildSites=0,comm=0;
    m.maps.forEach(function(mid){
      var mm=DB.MAPS[mid]; if(!mm) return;
      areas++;
      if(mm.ev) for(var k in mm.ev){ var e=mm.ev[k]; if(e.enc)enc++; if(e.chest)chest++; }
    });
    m.counts={areas:areas,setBattles:enc,chests:chest,commissions:m.quests.length+m.side.length};
  });

  var BY_ID={}; LIST.forEach(function(m){BY_ID[m.id]=m;});

  // Campaign tabs: saga + 5 bands
  var CAMPAIGNS = [
    {id:'saga',name:'Emberwild Saga',mods:LIST.map(function(m){return m.id;}),order:['thornwick','town','coldharrow','ravenmoor']},
    {id:'t1',name:'Levels 1–4',mods:bandMods(1)},
    {id:'t2',name:'Levels 5–8',mods:bandMods(2)},
    {id:'t3',name:'Levels 9–12',mods:bandMods(3)},
    {id:'t4',name:'Levels 13–16',mods:bandMods(4)},
    {id:'t5',name:'Levels 17–20',mods:bandMods(5)}
  ];
  function bandMods(t){
    var out=[]; for(var i=1;i<=10;i++) out.push('adv'+t+'_'+i); return out;
  }

  function get(id){ return BY_ID[id] || ADVENTURES[id]; }

  return {LIST:LIST, BY_ID:BY_ID, CAMPAIGNS:CAMPAIGNS, get:get, kitFor:kitFor};
})();
