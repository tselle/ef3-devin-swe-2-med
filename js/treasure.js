/* treasure.js — enchanted catalogue, weighted treasure tables, seeded rolls.
   Namespace: Treasure. */
'use strict';
var Treasure = (function(){

  function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

  /* treasure tier tables: item ids by tier 1..5 */
  var TABLES = {
    potion:[
      ['potion_heal','potion_heal','potion_antivenom','potion_sleep'],
      ['potion_extra','potion_fire','potion_cold','potion_gain','potion_clair','potion_luck'],
      ['potion_full','potion_poison','potion_super','potion_might','potion_speed','potion_invis'],
      ['potion_heroism','potion_sustenance','oil_ethereal','oil_sharp','keoghtom_oil','potion_polymorph'],
      ['potion_full','potion_super','oil_ethereal','potion_heroism','potion_might']
    ],
    scroll:[
      ['scroll:cure_light_wounds','scroll:magic_missile','scroll:sleep','scroll:armor','scroll:shield'],
      ['scroll:fireball','scroll:hold_person','scroll:web','scroll:invisibility','scroll:cure_serious_wounds','scroll:bless'],
      ['scroll:ice_storm','scroll:stoneskin','scroll:dispel_magic','scroll:cure_critical_wounds','scroll:remove_paralysis'],
      ['scroll:cone_of_cold','scroll:hold_monster','scroll:cloudkill','scroll:flame_strike','scroll:free_action'],
      ['scroll:chain_lightning','scroll:flesh_to_stone','scroll:heal','scroll:holy_word','scroll:incendiary_cloud']
    ],
    ring:[
      [],
      ['ring_prot1','ring_add1','ring_search','ring_stealth','ring_regen'],
      ['ring_prot2','ring_add2','ring_fire','ring_cold','ring_invis'],
      ['ring_wiz1','ring_prot2','ring_add2','ring_regen','ring_wiz2'],
      ['ring_wiz2','ring_prot2','ring_regen','ring_invis','ring_wiz1']
    ],
    device:[
      [],
      [],
      ['wand_magic_missile','wand_healing','wand_sleep','wand_striking','wand_fire'],
      ['wand_lightning','wand_web','wand_fear','wand_slow','wand_haste','wand_invis','wand_polymorph','rod_lordly','rod_paralysis','rod_negation','rod_striking'],
      ['wand_wonder','rod_resurrection','staff_power','staff_fire','orb_aggravate','helm_command','helm_horror']
    ],
    misc:[
      ['gem_10','gem_50','rope_50','torch','iron_spikes','mirror'],
      ['gem_50','gem_100','jewel_250','potion_heal','scroll:cure_light_wounds','holy_symbol','spellbook','book_str','book_dex'],
      ['gem_100','gem_500','jewel_750','potion_extra','scroll:fireball','ring_prot1','cloak_prot1','boots_speed','book_int','book_wis'],
      ['gem_500','gem_1000','jewel_750','idol_500','art_1000','potion_full','scroll:cone_of_cold','ring_prot2','cloak_prot2','belt_giant','gaunt_str','book_cha','amulet_yr'],
      ['gem_1000','jewel_750','idol_500','art_1000','potion_super','scroll:chain_lightning','scroll:heal','ring_wiz2','belt_dwarf','periapt','charm_luck','gaunt_dex','bracer_ac2','neck_adapt','boots_striding','boots_water','oil_ethereal']
    ],
    armor:[
      ['leather','studded','leather_p1','shield_wood','shield_steel','shield_p1'],
      ['chain','scale','ring_mail','studded_p1','chain_p1','shield_p1','shield_silver'],
      ['splint','plate','chain_p1','chain_p2','plate_p1','shield_p2','ring_mail_p1','splint_p1'],
      ['plate_p1','plate_p2','chain_p2','splint_p1','shield_p2'],
      ['plate_p2','chain_p2','splint_p1','shield_p2']
    ],
    sword:[
      ['long_sword','short_sword','dagger','long_sword_p1','dagger_p1','short_sword_p1','mace_p1','spear_p1'],
      ['long_sword_p1','long_sword_p2','battle_axe_p1','morning_star_p1','war_hammer_p1','halberd_p1','two_hand_sword_p1','long_sword_silver','mace_silver'],
      ['long_sword_p2','battle_axe_p2','axe_giant','sword_undead','mace_undead','sword_flame','dagger_silver','spear_p1','staff_p1'],
      ['sword_vorpal','sword_flame','battle_axe_p2','mace_undead','axe_giant','sword_undead'],
      ['sword_vorpal','sword_flame','battle_axe_p2','mace_undead']
    ],
    other:[
      ['short_bow','long_bow','crossbow','sling','dart','arrow','crossbow_bolt'],
      ['bow_long_p1','crossbow_p1','sling_p1','short_bow','long_bow','crossbow','staff_p1'],
      ['bow_long_p1','crossbow_p1','staff_p1','long_bow','short_bow'],
      ['bow_long_p1','crossbow_p1','staff_p1'],
      ['bow_long_p1','crossbow_p1']
    ]
  };

  var CATS = [
    ['potion',20],['scroll',15],['ring',5],['device',5],['misc',15],['armor',15],['sword',11],['other',14]
  ];

  function tierFor(level){ return Math.max(1,Math.min(5,Math.ceil(level/4))); }

  function pickWeighted(rng, entries){
    var tot=0; entries.forEach(function(e){tot+=e[1];});
    var r=rng()*tot;
    for(var i=0;i<entries.length;i++){ r-=entries[i][1]; if(r<=0) return entries[i][0]; }
    return entries[entries.length-1][0];
  }

  function rollCategory(rng){ return pickWeighted(rng,CATS); }

  // pick item at or below treasure tier, favoring newer tiers at depth
  function rollItem(rng, tier, cat){
    var table = TABLES[cat]||TABLES.misc;
    var avail=[];
    for(var t=1;t<=tier;t++){ (table[t-1]||[]).forEach(function(id){ avail.push({id:id,t:t}); }); }
    if(!avail.length) avail=[{id:'gem_10',t:1}];
    // weight: newer tiers favored
    var tot=0; avail.forEach(function(e){ e.w=1+e.t*0.7; tot+=e.w; });
    var r=rng()*tot;
    for(var i=0;i<avail.length;i++){ r-=avail[i].w; if(r<=0) return avail[i].id; }
    return avail[avail.length-1].id;
  }

  function goldFor(kind, level, rng){
    var base = 25*Math.pow(level,1.45);
    var mult = kind==='chest'?1 : kind==='cache'?2 : kind==='hoard'?6 : 1;
    var v = base*mult*(0.6+rng()*0.8);
    return Math.round(v/5)*5;
  }

  /* Treasure.roll(rng, characterLevel, kind) -> {gold, items[]} */
  function roll(rng, characterLevel, kind){
    rng = rng || Math.random;
    var tier = tierFor(characterLevel||1);
    var gold = goldFor(kind||'chest', characterLevel||1, rng);
    var items=[];
    var magicRolls = kind==='hoard'?3 : kind==='cache'?2 : kind==='chest'? (rng()<0.35?1:0) : 0;
    for(var i=0;i<magicRolls;i++){
      var cat=rollCategory(rng);
      var id=rollItem(rng, Math.min(5,tier+(kind==='hoard'?1:0)), cat);
      items.push(id);
      if(cat==='potion'&&rng()<0.3) items.push(rollItem(rng,tier,'potion'));
    }
    // chests sometimes include a valued trinket
    if(kind==='chest'&&rng()<0.3) items.push(rollItem(rng,tier,'misc'));
    return {gold:gold, items:items};
  }

  /* weighted encounter gold/items for monsters */
  function monsterGold(m,rng){
    rng=rng||Math.random;
    var g=m.gold||'1d6';
    return R.rollFixed?R.rollFixed(rng,g):R.roll(g);
  }

  return {roll:roll, tierFor:tierFor, TABLES:TABLES, mulberry32:mulberry32, monsterGold:monsterGold, goldFor:goldFor};
})();
